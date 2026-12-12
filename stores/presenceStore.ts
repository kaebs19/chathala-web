"use client";
import { create } from "zustand";

/**
 * حالة الحضور بثلاث درجات كما في iOS (`PresenceState.swift`):
 *   متصل  = التطبيق/الموقع أمامه الآن         ← نقطة خضراء + «متصل»
 *   بعيد  = في الخلفية، أو ظهر خلال الساعة    ← نقطة صفراء وحدها
 *   غير متصل / مخفي                          ← لا شيء
 * «آخر ظهور» أُزيل كلياً (١٢ ديسمبر، قرار المالك) — لا نصّ «آخر ظهور/منذ…» في أي مكان.
 * المصدر: حدث `user:presence {userId, state}` و`presence` في `POST /mobile/statuses`.
 */
export type Live = "online" | "away" | "offline" | "hidden";
export type Presence = "online" | "away" | null;

const AWAY_WINDOW = 60 * 60 * 1000;

interface PresenceState {
  connected: boolean;
  live: Record<string, Live>;
  /** آخر ظهور (ms) لمن انقطع — للنقطة الصفراء خلال الساعة فقط، لا يُعرض نصّاً */
  seen: Record<string, number>;
  setConnected: (v: boolean) => void;
  setLive: (id: string, st: Live, seenAt?: number | null) => void;
  merge: (m: Record<string, { state: Live; seenAt?: number | null }>) => void;
}

export const usePresence = create<PresenceState>((set) => ({
  connected: false,
  live: {},
  seen: {},
  setConnected: (connected) => set({ connected }),
  setLive: (id, st, seenAt) => set((s) => {
    if (s.live[id] === st && seenAt == null) return s;
    return {
      live: { ...s.live, [id]: st },
      seen: seenAt != null ? { ...s.seen, [id]: seenAt } : s.seen,
    };
  }),
  merge: (m) => set((s) => {
    const live = { ...s.live };
    const seen = { ...s.seen };
    for (const [id, v] of Object.entries(m)) {
      live[id] = v.state;
      if (v.seenAt != null) seen[id] = v.seenAt;
    }
    return { live, seen };
  }),
}));

type PUser = { _id?: string; id?: string; isOnline?: boolean; lastLogin?: string | null; lastSeen?: string | null } | null | undefined;

const recent = (t?: number | null) => !!t && Date.now() - t < AWAY_WINDOW;
const ms = (s?: string | null) => (s ? new Date(s).getTime() : null);

/** الحضور المعروض: من الحالة الحيّة إن وُجدت، وإلا من بيانات المستخدم (الخادم يرسل lastLogin الأقدم من ساعة null) */
export function resolvePresence(live: Live | undefined, seenAt: number | undefined, u: PUser): Presence {
  if (live === "hidden") return null;
  if (live === "online") return "online";
  if (live === "away") return "away";
  if (live === "offline") return recent(seenAt ?? ms(u?.lastLogin || u?.lastSeen)) ? "away" : null;
  if (u?.isOnline) return "online";
  return recent(ms(u?.lastLogin || u?.lastSeen)) ? "away" : null;
}

/** حضور مستخدم واحد كـ hook */
export function usePresenceOf(u: PUser): Presence {
  const id = u ? String(u._id || u.id || "") : "";
  const live = usePresence((s) => (id ? s.live[id] : undefined));
  const seen = usePresence((s) => (id ? s.seen[id] : undefined));
  return id ? resolvePresence(live, seen, u) : null;
}

export const AWAY_COLOR = "#FFC107";
