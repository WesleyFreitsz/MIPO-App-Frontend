import { api } from "../../services/api";
import { errorMessage } from "../../services/errors";

export type AwardAction = "conceder" | "retirar";

export interface AwardUser {
  id: string;
  name?: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  achievements?: { achievement?: { id: string } }[];
}

export interface AwardOutcome {
  succeeded: AwardUser[];
  failed: AwardUser[];
  reason?: string;
}

export const awardUserLabel = (user: AwardUser) => user.nickname || user.name || "Jogador";

export async function changeAchievement(action: AwardAction, achievementId: string, users: AwardUser[]): Promise<AwardOutcome> {
  if (action === "conceder") {
    await api.post("/achievements/award", { userIds: users.map((user) => user.id), achievementId });
    return { succeeded: users, failed: [] };
  }
  const results = await Promise.allSettled(users.map((user) => api.delete(`/achievements/${achievementId}/user/${user.id}`)));
  const failure = results.find((result) => result.status === "rejected");
  return {
    succeeded: users.filter((_, index) => results[index].status === "fulfilled"),
    failed: users.filter((_, index) => results[index].status === "rejected"),
    reason: failure ? errorMessage(failure.reason) : undefined,
  };
}

const people = (count: number) => (count === 1 ? "1 pessoa" : `${count} pessoas`);

export function describeOutcome(action: AwardAction, { succeeded, failed, reason }: AwardOutcome): { title: string; message: string } {
  const done = action === "conceder" ? "recebeu" : "perdeu";
  const doneMany = action === "conceder" ? "receberam" : "perderam";
  const summary = `${people(succeeded.length)} ${succeeded.length === 1 ? done : doneMany} a conquista.`;
  if (failed.length === 0) return { title: "Pronto", message: summary };
  const missing = `Não deu certo com ${failed.map(awardUserLabel).join(", ")}. ${reason ?? ""}`.trim();
  return succeeded.length === 0
    ? { title: "Nada foi alterado", message: missing }
    : { title: "Feito em parte", message: `${summary}\n${missing}` };
}
