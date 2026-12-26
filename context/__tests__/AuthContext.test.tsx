import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "../../test-utils/renderWithProviders";
import { api, clearTokens, getAccessToken, loadTokens, saveAuthResponse } from "../../services/api";
import { AuthProvider, useAuth } from "../AuthContext";

jest.mock("../../services/queryClient", () => ({ queryPersister: { removeClient: jest.fn() } }));
jest.mock("../../services/api", () => {
  let accessToken: string | null = null;
  return {
    api: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
    loadTokens: jest.fn(async () => {
      accessToken = "guardado";
      return { accessToken, refreshToken: "r" };
    }),
    saveAuthResponse: jest.fn(async (data: { access_token: string }) => void (accessToken = data.access_token)),
    clearTokens: jest.fn(async () => void (accessToken = null)),
    getAccessToken: jest.fn(() => accessToken),
    getRefreshToken: jest.fn(() => "r"),
    setTokenListener: jest.fn(),
    setUnauthorizedHandler: jest.fn(),
  };
});

const get = jest.mocked(api.get);
const ana = { id: "ana", name: "Ana" };

async function mount(queryClient = createTestQueryClient()) {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
  const view = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  return view;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.mocked(api.post).mockResolvedValue({ data: { access_token: "novo", refresh_token: "r" } });
  jest.mocked(api.patch).mockResolvedValue({ data: {} });
});

describe("restauração da sessão", () => {
  it("token válido e rede fora mostra tentar de novo, e a nova tentativa entra", async () => {
    get.mockRejectedValueOnce(new Error("sem rede"));
    const { result } = await mount();
    expect(result.current).toMatchObject({ signed: false, profileUnavailable: true });

    get.mockResolvedValueOnce({ data: ana });
    await act(() => result.current.retrySession());
    expect(result.current).toMatchObject({ signed: true, profileUnavailable: false, user: ana });
  });

  it("com perfil guardado abre sem rede", async () => {
    await AsyncStorage.setItem("mipo.cachedUser", JSON.stringify(ana));
    get.mockRejectedValue(new Error("sem rede"));
    const { result } = await mount();
    expect(result.current).toMatchObject({ signed: true, user: ana });
  });

  it("falha ao ler o cofre do aparelho não prende o carregamento", async () => {
    await clearTokens();
    jest.mocked(loadTokens).mockRejectedValueOnce(new Error("cofre"));
    const { result } = await mount();
    expect(result.current).toMatchObject({ loading: false, signed: false, profileUnavailable: false });
  });
});

describe("entrada e saída", () => {
  beforeEach(() => jest.mocked(loadTokens).mockResolvedValueOnce(null));

  it("login que não carrega o perfil devolve o erro para a tela", async () => {
    const { result } = await mount();
    get.mockRejectedValueOnce(new Error("perfil fora do ar"));
    await act(async () => {
      await expect(result.current.signIn({ login: "ana", password: "x" })).rejects.toThrow("perfil fora do ar");
    });
    expect(result.current).toMatchObject({ signed: false, profileUnavailable: false });
    expect(getAccessToken()).toBeNull();
  });

  it("cadastro feito com perfil fora do ar guarda a conta e oferece tentar de novo", async () => {
    const { result } = await mount();
    get.mockRejectedValueOnce(new Error("perfil fora do ar"));
    await act(() => result.current.signUp({ name: "Ana", login: "ana", password: "x", birthDate: "2000-01-01", termsVersion: "1" }));
    expect(saveAuthResponse).toHaveBeenCalled();
    expect(result.current.profileUnavailable).toBe(true);
  });

  it("sair apaga o cache mesmo com o servidor sem responder", async () => {
    const queryClient = createTestQueryClient();
    const { result } = await mount(queryClient);
    get.mockResolvedValueOnce({ data: ana });
    await act(() => result.current.signIn({ login: "ana", password: "x" }));
    queryClient.setQueryData(["chats"], ["conversa da Ana"]);

    jest.useFakeTimers();
    jest.mocked(api.patch).mockReturnValueOnce(new Promise(() => undefined));
    await act(async () => {
      const leaving = result.current.signOut();
      await jest.advanceTimersByTimeAsync(3_000);
      await leaving;
    });
    jest.useRealTimers();

    expect(result.current.signed).toBe(false);
    expect(queryClient.getQueryData(["chats"])).toBeUndefined();
  });
});
