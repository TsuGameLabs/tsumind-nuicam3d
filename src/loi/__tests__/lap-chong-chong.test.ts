import { describe, expect, it } from 'vitest';
import { DAI_LAP, DAI_LAP_GIAM, MOC, amGiua, boQua, khungLap, thanRaTheGioi, type V3 } from '../lap-chong-chong';

const O = { cao: 1.7, giam: false };
const kc = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const VAI_P: V3 = [0.19, 1.42, 0]; const VAI_T: V3 = [-0.19, 1.42, 0];
/** Tầm với vai -> cổ tay của người 1,7 m (~0,6 m) + chút dư. */
const TAM_VOI = 0.66;

describe('khungLap - dòng thời gian', () => {
  it('LIÊN TỤC: không mảnh / tay / camera nào nhảy > 6 cm hoặc 0,1 rad giữa hai bước 1/120 giây', () => {
    let truoc = khungLap(0, O);
    for (let t = 1 / 120; t <= DAI_LAP + 0.01; t += 1 / 120) {
      const k = khungLap(t, O);
      for (const ten of ['tayPhai', 'tayTrai', 'mu', 'canh'] as const) expect(kc(k[ten], truoc[ten])).toBeLessThan(0.06);
      expect(Math.abs(k.matNgang - truoc.matNgang)).toBeLessThan(0.1);
      expect(Math.abs(k.matTron - truoc.matTron)).toBeLessThan(0.1);
      expect(Math.abs(k.nang - truoc.nang)).toBeLessThan(0.05);
      truoc = k;
    }
  });
  it('đích IK hai tay luôn trong tầm với khi tay đang bám', () => {
    for (let t = 0; t <= DAI_LAP; t += 0.05) {
      const k = khungLap(t, O);
      if (k.bamPhai > 0.05) expect(kc(k.tayPhai, VAI_P)).toBeLessThan(TAM_VOI);
      if (k.bamTrai > 0.05) expect(kc(k.tayTrai, VAI_T)).toBeLessThan(TAM_VOI);
    }
  });
  it('đúng các pha: lấy ở túi phải, lắp trước ngực (cạch 2,2 s), gắn đỉnh đầu, bay lên 1 m, cánh quay tốc độ bay', () => {
    expect(khungLap(0.1, O).hienMu).toBe(false);
    const lay = khungLap(0.6, O);
    expect(lay.tayPhai[0]).toBeGreaterThan(0.1);
    expect(lay.tayPhai[1]).toBeLessThan(1);
    const lap = khungLap(2, O);
    expect(lap.mu[2]).toBeGreaterThan(0.2);
    expect(lap.canhLap).toBe(false);
    expect(khungLap(MOC.cach + 0.01, O).canhLap).toBe(true);
    const cuoi = khungLap(DAI_LAP, O);
    expect(cuoi.xong).toBe(true);
    expect(cuoi.muGan).toBe(true);
    expect(cuoi.nang).toBeCloseTo(1);
    expect(cuoi.tocQuay).toBeCloseTo(34);
    expect(cuoi.bamPhai + cuoi.bamTrai).toBe(0);
  });
  it('H2: KHÔNG còn camera bay vòng; mắt ngôi thứ nhất cúi nhìn tay lắp trước ngực, ngước khi đưa lên đầu, trả lại góc người chơi', () => {
    expect(Object.keys(khungLap(1, O))).not.toContain('camLech');
    expect(khungLap(0, O).matTron).toBe(0);
    const lap = khungLap(2, O);
    expect(lap.matTron).toBe(1);
    // Mắt ở (0, 1,58, 0,12) nhìn xuống tay trước ngực (y ~1,3-1,5, z ~0,3): góc cúi 0,4-0,9 rad.
    expect(lap.matNgang).toBeGreaterThan(0.4);
    expect(lap.matNgang).toBeLessThan(0.9);
    expect(khungLap(MOC.gan, O).matNgang).toBeLessThan(0);
    expect(khungLap(DAI_LAP, O).matTron).toBe(0);
  });
  it('giảm chuyển động: xong trong 1,5 giây', () => {
    const g = { cao: 1.7, giam: true };
    expect(khungLap(DAI_LAP_GIAM, g).xong).toBe(true);
    expect(khungLap(DAI_LAP_GIAM - 0.1, g).xong).toBe(false);
  });
  it('nhân vật thấp / cao: mọi điểm co giãn theo chiều cao', () => {
    expect(khungLap(DAI_LAP, { cao: 1.5, giam: false }).mu[1]).toBeCloseTo(1.72 * (1.5 / 1.7));
  });
  it('bỏ qua = trạng thái cuối', () => {
    expect(boQua(O)).toEqual(khungLap(DAI_LAP, O));
    expect(boQua({ cao: 1.7, giam: true }).xong).toBe(true);
  });
});

describe('âm thanh + hệ tọa độ', () => {
  it('mỗi sự kiện phát đúng một lần khi đi qua mốc', () => {
    const ra: string[] = [];
    for (let t = 0; t < DAI_LAP; t += 0.1) ra.push(...amGiua(t, t + 0.1, false));
    expect(ra).toEqual(['lay', 'cach', 'vu']);
    expect(amGiua(0, DAI_LAP_GIAM, true)).toEqual(['lay', 'cach', 'vu']);
  });
  it('hệ thân -> thế giới: x = phải, z = trước theo hướng thân', () => {
    const r = { x: 0, y: 0, z: 0 };
    thanRaTheGioi([0, 1, 1], 10, 2, 20, 0, r); // hướng 0: trước mặt là -z
    expect([r.x, r.y, r.z]).toEqual([10, 3, 19]);
    thanRaTheGioi([1, 0, 0], 0, 0, 0, 0, r); // bên phải khi nhìn -z là +x
    expect(r.x).toBeCloseTo(1); expect(r.z).toBeCloseTo(0);
  });
});
