"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Heart, MapPin, MessageCircle, RotateCcw, Sparkles, X } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// بطاقات الاكتشاف على الرئيسية: **توضيحية** — أسماء ورموز للعرض فقط، لا صور ولا بيانات مستخدمين حقيقيين
// (الرئيسية يراها كل زائر بلا دخول). البطاقات الحقيقية في /explore بعد التسجيل.
const STYLE = [
  { emoji: "✈️", from: "#F472B6", to: "#7C3AED" },
  { emoji: "🎮", from: "#38BDF8", to: "#4F46E5" },
  { emoji: "📚", from: "#FB923C", to: "#DB2777" },
  { emoji: "🎧", from: "#34D399", to: "#0E7490" },
];

const T = {
  ar: {
    demo: "بطاقة توضيحية", online: "متصل الآن", like: "إعجاب", skip: "تخطٍّ", message: "أرسل رسالة",
    cards: [
      { name: "ريم", age: 24, place: "الرياض", bio: "أحب السفر والقهوة المختصة، وأدوّر على وجهتي الجاية.", tags: ["سفر", "قهوة", "تصوير"] },
      { name: "خالد", age: 27, place: "الكويت", bio: "مهندس بالنهار وقيمر بالليل. جرّبني في «هل تفضّل؟»", tags: ["ألعاب", "تقنية", "أفلام"] },
      { name: "سارة", age: 22, place: "القاهرة", bio: "قارئة نهمة، وأحب السوالف الطويلة عن أي شيء.", tags: ["كتب", "موسيقى", "طبخ"] },
      { name: "يوسف", age: 29, place: "الدار البيضاء", bio: "بودكاست في الطريق وكرة في نهاية الأسبوع.", tags: ["بودكاست", "كرة", "سفر"] },
    ],
    endTitle: "الحقيقيون بانتظارك", endBody: "هذه بطاقات توضيحية. سجّل لترى أشخاصاً نشطين وقريبين منك.",
    start: "ابدأ مجاناً", explore: "افتح الاكتشاف", again: "أعد العرض",
  },
  en: {
    demo: "Sample card", online: "Online now", like: "Like", skip: "Skip", message: "Send a message",
    cards: [
      { name: "Reem", age: 24, place: "Riyadh", bio: "I love travel and specialty coffee, always planning the next trip.", tags: ["Travel", "Coffee", "Photography"] },
      { name: "Khaled", age: 27, place: "Kuwait", bio: "Engineer by day, gamer by night. Try me at “Would You Rather”.", tags: ["Games", "Tech", "Movies"] },
      { name: "Sara", age: 22, place: "Cairo", bio: "Avid reader who enjoys long chats about anything.", tags: ["Books", "Music", "Cooking"] },
      { name: "Youssef", age: 29, place: "Casablanca", bio: "Podcasts on the road and football at the weekend.", tags: ["Podcasts", "Football", "Travel"] },
    ],
    endTitle: "Real people are waiting", endBody: "These are sample cards. Sign up to see active people near you.",
    start: "Start free", explore: "Open Discover", again: "Show again",
  },
} as const;

const THRESHOLD = 90;
type Dir = "like" | "skip";

