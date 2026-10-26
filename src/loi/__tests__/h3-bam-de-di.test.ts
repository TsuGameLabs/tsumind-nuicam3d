import { describe, expect, it } from 'vitest';
import { KICH_LUOI, taoTimDuong, type KetQuaTim } from '../tim-duong';
import { DOI_TOI_DA, GIAY_KET, GIU_TOI_DA, buocBayToi, buocTheoDuong, laBam, nenHuy, taoTheoDuong, xoayTheoHuong } from '../bam-de-di';

/** Hình chữ nhật cấm [x0, x1] x [z0, z1] (m). */
type Hop = [number, number, number, number];
const camTu = (hop: Hop[]) => (x: number, z: number): boolean => hop.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);

const chay = (x0: number, z0: number, x1: number, z1: number, hop: Hop[]) => {
  const td = taoTimDuong();
  td.batDau(x0, z0, x1, z1);
  const cam = camTu(hop);
  let kq: KetQuaTim = 'dang';
  for (let i = 0; i < 1000 && kq === 'dang'; i += 1) kq = td.buoc(cam, () => false);
  const ds: Array<[number, number]> = [];
  for (let i = 0; i < td.soDiem(); i += 1) ds.push([td.diem[i * 2], td.diem[i * 2 + 1]]);
  return { td, kq, ds, cam };
};

