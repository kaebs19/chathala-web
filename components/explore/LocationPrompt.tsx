"use client";

import { useEffect, useState } from "react";
import { MapPin, X } from "lucide-react";
import { Spinner } from "@/components/hala/Common";
import { toast } from "@/components/hala/Toast";
import { geoPermission, sendLocation, type GeoPermission } from "@/lib/geo";

// بطاقة «فعّل الموقع» أعلى الاكتشاف: تظهر لمن لم يمنح الإذن، والطلب من الزرّ وحده.
// الإغلاق يخفيها 7 أيام (لكل حساب على هذا المتصفح).
const HIDE_MS = 7 * 24 * 60 * 60 * 1000;
const hideKey = (uid: string) => `hala-geo-dismissed:${uid}`;

export default function LocationPrompt({ uid, onEnabled }: { uid: string; onEnabled: () => void }) {
  const [state, setState] = useState<GeoPermission | null>(null);
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let on = true;
    geoPermission().then((p) => {
      if (!on) return;
      let dismissed = false;
      try { dismissed = Date.now() - Number(localStorage.getItem(hideKey(uid)) || 0) < HIDE_MS; } catch { /* تخزين محجوب */ }
      setState(p);
      setHidden(dismissed || p === "granted" || p === "unsupported");
    });
    return () => { on = false; };
  }, [uid]);

  if (hidden || !state) return null;

  const dismiss = () => {
    try { localStorage.setItem(hideKey(uid), String(Date.now())); } catch { /* تخزين محجوب */ }
    setHidden(true);
  };
  const enable = async () => {
    setBusy(true);
    const r = await sendLocation(uid, { force: true });
    setBusy(false);
    if (r.ok) {
      toast.success("فُعّل الموقع — نعرض لك الأقرب أولاً");
      setHidden(true);
      onEnabled();
    } else if (r.reason === "denied") {
      setState("denied");
    } else toast.error(r.message);
  };

  return (
    <div className="w-full max-w-[420px] mb-3 rounded-2xl bg-h-card border border-h-border p-3 flex items-center gap-3 h-fade">
      <span className="w-10 h-10 shrink-0 rounded-xl bg-[#0EA5E9]/12 text-[#0EA5E9] flex items-center justify-center"><MapPin size={20} /></span>
      <div className="flex-1 min-w-0">
        {state === "denied" ? (
          <>
            <p className="text-sm font-extrabold">الموقع مرفوض في متصفحك</p>
            <p className="text-xs text-h-text2 leading-5">اضغط رمز القفل 🔒 بجانب العنوان ← الموقع ← السماح، ثم حدّث الصفحة.</p>
          </>
        ) : (
          <>
            <p className="text-sm font-extrabold">شاهد من حولك</p>
            <p className="text-xs text-h-text2 leading-5">فعّل الموقع لنعرض الأقرب إليك والمسافة. لا تظهر إحداثياتك لأحد.</p>
          </>
        )}
      </div>
      {state !== "denied" && (
        <button onClick={enable} disabled={busy} className="h-9 px-3.5 shrink-0 rounded-full h-gradient text-white text-sm font-extrabold flex items-center gap-1.5">
          {busy ? <Spinner /> : "فعّل"}
        </button>
      )}
      <button onClick={dismiss} aria-label="إخفاء" className="w-8 h-8 shrink-0 rounded-full text-h-text2 hover:bg-h-input flex items-center justify-center"><X size={16} /></button>
    </div>
  );
}
