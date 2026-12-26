import { createOrderKeeper } from "../orderKey";

const coffee = { items: [{ kind: "MENU", menuItemId: "cafe", quantity: 1 }], note: "sem açúcar" };

describe("chave do pedido", () => {
  it("reenviar o mesmo pedido repete a chave", () => {
    const keeper = createOrderKeeper();
    expect(keeper.withKey(coffee).clientId).toBe(keeper.withKey({ ...coffee }).clientId);
  });

  it("pedido alterado ganha outra chave", () => {
    const keeper = createOrderKeeper();
    const first = keeper.withKey(coffee).clientId;
    expect(keeper.withKey({ ...coffee, note: "com açúcar" }).clientId).not.toBe(first);
  });

  it("pedir de novo a mesma coisa depois de confirmado é um pedido novo", () => {
    const keeper = createOrderKeeper();
    const first = keeper.withKey(coffee).clientId;
    keeper.confirm();
    expect(keeper.withKey(coffee).clientId).not.toBe(first);
  });

  it("vai no campo e no tamanho que o backend valida", () => {
    const { clientId, ...rest } = createOrderKeeper().withKey(coffee);
    expect(rest).toEqual(coffee);
    expect(clientId.length).toBeGreaterThan(0);
    expect(clientId.length).toBeLessThanOrEqual(64);
  });
});
