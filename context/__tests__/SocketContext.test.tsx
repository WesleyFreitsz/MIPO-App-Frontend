import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api } from "../../services/api";
import { openConnection } from "../../services/realtime";
import { MessagesCache, messagesQueryKey } from "../../screens/chat/chatTypes";
import { SocketProvider, useSocket } from "../SocketContext";

const ana = { id: "ana", name: "Ana", nickname: null, avatarUrl: null };
const bia = { id: "bia", name: "Bia", nickname: null, avatarUrl: null };
let mockUser = ana;

jest.mock("../AuthContext", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("../../services/api", () => ({ api: { post: jest.fn() } }));
jest.mock("../../services/realtime", () => ({ openConnection: jest.fn() }));

const emitWithAck = jest.fn();
const chatSocket = { connected: true, on: jest.fn(), emit: jest.fn(), timeout: () => ({ emitWithAck }) };

async function mount() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  queryClient.setQueryData<MessagesCache>(messagesQueryKey("c1"), { pages: [{ data: [], hasMore: false, nextCursor: null }], pageParams: [null] });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <SocketProvider>{children}</SocketProvider>
    </QueryClientProvider>
  );
  const view = await renderHook(() => useSocket(), { wrapper });
  const delivered = () => queryClient.getQueryData<MessagesCache>(messagesQueryKey("c1"))?.pages[0].data ?? [];
  return { ...view, delivered };
}

beforeEach(() => {
  mockUser = ana;
  emitWithAck.mockReset();
  chatSocket.connected = true;
  jest.mocked(openConnection).mockReturnValue({ socket: chatSocket as unknown as ReturnType<typeof openConnection>["socket"], close: jest.fn() });
});

describe("envio de mensagem", () => {
  it("aparece na hora como pendente e vira mensagem quando o servidor confirma", async () => {
    let confirm: (ack: object) => void = () => undefined;
    emitWithAck.mockReturnValue(new Promise((resolve) => (confirm = resolve)));
    const { result, delivered } = await mount();

    await act(async () => result.current.sendMessage({ chatId: "c1", content: "bora?" }));
    expect(result.current.pendingByChat.c1).toMatchObject([{ content: "bora?", status: "sending" }]);

    await act(async () => confirm({ success: true, message: { id: "m1", chatId: "c1", userId: "ana", content: "bora?", createdAt: "" } }));
    expect(result.current.pendingByChat.c1).toEqual([]);
    expect(delivered()).toMatchObject([{ id: "m1", content: "bora?" }]);
  });

  it("reenvia com a mesma chave para o servidor não duplicar", async () => {
    emitWithAck.mockRejectedValueOnce(new Error("sem resposta"));
    const { result } = await mount();
    await act(async () => result.current.sendMessage({ chatId: "c1", content: "bora?" }));
    await waitFor(() => expect(result.current.pendingByChat.c1[0].status).toBe("failed"));

    emitWithAck.mockResolvedValueOnce({ success: true, message: { id: "m1", chatId: "c1", userId: "ana", content: "bora?", createdAt: "" } });
    await act(async () => result.current.retryMessage(result.current.pendingByChat.c1[0]));
    const [first, second] = emitWithAck.mock.calls.map(([, payload]) => payload.clientId);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(result.current.pendingByChat.c1).toEqual([]);
  });

  it("sem socket envia por HTTP", async () => {
    chatSocket.connected = false;
    jest.mocked(api.post).mockResolvedValue({ data: { id: "m2", chatId: "c1", userId: "ana", content: "oi", createdAt: "" } });
    const { result, delivered } = await mount();
    await act(async () => result.current.sendMessage({ chatId: "c1", content: "oi" }));
    expect(emitWithAck).not.toHaveBeenCalled();
    expect(delivered()).toMatchObject([{ id: "m2" }]);
  });
});

it("mensagem pendente de uma conta some quando outra entra", async () => {
  emitWithAck.mockRejectedValue(new Error("sem resposta"));
  const { result, rerender } = await mount();
  await act(async () => result.current.sendMessage({ chatId: "c1", content: "segredo da Ana" }));
  await waitFor(() => expect(result.current.pendingByChat.c1).toHaveLength(1));

  mockUser = bia;
  await rerender(undefined);
  expect(result.current.pendingByChat).toEqual({});
});
