"use client";

import { useEffect, useState } from "react";
import { Bot, Copy, Crown, Gift, Lock, LogIn, Smartphone, Trophy, Users, X } from "lucide-react";
import Avatar from "@/components/hala/Avatar";
import { Spinner } from "@/components/hala/Common";
import { toast } from "@/components/hala/Toast";
import { LEAGUE_NAME, TITLE_NAME, prizeFor, type LudoLeagueInfo, type LudoMode } from "@/lib/ludo/types";
import { useLudo } from "@/stores/ludoStore";
import { LeaderboardSheet, LobbyShortcuts, MissionsCard, StoreSheet } from "@/components/ludo/LudoExtras";
import { PlayerCardSheet } from "@/components/ludo/LudoSocial";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("en-US");
const LEAGUE_STYLE: Record<string, string> = {
  bronze: "from-[#C77B3B] to-[#8A4B1C]", silver: "from-[#A9B4C2] to-[#5F6B7A]", gold: "from-[#FFC93C] to-[#D08A00]",
};

type Setup = { key: string; label: string; mode: LudoMode; size: number };
const SETUPS: Setup[] = [
  { key: "2", label: "لاعبان", mode: "quick", size: 2 },
  { key: "4", label: "4 لاعبين", mode: "quick", size: 4 },
  { key: "teams", label: "فرق 2×2", mode: "teams", size: 4 },
];

