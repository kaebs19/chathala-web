"use client";

import { useEffect, useState } from "react";
import { Check, Gem, ShoppingBag, Smartphone, Target, Trophy } from "lucide-react";
import Avatar from "@/components/hala/Avatar";
import Sheet from "@/components/hala/Sheet";
import { Spinner } from "@/components/hala/Common";
import { toast } from "@/components/hala/Toast";
import { MISSION_NAME, type LudoLeaderboard } from "@/lib/ludo/types";
import { useLudo } from "@/stores/ludoStore";
import { cn } from "@/lib/utils";

// المرحلة 2 على الويب: مهام اليوم، المتجر (عملات بالجواهر فقط — شراء الجواهر في التطبيق)، الترتيب الأسبوعي.
const fmt = (n: number) => n.toLocaleString("en-US");

function until(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}ي ${h}س` : h ? `${h}س ${m}د` : `${m}د`;
}

/** مهام اليوم: بطاقة مختصرة («2/4 · استلم») تفتح القائمة — اقتراح 12.2 للتطبيق نفسه */
export function MissionsCard() {
  const { daily, claimMission, skew } = useLudo();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  if (!daily?.missions?.length) return null;
  const done = daily.missions.filter((m) => m.progress >= m.target).length;
  const ready = daily.missions.filter((m) => m.progress >= m.target && !m.claimed).length;

  const claim = async (id: string) => {
    setBusy(id);
    const r = await claimMission(id);
    setBusy(null);
    if (r.ok) toast.success("استُلمت المكافأة"); else toast.error(r.message);
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="mt-3 w-full rounded-2xl bg-h-card border border-h-border p-3.5 flex items-center gap-3 text-start hover:border-h-primary/50 transition">
        <span className="w-11 h-11 rounded-2xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center"><Target size={22} /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-extrabold">مهام اليوم</span>
          <span className="block text-xs text-h-text2">{done}/{daily.missions.length} مكتملة · تتجدّد بعد {until(daily.resetsAt - (now + skew))}</span>
        </span>
        {ready > 0 && <span className="h-8 px-3 rounded-full h-gradient text-white text-xs font-extrabold flex items-center">استلم {ready}</span>}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="مهام اليوم">
        <ul className="space-y-2 py-2">
          {daily.missions.map((m) => {
            const complete = m.progress >= m.target;
            return (
              <li key={m.id} className="rounded-2xl bg-h-input p-3.5 flex items-center gap-3">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold">{(MISSION_NAME[m.id] || (() => m.id))(m.target)}</span>
                  <span className="mt-2 block h-1.5 rounded-full bg-h-border overflow-hidden">
                    <span className="block h-full h-gradient rounded-full" style={{ width: `${(m.progress / m.target) * 100}%` }} />
                  </span>
                  <span className="mt-1.5 block text-xs text-h-text2" dir="rtl">
                    {m.progress}/{m.target} · المكافأة {fmt(m.reward.coins)} 🪙{m.reward.gems ? ` + ${m.reward.gems} 💎` : ""}
                  </span>
                </span>
                {m.claimed ? <span className="text-h-success text-sm font-bold flex items-center gap-1"><Check size={16} /> استُلمت</span>
                  : complete ? <button disabled={!!busy} onClick={() => claim(m.id)} className="h-9 px-4 rounded-full h-gradient text-white text-sm font-extrabold">{busy === m.id ? <Spinner /> : "استلم"}</button>
                  : null}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-h-text2 pb-2">«مع صديق» تُحسب من غرفة برمز أو دعوة من المحادثة. المنسحب لا تُحسب له المباراة.</p>
      </Sheet>
    </>
  );
}

/** المتجر: عملات مقابل جواهر (عملية على الخادم). الجواهر نفسها تُشترى من التطبيق */
export function StoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { store, wallet, loadStore, buyCoins } = useLudo();
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { if (open) loadStore(); }, [open, loadStore]);

  const buy = async (id: string) => {
    setBusy(id);
    const r = await buyCoins(id);
    setBusy(null);
    if (r.ok) toast.success("أُضيفت العملات إلى رصيدك"); else toast.error(r.message);
  };

  return (
    <Sheet open={open} onClose={onClose} title="المتجر">
      <div className="py-2 space-y-3">
        {wallet && <p className="text-sm font-bold text-h-text2">رصيدك: <span dir="ltr">🪙 {fmt(wallet.coins)} · 💎 {fmt(wallet.gems)}</span></p>}
        {!store ? <div className="py-8 flex justify-center"><Spinner /></div> : (
          <div className="grid grid-cols-3 gap-2">
            {store.coinPacks.map((p) => {
              const short = (wallet?.gems ?? 0) < p.gems;
              return (
                <button key={p.id} disabled={short || !!busy} onClick={() => buy(p.id)}
                  className={cn("rounded-2xl border border-h-border bg-h-card p-3 text-center transition hover:border-h-primary/50", short && "opacity-50")}>
                  <span className="block text-3xl">🪙</span>
                  <span className="mt-1 block font-black" dir="ltr">{fmt(p.coins)}</span>
                  <span className="mt-2 inline-flex items-center gap-1 h-8 px-3 rounded-full bg-h-primary/10 text-h-primary text-sm font-extrabold">
                    {busy === p.id ? <Spinner /> : <><Gem size={14} /> {p.gems}</>}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <p className="rounded-2xl bg-h-input px-4 py-3 text-xs text-h-text2 leading-6 flex gap-2">
          <Smartphone size={16} className="shrink-0 mt-0.5" />
          شراء الجواهر والباقات من متجر الألعاب في تطبيق هلا، ورصيدك نفسه يظهر هنا. العملات للعب فقط ولا تُستبدل بمال.
        </p>
      </div>
    </Sheet>
  );
}

/** الترتيب الأسبوعي (نجوم الفوز في الدوري) وجوائز أعلى 10 */
export function LeaderboardSheet({ open, onClose, me, onPlayer }: { open: boolean; onClose: () => void; me: string; onPlayer: (id: string) => void }) {
  const emit = useLudo((s) => s.emit);
  const skew = useLudo((s) => s.skew);
  const [data, setData] = useState<LudoLeaderboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    emit<LudoLeaderboard>("ludo:leaderboard").then((r) => {
      if (r.ok) { setData(r); setError(null); } else setError(r.message);
    });
  }, [open, emit]);
  const [now] = useState(() => Date.now());

  return (
    <Sheet open={open} onClose={onClose} title="ترتيب الأسبوع" wide>
      {error ? <p className="py-8 text-center text-h-text2">{error}</p> : !data ? <div className="py-10 flex justify-center"><Spinner /></div> : (
        <div className="py-2">
          <div className="rounded-2xl bg-gradient-to-br from-[#FFC93C]/20 to-[#D08A00]/10 border border-[#FFC93C]/40 p-4">
            <p className="font-extrabold flex items-center gap-2"><Trophy size={18} className="text-[#D08A00]" /> جوائز أعلى {data.prizes.length}</p>
            <p className="mt-1 text-xs text-h-text2 leading-6">
              الأول {fmt(data.prizes[0]?.coins || 0)} 🪙{data.prizes[0]?.gems ? ` + ${data.prizes[0].gems} 💎` : ""} · ينتهي الأسبوع بعد {until(data.endsAt - (now + skew))}
            </p>
          </div>
          <p className="mt-3 text-sm font-bold">
            {data.me.rank ? <>مركزك <b className="text-h-primary">#{data.me.rank}</b> بـ {data.me.points} ⭐</> : "فُز في مباراة دوري لتدخل الترتيب ⭐"}
          </p>
          <ol className="mt-3 space-y-1.5">
            {data.top.map((r) => (
              <li key={r.id}>
                <button onClick={() => onPlayer(r.id)} className={cn("w-full h-14 rounded-2xl px-3 flex items-center gap-3 text-start", r.id === me ? "bg-h-primary/10" : "bg-h-input hover:bg-h-chip")}>
                  <span className="w-7 text-center font-black">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</span>
                  <Avatar src={r.photo} name={r.name} size="xs" />
                  <span className="flex-1 font-bold truncate">{r.id === me ? "أنت" : r.name}</span>
                  <span className="font-extrabold text-sm" dir="ltr">{r.points} ⭐</span>
                </button>
              </li>
            ))}
          </ol>
          {!data.top.length && <p className="py-6 text-center text-h-text2 text-sm">لا أحد في الترتيب هذا الأسبوع بعد — كن الأول.</p>}
        </div>
      )}
    </Sheet>
  );
}

export function LobbyShortcuts({ onStore, onBoard }: { onStore: () => void; onBoard: () => void }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button onClick={onStore} className="h-12 rounded-2xl bg-h-card border border-h-border font-extrabold flex items-center justify-center gap-2 hover:border-h-primary/50">
        <ShoppingBag size={18} className="text-h-primary" /> المتجر
      </button>
      <button onClick={onBoard} className="h-12 rounded-2xl bg-h-card border border-h-border font-extrabold flex items-center justify-center gap-2 hover:border-h-primary/50">
        <Trophy size={18} className="text-[#D08A00]" /> الترتيب
      </button>
    </div>
  );
}
