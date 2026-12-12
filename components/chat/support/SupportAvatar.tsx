/** شعار هلا الداكن كاملاً داخل دائرة بلون خلفيته (كـ SupportTeamAvatar في iOS) */
export default function SupportAvatar({ size = 52 }: { size?: number }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden ring-[1.5px] ring-h-primary/60"
      style={{ width: size, height: size, background: "#1F2129", padding: size * 0.1 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/support-logo.png" alt="مركز البلاغات" className="w-full h-full object-contain" />
    </span>
  );
}
