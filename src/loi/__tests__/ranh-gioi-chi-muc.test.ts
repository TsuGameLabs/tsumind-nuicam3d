import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trongXa, type RanhGioi } from '../ranh-gioi';

type Vong = Array<[number, number]>;
const doHet = (v: Vong, x: number, z: number): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i];
    const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};
const ranh = (...vong: Vong[]): RanhGioi => ({ trangThai: '', nguon: '', giayPhep: '', vong });

describe('trongXa dùng chỉ mục dải ngang', () => {
  it('trùng cách dò hết mọi cạnh trên ranh giới thật, kể cả đúng cao độ của đỉnh', () => {
    const r = JSON.parse(readFileSync('public/data/ranh-gioi.json', 'utf8')) as RanhGioi;
    const v = r.vong[0];
    const xs = v.map((p) => p[0]);
    const zs = v.map((p) => p[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs) - 50, Math.max(...xs) + 50, Math.min(...zs) - 50, Math.max(...zs) + 50];
    const caoDo = [...zs, ...Array.from({ length: 200 }, (_, i) => z0 + ((z1 - z0) * i) / 199)];
    let lech = 0;
    let trong = 0;
    for (const z of caoDo) {
      for (let i = 0; i < 60; i += 1) {
        const x = x0 + ((x1 - x0) * i) / 59;
        const dung = doHet(v, x, z) && !r.vong.slice(1).some((l) => doHet(l, x, z));
        if (dung) trong += 1;
        if (trongXa(r, x, z) !== dung) lech += 1;
      }
    }
    expect(trong).toBeGreaterThan(1000);
    expect(lech).toBe(0);
  });

  it('lỗ, vòng rỗng và số không hợp lệ', () => {
    const r = ranh([[0, 0], [10, 0], [10, 10], [0, 10]], [[4, 4], [6, 4], [6, 6], [4, 6]]);
    expect(trongXa(r, 2, 2)).toBe(true);
    expect(trongXa(r, 5, 5)).toBe(false);
    expect(trongXa(r, 11, 5)).toBe(false);
    expect(trongXa(r, 5, NaN)).toBe(false);
    expect(trongXa(ranh(), 1, 1)).toBe(false);
    expect(trongXa(ranh([]), 1, 1)).toBe(false);
  });
});
