import type { ChatMessageItem } from "../screens/chat/chatTypes";
import type { MenuItem, Order, OrderItem, OrderStatus, TabWithOrders } from "../screens/loja/lojaTypes";
import type { PlayCall } from "../screens/loja/playCallsApi";
import * as seed from "./demoData";
import type { Namespace } from "./demoSocket";

type Params = Record<string, unknown>;
type Body = Record<string, unknown>;
type Broadcast = (namespace: Namespace, event: string, payload?: unknown) => void;
interface Request {
  ids: string[];
  params: Params;
  body: Body;
}

export class DemoError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const UNKNOWN_ROUTE = "Essa parte não está na demonstração.";

const ME = seed.people.ana;
const REPLY_TYPING_MS = 700;
const REPLY_MS = 2_400;
const KITCHEN_STARTS_MS = 12_000;
const KITCHEN_DELIVERS_MS = 40_000;
const SURPRISE_ORDER_MS = 6_000;

let nextId = 100;
const newId = (prefix: string) => `${prefix}-${nextId++}`;
const nowIso = () => new Date().toISOString();
const text = (value: unknown) => (typeof value === "string" ? value : "");
const same = (value: string | null | undefined, term: string) => Boolean(value?.toLowerCase().includes(term.toLowerCase()));
const page = <T>(data: T[], params: Params = {}) => {
  const skip = Number(params.skip ?? 0);
  const take = Number(params.take ?? 20);
  return { data: data.slice(skip, skip + take), total: data.length, skip, take, hasMore: skip + take < data.length };
};

function required<T>(value: T | undefined, message = "Isso não existe na demonstração."): T {
  if (value === undefined) throw new DemoError(404, message);
  return value;
}

