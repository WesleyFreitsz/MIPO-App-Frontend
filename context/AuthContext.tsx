import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import {
  api,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  loadTokens,
  saveAuthResponse,
  setTokenListener,
  setUnauthorizedHandler,
} from "../services/api";
import { queryPersister } from "../services/queryClient";

const CACHED_USER_KEY = "mipo.cachedUser";
const SIGN_OUT_GRACE_MS = 3_000;

type Achievement = {
  id: string;
  title: string;
  icon?: string;
};

type User = {
  id: string;
  name: string;
  nickname: string | null;
  city: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: "ADMIN" | "MODERATOR" | "WAITER" | "USER";
  showInStorePresence?: boolean;
  showLastSeen?: boolean;
  needsBirthDate?: boolean;
  termsVersion?: string | null;
  isProfileComplete: boolean;
  coins?: number;
  achievements?: Achievement[];
};

export type SignInData = { login: string; password: string };

export type SignUpData = {
  name: string;
  login: string;
  password: string;
  birthDate: string;
  termsVersion: string;
};

type AuthContextData = {
  user: User | null;
  token: string | null;
  signed: boolean;
  loading: boolean;
  profileUnavailable: boolean;
  signIn: (data: SignInData) => Promise<void>;
  signUp: (data: SignUpData) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  retrySession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

async function readCachedUser(): Promise<User | null> {
  try {
    const cached = await AsyncStorage.getItem(CACHED_USER_KEY);
    return cached ? (JSON.parse(cached) as User) : null;
  } catch {
    return null;
  }
}

async function forgetPushAndLogout() {
  const fallbackRefreshToken = getRefreshToken();
  await api.patch("/users/notification-token", { token: null }).catch(() => undefined);
  const refreshToken = getRefreshToken() ?? fallbackRefreshToken;
  if (refreshToken) await api.post("/auth/logout", { refreshToken }).catch(() => undefined);
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileUnavailable, setProfileUnavailable] = useState(false);
  const queryClient = useQueryClient();

  const loadProfile = useCallback(async () => {
    const { data } = await api.get<User>("/users/profile");
    if (!getAccessToken()) return;
    setUser(data);
    setProfileUnavailable(false);
    AsyncStorage.setItem(CACHED_USER_KEY, JSON.stringify(data)).catch(() => undefined);
  }, []);

  // Atualização de fundo: quem já está dentro continua com o último perfil conhecido.
  const refreshUser = useCallback(() => loadProfile().catch(() => undefined), [loadProfile]);

  const clearSession = useCallback(async () => {
    setUser(null);
    setProfileUnavailable(false);
    queryClient.clear();
    await Promise.allSettled([clearTokens(), AsyncStorage.removeItem(CACHED_USER_KEY), queryPersister.removeClient()]);
  }, [queryClient]);

  const restoreSession = useCallback(async () => {
    setLoading(true);
    try {
      const storedTokens = await loadTokens();
      if (!storedTokens) return;
      setToken(storedTokens.accessToken);
      const cachedUser = await readCachedUser();
      if (cachedUser) {
        setUser(cachedUser);
        void refreshUser();
      } else {
        await loadProfile();
      }
    } catch {
      setProfileUnavailable(getAccessToken() !== null);
    } finally {
      setLoading(false);
    }
  }, [loadProfile, refreshUser]);

  useEffect(() => {
    setTokenListener(setToken);
    setUnauthorizedHandler(() => void clearSession());
    return () => {
      setTokenListener(null);
      setUnauthorizedHandler(null);
    };
  }, [clearSession]);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const signIn = useCallback(
    async ({ login, password }: SignInData) => {
      const { data } = await api.post("/auth/login", { login, password });
      await saveAuthResponse(data);
      try {
        await loadProfile();
      } catch (error) {
        await clearSession();
        throw error;
      }
    },
    [loadProfile, clearSession],
  );

  const signUp = useCallback(
    async (registerData: SignUpData) => {
      const { data } = await api.post("/auth/register", { ...registerData, acceptTerms: true });
      await saveAuthResponse(data);
      // A conta já existe: repetir o cadastro daria erro, então só o carregamento do perfil é tentado de novo.
      await loadProfile().catch(() => setProfileUnavailable(getAccessToken() !== null));
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    await Promise.race([forgetPushAndLogout(), new Promise((resolve) => setTimeout(resolve, SIGN_OUT_GRACE_MS))]);
    await clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      signed: !!user,
      user,
      token,
      loading,
      profileUnavailable,
      signIn,
      signUp,
      signOut,
      refreshUser,
      retrySession: restoreSession,
    }),
    [user, token, loading, profileUnavailable, signIn, signUp, signOut, refreshUser, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  return useContext(AuthContext);
}
