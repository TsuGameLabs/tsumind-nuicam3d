import { describe, expect, it } from 'vitest';
import { BUOC_TOI_DA, buocThan, huongThanDich, type TrangThaiThan } from '../huong-than';
import { quyGoc } from '../chuyen-canh';

const BAC = 0; const NAM = Math.PI;
const lech = (a: number, b: number) => Math.abs(quyGoc(a - b));
/** Chạy `giay` giây bước `dt`, trả hướng thân cuối + bước lớn nhất một khung. */
const chay = (s: TrangThaiThan, giay: number, dt: number) => {
  let lx = { x: s.than, v: 0 }; let max = 0;
  for (let t = 0; t < giay; t += dt) { const n = buocThan(lx, { ...s, than: lx.x }, dt); max = Math.max(max, lech(n.x, lx.x)); lx = n; }
  return { than: lx.x, max };
};
// Tình huống mẫu kế hoạch U mục 2: nhân vật nhìn BẮC, camera kéo ra TRƯỚC MẶT nên camera nhìn NAM (`dk.xoay` = NAM).
const MAU: TrangThaiThan = { bay: false, thuNhat: false, dangDi: false, huongDi: 0, xoay: NAM, than: BAC };

describe('huongThanDich - bảng tình huống', () => {
  it.each<[string, Partial<TrangThaiThan>, number]>([
    ['thứ ba đứng yên: giữ', {}, BAC],
    ['thứ nhất: theo camera', { thuNhat: true }, NAM],
    ['bay: theo camera', { bay: true }, NAM],
    ['thứ ba đang đi: theo hướng đi', { dangDi: true, huongDi: 1 }, 1],
    ['thứ nhất đang đi: vẫn theo camera', { thuNhat: true, dangDi: true, huongDi: 1 }, NAM],
  ])('%s', (_, them, ra) => expect(huongThanDich({ ...MAU, ...them })).toBeCloseTo(ra));
});

describe('buocThan', () => {
  for (const dt of [1 / 60, 1 / 3]) {
    it(`thứ nhất / bay: thân xoay MƯỢT về hướng camera, không bẻ > ${BUOC_TOI_DA} rad/khung (dt ${dt.toFixed(3)})`, () => {
      for (const them of [{ thuNhat: true }, { bay: true }]) {
        const r = chay({ ...MAU, ...them }, 4, dt);
        expect(lech(r.than, NAM)).toBeLessThan(0.02);
        expect(r.max).toBeLessThanOrEqual(BUOC_TOI_DA + 1e-9);
      }
    });
  }
  it('60 khung/giây: xoay nửa vòng xong trong ~0,7 giây', () => {
    expect(lech(chay({ ...MAU, thuNhat: true }, 0.7, 1 / 60).than, NAM)).toBeLessThan(0.05);
  });
  it('về thứ ba sau khi thân đã theo camera: GIỮ hướng mới (không bật về hướng cũ)', () => {
    const sau = chay({ ...MAU, thuNhat: true }, 2, 1 / 60).than;
    expect(lech(chay({ ...MAU, than: sau }, 2, 1 / 60).than, NAM)).toBeLessThan(0.02);
  });
  it('thứ ba đang đi: tức thời như trước; kết quả luôn trong (-pi, pi]', () => {
    const r = buocThan({ x: 0, v: 0 }, { ...MAU, dangDi: true, huongDi: 7 }, 1 / 60);
    expect(r.x).toBeCloseTo(quyGoc(7));
    let lx = { x: 3, v: 0 };
    for (let i = 0; i < 200; i += 1) lx = buocThan(lx, { ...MAU, thuNhat: true, xoay: -3 + i * 0.05, than: lx.x }, 1 / 30);
    expect(Math.abs(lx.x)).toBeLessThanOrEqual(Math.PI);
  });
  it('đi đường ngắn nhất qua mốc +-pi', () => {
    const r = buocThan({ x: 3.1, v: 0 }, { ...MAU, thuNhat: true, xoay: -3.1, than: 3.1 }, 1 / 60);
    expect(lech(r.x, 3.1)).toBeLessThan(0.1);
  });
});
