import { describe, expect, it } from 'vitest';
import { doiCoCan, kcCoCan, kepTam, nghiengToiDa, V_TREN, vetNhin, XA_SUONG, xaToiDa, type Hop, type VetNhin } from '../gioi-han-nhin';
import { nhanYDinh, type HaiNgon } from '../y-dinh-cu-chi';

// Hộp địa hình lõi thật (`public/data/dia-hinh.json`: 590 x 325 điểm, bước 30 m).
const HOP: Hop = { x0: -8835, z0: -4860, x1: 8835, z1: 4860 };
const TS = { fovDoc: (50 * Math.PI) / 180, tiLe: 16 / 9 };
const v = (): VetNhin => ({ minX: 0, maxX: 0, minZ: 0, maxZ: 0 });

describe('R1 - giới hạn khung nhìn 3D', () => {
  it('vết nhìn thẳng xuống đối xứng ngang, tỉ lệ thuận khoảng cách', () => {
    const a = v(); const b = v();
    vetNhin(1000, 0, 0, TS, a);
    expect(a.minX).toBeCloseTo(-a.maxX, 6);
    expect(a.maxX).toBeCloseTo(1000 * Math.tan(TS.fovDoc / 2) * TS.tiLe, 6);
    // Bắc (-z) là phía trên màn hình: mép trên chỉ tới V_TREN nửa khung.
    expect(a.minZ).toBeCloseTo(-V_TREN * 1000 * Math.tan(TS.fovDoc / 2), 6);
    vetNhin(2000, 0.5, 0.3, TS, b); vetNhin(1000, 0.5, 0.3, TS, a);
    expect(b.maxX - b.minX).toBeCloseTo(2 * (a.maxX - a.minX), 6);
  });
  it('nghiêng thì vết nhìn vươn xa về phía trước (Bắc khi az = 0); thấy chân trời -> cắt ở mép sương', () => {
    const a = v(); const b = v();
    vetNhin(1000, 0, 0, TS, a); vetNhin(1000, 0.9, 0, TS, b);
    expect(b.minZ).toBeLessThan(a.minZ * 1.5);
    vetNhin(1000, 1.45, 0, TS, b);
    expect(Number.isFinite(b.minZ)).toBe(true);
    expect(b.minZ).toBeLessThan(-2000);
    expect(b.minZ).toBeGreaterThan(-XA_SUONG * 1000 * 1.7);
  });
  it('xaToiDa: vết nhìn ở đó lọt hộp; xoay 45 độ thì phải gần hơn', () => {
    const xa = xaToiDa(HOP, TS, 0);
    const a = v(); vetNhin(xa, 0, 0, TS, a);
    expect(Math.max((a.maxX - a.minX) / 17670, (a.maxZ - a.minZ) / 9720)).toBeCloseTo(1, 6);
    expect(xa).toBeGreaterThan(8000); expect(xa).toBeLessThan(13000);
    expect(xaToiDa(HOP, TS, Math.PI / 4)).toBeLessThan(xa);
    // Nghiêng thì xa nhất gần hơn.
    expect(xaToiDa(HOP, TS, 0, 0.85)).toBeLessThan(xa * 0.8);
  });
  it('nghiengToiDa: gần thì nghiêng tự do, xa dần thì bớt nghiêng, tới xaToiDa thì nhìn thẳng xuống', () => {
    const tran = Math.PI * 0.47;
    const xa = xaToiDa(HOP, TS, 0);
    expect(nghiengToiDa(HOP, TS, 300, 0, tran)).toBe(tran);
    const g1 = nghiengToiDa(HOP, TS, xa * 0.4, 0, tran); const g2 = nghiengToiDa(HOP, TS, xa * 0.7, 0, tran);
    expect(g1).toBeGreaterThan(g2); expect(g2).toBeGreaterThan(0);
    expect(nghiengToiDa(HOP, TS, xa * 1.01, 0, tran)).toBe(0);
    // Ở độ nghiêng tìm được, vết nhìn vừa khít hộp.
    expect(xaToiDa(HOP, TS, 0, g2)).toBeCloseTo(xa * 0.7, -1);
  });
  it('kepTam: tâm trong vùng giữ nguyên; ra ngoài -> về mép vùng; vết rộng hơn hộp -> giữa', () => {
    const ra = { x: 0, z: 0 };
    kepTam(HOP, TS, 2000, 0.6, 0.2, 100, -200, ra);
    expect(ra).toEqual({ x: 100, z: -200 });
    kepTam(HOP, TS, 2000, 0, 0, 50000, -50000, ra);
    const a = v(); vetNhin(2000, 0, 0, TS, a);
    expect(ra.x).toBeCloseTo(HOP.x1 - a.maxX, 6); expect(ra.z).toBeCloseTo(HOP.z0 - a.minZ, 6);
    // Sau khi kẹp: mọi góc vết nhìn trong hộp.
    expect(ra.x + a.minX).toBeGreaterThanOrEqual(HOP.x0); expect(ra.z + a.maxZ).toBeLessThanOrEqual(HOP.z1);
    kepTam(HOP, TS, 1e6, 0, 0, 5000, 3000, ra);
    expect(ra.x).toBeCloseTo(0, 6); expect(ra.z).toBeCloseTo((HOP.z0 + HOP.z1) / 2 - (a.minZ + a.maxZ) / 2 * 500, 0);
  });
  it('doiCoCan: trong vùng dời nguyên; vượt biên chỉ 0,3; kéo vào thì nguyên', () => {
    expect(doiCoCan(0, 50, 0, 0)).toBe(50 * 0.3); // biên = 0 (đã ở mép), muốn ra 50
    expect(doiCoCan(-100, 50, -100, -50)).toBe(-50); // trong vùng: tới biên mới -50, không cản
    expect(doiCoCan(-100, 150, -100, 0)).toBeCloseTo(15, 9); // 100 tới mép, 50 vượt -> 15
    expect(doiCoCan(30, -20, 0, 0)).toBe(10); // đang vượt 30, kéo vào 20 -> 10
    expect(doiCoCan(30, 10, 0, 0)).toBeCloseTo(33, 9);
  });
  it('kcCoCan: dưới giới hạn nguyên; vượt thì cản, không quá +30%', () => {
    expect(kcCoCan(500, 1000)).toBe(500);
    expect(kcCoCan(1100, 1000)).toBeGreaterThan(1000);
    expect(kcCoCan(1100, 1000)).toBeLessThan(1035);
    expect(kcCoCan(1e9, 1000)).toBeLessThanOrEqual(1300);
  });
});

