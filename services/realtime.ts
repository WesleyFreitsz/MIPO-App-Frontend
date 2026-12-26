import { AppState } from "react-native";
import { io, ManagerOptions, Socket, SocketOptions } from "socket.io-client";
import { getAccessToken, isAccessTokenExpired, refreshAccessToken } from "./api";
import { API_URL } from "./environment";

const RETRY_BASE_MS = 1_000;
const RETRY_MAX_MS = 60_000;
const REJECTIONS_BEFORE_RENEWAL = 2;

export type SocketFactory = (url: string, options: Partial<ManagerOptions & SocketOptions>) => Socket;

let createSocket: SocketFactory = io;

export function setSocketFactory(factory: SocketFactory) {
  createSocket = factory;
}

export interface Connection {
  socket: Socket;
  close: () => void;
}

// O Socket.IO desiste sozinho quando o servidor recusa o token ou derruba a conexão; aqui o token é renovado e a tentativa continua.
export function openConnection(namespace: "/" | "/chats"): Connection {
  const socket = createSocket(`${API_URL}${namespace}`, {
    transports: ["websocket"],
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 5_000,
    auth: (send) => send({ token: getAccessToken() }),
  });
  let rejections = 0;
  let closed = false;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const reconnect = async () => {
    try {
      const mustRenew = isAccessTokenExpired() || rejections > REJECTIONS_BEFORE_RENEWAL;
      const accessToken = mustRenew ? await refreshAccessToken() : getAccessToken();
      if (accessToken && !closed) socket.connect();
    } catch {
      scheduleReconnect();
    }
  };

  const scheduleReconnect = () => {
    if (closed) return;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(reconnect, Math.min(RETRY_BASE_MS * 2 ** rejections, RETRY_MAX_MS));
    rejections += 1;
  };

  socket.on("connect", () => {
    rejections = 0;
  });
  socket.on("connect_error", () => {
    if (!socket.active) scheduleReconnect();
  });
  socket.on("disconnect", (reason) => {
    if (reason === "io server disconnect") scheduleReconnect();
  });

  const appState = AppState.addEventListener("change", (state) => {
    if (state !== "active" || socket.connected) return;
    clearTimeout(retryTimer);
    void reconnect();
  });

  return {
    socket,
    close: () => {
      closed = true;
      clearTimeout(retryTimer);
      appState.remove();
      socket.removeAllListeners();
      socket.disconnect();
    },
  };
}
