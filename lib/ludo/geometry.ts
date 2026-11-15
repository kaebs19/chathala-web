// هندسة لوحة 15×15 — منقولة حرفياً من LudoBoardGeometry.swift (وتطابق utils/ludoEngine.js):
// المسار المشترك 52 مربعاً، بدايات الألوان 0/13/26/39 باتجاه عقارب الساعة، النجوم بعد 8 مربعات،
// ممرّ البيت 51…55، البيت 56. الإحداثيات بوحدة المربع: مركز (صف r، عمود c) = (c+0.5, r+0.5).
// ⚠️ اللوحة لا تنعكس مع RTL — ثابتة، والتدوير يضع لون اللاعب أسفل اليسار.
import type { LudoColor } from "./types";

type Cell = [number, number]; // [صف، عمود]
export type Pt = { x: number; y: number };

export const SIZE = 15;
export const COLORS: LudoColor[] = ["red", "green", "yellow", "blue"];

export const TRACK: Cell[] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

export const START: Record<LudoColor, number> = { red: 0, green: 13, yellow: 26, blue: 39 };
const STAR = 8;
const LAST_TRACK = 50;
export const HOME = 56;
export const BASE = -1;

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
export const HOME_COLUMN: Record<LudoColor, Cell[]> = {
  red: range(5).map((i) => [7, i]),
  green: range(5).map((i) => [i, 7]),
  yellow: range(5).map((i) => [7, 14 - i]),
  blue: range(5).map((i) => [14 - i, 7]),
};

export const BASE_ORIGIN: Record<LudoColor, Cell> = { red: [0, 0], green: [0, 9], yellow: [9, 9], blue: [9, 0] };

export const SAFE = new Set(COLORS.flatMap((c) => [START[c], (START[c] + STAR) % TRACK.length]));

export const center = ([r, c]: Cell): Pt => ({ x: c + 0.5, y: r + 0.5 });

const BASE_SLOTS: Pt[] = [{ x: 1.95, y: 1.95 }, { x: 4.05, y: 1.95 }, { x: 1.95, y: 4.05 }, { x: 4.05, y: 4.05 }];
const HOME_PT: Record<LudoColor, Pt> = { red: { x: 6.55, y: 7.5 }, green: { x: 7.5, y: 6.55 }, yellow: { x: 8.45, y: 7.5 }, blue: { x: 7.5, y: 8.45 } };

/** مركز موضع القطعة (token = رقمها، لمكانها في القاعدة) */
export function point(color: LudoColor, pos: number, token: number): Pt {
  if (pos === BASE) {
    const [r, c] = BASE_ORIGIN[color];
    const s = BASE_SLOTS[token % 4];
    return { x: c + s.x, y: r + s.y };
  }
  if (pos >= HOME) return HOME_PT[color];
  if (pos > LAST_TRACK) return center(HOME_COLUMN[color][pos - LAST_TRACK - 1]);
  return center(TRACK[(START[color] + pos) % TRACK.length]);
}

/** مواضع الخطوات من..إلى (لقفز القطعة مربعاً مربعاً) */
export function steps(from: number, to: number): number[] {
  if (from === BASE) return [0];
  if (to <= from) return [to];
  return Array.from({ length: to - from }, (_, i) => from + 1 + i);
}

const CORNER: Record<LudoColor, number> = { red: 0, green: 1, yellow: 2, blue: 3 };
/** أرباع الدورة مع عقارب الساعة لنقل لوني إلى أسفل اليسار */
export const quarterTurns = (mine?: LudoColor | null) => (mine ? (3 - CORNER[mine] + 4) % 4 : 0);
/** زاوية ظهور لون بعد التدوير: 0 أعلى يسار · 1 أعلى يمين · 2 أسفل يمين · 3 أسفل يسار */
export const screenCorner = (color: LudoColor, turns: number) => (CORNER[color] + turns) % 4;

export const PALETTE: Record<LudoColor, { base: string; light: string; dark: string }> = {
  red: { base: "#E8344A", light: "#FF8D9A", dark: "#8A1222" },
  green: { base: "#22B05B", light: "#6FE6A0", dark: "#0B5A2C" },
  yellow: { base: "#F7B500", light: "#FFE27A", dark: "#8A6200" },
  blue: { base: "#2F7BEA", light: "#8CBAFF", dark: "#123F86" },
};
export const GOLD = "#FFC93C";
