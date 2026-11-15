"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Dice5, Play, X } from "lucide-react";
import { toast } from "@/components/hala/Toast";
import { gameApi, type LudoInviteState } from "@/lib/gameApi";
import { useChatStore } from "@/stores/chatStore";
import { useLudo } from "@/stores/ludoStore";
import type { LudoGame } from "@/lib/ludo/types";
import type { Message } from "@/types";
import { cn } from "@/lib/utils";

// بطاقة دعوة «هلا لودو» في المحادثة (LudoInviteCardView في التطبيق). الحالة من الخادم وتتحدّث بـ game-updated.
export default function LudoInviteCard({ message, me, conversationId, canPlay, otherName }: {
  message: Message; me: string; conversationId: string; canPlay: boolean; otherName: string;
}) {
  const router = useRouter();
  const game = message.game as unknown as LudoInviteState;
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const expiresAt = game.expiresAt ? Date.parse(game.expiresAt) : 0;
  useEffect(() => {
    if (game.status !== "pending" || !expiresAt) return;
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, [game.status, expiresAt]);

  // البطاقة تعرض «انتهت» بالموعد محلياً — كنس الخادم يرسل التحديث لاحقاً
  const status = game.status === "pending" && expiresAt && expiresAt <= now ? "expired" : game.status;
  const inviter = game.players?.[0] === me;
  const amPlayer = game.players?.includes(me);

  const apply = (g: LudoInviteState) => useChatStore.getState().applyMessage({ ...message, conversationId, game: g as unknown as Record<string, unknown> });

  const respond = async (action: "accept" | "decline" | "cancel") => {
    if (busy) return;
    setBusy(true);
    const r = await gameApi.ludoRespond(message._id, action);
    setBusy(false);
    if (r.data?.game) apply(r.data.game);
    if (!r.success) { toast.error(r.message || "تعذّر تنفيذ الطلب"); return; }
    if (action === "accept" && r.data?.ludo) {
      useLudo.getState().setGame(r.data.ludo as unknown as LudoGame);
      router.push("/play");
    }
  };

  const open = async () => {
    await useLudo.getState().resume();
    router.push("/play");
  };

  const sub =
    status === "pending" ? (inviter ? `بانتظار ردّ ${otherName}…` : `${otherName} يتحدّاك في مباراة لودو`) :
    status === "playing" ? "المباراة جارية الآن" :
    status === "finished" ? (game.winner ? (game.winner === me ? "فزت في هذه المباراة 🏆" : `فاز ${otherName}`) : "انتهت المباراة") :
    status === "declined" ? (inviter ? `${otherName} اعتذر عن التحدّي` : "اعتذرت عن التحدّي") :
    status === "cancelled" ? "أُلغيت الدعوة" : "انتهت مهلة الدعوة";

  const btn = "h-10 px-4 rounded-full text-sm font-extrabold flex items-center gap-1.5 disabled:opacity-50";
  return (
    <div className="w-[270px] rounded-3xl overflow-hidden border border-h-border bg-h-card h-shadow">
      <div className="h-gradient px-4 py-3 text-white flex items-center gap-3">
        <span className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center"><Dice5 size={22} /></span>
        <span className="min-w-0">
          <span className="block font-black">هلا لودو</span>
          <span className="block text-xs opacity-90">مباراة ودّية بينكما</span>
        </span>
      </div>
      <div className="p-4">
        <p className={cn("text-sm font-bold", status === "pending" || status === "playing" ? "text-h-text" : "text-h-text2")}>{sub}</p>
        {canPlay && amPlayer && (
          <div className="mt-3 flex flex-wrap gap-2">
            {status === "pending" && !inviter && <>
              <button disabled={busy} onClick={() => respond("accept")} className={cn(btn, "h-gradient text-white")}><Check size={16} /> العب</button>
              <button disabled={busy} onClick={() => respond("decline")} className={cn(btn, "bg-h-input text-h-text")}><X size={16} /> لاحقاً</button>
            </>}
            {status === "pending" && inviter && <button disabled={busy} onClick={() => respond("cancel")} className={cn(btn, "bg-h-input text-h-text")}>إلغاء الدعوة</button>}
            {status === "playing" && <button onClick={open} className={cn(btn, "h-gradient text-white")}><Play size={15} className="rtl:-scale-x-100" /> افتح المباراة</button>}
          </div>
        )}
      </div>
    </div>
  );
}
