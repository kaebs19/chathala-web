"use client";

import { create } from "zustand";
import type { Socket } from "socket.io-client";
import { getSocket } from "@/lib/socket";
import type { LudoAck, LudoBubble, LudoPlayer, LudoDaily, LudoEnded, LudoGame, LudoLeague, LudoLeagueInfo, LudoMode, LudoRoom, LudoStoreInfo, LudoWallet } from "@/lib/ludo/types";

// هلا لودو على الويب: على اتصال السوكت نفسه الذي تستعمله المحادثات (utils/ludo/socketHandlers.js).
// كل فعل يُرسل ack ({ ok, … } أو { ok:false, code, message }) والتحديثات تصل بأحداث ludo:*.
// ⚠️ attach() يُنادى لكل سوكت جديد (useRealtime) — disconnectSocket يمسح كل المستمعين.

const ACK_TIMEOUT = 12000;

export type LudoQueue = { mode: LudoMode; size: number; league: LudoLeague | null; since: number; botFillMs: number };

interface LudoState {
  wallet: LudoWallet | null;
  leagues: LudoLeagueInfo[];
  leagueBanUntil: number | null;
  /** فرق ساعة الخادم عن الجهاز (ms) — للمؤقّتات */
  skew: number;
  game: LudoGame | null;
  ended: LudoEnded | null;
  room: LudoRoom | null;
  queue: LudoQueue | null;
  /** أُخرج من الطابور (الرصيد لم يعد يكفي) */
  dropped: string | null;
  daily: LudoDaily | null;
  store: LudoStoreInfo | null;
  /** عبارات/ملصقات/رسائل ظاهرة الآن فوق أصحابها (4ث) */
  bubbles: LudoBubble[];
  /** رسائل دردشة لم تُقرأ (الورقة مغلقة) */
  unread: number;
  /** تحدٍّ وارد من صديق/خصم سابق (30ث) */
  challenge: { from: LudoPlayer; expiresAt: number } | null;
  replyChallenge: (accept: boolean) => Promise<LudoAck>;

  attach: (s: Socket) => void;
  emit: <T = Record<string, unknown>>(event: string, payload?: Record<string, unknown>) => Promise<LudoAck<T>>;
  loadWallet: () => Promise<void>;
  claimDaily: () => Promise<LudoAck>;
  resume: () => Promise<void>;
  setGame: (g: LudoGame | null) => void;
  solo: (mode: LudoMode, size: number) => Promise<LudoAck>;
  joinQueue: (mode: LudoMode, size: number, league: LudoLeague | null) => Promise<LudoAck>;
  leaveQueue: () => Promise<void>;
  createRoom: (mode: LudoMode, size: number) => Promise<LudoAck>;
  joinRoom: (code: string) => Promise<LudoAck>;
  startRoom: () => Promise<LudoAck>;
  leaveRoom: () => Promise<void>;
  act: (event: "ludo:roll" | "ludo:move" | "ludo:reroll" | "ludo:pass" | "ludo:claim" | "ludo:leave" | "ludo:boost", extra?: Record<string, unknown>) => Promise<LudoAck>;
  closeEnded: () => void;
  claimMission: (id: string) => Promise<LudoAck>;
  loadStore: () => Promise<void>;
  buyCoins: (packId: string) => Promise<LudoAck>;
  sendChat: (text: string) => Promise<LudoAck>;
  sendEmote: (emote: string, to?: string) => Promise<LudoAck>;
  clearUnread: () => void;
  reset: () => void;
}

const BUBBLE_MS = 4000;
let bubbleSeq = 0;

const EMPTY = {
  wallet: null, leagues: [], leagueBanUntil: null, skew: 0,
  game: null, ended: null, room: null, queue: null, dropped: null,
  daily: null, store: null, bubbles: [] as LudoBubble[], unread: 0,
  challenge: null as { from: LudoPlayer; expiresAt: number } | null,
};

