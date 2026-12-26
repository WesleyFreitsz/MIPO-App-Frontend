import { newClientId } from "../../services/clientId";

export interface OrderRequest {
  items: { kind: string; menuItemId?: string; gameId?: string; quantity: number; note?: string }[];
  tableLabel?: string;
  note?: string;
}

// O backend novo devolve o pedido já criado quando a chave se repete; o antigo ignora o campo.
export function createOrderKeeper() {
  let last: { body: string; clientId: string } | null = null;
  return {
    withKey(request: OrderRequest): OrderRequest & { clientId: string } {
      const body = JSON.stringify(request);
      if (last?.body !== body) last = { body, clientId: newClientId() };
      return { ...request, clientId: last.clientId };
    },
    confirm() {
      last = null;
    },
  };
}
