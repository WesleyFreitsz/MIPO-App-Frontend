import AsyncStorage from "@react-native-async-storage/async-storage";
import { AxiosAdapter, AxiosError } from "axios";
import { navigationRef } from "../navigation/navigationRef";
import { api } from "../services/api";
import { setSocketFactory } from "../services/realtime";
import { createDemoServer, DemoError } from "./demoServer";
import { createDemoSockets, Namespace } from "./demoSocket";

const TOKEN_KEY = "@mipo_token";
const LATENCY_MS = 220;
const NAVIGATION_POLL_MS = 100;

function parseBody(data: unknown): Record<string, unknown> {
  if (typeof data !== "string") return {};
  try {
    return JSON.parse(data) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function openRequestedScreen() {
  const screen = globalThis.location ? new URLSearchParams(globalThis.location.search).get("tela") : null;
  if (screen !== "equipe") return;
  const timer = setInterval(() => {
    if (!navigationRef.isReady() || !navigationRef.getRootState()?.routeNames.includes("StaffOrders")) return;
    clearInterval(timer);
    navigationRef.navigate("StaffOrders");
  }, NAVIGATION_POLL_MS);
}

export function installPreviewMode() {
  let deliver: (namespace: Namespace, event: string, payload?: unknown) => void = () => undefined;
  const server = createDemoServer((...args) => deliver(...args));
  const sockets = createDemoSockets(server.acknowledge);
  deliver = sockets.broadcast;
  setSocketFactory(sockets.factory);

  const adapter: AxiosAdapter = async (config) => {
    await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
    const answer = (status: number, data: unknown) => ({ status, data, statusText: "", headers: {}, config });
    try {
      const data = server.handle((config.method ?? "get").toLowerCase(), config.url ?? "", (config.params ?? {}) as Record<string, unknown>, parseBody(config.data));
      return answer(200, structuredClone(data));
    } catch (error) {
      if (!(error instanceof DemoError)) throw error;
      throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, undefined, answer(error.status, { message: error.message }));
    }
  };
  api.defaults.adapter = adapter;

  globalThis.localStorage?.setItem(TOKEN_KEY, "demonstracao");
  AsyncStorage.setItem(TOKEN_KEY, "demonstracao").catch(() => undefined);
  openRequestedScreen();
}
