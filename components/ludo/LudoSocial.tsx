"use client";

import { useEffect, useRef, useState } from "react";
import { Ban, Crown, Flag, Lock, Send, Swords, Volume2, VolumeX } from "lucide-react";
import Avatar from "@/components/hala/Avatar";
import Sheet from "@/components/hala/Sheet";
import { Spinner } from "@/components/hala/Common";
import { toast } from "@/components/hala/Toast";
import { countryName } from "@/lib/countries";
import { FREE_STICKERS, PHRASES, PREMIUM_STICKERS, TITLE_NAME, phraseText, type LudoGame, type LudoPlayerCard } from "@/lib/ludo/types";
import { useLudo } from "@/stores/ludoStore";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

// دردشة المباراة والعبارات والملصقات وبطاقة اللاعب — utils/ludo/chat.js (فلتر الترويج والكلمات) وsocketHandlers.js.
// الكتم على الجهاز (كالتطبيق: ludo.muted.<myId>) يُخفي رسائل اللاعب وعباراته وملصقاته في كل المباريات.

const MAX_LEN = 80;
const muteKey = (me: string) => `ludo.muted.${me}`;

export function useMuted(me: string) {
  const [muted, setMuted] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(muteKey(me)) || "[]"); } catch { return []; }
  });
  const toggle = (id: string) => setMuted((m) => {
    const next = m.includes(id) ? m.filter((x) => x !== id) : [...m, id];
    try { localStorage.setItem(muteKey(me), JSON.stringify(next)); } catch { /* تخزين محجوب */ }
    return next;
  });
  return { muted, toggle };
}

export const stickerSrc = (id: string) => `/ludo/stickers/${id}.svg`;

/** فقاعة فوق صورة اللاعب: عبارة أو ملصق أو رسالة */
export function Bubble({ emote, text, toName }: { emote?: string; text?: string; toName?: string }) {
  const phrase = emote ? phraseText(emote) : null;
  return (
    <span className="absolute bottom-full mb-1 start-0 z-20 h-pop pointer-events-none">
      {emote && !phrase ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={stickerSrc(emote)} alt="" className="w-14 h-14 drop-shadow-lg" />
      ) : (
        <span dir="rtl" className="block max-w-[170px] w-max rounded-2xl rounded-bs-sm bg-white text-[#1D1B2E] text-[12px] font-bold px-2.5 py-1.5 shadow-lg leading-5 break-words">
          {toName ? `${toName}: ` : ""}{phrase || text}
        </span>
      )}
    </span>
  );
}

