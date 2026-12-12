"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Ban, CheckCircle2, CircleMinus, Clock, Cog, Inbox, Lock, MessageCircleOff, SendHorizontal, ShieldCheck, ShieldHalf, Trash2, TriangleAlert, UserCheck, XCircle } from "lucide-react";
import SupportAvatar from "@/components/chat/support/SupportAvatar";
import { OfficialBadge } from "@/components/hala/Badges";
import { Spinner } from "@/components/hala/Common";
import { toast } from "@/components/hala/Toast";
import { isModeratorReply, useSupport, type SupportMessage } from "@/stores/supportStore";
import { cn } from "@/lib/utils";

/** عنوان البطاقة وأيقونتها ولونها بحسب نوع الرسالة (SupportMessageBubble.kindTitle في iOS) */
function kindTitle(m: SupportMessage): { title: string; Icon: React.ElementType; color: string } | null {
  switch (m.kind) {
    case "received": return { title: "استلمنا بلاغك", Icon: Inbox, color: "#3B82F6" };
    case "resolved": return { title: "اتُّخذ إجراء", Icon: ShieldCheck, color: "#22C55E" };
    case "reviewed": return { title: "رُوجع البلاغ", Icon: CheckCircle2, color: "#22C55E" };
    case "no_violation": return { title: "لا مخالفة", Icon: CircleMinus, color: "var(--h-text2, #8A8F98)" };
    case "cancelled": return { title: "أُغلق البلاغ", Icon: XCircle, color: "var(--h-text2, #8A8F98)" };
    case "penalty":
      if (m.penalty?.action === "warn") return { title: "تنبيه على حسابك", Icon: TriangleAlert, color: "#F59E0B" };
      if (m.penalty?.action === "restrict") return { title: "تقييد مؤقت", Icon: Lock, color: "#F59E0B" };
      return { title: "إيقاف الحساب", Icon: Ban, color: "#EF4444" };
    case "message_removed": return { title: "حُذفت رسالة لك", Icon: Trash2, color: "#F59E0B" };
    case "conversation_locked": return { title: "أُغلقت محادثة", Icon: MessageCircleOff, color: "#F59E0B" };
    case "moderation": return { title: "من فريق الإشراف", Icon: ShieldHalf, color: "#3B82F6" };
    default: return null;
  }
}

function bubbleTime(d: string) {
  const x = new Date(d);
  const today = x.toDateString() === new Date().toDateString();
  const time = x.toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" });
  return today ? time : `${x.toLocaleDateString("ar-SA", { day: "numeric", month: "short" })} · ${time}`;
}

function Bubble({ m }: { m: SupportMessage }) {
  const mine = m.from === "user";
  const k = kindTitle(m);
  const mod = isModeratorReply(m);
  const until = m.penalty?.until && new Date(m.penalty.until) > new Date() ? m.penalty.until : null;
  return (
    <div className={cn("flex mt-2", mine ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] sm:max-w-[70%] rounded-2xl p-3 space-y-1.5",
        mine ? "h-gradient text-white" : "bg-h-card border", !mine && (m.reportId ? "border-h-border" : "border-transparent"), m.local && "opacity-60")}>
        {!mine && (
          <span className={cn("flex items-center gap-1 text-[11px] font-bold", mod ? "text-h-primary" : "text-h-text2")}>
            {mod ? <UserCheck size={12} /> : <Cog size={12} />}
            {mod ? "ردّ من المشرف" : "رسالة تلقائية"}
          </span>
        )}
        {k && (
          <div className="space-y-1">
            <span className="flex items-center gap-1.5 font-extrabold text-[13px]">
              <k.Icon size={16} style={{ color: k.color }} />{k.title}
            </span>
            {m.categoryLabel && <span className="inline-block text-[11px] font-bold text-h-text2 bg-h-input rounded-full px-2 py-0.5">{m.categoryLabel}</span>}
          </div>
        )}
        <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>
        {until && (
          <span className="flex items-center gap-1 text-xs font-bold text-h-text2"><Clock size={12} />حتى {bubbleTime(until)}</span>
        )}
        <span className={cn("block text-[10px]", mine ? "text-white/75" : "text-h-text2")}>{bubbleTime(m.createdAt)}</span>
      </div>
    </div>
  );
}

