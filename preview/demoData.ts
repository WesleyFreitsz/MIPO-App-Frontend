import type { ChatMessageItem } from "../screens/chat/chatTypes";
import type { MonthlyGameScore, MonthlyGameStanding, RankingEntry } from "../screens/jogo/monthlyGameTypes";
import type { GamePlayItem } from "../screens/jogo/gamePlayTypes";
import type { MenuItem, OrderItem, OrderStatus, OrderTab, Order } from "../screens/loja/lojaTypes";
import type { PlayCall } from "../screens/loja/playCallsApi";
import type { EventoDetail, Jogo } from "../types";

const now = Date.now();
export const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const daysAgo = (days: number) => minutesAgo(days * 24 * 60);
const onDay = (days: number, hour: number, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const startedToday = () => {
  const date = new Date(now - 90 * 60_000);
  date.setMinutes(0, 0, 0);
  return date.toDateString() === new Date(now).toDateString() ? date.toISOString() : onDay(0, 0);
};

const person = (id: string, name: string, nickname: string | null, city = "Londrina") => ({ id, name, nickname, city, avatarUrl: null });
export type DemoPerson = ReturnType<typeof person>;

export const people = {
  ana: person("ana", "Ana Souza", "aninha"),
  jp: person("jp", "João Pedro Alves", "jp"),
  lu: person("lu", "Luana Martins", "lu", "Cambé"),
  marcos: person("marcos", "Marcos Lima", null),
  bia: person("bia", "Bia Costa", "bia"),
  rafa: person("rafa", "Rafa Moreira", "rafa", "Ibiporã"),
  theo: person("theo", "Theo Nakamura", "theo"),
  carol: person("carol", "Carol Dias", "carolzinha"),
};
const { ana, jp, lu, marcos, bia, rafa, theo, carol } = people;

export const LEGAL_VERSION = "2026-10";

export const profile = {
  ...ana,
  bio: "Rainha do Azul. Topa qualquer cooperativo.",
  role: "ADMIN",
  isProfileComplete: true,
  needsBirthDate: false,
  termsVersion: LEGAL_VERSION,
  showInStorePresence: true,
  showLastSeen: true,
  coins: 340,
};

export type DemoEvento = EventoDetail & { creator: { id: string; name: string } };

export const eventos: DemoEvento[] = [
  { id: "e1", title: "Noite de Eurogames", description: "Traga seu jogo favorito ou escolha um do acervo. A mesa grande fica liberada a noite toda.", dateTime: startedToday(), space: "SALAO", status: "APPROVED", chatId: "c-evento", participants: [ana, jp, lu, marcos], checkedInUserIds: [], creator: { id: "mipo", name: "Mipo" } },
  { id: "e2", title: "Torneio de Azul", description: "Quatro rodadas, premiação em moedas para o pódio.", dateTime: onDay(2, 15), space: "SALAO", status: "APPROVED", participants: [jp, bia, theo], checkedInUserIds: [], creator: { id: "mipo", name: "Mipo" } },
  { id: "e3", title: "Quarta dos cooperativos", description: "Pandemic, Aventureiros e o que mais aparecer. Todo mundo contra a mesa.", dateTime: onDay(5, 19, 30), space: "PERSONALIZADO", customLocation: "Varanda da Mipo", status: "APPROVED", participants: [ana, lu, bia, carol], checkedInUserIds: [], creator: { id: "lu", name: "Luana Martins" } },
  { id: "e4", title: "Campeonato de Código Secreto", description: "Sugestão da Luana para o feriado.", dateTime: onDay(12, 15), space: "SALAO", status: "PENDING", participants: [], checkedInUserIds: [], creator: { id: "lu", name: "Luana Martins" } },
];

const game = (id: string, name: string, category: string[], minPlayers: number, maxPlayers: number, description: string, isFeatured = false, ratingAverage: number | null = null, ratingCount = 0) => ({
  id, name, category, minPlayers, maxPlayers, description, isFeatured, ratingAverage, ratingCount, active: true, imageUrl: null, videoUrl: null,
});
export type DemoGame = Jogo & { active: boolean; ratingAverage: number | null; ratingCount: number };

export const jogos: DemoGame[] = [
  game("g1", "Azul", ["Abstrato", "Família"], 2, 4, "Escolha azulejos e monte o mosaico mais bonito do palácio, sem deixar peça sobrando no chão.", true, 4.8, 21),
  game("g2", "Dixit", ["Festa"], 3, 6, "Uma carta ilustrada, uma frase e o palpite dos outros. Nem óbvio, nem impossível.", true, 4.6, 14),
  game("g3", "Catan", ["Estratégia"], 3, 4, "Troque recursos, construa estradas e ocupe a ilha antes dos vizinhos.", true, 4.2, 33),
  game("g4", "Código Secreto", ["Festa"], 4, 8, "Dois times, uma dica por vez e uma palavra que ninguém pode tocar.", true, 4.7, 18),
  game("g5", "Pandemic", ["Cooperativo"], 2, 4, "Quatro doenças, um time e poucas rodadas para achar as curas.", false, 4.5, 12),
  game("g6", "Wingspan", ["Estratégia"], 1, 5, "Atraia aves para o seu refúgio e combine os poderes de cada uma.", false, 4.9, 9),
  game("g7", "Ticket to Ride", ["Família"], 2, 5, "Junte vagões e ligue as cidades do seu bilhete.", false, 4.4, 16),
  game("g8", "Coup", ["Blefe"], 2, 6, "Diga que tem a carta certa e torça para ninguém duvidar.", false, 4.1, 7),
];

export const marks = [
  { id: "mk1", gameId: "g1", isFavorite: true, wantsToPlay: false, rating: 5, review: "Bonito e rápido de ensinar." },
  { id: "mk2", gameId: "g6", isFavorite: false, wantsToPlay: true, rating: null as number | null, review: null as string | null },
];
export const reviews = [
  { id: "r1", rating: 5, review: "Jogo que sempre volta para a mesa.", updatedAt: daysAgo(3), user: jp },
  { id: "r2", rating: 4, review: "Dá para explicar em cinco minutos.", updatedAt: daysAgo(9), user: bia },
];

export interface DemoPost {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  user: DemoPerson;
  likeCount: number;
  likedByUser: boolean;
}
export const posts: DemoPost[] = [
  { id: "p1", content: "Primeira vitória no Catan! Obrigado mesa 2 pela paciência com as minhas trocas.", imageUrl: null, createdAt: minutesAgo(12), user: jp, likeCount: 14, likedByUser: false },
  { id: "p2", content: "Alguém para um Dixit sábado à tarde? Já somos três.", imageUrl: null, createdAt: minutesAgo(70), user: lu, likeCount: 5, likedByUser: true },
  { id: "p3", content: "Fechei o Azul com 92 pontos, recorde pessoal.", imageUrl: null, createdAt: minutesAgo(26 * 60), user: ana, likeCount: 21, likedByUser: false },
  { id: "p4", content: "Pandemic no difícil: perdemos na última carta. Revanche na quarta.", imageUrl: null, createdAt: daysAgo(3), user: bia, likeCount: 9, likedByUser: false },
];
export const comments: Record<string, { id: string; content: string; createdAt: string; user: DemoPerson }[]> = {
  p1: [
    { id: "k1", content: "Parabéns! Mas eu te dei aquele trigo.", createdAt: minutesAgo(9), user: ana },
    { id: "k2", content: "Quero revanche.", createdAt: minutesAgo(6), user: marcos },
  ],
  p2: [{ id: "k3", content: "Me chama!", createdAt: minutesAgo(40), user: carol }],
};

export interface DemoChat {
  id: string;
  type: "PRIVATE" | "GROUP" | "EVENT";
  name?: string;
  description?: string;
  imageUrl?: string | null;
  createdAt: string;
  unreadCount: number;
  members: { id: string; userId: string; role: "ADMIN" | "MEMBER"; user: DemoPerson; backgroundTheme?: string | null; customColor?: string | null }[];
}
const member = (user: DemoPerson, role: "ADMIN" | "MEMBER" = "MEMBER") => ({ id: `mb-${user.id}`, userId: user.id, role, user });
export const chats: DemoChat[] = [
  { id: "c1", type: "PRIVATE", createdAt: daysAgo(90), unreadCount: 2, members: [member(ana), member(jp)] },
  { id: "c2", type: "GROUP", name: "Galera do Euro", description: "Quem joga eurogame toda sexta.", createdAt: daysAgo(120), unreadCount: 1, members: [member(ana, "ADMIN"), member(jp), member(lu), member(marcos)] },
  { id: "c-evento", type: "EVENT", name: "Noite de Eurogames", createdAt: daysAgo(4), unreadCount: 0, members: [member(ana, "ADMIN"), member(jp), member(lu), member(marcos)] },
  { id: "c3", type: "PRIVATE", createdAt: daysAgo(60), unreadCount: 0, members: [member(ana), member(lu)] },
];

const message = (id: string, chatId: string, user: DemoPerson, content: string, minutes: number, extra: Partial<ChatMessageItem> = {}): ChatMessageItem => ({
  id, chatId, userId: user.id, user, content, createdAt: minutesAgo(minutes), isRead: true, reactions: [], ...extra,
});
export const messages: Record<string, ChatMessageItem[]> = {
  c1: [
    message("m5", "c1", jp, "Reservo a mesa 4?", 8),
    message("m4", "c1", jp, "Revanche hoje na Noite de Euro?", 9),
    message("m3", "c1", ana, "Foi sorte nos dados, juro.", 30),
    message("m2", "c1", jp, "Você ganhou de mim no Catan de novo.", 34, { reactions: [{ userId: "ana", emoji: "🎲" }] }),
  ],
  c2: [
    message("m12", "c2", lu, "Eu levo o Brass.", 25),
    message("m11", "c2", marcos, "Hoje tem mesa para quatro?", 31),
    message("m10", "c2", ana, "Tem, cheguei e já separei.", 33),
  ],
  "c-evento": [message("m20", "c-evento", ana, "Mesa grande separada. Começa quando a primeira caixa abrir.", 180)],
  c3: [message("m30", "c3", lu, "Combinado então!", 1800)],
};
export const replies = ["Fechado! Chego em dez minutos.", "Boa. Levo o Azul e o Dixit.", "Pede um café para mim?", "Então separa os dados que hoje eu ganho."];

const menu = (id: string, category: MenuItem["category"], name: string, price: number, description: string, dailySpecial = false): MenuItem => ({
  id, category, name, price, description, dailySpecial, imageUrl: null, available: true, sortOrder: 0,
});
export const cardapio: MenuItem[] = [
  menu("f1", "FOOD", "Torta de frango", 16, "Fatia da casa, com salada.", true),
  menu("f2", "FOOD", "Pão de queijo", 9, "Porção com seis."),
  menu("f3", "FOOD", "Tostex de presunto e queijo", 18, "No pão de fermentação lenta."),
  menu("d1", "DRINK", "Café coado", 8, "Passado na hora, 200 ml."),
  menu("d2", "DRINK", "Soda de maracujá", 12, "Sem álcool, 400 ml."),
  menu("d3", "DRINK", "Chá gelado da casa", 10, "Mate com limão."),
  menu("s1", "DESSERT", "Brownie", 14, "Com nozes. Servido morno."),
  menu("s2", "DESSERT", "Cookie", 9, "Gotas de chocolate meio amargo."),
  menu("o1", "OTHER", "Sleeves (50 un.)", 22, "Protetor de carta tamanho padrão."),
];

const line = (id: string, itemId: string, quantity: number, note: string | null = null): OrderItem => {
  const item = cardapio.find((candidate) => candidate.id === itemId);
  if (item) return { id, kind: "MENU", menuItemId: item.id, gameId: null, nameSnapshot: item.name, unitPrice: item.price, quantity, note };
  const found = jogos.find((candidate) => candidate.id === itemId);
  return { id, kind: "GAME", menuItemId: null, gameId: itemId, nameSnapshot: found?.name ?? "Jogo", unitPrice: 0, quantity, note };
};
const tab = (id: string, user: DemoPerson, cardNumber: string, minutes: number, closed = false): OrderTab => ({
  id, userId: user.id, customerName: user.name, cardNumber, status: closed ? "CLOSED" : "OPEN", openedAt: minutesAgo(minutes), closedAt: closed ? minutesAgo(20) : null,
});
export const tabs: OrderTab[] = [tab("t-ana", ana, "27", 80), tab("t-jp", jp, "14", 65), tab("t-lu", lu, "08", 50), tab("t-marcos", marcos, "31", 190, true)];
const order = (id: string, tabId: string, status: OrderStatus, minutes: number, tableLabel: string, items: OrderItem[], note: string | null = null): Order => ({
  id, tabId, status, tableLabel, note, canceledReason: null, createdAt: minutesAgo(minutes), items,
});
export const orders: Order[] = [
  order("o1", "t-ana", "PREPARING", 6, "4", [line("l1", "f1", 1), line("l2", "d1", 2)]),
  order("o2", "t-ana", "DONE", 72, "4", [line("l3", "g1", 1)]),
  order("o3", "t-jp", "PENDING", 3, "2", [line("l4", "s1", 2), line("l5", "d2", 1, "pouco gelo")]),
  order("o4", "t-lu", "PENDING", 1, "6", [{ id: "l6", kind: "HELP", menuItemId: null, gameId: "g6", nameSnapshot: "Ajuda com Wingspan", unitPrice: 0, quantity: 1, note: "como funciona a pontuação das rodadas?" }]),
  order("o5", "t-lu", "PREPARING", 14, "6", [line("l7", "f3", 1), line("l8", "d3", 1)], "sem cebola"),
  order("o6", "t-marcos", "DONE", 120, "1", [line("l9", "f2", 1), line("l10", "d1", 1)]),
];
export const surpriseOrder: Order = order("o7", "t-jp", "PENDING", 0, "2", [line("l11", "g3", 1), line("l12", "d1", 1)]);

export const presentIds = ["ana", "jp", "lu", "theo", "carol"];

export const playCalls: PlayCall[] = [
  { id: "pc1", title: "Dixit na mesa 6", mode: "NOW", status: "OPEN", scheduledFor: null, slotsNeeded: 2, note: "Ensinamos as regras.", createdAt: minutesAgo(15), game: { id: "g2", name: "Dixit", imageUrl: null }, creator: lu, members: [carol], isCreator: false, isMember: false, chatId: null },
  { id: "pc2", title: "Wingspan para iniciantes", mode: "SCHEDULED", status: "OPEN", scheduledFor: onDay(3, 19), slotsNeeded: 3, note: null, createdAt: daysAgo(1), game: { id: "g6", name: "Wingspan", imageUrl: null }, creator: theo, members: [bia], isCreator: false, isMember: false, chatId: null },
];

const ranking = (list: [DemoPerson, number][]): RankingEntry[] => list.map(([user, score], index) => ({ position: index + 1, score, createdAt: daysAgo(index + 1), user }));
const today = new Date();
const monthOf = (offset: number) => {
  const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
};
export const rankings: Record<string, RankingEntry[]> = {
  mg1: ranking([[jp, 98], [bia, 95], [ana, 92], [theo, 81], [carol, 77], [marcos, 64]]),
  mg2: ranking([[theo, 142], [lu, 128]]),
  mg0: ranking([[ana, 61], [jp, 58], [rafa, 55]]),
};
const standing = (id: string, offset: number, gameId: string, prizes: string[], rules: string): MonthlyGameStanding => ({
  id, ...monthOf(offset), gameId, game: jogos.find((item) => item.id === gameId) ?? jogos[0], prizeFirst: prizes[0], prizeSecond: prizes[1], prizeThird: prizes[2], rules,
  podium: rankings[id].slice(0, 3), totalPlayers: rankings[id].length, myEntry: rankings[id].find((entry) => entry.user.id === "ana") ?? null,
});
export const monthlyGames: MonthlyGameStanding[] = [
  standing("mg1", 0, "g1", ["300 moedas", "150 moedas", "Um café"], "Vale a pontuação final de uma partida com três ou mais jogadores. Mande a foto do placar."),
  standing("mg2", 0, "g6", ["Uma expansão emprestada", "100 moedas", "Um brownie"], "Vale a pontuação final, incluindo os objetivos de rodada."),
  standing("mg0", -1, "g7", ["200 moedas", "100 moedas", "Um cookie"], "Vale a pontuação final com os bilhetes."),
];
export const scores: MonthlyGameScore[] = [
  { id: "sc1", monthlyGameId: "mg1", monthlyGame: monthlyGames[0], score: 92, status: "APPROVED", createdAt: daysAgo(3), user: ana, note: "Mesa 4, com JP e Bia." },
  { id: "sc2", monthlyGameId: "mg2", monthlyGame: monthlyGames[1], score: 88, status: "PENDING", createdAt: daysAgo(1), user: ana },
  { id: "sc3", monthlyGameId: "mg1", monthlyGame: monthlyGames[0], score: 84, status: "PENDING", createdAt: minutesAgo(200), user: carol, note: "Com foto do placar no balcão." },
];

export const recommendations = [
  { id: "g6", name: "Wingspan", imageUrl: null, reason: "Você marcou que quer jogar" },
  { id: "g5", name: "Pandemic", imageUrl: null, reason: "Quem gosta de Azul também joga" },
  { id: "g7", name: "Ticket to Ride", imageUrl: null, reason: "Popular entre seus amigos" },
];
export const gamePlays: GamePlayItem[] = [
  { id: "gp1", playedAt: daysAgo(1), source: "ORDER", note: null, game: { id: "g1", name: "Azul", imageUrl: null }, author: ana, players: [jp, bia] },
  { id: "gp2", playedAt: daysAgo(6), source: "MANUAL", note: "Perdemos na última carta.", game: { id: "g5", name: "Pandemic", imageUrl: null }, author: ana, players: [bia, lu] },
  { id: "gp3", playedAt: daysAgo(11), source: "ORDER", note: null, game: { id: "g3", name: "Catan", imageUrl: null }, author: jp, players: [ana, marcos] },
];

export const rarities = [
  { id: "r1", name: "Comum", color: "#8D8170" },
  { id: "r2", name: "Rara", color: "#7CC8B4" },
  { id: "r3", name: "Épica", color: "#B9D531" },
  { id: "r4", name: "Lendária", color: "#E3156B" },
];
interface DemoAchievement {
  id: string;
  title: string;
  description: string | null;
  condition: string | null;
  rarity: (typeof rarities)[number];
  isObtained: boolean;
  isHighlighted: boolean;
  obtainedPercentage: number;
  progress?: { current: number; target: number };
  icon: string;
}

export const achievements: DemoAchievement[] = [
  { id: "a1", title: "Figurinha carimbada", description: null, condition: "evento.checkin.10", rarity: rarities[3], isObtained: true, isHighlighted: true, obtainedPercentage: 3, icon: "" },
  { id: "a2", title: "Alquimista", description: "Jogue cinco jogos diferentes.", condition: null, rarity: rarities[1], isObtained: true, isHighlighted: true, obtainedPercentage: 21, icon: "" },
  { id: "a3", title: "Mesa cheia", description: null, condition: "user.amigos.5", rarity: rarities[0], isObtained: true, isHighlighted: true, obtainedPercentage: 48, icon: "" },
  { id: "a4", title: "Da casa", description: null, condition: "loja.visitas.25", rarity: rarities[2], isObtained: false, isHighlighted: false, obtainedPercentage: 9, progress: { current: 17, target: 25 }, icon: "" },
  { id: "a5", title: "Arroz de festa", description: null, condition: "evento.checkin.20", rarity: rarities[2], isObtained: false, isHighlighted: false, obtainedPercentage: 6, progress: { current: 8, target: 20 }, icon: "" },
];

export const notifications = [
  { id: "n1", title: "Evento aprovado", message: "Quarta dos cooperativos já está na agenda.", icon: "check", isRead: false, createdAt: minutesAgo(30), data: { eventId: "e3" } },
  { id: "n2", title: "Conquista: Figurinha carimbada", message: "Você ganhou 50 moedas.", icon: "trophy", isRead: false, createdAt: minutesAgo(90), data: { achievementId: "a1" } },
  { id: "n3", title: "Torneio de Azul abriu inscrições", message: "Garanta sua vaga.", icon: "calendar", isRead: true, createdAt: daysAgo(2), data: { eventId: "e2" } },
];
export const preferences = ["chat", "event", "friend", "post", "achievement", "monthly-game", "order", "friend-arrived", "lfg", "general"].map((type) => ({ type, enabled: type !== "post" }));
export const friendRequests = [
  { id: "fr1", createdAt: minutesAgo(5), fromUser: rafa },
  { id: "fr2", createdAt: minutesAgo(200), fromUser: carol },
];

export const rewards = [
  { id: "rw1", title: "Café coado", price: 80, stock: 20 },
  { id: "rw2", title: "Uma hora de mesa", price: 200, stock: 8 },
  { id: "rw3", title: "Camiseta da Mipo", price: 900, stock: 3 },
];
export interface DemoRedemption {
  id: string;
  rewardTitle: string;
  price: number;
  status: "PENDING" | "DELIVERED";
  createdAt: string;
  user: DemoPerson;
}
export const redemptions: DemoRedemption[] = [
  { id: "rd1", rewardTitle: "Café coado", price: 80, status: "DELIVERED", createdAt: daysAgo(8), user: ana },
  { id: "rd2", rewardTitle: "Uma hora de mesa", price: 200, status: "PENDING", createdAt: minutesAgo(130), user: theo },
];

export const adminUsers = Object.values(people).map((user, index) => ({
  ...user,
  email: `${user.id}@exemplo.com`,
  coins: 340 - index * 35,
  role: user.id === "ana" ? "ADMIN" : user.id === "marcos" ? "WAITER" : "USER",
  banned: false,
  achievements: index % 2 === 0 ? [{ achievement: { id: "a2" } }] : [],
}));

export interface DemoTransaction {
  id: string;
  type: "in" | "out";
  description: string;
  value: number;
  createdAt: string;
}
export const transactions: DemoTransaction[] = [
  { id: "tr1", type: "in", description: "Torneio de Azul, inscrições", value: 480, createdAt: minutesAgo(60) },
  { id: "tr2", type: "in", description: "Comandas de sábado", value: 1260, createdAt: daysAgo(2) },
  { id: "tr3", type: "out", description: "Compra de jogos", value: 610, createdAt: daysAgo(4) },
  { id: "tr4", type: "out", description: "Reposição da cozinha", value: 330, createdAt: daysAgo(5) },
];
export const monthlyTotals = [-3, -2, -1, 0].map((offset, index) => {
  const { year, month } = monthOf(offset);
  return { month: `${year}-${String(month).padStart(2, "0")}`, totalIn: [4200, 5100, 4700, 1740][index], totalOut: [2900, 2600, 3100, 940][index] };
});

export const reports = [
  { id: "rp1", type: "POST", reason: "Propaganda", createdAt: minutesAgo(120), reporterUser: lu, reportedUser: { id: "perfil-novo", name: "Perfil novo", nickname: null, avatarUrl: null }, post: { content: "Vendo seguidores, chama no privado." } },
];
export const scheduled = [{ id: "sn1", title: "Torneio de Azul é amanhã", sendAt: onDay(1, 10), eventId: "e2" }];

export const visitStats = {
  totalVisits: 214,
  uniqueVisitors: 63,
  avgMinutes: 142,
  byWeekday: [48, 6, 14, 22, 26, 44, 54],
  byHour: Array.from({ length: 24 }, (_, hour) => [0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 8, 11, 14, 12, 18, 24, 26, 28, 31, 29, 24, 14, 6, 1][hour]),
  ranking: [jp, lu, theo, bia].map((user, index) => ({ user, visits: 14 - index * 2, distinctDays: 12 - index * 2, avgMinutes: 170 - index * 15, lastVisitAt: daysAgo(index) })),
};
export const reviewStats = {
  count: 38,
  average: 4.6,
  nps: 71,
  distribution: [1, 2, 3, 4, 5].map((stars, index) => ({ stars, count: [0, 1, 3, 8, 26][index] })),
  recentComments: [
    { rating: 5, comment: "Explicaram Wingspan com toda a calma do mundo.", createdAt: daysAgo(1), user: theo },
    { rating: 4, comment: "Só faltou mais tomada perto da mesa 2.", createdAt: daysAgo(3), user: carol },
  ],
  menuItems: [
    { name: "Brownie", average: 4.9, count: 17 },
    { name: "Torta de frango", average: 4.7, count: 12 },
  ],
};
