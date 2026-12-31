import axios, { AxiosError, InternalAxiosRequestConfig, isAxiosError } from "axios";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "./environment";
import { watchRequest } from "./serverWake";

const LEGACY_TOKEN_KEY = "@mipo_token";
const ACCESS_TOKEN_KEY = "mipo.accessToken";
const REFRESH_TOKEN_KEY = "mipo.refreshToken";
const PUBLIC_AUTH_ROUTES = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout", "/auth/forgot-password", "/auth/reset-password"];
const REQUEST_TIMEOUT_MS = 15_000;
// O refresh token é de uso único: desistir cedo de um servidor que ainda vai responder derrubaria a sessão.
const REFRESH_TIMEOUT_MS = 60_000;

export type AuthTokens = { accessToken: string; refreshToken: string | null };

const api = axios.create({ baseURL: API_URL, timeout: REQUEST_TIMEOUT_MS });

let tokens: AuthTokens | null = null;
let session = 0;
let refreshPromise: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;
let tokenListener: ((accessToken: string | null) => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export function setTokenListener(listener: ((accessToken: string | null) => void) | null) {
  tokenListener = listener;
}

export function getAccessToken() {
  return tokens?.accessToken ?? null;
}

export function isAccessTokenExpired() {
  const payload = tokens?.accessToken.split(".")[1];
  if (!payload) return true;
  try {
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return !exp || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function getRefreshToken() {
  return tokens?.refreshToken ?? null;
}

// SecureStore não existe no web (modo preview), então lá os tokens ficam no AsyncStorage.
const storage = {
  get: (key: string) => (Platform.OS === "web" ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key)),
  set: (key: string, value: string) => (Platform.OS === "web" ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value)),
  remove: (key: string) => (Platform.OS === "web" ? AsyncStorage.removeItem(key) : SecureStore.deleteItemAsync(key)),
};

export async function loadTokens(): Promise<AuthTokens | null> {
  const accessToken = await storage.get(ACCESS_TOKEN_KEY);
  if (accessToken) {
    tokens = { accessToken, refreshToken: await storage.get(REFRESH_TOKEN_KEY) };
    return tokens;
  }

  const legacyToken = await AsyncStorage.getItem(LEGACY_TOKEN_KEY);
  if (!legacyToken) return null;
  await saveTokens({ accessToken: legacyToken, refreshToken: null });
  await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);
  return tokens;
}

export async function saveTokens(next: AuthTokens) {
  tokens = next;
  await storage.set(ACCESS_TOKEN_KEY, next.accessToken);
  if (next.refreshToken) await storage.set(REFRESH_TOKEN_KEY, next.refreshToken);
  else await storage.remove(REFRESH_TOKEN_KEY);
  tokenListener?.(next.accessToken);
}

export async function clearTokens() {
  tokens = null;
  session += 1;
  tokenListener?.(null);
  await Promise.all([storage.remove(ACCESS_TOKEN_KEY), storage.remove(REFRESH_TOKEN_KEY), AsyncStorage.removeItem(LEGACY_TOKEN_KEY)]);
}

type AuthResponse = { access_token: string; refresh_token: string };

export async function saveAuthResponse(data: AuthResponse) {
  await saveTokens({ accessToken: data.access_token, refreshToken: data.refresh_token });
}

// null = sessão inválida (deslogar); erro de rede/servidor propaga sem derrubar a sessão.
async function requestNewAccessToken(): Promise<string | null> {
  const refreshToken = tokens?.refreshToken;
  if (!refreshToken) return null;
  const startedIn = session;
  try {
    const { data } = await api.post<AuthResponse>("/auth/refresh", { refreshToken }, { timeout: REFRESH_TIMEOUT_MS });
    if (startedIn !== session) throw new Error("A sessão mudou durante a renovação do token");
    await saveAuthResponse(data);
    return data.access_token;
  } catch (error) {
    if (startedIn === session && isAxiosError(error) && error.response?.status === 401) return null;
    throw error;
  }
}

// Requisições que tomam 401 ao mesmo tempo esperam o mesmo refresh, pois o refresh token é de uso único.
export function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= requestNewAccessToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

type TrackedConfig = InternalAxiosRequestConfig & { _retried?: boolean; _session?: number; _finish?: (answered: boolean) => void };

api.interceptors.request.use((config: TrackedConfig) => {
  const accessToken = getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  config._session = session;
  if (!(config.data instanceof FormData)) config._finish = watchRequest();
  return config;
});

api.interceptors.response.use(
  (response) => {
    (response.config as TrackedConfig)._finish?.(true);
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as TrackedConfig | undefined;
    original?._finish?.(Boolean(error.response));
    const isPublicRoute = PUBLIC_AUTH_ROUTES.some((route) => original?.url?.startsWith(route));
    if (error.response?.status !== 401 || !original || isPublicRoute || original._retried || original._session !== session) {
      return Promise.reject(error);
    }

    original._retried = true;
    let accessToken: string | null;
    try {
      accessToken = await refreshAccessToken();
    } catch {
      return Promise.reject(error);
    }
    if (!accessToken) {
      if (original._session === session) unauthorizedHandler?.();
      return Promise.reject(error);
    }
    original.headers.Authorization = `Bearer ${accessToken}`;
    return api(original);
  },
);

export { api };
