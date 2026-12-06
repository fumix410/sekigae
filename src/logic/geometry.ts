import type { Layout, SeatKey } from '../types';

export interface Pos {
  r: number;
  c: number;
}

export const seatKey = (r: number, c: number): SeatKey => `${r}-${c}`;

export function parseSeat(key: SeatKey): Pos {
  const [r, c] = key.split('-').map(Number);
  return { r, c };
}

export const manhattan = (a: Pos, b: Pos) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
export const chebyshev = (a: Pos, b: Pos) => Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));
/** 同じ行で左右に隣り合っている */
export const isSideBySide = (a: Pos, b: Pos) => a.r === b.r && Math.abs(a.c - b.c) === 1;

export function inBounds(layout: Layout, p: Pos): boolean {
  return p.r >= 0 && p.c >= 0 && p.r < layout.rows && p.c < layout.cols;
}

export function isEnabled(layout: Layout, key: SeatKey): boolean {
  return inBounds(layout, parseSeat(key)) && !layout.disabled.includes(key);
}

export function enabledSeats(layout: Layout): SeatKey[] {
  const disabled = new Set(layout.disabled);
  const out: SeatKey[] = [];
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const k = seatKey(r, c);
      if (!disabled.has(k)) out.push(k);
    }
  }
  return out;
}

/** 画面（や Excel）に描く順の行番号・列番号。教卓が下なら 180° 回して並べる */
export function displayOrder(layout: Layout): { rows: number[]; cols: number[] } {
  const rows = Array.from({ length: layout.rows }, (_, i) => i);
  const cols = Array.from({ length: layout.cols }, (_, i) => i);
  return layout.desk === 'bottom' ? { rows: rows.reverse(), cols: cols.reverse() } : { rows, cols };
}

export function seatLabel(key: SeatKey): string {
  const { r, c } = parseSeat(key);
  return `前から${r + 1}番目・左から${c + 1}番目`;
}

export const MAX_COLS = 12;

/** 行 r で使える席の数 */
export function rowSeatCount(layout: Layout, r: number): number {
  const disabled = new Set(layout.disabled);
  let n = 0;
  for (let c = 0; c < layout.cols; c++) if (!disabled.has(seatKey(r, c))) n++;
  return n;
}

/** 行 r で使える席のうち一番右の列。なければ -1 */
function lastEnabledCol(layout: Layout, r: number): number {
  const disabled = new Set(layout.disabled);
  for (let c = layout.cols - 1; c >= 0; c--) if (!disabled.has(seatKey(r, c))) return c;
  return -1;
}

/**
 * 行 r の右端に1席足す。右に使わない席があればそれを使う席にし、
 * なければ列を1つ増やす（ほかの行の新しい席は「使わない席」にする）。
 * 列がもう増やせなければ null。
 */
export function addSeatToRow(layout: Layout, r: number): Layout | null {
  const c = lastEnabledCol(layout, r) + 1;
  if (c < layout.cols) {
    return { ...layout, disabled: layout.disabled.filter((k) => k !== seatKey(r, c)) };
  }
  if (layout.cols >= MAX_COLS) return null;
  const added = Array.from({ length: layout.rows }, (_, i) => i)
    .filter((i) => i !== r)
    .map((i) => seatKey(i, layout.cols));
  return { ...layout, cols: layout.cols + 1, disabled: [...layout.disabled, ...added] };
}

/**
 * 行 r の右端の席を1つ減らす（その行の最後の1席は減らさない）。
 * どの行でも使っていない右端の列は詰める。減らせなければ null。
 */
export function removeSeatFromRow(layout: Layout, r: number): { layout: Layout; removed: SeatKey } | null {
  if (rowSeatCount(layout, r) <= 1) return null;
  const removed = seatKey(r, lastEnabledCol(layout, r));
  let next: Layout = { ...layout, disabled: [...layout.disabled, removed] };
  while (next.cols > 1) {
    const last = next.cols - 1;
    const col = Array.from({ length: next.rows }, (_, i) => seatKey(i, last));
    if (!col.every((k) => next.disabled.includes(k))) break;
    next = { ...next, cols: last, disabled: next.disabled.filter((k) => !col.includes(k)) };
  }
  return { layout: next, removed };
}