/** لوبي هلا لودو على الويب: الرصيد والمكافأة اليومية، الدوري، ضدّ الكمبيوتر، والغرف مع الأصدقاء */
export default function LudoLobby({ me }: { me: string }) {
  const { wallet, leagues, leagueBanUntil, skew, queue, room, dropped, loadWallet, claimDaily, solo, joinQueue, leaveQueue, createRoom, joinRoom, startRoom, leaveRoom } = useLudo();
  const [setup, setSetup] = useState<Setup>(SETUPS[0]);
  const [busy, setBusy] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"store" | "board" | null>(null);
  const [cardOf, setCardOf] = useState<string | null>(null);
  // ساعة للمكافأة اليومية وقفل الدوري (لا Date.now أثناء الرسم)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);

  useEffect(() => {
    useLudo.getState().emit("ludo:wallet").then((r) => {
      if (r.ok) loadWallet();
      else setLoadError(r.message);
    });
  }, [loadWallet]);

  useEffect(() => { if (dropped) toast.error(dropped); }, [dropped]);

  const run = async (key: string, fn: () => Promise<{ ok: boolean; message?: string }>) => {
    if (busy) return;
    setBusy(key);
    const r = await fn();
    setBusy(null);
    if (!r.ok) toast.error(r.message || "تعذّر تنفيذ الطلب");
  };

  if (loadError) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <p className="text-4xl">🎲</p>
        <p className="mt-4 font-extrabold text-lg">{loadError}</p>
        <button onClick={() => { setLoadError(null); loadWallet(); }} className="mt-5 h-11 px-6 rounded-full bg-h-input font-bold">إعادة المحاولة</button>
      </div>
    );
  }
  if (!wallet) return <div className="py-24 flex justify-center"><Spinner /></div>;

  if (queue) return <Searching mode={queue.mode} size={queue.size} league={queue.league ? leagues.find((l) => l.id === queue.league) : undefined} since={queue.since} botFillMs={queue.botFillMs} onCancel={leaveQueue} />;
  if (room) return <RoomView me={me} onStart={() => run("start", startRoom)} onLeave={leaveRoom} starting={busy === "start"} />;

  const dailyReady = !wallet.dailyAvailableAt || wallet.dailyAvailableAt <= now + skew;
  const banned = leagueBanUntil && leagueBanUntil > now + skew;

  return (
    <div className="max-w-[560px] mx-auto px-4 pb-8">
      {/* الرصيد */}
      <div className="mt-4 rounded-3xl p-5 text-white bg-gradient-to-br from-[#2A0A4A] to-[#5B1A8C] relative overflow-hidden">
        <div className="absolute -top-10 -end-10 w-40 h-40 rounded-full bg-white/10" />
        <p className="text-sm font-bold opacity-80">هلا لودو</p>
        <div className="mt-2 flex items-center gap-5">
          <span className="text-3xl font-black" dir="ltr">🪙 {fmt(wallet.coins)}</span>
          <span className="text-xl font-extrabold opacity-90" dir="ltr">💎 {fmt(wallet.gems)}</span>
        </div>
        <p className="mt-1 text-xs opacity-75">{wallet.played} مباراة · {wallet.wins} فوز{wallet.title ? ` · ${TITLE_NAME[wallet.title] || wallet.title}` : ""}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {dailyReady ? (
            <button onClick={() => run("daily", claimDaily)} disabled={!!busy} className="h-10 px-4 rounded-full bg-white text-[#5B1A8C] font-extrabold text-sm flex items-center gap-1.5">
              <Gift size={16} /> استلم {fmt(wallet.dailyBonus)} 🪙 اليوم
            </button>
          ) : <span className="h-10 px-4 rounded-full bg-white/15 font-bold text-sm flex items-center gap-1.5"><Gift size={16} /> المكافأة اليومية استُلمت</span>}
        </div>
      </div>

      <MissionsCard />
      <LobbyShortcuts onStore={() => setSheet("store")} onBoard={() => setSheet("board")} />
      <StoreSheet open={sheet === "store"} onClose={() => setSheet(null)} />
      <LeaderboardSheet open={sheet === "board"} onClose={() => setSheet(null)} me={me} onPlayer={(id) => setCardOf(id)} />
      <PlayerCardSheet playerId={cardOf} onClose={() => setCardOf(null)} me={me} muted={false} onToggleMute={() => {}} />

      {/* اختيار عدد اللاعبين */}
      <div className="mt-5 grid grid-cols-3 gap-2 p-1 rounded-2xl bg-h-input" role="radiogroup" aria-label="عدد اللاعبين">
        {SETUPS.map((s) => (
          <button key={s.key} role="radio" aria-checked={setup.key === s.key} onClick={() => setSetup(s)}
            className={cn("h-11 rounded-xl font-extrabold text-sm transition", setup.key === s.key ? "bg-h-card text-h-primary h-shadow" : "text-h-text2")}>
            {s.label}
          </button>
        ))}
      </div>

      {/* الدوري */}
      <h2 className="mt-6 mb-2 font-black text-lg flex items-center gap-2"><Trophy size={19} className="text-[#D08A00]" /> الدوري</h2>
      {banned && (
        <p className="mb-2 rounded-2xl bg-h-error/10 text-h-error text-sm font-bold px-4 py-3 flex items-center gap-2">
          <Lock size={15} /> الدوري مقفل عليك مؤقتاً بعد خروج متكرر — جرّب مباراة ودّية.
        </p>
      )}
      <div className="grid gap-2">
        {leagues.map((l: LudoLeagueInfo) => {
          const short = wallet.coins < l.fee;
          const locked = short || !!banned;
          return (
            <button key={l.id} disabled={locked || !!busy} onClick={() => run(`q-${l.id}`, () => joinQueue(setup.mode, setup.size, l.id))}
              className={cn("rounded-2xl p-4 flex items-center gap-4 text-start text-white bg-gradient-to-br transition active:scale-[.98] disabled:active:scale-100", LEAGUE_STYLE[l.id], locked && "opacity-55 grayscale-[.4]")}>
              <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center"><Crown size={24} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-black text-lg">الدوري {LEAGUE_NAME[l.id]}</span>
                <span className="block text-sm opacity-90">رسوم الدخول {fmt(l.fee)} 🪙 · الجائزة {fmt(prizeFor(l, setup.mode, setup.size))} 🪙</span>
                {short && <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold bg-black/25 rounded-full px-2.5 py-0.5"><Lock size={12} /> الرصيد لا يكفي</span>}
              </span>
              {busy === `q-${l.id}` && <Spinner />}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-h-text2 leading-6">تُخصم رسوم الدخول عند بدء المباراة فقط، والجائزة للفائز. العملات للعب داخل اللعبة فقط ولا تُستبدل بمال.</p>

      {/* ودّي */}
      <h2 className="mt-6 mb-2 font-black text-lg">مباراة ودّية</h2>
      <div className="grid sm:grid-cols-2 gap-2">
        <button onClick={() => run("solo", () => solo(setup.mode, setup.size))} disabled={!!busy}
          className="rounded-2xl p-4 bg-h-card border border-h-border flex items-center gap-3 text-start hover:border-h-primary/50 transition">
          <span className="w-11 h-11 rounded-2xl bg-[#0EA5E9]/12 text-[#0EA5E9] flex items-center justify-center"><Bot size={22} /></span>
          <span className="flex-1"><span className="block font-extrabold">ضدّ الكمبيوتر</span><span className="block text-xs text-h-text2">تدرّب بلا رسوم</span></span>
          {busy === "solo" && <Spinner />}
        </button>
        <button onClick={() => run("room", () => createRoom(setup.mode, setup.size))} disabled={!!busy}
          className="rounded-2xl p-4 bg-h-card border border-h-border flex items-center gap-3 text-start hover:border-h-primary/50 transition">
          <span className="w-11 h-11 rounded-2xl bg-h-primary/12 text-h-primary flex items-center justify-center"><Users size={22} /></span>
          <span className="flex-1"><span className="block font-extrabold">غرفة مع أصدقائك</span><span className="block text-xs text-h-text2">أنشئ رمزاً وشاركه</span></span>
          {busy === "room" && <Spinner />}
        </button>
      </div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) run("join", () => joinRoom(code)); }}>
        <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="رمز الغرفة"
          className="flex-1 h-12 rounded-2xl bg-h-input px-4 font-bold tracking-widest outline-none border-[1.5px] border-transparent focus:border-h-primary" dir="ltr" aria-label="رمز الغرفة" />
        <button disabled={!code.trim() || !!busy} className="h-12 px-5 rounded-2xl h-gradient text-white font-extrabold flex items-center gap-1.5 disabled:opacity-50">
          <LogIn size={17} className="rtl:-scale-x-100" /> انضم
        </button>
      </form>

      <p className="mt-6 rounded-2xl bg-h-input px-4 py-3 text-xs text-h-text2 leading-6 flex gap-2">
        <Smartphone size={16} className="shrink-0 mt-0.5" />
        رصيدك واحد بين الموقع والتطبيق. شراء الجواهر والباقات بمال من تطبيق هلا.
      </p>
    </div>
  );
}

function Searching({ mode, size, league, since, botFillMs, onCancel }: {
  mode: LudoMode; size: number; league?: LudoLeagueInfo; since: number; botFillMs: number; onCancel: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const secs = Math.floor((now - since) / 1000);
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="relative w-36 h-36 mx-auto">
        <span className="absolute inset-0 rounded-full border-4 border-h-primary/20" />
        <span className="absolute inset-0 rounded-full border-4 border-transparent border-t-h-primary animate-spin" />
        <span className="absolute inset-0 flex items-center justify-center text-5xl">🎲</span>
      </div>
      <p className="mt-6 text-xl font-black">نبحث عن خصوم…</p>
      <p className="mt-1 text-sm text-h-text2">
        {league ? `الدوري ${LEAGUE_NAME[league.id]} · ${size === 2 ? "لاعبان" : mode === "teams" ? "فرق" : "4 لاعبين"}` : "مباراة ودّية"} · {secs}ث
      </p>
      {secs * 1000 > botFillMs * 0.6 && <p className="mt-3 text-xs text-h-text2">إن لم نجد أحداً قريباً يكمل الكمبيوتر المقاعد.</p>}
      {league && <p className="mt-1 text-xs text-h-text2">لا تُخصم الرسوم إلا عند بدء المباراة.</p>}
      <button onClick={onCancel} className="mt-8 h-12 px-8 rounded-full bg-h-input font-bold inline-flex items-center gap-2"><X size={17} /> إلغاء</button>
    </div>
  );
}

function RoomView({ me, onStart, onLeave, starting }: { me: string; onStart: () => void; onLeave: () => void; starting: boolean }) {
  const room = useLudo((s) => s.room)!;
  const host = room.hostId === me;
  const copy = async () => { try { await navigator.clipboard.writeText(room.code); toast.success("نُسخ الرمز"); } catch { /* المتصفح منع النسخ */ } };
  return (
    <div className="max-w-md mx-auto px-4 py-10 text-center">
      <p className="text-sm font-bold text-h-text2">رمز الغرفة</p>
      <button onClick={copy} className="mt-2 inline-flex items-center gap-3 text-5xl font-black tracking-[.3em] h-gradient-text" dir="ltr">
        {room.code} <Copy size={22} className="text-h-text2" />
      </button>
      <p className="mt-2 text-sm text-h-text2">شارك الرمز مع أصدقائك ليدخلوا من «انضم» في التطبيق أو الموقع.</p>
      <ul className="mt-8 grid gap-2 text-start">
        {Array.from({ length: room.size }, (_, i) => room.players[i]).map((p, i) => (
          <li key={i} className="h-14 rounded-2xl bg-h-card border border-h-border px-3 flex items-center gap-3">
            {p ? <><Avatar src={p.photo} name={p.name} size="xs" /><span className="flex-1 font-bold truncate">{p.id === me ? "أنت" : p.name}</span>{p.id === room.hostId && <Crown size={16} className="text-[#D08A00]" />}</>
              : <span className="text-h-text2 text-sm">بانتظار لاعب…</span>}
          </li>
        ))}
      </ul>
      {host && room.players.length < 2 && <p className="mt-3 text-xs text-h-text2">تبدأ المباراة حين ينضمّ لاعب واحد على الأقل.</p>}
      {host && room.size === 4 && room.players.length >= 2 && room.players.length < 4 && <p className="mt-3 text-xs text-h-text2">يمكنك البدء الآن ويكمل الكمبيوتر المقاعد الفارغة.</p>}
      <div className="mt-6 grid gap-2">
        {host ? (
          <button onClick={onStart} disabled={starting || room.players.length < 2}
            className="h-12 rounded-full h-gradient text-white font-extrabold disabled:opacity-50 flex items-center justify-center gap-2">{starting ? <Spinner /> : "ابدأ المباراة"}</button>
        ) : <p className="text-sm font-bold text-h-text2">بانتظار صاحب الغرفة ليبدأ…</p>}
        <button onClick={onLeave} className="h-12 rounded-full bg-h-input font-bold">مغادرة الغرفة</button>
      </div>
    </div>
  );
}
