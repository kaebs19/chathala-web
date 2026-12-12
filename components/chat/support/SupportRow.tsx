"use client";

import Link from "next/link";
import SupportAvatar from "@/components/chat/support/SupportAvatar";
import { OfficialBadge } from "@/components/hala/Badges";
import { chatTime, cn } from "@/lib/utils";
import type { SupportSummary } from "@/stores/supportStore";

/** صفّ «مركز البلاغات» في قائمة المحادثات (SupportThreadRow في iOS) */
export default function SupportRow({ summary, active }: { summary: SupportSummary; active?: boolean }) {
  const unread = summary.unread || 0;
  const last = summary.lastMessage;
  const preview = (last.from === "user" ? "أنت: " : "") + (last.text || "");
  return (
    <li>
      <Link href="/chats/support"
        className={cn("flex items-center gap-3 px-4 py-3 transition", active ? "bg-h-primary/10" : "hover:bg-h-input/60")}>
        <SupportAvatar size={52} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={cn("truncate text-[15px]", unread ? "font-extrabold" : "font-bold")}>مركز البلاغات</span>
            <OfficialBadge size={14} />
            <span className={cn("ms-auto text-xs shrink-0", unread ? "text-h-primary font-bold" : "text-h-text2")}>
              {last.createdAt ? chatTime(last.createdAt) : ""}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={cn("truncate text-sm", unread ? "text-h-text font-semibold" : "text-h-text2")}>{preview}</span>
            {unread > 0 && (
              <span className="ms-auto min-w-[20px] h-5 px-1.5 rounded-full h-gradient text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">{unread > 99 ? "99+" : unread}</span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}
