import { resolveApiUrl } from "../environment";

describe("resolveApiUrl", () => {
  it("usa a variável quando ela existe, sem barra sobrando", () => {
    expect(resolveApiUrl("http://192.168.0.10:3000/", true, false)).toBe("http://192.168.0.10:3000");
  });

  it("em desenvolvimento recusa rodar sem a variável em vez de apontar para a produção", () => {
    expect(() => resolveApiUrl(undefined, true, false)).toThrow("EXPO_PUBLIC_API_URL");
  });

  it("o app publicado continua na produção mesmo sem a variável", () => {
    expect(resolveApiUrl(undefined, false, false)).toBe("https://mipo-app-backend.onrender.com");
  });

  it("a demonstração nunca aponta para uma API de verdade", () => {
    expect(resolveApiUrl(undefined, false, true)).toMatch(/\.invalid$/);
  });
});
