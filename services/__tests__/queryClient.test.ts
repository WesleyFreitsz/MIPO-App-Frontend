import { AxiosError, AxiosHeaders } from "axios";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { showAlert } from "../../components/ui/MipoAlert";
import { OFFLINE_MESSAGE } from "../errors";
import { canPersistQuery, mutationCache } from "../queryClient";

jest.mock("../../components/ui/MipoAlert", () => ({ showAlert: jest.fn() }));
jest.mock("@react-native-community/netinfo", () => ({ addEventListener: jest.fn(() => jest.fn()) }));

const canPersist = (...queryKey: string[]) => canPersistQuery({ queryKey, state: { status: "success" } as Parameters<typeof canPersistQuery>[0]["state"] });

describe("cache em disco", () => {
  it.each([
    [["chat", "c1", "messages"]],
    [["chats"]],
    [["chatDetails", "c1"]],
    [["friends"]],
    [["users", "admin", ""]],
    [["admin-users-list", ""]],
    [["notifications"]],
    [["store", "present"]],
    [["orders", "staff", "feed"]],
    [["rewards", "redemptions", "PENDING"]],
    [["uma-consulta-nova"]],
  ])("não guarda %j", (queryKey) => expect(canPersist(...queryKey)).toBe(false));

  it.each([[["events"]], [["menu"]], [["games", "featured"]], [["monthlyGames", "current"]]])("guarda %j para abrir sem rede", (queryKey) =>
    expect(canPersist(...queryKey)).toBe(true),
  );
});

describe("falha de mutação", () => {
  const client = new QueryClient({ mutationCache, defaultOptions: { mutations: { gcTime: 0 } } });
  const networkError = new AxiosError("Network Error", "ERR_NETWORK", { headers: new AxiosHeaders() });
  const run = (options: Omit<ConstructorParameters<typeof MutationObserver>[1], "mutationFn">, error: Error = new Error("x")) =>
    new MutationObserver(client, { ...options, mutationFn: () => Promise.reject(error) }).mutate(undefined).catch(() => undefined);

  beforeEach(() => jest.mocked(showAlert).mockClear());

  it("sem tratamento próprio, avisa com a mensagem da ação", async () => {
    await run({ meta: { errorMessage: "O comentário não foi enviado." } });
    expect(showAlert).toHaveBeenCalledWith("Não deu certo", "O comentário não foi enviado.");
  });

  it("queda de rede é dita como queda de rede", async () => {
    await run({ meta: { errorMessage: "O comentário não foi enviado." } }, networkError);
    expect(showAlert).toHaveBeenCalledWith("Não deu certo", OFFLINE_MESSAGE);
  });

  it("quem trata o próprio erro não recebe aviso em dobro", async () => {
    await run({ onError: jest.fn() });
    await run({ meta: { handlesError: true } });
    expect(showAlert).not.toHaveBeenCalled();
  });
});
