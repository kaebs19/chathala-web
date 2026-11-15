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
