"use client";

import { create } from "zustand";
import type { User } from "@/types";
import { authAPI, clearTokens, getToken, setTokens, type ApiResult } from "@/lib/api";
import { disconnectSocket } from "@/lib/socket";
import { useChatStore } from "@/stores/chatStore";
import { useStoryStore } from "@/stores/storyStore";
import { useBadges } from "@/stores/badgeStore";
import { usePresence } from "@/stores/presenceStore";
import { useLudo } from "@/stores/ludoStore";
import { useSupport } from "@/stores/supportStore";

/** يمحو كل ما يخصّ الحساب الحالي من الذاكرة: عند الخروج، وعند الدخول بحساب غير الذي في الذاكرة */
function resetAccountData() {
  disconnectSocket();
  useChatStore.getState().reset();
  useStoryStore.getState().reset();
  useBadges.getState().set(0);
  usePresence.setState({ connected: false, live: {}, seen: {} });
  useSupport.getState().reset();
  useLudo.getState().reset();
}

/**
 * هل يحتاج إكمال الملف (تاريخ الميلاد والجنس) بعد الدخول؟
 * ردّ Google/Apple لا يحمل birthDate ولا gender (id/name/email فقط) — فالحكم منه وحده كان
 * يرسل كل حساب قديم لـ «تاريخ ميلادك» في كل دخول. الحساب القائم يُتحقَّق منه بـ /auth/me.
 */
export async function needsProfileCompletion(p: AuthPayload): Promise<boolean> {
  if (p.isNewUser) return true;
  const has = (u?: User | null) => !!(u?.birthDate && u?.gender);
  if (has(p.user)) return false;
  const full = await useAuthStore.getState().loadUser();
  return full ? !has(full) : false;
}

type AuthPayload = { token?: string; refreshToken?: string; user?: User; isNewUser?: boolean };

function extract(res: ApiResult<AuthPayload>): AuthPayload {
  const r = res as unknown as AuthPayload & { data?: AuthPayload };
  return {
    token: r.data?.token || r.token,
    refreshToken: r.data?.refreshToken || r.refreshToken,
    user: r.data?.user || r.user,
    isNewUser: r.data?.isNewUser ?? r.isNewUser,
  };
}

/** الدخول محظور/موقوف: الخادم يرسل code في 403 */
export function authErrorMessage(res: ApiResult): string {
  const code = (res.code as string) || "";
  if (code === "ACCOUNT_HIDDEN") return ""; // شاشة «حسابك مخفي» تتولّاه
  if (code === "ACCOUNT_BANNED") return "هذا الحساب محظور. للاستفسار تواصل مع الدعم.";
  if (code === "ACCOUNT_SUSPENDED") return res.message || "هذا الحساب موقوف مؤقتاً.";
  if (code === "DEVICE_BANNED") return "هذا الجهاز محظور.";
  if (res.errors?.length) return res.errors[0].message;
  return res.message || "تعذّر تسجيل الدخول";
}

/** حساب مخفي (403 ACCOUNT_HIDDEN): الرمز في الذاكرة وحدها، صالح 15 دقيقة */
export type HiddenAccount = {
  reactivationToken: string;
  hiddenAt?: string;
  user: { id?: string; name?: string; email?: string; halaId?: string; profileImage?: string | null };
};

export function myId(u: User | null | undefined) {
  return u?._id || u?.id || "";
}

interface AuthState {
  user: User | null;
  hidden: HiddenAccount | null;
  clearHidden: () => void;
  ready: boolean;
  /** يقبل ردّ الدخول/التسجيل/Google/Apple ويحفظ الجلسة */
  acceptSession: (res: ApiResult) => AuthPayload | null;
  loadUser: () => Promise<User | null>;
  setUser: (u: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  ready: false,
  hidden: null,
  clearHidden: () => set({ hidden: null }),

  acceptSession: (res) => {
    if (res.code === "ACCOUNT_HIDDEN") {
      const d = res.data as HiddenAccount | undefined;
      if (d?.reactivationToken) set({ hidden: { reactivationToken: d.reactivationToken, hiddenAt: d.hiddenAt, user: d.user || {} } });
      return null;
    }
    const p = extract(res as ApiResult<AuthPayload>);
    if (!res.success || !p.token) return null;
    // دخول فوق جلسة أخرى (أو بعد انتهائها بلا «خروج»): لا يبقى شيء من الحساب السابق
    const prev = useAuthStore.getState().user;
    if (!prev || !p.user || myId(prev) !== myId(p.user)) {
      clearTokens();
      resetAccountData();
    }
    setTokens(p.token, p.refreshToken);
    if (p.user) {
      localStorage.setItem("user", JSON.stringify(p.user));
      set({ user: p.user });
    }
    return p;
  },

  loadUser: async () => {
    if (!getToken()) { set({ ready: true, user: null }); return null; }
    // عرض فوري من الكاش ثم تحديث
    try {
      const cached = localStorage.getItem("user");
      if (cached) set({ user: JSON.parse(cached) });
    } catch {}
    const res = await authAPI.me();
    const d = res.data as { user?: User } | undefined;
    if (res.success && d?.user) {
      localStorage.setItem("user", JSON.stringify(d.user));
      set({ user: d.user, ready: true });
      return d.user;
    }
    if (res.status === 401 || res.status === 403) {
      clearTokens();
      resetAccountData();
      set({ user: null, ready: true });
      return null;
    }
    // خطأ شبكة: نبقى على الكاش
    set({ ready: true });
    return null;
  },

  setUser: (u) => {
    try { localStorage.setItem("user", JSON.stringify(u)); } catch {}
    set({ user: u });
  },

  logout: () => {
    clearTokens(); // يمحو hala-cache:* أيضاً
    resetAccountData();
    set({ user: null });
  },
}));
