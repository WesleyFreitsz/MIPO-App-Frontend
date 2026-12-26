import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { AxiosError } from "axios";
import { api, clearTokens, getAccessToken, getRefreshToken, saveTokens, setUnauthorizedHandler } from "../api";
import { isServerWaking } from "../serverWake";

const mockStored = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key: string) => mockStored.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => void mockStored.set(key, value)),
  deleteItemAsync: jest.fn(async (key: string) => void mockStored.delete(key)),
}));

type Reply = { status: number; data?: unknown };
type Handler = (config: InternalAxiosRequestConfig) => Reply | Promise<Reply>;

function serve(handler: Handler) {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    calls.push({ ...config, headers: config.headers.concat() } as InternalAxiosRequestConfig);
    const { status, data } = await handler(config);
    const response = { status, data, statusText: "", headers: {}, config };
    if (status >= 400) throw new AxiosError("falhou", undefined, config, undefined, response);
    return response;
  };
  api.defaults.adapter = adapter;
  return calls;
}

const bearer = (config: InternalAxiosRequestConfig) => config.headers.Authorization;

describe("renovação do token", () => {
  const onUnauthorized = jest.fn();

  beforeEach(async () => {
    onUnauthorized.mockClear();
    setUnauthorizedHandler(onUnauthorized);
    await saveTokens({ accessToken: "velho", refreshToken: "r1" });
  });

  it("requisições com 401 ao mesmo tempo dividem uma única renovação e são refeitas", async () => {
    const calls = serve((config) => {
      if (config.url === "/auth/refresh") return { status: 200, data: { access_token: "novo", refresh_token: "r2" } };
      return bearer(config) === "Bearer novo" ? { status: 200, data: config.url } : { status: 401 };
    });

    const responses = await Promise.all([api.get("/a"), api.get("/b"), api.get("/c")]);

    expect(responses.map((response) => response.data)).toEqual(["/a", "/b", "/c"]);
    expect(calls.filter((call) => call.url === "/auth/refresh")).toHaveLength(1);
    expect(getRefreshToken()).toBe("r2");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("refresh recusado encerra a sessão", async () => {
    serve(() => ({ status: 401 }));
    await expect(api.get("/a")).rejects.toBeDefined();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("queda de rede durante a renovação não derruba a sessão", async () => {
    serve((config) => {
      if (config.url === "/auth/refresh") throw new AxiosError("Network Error", "ERR_NETWORK", config);
      return { status: 401 };
    });
    await expect(api.get("/a")).rejects.toBeDefined();
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe("velho");
  });

  it("um 401 atrasado da conta anterior não derruba nem renova a conta nova", async () => {
    let answer: (reply: Reply) => void = () => undefined;
    const calls = serve(() => new Promise<Reply>((resolve) => (answer = resolve)));

    const late = api.get("/da-conta-antiga");
    await new Promise((resolve) => setTimeout(resolve, 0));
    await clearTokens();
    await saveTokens({ accessToken: "outra-conta", refreshToken: "outro" });
    answer({ status: 401 });

    await expect(late).rejects.toBeDefined();
    expect(calls).toHaveLength(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe("outra-conta");
  });
});

describe("tempo de resposta", () => {
  it("toda requisição tem limite de 15 segundos", async () => {
    const calls = serve(() => ({ status: 200 }));
    await api.get("/a");
    expect(calls[0].timeout).toBe(15_000);
  });

  it("avisa que o servidor está acordando enquanto a resposta não vem", async () => {
    jest.useFakeTimers();
    let answer: (reply: Reply) => void = () => undefined;
    serve(() => new Promise<Reply>((resolve) => (answer = resolve)));

    const pending = api.get("/lento");
    await jest.advanceTimersByTimeAsync(3_900);
    expect(isServerWaking()).toBe(false);
    await jest.advanceTimersByTimeAsync(200);
    expect(isServerWaking()).toBe(true);
    answer({ status: 200 });
    await pending;
    expect(isServerWaking()).toBe(false);
    jest.useRealTimers();
  });
});
