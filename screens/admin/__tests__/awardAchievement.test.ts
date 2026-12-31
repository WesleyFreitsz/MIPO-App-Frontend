import { api } from "../../../services/api";
import { changeAchievement, describeOutcome } from "../awardAchievement";

jest.mock("../../../services/api", () => ({ api: { post: jest.fn(), delete: jest.fn() } }));

const ana = { id: "ana", name: "Ana Souza", nickname: "aninha" };
const bia = { id: "bia", name: "Bia Costa" };
const jp = { id: "jp", name: "João Pedro" };

it("retirar de várias pessoas segue mesmo com uma falha e diz com quem não deu", async () => {
  jest.mocked(api.delete).mockImplementation(async (url) => {
    if (url.endsWith("/bia")) throw new Error("falhou");
    return {} as never;
  });
  const outcome = await changeAchievement("retirar", "a1", [ana, bia, jp]);
  expect(outcome.succeeded).toEqual([ana, jp]);
  expect(outcome.failed).toEqual([bia]);

  const { title, message } = describeOutcome("retirar", outcome);
  expect(title).toBe("Feito em parte");
  expect(message).toContain("2 pessoas perderam a conquista.");
  expect(message).toContain("Não deu certo com Bia Costa.");
});

it("conceder manda todo mundo de uma vez", async () => {
  jest.mocked(api.post).mockResolvedValue({} as never);
  const outcome = await changeAchievement("conceder", "a1", [ana]);
  expect(api.post).toHaveBeenCalledWith("/achievements/award", { userIds: ["ana"], achievementId: "a1" });
  expect(describeOutcome("conceder", outcome)).toEqual({ title: "Pronto", message: "1 pessoa recebeu a conquista." });
});