export function createDemoServer(broadcast: Broadcast) {
  const db = structuredClone({
    profile: seed.profile, eventos: seed.eventos, jogos: seed.jogos, marks: seed.marks, posts: seed.posts, comments: seed.comments, chats: seed.chats, messages: seed.messages,
    menu: seed.cardapio, tabs: seed.tabs, orders: seed.orders, presentIds: seed.presentIds, playCalls: seed.playCalls, monthlyGames: seed.monthlyGames, scores: seed.scores,
    achievements: seed.achievements, rarities: seed.rarities, notifications: seed.notifications, preferences: seed.preferences, friendRequests: seed.friendRequests,
    rewards: seed.rewards, redemptions: seed.redemptions, users: seed.adminUsers, transactions: seed.transactions, reports: seed.reports, scheduled: seed.scheduled, gamePlays: seed.gamePlays,
  });
  const people = Object.values(seed.people);
  const friendIds = new Set(["jp", "lu", "marcos", "bia", "theo"]);
  const blockedIds = new Set<string>();
  const ordersByKey = new Map<string, Order>();
  let checkinCode = "demonstracao";
  let surpriseSent = false;
  let replyIndex = 0;

  const friends = () => people.filter((person) => friendIds.has(person.id));
  const tabTotal = (orders: Order[]) =>
    orders.filter((order) => order.status !== "CANCELED").reduce((sum, order) => sum + order.items.reduce((items, item) => items + item.unitPrice * item.quantity, 0), 0);
  const withOrders = (tab: (typeof db.tabs)[number]): TabWithOrders => {
    const orders = db.orders.filter((order) => order.tabId === tab.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { ...tab, orders, total: tabTotal(orders) };
  };
  const withTab = (order: Order): Order => ({ ...order, tab: db.tabs.find((tab) => tab.id === order.tabId) });
  const myOpenTab = () => db.tabs.find((tab) => tab.userId === ME.id && tab.status === "OPEN");
  const presence = () => ({
    count: db.presentIds.length,
    users: people.filter((person) => db.presentIds.includes(person.id)),
    me: { checkedIn: db.presentIds.includes(ME.id), checkedInAt: seed.minutesAgo(80) },
  });
  const setPresent = (userId: string, present: boolean) => {
    db.presentIds = db.presentIds.filter((id) => id !== userId);
    if (present) db.presentIds.push(userId);
    broadcast("/", "store:presence-changed");
    return { success: true };
  };
  const chatOf = (id: string) => required(db.chats.find((chat) => chat.id === id), "Conversa não encontrada.");
  const messagesOf = (chatId: string) => (db.messages[chatId] ??= []);

  function setOrderStatus(id: string, status: OrderStatus, reason?: string): Order {
    const order = required(db.orders.find((item) => item.id === id), "Pedido não encontrado.");
    order.status = status;
    order.canceledReason = status === "CANCELED" ? (reason ?? null) : null;
    broadcast("/", "order:updated", withTab(order));
    return withTab(order);
  }

  function advanceKitchen(id: string) {
    const advance = (from: OrderStatus, to: OrderStatus, delay: number) =>
      setTimeout(() => {
        if (db.orders.find((order) => order.id === id)?.status === from) setOrderStatus(id, to);
      }, delay);
    advance("PENDING", "PREPARING", KITCHEN_STARTS_MS);
    advance("PREPARING", "DONE", KITCHEN_DELIVERS_MS);
  }

  function createOrder(body: Body): Order {
    const key = text(body.clientId);
    const repeated = ordersByKey.get(key);
    if (repeated) return repeated;
    if (!db.presentIds.includes(ME.id)) throw new DemoError(400, "Faça check-in na loja antes de pedir.");
    const tab = myOpenTab();
    if (!tab) throw new DemoError(400, "Abra uma comanda antes de pedir.");
    const items = (body.items as { kind: OrderItem["kind"]; menuItemId?: string; gameId?: string; quantity: number; note?: string }[]).map((item): OrderItem => {
      const menuItem = db.menu.find((candidate) => candidate.id === item.menuItemId);
      const game = db.jogos.find((candidate) => candidate.id === item.gameId);
      return {
        id: newId("linha"), kind: item.kind, menuItemId: item.menuItemId ?? null, gameId: item.gameId ?? null, quantity: item.quantity, note: item.note ?? null,
        nameSnapshot: item.kind === "HELP" ? (game ? `Ajuda com ${game.name}` : "Ajuda na mesa") : (menuItem?.name ?? game?.name ?? "Item"), unitPrice: menuItem?.price ?? 0,
      };
    });
    const order: Order = { id: newId("pedido"), tabId: tab.id, status: "PENDING", tableLabel: text(body.tableLabel) || null, note: text(body.note) || null, canceledReason: null, createdAt: nowIso(), items };
    db.orders.unshift(order);
    if (key) ordersByKey.set(key, order);
    broadcast("/", "order:new", withTab(order));
    advanceKitchen(order.id);
    return order;
  }

  function addMessage(chatId: string, body: Body): ChatMessageItem {
    const list = messagesOf(chatId);
    const clientId = text(body.clientId) || undefined;
    const repeated = list.find((item) => clientId && item.clientId === clientId);
    if (repeated) return repeated;
    const quoted = list.find((item) => item.id === body.replyToId);
    const message: ChatMessageItem = {
      id: newId("msg"), clientId, chatId, userId: ME.id, user: ME, content: text(body.content), imageUrl: text(body.imageUrl) || null, createdAt: nowIso(), isRead: false, reactions: [],
      replyToId: quoted?.id ?? null, replyTo: quoted ? { id: quoted.id, userId: quoted.userId, content: quoted.content, imageUrl: quoted.imageUrl, user: quoted.user } : null,
    };
    list.unshift(message);
    answer(chatId);
    return message;
  }

  function answer(chatId: string) {
    const author = chatOf(chatId).members.find((item) => item.userId !== ME.id)?.user;
    if (!author) return;
    setTimeout(() => {
      broadcast("/chats", "message:marked-read", { chatId, userId: author.id });
      broadcast("/chats", "typing", { chatId, userId: author.id, isTyping: true });
    }, REPLY_TYPING_MS);
    setTimeout(() => {
      const reply: ChatMessageItem = { id: newId("msg"), chatId, userId: author.id, user: author, content: seed.replies[replyIndex++ % seed.replies.length], createdAt: nowIso(), isRead: true, reactions: [] };
      messagesOf(chatId).forEach((item) => (item.isRead = true));
      messagesOf(chatId).unshift(reply);
      broadcast("/chats", "typing", { chatId, userId: author.id, isTyping: false });
      broadcast("/chats", "message:new", reply);
      broadcast("/chats", "chat:list-update");
    }, REPLY_MS);
  }

  function changeMessage(id: string, change: (message: ChatMessageItem) => void): ChatMessageItem {
    const message = required(Object.values(db.messages).flat().find((item) => item.id === id), "Mensagem não encontrada.");
    change(message);
    return { ...message };
  }

  function privateChat(userId: string) {
    const existing = db.chats.find((chat) => chat.type === "PRIVATE" && chat.members.some((item) => item.userId === userId));
    if (existing) return existing;
    const other = required(people.find((person) => person.id === userId));
    const chat: (typeof db.chats)[number] = {
      id: newId("chat"), type: "PRIVATE", createdAt: nowIso(), unreadCount: 0,
      members: [ME, other].map((user) => ({ id: newId("membro"), userId: user.id, role: "MEMBER" as const, user })),
    };
    db.chats.unshift(chat);
    return chat;
  }

  const changePlayCall = (id: string, change: (call: PlayCall) => void) => {
    const call = required(db.playCalls.find((item) => item.id === id), "Chamado não encontrado.");
    change(call);
    call.isMember = call.members.some((item) => item.id === ME.id);
    if (call.status !== "CLOSED") call.status = call.members.length >= call.slotsNeeded ? "FULL" : "OPEN";
    return call;
  };
  const gameById = (id: string) => required(db.jogos.find((game) => game.id === id), "Jogo não encontrado.");
  const eventById = (id: string) => required(db.eventos.find((evento) => evento.id === id), "Evento não encontrado.");
  const patchIn = <T extends { id: string }>(list: T[], id: string, changes: Body): T => Object.assign(required(list.find((item) => item.id === id)), changes);
  const dropFrom = <T extends { id: string }>(list: T[], id: string) => {
    const index = list.findIndex((item) => item.id === id);
    if (index >= 0) list.splice(index, 1);
    return { success: true };
  };
  const ok = () => ({ success: true });
  const period = ({ params }: Request) => {
    const today = new Date();
    return { year: Number(params.year ?? today.getFullYear()), month: Number(params.month ?? today.getMonth() + 1) };
  };
  const feed = (list: typeof db.posts, params: Params) => page(list.map((post) => ({ ...post, commentCount: db.comments[post.id]?.length ?? 0 })), params);
  const profileOf = (id: string) => {
    if (id === ME.id) return db.profile;
    const person = required(people.find((item) => item.id === id), "Jogador não encontrado.");
    return { ...person, bio: "Topa qualquer jogo que caiba na mesa.", role: "USER" };
  };
  const like = (id: string, liked: boolean) => {
    const post = required(db.posts.find((item) => item.id === id));
    if (post.likedByUser !== liked) post.likeCount += liked ? 1 : -1;
    post.likedByUser = liked;
    return ok();
  };

  const routes: [string, string, (request: Request) => unknown][] = [
    ["post", "/auth/login", () => ({ access_token: "demonstracao", refresh_token: "demonstracao" })],
    ["post", "/auth/register", () => ({ access_token: "demonstracao", refresh_token: "demonstracao" })],
    ["post", "/auth/refresh", () => ({ access_token: "demonstracao", refresh_token: "demonstracao" })],
    ["post", "/auth/:acao", ok],
    ["patch", "/auth/password", ok],
    ["delete", "/auth/account", ok],
    ["get", "/legal/version", () => ({ version: seed.LEGAL_VERSION, minAge: 18 })],

    ["get", "/users/profile", () => db.profile],
    ["patch", "/users/profile", ({ body }) => Object.assign(db.profile, body)],
    ["get", "/users/me/export", () => db.profile],
    ["patch", "/users/me/:campo", ok],
    ["patch", "/users/notification-token", ok],
    ["get", "/users/admin/list", ({ params }) => ({ data: page(db.users.filter((user) => same(user.name, text(params.search)) || same(user.nickname, text(params.search))), params).data, total: db.users.length })],
    ["patch", "/users/:id/role", ({ ids, body }) => patchIn(db.users, ids[0], { role: body.role })],
    ["patch", "/users/:id/ban", ({ ids, body }) => patchIn(db.users, ids[0], { banned: body.banned })],
    ["patch", "/users/:id/coins", ({ ids, body }) => {
      const user = required(db.users.find((item) => item.id === ids[0]));
      if (user.coins + Number(body.amount) < 0) throw new DemoError(400, "O jogador não tem moedas suficientes para retirar.");
      user.coins += Number(body.amount);
      return user;
    }],
    ["get", "/users/:id", ({ ids }) => profileOf(ids[0])],

    ["get", "/events", () => db.eventos.filter((evento) => evento.status === "APPROVED")],
    ["get", "/events/pending", () => db.eventos.filter((evento) => evento.status === "PENDING")],
    ["get", "/events/admin/all", () => db.eventos],
    ["post", "/events", ({ body }) => {
      const evento = { ...(body as Omit<seed.DemoEvento, "id">), id: newId("evento"), status: "APPROVED", participants: [], checkedInUserIds: [], creator: { id: ME.id, name: ME.name } };
      db.eventos.push(evento);
      return evento;
    }],
    ["post", "/events/:id/toggle", ({ ids }) => {
      const evento = eventById(ids[0]);
      const going = evento.participants ?? [];
      evento.participants = going.some((person) => person.id === ME.id) ? going.filter((person) => person.id !== ME.id) : [...going, ME];
      return evento;
    }],
    ["post", "/events/:id/checkin", ({ ids }) => {
      const evento = eventById(ids[0]);
      if (evento.checkedInUserIds?.includes(ME.id)) throw new DemoError(400, "Você já fez check-in neste evento.");
      evento.checkedInUserIds = [...(evento.checkedInUserIds ?? []), ME.id];
      return evento;
    }],
    ["patch", "/events/:id/approve", ({ ids }) => patchIn(db.eventos, ids[0], { status: "APPROVED" })],
    ["patch", "/events/:id/reject", ({ ids }) => patchIn(db.eventos, ids[0], { status: "REPROVED" })],
    ["patch", "/events/:id", ({ ids, body }) => patchIn(db.eventos, ids[0], body)],
    ["delete", "/events/:id", ({ ids }) => dropFrom(db.eventos, ids[0])],

    ["get", "/games", ({ params }) =>
      db.jogos.filter((game) => {
        const players = Number(params.players);
        return (
          (!params.isFeatured || game.isFeatured) &&
          (!params.category || [game.category].flat().includes(text(params.category))) &&
          same(game.name, text(params.search)) &&
          (!players || (players >= (game.minPlayers ?? 1) && players <= (game.maxPlayers ?? 99)))
        );
      })],
    ["get", "/games/me/marks", () => db.marks],
    ["put", "/games/:id/my-mark", ({ ids, body }) => {
      const mark = db.marks.find((item) => item.gameId === ids[0]);
      if (mark) return Object.assign(mark, body);
      const created = { id: newId("marca"), gameId: ids[0], isFavorite: false, wantsToPlay: false, rating: null, review: null, ...body };
      db.marks.push(created);
      return created;
    }],
    ["get", "/games/:id/reviews", ({ params }) => page(seed.reviews, params)],
    ["get", "/games/:id", ({ ids }) => gameById(ids[0])],
    ["post", "/games", ({ body }) => {
      const game: seed.DemoGame = { ratingAverage: null, ratingCount: 0, active: true, name: "Jogo novo", ...body, id: newId("jogo") };
      db.jogos.push(game);
      return game;
    }],
    ["patch", "/games/:id/feature", ({ ids }) => patchIn(db.jogos, ids[0], { isFeatured: !gameById(ids[0]).isFeatured })],
    ["patch", "/games/:id", ({ ids, body }) => patchIn(db.jogos, ids[0], body)],
    ["delete", "/games/:id", ({ ids }) => dropFrom(db.jogos, ids[0])],

    ["get", "/posts/feed", ({ params }) => feed(db.posts, params)],
    ["get", "/posts/user/:id", ({ ids, params }) => feed(db.posts.filter((post) => post.user.id === ids[0]), params)],
    ["get", "/posts/:id/comments", ({ ids, params }) => page(db.comments[ids[0]] ?? [], params)],
    ["post", "/posts/:id/comments", ({ ids, body }) => {
      const comment = { id: newId("comentario"), content: text(body.content), createdAt: nowIso(), user: ME };
      (db.comments[ids[0]] ??= []).push(comment);
      return comment;
    }],
    ["patch", "/posts/comments/:id", ({ ids, body }) => patchIn(Object.values(db.comments).flat(), ids[0], body)],
    ["delete", "/posts/comments/:id", ({ ids }) => {
      Object.values(db.comments).forEach((list) => dropFrom(list, ids[0]));
      return ok();
    }],
    ["post", "/posts/:id/like", ({ ids }) => like(ids[0], true)],
    ["delete", "/posts/:id/like", ({ ids }) => like(ids[0], false)],
    ["get", "/posts/:id", ({ ids }) => required(db.posts.find((post) => post.id === ids[0]))],
    ["post", "/posts", ({ body }) => {
      const post = { id: newId("post"), content: text(body.content), imageUrl: text(body.imageUrl) || null, createdAt: nowIso(), user: ME, likeCount: 0, likedByUser: false };
      db.posts.unshift(post);
      return post;
    }],
    ["patch", "/posts/:id", ({ ids, body }) => patchIn(db.posts, ids[0], body)],
    ["delete", "/posts/:id", ({ ids }) => dropFrom(db.posts, ids[0])],

    ["get", "/chats", ({ params }) => {
      const list = db.chats.map((chat) => ({ ...chat, lastMessage: messagesOf(chat.id)[0] ?? null }));
      return page(list.sort((a, b) => (b.lastMessage?.createdAt ?? b.createdAt).localeCompare(a.lastMessage?.createdAt ?? a.createdAt)), params);
    }],
    ["post", "/chats/private/:id", ({ ids }) => privateChat(ids[0])],
    ["post", "/chats/group", ({ body }) => {
      const chat: (typeof db.chats)[number] = {
        id: newId("grupo"), type: "GROUP", name: text(body.name), description: text(body.description), imageUrl: text(body.imageUrl) || null, createdAt: nowIso(), unreadCount: 0,
        members: [{ id: newId("membro"), userId: ME.id, role: "ADMIN", user: ME }],
      };
      db.chats.unshift(chat);
      return chat;
    }],
    ["patch", "/chats/messages/:id", ({ ids, body }) => changeMessage(ids[0], (message) => Object.assign(message, { content: text(body.content), isEdited: true }))],
    ["delete", "/chats/messages/:id", ({ ids }) => changeMessage(ids[0], (message) => Object.assign(message, { content: "", imageUrl: null, isDeleted: true }))],
    ["post", "/chats/messages/:id/reactions", ({ ids, body }) => changeMessage(ids[0], (message) => {
      const reaction = { userId: ME.id, emoji: text(body.emoji) };
      const others = (message.reactions ?? []).filter((item) => item.userId !== ME.id);
      const removing = message.reactions?.some((item) => item.userId === ME.id && item.emoji === reaction.emoji);
      message.reactions = removing ? others : [...others, reaction];
    })],
    ["get", "/chats/:id/messages", ({ ids }) => ({ data: messagesOf(ids[0]), hasMore: false, nextCursor: null })],
    ["post", "/chats/:id/messages", ({ ids, body }) => addMessage(ids[0], body)],
    ["post", "/chats/:id/mark-as-read", ({ ids }) => Object.assign(chatOf(ids[0]), { unreadCount: 0 })],
    ["patch", "/chats/:id/my-background", ({ ids, body }) => Object.assign(required(chatOf(ids[0]).members.find((item) => item.userId === ME.id)), { backgroundTheme: text(body.theme) || null })],
    ["patch", "/chats/:id/my-color", ({ ids, body }) => Object.assign(required(chatOf(ids[0]).members.find((item) => item.userId === ME.id)), { customColor: text(body.color) || null })],
    ["patch", "/chats/:id/members/:membro/promote", ({ ids }) => Object.assign(required(chatOf(ids[0]).members.find((item) => item.userId === ids[1])), { role: "ADMIN" })],
    ["post", "/chats/:id/members", ({ ids, body }) => {
      const chat = chatOf(ids[0]);
      const added = people.filter((person) => (body.memberIds as string[]).includes(person.id));
      chat.members.push(...added.map((user) => ({ id: newId("membro"), userId: user.id, role: "MEMBER" as const, user })));
      return chat;
    }],
    ["delete", "/chats/:id/members/:membro", ({ ids }) => {
      const chat = chatOf(ids[0]);
      chat.members = chat.members.filter((item) => item.userId !== ids[1]);
      return chat;
    }],
    ["post", "/chats/:id/leave", ({ ids }) => dropFrom(db.chats, ids[0])],
    ["get", "/chats/:id", ({ ids }) => chatOf(ids[0])],
    ["patch", "/chats/:id", ({ ids, body }) => patchIn(db.chats, ids[0], body)],

    ["get", "/friends", ({ params }) => page(friends(), params)],
    ["get", "/friends/available/users", () => page(people.filter((person) => person.id !== ME.id && !friendIds.has(person.id)))],
    ["get", "/friends/search", ({ params }) => page(people.filter((person) => person.id !== ME.id && (same(person.name, text(params.q)) || same(person.nickname, text(params.q)))))],
    ["get", "/friends/requests/pending", ({ params }) => page(db.friendRequests, params)],
    ["get", "/friends/blocked", () => page(people.filter((person) => blockedIds.has(person.id)))],
    ["get", "/friends/:id/status", ({ ids }) => ({ id: ids[0], status: blockedIds.has(ids[0]) ? "BLOCKED" : friendIds.has(ids[0]) ? "ACCEPTED" : "NONE" })],
    ["post", "/friends/request", ({ body }) => {
      friendIds.add(text(body.friendId));
      return ok();
    }],
    ["post", "/friends/:id/accept", ({ ids }) => {
      const request = db.friendRequests.find((item) => item.id === ids[0]);
      if (request) friendIds.add(request.fromUser.id);
      return dropFrom(db.friendRequests, ids[0]);
    }],
    ["delete", "/friends/:id/reject", ({ ids }) => dropFrom(db.friendRequests, ids[0])],
    ["post", "/friends/:id/block", ({ ids }) => {
      friendIds.delete(ids[0]);
      blockedIds.add(ids[0]);
      return ok();
    }],
    ["delete", "/friends/:id", ({ ids }) => {
      friendIds.delete(ids[0]);
      blockedIds.delete(ids[0]);
      return ok();
    }],

    ["get", "/notifications", ({ params }) => page(db.notifications, params)],
    ["patch", "/notifications/read-all", () => {
      db.notifications.forEach((item) => (item.isRead = true));
      return ok();
    }],
    ["get", "/notifications/preferences", () => db.preferences],
    ["patch", "/notifications/preferences", ({ body }) => {
      db.preferences = db.preferences.map((item) => (item.type === body.type ? { ...item, enabled: Boolean(body.enabled) } : item));
      return db.preferences;
    }],
    ["get", "/notifications/scheduled", () => db.scheduled],
    ["delete", "/notifications/scheduled/:id", ({ ids }) => dropFrom(db.scheduled, ids[0])],
    ["post", "/notifications/admin-broadcast", ({ body }) => {
      if (body.sendAt) db.scheduled.push({ id: newId("aviso"), title: text(body.title), sendAt: text(body.sendAt), eventId: text(body.eventId) });
      else db.notifications.unshift({ id: newId("aviso"), title: text(body.title), message: text(body.message), icon: "calendar", isRead: false, createdAt: nowIso(), data: { eventId: "" } });
      broadcast("/", "notification:new");
      return ok();
    }],
    ["delete", "/notifications/:id", ({ ids }) => dropFrom(db.notifications, ids[0])],
    ["delete", "/notifications", () => {
      db.notifications = [];
      return ok();
    }],

    ["get", "/achievements", () => db.achievements],
    ["get", "/achievements/me", () => db.achievements],
    ["get", "/achievements/rarities", () => db.rarities],
    ["patch", "/achievements/rarities/order", ({ body }) => {
      const ids = body.rarityIds as string[];
      db.rarities.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      return db.rarities;
    }],
    ["post", "/achievements/rarities", ({ body }) => db.rarities.push({ id: newId("raridade"), name: text(body.name), color: text(body.color) })],
    ["patch", "/achievements/rarities/:id", ({ ids, body }) => patchIn(db.rarities, ids[0], body)],
    ["delete", "/achievements/rarities/:id", ({ ids }) => dropFrom(db.rarities, ids[0])],
    ["post", "/achievements/highlights", ({ body }) => {
      const ids = body.achievementIds as string[];
      db.achievements.forEach((item) => (item.isHighlighted = ids.includes(item.id)));
      return ok();
    }],
    ["post", "/achievements/award", ({ body }) => {
      db.users.filter((user) => (body.userIds as string[]).includes(user.id)).forEach((user) => user.achievements.push({ achievement: { id: text(body.achievementId) } }));
      return ok();
    }],
    ["delete", "/achievements/:id/user/:pessoa", ({ ids }) => {
      const user = required(db.users.find((item) => item.id === ids[1]));
      user.achievements = user.achievements.filter((owned) => owned.achievement.id !== ids[0]);
      return ok();
    }],
    ["post", "/achievements", ({ body }) => {
      const rarity = db.rarities.find((item) => item.id === body.rarityId) ?? db.rarities[0];
      db.achievements.push({ id: newId("conquista"), title: text(body.title), description: text(body.description), condition: text(body.condition) || null, icon: text(body.icon), rarity, isObtained: false, isHighlighted: false, obtainedPercentage: 0 });
      return ok();
    }],
    ["patch", "/achievements/:id", ({ ids, body }) => patchIn(db.achievements, ids[0], { ...body, rarity: db.rarities.find((item) => item.id === body.rarityId) ?? db.rarities[0] })],
    ["delete", "/achievements/:id", ({ ids }) => dropFrom(db.achievements, ids[0])],

    ["get", "/menu", ({ params }) => db.menu.filter((item) => (params.all || item.available) && (!params.dailySpecial || item.dailySpecial))],
    ["post", "/menu", ({ body }) => {
      const item = { id: newId("item"), description: null, imageUrl: null, available: true, dailySpecial: false, sortOrder: 0, ...body } as MenuItem;
      db.menu.push(item);
      return item;
    }],
    ["patch", "/menu/:id", ({ ids, body }) => patchIn(db.menu, ids[0], body)],
    ["delete", "/menu/:id", ({ ids }) => dropFrom(db.menu, ids[0])],

    ["get", "/orders/tabs/mine", () => {
      const tab = myOpenTab();
      return tab ? withOrders(tab) : null;
    }],
    ["post", "/orders/tabs", ({ body }) => {
      const open = myOpenTab();
      if (open) return open;
      if (!db.presentIds.includes(ME.id)) throw new DemoError(400, "Faça check-in na loja antes de pedir.");
      const tab = { id: newId("comanda"), userId: ME.id, customerName: text(body.customerName), cardNumber: text(body.cardNumber), status: "OPEN" as const, openedAt: nowIso(), closedAt: null };
      db.tabs.unshift(tab);
      return tab;
    }],
    ["patch", "/orders/tabs/:id/close", ({ ids }) => {
      const tab = Object.assign(required(db.tabs.find((item) => item.id === ids[0])), { status: "CLOSED" as const, closedAt: nowIso() });
      setPresent(tab.userId, false);
      broadcast("/", "tab:closed", tab);
      return tab;
    }],
    ["get", "/orders/staff/feed", () => {
      if (!surpriseSent) {
        surpriseSent = true;
        setTimeout(() => {
          const order = { ...structuredClone(seed.surpriseOrder), createdAt: nowIso() };
          db.orders.unshift(order);
          broadcast("/", "order:new", withTab(order));
        }, SURPRISE_ORDER_MS);
      }
      return db.orders.map(withTab);
    }],
    ["get", "/orders/staff/today", () => db.tabs.map(withOrders)],
    ["patch", "/orders/:id/status", ({ ids, body }) => setOrderStatus(ids[0], body.status as OrderStatus, text(body.reason))],
    ["post", "/orders", ({ body }) => createOrder(body)],
    ["delete", "/orders/:id", ({ ids }) => setOrderStatus(ids[0], "CANCELED", "Cancelado por você")],

    ["get", "/store/present", presence],
    ["post", "/store/check-in", () => setPresent(ME.id, true)],
    ["post", "/store/check-out", () => setPresent(ME.id, false)],
    ["get", "/store/staff/users", ({ params }) => {
      const term = text(params.search);
      return people
        .filter((person) => (term ? same(person.name, term) || same(person.nickname, term) : db.presentIds.includes(person.id)))
        .map((person) => ({ ...person, checkedIn: db.presentIds.includes(person.id), checkedInAt: null }));
    }],
    ["post", "/store/staff-check-in", ({ body }) => setPresent(text(body.userId), true)],
    ["post", "/store/staff-check-out/:id", ({ ids }) => setPresent(ids[0], false)],
    ["get", "/store/code", () => ({ code: checkinCode, qrContent: `mipo://checkin/${checkinCode}`, createdAt: seed.minutesAgo(60) })],
    ["post", "/store/code/rotate", () => {
      checkinCode = newId("demonstracao");
      return { code: checkinCode, qrContent: `mipo://checkin/${checkinCode}`, createdAt: nowIso() };
    }],
    ["get", "/store/stats", (request) => ({ ...seed.visitStats, ...period(request) })],
    ["get", "/store/stats/export", () => ({ csv: "jogador;visitas\njp;14\nlu;12" })],

    ["get", "/play-calls", ({ params }) => db.playCalls.filter((call) => call.mode === params.mode && call.status !== "CLOSED")],
    ["get", "/play-calls/:id", ({ ids }) => required(db.playCalls.find((call) => call.id === ids[0]))],
    ["post", "/play-calls", ({ body }) => {
      const game = db.jogos.find((item) => item.id === body.gameId);
      const call: PlayCall = {
        id: newId("chamado"), title: text(body.title) || game?.name || "Mesa aberta", mode: body.mode === "SCHEDULED" ? "SCHEDULED" : "NOW", status: "OPEN", scheduledFor: text(body.scheduledFor) || null,
        slotsNeeded: Number(body.slotsNeeded), note: text(body.note) || null, createdAt: nowIso(), game: game ? { id: game.id, name: game.name, imageUrl: null } : null, creator: ME, members: [], isCreator: true, isMember: false, chatId: null,
      };
      db.playCalls.unshift(call);
      return call;
    }],
    ["post", "/play-calls/:id/join", ({ ids }) => changePlayCall(ids[0], (call) => call.members.push(ME))],
    ["post", "/play-calls/:id/leave", ({ ids }) => changePlayCall(ids[0], (call) => (call.members = call.members.filter((item) => item.id !== ME.id)))],
    ["patch", "/play-calls/:id/close", ({ ids }) => changePlayCall(ids[0], (call) => (call.status = "CLOSED"))],

    ["get", "/monthly-games", (request) => {
      const { year, month } = period(request);
      const today = new Date();
      return { year, month, isCurrent: year === today.getFullYear() && month === today.getMonth() + 1, games: db.monthlyGames.filter((game) => game.year === year && game.month === month) };
    }],
    ["get", "/monthly-games/history", ({ params }) => page(db.monthlyGames.filter((game) => game.month !== new Date().getMonth() + 1), params)],
    ["get", "/monthly-games/scores/mine", ({ params }) => page(db.scores.filter((score) => score.user?.id === ME.id), params)],
    ["get", "/monthly-games/scores/pending", ({ params }) => page(db.scores.filter((score) => score.status === "PENDING"), params)],
    ["patch", "/monthly-games/scores/:id/approve", ({ ids }) => patchIn(db.scores, ids[0], { status: "APPROVED" })],
    ["patch", "/monthly-games/scores/:id/reject", ({ ids, body }) => patchIn(db.scores, ids[0], { status: "REJECTED", rejectionReason: text(body.reason) })],
    ["get", "/monthly-games/:id/ranking", ({ ids, params }) => page(seed.rankings[ids[0]] ?? [], params)],
    ["post", "/monthly-games/:id/scores", ({ ids, body }) => db.scores.unshift({
      id: newId("placar"), monthlyGameId: ids[0], monthlyGame: required(db.monthlyGames.find((game) => game.id === ids[0])), score: Number(body.score), note: text(body.note) || null, status: "PENDING", createdAt: nowIso(), user: ME,
    })],
    ["post", "/monthly-games/:id/scores/manual", ok],
    ["post", "/monthly-games", ({ body }) => {
      const game = gameById(text(body.gameId));
      return db.monthlyGames.push({ id: newId("mes"), year: Number(body.year), month: Number(body.month), gameId: game.id, game, prizeFirst: text(body.prizeFirst), prizeSecond: text(body.prizeSecond), prizeThird: text(body.prizeThird), rules: text(body.rules), podium: [], totalPlayers: 0, myEntry: null });
    }],
    ["patch", "/monthly-games/:id", ({ ids, body }) => patchIn(db.monthlyGames, ids[0], body)],
    ["delete", "/monthly-games/:id", ({ ids }) => dropFrom(db.monthlyGames, ids[0])],

    ["get", "/game-plays/recommendations", () => seed.recommendations],
    ["get", "/game-plays/mine", ({ params }) => plays(db.gamePlays, params)],
    ["get", "/game-plays/users/:id", ({ ids, params }) => plays(db.gamePlays.filter((play) => play.author?.id === ids[0] || play.players.some((player) => player?.id === ids[0])), params)],
    ["post", "/game-plays/games/:id", ({ ids, body }) => db.gamePlays.unshift({
      id: newId("partida"), playedAt: text(body.playedAt), source: "MANUAL", note: text(body.note) || null, game: { id: ids[0], name: gameById(ids[0]).name, imageUrl: null }, author: ME, players: people.filter((person) => (body.playerIds as string[]).includes(person.id)),
    })],

    ["get", "/reviews/pending", () => null],
    ["post", "/reviews/visits/:id", ok],
    ["post", "/reviews/orders/:id", ok],
    ["get", "/reviews/stats", (request) => ({ ...seed.reviewStats, ...period(request) })],
    ["get", "/reviews/stats/export", () => ({ csv: "nota;quantidade\n5;26\n4;8" })],

    ["get", "/rewards", () => db.rewards],
    ["get", "/rewards/redemptions/me", () => db.redemptions.filter((item) => item.user.id === ME.id)],
    ["get", "/rewards/redemptions", ({ params }) => db.redemptions.filter((item) => !params.status || item.status === params.status)],
    ["patch", "/rewards/redemptions/:id/deliver", ({ ids }) => patchIn(db.redemptions, ids[0], { status: "DELIVERED" })],
    ["post", "/rewards/:id/redeem", ({ ids }) => {
      const reward = required(db.rewards.find((item) => item.id === ids[0]));
      if (db.profile.coins < reward.price) throw new DemoError(400, "Você ainda não tem moedas para esse prêmio.");
      db.profile.coins -= reward.price;
      reward.stock -= 1;
      return db.redemptions.unshift({ id: newId("resgate"), rewardTitle: reward.title, price: reward.price, status: "PENDING", createdAt: nowIso(), user: ME });
    }],
    ["post", "/rewards", ({ body }) => db.rewards.push({ id: newId("premio"), title: text(body.title), price: Number(body.price), stock: Number(body.stock) })],
    ["delete", "/rewards/:id", ({ ids }) => dropFrom(db.rewards, ids[0])],

    ["get", "/finance/summary", () => {
      const sum = (type: "in" | "out") => db.transactions.filter((item) => item.type === type).reduce((total, item) => total + Number(item.value), 0);
      return { totalIn: sum("in"), totalOut: sum("out"), balance: sum("in") - sum("out") };
    }],
    ["get", "/finance/monthly", () => seed.monthlyTotals],
    ["get", "/finance/transactions", () => db.transactions],
    ["get", "/finance/export", () => ({ csv: db.transactions.map((item) => `${item.description};${item.value}`).join("\n") })],
    ["post", "/finance/transactions", ({ body }) => db.transactions.unshift({ id: newId("lancamento"), type: body.type === "out" ? "out" : "in", description: text(body.description), value: Number(body.value), createdAt: nowIso() })],
    ["patch", "/finance/transactions/:id", ({ ids, body }) => patchIn(db.transactions, ids[0], { ...body, value: Number(body.value) })],
    ["delete", "/finance/transactions/:id", ({ ids }) => dropFrom(db.transactions, ids[0])],

    ["get", "/reports", () => db.reports],
    ["post", "/reports", ok],
    ["patch", "/reports/:id/:acao", ({ ids }) => dropFrom(db.reports, ids[0])],
    ["post", "/uploads/:tipo", () => ({ url: "" })],
  ];

  function plays(list: typeof db.gamePlays, params: Params) {
    const count = new Map<string, { id: string; name: string; imageUrl: string | null; plays: number }>();
    for (const { game } of list) count.set(game.id, { ...game, plays: (count.get(game.id)?.plays ?? 0) + 1 });
    return { ...page(list, params), summary: { totalPlays: list.length, distinctGames: count.size, playsThisMonth: list.length, topGames: [...count.values()].sort((a, b) => b.plays - a.plays).slice(0, 3) } };
  }

  const compiled = routes.map(([method, path, handler]) => ({ method, pattern: new RegExp(`^${path.replace(/:[a-z]+/g, "([^/]+)")}$`), handler }));

  return {
    handle(method: string, url: string, params: Params, body: Body): unknown {
      const [path, search = ""] = url.split("?");
      for (const { method: expected, pattern, handler } of compiled) {
        const match = expected === method ? pattern.exec(path) : null;
        if (match) return handler({ ids: match.slice(1), params: { ...Object.fromEntries(new URLSearchParams(search)), ...params }, body });
      }
      throw new DemoError(404, UNKNOWN_ROUTE);
    },
    async acknowledge(event: string, payload: Body): Promise<unknown> {
      if (event === "message:send") return { success: true, message: structuredClone(addMessage(text(payload.chatId), payload)) };
      if (event === "message:mark-read") {
        chatOf(text(payload.chatId)).unreadCount = 0;
        broadcast("/chats", "chat:list-update");
      }
      if (event === "presence:watch") return { userId: payload.userId, online: true, lastSeenAt: null };
      return { success: true };
    },
  };
}
