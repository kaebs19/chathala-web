"use client";

import { useEffect, useMemo, useState } from "react";
import { Bot, Crown, LogOut, MessageCircle, RotateCcw, Smile, Sparkles, Trophy, WifiOff } from "lucide-react";
import Avatar from "@/components/hala/Avatar";
import { Confirm } from "@/components/hala/Sheet";
import { toast } from "@/components/hala/Toast";
import LudoBoard, { LudoDie, useLudoAnimation } from "@/components/ludo/LudoBoard";
import { PALETTE, quarterTurns, screenCorner } from "@/lib/ludo/geometry";
import { LEAGUE_NAME, type LudoGame, type LudoPlayer, type LudoSeat } from "@/lib/ludo/types";
import { useLudo } from "@/stores/ludoStore";
import { Bubble, ChatSheet, PlayerCardSheet, useMuted } from "@/components/ludo/LudoSocial";
import type { LudoBubble } from "@/lib/ludo/types";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("en-US");

/** الوقت المتبقي لمهلة الخادم (بتصحيح فرق الساعة) — يتحدّث كل 250ms */
function useRemaining(deadline: number | null | undefined, skew: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline ? Math.max(0, deadline - (now + skew)) : 0;
}

export default function LudoMatch({ me }: { me: string }) {
  const { game, ended, skew, act, closeEnded, resume, bubbles, unread } = useLudo();
  const anim = useLudoAnimation(game);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [sending, setSending] = useState(false);
  // الورقة تُبنى من جديد مع كل فتح (key) — زرّ العبارات يفتحها على تبويبها
  const [chatOpen, setChatOpen] = useState<false | "chat" | "emotes">(false);
  const [cardOf, setCardOf] = useState<string | null>(null);
  const { muted, toggle: toggleMute } = useMuted(me);

  const g = game!;
  const mySeat = g.seats.find((s) => s.id === me);
  const turns = quarterTurns(mySeat?.color);
  const current = g.seats[g.turn];
  const myTurn = !!mySeat && g.currentPlayerId === me && !mySeat.takenOver && g.phase !== "ended";
  const canAct = myTurn && !sending && !anim.busy;
  const movable = useMemo(() => new Set(canAct && g.phase === "move" ? g.legalMoves.map((m) => m.token) : []), [canAct, g.phase, g.legalMoves]);
  const remaining = useRemaining(g.phase === "ended" ? null : g.deadlineAt, skew);
  const fullMs = g.offline?.includes(g.currentPlayerId || "") && g.offlineTurnMs ? Math.min(g.offlineTurnMs, g.turnMs) : g.turnMs;

  const run = async (ev: Parameters<typeof act>[0], extra?: Record<string, unknown>) => {
    if (sending) return;
    setSending(true);
    const r = await act(ev, extra);
    setSending(false);
    // سباق مع مؤقّت الخادم أو حالة أحدث في الطريق — لا رسالة
    if (!r.ok && !/STALE_VERSION|NOT_YOUR_TURN|NOT_ROLL_PHASE|NOT_MOVE_PHASE|GAME_ENDED/.test(r.code)) toast.error(r.message);
  };

  const player = (id: string) => g.players.find((p) => p.id === id);
  // اللاعبون بزوايا ظهور ألوانهم بعد التدوير: الأعلى (0،1) فوق اللوحة والأسفل (3،2) تحتها
  const byCorner = (corner: number) => g.seats.find((s) => screenCorner(s.color, turns) === corner);
  const row = (corners: number[]) => corners.map((c) => {
    const s = byCorner(c);
    return s ? seatCard(s, c === 0 || c === 3 ? "start" : "end") : <span key={c} />;
  });

  // align: start = جهة اليسار (الزاويتان 0 و3)، end = اليمين
  const seatCard = (s: LudoSeat, align: "start" | "end") => (
    <PlayerChip key={s.id} seat={s} player={player(s.id)} me={me} game={g} align={align}
      active={g.currentPlayerId === s.id && g.phase !== "ended"} progress={fullMs ? remaining / fullMs : 0}
      bubble={muted.includes(s.id) ? undefined : bubbles.find((b) => b.playerId === s.id)}
      toName={(id) => (id === me ? "أنت" : player(id)?.name)}
      onOpen={s.isBot ? undefined : () => setCardOf(s.id)} />
  );

  const hint = !mySeat ? "" :
    mySeat.takenOver ? "" :
    g.phase === "ended" ? "" :
    !myTurn ? `دور ${player(g.currentPlayerId || "")?.name || "الخصم"}…` :
    g.phase === "roll" ? "دورك! اضغط النرد" :
    g.legalMoves.length ? "اختر قطعة لتحريكها" : "لا حركة ممكنة بهذه الرمية";

  return (
    <div className="max-w-[560px] mx-auto px-3 pb-4">
      {/* الترويسة */}
      <div className="h-14 flex items-center justify-between">
        <button onClick={() => setConfirmLeave(true)} className="h-9 px-3 rounded-full bg-h-input text-sm font-bold flex items-center gap-1.5 text-h-text2 hover:text-h-error">
          <LogOut size={16} className="rtl:-scale-x-100" /> انسحاب
        </button>
        {g.stake ? (
          <span className="h-9 px-3 rounded-full bg-[#FFC93C]/15 text-[#B7791F] text-sm font-extrabold flex items-center gap-1.5">
            <Trophy size={15} /> {LEAGUE_NAME[g.stake.league]} · الجائزة {fmt(g.stake.prize)}
          </span>
        ) : <span className="text-sm font-bold text-h-text2">مباراة ودّية</span>}
      </div>

      {/* على الشاشات القصيرة (لابتوب) تصغر اللوحة كي يبقى النرد ظاهراً بلا تمرير — واللاعبون بعرضها */}
      <div className="mx-auto" style={{ maxWidth: "max(300px, calc(100dvh - 290px))" }}>
        {/* الصفّان LTR كاللوحة: كل لاعب بجانب زاوية لونه */}
        <div dir="ltr" className="flex justify-between gap-2 mb-2">{row([0, 1])}</div>
        <LudoBoard game={g} shown={anim.shown} myId={me} turns={turns} movable={movable} hopping={anim.hopping}
          onTapToken={(token) => run("ludo:move", { token })} />
        <div dir="ltr" className="flex justify-between gap-2 mt-2">{row([3, 2])}</div>
      </div>

      {/* التحكّم */}
      <div className="mt-4 rounded-3xl bg-h-card border border-h-border p-4 flex items-center gap-4">
        {current && (
          <LudoDie value={g.dice} color={current.color} rolling={anim.rolling} pulse={canAct && g.phase === "roll"}
            onClick={canAct && g.phase === "roll" ? () => run("ludo:roll") : undefined} />
        )}
        <div className="flex-1 min-w-0 space-y-2">
          {mySeat?.takenOver ? (
            <>
              <p className="text-sm font-bold flex items-center gap-1.5"><Bot size={16} className="text-h-primary" /> الكمبيوتر يلعب عنك</p>
              {(mySeat.comebacksLeft ?? 0) > 0 && <button onClick={() => resume()} className="h-10 px-4 rounded-full h-gradient text-white font-extrabold text-sm">استعد التحكم</button>}
            </>
          ) : (
            <p className={cn("font-extrabold", myTurn ? "text-h-primary" : "text-h-text2 text-sm")}>{hint}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {canAct && g.canReroll && g.phase === "move" && (
              <button onClick={() => run("ludo:reroll")} className="h-9 px-3.5 rounded-full bg-h-input font-bold text-sm flex items-center gap-1.5">
                <RotateCcw size={15} /> أعد الرمي {g.rerollCost ? `(${g.rerollCost} 💎)` : "(مجاناً)"}
              </button>
            )}
            {canAct && g.phase === "move" && !g.legalMoves.length && (
              <button onClick={() => run("ludo:pass")} className="h-9 px-3.5 rounded-full bg-h-input font-bold text-sm">تخطَّ الدور</button>
            )}
            {mySeat && !mySeat.takenOver && g.phase !== "ended" && !g.boosts?.includes(me) && (
              <button onClick={() => run("ludo:boost")} title="+1 لوزن الستة في هذه المباراة — يراه خصومك"
                className="h-9 px-3.5 rounded-full bg-[#FFC93C]/15 text-[#B7791F] font-extrabold text-sm flex items-center gap-1.5">
                <Sparkles size={15} /> نرد الحظ ({g.boostCost ?? 5} 💎)
              </button>
            )}
            {g.claimable?.includes(me) && (
              <button onClick={() => run("ludo:claim")} className="h-9 px-3.5 rounded-full h-gradient text-white font-extrabold text-sm flex items-center gap-1.5">
                <Crown size={15} /> أنهِ المباراة فائزاً
              </button>
            )}
          </div>
        </div>
      </div>

      {/* الدردشة والعبارات */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => setChatOpen("chat")} className="relative h-11 rounded-full bg-h-card border border-h-border font-extrabold text-sm flex items-center justify-center gap-2">
          <MessageCircle size={17} className="text-h-primary" /> الدردشة
          {unread > 0 && !chatOpen && <span className="absolute -top-1 end-3 min-w-5 h-5 px-1 rounded-full bg-h-error text-white text-[10px] font-black flex items-center justify-center">{unread}</span>}
        </button>
        <button onClick={() => setChatOpen("emotes")} className="h-11 rounded-full bg-h-card border border-h-border font-extrabold text-sm flex items-center justify-center gap-2">
          <Smile size={17} className="text-[#F59E0B]" /> عبارات وملصقات
        </button>
      </div>
      {chatOpen && <ChatSheet key={chatOpen} open onClose={() => setChatOpen(false)} game={g} me={me} mutedIds={muted} initialTab={chatOpen} />}
      <PlayerCardSheet playerId={cardOf} onClose={() => setCardOf(null)} me={me} gameId={g.gameId}
        muted={!!cardOf && muted.includes(cardOf)} onToggleMute={() => cardOf && toggleMute(cardOf)} />

      <Confirm open={confirmLeave} onClose={() => setConfirmLeave(false)} danger confirmText="انسحب"
        title="الانسحاب من المباراة؟"
        message={g.stake ? "تُحسب خسارة ولا تُعاد رسوم الدخول، والخروج المتكرر من الدوري يمنعك منه مؤقتاً." : "تُحسب خسارة في هذه المباراة."}
        onConfirm={async () => { setConfirmLeave(false); await run("ludo:leave"); closeEnded(); }} />

      {ended && ended.gameId === g.gameId && <EndedSheet game={g} me={me} onClose={closeEnded} />}
    </div>
  );
}

function PlayerChip({ seat, player, me, game, active, progress, align, bubble, toName, onOpen }: {
  seat: LudoSeat; player?: LudoPlayer; me: string; game: LudoGame; active: boolean; progress: number; align: "start" | "end";
  bubble?: LudoBubble; toName: (id: string) => string | undefined; onOpen?: () => void;
}) {
  const c = PALETTE[seat.color];
  const offline = game.offline?.includes(seat.id);
  const left = seat.status === "left";
  const name = seat.id === me ? "أنت" : player?.name || "لاعب";
  return (
    // relative z-30: فقاعة العبارة فوق اللوحة (تأتي بعده في الترتيب) — ولا opacity على الحاوية كي لا تبهت الفقاعة
    <div dir="ltr" className={cn("relative z-30 flex items-center gap-2 min-w-0 rounded-2xl px-2 py-1.5 transition", align === "end" ? "flex-row-reverse text-right" : "text-left",
      active && "bg-h-card h-shadow", left && "grayscale")}>
      <span className="relative shrink-0 rounded-full p-[3px]" style={{
        background: active ? `conic-gradient(${c.base} ${Math.round(progress * 360)}deg, color-mix(in srgb, ${c.base} 18%, transparent) 0)` : c.base,
      }}>
        <span className="block rounded-full bg-h-card p-[2px]">
          {seat.isBot && !player?.photo ? (
            <span className="w-9 h-9 rounded-full flex items-center justify-center text-white" style={{ background: c.base }}><Bot size={18} /></span>
          ) : <Avatar src={player?.photo} name={player?.name} size="xs" className="!w-9 !h-9" />}
        </span>
        {offline && <span className="absolute -bottom-1 -end-1 w-5 h-5 rounded-full bg-h-error text-white flex items-center justify-center border-2 border-h-card" title="انقطع الاتصال"><WifiOff size={10} /></span>}
      </span>
      <span className="min-w-0 relative">
        {bubble && <Bubble emote={bubble.emote} text={bubble.text} toName={bubble.to ? toName(bubble.to) : undefined} />}
        <button type="button" onClick={onOpen} disabled={!onOpen} dir="auto"
          className="block text-[13px] font-extrabold truncate max-w-[110px] enabled:hover:underline disabled:cursor-default">{name}</button>
        <span className="block text-[11px] font-bold" style={{ color: c.base }}>
          {left ? "انسحب" : seat.takenOver ? "الكمبيوتر يلعب" : offline ? "انقطع الاتصال" : seat.status === "finished" ? "وصل ✓" : active ? "دوره الآن" : " "}
        </span>
      </span>
    </div>
  );
}

function EndedSheet({ game, me, onClose }: { game: LudoGame; me: string; onClose: () => void }) {
  const ended = useLudo((s) => s.ended)!;
  const won = ended.winners?.includes(me);
  const reward = ended.rewards?.find((r) => r.id === me);
  const name = (id: string) => (id === me ? "أنت" : game.players.find((p) => p.id === id)?.name || "لاعب");
  const ranking = [...(ended.ranking || [])].sort((a, b) => a.place - b.place);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[var(--h-overlay)] h-fade">
      <div className="w-full max-w-sm rounded-3xl bg-h-card p-6 text-center h-pop">
        <p className="text-5xl">{won ? "🏆" : "🎲"}</p>
        <p className={cn("mt-3 text-2xl font-black", won ? "h-gradient-text" : "text-h-text")}>{won ? "فزت!" : "انتهت المباراة"}</p>
        {reward && (
          <p className={cn("mt-2 font-extrabold", reward.delta >= 0 ? "text-h-success" : "text-h-error")} dir="ltr">
            {reward.delta >= 0 ? "+" : ""}{fmt(reward.delta)} 🪙{reward.points ? ` · +${reward.points} ⭐` : ""}
          </p>
        )}
        <ol className="mt-5 space-y-2 text-start">
          {ranking.map((r) => (
            <li key={r.id} className={cn("flex items-center gap-3 rounded-xl px-3 h-11", r.id === me ? "bg-h-primary/10" : "bg-h-input")}>
              <span className="w-6 text-center font-black">{r.place === 1 ? "🥇" : r.place === 2 ? "🥈" : r.place}</span>
              <span className="flex-1 font-bold truncate">{name(r.id)}</span>
              {r.left && <span className="text-xs text-h-text2">انسحب</span>}
            </li>
          ))}
        </ol>
        <button onClick={onClose} className="mt-6 w-full h-12 rounded-full h-gradient text-white font-extrabold">العودة للألعاب</button>
      </div>
    </div>
  );
}
