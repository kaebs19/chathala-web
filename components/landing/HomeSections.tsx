import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, Globe2, MessageCircle, Smartphone, Sparkles } from "lucide-react";
import HomeDeck from "@/components/landing/HomeDeck";
import StoreBadges from "@/components/landing/StoreBadges";
import type { Locale } from "@/lib/i18n";

// نصوص الرئيسية باللغتين. التسجيل والدخول والتطبيق نفسه بالعربية فقط حتى الآن — الروابط إليها واحدة.
const T = {
  ar: {
    start: "ابدأ الدردشة مجاناً", openChats: "افتح محادثاتك", haveAccount: "لدي حساب",
    badge: "دردشة وتعارف عربي — آمن ومجاني",
    h1a: "كل سالفة حلوة", h1b: "تبدأ بـ هلا",
    lead: "اكتشف أشخاصاً قريبين منك وابدأ محادثة فورية بالنصّ والصوت والصور — من جوالك أو من المتصفح.",
    ticks: ["مجاني للبدء", "بالعربية أولاً", "الجوال والويب"],
  },
  en: {
    start: "Start chatting free", openChats: "Open your chats", haveAccount: "I have an account",
    badge: "Arabic chat & friendship — safe and free",
    h1a: "Every good conversation", h1b: "starts with Hala",
    lead: "Discover people near you and start chatting instantly with text, voice and photos — on your phone or in the browser.",
    ticks: ["Free to start", "Arabic first", "Mobile & web"],
  },
} as const;

type P = { locale?: Locale };

function Arrow({ locale }: { locale: Locale }) {
  return locale === "ar" ? <ArrowLeft size={19} /> : <ArrowRight size={19} />;
}

// الرئيسية بشكل شاشة الاكتشاف في التطبيق: عنوان قصير ← بطاقات توضيحية ← أزرار البدء.
// على سطح المكتب: النصّ والأزرار في عمود والبطاقات في عمود.
export function Hero({ locale = "ar" }: P) {
  const t = T[locale];
  const cta = "inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-full font-extrabold";
  return (
    <section className="relative overflow-hidden pt-20 pb-10 lg:pt-32 lg:pb-24">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_80%_10%,color-mix(in_srgb,var(--h-primary)_14%,transparent),transparent),radial-gradient(50%_45%_at_10%_60%,color-mix(in_srgb,var(--h-secondary)_12%,transparent),transparent)]" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid gap-5 lg:grid-cols-[1.1fr_1fr] lg:gap-x-8 lg:gap-y-8 items-center">
        <div className="text-center lg:text-start lg:self-end">
          <span className="hidden lg:inline-flex items-center gap-2 rounded-full border border-h-primary/30 bg-h-primary/8 px-4 py-1.5 text-sm font-bold text-h-primary">
            <Sparkles size={15} /> {t.badge}
          </span>
          <h1 className="text-[26px] leading-[1.35] lg:mt-6 lg:text-6xl lg:leading-[1.15] font-black tracking-tight text-h-text">
            {t.h1a} <br className="hidden lg:block" /><span className="h-gradient-text">{t.h1b}</span>
          </h1>
          <p className="mt-1.5 text-[15px] leading-7 lg:mt-5 lg:text-lg lg:leading-8 text-h-text2 max-w-xl mx-auto lg:mx-0">{t.lead}</p>
        </div>

        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2"><HomeDeck locale={locale} /></div>

        <div className="lg:self-start">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 max-w-[380px] sm:max-w-none mx-auto">
            <Link href="/register" className={`auth-out ${cta} text-white h-gradient shadow-[0_12px_30px_-10px_var(--h-primary)] hover:brightness-105 transition`}>{t.start} <Arrow locale={locale} /></Link>
            <Link href="/chats" className={`auth-in ${cta} text-white h-gradient shadow-[0_12px_30px_-10px_var(--h-primary)]`}><MessageCircle size={19} /> {t.openChats}</Link>
            <Link href="/login" className={`auth-out ${cta} font-bold text-h-text bg-h-card border border-h-border hover:border-h-primary/50 transition`}>{t.haveAccount}</Link>
          </div>
          <ul className="mt-5 flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-sm font-semibold text-h-text2">
            <li className="flex items-center gap-1.5"><BadgeCheck size={17} className="text-h-success" /> {t.ticks[0]}</li>
            <li className="flex items-center gap-1.5"><Globe2 size={17} className="text-h-success" /> {t.ticks[1]}</li>
            <li className="flex items-center gap-1.5"><Smartphone size={17} className="text-h-success" /> {t.ticks[2]}</li>
          </ul>
          <StoreBadges className="mt-6 justify-center lg:justify-start" />
        </div>
      </div>
    </section>
  );
}