export default function HomeDeck({ locale = "ar" }: { locale?: Locale }) {
  const t = T[locale];
  const total = t.cards.length;
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<Dir | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef<number | null>(null);
  const done = index >= total;

  const fling = (d: Dir) => {
    if (leaving || done) return;
    setLeaving(d);
    setTimeout(() => { setIndex((i) => i + 1); setLeaving(null); setDx(0); }, 240);
  };

  const onDown = (e: React.PointerEvent) => {
    if (leaving) return;
    startX.current = e.clientX;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => { if (startX.current !== null) setDx(e.clientX - startX.current); };
  const onUp = () => {
    if (startX.current === null) return;
    startX.current = null;
    setDragging(false);
    // كما في التطبيق: يمين = إعجاب، يسار = تخطٍّ
    if (dx > THRESHOLD) fling("like");
    else if (dx < -THRESHOLD) fling("skip");
    else setDx(0);
  };

  const btn = "rounded-full flex items-center justify-center bg-h-card border border-h-border h-shadow transition active:scale-90 disabled:opacity-40";

  return (
    <div className="w-full max-w-[380px] mx-auto">
      <div className="relative h-[min(54dvh,470px)] min-h-[340px]">
        {/* بطاقة النهاية تحت الكل */}
        <div className={cn("absolute inset-0 rounded-[28px] bg-h-card border border-h-border h-shadow flex flex-col items-center justify-center text-center px-7", !done && "pointer-events-none")} aria-hidden={!done}>
          <span className="w-16 h-16 rounded-full h-gradient flex items-center justify-center text-white"><Sparkles size={30} /></span>
          <p className="mt-5 text-2xl font-black text-h-text">{t.endTitle}</p>
          <p className="mt-2 text-[15px] leading-7 text-h-text2">{t.endBody}</p>
          <Link href="/register" tabIndex={done ? 0 : -1} className="auth-out mt-6 inline-flex h-12 px-8 items-center rounded-full font-extrabold text-white h-gradient">{t.start}</Link>
          <Link href="/explore" tabIndex={done ? 0 : -1} className="auth-in mt-6 inline-flex h-12 px-8 items-center rounded-full font-extrabold text-white h-gradient">{t.explore}</Link>
          <button onClick={() => setIndex(0)} tabIndex={done ? 0 : -1} className="mt-3 inline-flex items-center gap-1.5 h-10 px-4 text-sm font-bold text-h-text2 hover:text-h-text">
            <RotateCcw size={15} /> {t.again}
          </button>
        </div>

        {t.cards.map((c, i) => {
          const depth = i - index;
          if (depth < 0 || depth > 2) return null;
          const top = depth === 0;
          const s = STYLE[i % STYLE.length];
          let tx = top ? dx : 0, rot = top ? dx / 20 : 0;
          if (top && leaving === "like") { tx = 520; rot = 18; }
          if (top && leaving === "skip") { tx = -520; rot = -18; }
          const likeOp = top ? Math.min(1, Math.max(0, (leaving === "like" ? THRESHOLD : dx) / THRESHOLD)) : 0;
          const skipOp = top ? Math.min(1, Math.max(0, (leaving === "skip" ? THRESHOLD : -dx) / THRESHOLD)) : 0;
          return (
            <article
              key={c.name}
              aria-hidden={!top}
              onPointerDown={top ? onDown : undefined} onPointerMove={top ? onMove : undefined}
              onPointerUp={top ? onUp : undefined} onPointerCancel={top ? onUp : undefined}
              className={cn("absolute inset-0 rounded-[28px] overflow-hidden select-none h-shadow touch-pan-y", top ? "cursor-grab active:cursor-grabbing" : "pointer-events-none")}
              style={{
                backgroundImage: `linear-gradient(150deg, ${s.from}, ${s.to})`,
                transform: `translate(${tx}px, ${depth * 10}px) rotate(${rot}deg) scale(${1 - depth * 0.04})`,
                transition: dragging && top ? "none" : "transform .26s cubic-bezier(.2,.8,.3,1)",
                zIndex: 10 - depth,
              }}
            >
              <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_25%_18%,white,transparent_38%),radial-gradient(circle_at_85%_70%,white,transparent_30%)]" />
              <span className="absolute inset-x-0 top-[16%] text-center text-[104px] leading-none drop-shadow-lg" aria-hidden>{s.emoji}</span>

              <span className="absolute top-3.5 start-3.5 rounded-full bg-black/30 backdrop-blur px-3 py-1 text-[11px] font-bold text-white">{t.demo}</span>
              <span className="absolute top-12 start-6 px-3 py-1 rounded-xl border-4 border-white text-white text-xl font-black -rotate-12" style={{ opacity: likeOp }}>{t.like}</span>
              <span className="absolute top-12 end-6 px-3 py-1 rounded-xl border-4 border-white text-white text-xl font-black rotate-12" style={{ opacity: skipOp }}>{t.skip}</span>

              <div className="absolute inset-x-0 bottom-0 pt-20 pb-5 px-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[26px] font-extrabold leading-tight">{c.name}</h3>
                  <span className="text-2xl font-semibold opacity-90">{c.age}</span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-sm opacity-95">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22C55E]" /> {t.online}</span>
                  <span className="flex items-center gap-1"><MapPin size={14} /> {c.place}</span>
                </div>
                <p className="text-sm mt-2 opacity-95 leading-6">{c.bio}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {c.tags.map((g) => <span key={g} className="rounded-full bg-white/20 backdrop-blur px-2.5 py-1 text-[12px] font-bold">{g}</span>)}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* أزرار الاكتشاف */}
      <div className="mt-5 flex items-center justify-center gap-5">
        <button onClick={() => fling("skip")} disabled={done} aria-label={t.skip} className={cn(btn, "w-14 h-14 text-h-text2")}><X size={26} strokeWidth={2.6} /></button>
        <Link href="/register" aria-label={t.message} className={cn(btn, "auth-out w-12 h-12 text-[#0EA5E9]")}><MessageCircle size={21} /></Link>
        <Link href="/chats" aria-label={t.message} className={cn(btn, "auth-in w-12 h-12 text-[#0EA5E9]")}><MessageCircle size={21} /></Link>
        <button onClick={() => fling("like")} disabled={done} aria-label={t.like} className={cn(btn, "w-14 h-14 border-transparent h-gradient text-white")}><Heart size={25} className="fill-white" /></button>
      </div>
    </div>
  );
}
