"use client";

import { useEffect, useRef, useState } from "react";
import type { LudoColor, LudoGame } from "@/lib/ludo/types";
import { BASE, BASE_ORIGIN, COLORS, GOLD, HOME_COLUMN, PALETTE, SAFE, START, TRACK, point, steps, type Pt } from "@/lib/ludo/geometry";
import { cn } from "@/lib/utils";

// لوحة هلا لودو (SVG) — نقل LudoBoardView.swift: الخلفية، القطع بالكومة، القفز مربعاً مربعاً، والتدوير
// كي يكون لون اللاعب أسفل اليسار. اللوحة LTR دائماً (لا تنعكس مع RTL).

type Shown = Record<string, number[]>;

const HOP_MS = 240; // 0.24ث لكل مربع — كما في التطبيق (طلب المالك «انتقال سريع»)
const ROLL_MS = 420;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const seatPositions = (g: LudoGame): Shown => Object.fromEntries(g.seats.map((s) => [s.id, [...s.tokens]]));

/** يحرّك أحداث التحديث (رمية ثم قفز القطعة ثم الأكل) قبل أن يستقرّ على الحالة — تحديث أحدث يقطع الجاري */
export function useLudoAnimation(game: LudoGame | null) {
  const [shown, setShown] = useState<Shown>({});
  const [hopping, setHopping] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const gen = useRef(0);
  const last = useRef<{ gameId: string; version: number } | null>(null);
  const cur = useRef<Shown>({});

  useEffect(() => {
    if (!game) { last.current = null; return; }
    const prev = last.current;
    last.current = { gameId: game.gameId, version: game.version };
    const final = seatPositions(game);
    const my = ++gen.current;
    const put = (s: Shown) => { cur.current = s; setShown(s); };

    // أول عرض لهذه المباراة أو بلا أحداث: مباشرة (الحالة تأتي من الخادم — مزامنة مقصودة)
    if (!prev || prev.gameId !== game.gameId || !game.events?.length || game.version <= prev.version) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      put(final); setHopping(null); setRolling(false); setBusy(false);
      return;
    }

    (async () => {
      setBusy(true);
      let s: Shown = Object.keys(cur.current).length ? structuredClone(cur.current) : structuredClone(final);
      for (const ev of game.events || []) {
        if (gen.current !== my) return;
        if (ev.type === "roll") {
          setRolling(true); await wait(ROLL_MS); setRolling(false);
        } else if (ev.type === "move" && ev.playerId && typeof ev.token === "number" && typeof ev.from === "number" && typeof ev.to === "number") {
          const id = `${ev.playerId}-${ev.token}`;
          for (const pos of steps(ev.from, ev.to)) {
            if (gen.current !== my) return;
            s = { ...s, [ev.playerId]: (s[ev.playerId] || []).map((p, i) => (i === ev.token ? pos : p)) };
            put(s); setHopping(id);
            await wait(HOP_MS);
          }
          setHopping(null);
          for (const c of ev.captured || []) {
            s = { ...s, [c.playerId]: (s[c.playerId] || []).map((p, i) => (i === c.token ? BASE : p)) };
          }
          if (ev.captured?.length) { put(s); await wait(200); }
        }
      }
      if (gen.current !== my) return;
      put(final); setBusy(false);
    })();
  }, [game]);

  return { shown, hopping, rolling, busy };
}

type Placed = { id: string; color: LudoColor; token: number; p: Pt; movable: boolean; scale: number; stack: number; z: number };

