"use client";

import { create } from "zustand";
import { supportAPI } from "@/lib/api";

/**
 * «مركز البلاغات» (كانت «فريق هلا») — محادثة واحدة لكل مستخدم مع فريق الإشراف.
 * المرجع في iOS: Features/Chats/Support/SupportThread.swift. الخادم: routes/mobile/support.js.
 * ليست Conversation عمداً: لا اكتشاف ولا حدود ولا حظر. المستخدم يردّ فقط إن وُجدت (404 SUPPORT_NO_THREAD).
 */
export type SupportPenalty = { level?: number | null; action?: string; until?: string | null };
export type SupportMessage = {
  id: string;
  from: "team" | "user";
  kind: string;
  text: string;
  reportId?: string | null;
  categoryLabel?: string | null;
  reportedName?: string | null;
  penalty?: SupportPenalty | null;
  createdAt: string;
  /** محلية بانتظار ردّ الخادم */
  local?: boolean;
};
export type SupportSummary = { unread: number; lastMessage: SupportMessage; lastMessageAt?: string };

/** ردّ كتبه مشرف بيده — غيره رسالة تلقائية */
export const isModeratorReply = (m: SupportMessage) => m.from === "team" && m.kind === "text";

interface SupportState {
  summary: SupportSummary | null;
  messages: SupportMessage[];
  loaded: boolean;
  isOpen: boolean;
  textMax: number;
  loadSummary: () => Promise<void>;
  loadThread: () => Promise<void>;
  markRead: () => void;
  send: (text: string) => Promise<{ ok: boolean; message?: string }>;
  onSocket: (d: { message?: SupportMessage; unread?: number }) => void;
  setOpen: (v: boolean) => void;
  reset: () => void;
}

export const useSupport = create<SupportState>((set, get) => ({
  summary: null,
  messages: [],
  loaded: false,
  isOpen: false,
  textMax: 1000,

  loadSummary: async () => {
    const r = await supportAPI.summary();
    if (!r.success) return;
    const t = (r.data as { thread?: SupportSummary | null } | undefined)?.thread ?? null;
    set({ summary: t && get().isOpen ? { ...t, unread: 0 } : t });
  },

  loadThread: async () => {
    const r = await supportAPI.thread();
    if (!r.success) { set({ loaded: true }); return; }
    const d = r.data as { messages?: SupportMessage[]; unread?: number; textMax?: number } | undefined;
    const messages = d?.messages || [];
    set((s) => ({
      messages,
      loaded: true,
      textMax: d?.textMax || s.textMax,
      summary: messages.length ? { unread: s.isOpen ? 0 : d?.unread || 0, lastMessage: messages[messages.length - 1], lastMessageAt: messages[messages.length - 1].createdAt } : s.summary,
    }));
  },

  markRead: () => {
    const s = get().summary;
    if (s && s.unread) set({ summary: { ...s, unread: 0 } });
    supportAPI.read();
  },

  send: async (text) => {
    const tempId = `local-${Date.now()}`;
    const temp: SupportMessage = { id: tempId, from: "user", kind: "text", text, createdAt: new Date().toISOString(), local: true };
    set((s) => ({ messages: [...s.messages, temp] }));
    const r = await supportAPI.send(text);
    const saved = (r.data as { message?: SupportMessage } | undefined)?.message;
    if (r.success && saved) {
      set((s) => ({
        messages: s.messages.map((m) => (m.id === tempId ? saved : m)),
        summary: { unread: 0, lastMessage: saved, lastMessageAt: saved.createdAt },
      }));
      return { ok: true };
    }
    set((s) => ({ messages: s.messages.filter((m) => m.id !== tempId) }));
    return { ok: false, message: r.message || "تعذّر الإرسال" };
  },

  // رسالة جديدة، أو رسالة تصعيد تُحدَّث بنفس المعرّف (المستويات المتتالية تُدمج)
  onSocket: (d) => {
    const m = d?.message;
    if (!m?.id) return;
    set((s) => {
      const exists = s.messages.some((x) => x.id === m.id);
      const messages = exists ? s.messages.map((x) => (x.id === m.id ? m : x)) : s.loaded ? [...s.messages, m] : s.messages;
      const last = !s.summary || new Date(m.createdAt) >= new Date(s.summary.lastMessage.createdAt) ? m : s.summary.lastMessage;
      return { messages, summary: { unread: s.isOpen ? 0 : d.unread ?? (s.summary?.unread || 0) + (exists ? 0 : 1), lastMessage: last, lastMessageAt: last.createdAt } };
    });
    if (get().isOpen) supportAPI.read();
  },

  setOpen: (isOpen) => set({ isOpen }),
  reset: () => set({ summary: null, messages: [], loaded: false, isOpen: false }),
}));
