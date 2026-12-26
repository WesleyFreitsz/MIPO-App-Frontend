import { isAxiosError } from "axios";

export const TIMEOUT_MESSAGE = "O servidor demorou para responder. Ele pode estar acordando: tente de novo em alguns segundos.";
export const OFFLINE_MESSAGE = "Sem conexão com a Mipo. Confira sua internet e tente de novo.";

export class UserFacingError extends Error {}

export function isTimeout(error: unknown): boolean {
  return isAxiosError(error) && (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT");
}

export function hasNoResponse(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

export function serverMessage(error: unknown): string | undefined {
  if (!isAxiosError<{ message?: string | string[] }>(error)) return undefined;
  if (!error.response || error.response.status >= 500) return undefined;
  const message = error.response.data?.message;
  return (Array.isArray(message) ? message.join("\n") : message) || undefined;
}

export function errorMessage(error: unknown, fallback = "Não foi possível concluir. Tente de novo."): string {
  if (error instanceof UserFacingError) return error.message;
  if (isTimeout(error)) return TIMEOUT_MESSAGE;
  if (hasNoResponse(error)) return OFFLINE_MESSAGE;
  return serverMessage(error) ?? fallback;
}
