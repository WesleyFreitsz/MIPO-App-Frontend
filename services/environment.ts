const PRODUCTION_API_URL = "https://mipo-app-backend.onrender.com";

export const IS_DEMO = process.env.EXPO_PUBLIC_MIPO_PREVIEW === "1";

export function resolveApiUrl(configuredUrl: string | undefined, isDevelopment: boolean, isDemo: boolean): string {
  if (configuredUrl) return configuredUrl.replace(/\/+$/, "");
  if (isDemo) return "https://demonstracao.mipo.invalid";
  if (!isDevelopment) return PRODUCTION_API_URL;
  throw new Error(
    "Defina EXPO_PUBLIC_API_URL antes de rodar o app. Copie .env.example para .env.local e aponte para a sua API, ou use npm run demo para abrir com dados de exemplo.",
  );
}

export const API_URL = resolveApiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__, IS_DEMO);