// Hai ngón cách nhau 200 px nằm ngang quanh (400, 300), rồi biến đổi.
const DAU: HaiNgon = { ax: 300, ay: 300, bx: 500, by: 300 };
const quay = (rad: number): HaiNgon => ({ ax: 400 - 100 * Math.cos(rad), ay: 300 - 100 * Math.sin(rad), bx: 400 + 100 * Math.cos(rad), by: 300 + 100 * Math.sin(rad) });
const chum = (k: number): HaiNgon => ({ ax: 400 - 100 * k, ay: 300, bx: 400 + 100 * k, by: 300 });
const doi = (dx: number, dy: number): HaiNgon => ({ ax: 300 + dx, ay: 300 + dy, bx: 500 + dx, by: 300 + dy });

describe('R1 - ý định cử chỉ hai ngón (khóa theo ý định)', () => {
  it('nhích nhỏ -> chờ', () => {
    expect(nhanYDinh(DAU, doi(3, 2))).toBe('cho');
    expect(nhanYDinh(DAU, chum(1.04))).toBe('cho');
    expect(nhanYDinh(DAU, quay(0.03))).toBe('cho');
  });
  it('vặn rõ -> xoay; chụm rõ -> phóng; kéo -> dời; kéo dọc song song -> nghiêng', () => {
    expect(nhanYDinh(DAU, quay(0.15))).toBe('xoay');
    expect(nhanYDinh(DAU, quay(-0.2))).toBe('xoay');
    expect(nhanYDinh(DAU, chum(0.8))).toBe('phong');
    expect(nhanYDinh(DAU, chum(1.3))).toBe('phong');
    expect(nhanYDinh(DAU, doi(25, 4))).toBe('doi');
    expect(nhanYDinh(DAU, doi(-15, -12))).toBe('doi');
    expect(nhanYDinh(DAU, doi(1, -30))).toBe('nghieng');
    expect(nhanYDinh(DAU, doi(-2, 25))).toBe('nghieng');
  });
  it('vặn kèm chút chụm / trôi vẫn là xoay; chụm kèm chút trôi vẫn là phóng', () => {
    const q = quay(0.25); // cung ~ 25 px mỗi ngón
    expect(nhanYDinh(DAU, { ax: q.ax - 3 + 2, ay: q.ay + 1, bx: q.bx + 3 + 2, by: q.by + 1 })).toBe('xoay');
    const c = chum(0.7); // mỗi ngón 30 px
    expect(nhanYDinh(DAU, { ax: c.ax + 5, ay: c.ay + 3, bx: c.bx + 5, by: c.by + 3 })).toBe('phong');
  });
  it('lẫn lộn ngang nhau -> chờ; lẫn quá lâu -> lấy điểm cao nhất', () => {
    // Chụm ~12 px + dời ~11 px: không trội.
    const c = chum(0.88);
    expect(nhanYDinh(DAU, { ax: c.ax + 11, ay: c.ay, bx: c.bx + 11, by: c.by })).toBe('cho');
    const c2 = chum(0.5); // 50 px mỗi ngón
    expect(nhanYDinh(DAU, { ax: c2.ax + 45, ay: c2.ay, bx: c2.bx + 45, by: c2.by })).toBe('phong');
  });
});
