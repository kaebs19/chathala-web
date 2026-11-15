"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Gamepad2, Home, MessageCircle, UserCircle2 } from "lucide-react";
import { lp, switchLocalePath } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// شريط التبويب السفلي للرئيسية وصفحة الألعاب (الجوال فقط) — بشكل شريط التطبيق (AppFrame).
// ⚠️ التبويبات نفسها في `hala/AppFrame.tsx` (TABS): غيّرهما معاً. للمسجّل: «الرئيسية» ← /explore و«ألعاب» ← /play.
// المحادثات/الإشعارات/الملف خلف الدخول: الزائر يُحوَّل لشاشة الدخول ثم يعود إليها (?next=).
const TABS = [
  { href: "/", icon: Home, ar: "الرئيسية", en: "Home" },
  { href: "/chats", icon: MessageCircle, ar: "المحادثات", en: "Chats" },
  { href: "/games", icon: Gamepad2, ar: "ألعاب", en: "Games" },
  { href: "/notifications", icon: Bell, ar: "الإشعارات", en: "Alerts" },
  { href: "/profile", icon: UserCircle2, ar: "الملف الشخصي", en: "Profile" },
] as const;
const PUBLIC = ["/", "/games"];

export default function PublicTabBar() {
  const clean = (usePathname() || "/").replace(/\/+$/, "") || "/";
  const { locale, href: other } = switchLocalePath(clean);
  // المسار الحالي بصيغته العربية
  const current = locale === "en" ? other : clean;
  if (!PUBLIC.includes(current)) return null;
  return (
    <>
      <div className="lg:hidden h-[calc(64px+env(safe-area-inset-bottom))]" aria-hidden />
      <nav aria-label={locale === "ar" ? "التبويبات" : "Tabs"} className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-h-card/90 backdrop-blur-xl border-t border-h-border pb-[env(safe-area-inset-bottom)]">
        <div className="flex h-16 max-w-lg mx-auto">
          {TABS.map(({ href, icon: Icon, ar, en }) => {
            const active = href === current;
            const cls = cn("flex-1 min-w-0 flex-col items-center justify-center gap-0.5 h-full", active ? "text-h-primary" : "text-h-text2");
            const inner = (
              <>
                <Icon size={24} strokeWidth={active ? 2.4 : 1.9} className={active ? "fill-h-primary/15" : ""} />
                <span className="text-[10px] font-bold whitespace-nowrap">{locale === "ar" ? ar : en}</span>
              </>
            );
            // الرئيسية: الزائر ← صفحة الهبوط، المسجّل ← الاكتشاف · ألعاب: الزائر ← /games التعريفية، المسجّل ← /play
            // (التبديل بـ CSS كبقية auth-in/auth-out)
            const signedIn = href === "/" ? "/explore" : href === "/games" ? "/play" : null;
            if (signedIn) return (
              <span key={href} className="contents">
                <Link href={lp(locale, href)} aria-current={active ? "page" : undefined} className={cn(cls, "auth-out flex")}>{inner}</Link>
                <Link href={signedIn} className={cn(cls, "auth-in flex")}>{inner}</Link>
              </span>
            );
            return (
              <Link key={href} href={PUBLIC.includes(href) ? lp(locale, href) : href} aria-current={active ? "page" : undefined} className={cn(cls, "flex")}>{inner}</Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

