import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createDemoServer, UNKNOWN_ROUTE } from "../demoServer";

type TabView = { orders: { id: string; status: string; items: { nameSnapshot: string }[] }[]; total: number } | null;

function start() {
  const broadcast = jest.fn();
  const server = createDemoServer(broadcast);
  const call = <T = unknown>(method: string, url: string, body = {}, params = {}) => server.handle(method, url, params, body) as T;
  return { server, broadcast, call };
}

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) ? [readFileSync(full, "utf8")] : [];
  });
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("conhece toda rota que o app chama", () => {
  const { call } = start();
  const root = path.join(__dirname, "../..");
  const calls = ["screens", "components", "context", "services", "navigation"]
    .flatMap((folder) => sources(path.join(root, folder)))
    .flatMap((code) => [...code.matchAll(/api\s*\.(get|post|put|patch|delete)(?:<[^(]*>)?\(\s*(?:"([^"]+)"|`([^`]+)`)/g)])
    .map(([, method, literal, template]) => [method, (literal ?? template).replace(/\$\{[^}]*\}/g, "x")] as const);

  expect(calls.length).toBeGreaterThan(120);
  const unknown = calls.filter(([method, url]) => {
    try {
      call(method, url);
      return false;
    } catch (error) {
      return (error as Error).message === UNKNOWN_ROUTE;
    }
  });
  expect(unknown).toEqual([]);
});

it("pedido entra na comanda, chega à equipe e a cozinha entrega", () => {
  const { call, broadcast } = start();
  const before = call<NonNullable<TabView>>("get", "/orders/tabs/mine");
  const request = { items: [{ kind: "MENU", menuItemId: "d1", quantity: 2 }], clientId: "c-1" };

  const order = call<{ id: string }>("post", "/orders", request);
  const repeated = call<{ id: string }>("post", "/orders", request);
  expect(repeated.id).toBe(order.id);

  const after = call<NonNullable<TabView>>("get", "/orders/tabs/mine");
  expect(after.orders).toHaveLength(before.orders.length + 1);
  expect(after.total).toBe(before.total + 16);
  expect(broadcast).toHaveBeenCalledWith("/", "order:new", expect.objectContaining({ id: order.id }));

  jest.advanceTimersByTime(60_000);
  expect(call<NonNullable<TabView>>("get", "/orders/tabs/mine").orders.find((item) => item.id === order.id)?.status).toBe("DONE");
});

it("sem check-in não dá para pedir", () => {
  const { call } = start();
  call("post", "/store/check-out");
  expect(() => call("post", "/orders", { items: [] })).toThrow("Faça check-in");
});

it("mensagem enviada recebe resposta de alguém da conversa", async () => {
  const { server, broadcast } = start();
  const ack = await server.acknowledge("message:send", { chatId: "c1", content: "Bora?", clientId: "m-1" });
  expect(ack).toMatchObject({ success: true, message: { content: "Bora?", clientId: "m-1" } });
  jest.advanceTimersByTime(3_000);
  expect(broadcast).toHaveBeenCalledWith("/chats", "message:new", expect.objectContaining({ chatId: "c1", userId: "jp" }));
});
