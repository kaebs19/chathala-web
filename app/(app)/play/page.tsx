"use client";

import { useEffect } from "react";
import { usePresence } from "@/stores/presenceStore";
import { useAuthStore, myId } from "@/stores/authStore";
import { useLudo } from "@/stores/ludoStore";
import LudoLobby from "@/components/ludo/LudoLobby";
import LudoMatch from "@/components/ludo/LudoMatch";
import { TopBar } from "@/components/hala/Common";

// هلا لودو على الويب (المرحلة 1): اللوبي ← المباراة. الصفحة العامة /games تبقى تعريفية للزوّار ومحركات البحث.
export default function PlayPage() {
  const me = myId(useAuthStore((s) => s.user));
  const connected = usePresence((s) => s.connected);
  const game = useLudo((s) => s.game);
  const resume = useLudo((s) => s.resume);

  // مباراة جارية (أُغلقت الصفحة أو انقطع الاتصال) ← نعود إليها، ونستعيد المقعد إن تولّاه الكمبيوتر
  useEffect(() => { if (connected) resume(); }, [connected, resume]);

  if (!connected) {
    return (
      <>
        <TopBar title="هلا لودو" />
        <p className="py-24 text-center text-h-text2 font-bold">جارٍ الاتصال…</p>
      </>
    );
  }
  return game ? <LudoMatch me={me} /> : (
    <>
      <TopBar title="هلا لودو" />
      <LudoLobby me={me} />
    </>
  );
}
