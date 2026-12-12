"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, CircleDashed, Crown, Eye, Gamepad2, Home, Inbox, MessageCircle, Settings, UserCircle2, Users } from "lucide-react";
import AppShell from "@/components/hala/AppShell";
import HalaLogo from "@/components/hala/HalaLogo";
import Avatar from "@/components/hala/Avatar";
import { Spinner } from "@/components/hala/Common";
import { toast } from "@/components/hala/Toast";
import { useAuthStore, myId } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";
import { useBadges } from "@/stores/badgeStore";
import { useStoryStore } from "@/stores/storyStore";
import { useLudo } from "@/stores/ludoStore";
import { refreshLocationIfAllowed } from "@/lib/geo";
import { usePresence } from "@/stores/presenceStore";
import { useSupport } from "@/stores/supportStore";
import { useRealtime } from "@/hooks/useRealtime";
import StoryHost from "@/components/stories/StoryHost";
import { replyToStory } from "@/lib/storyReply";
import { setTitleBadge } from "@/lib/browserNotify";
import { getToken } from "@/lib/api";
import { cn } from "@/lib/utils";

// التبويبات الخمسة — ⚠️ نفسها (ترتيباً وتسميةً وأيقونةً) في شريط الصفحات العامة `layout/PublicTabBar.tsx`: غيّرهما معاً.
// «الرئيسية» للمسجّل = الاكتشاف، و«ألعاب» = هلا لودو (/play). الزائر يرى /games التعريفية.
const TABS = [
  { href: "/explore", icon: Home, label: "الرئيسية", badge: null },
  { href: "/chats", icon: MessageCircle, label: "المحادثات", badge: "chats" },
  { href: "/play", icon: Gamepad2, label: "ألعاب", badge: null },
  { href: "/notifications", icon: Bell, label: "الإشعارات", badge: "notifications" },
  { href: "/profile", icon: UserCircle2, label: "الملف الشخصي", badge: null },
] as const;

const EXTRA = [
  { href: "/friends", icon: Users, label: "الأصدقاء" },
  { href: "/visitors", icon: Eye, label: "الزوّار" },
  { href: "/settings", icon: Settings, label: "الإعدادات" },
];

function useBadgeCount(key: string | null) {
  const chats = useChatStore((s) => s.conversations.reduce((n, c) => n + (c.status === "accepted" || !c.status ? c.unreadCount || 0 : 0), 0));
  const requests = useChatStore((s) => s.conversations.filter((c) => c.status === "pending" && c.creator !== s.me).length);
  const notif = useBadges((s) => s.notifications);
  if (key === "chats") return chats + requests;
  if (key === "chatsOnly") return chats; // الشريط الجانبي: الطلبات لها بندها
  if (key === "requests") return requests;
  if (key === "notifications") return notif;
  return 0;
}