export default function LudoBoard({ game, shown, myId, turns, movable, hopping, onTapToken }: {
  game: LudoGame; shown: Shown; myId: string; turns: number; movable: Set<number>; hopping: string | null; onTapToken: (t: number) => void;
}) {
  // اتجاه «أعلى الشاشة» بوحدات اللوحة قبل التدوير — الكومة والقفزة للأعلى دائماً
  const rot = (v: Pt, n: number) => { let p = v; for (let i = 0; i < n % 4; i++) p = { x: p.y, y: -p.x }; return p; };
  const up = rot({ x: 0, y: -1 }, turns), right = rot({ x: 1, y: 0 }, turns);

  const placed: Placed[] = [];
  for (const seat of game.seats) {
    if (seat.status === "left") continue;
    const pos = shown[seat.id] || seat.tokens;
    pos.forEach((v, i) => {
      const mine = seat.id === myId;
      placed.push({ id: `${seat.id}-${i}`, color: seat.color, token: i, p: point(seat.color, v, i), movable: mine && movable.has(i), scale: 1, stack: 1, z: 0 });
    });
  }
  // مربع فيه أكثر من قطعة: اللون الواحد كومة، والألوان المختلفة جنباً إلى جنب
  const groups = new Map<string, number[]>();
  placed.forEach((t, i) => { const k = `${Math.round(t.p.x * 10)}-${Math.round(t.p.y * 10)}`; groups.set(k, [...(groups.get(k) || []), i]); });
  for (const idx of groups.values()) {
    if (idx.length < 2) continue;
    const colors = [...new Set(idx.map((i) => placed[i].color))].sort();
    const spread = colors.length > 1 ? 0.22 : 0;
    colors.forEach((color, ci) => {
      const side = colors.length > 1 ? (ci - (colors.length - 1) / 2) * 2 * spread : 0;
      const members = idx.filter((i) => placed[i].color === color).sort((a, b) => Number(placed[a].movable) - Number(placed[b].movable));
      members.forEach((i, level) => {
        const lift = level * 0.16;
        placed[i].p = { x: placed[i].p.x + right.x * side + up.x * lift, y: placed[i].p.y + right.y * side + up.y * lift };
        placed[i].scale = colors.length > 1 ? 0.78 : 0.92;
        placed[i].z = level;
        if (level === members.length - 1) placed[i].stack = members.length;
      });
    });
  }
  const hop = hopping ? placed.find((t) => t.id === hopping) : null;
  if (hop) { hop.p = { x: hop.p.x + up.x * 0.32, y: hop.p.y + up.y * 0.32 }; hop.scale *= 1.14; hop.z = 100; }
  // SVG بلا z-index: الترتيب يحدّد من فوق
  const ordered = [...placed].sort((a, b) => a.z - b.z || Number(a.movable) - Number(b.movable));

  return (
    <div dir="ltr" className="w-full aspect-square rounded-[18px] p-2 shadow-[0_6px_0_#C98A12]" style={{ background: GOLD }}>
      <svg viewBox="0 0 15 15" className="w-full h-full rounded-xl overflow-hidden block select-none" role="img" aria-label="لوحة اللودو">
        <g transform={`rotate(${turns * 90} 7.5 7.5)`}>
          <BoardBackground />
          {ordered.map((t) => (
            <g key={t.id} style={{ transform: `translate(${t.p.x}px, ${t.p.y}px)`, transition: "transform .22s cubic-bezier(.3,.8,.4,1)" }}
              onClick={t.movable ? () => onTapToken(t.token) : undefined}
              className={t.movable ? "cursor-pointer" : undefined}>
              {/* مساحة لمس أكبر من القطعة */}
              {t.movable && <circle r={0.75} fill="transparent" />}
              <g transform={`rotate(${-turns * 90}) scale(${t.scale})`}>
                <Token color={t.color} highlighted={t.movable} />
                {t.stack > 1 && (
                  <g transform="translate(0.3 -0.32)">
                    <rect x={-0.2} y={-0.17} width={0.4} height={0.34} rx={0.17} fill={PALETTE[t.color].dark} stroke="#fff" strokeWidth={0.04} />
                    <text textAnchor="middle" dominantBaseline="central" fontSize={0.26} fontWeight={900} fill="#fff">{t.stack}</text>
                  </g>
                )}
              </g>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

/** القطعة: دبوس ثلاثي الأبعاد بسيط بلون صاحبها + حلقة ذهبية نابضة للقابلة للتحريك */
function Token({ color, highlighted }: { color: LudoColor; highlighted: boolean }) {
  const c = PALETTE[color];
  const gid = `tok-${color}`;
  return (
    <>
      {highlighted && <circle r={0.5} cy={0.06} fill="none" stroke={GOLD} strokeWidth={0.09} className="ludo-pulse" />}
      <defs>
        <radialGradient id={gid} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={c.light} />
          <stop offset="60%" stopColor={c.base} />
          <stop offset="100%" stopColor={c.dark} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={0.3} rx={0.3} ry={0.1} fill="rgba(0,0,0,.25)" />
      <circle r={0.36} fill={`url(#${gid})`} stroke="#fff" strokeWidth={0.07} />
      <circle r={0.13} cy={-0.02} fill="#fff" opacity={0.85} />
    </>
  );
}

function BoardBackground() {
  const star = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      pts.push(`${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`);
    }
    return pts.join(" ");
  };
  const startIdx = new Set(Object.values(START));
  return (
    <>
      <rect width={15} height={15} fill="#fff" />
      {COLORS.map((color) => {
        const [r, c] = BASE_ORIGIN[color];
        return (
          <g key={color}>
            <rect x={c} y={r} width={6} height={6} fill={PALETTE[color].base} />
            <rect x={c + 0.85} y={r + 0.85} width={4.3} height={4.3} rx={0.7} fill="#fff" />
            {[0, 1, 2, 3].map((t) => { const p = point(color, BASE, t); return <circle key={t} cx={p.x} cy={p.y} r={0.55} fill="none" stroke={PALETTE[color].base} strokeWidth={0.12} />; })}
            {HOME_COLUMN[color].map(([hr, hc]) => <rect key={`${hr}-${hc}`} x={hc} y={hr} width={1} height={1} fill={PALETTE[color].base} />)}
            <rect x={TRACK[START[color]][1]} y={TRACK[START[color]][0]} width={1} height={1} fill={PALETTE[color].base} />
          </g>
        );
      })}
      {[...TRACK, ...COLORS.flatMap((c) => HOME_COLUMN[c])].map(([r, c], i) => (
        <rect key={i} x={c} y={r} width={1} height={1} fill="none" stroke="#D9D3EC" strokeWidth={0.04} />
      ))}
      {[...SAFE].map((i) => {
        const [r, c] = TRACK[i];
        return <polygon key={i} points={star(c + 0.5, r + 0.5, 0.3)} fill={startIdx.has(i) ? "rgba(255,255,255,.9)" : "#B9AEDD"} />;
      })}
      {/* مثلثات المركز */}
      <polygon points="6,6 6,9 7.5,7.5" fill={PALETTE.red.base} />
      <polygon points="6,6 9,6 7.5,7.5" fill={PALETTE.green.base} />
      <polygon points="9,6 9,9 7.5,7.5" fill={PALETTE.yellow.base} />
      <polygon points="6,9 9,9 7.5,7.5" fill={PALETTE.blue.base} />
    </>
  );
}

/** النرد: صندوق بلون صاحب الدور (dieTray في التطبيق) */
export function LudoDie({ value, color, rolling, size = 56, onClick, disabled, pulse }: {
  value: number | null; color: LudoColor; rolling?: boolean; size?: number; onClick?: () => void; disabled?: boolean; pulse?: boolean;
}) {
  const [face, setFace] = useState(value || 6);
  useEffect(() => {
    if (!rolling) return;
    const t = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 70);
    return () => clearInterval(t);
  }, [rolling]);
  const v = rolling ? face : value || 6;
  const PIPS: Record<number, [number, number][]> = {
    1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
  };
  const c = PALETTE[color];
  return (
    <button type="button" onClick={onClick} disabled={disabled || !onClick} aria-label={value ? `النرد: ${value}` : "ارمِ النرد"}
      className={cn("rounded-2xl p-1.5 transition active:scale-90 disabled:cursor-default", pulse && "ludo-die-ready")}
      style={{ width: size + 12, height: size + 12, background: c.base, boxShadow: `0 4px 0 ${c.dark}` }}>
      <svg viewBox="0 0 100 100" width={size} height={size} className={cn("block", rolling && "ludo-die-roll")} style={{ opacity: value || rolling || pulse ? 1 : 0.55 }}>
        <rect x={4} y={4} width={92} height={92} rx={20} fill="#fff" />
        {PIPS[v].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={v === 1 ? c.base : "#1D1B2E"} />)}
      </svg>
    </button>
  );
}
