/** Đợt 4, Phase F2: quay phim - đường camera (thuần), chọn định dạng ghi, nối vào vòng lặp. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { camTai, chonDinhDang, type DiemKhoa } from '../../giao-dien/quay-phim';
import { nguonGame } from './nguon-game';

const TAM = new THREE.Vector3(10, 5, -20);
describe('đường camera', () => {
  it('quỹ đạo: luôn cách nhân vật 9 m ngang, cao 3 m, đi trọn 360 độ, nhìn vào nhân vật', () => {
    const a = camTai('quy-dao', 0, TAM, 0.3, [])!; const b = camTai('quy-dao', 0.5, TAM, 0.3, [])!; const c = camTai('quy-dao', 1, TAM, 0.3, [])!;
    for (const x of [a, b]) { expect(Math.hypot(x.vt.x - TAM.x, x.vt.z - TAM.z)).toBeCloseTo(9); expect(x.vt.y - TAM.y).toBeCloseTo(3); }
    expect(a.vt.distanceTo(c.vt)).toBeLessThan(1e-6);
    expect(a.vt.distanceTo(b.vt)).toBeCloseTo(18);
    expect(b.nhin.toArray()).toEqual([10, 6.2, -20]);
  });
  it('đẩy vào: gần dần (26 m -> 4 m); cần cẩu: lên cao dần (1 m -> 27 m)', () => {
    const r = (u: number) => { const v = camTai('day-vao', u, TAM, 0, [])!.vt; return Math.hypot(v.x - TAM.x, v.z - TAM.z); };
    expect(r(0)).toBeCloseTo(26); expect(r(1)).toBeCloseTo(4); expect(r(0.5)).toBeLessThan(r(0.2));
    expect(camTai('can-cau', 0, TAM, 0, [])!.vt.y - TAM.y).toBeCloseTo(1);
    expect(camTai('can-cau', 1, TAM, 0, [])!.vt.y - TAM.y).toBeCloseTo(27);
  });
  it('dolly: đi qua đúng điểm khóa đầu / cuối; dưới 2 điểm hoặc theo trò chơi -> null', () => {
    const d: DiemKhoa[] = [{ vt: [0, 10, 0], nhin: [0, 0, 10] }, { vt: [50, 20, 0], nhin: [50, 0, 10] }, { vt: [100, 10, 0], nhin: [100, 0, 10] }];
    expect(camTai('dolly', 0, TAM, 0, d)!.vt.toArray()).toEqual([0, 10, 0]);
    expect(camTai('dolly', 1, TAM, 0, d)!.vt.distanceTo(new THREE.Vector3(100, 10, 0))).toBeLessThan(1e-6);
    expect(camTai('dolly', 0.5, TAM, 0, d.slice(0, 1))).toBeNull();
    expect(camTai('tro-choi', 0.5, TAM, 0, d)).toBeNull();
  });
});

describe('định dạng ghi', () => {
  it('MP4 (H.264) trước, WebM sau, không có gì thì null', () => {
    expect(chonDinhDang((m) => m.startsWith('video/mp4'))).toEqual({ mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', duoi: 'mp4' });
    expect(chonDinhDang((m) => m === 'video/webm')).toEqual({ mime: 'video/webm', duoi: 'webm' });
    expect(chonDinhDang(() => false)).toBeNull();
  });
  it('module nạp trễ; camera phim áp ngay trước khi vẽ; trần 15 s ở mức Thấp', () => {
    const m = nguonGame();
    expect(m).toContain("import('./giao-dien/quay-phim')");
    expect(m).toMatch(/quayPhim\?\.ap\(\);[^\n]*\n\s+ve\.render\(canh, may\);/);
    expect(m).toContain("tranGiay: muc === 'thap' ? 15 : 30");
  });
});