function Count({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("min-w-[18px] h-[18px] px-1 rounded-full bg-h-error text-white text-[10px] font-extrabold flex items-center justify-center", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

const sideCls = (active: boolean) => cn("w-full flex items-center gap-3 h-12 px-4 rounded-xl text-[15px] font-bold transition text-start",
  active ? "bg-h-primary/10 text-h-primary" : "text-h-text2 hover:bg-h-input hover:text-h-text");

function SideLink({ href, icon: Icon, label, badge, active }: { href: string; icon: React.ElementType; label: string; badge?: string | null; active: boolean }) {
  const n = useBadgeCount(badge || null);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={sideCls(active)}>
      <Icon size={22} strokeWidth={active ? 2.4 : 2} />
      <span className="flex-1">{label}</span>
      <Count n={n} />
    </Link>
  );
}

/** «المحادثات» و«الطلبات» في الشريط الجانبي: الطلبات = /chats?tab=requests (فلتر القائمة نفسها) */
function ChatSideLinks() {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const inChats = pathname === "/chats" || pathname.startsWith("/chats/");
  return (
    <>
      <SideLink href="/chats" icon={MessageCircle} label="المحادثات" badge="chatsOnly" active={inChats && tab !== "requests"} />
      <SideLink href="/chats?tab=requests" icon={Inbox} label="الطلبات" badge="requests" active={inChats && tab === "requests"} />
    </>
  );
}

/** «القصص»: يفتح عارض القصص من أول صاحب قصة لم تُشاهَد؛ بلا قصص ← قصة جديدة */
function StoriesSideButton() {
  const me = myId(useAuthStore((s) => s.user));
  const { feed, feedLoaded, refreshFeed, openViewer, openComposer } = useStoryStore();
  useEffect(() => { if (!feedLoaded) refreshFeed(); }, [feedLoaded, refreshFeed]);
  const others = feed.filter((o) => o._id !== me);
  const unseen = others.filter((o) => o.hasUnseen).length;
  const open = () => {
    if (!others.length) return openComposer();
    const first = others.findIndex((o) => o.hasUnseen);
    openViewer({ ownerIds: others.map((o) => o._id), startIndex: Math.max(0, first) });
  };
  return (
    <button type="button" onClick={open} className={sideCls(false)}>
      <span className={cn("relative", unseen && "text-h-primary")}>
        <CircleDashed size={22} strokeWidth={2} />
        {unseen > 0 && <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full h-gradient border-2 border-h-card" />}
      </span>
      <span className="flex-1">القصص</span>
      {unseen > 0 && <span className="text-xs font-extrabold text-h-primary">{unseen} جديدة</span>}
    </button>
  );
}

function TabLink({ href, icon: Icon, label, badge, active }: { href: string; icon: React.ElementType; label: string; badge?: string | null; active: boolean }) {
  const n = useBadgeCount(badge || null);
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={cn("flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 h-full relative", active ? "text-h-primary" : "text-h-text2")}>
      <span className="relative">
        <Icon size={24} strokeWidth={active ? 2.4 : 1.9} className={active ? "fill-h-primary/15" : ""} />
        <Count n={n} className="absolute -top-1.5 -end-2.5" />
      </span>
      <span className="text-[10px] font-bold whitespace-nowrap">{label}</span>
    </Link>
  );
}

/** تحدٍّ وارد في هلا لودو (صديق أو خصم مباراة انتهت للتوّ) — يظهر فوق أي صفحة */
function LudoChallengePrompt() {
  const challenge = useLudo((s) => s.challenge);
  const reply = useLudo((s) => s.replyChallenge);
  if (!challenge) return null;
  const answer = async (accept: boolean) => {
    const r = await reply(accept);
    if (!r.ok) toast.error(r.message);
  };
  return (
    <div className="fixed top-4 inset-x-4 z-[95] mx-auto max-w-sm rounded-3xl bg-h-card border border-h-border h-shadow p-4 h-pop" role="alertdialog" aria-label="تحدٍّ في هلا لودو">
      <div className="flex items-center gap-3">
        <Avatar src={challenge.from.photo} name={challenge.from.name} size="sm" />
        <p className="flex-1 font-extrabold leading-6">🎲 {challenge.from.name} يتحداك في هلا لودو</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => answer(true)} className="h-11 rounded-full h-gradient text-white font-extrabold">العب</button>
        <button onClick={() => answer(false)} className="h-11 rounded-full bg-h-input font-bold">لاحقاً</button>
      </div>
    </div>
  );
}

export default function AppFrame({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready, loadUser } = useAuthStore();
  const setMe = useChatStore((s) => s.setMe);
  const loadConversations = useChatStore((s) => s.loadConversations);
  const connected = usePresence((s) => s.connected);
  const hasToken = typeof window !== "undefined" && !!getToken();

  useEffect(() => {
    if (!getToken()) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    loadUser().then((u) => {
      if (!u && !getToken()) router.replace("/login");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const id = myId(user);
  useEffect(() => {
    if (!id) return;
    setMe(id);
    loadConversations();
    useSupport.getState().loadSummary();
    // موقع الاكتشاف: تحديث صامت لمن منح الإذن من قبل (لا نافذة إذن هنا)
    refreshLocationIfAllowed(id).catch(() => {});
    useBadges.getState().refresh();
    const onFocus = () => { useBadges.getState().refresh(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [id, setMe, loadConversations]);

  useRealtime(!!id);

  // مباراة لودو بدأت وهو في صفحة أخرى (قُبلت دعوته، اكتمل الطابور) ← تُفتح، وإلا تمرّ أدواره بلا علمه
  const ludoGameId = useLudo((s) => (s.game && s.game.phase !== "ended" ? s.game.gameId : null));
  useEffect(() => {
    if (ludoGameId && pathname !== "/play") router.push("/play");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ludoGameId]);
  const supportUnread = useSupport((s) => s.summary?.unread || 0);
  const unreadTotal = useChatStore((s) => s.conversations.reduce((n, c) => n + (c.isMuted ? 0 : c.unreadCount || 0), 0)) + supportUnread;
  useEffect(() => { setTitleBadge(unreadTotal); }, [unreadTotal, pathname]);

  // شاشة كاملة بلا شريط تبويب على الجوال: غرفة المحادثة وشاشات التحرير
  const immersive = /^\/chats\/[^/]+/.test(pathname) || pathname.startsWith("/profile/edit");
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  if (!user && (!ready || hasToken)) {
    return (
      <AppShell>
        <div className="min-h-dvh flex flex-col items-center justify-center gap-5">
          <HalaLogo size={56} />
          <Spinner />
        </div>
      </AppShell>
    );
  }
  if (!user) return <AppShell>{null}</AppShell>;

  return (
    <AppShell>
      <div className="min-h-dvh lg:flex">
        {/* شريط جانبي — سطح المكتب */}
        <aside className="hidden lg:flex flex-col w-[264px] shrink-0 h-dvh sticky top-0 border-e border-h-border bg-h-card px-3 py-4">
          <Link href="/explore" className="px-3 mb-5 flex items-center justify-between">
            <HalaLogo size={38} />
            <span className={cn("w-2 h-2 rounded-full", connected ? "bg-[#22C55E]" : "bg-h-text2/40")} title={connected ? "متصل" : "غير متصل"} />
          </Link>
          <nav className="flex flex-col gap-1" aria-label="التنقّل">
            {TABS.map((t) => t.href === "/chats" ? (
              <Suspense key={t.href} fallback={<SideLink {...t} badge="chatsOnly" active={isActive(t.href)} />}><ChatSideLinks /></Suspense>
            ) : <SideLink key={t.href} {...t} active={isActive(t.href)} />)}
            <StoriesSideButton />
            <div className="h-px bg-h-divider my-2 mx-3" />
            {EXTRA.map((t) => <SideLink key={t.href} {...t} active={isActive(t.href)} />)}
          </nav>
          {!user.isPremium && (
            <Link href="/premium" className="mt-4 mx-1 rounded-2xl p-4 bg-gradient-to-br from-[#FFD600]/20 to-[#FF8C00]/15 border border-h-gold/40">
              <div className="flex items-center gap-2 font-extrabold text-h-text"><Crown size={20} className="text-h-gold" /> هلا+</div>
              <p className="text-xs text-h-text2 mt-1 leading-5">اعرف من أعجب بك، وزوّارك، ومزايا أكثر</p>
            </Link>
          )}
          <Link href="/profile" className="mt-auto flex items-center gap-3 p-2 rounded-xl hover:bg-h-input">
            <Avatar src={user.profileImage} name={user.name} size="sm" premium={user.isPremium} />
            <span className="min-w-0">
              <span className="block text-sm font-bold truncate">{user.name}</span>
              <span className="block text-xs text-h-text2 truncate">{user.isPremium ? "مشترك هلا+" : "عرض الملف"}</span>
            </span>
          </Link>
        </aside>

        <main className={cn("flex-1 min-w-0", !immersive && "pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0")}>{children}</main>

        <LudoChallengePrompt />

        <StoryHost onReply={(owner, story, text) => replyToStory(owner._id, story._id, text)} />

        {/* شريط التبويب — الجوال */}
        {!immersive && (
          <nav aria-label="التبويبات" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-h-card/90 backdrop-blur-xl border-t border-h-border pb-[env(safe-area-inset-bottom)]">
            <div className="flex h-16 max-w-lg mx-auto">
              {TABS.map((t) => <TabLink key={t.href} {...t} active={isActive(t.href)} />)}
            </div>
          </nav>
        )}
      </div>
    </AppShell>
  );
}
