export function newClientId(): string {
  return `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