export default function SupportThreadPage() {
  const router = useRouter();
  const { messages, loaded, summary, textMax } = useSupport();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = useSupport.getState();
    s.setOpen(true);
    s.loadThread().then(() => useSupport.getState().markRead());
    return () => useSupport.getState().setOpen(false);
  }, []);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  // يردّ فقط على محادثة قائمة — لا تُفتح من الصفر (404 SUPPORT_NO_THREAD)
  const hasThread = messages.length > 0 || !!summary;
  const send = async () => {
    const t = draft.trim();
    if (!t || sending) return;
    setSending(true);
    setDraft("");
    const r = await useSupport.getState().send(t);
    setSending(false);
    if (!r.ok) { setDraft(t); toast.error(r.message || "تعذّر الإرسال"); }
  };

  return (
    <div className="relative h-dvh flex flex-col bg-h-bg">
      <header className="shrink-0 h-16 px-2 sm:px-4 flex items-center gap-3 bg-h-card/90 backdrop-blur-xl border-b border-h-border">
        <button onClick={() => router.push("/chats")} aria-label="رجوع" className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-h-input"><ArrowRight size={22} /></button>
        <SupportAvatar size={40} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5"><span className="font-extrabold truncate">مركز البلاغات</span><OfficialBadge size={15} /></span>
          <span className="block text-xs text-h-text2 truncate">رسائل تلقائية · ويمكنك مراسلة المشرف</span>
        </span>
      </header>

      <div ref={scroller} className="flex-1 overflow-y-auto h-scroll px-3 sm:px-6 py-3">
        <div className="mx-auto max-w-md my-3 text-center text-xs leading-6 text-h-text2 bg-h-chip rounded-2xl px-4 py-3 whitespace-pre-line">
          {"تصلك هنا رسائل تلقائية عند كل بلاغ ترسله وعند كل قرار على حسابك.\nإن أردت إضافة تفاصيل لبلاغك أو الاستفسار، فاكتب في الأسفل ويقرؤه مشرف ويردّ عليك هنا.\nلحماية الخصوصية لا نذكر الإجراء المتخذ بحق حساب أبلغت عنه، ولا من أبلغ عنك."}
        </div>
        {!loaded && !messages.length ? (
          <div className="py-16 flex justify-center"><Spinner /></div>
        ) : !messages.length ? (
          <p className="text-center text-sm text-h-text2 py-10">لا رسائل بعد. تصلك هنا نتائج بلاغاتك.</p>
        ) : messages.map((m) => <Bubble key={m.id} m={m} />)}
      </div>

      <div className="shrink-0 border-t border-h-border bg-h-card pb-[env(safe-area-inset-bottom)]">
        {hasThread ? (
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 p-3">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value.slice(0, textMax))} rows={1}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="اكتب للمشرف…" aria-label="رسالة للمشرف"
              className="flex-1 resize-none max-h-32 min-h-11 rounded-2xl bg-h-input px-4 py-2.5 text-sm outline-none" />
            <button type="submit" disabled={!draft.trim() || sending} aria-label="إرسال"
              className="w-11 h-11 rounded-full h-gradient text-white flex items-center justify-center disabled:opacity-40 shrink-0">
              {sending ? <Spinner size={18} className="text-white" /> : <SendHorizontal size={20} className="-scale-x-100" />}
            </button>
          </form>
        ) : (
          <p className="p-4 text-center text-sm text-h-text2">تُفتح المحادثة بأول بلاغ ترسله</p>
        )}
      </div>
    </div>
  );
}
