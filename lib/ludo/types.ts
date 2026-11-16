// أنواع هلا لودو — تطابق ردود الخادم (utils/ludo/service.js view + ludoEngine.publicState + lobby.js)
// ونماذج التطبيق (LudoModels.swift). الخادم هو الحَكَم: الموقع يعرض ويرسل الأفعال فقط.

export type LudoColor = "red" | "green" | "yellow" | "blue";
export type LudoMode = "classic" | "quick" | "teams";
export type LudoLeague = "bronze" | "silver" | "gold";

export type LudoPlayer = { id: string; name: string; photo?: string | null; isBot?: boolean };

export type LudoSeat = {
  id: string; color: LudoColor; team: number; tokens: number[];
  status: "active" | "finished" | "left"; isBot: boolean; rerolls?: number;
  takenOver?: boolean; comebacksLeft?: number;
};

export type LudoMove = { token: number; from: number; to: number };
export type LudoCapture = { playerId: string; token: number; from: number };

export type LudoAction = {
  type: string; // roll | move | leave | taken_over | returned | presence | pass
  playerId?: string; dice?: number; token?: number; from?: number; to?: number;
  captured?: LudoCapture[]; extraTurn?: boolean; noMoves?: boolean; forfeit?: string;
  finished?: boolean; reroll?: boolean; previous?: number;
};

export type LudoRank = { id: string; place: number; left: boolean };
export type LudoStake = { league: LudoLeague; fee: number; prize: number };
export type LudoChatLine = { id: string; playerId: string; text: string; at: number };

export type LudoGame = {
  gameId: string; source: string; players: LudoPlayer[];
  turnMs: number; deadlineAt: number | null;
  offline?: string[]; offlineTurnMs?: number;
  forfeitAt?: Record<string, number>; returnGraceMs?: number | null; now?: number;
  stake: LudoStake | null; boosts?: string[]; boostCost?: number; chat?: LudoChatLine[];
  mode: LudoMode; seats: LudoSeat[]; turn: number; currentPlayerId: string | null;
  phase: "roll" | "move" | "ended"; dice: number | null; legalMoves: LudoMove[];
  canReroll?: boolean; rerollCost?: number; claimable?: string[];
  winners: string[] | null; ranking: LudoRank[] | null; version: number;
  lastAction?: LudoAction | null; events?: LudoAction[];
};

export type LudoReward = { id: string; won: boolean; prize: number; delta: number; points?: number };
export type LudoEnded = { gameId: string; winners: string[]; ranking: LudoRank[]; stake?: LudoStake; rewards?: LudoReward[] };

export type LudoRoom = { code: string; hostId: string; mode: LudoMode; size: number; players: LudoPlayer[] };

export type LudoLeagueInfo = { id: LudoLeague; fee: number; prize: { two: number; four: number; teams: number }; points?: number };

export type LudoWallet = {
  coins: number; gems: number; played: number; wins: number; losses: number;
  winStreak?: number; bestStreak?: number; title?: string;
  tier?: { id: LudoLeague; points: number; from: number; next: number | null };
  weekPoints?: number; dailyBonus: number; dailyAvailableAt: number;
  launchGift?: { coins: number; gems: number; endsAt?: string | null } | null;
};

export type LudoAck<T = Record<string, unknown>> = ({ ok: true } & T) | { ok: false; code: string; message: string };

export const prizeFor = (l: LudoLeagueInfo, mode: LudoMode, size: number) =>
  mode === "teams" ? l.prize.teams : size === 2 ? l.prize.two : l.prize.four;

export const LEAGUE_NAME: Record<LudoLeague, string> = { bronze: "البرونزي", silver: "الفضي", gold: "الذهبي" };

// ── المرحلة 2: المهام، المتجر، الترتيب، بطاقة اللاعب، العبارات ──

export type LudoMission = { id: string; target: number; progress: number; reward: { coins: number; gems: number }; claimed: boolean };
export type LudoDaily = { resetsAt: number; missions: LudoMission[] };

export type LudoCoinPack = { id: string; coins: number; gems: number };
export type LudoStoreInfo = { coinPacks: LudoCoinPack[]; boostCost: number; rerollCosts?: number[] };

export type LudoLeaderRow = { rank: number; id: string; name: string; photo?: string | null; points: number; tier: LudoLeague };
export type LudoLeaderboard = {
  weekKey: string; endsAt: number; prizes: { rank: number; gems: number; coins: number }[];
  top: LudoLeaderRow[]; me: { rank: number | null; points: number };
};

export type LudoPlayerCard = {
  id: string; name: string; photo?: string | null; country?: string | null; joinedAt?: number | null;
  premium?: boolean; isMe?: boolean; canChallenge?: boolean;
  stats: { played: number; wins: number; losses: number; winRate: number; winStreak: number; bestStreak: number;
    friendlyPlayed?: number; friendlyWins?: number; title?: string; weekRank?: number | null; weekPoints?: number };
};

/** عبارة/ملصق ظاهر فوق صاحبه، أو رسالة دردشة (text) */
export type LudoBubble = { key: string; playerId: string; emote?: string; text?: string; to?: string };

export const MISSION_NAME: Record<string, (n: number) => string> = {
  play3: (n) => `العب ${n} مباريات`, win1: () => "فُز بمباراة", capture3: (n) => `كُل ${n} قطع للخصم`, friend1: () => "العب مباراة مع صديق",
};
export const TITLE_NAME: Record<string, string> = { rookie: "مبتدئ", player: "لاعب", pro: "محترف", legend: "أسطورة" };

// العبارات (phrase_1…16) والملصقات — المعرّفات تطابق utils/ludo/socketHandlers.js، والنصوص GamesStrings.swift
export const PHRASES = [
  "يلا العب بسرعة!", "أتحداك!", "الحين أوريك!", "أنا ملك اللودو",
  "ضربة معلم!", "حركة حلوة", "قربت أفوز", "وش هالحظ!",
  "لا تزعل", "ليش أكلتني؟", "حظ سعيد", "شكراً",
  "مرة ثانية؟", "السلام عليكم", "ههههه", "يا ساتر!",
];
export const FREE_STICKERS = ["laugh", "angry", "cry", "shocked", "challenge", "wink", "sleepy", "thinking"];
export const PREMIUM_STICKERS = ["cool", "love", "party", "scared"];
export const phraseText = (id: string) => (/^phrase_(\d+)$/.test(id) ? PHRASES[Number(id.slice(7)) - 1] : null);
