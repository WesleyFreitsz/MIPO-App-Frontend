import type { Socket } from "socket.io-client";
import { isAccessTokenExpired, refreshAccessToken } from "../api";
import { openConnection, setSocketFactory } from "../realtime";

jest.mock("../api", () => ({
  getAccessToken: jest.fn(() => "token"),
  isAccessTokenExpired: jest.fn(() => false),
  refreshAccessToken: jest.fn(async () => "novo"),
}));

function fakeSocket() {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  return {
    active: false,
    connected: false,
    connect: jest.fn(),
    disconnect: jest.fn(),
    removeAllListeners: jest.fn(() => listeners.clear()),
    on: (event: string, listener: (...args: unknown[]) => void) => void listeners.set(event, listener),
    fire: (event: string, ...args: unknown[]) => listeners.get(event)?.(...args),
  };
}

function open() {
  const socket = fakeSocket();
  setSocketFactory(() => socket as unknown as Socket);
  return { socket, close: openConnection("/").close };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(refreshAccessToken).mockClear().mockResolvedValue("novo");
  jest.mocked(isAccessTokenExpired).mockReturnValue(false);
});
afterEach(() => jest.useRealTimers());

describe("reconexão", () => {
  it("token vencido é renovado antes de tentar de novo", async () => {
    const { socket } = open();
    jest.mocked(isAccessTokenExpired).mockReturnValue(true);
    socket.fire("connect_error", new Error("Não autenticado"));
    await jest.advanceTimersByTimeAsync(1_000);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it("sem rede na renovação, continua tentando com intervalo crescente", async () => {
    const { socket } = open();
    jest.mocked(isAccessTokenExpired).mockReturnValue(true);
    jest.mocked(refreshAccessToken).mockRejectedValueOnce(new Error("sem rede"));
    socket.fire("connect_error", new Error("Não autenticado"));
    await jest.advanceTimersByTimeAsync(1_000);
    expect(socket.connect).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(2_000);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it("sessão revogada para de tentar", async () => {
    const { socket } = open();
    jest.mocked(isAccessTokenExpired).mockReturnValue(true);
    jest.mocked(refreshAccessToken).mockResolvedValue(null);
    socket.fire("connect_error", new Error("Não autenticado"));
    await jest.advanceTimersByTimeAsync(120_000);
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it("volta quando é o servidor que derruba a conexão", async () => {
    const { socket } = open();
    socket.fire("disconnect", "io server disconnect");
    await jest.advanceTimersByTimeAsync(1_000);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it("queda comum de rede fica com a reconexão do próprio Socket.IO", async () => {
    const { socket } = open();
    socket.active = true;
    socket.fire("connect_error", new Error("xhr poll error"));
    socket.fire("disconnect", "transport close");
    await jest.advanceTimersByTimeAsync(60_000);
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it("depois de fechada não reconecta", async () => {
    const { socket, close } = open();
    socket.fire("connect_error", new Error("Não autenticado"));
    close();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(socket.connect).not.toHaveBeenCalled();
    expect(socket.disconnect).toHaveBeenCalled();
  });
});