export const useLudo = create<LudoState>((set, get) => {
  /** حالة أحدث فقط (version) — ack الفعل وحدث ludo:state قد يصلان بأي ترتيب */
  const applyGame = (g: LudoGame | null | undefined) => {
    if (!g?.gameId) return;
    const cur = get().game;
    if (cur && cur.gameId === g.gameId && g.version < cur.version) return;
    set({
      game: g, queue: null, room: null,
      ...(typeof g.now === "number" ? { skew: g.now - Date.now() } : {}),
      // مباراة جديدة تُخفي نتيجة سابقة
      ...(cur?.gameId !== g.gameId ? { ended: null } : {}),
    });
  };

  const pushBubble = (b: Omit<LudoBubble, "key">) => {
    const key = `b${++bubbleSeq}`;
    // واحدة لكل لاعب: الأحدث تحلّ محلّ السابقة
    set((st) => ({ bubbles: [...st.bubbles.filter((x) => x.playerId !== b.playerId), { ...b, key }] }));
    setTimeout(() => set((st) => ({ bubbles: st.bubbles.filter((x) => x.key !== key) })), BUBBLE_MS);
  };

  return {
    ...EMPTY,

    attach: (s) => {
      s.on("ludo:match-found", (g: LudoGame) => applyGame(g));
      s.on("ludo:state", (g: LudoGame) => applyGame(g));
      s.on("ludo:ended", (e: LudoEnded) => {
        if (get().game && get().game!.gameId !== e.gameId) return;
        set({ ended: e });
        get().loadWallet(); // الرسوم والجائزة والمهام
      });
      s.on("ludo:room", (r: LudoRoom & { closed?: boolean }) => set({ room: r?.closed ? null : r }));
      s.on("ludo:queue-dropped", (d: { message?: string }) => set({ queue: null, dropped: d?.message || "أُخرجت من الطابور: رصيدك لا يكفي رسوم الدوري" }));
      s.on("ludo:chat", (line: { gameId: string; id: string; playerId: string; text: string; at: number }) => {
        const g = get().game;
        if (!g || g.gameId !== line.gameId || g.chat?.some((x) => x.id === line.id)) return;
        set({ game: { ...g, chat: [...(g.chat || []), line].slice(-60) }, unread: get().unread + 1 });
        pushBubble({ playerId: line.playerId, text: line.text });
      });
      s.on("ludo:challenge", (d: { from: LudoPlayer; expiresAt: number; now?: number }) => {
        // الموعد بساعة الجهاز
        const local = d.expiresAt - ((d.now ?? Date.now()) - Date.now());
        set({ challenge: { from: d.from, expiresAt: local } });
        setTimeout(() => { if (get().challenge?.expiresAt === local) set({ challenge: null }); }, Math.max(0, local - Date.now()));
      });
      s.on("ludo:challenge:declined", () => import("@/components/hala/Toast").then(({ toast }) => toast.info("اعتذر عن التحدّي")));
      s.on("ludo:emote", (e: { gameId: string; playerId: string; emote: string; to?: string }) => {
        if (get().game?.gameId !== e.gameId) return;
        pushBubble({ playerId: e.playerId, emote: e.emote, to: e.to });
      });
    },

    emit: (event, payload = {}) => new Promise((resolve) => {
      const s = getSocket();
      if (!s?.connected) return resolve({ ok: false, code: "OFFLINE", message: "لا اتصال — تحقّق من الإنترنت" });
      s.timeout(ACK_TIMEOUT).emit(event, payload, (err: unknown, res: LudoAck<never>) => {
        if (err) resolve({ ok: false, code: "TIMEOUT", message: "الخادم لم يردّ — حاول مجدداً" });
        else resolve(res || { ok: false, code: "EMPTY", message: "تعذّر تنفيذ الطلب" });
      });
    }),

    loadWallet: async () => {
      const r = await get().emit<{ wallet: LudoWallet; leagues: LudoLeagueInfo[]; leagueBanUntil: number | null; now: number; daily?: LudoDaily }>("ludo:wallet");
      if (r.ok) set({ wallet: r.wallet, leagues: r.leagues || [], leagueBanUntil: r.leagueBanUntil, skew: r.now - Date.now(), daily: r.daily || null });
    },

    claimDaily: async () => {
      const r = await get().emit<{ wallet: LudoWallet }>("ludo:wallet:claim");
      if (r.ok) set({ wallet: r.wallet });
      return r;
    },

    // back:true — الشاشة أمامه، فيستعيد مقعده إن تولّاه الكمبيوتر
    resume: async () => {
      const r = await get().emit<{ game: LudoGame | null }>("ludo:resume", { back: true });
      if (r.ok && r.game) applyGame(r.game);
    },

    setGame: (g) => set({ game: g }),

    solo: async (mode, size) => {
      const r = await get().emit<{ game: LudoGame }>("ludo:solo", { mode, size });
      if (r.ok) applyGame(r.game);
      return r;
    },

    joinQueue: async (mode, size, league) => {
      set({ dropped: null });
      const r = await get().emit<{ queued: boolean; botFillMs: number }>("ludo:queue:join", { mode, size, ...(league ? { league } : {}) });
      // queued:false = بدأت المباراة فوراً (تصل بـ ludo:match-found)
      if (r.ok && r.queued) set({ queue: { mode, size, league, since: Date.now(), botFillMs: r.botFillMs || 20000 } });
      return r;
    },

    leaveQueue: async () => {
      set({ queue: null });
      await get().emit("ludo:queue:leave");
    },

    createRoom: async (mode, size) => {
      const r = await get().emit<{ room: LudoRoom }>("ludo:room:create", { mode, size });
      if (r.ok) set({ room: r.room });
      return r;
    },

    joinRoom: async (code) => {
      const r = await get().emit<{ room?: LudoRoom; started?: boolean; game?: LudoGame }>("ludo:room:join", { code: code.trim() });
      if (r.ok) {
        if (r.game) applyGame(r.game);
        else if (r.room) set({ room: r.room });
      }
      return r;
    },

    startRoom: async () => {
      const code = get().room?.code;
      const r = await get().emit<{ game?: LudoGame }>("ludo:room:start", { code });
      if (r.ok && r.game) applyGame(r.game);
      return r;
    },

    leaveRoom: async () => {
      set({ room: null });
      await get().emit("ludo:room:leave");
    },

    act: async (event, extra = {}) => {
      const g = get().game;
      if (!g) return { ok: false, code: "NO_GAME", message: "لا مباراة" };
      const r = await get().emit<{ game: LudoGame }>(event, { gameId: g.gameId, version: g.version, ...extra });
      if (r.ok) applyGame(r.game);
      return r;
    },

    closeEnded: () => set({ ended: null, game: null, bubbles: [], unread: 0 }),

    claimMission: async (id) => {
      const r = await get().emit<{ wallet: LudoWallet; daily: LudoDaily }>("ludo:missions:claim", { id });
      if (r.ok) set({ wallet: r.wallet, daily: r.daily });
      return r;
    },

    loadStore: async () => {
      const r = await get().emit<{ wallet: LudoWallet; store: LudoStoreInfo }>("ludo:store");
      if (r.ok) set({ wallet: r.wallet, store: r.store });
    },

    buyCoins: async (packId) => {
      const r = await get().emit<{ wallet: LudoWallet }>("ludo:store:buy-coins", { packId });
      if (r.ok) set({ wallet: r.wallet });
      return r;
    },

    // الخادم يبثّ الرسالة للجميع (والمرسل منهم) — تُضاف من الحدث لا هنا، كي لا تتكرّر
    sendChat: async (text) => {
      const g = get().game;
      if (!g) return { ok: false, code: "NO_GAME", message: "لا مباراة" };
      return get().emit("ludo:chat", { gameId: g.gameId, text });
    },

    sendEmote: async (emote, to) => {
      const g = get().game;
      if (!g) return { ok: false, code: "NO_GAME", message: "لا مباراة" };
      return get().emit("ludo:emote", { gameId: g.gameId, emote, ...(to ? { to } : {}) });
    },

    clearUnread: () => set({ unread: 0 }),

    replyChallenge: async (accept) => {
      const c = get().challenge;
      set({ challenge: null });
      if (!c) return { ok: false, code: "CHALLENGE_EXPIRED", message: "انتهت مهلة التحدّي" };
      // القبول يبدأ المباراة وتصل بـ ludo:match-found
      return get().emit("ludo:challenge:reply", { from: c.from.id, accept });
    },

    reset: () => set({ ...EMPTY }),
  };
});