export function ChatSheet({ open, onClose, game, me, mutedIds, initialTab = "chat" }: { open: boolean; onClose: () => void; game: LudoGame; me: string; mutedIds: string[]; initialTab?: "chat" | "emotes" }) {
  const { sendChat, sendEmote, clearUnread } = useLudo();
  const premium = !!useAuthStore((s) => s.user?.isPremium);
  const [tab, setTab] = useState<"chat" | "emotes">(initialTab);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const lines = (game.chat || []).filter((l) => !mutedIds.includes(l.playerId));
  const name = (id: string) => (id === me ? "أنت" : game.players.find((p) => p.id === id)?.name || "لاعب");

  useEffect(() => { if (open) clearUnread(); }, [open, lines.length, clearUnread]);
  useEffect(() => { listRef.current?.scrollTo({ top: 1e6 }); }, [lines.length, open]);

  const send = async (t: string) => {
    const v = t.trim();
    if (!v || sending) return;
    setSending(true); setError(null);
    const r = await sendChat(v);
    setSending(false);
    // الرفض (ترويج/كلمات محظورة/مهلة) يُعرض تحت الحقل — الرسالة لا تُرسل ولا تُطمس
    if (r.ok) setText(""); else setError(r.message);
  };
  const emote = async (id: string) => {
    const r = await sendEmote(id);
    if (r.ok) onClose(); else toast.error(r.message);
  };

  return (
    <Sheet open={open} onClose={onClose} title="الدردشة">
      <div className="flex gap-1 p-1 rounded-xl bg-h-input mb-3">
        {([["chat", "رسائل"], ["emotes", "عبارات وملصقات"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex-1 h-9 rounded-lg text-sm font-extrabold", tab === k ? "bg-h-card text-h-primary h-shadow" : "text-h-text2")}>{l}</button>
        ))}
      </div>
      {tab === "chat" ? (
        <>
          <div ref={listRef} className="h-[38dvh] overflow-y-auto h-scroll space-y-2 pb-2">
            {!lines.length && <p className="py-10 text-center text-sm text-h-text2">لا رسائل بعد — قل «هلا» 👋</p>}
            {lines.map((l) => (
              <div key={l.id} className={cn("flex", l.playerId === me ? "justify-end" : "justify-start")}>
                <span className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-6", l.playerId === me ? "h-bubble-mine" : "bg-h-input")}>
                  {l.playerId !== me && <b className="block text-[11px] text-h-primary">{name(l.playerId)}</b>}
                  <span dir="auto">{l.text}</span>
                </span>
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 overflow-x-auto h-no-scrollbar pb-2">
            {PHRASES.slice(0, 8).map((p) => (
              <button key={p} onClick={() => send(p)} className="shrink-0 h-8 px-3 rounded-full bg-h-input text-[12px] font-bold">{p}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 pb-1">
            <input value={text} onChange={(e) => { setText(e.target.value.slice(0, MAX_LEN)); setError(null); }} placeholder="اكتب رسالة…" maxLength={MAX_LEN}
              className="flex-1 h-11 rounded-full bg-h-input px-4 outline-none border-[1.5px] border-transparent focus:border-h-primary" aria-label="رسالة" />
            <button disabled={!text.trim() || sending} aria-label="إرسال" className="w-11 h-11 rounded-full h-gradient text-white flex items-center justify-center disabled:opacity-40">
              {sending ? <Spinner /> : <Send size={18} className="rtl:-scale-x-100" />}
            </button>
          </form>
          {error && <p className="text-xs font-bold text-h-error pb-1">{error}</p>}
          <p className="text-[11px] text-h-text2 pb-1">الرسائل تُفحص قبل وصولها وتُحفظ للإشراف. لا روابط ولا حسابات خارجية.</p>
        </>
      ) : (
        <div className="pb-2">
          <div className="grid grid-cols-2 gap-1.5">
            {PHRASES.map((p, i) => (
              <button key={p} onClick={() => emote(`phrase_${i + 1}`)} className="h-10 rounded-xl bg-h-input text-sm font-bold">{p}</button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-6 gap-1.5">
            {[...FREE_STICKERS, ...PREMIUM_STICKERS].map((s) => {
              const locked = PREMIUM_STICKERS.includes(s) && !premium;
              return (
                <button key={s} onClick={() => (locked ? toast.info("هذا الملصق لمشتركي هلا+") : emote(s))}
                  className={cn("relative aspect-square rounded-xl bg-h-input p-1", locked && "opacity-50")} aria-label={s}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={stickerSrc(s)} alt="" className="w-full h-full" />
                  {locked && <Lock size={12} className="absolute bottom-1 end-1 text-h-gold" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Sheet>
  );
}

const REPORT = [["harassment", "إساءة أو تحرّش"], ["inappropriate_content", "محتوى غير لائق"], ["spam", "سبام أو ترويج"], ["hate_speech", "خطاب كراهية"], ["other", "سبب آخر"]] as const;

/** بطاقة اللاعب: الضغط على اسمه في المباراة أو الترتيب */
type CardProps = { playerId: string | null; onClose: () => void; me: string; gameId?: string; muted: boolean; onToggleMute: () => void };

export function PlayerCardSheet(props: CardProps) {
  return (
    <Sheet open={!!props.playerId} onClose={props.onClose}>
      {/* key: لاعب جديد = حالة جديدة (لا بطاقة السابق أثناء التحميل) */}
      {props.playerId && <PlayerCardBody key={props.playerId} {...props} playerId={props.playerId} />}
    </Sheet>
  );
}

function PlayerCardBody({ playerId, gameId, muted, onToggleMute }: CardProps & { playerId: string }) {
  const emit = useLudo((s) => s.emit);
  const [card, setCard] = useState<LudoPlayerCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    emit<{ player: LudoPlayerCard }>("ludo:player", { userId: playerId }).then((r) => {
      if (r.ok) setCard(r.player); else setError(r.message);
    });
  }, [playerId, emit]);

  const challenge = async () => {
    setBusy(true);
    const r = await emit("ludo:challenge", { to: playerId });
    setBusy(false);
    if (r.ok) toast.success("أُرسل التحدّي — بانتظار ردّه"); else toast.error(r.message);
  };
  const report = async (category: string) => {
    setBusy(true);
    const r = await emit("ludo:report", { gameId, playerId, category });
    setBusy(false);
    if (r.ok) { toast.success("وصل بلاغك — شكراً لك"); setReporting(false); } else toast.error(r.message);
  };

  const s = card?.stats;
  return (
    <>
      {error ? <p className="py-10 text-center text-h-text2 font-bold">{error}</p> : !card ? <div className="py-12 flex justify-center"><Spinner /></div> : (
        <div className="py-4 text-center">
          <Avatar src={card.photo} name={card.name} size="xl" premium={card.premium} className="mx-auto" />
          <p className="mt-3 text-xl font-black flex items-center justify-center gap-1.5">{card.isMe ? "أنت" : card.name}{card.premium && <Crown size={17} className="text-h-gold" />}</p>
          <p className="text-sm text-h-text2">
            {[s?.title && TITLE_NAME[s.title], card.country && countryName(card.country), card.joinedAt && `انضم ${new Date(card.joinedAt).toLocaleDateString("ar", { month: "long", year: "numeric" })}`].filter(Boolean).join(" · ")}
          </p>
          {s && (
            <div className="mt-5 grid grid-cols-3 gap-2">
              {([["مباريات", s.played], ["انتصارات", s.wins], ["نسبة الفوز", `${s.winRate}%`], ["خسائر", s.losses], ["السلسلة", s.winStreak], ["أفضل سلسلة", s.bestStreak]] as const).map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-h-input py-3"><p className="text-lg font-black" dir="ltr">{v}</p><p className="text-[11px] text-h-text2 font-bold">{l}</p></div>
              ))}
            </div>
          )}
          {s?.weekRank && <p className="mt-3 text-sm font-bold">مركزه هذا الأسبوع <b className="text-h-primary">#{s.weekRank}</b></p>}
          <p className="mt-1 text-[11px] text-h-text2">الإحصاءات لمباريات الدوري{s?.friendlyPlayed ? ` · ودّية: ${s.friendlyPlayed} (${s.friendlyWins || 0} فوز)` : ""}</p>

          {!card.isMe && (
            reporting ? (
              <div className="mt-5 grid gap-1.5 text-start">
                <p className="text-sm font-extrabold mb-1">سبب البلاغ</p>
                {REPORT.map(([k, l]) => <button key={k} disabled={busy} onClick={() => report(k)} className="h-11 rounded-xl bg-h-input px-4 text-start font-bold">{l}</button>)}
                <button onClick={() => setReporting(false)} className="h-10 text-sm font-bold text-h-text2">إلغاء</button>
              </div>
            ) : (
              <div className="mt-5 grid gap-2">
                {card.canChallenge && <button disabled={busy} onClick={challenge} className="h-12 rounded-full h-gradient text-white font-extrabold flex items-center justify-center gap-2"><Swords size={18} /> تحدَّه في مباراة</button>}
                <div className="grid grid-cols-2 gap-2">
                  {gameId && <button onClick={onToggleMute} className="h-11 rounded-full bg-h-input font-bold text-sm flex items-center justify-center gap-1.5">{muted ? <><Volume2 size={16} /> إلغاء الكتم</> : <><VolumeX size={16} /> كتم رسائله</>}</button>}
                  {gameId && <button onClick={() => setReporting(true)} className="h-11 rounded-full bg-h-error/10 text-h-error font-bold text-sm flex items-center justify-center gap-1.5"><Flag size={16} /> إبلاغ</button>}
                </div>
                {muted && <p className="text-[11px] text-h-text2 flex items-center justify-center gap-1"><Ban size={12} /> لا ترى رسائله وعباراته في أي مباراة</p>}
              </div>
            )
          )}
        </div>
      )}
    </>
  );
}
