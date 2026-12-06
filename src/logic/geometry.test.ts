import { describe, expect, it } from 'vitest';
import { addSeatToRow, displayOrder, removeSeatFromRow, rowSeatCount, seatLabel } from './geometry';

describe('displayOrder', () => {
  it('教卓が上（既定）なら前の行・左の列から順に並べる', () => {
    expect(displayOrder({ rows: 3, cols: 2, disabled: [] })).toEqual({ rows: [0, 1, 2], cols: [0, 1] });
    expect(displayOrder({ rows: 3, cols: 2, disabled: [], desk: 'top' })).toEqual({ rows: [0, 1, 2], cols: [0, 1] });
  });

  it('教卓が下なら行も列も逆順（180°回転）', () => {
    expect(displayOrder({ rows: 3, cols: 2, disabled: [], desk: 'bottom' })).toEqual({ rows: [2, 1, 0], cols: [1, 0] });
  });
});

describe('seatLabel', () => {
  it('生徒から見た位置で表す（教卓の向きには関係しない）', () => {
    expect(seatLabel('0-0')).toBe('前から1番目・左から1番目');
    expect(seatLabel('2-4')).toBe('前から3番目・左から5番目');
  });
});

describe('行ごとの席の増減', () => {
  const base = { rows: 3, cols: 2, disabled: [] };

  it('一番後ろの行だけ席を増やすと、列が増えてほかの行の新しい席は使わない席になる', () => {
    const l = addSeatToRow(base, 2)!;
    expect(l).toMatchObject({ rows: 3, cols: 3 });
    expect([...l.disabled].sort()).toEqual(['0-2', '1-2']);
    expect([0, 1, 2].map((r) => rowSeatCount(l, r))).toEqual([2, 2, 3]);
  });

  it('右に使わない席があれば、列を増やさずにそれを使う', () => {
    const l = addSeatToRow(addSeatToRow(base, 2)!, 1)!;
    expect(l.cols).toBe(3);
    expect(l.disabled).toEqual(['0-2']);
  });

  it('減らすと右端の席がなくなり、誰も使わない右端の列は詰める', () => {
    const r = removeSeatFromRow(addSeatToRow(base, 2)!, 2)!;
    expect(r.removed).toBe('2-2');
    expect(r.layout).toEqual({ rows: 3, cols: 2, disabled: [] });
  });

  it('最後の1席は減らさず、列の上限を超えては増やさない', () => {
    expect(removeSeatFromRow({ rows: 1, cols: 1, disabled: [] }, 0)).toBeNull();
    expect(addSeatToRow({ rows: 1, cols: 12, disabled: [] }, 0)).toBeNull();
  });
});