/** Đoạn thẳng a -> b không đi qua ô cấm (lấy mẫu dày). */
const sach = (a: [number, number], b: [number, number], cam: (x: number, z: number) => boolean): boolean => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
  for (let i = 0; i <= n; i += 1) if (cam(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  return true;
};

describe('H3 tìm đường A*', () => {
  it('đường trống: một đoạn thẳng, điểm cuối ĐÚNG chỗ bấm', () => {
    const { kq, ds } = chay(0.2, 0.3, 30.4, -12.7, []);
    expect(kq).toBe('xong');
    expect(ds.length).toBe(1);
    expect(ds[0][0]).toBeCloseTo(30.4, 4);
    expect(ds[0][1]).toBeCloseTo(-12.7, 4);
  });
  it('vòng qua nhà: không đường nào cắt nhà, ít điểm sau làm mượt', () => {
    const nha: Hop[] = [[8, 16, -10, 10]];
    const { kq, ds, cam } = chay(0, 0, 25, 0, nha);
    expect(kq).toBe('xong');
    expect(ds.length).toBeGreaterThanOrEqual(2);
    expect(ds.length).toBeLessThanOrEqual(5);
    const du = [[0, 0] as [number, number], ...ds];
    for (let i = 1; i < du.length; i += 1) expect(sach(du[i - 1], du[i], cam)).toBe(true);
    expect(ds.at(-1)).toEqual([25, 0]);
  });
  it('ngõ cụt hình chữ U: thoát ra ngoài rồi vòng tới đích', () => {
    // Người đứng trong chữ U mở về phía tây, đích ở phía đông sau lưng tường.
    const u: Hop[] = [[5, 6, -6, 6], [-6, 6, 5, 6], [-6, 6, -6, -5]];
    const { kq, ds, cam } = chay(0, 0, 15, 0, u);
    expect(kq).toBe('xong');
    expect(Math.min(...ds.map((p) => p[0]))).toBeLessThan(-6);
    const du = [[0, 0] as [number, number], ...ds];
    for (let i = 1; i < du.length; i += 1) expect(sach(du[i - 1], du[i], cam)).toBe(true);
  });
  it('đích trong tường: dời tới ô đi được gần nhất', () => {
    const tuong: Hop[] = [[10, 14, -20, 20]];
    const { kq, ds } = chay(0, 0, 11, 0.5, tuong);
    expect(kq).toBe('xong');
    const [x, z] = ds.at(-1)!;
    expect(x).toBeLessThan(10);
    expect(x).toBeGreaterThan(8);
    expect(Math.abs(z - 0.5)).toBeLessThan(1);
  });
  it('bị nhốt kín: không nhích được -> khong; đích bị nhốt -> gan (tới sát nhất)', () => {
    // Vòng ô cấm sát ô đang đứng (tâm ô 0,5): không có ô nào khác để đi.
    const lop: Hop[] = [[-1, 2, 1.2, 2], [-1, 2, -1, -0.2], [1.2, 2, -1, 2], [-1, -0.2, -1, 2]];
    expect(chay(0.2, 0.3, 20, 0, lop).kq).toBe('khong');
    const quanhDich: Hop[] = [[17, 23, 2, 3], [17, 23, -3, -2], [22, 23, -3, 3], [17, 18, -3, 3]];
    const r = chay(0, 0, 20, 0, quanhDich);
    expect(r.kq).toBe('gan');
    // Tới sát mặt ngoài vòng tường (cách đích <= 4 m), không lọt vào trong.
    const [x, z] = r.ds.at(-1)!;
    expect(Math.hypot(x - 20, z)).toBeLessThan(4);
    expect(x < 17 || x > 23 || Math.abs(z) > 3).toBe(true);
  });
  it('đích ngoài lưới: kẹp vào mép lưới', () => {
    const { kq, ds } = chay(0, 0, 500, 0, []);
    expect(kq).toBe('xong');
    expect(ds.at(-1)![0]).toBeLessThanOrEqual(KICH_LUOI / 2);
    expect(ds.at(-1)![0]).toBeGreaterThan(KICH_LUOI / 2 - 2);
  });
  it('trải nhiều khung: hết giờ thì trả dang, gọi tiếp ra cùng kết quả; dò lười (ít hơn cả lưới)', () => {
    const nha: Hop[] = [[8, 16, -30, 30]];
    const td = taoTimDuong();
    td.batDau(0, 0, 25, 0);
    const cam = camTu(nha);
    let lan = 0;
    let kq: KetQuaTim = 'dang';
    while (kq === 'dang' && lan < 10000) { lan += 1; let n = 0; kq = td.buoc(cam, () => (n += 1) > 2); }
    expect(lan).toBeGreaterThan(3);
    expect(kq).toBe('xong');
    expect(td.soDo()).toBeLessThan(KICH_LUOI * KICH_LUOI / 2);
    const mot = chay(0, 0, 25, 0, nha);
    expect(td.soDiem()).toBe(mot.td.soDiem());
  });
  it('không cắt góc chéo giữa hai ô cấm chạm góc', () => {
    // Ô (1, 0) và (0, 1) cấm: từ ô (0, 0) sang ô (1, 1) không được lách chéo qua điểm chạm góc.
    const goc: Hop[] = [[1, 2, 0, 1], [0, 1, 1, 2]];
    const { kq, ds } = chay(0.5, 0.5, 1.5, 1.5, goc);
    expect(kq).toBe('xong');
    expect(ds.length).toBeGreaterThanOrEqual(2);
    const co = camTu([[1.05, 1.95, 0.05, 0.95], [0.05, 0.95, 1.05, 1.95]]);
    const du = [[0.5, 0.5] as [number, number], ...ds];
    for (let i = 1; i < du.length; i += 1) expect(sach(du[i - 1], du[i], co)).toBe(true);
  });
});

describe('H3 bấm để đi', () => {
  it('bấm vs kéo: < 6 px và < 350 ms, một ngón', () => {
    expect(laBam(3, 3, 120, 1)).toBe(true);
    expect(laBam(DOI_TOI_DA, 0, 100, 1)).toBe(false);
    expect(laBam(1, 1, GIU_TOI_DA, 1)).toBe(false);
    expect(laBam(0, 0, 50, 2)).toBe(false);
  });
  it('hủy khi chạm phím / cần / nhảy', () => {
    expect(nenHuy(0, 0, false)).toBe(false);
    expect(nenHuy(0.05, 0.1, false)).toBe(false);
    expect(nenHuy(0, 1, false)).toBe(true);
    expect(nenHuy(-0.5, 0, false)).toBe(true);
    expect(nenHuy(0, 0, true)).toBe(true);
  });
  it('đi hết đường: qua điểm giữa, chậm dần ở cuối, chạy khi còn xa', () => {
    const diem = new Float32Array([0, -30, 10, -30]);
    const s = taoTheoDuong();
    let x = 0;
    let z = 0;
    let daChay = false;
    for (let i = 0; i < 2000 && !s.xong; i += 1) {
      buocTheoDuong(s, diem, 2, x, z, 0.05);
      daChay ||= s.chay;
      x += s.hx * 4.2 * 0.05; z += s.hz * 4.2 * 0.05;
      expect(Math.hypot(s.hx, s.hz)).toBeLessThanOrEqual(1 + 1e-6);
    }
    expect(s.xong).toBe(true);
    expect(s.ket).toBe(false);
    expect(daChay).toBe(true);
    expect(Math.hypot(x - 10, z + 30)).toBeLessThan(0.4);
  });
  it('kẹt: đứng yên quá GIAY_KET giây -> ket, hướng 0', () => {
    const diem = new Float32Array([5, 0]);
    const s = taoTheoDuong();
    for (let t = 0; t <= GIAY_KET + 0.2; t += 0.1) buocTheoDuong(s, diem, 1, 0, 0, 0.1);
    expect(s.ket).toBe(true);
    expect(s.hx).toBe(0);
  });
  it('bay tới: giữ hướng, không vượt đích, giảm tốc gần đích', () => {
    const ra = { x: 0, z: 0 };
    expect(buocBayToi(0, 0, 100, 0, 20, 0.1, ra)).toBe(false);
    expect(ra.x).toBeCloseTo(2);
    buocBayToi(0, 0, 3, 0, 20, 0.1, ra);
    expect(ra.x).toBeLessThan(2);
    expect(buocBayToi(2.9, 0, 3, 0, 20, 0.1, ra)).toBe(true);
    expect(ra.x).toBe(3);
  });
  it('xoay camera theo hướng đi đúng quy ước dk.xoay', () => {
    const a = xoayTheoHuong(0.6, -0.8);
    expect(-Math.sin(a)).toBeCloseTo(0.6);
    expect(-Math.cos(a)).toBeCloseTo(-0.8);
  });
});
