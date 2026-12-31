import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { focusManager, MutationCache, onlineManager, Query, QueryClient } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { showAlert } from "../components/ui/MipoAlert";
import { errorMessage } from "./errors";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { errorMessage?: string; handlesError?: boolean };
  }
}

export const mutationCache = new MutationCache({
  onError: (error, _variables, _context, mutation) => {
    if (mutation.options.onError || mutation.meta?.handlesError) return;
    showAlert("Não deu certo", errorMessage(error, mutation.meta?.errorMessage));
  },
});

export const queryClient = new QueryClient({
  mutationCache,
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: ONE_DAY_MS,
      retry: 2,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "mipo-query-cache",
  throttleTime: 2_000,
});

const OFFLINE_QUERIES = new Set(["events", "games", "game", "allGamesCategories", "menu", "monthlyGames", "rewards", "achievements", "rarities", "posts"]);

// Conversa, amigos, avisos e listas de usuários nunca vão para o disco, que não é cifrado.
export function canPersistQuery({ queryKey, state }: Pick<Query, "queryKey" | "state">): boolean {
  return state.status === "success" && OFFLINE_QUERIES.has(String(queryKey[0])) && !queryKey.includes("redemptions");
}

export const persistOptions = {
  persister: queryPersister,
  maxAge: ONE_DAY_MS,
  buster: "v3",
  dehydrateOptions: { shouldDehydrateQuery: canPersistQuery },
};

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);

AppState.addEventListener("change", (status) => {
  if (Platform.OS !== "web") focusManager.setFocused(status === "active");
});
