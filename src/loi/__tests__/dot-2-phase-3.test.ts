/**
 * ĐỢT 2 ngày 13/10/2026 - PHASE 3: mặt đường (bề rộng, chỉ mục, độ nâng, dải bám địa hình), lái xe (ga / phanh / lùi / bẻ lái),
 * vật cản tĩnh trong vật lý, lọc nhà chồng lấn. Phần bấm thật: `tools/thu/dot2-phase-3.mjs`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { NANG_DUONG, RONG_THEO_CAP, cotMatCat, moRongDuong, taoChiMucDuong, type DuongRong } from '../mat-duong';
import { buocXe, nghiengXe, thamSoXe, tronGoc, type TrangThaiXe } from '../lai-xe';
import { gocNha, locNhaChong, type KichNha, type NhaMau } from '../khu-dan-cu';
import { taoVatLy } from '../vat-ly';
import { dungDuong } from '../../the-gioi/duong-nha';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const duongTho = (JSON.parse(readFileSync('public/data/duong.json', 'utf8')) as { duong: DuongRong[] }).duong;
const duong = moRongDuong(duongTho);

describe('mặt đường', () => {
  it('đường tỉnh (ĐT 948) rộng GẤP ĐÔI bản trước; đường nhỏ không hẹp đi', () => {
    const cu = duongTho.find((x) => x.ten === 'Đường tỉnh 948')!;
    const moi = duong.find((x) => x.ten === 'Đường tỉnh 948')!;
    expect(cu.rong).toBe(8);
    expect(moi.rong).toBe(16);
    expect(moi.rong).toBe(RONG_THEO_CAP.secondary);
    for (let i = 0; i < duong.length; i += 1) expect(duong[i].rong).toBeGreaterThanOrEqual(duongTho[i].rong);
  });
  it('chỉ mục: trên tim đường thì "trên đường" + nâng đủ; ra xa thì không', () => {
    const cm = taoChiMucDuong([{ cap: 'secondary', rong: 16, ten: 'A', diem: [[0, 0], [100, 0]] }, { cap: 'service', rong: 4, ten: null, diem: [[50, 0], [50, 80]] }]);
    expect(cm.tren(30, 0)).toBe(true);
    expect(cm.tren(30, 7.9)).toBe(true);
    expect(cm.tren(30, 8.2)).toBe(false);
    expect(cm.tren(30, 8.2, 1)).toBe(true);
    expect(cm.nang(30, 3)).toBeCloseTo(NANG_DUONG, 6);
    expect(cm.nang(30, 8.35)).toBeGreaterThan(0);
    expect(cm.nang(30, 8.35)).toBeLessThan(NANG_DUONG);
    expect(cm.nang(30, 20)).toBe(0);
    expect(cm.tren(50, 60)).toBe(true);
    expect(cm.tren(53, 60)).toBe(false);
    // Đứng trên đường lớn, sát miệng hẻm: vẫn là đường lớn.
    expect(cm.gan(49, 1)?.ten).toBe('A');
    expect(cm.gan(500, 500)).toBeNull();
  });
  it('mặt cắt: đường rộng nhiều cột hơn, hai mép đúng nửa bề rộng', () => {
    expect(cotMatCat(4)).toEqual([-2, 2]);
    expect(cotMatCat(10)).toEqual([-5, 0, 5]);
    expect(cotMatCat(16)).toHaveLength(5);
    expect(cotMatCat(16)[0]).toBe(-8);
    expect(cotMatCat(16)[4]).toBe(8);
  });
  it('DỮ LIỆU THẬT: mặt đường KHÔNG BAO GIỜ chìm dưới đất (đỉnh, tâm tam giác, trung điểm cạnh) và 96% diện tích cách đất 7-25 cm', () => {
    const vt = dungDuong(duong, d).geometry.attributes.position;
    let chim = Infinity; let sat = 0; let cao = 0;
    const lech = (x: number, y: number, z: number) => y - caoTai(d, x, z);
    for (let i = 0; i < vt.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [vt.getX(i + k), vt.getY(i + k), vt.getZ(i + k)]);
      const tam = lech((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3);
      chim = Math.min(chim, tam, lech(a[0], a[1], a[2]), lech((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), lech((b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2));
      if (tam > 0.07 && tam < 0.25) sat += 1;
      cao = Math.max(cao, tam);
    }
    // Trước Phase 3: cả mặt cắt lấy độ cao của TIM + 0,35 m - mép đường chìm / hở tuỳ sườn dốc, và người chơi đứng thấp hơn đường 35 cm.
    expect(chim).toBeGreaterThan(NANG_DUONG - 0.02);
    expect(sat / (vt.count / 3)).toBeGreaterThan(0.96);
    expect(cao).toBeLessThan(1.2);
    // Ngân sách: lưới đường của cả xã (97 km) không quá 60 nghìn tam giác.
    expect(vt.count / 3).toBeLessThan(60000);
  });
  it('DỮ LIỆU THẬT: mặt đi tra từ lưới trùng độ cao đỉnh; ngoài đường thì không có', async () => {
    const { taoMatDi } = await import('../mat-duong');
    const vt = dungDuong(duong, d).geometry.attributes.position;
    const matDi = taoMatDi(vt.array);
    for (const i of [0, 3000, 30000, 60000, 90000]) {
      const [x, y, z] = [(vt.getX(i) + vt.getX(i + 1) + vt.getX(i + 2)) / 3, (vt.getY(i) + vt.getY(i + 1) + vt.getY(i + 2)) / 3, (vt.getZ(i) + vt.getZ(i + 1) + vt.getZ(i + 2)) / 3];
      expect(matDi(x, z)).not.toBeNull();
      expect(Math.abs((matDi(x, z) as number) - y)).toBeLessThan(0.05);
    }
    expect(matDi(8000, 4000)).toBeNull();
    const don = taoMatDi([0, 5, 0, 10, 5, 0, 0, 7, 10]);
    expect(don(2, 2)).toBeCloseTo(5.4, 6);
    expect(don(9, 9)).toBeNull();
  });
});

describe('lái xe', () => {
  const dt = 1 / 60;
  const chay = (tt: TrangThaiXe, vao: Parameters<typeof buocXe>[1], giay: number, loai: Parameters<typeof thamSoXe>[0] = 'o-to') => {
    const ts = thamSoXe(loai);
    let t = tt;
    for (let i = 0; i < giay * 60; i += 1) t = buocXe(t, vao, dt, ts);
    return t;
  };
  const dung: TrangThaiXe = { huong: 0, toc: 0, lai: 0 };
  const thang = { ga: 1, lai: 0, nhanh: false, phanhTay: false };
  it('ga: tăng tốc DẦN tới tốc độ tối đa, không vọt ngay', () => {
    const ts = thamSoXe('o-to');
    expect(chay(dung, thang, 0.5).toc).toBeLessThan(ts.tocToiDa * 0.3);
    expect(chay(dung, thang, 8).toc).toBeCloseTo(ts.tocToiDa, 3);
    expect(chay(dung, { ...thang, nhanh: true }, 12).toc).toBeCloseTo(ts.tocToiDa * 1.5, 3);
    expect(chay(dung, thang, 8).huong).toBe(0);
  });
  it('đứng yên bẻ lái thì KHÔNG quay tại chỗ; có chạy mới đổi hướng, và đổi từ từ', () => {
    expect(chay(dung, { ga: 0, lai: 1, nhanh: false, phanhTay: false }, 3).huong).toBe(0);
    const sau1 = buocXe({ huong: 0, toc: 6, lai: 0 }, { ga: 1, lai: 1, nhanh: false, phanhTay: false }, dt, thamSoXe('o-to'));
    expect(Math.abs(sau1.huong)).toBeLessThan(0.01);
    const sau = chay(dung, { ga: 1, lai: 1, nhanh: false, phanhTay: false }, 3);
    expect(sau.huong).toBeGreaterThan(0.5);
    // Bẻ phải thì quay ngược lại.
    expect(chay(dung, { ga: 1, lai: -1, nhanh: false, phanhTay: false }, 3).huong).toBeLessThan(-0.5);
  });
  it('số LÙI: đang tiến bấm lùi là phanh về 0 trước, rồi mới lùi chậm; lùi + bẻ trái thì đuôi xe sang trái (hướng quay ngược chiều)', () => {
    const dangChay = chay(dung, thang, 6);
    const phanh = chay(dangChay, { ga: -1, lai: 0, nhanh: false, phanhTay: false }, 0.4);
    expect(phanh.toc).toBeGreaterThanOrEqual(0);
    expect(phanh.toc).toBeLessThan(dangChay.toc);
    const lui = chay(dangChay, { ga: -1, lai: 0, nhanh: false, phanhTay: false }, 6);
    expect(lui.toc).toBeCloseTo(-thamSoXe('o-to').tocLui, 3);
    expect(chay(dung, { ga: -1, lai: 1, nhanh: false, phanhTay: false }, 3).huong).toBeLessThan(-0.2);
  });
  it('nhả ga thì trôi rồi dừng; phanh tay dừng nhanh hơn nhả ga', () => {
    const dangChay = chay(dung, thang, 6);
    const troi = chay(dangChay, { ga: 0, lai: 0, nhanh: false, phanhTay: false }, 1);
    const phanh = chay(dangChay, { ga: 0, lai: 0, nhanh: false, phanhTay: true }, 1);
    expect(troi.toc).toBeGreaterThan(phanh.toc);
    expect(chay(dangChay, { ga: 0, lai: 0, nhanh: false, phanhTay: false }, 12).toc).toBe(0);
  });
  it('xe hai bánh nghiêng vào cua, ô tô không nghiêng; càng nhanh góc lái tối đa càng nhỏ', () => {
    const ts = thamSoXe('xe-may');
    const cua = chay(dung, { ga: 1, lai: 1, nhanh: false, phanhTay: false }, 3, 'xe-may');
    expect(nghiengXe(cua, ts)).toBeGreaterThan(0.1);
    expect(nghiengXe(cua, ts)).toBeLessThanOrEqual(0.45);
    expect(nghiengXe(chay(dung, { ga: 1, lai: 1, nhanh: false, phanhTay: false }, 3), thamSoXe('o-to'))).toBe(0);
    const cham = chay({ huong: 0, toc: 1, lai: 0 }, { ga: 0.1, lai: 1, nhanh: false, phanhTay: false }, 2);
    const nhanh = chay(dung, { ga: 1, lai: 1, nhanh: true, phanhTay: false }, 10);
    expect(Math.abs(nhanh.lai)).toBeLessThan(Math.abs(cham.lai));
  });
  it('tronGoc đi đường ngắn nhất qua mốc 180 độ', () => {
    expect(tronGoc(3.1, -3.1, 1)).toBeCloseTo(3.1 + 0.0832, 3);
    expect(tronGoc(0, 1, 0.5)).toBeCloseTo(0.5, 6);
  });
});

describe('lọc nhà chồng lấn', () => {
  const k: KichNha = { rong: 8, sau: 10, cao: 5, tam: [0, 2.5, 0] };
  const kich = { 'nha-cap-4': k };
  const nha = (x: number, z: number, huong = 0): NhaMau => ({ mau: 'nha-cap-4', x, z, huong, son: 0 });
  it('góc nhà xoay đúng: quay 90 độ thì cạnh sâu nằm theo trục X', () => {
    const g = gocNha(nha(0, 0, Math.PI / 2), k);
    expect(Math.max(...g.map((p) => Math.abs(p[0])))).toBeCloseTo(5, 5);
    expect(Math.max(...g.map((p) => Math.abs(p[1])))).toBeCloseTo(4, 5);
  });
  it('bỏ căn có góc trên mặt đường và căn đè lên căn đã nhận; giữ căn đứng riêng', () => {
    const cm = taoChiMucDuong([{ cap: 'residential', rong: 6, ten: null, diem: [[-100, 0], [100, 0]] }]);
    const ds = [nha(0, 12), nha(3, 14), nha(40, 6), nha(80, 12)];
    const ra = locNhaChong(ds, kich, (x, z, le) => cm.tren(x, z, le));
    expect(ra).toEqual([ds[0], ds[3]]);
  });
});

describe('vật cản tĩnh', () => {
  // Chỗ đồng bằng gần trụ sở.
  const [x0, z0] = [-1700, -960];
  const cao = caoTai(d, x0, z0);
  const di = (vl: Awaited<ReturnType<typeof taoVatLy>>, huong: { x: number; z: number }, giay: number) => { for (let i = 0; i < giay * 60; i += 1) vl.buoc(1 / 60, huong, false, false); };
  it('đi thẳng vào một bức tường thì BỊ CHẶN (trước: đi xuyên); không có tường thì đi qua', async () => {
    const tuDo = await taoVatLy(d, { x: x0, z: z0, cao });
    di(tuDo, { x: 1, z: 0 }, 4);
    expect(tuDo.viTri().x - x0).toBeGreaterThan(12);
    const vl = await taoVatLy(d, { x: x0, z: z0, cao });
    vl.themHop({ x: x0 + 6, y: cao + 2, z: z0, nuaX: 0.5, nuaY: 3, nuaZ: 6, huong: 0 });
    expect(vl.soVatCan()).toBe(1);
    di(vl, { x: 1, z: 0 }, 4);
    expect(vl.viTri().x).toBeLessThan(x0 + 5.5);
    expect(vl.viTri().x).toBeGreaterThan(x0 + 4.5);
  });
  it('lưới tam giác (tường dựng bằng hai tam giác) cũng chặn; xe (thân to) dừng xa tường hơn người', async () => {
    const tuong = () => new Float32Array([6, -3, -6, 6, -3, 6, 6, 5, 6, 6, 5, -6]);
    const chiSo = new Uint32Array([0, 1, 2, 0, 2, 3]);
    const nguoi = await taoVatLy(d, { x: x0, z: z0, cao });
    nguoi.themLuoi(tuong(), chiSo, { x: x0, y: cao, z: z0, huong: 0 });
    di(nguoi, { x: 1, z: 0 }, 4);
    const xe = await taoVatLy(d, { x: x0, z: z0, cao });
    xe.themLuoi(tuong(), chiSo, { x: x0, y: cao, z: z0, huong: 0 });
    xe.datBanKinh(0.8);
    for (let i = 0; i < 240; i += 1) xe.buocVanToc(1 / 60, 6, 0);
    expect(nguoi.viTri().x).toBeLessThan(x0 + 6);
    expect(xe.viTri().x).toBeLessThan(nguoi.viTri().x - 0.3);
  });
  it('đổi cỡ thân giữ nguyên bàn chân; dịch chuyển lên chỗ có vật cản thì đứng trên MẶT TRÊN, không kẹt trong khối', async () => {
    const vl = await taoVatLy(d, { x: x0, z: z0, cao });
    di(vl, { x: 0, z: 0 }, 1);
    const chan = vl.chan();
    vl.datBanKinh(0.8);
    expect(vl.chan()).toBeCloseTo(chan, 3);
    vl.datBanKinh(0.3);
    expect(vl.chan()).toBeCloseTo(chan, 3);
    // Một bục cao 1,2 m (như sân công trình trên sườn dốc).
    vl.themHop({ x: x0 + 30, y: cao + 0.6, z: z0, nuaX: 5, nuaY: 0.6, nuaZ: 5, huong: 0 });
    di(vl, { x: 0, z: 0 }, 0.1);
    vl.dichChuyen(x0 + 30, caoTai(d, x0 + 30, z0), z0);
    di(vl, { x: 0, z: 0 }, 2);
    expect(vl.chan()).toBeGreaterThan(cao + 1.0);
    expect(vl.dangDungDat()).toBe(true);
  });
  it('bể trụ (thân cây): không đi XUYÊN qua được (trượt vòng quanh), dời trụ đi thì đi thẳng qua chỗ cũ', async () => {
    const vl = await taoVatLy(d, { x: x0, z: z0, cao });
    vl.datTru([{ x: x0 + 5, y: cao - 0.5, z: z0, r: 0.6, cao: 6 }]);
    let ganNhat = Infinity;
    for (let i = 0; i < 240; i += 1) { vl.buoc(1 / 60, { x: 1, z: 0 }, false, false); const p = vl.viTri(); ganNhat = Math.min(ganNhat, Math.hypot(p.x - (x0 + 5), p.z - z0)); }
    // Thân người 0,3 m + trụ 0,6 m: tâm không bao giờ vào gần hơn ~0,9 m.
    expect(ganNhat).toBeGreaterThan(0.85);
    const tuDo = await taoVatLy(d, { x: x0, z: z0, cao });
    tuDo.datTru([{ x: x0 + 5, y: cao - 0.5, z: z0, r: 0.6, cao: 6 }]);
    tuDo.datTru([]);
    let gan2 = Infinity;
    for (let i = 0; i < 240; i += 1) { tuDo.buoc(1 / 60, { x: 1, z: 0 }, false, false); const p = tuDo.viTri(); gan2 = Math.min(gan2, Math.hypot(p.x - (x0 + 5), p.z - z0)); }
    expect(gan2).toBeLessThan(0.2);
  });
});
