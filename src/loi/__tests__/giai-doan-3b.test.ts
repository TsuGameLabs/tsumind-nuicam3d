/** Giai đoạn 3 (đợt hai): camera, tay cầm, chia sẻ vị trí, sổ tay người chơi, hai ngôn ngữ. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { buocBay, cameraKeTiep, huongNhin } from '../camera';
import { docLienKet, taoLienKet } from '../chia-se';
import { datNgonNgu, docNgonNgu, napTuDien, t } from '../ngon-ngu';
import { TU_DIEN_EN } from '../tu-dien-en';
import { KHOA_DA_GHE, danhHieu, docTap, doiYeuThich, ghiGhe, locDiaDanh, xoaTatCa } from '../so-tay';
import { docTayCam } from '../tay-cam';
import { nguonGame } from './nguon-game';

const khoGia = (dau: Record<string, string> = {}) => {
  const m = new Map(Object.entries(dau));
  return {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); },
    key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, m,
  };
};

describe('camera', () => {
  it('đổi vòng ba chế độ; hướng nhìn ngược với vị trí camera thứ ba và có độ dài 1', () => {
    expect(cameraKeTiep(cameraKeTiep(cameraKeTiep('thu-ba')))).toBe('thu-ba');
    const f = huongNhin(Math.PI / 2, 0.3);
    expect(Math.hypot(f.x, f.y, f.z)).toBeCloseTo(1, 6);
    expect(f.x).toBeLessThan(0);
    expect(f.y).toBeLessThan(0);
  });

  it('camera bay: tiến theo hướng nhìn, không chui xuống dưới mặt đất + 2 m, không vượt 2.500 m', () => {
    const san = () => 100;
    const tien = buocBay({ x: 0, y: 300, z: 0 }, 0, 0, { ngang: 0, doc: 1, len: false, nhanh: false }, 1, san);
    expect(tien.z).toBeCloseTo(-12, 4);
    expect(tien.x).toBeCloseTo(0, 4);
    const chui = buocBay({ x: 0, y: 105, z: 0 }, 0, 1.2, { ngang: 0, doc: 1, len: false, nhanh: true }, 1, san);
    expect(chui.y).toBe(102);
    const len = buocBay({ x: 0, y: 2490, z: 0 }, 0, 0, { ngang: 0, doc: 0, len: true, nhanh: true }, 1, san);
    expect(len.y).toBe(2500);
    // Sang phải khi nhìn về -Z (xoay = 0) là +X.
    expect(buocBay({ x: 0, y: 300, z: 0 }, 0, 0, { ngang: 1, doc: 0, len: false, nhanh: false }, 1, san).x).toBeCloseTo(12, 4);
  });
});

describe('tay cầm', () => {
  it('không có tay cầm hoặc cần nằm trong vùng chết thì không đụng gì', () => {
    expect(docTayCam(null).coDung).toBe(false);
    expect(docTayCam({ axes: [0.1, -0.15, 0, 0], buttons: [] }).coDung).toBe(false);
  });
  it('cần trái đẩy lên là TIẾN (trục Y của tay cầm ngược dấu); A nhảy, B chạy; giá trị lạ không lọt', () => {
    const r = docTayCam({ axes: [0.5, -1, Number.NaN, 7], buttons: [{ pressed: true }, { pressed: true }] });
    expect(r).toMatchObject({ ngang: 0.5, doc: 1, xoayNgang: 0, xoayDoc: 1, nhay: true, chay: true, coDung: true });
  });
});

describe('chia sẻ vị trí', () => {
  it('tạo rồi đọc lại đúng; số lẻ làm tròn', () => {
    const lk = taoLienKet('https://nuicam3d.tsumind.com', 1234.6, -987.2);
    expect(lk).toBe('https://nuicam3d.tsumind.com/tham-quan.html?x=1235&z=-987');
    expect(docLienKet(new URL(lk).search)).toEqual({ x: 1235, z: -987 });
  });
  it('URL lạ không được nhận', () => {
    for (const q of ['', '?x=1', '?x=abc&z=2', '?x=1e9&z=2', '?x=1234567&z=2', '?x=1.5&z=2', '?x=<script>&z=1']) expect(docLienKet(q)).toBeNull();
  });
});

describe('sổ tay', () => {
  it('ghé lần đầu trả true, lần sau false; yêu thích bật rồi tắt', () => {
    const k = khoGia();
    expect(ghiGhe(k, 'a')).toBe(true);
    expect(ghiGhe(k, 'a')).toBe(false);
    expect([...docTap(k, KHOA_DA_GHE)]).toEqual(['a']);
    expect(doiYeuThich(k, 'b')).toBe(true);
    expect(doiYeuThich(k, 'b')).toBe(false);
  });
  it('dữ liệu hỏng coi như rỗng; phần tử không phải chuỗi bị bỏ', () => {
    expect(docTap(khoGia({ [KHOA_DA_GHE]: '{hỏng' }), KHOA_DA_GHE).size).toBe(0);
    expect([...docTap(khoGia({ [KHOA_DA_GHE]: '["a", 5, null, {"x":1}]' }), KHOA_DA_GHE)]).toEqual(['a']);
  });
  it('danh hiệu theo tỉ lệ; lọc không phân biệt dấu, yêu thích lên đầu', () => {
    expect(danhHieu(0, 26)).toBe('Chưa ghé điểm nào');
    expect(danhHieu(1, 26)).toBe('Du khách');
    expect(danhHieu(26, 26)).toBe('Thổ địa Núi Cấm');
    const ds = [{ ma: '1', ten: 'Chùa Vạn Linh' }, { ma: '2', ten: 'Hồ Thủy Liêm' }, { ma: '3', ten: 'Chùa Phật Lớn' }];
    expect(locDiaDanh(ds, 'chua', new Set(['3'])).map((p) => p.ma)).toEqual(['3', '1']);
    expect(locDiaDanh(ds, ' HO thuy ', new Set()).map((p) => p.ma)).toEqual(['2']);
  });
  it('xóa dữ liệu chỉ xóa khóa của trang này', () => {
    const k = khoGia({ 'ban-do-3d.nhan-vat': '{}', 'ban-do-3d.da-ghe': '[]', 'khac.khoa': '1' });
    xoaTatCa(k);
    expect([...k.m.keys()]).toEqual(['khac.khoa']);
  });
});

describe('hai ngôn ngữ', () => {
  afterEach(() => datNgonNgu('vi'));

  it('tiếng Việt trả nguyên chuỗi; tiếng Anh trả bản dịch, thiếu thì lùi về chuỗi gốc', async () => {
    expect(t('Cài đặt')).toBe('Cài đặt');
    // Từ điển tiếng Anh nạp TRỄ (tách khỏi gói khởi động) - trò chơi gọi `napTuDien` trước khi dịch trang.
    await napTuDien('en');
    datNgonNgu('en');
    expect(t('Cài đặt')).toBe('Settings');
    expect(t('Chuỗi chưa có bản dịch')).toBe('Chuỗi chưa có bản dịch');
  });

  it('từ điển tiếng Anh KHÔNG nằm trong module nạp ngay (chỉ nạp động)', () => {
    const m = readFileSync('src/loi/ngon-ngu.ts', 'utf8');
    expect(m).not.toMatch(/^import .*tu-dien-en/m);
    expect(m).toContain("import('./tu-dien-en')");
  });

  it('?lang= thắng lựa chọn đã lưu; giá trị lạ lùi về tiếng Việt', () => {
    expect(docNgonNgu(khoGia({ 'ban-do-3d.ngon-ngu': 'en' }))).toBe('en');
    expect(docNgonNgu(khoGia({ 'ban-do-3d.ngon-ngu': 'en' }), '?lang=vi')).toBe('vi');
    expect(docNgonNgu(khoGia({ 'ban-do-3d.ngon-ngu': 'fr' }), '?lang=xx')).toBe('vi');
  });

  it('MỌI chữ tĩnh của tham-quan.html và mọi t(...) trong main.ts đều có bản dịch', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    const than = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '');
    const chu = [...than.matchAll(/>([^<>]+)</g)].map((m) => m[1].replace(/\s+/g, ' ').trim()).filter((x) => /\p{L}/u.test(x));
    const thuocTinh = [...than.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g)].map((m) => m[1]);
    const trongMa = [...nguonGame().matchAll(/\bt\('([^']+)'\)/g)].map((m) => m[1]);
    const thieu = [...new Set([...chu, ...thuocTinh, ...trongMa])].filter((x) => !(x in TU_DIEN_EN));
    expect(thieu).toEqual([]);
  });

  it('nhãn của các bảng lựa chọn (dịch qua t(bien)) đều có bản dịch', async () => {
    const { NHAN_CAMERA } = await import('../camera');
    const { NHAN_MUC } = await import('../chat-luong');
    const { NHAN_DANG, NHAN_GIOI_TINH, NHAN_TOC, NHAN_TRANG_PHUC } = await import('../nhan-vat');
    const { NHAN_PT } = await import('../phuong-tien');
    const { NHAN_LOAI } = await import('../poi');
    const { NHAN_KIEU_BAN_DO } = await import('../ban-do-kieu');
    const tat = [NHAN_CAMERA, NHAN_MUC, NHAN_DANG, NHAN_GIOI_TINH, NHAN_TOC, NHAN_TRANG_PHUC, NHAN_PT, NHAN_LOAI, NHAN_KIEU_BAN_DO].flatMap((b) => Object.values(b));
    expect(tat.filter((x) => !(x in TU_DIEN_EN))).toEqual([]);
  });
});

describe('cỏ và cây bụi quanh người chơi', () => {
  it('tất định, nằm trong bán kính, tôn trọng hồ / dốc / ranh giới và trần số lượng', async () => {
    const { sinhBui } = await import('../tham-co');
    const v = { trongXa: () => true, trongNuoc: (x: number) => x > 40, doc: (_x: number, z: number) => (z > 40 ? 60 : 5), rung: (x: number) => (x < 0 ? 0.8 : 0) };
    const a = sinhBui(v, 0, 0, 80, 5000);
    expect(a).toEqual(sinhBui(v, 0, 0, 80, 5000));
    expect(a.length).toBeGreaterThan(200);
    expect(a.every((b) => Math.hypot(b.x, b.z) <= 80 && b.x <= 40 && b.z <= 40)).toBe(true);
    expect(a.some((b) => b.loai === 'bui')).toBe(true);
    expect(a.filter((b) => b.x > 6).every((b) => b.loai === 'co')).toBe(true);
    expect(sinhBui(v, 0, 0, 80, 50).length).toBe(50);
    expect(sinhBui({ ...v, trongXa: () => false }, 0, 0, 80, 5000)).toEqual([]);
    // Dịch tâm 10 m: bụi ở vùng chung vẫn đúng chỗ cũ.
    const b = sinhBui(v, 10, 0, 80, 5000);
    const khoa = (x: { x: number; z: number }) => `${x.x.toFixed(3)}|${x.z.toFixed(3)}`;
    const tapB = new Set(b.map(khoa));
    expect(a.filter((x) => Math.hypot(x.x - 10, x.z) <= 80).every((x) => tapB.has(khoa(x)))).toBe(true);
  });
});

describe('xe chạy dọc tuyến đường', () => {
  it('chiều dài, điểm theo quãng, hướng đầu xe, chạy qua lại', async () => {
    const { daiTuyen, diemTrenTuyen, quangQuaLai } = await import('../tuyen-duong');
    const tuyen: Array<[number, number]> = [[0, 0], [100, 0], [100, 50]];
    expect(daiTuyen(tuyen)).toBe(150);
    expect(diemTrenTuyen(tuyen, 40)).toMatchObject({ x: 40, z: 0 });
    // Đi theo +X: đầu xe (-Z của mô hình) phải quay sang +X -> góc -90 độ.
    expect(diemTrenTuyen(tuyen, 40).huong).toBeCloseTo(-Math.PI / 2, 6);
    expect(diemTrenTuyen(tuyen, 125)).toMatchObject({ x: 100, z: 25 });
    expect(diemTrenTuyen(tuyen, 9999)).toMatchObject({ x: 100, z: 50 });
    expect(diemTrenTuyen(tuyen, -5)).toMatchObject({ x: 0, z: 0 });
    expect(quangQuaLai(40, 150)).toEqual({ s: 40, chieu: 1 });
    expect(quangQuaLai(200, 150)).toEqual({ s: 100, chieu: -1 });
    expect(quangQuaLai(310, 150)).toEqual({ s: 10, chieu: 1 });
    expect(quangQuaLai(5, 0)).toEqual({ s: 0, chieu: 1 });
  });
});

describe('khu dân cư ven đường', () => {
  it('tất định; nhà nằm hai bên đường, quay mặt ra đường, không chồng nhau, chừa chỗ công trình thật', async () => {
    const { laDatXayDung, sinhNhaVenDuong } = await import('../khu-dan-cu');
    expect(laDatXayDung(200, 195, 185)).toBe(true);
    expect(laDatXayDung(40, 110, 45)).toBe(false);
    expect(laDatXayDung(40, 40, 40)).toBe(false);
    const v = {
      duong: [{ rong: 6, diem: [[0, 0], [600, 0]] as Array<[number, number]> }, { rong: 2, diem: [[0, 300], [600, 300]] as Array<[number, number]> }],
      trongXa: () => true, trongNuoc: () => false, doc: () => 2, xayDung: (x: number) => x < 400, tranh: [[100, 12]] as Array<[number, number]>,
    };
    const a = sinhNhaVenDuong(v, 900);
    expect(a).toEqual(sinhNhaVenDuong(v, 900));
    expect(a.length).toBeGreaterThan(15);
    // Đường mòn rộng 2 m không có nhà; mọi nhà cách tim đường rộng 6 m từ 11 đến 16 m.
    expect(a.every((n) => Math.abs(n.z) >= 11 && Math.abs(n.z) <= 16.01)).toBe(true);
    // Mặt tiền (+Z của mô hình sau khi quay `huong`) chĩa về phía đường (z = 0).
    expect(a.every((n) => Math.sign(Math.cos(n.huong)) === -Math.sign(n.z))).toBe(true);
    // Vùng không phải đất xây dựng (x >= 400) thưa hơn hẳn.
    expect(a.filter((n) => n.x >= 400).length).toBeLessThan(a.filter((n) => n.x < 400).length / 3);
    expect(a.some((n) => Math.hypot(n.x - 100, n.z - 12) < 15)).toBe(false);
    const o = new Set(a.map((n) => `${Math.floor(n.x / 15)}|${Math.floor(n.z / 15)}`));
    expect(o.size).toBe(a.length);
    expect(sinhNhaVenDuong(v, 5).length).toBe(5);
    expect(sinhNhaVenDuong({ ...v, doc: () => 30 }, 900)).toEqual([]);
  });
});

describe('nhân vật thật - lưới hiện theo cấu hình', () => {
  it('mỗi cấu hình hiện đúng một kiểu tóc; áo dài = MỘT lưới liền tà (đợt 2 ngày 13/10: trước là áo dài tay + hai tấm tà rời); trạng thái hoạt ảnh đúng thứ tự ưu tiên', async () => {
    const { luoiHien, mauQuan, trangThaiNv } = await import('../nhan-vat-that');
    const a = luoiHien({ toc: 'bui', trangPhuc: 'ao-dai' });
    expect([...a.bat].filter((x) => x.startsWith('toc-'))).toEqual(['toc-bui']);
    expect(a.bat.has('ao-dai') && !a.bat.has('ao-dai-tay') && !a.bat.has('ao-ngan-tay')).toBe(true);
    expect(luoiHien({ toc: 'ngan', trangPhuc: 'du-khach' }).bat.has('ao-dai')).toBe(false);
    for (const t of ['than', 'mat', 'giay', 'quan-rong']) expect(a.bat.has(t)).toBe(true);
    expect(mauQuan('ao-ba-ba')).not.toBe(mauQuan('ao-dai'));
    expect(trangThaiNv({ boi: true, ngoiXe: true, dangDi: true, chay: true })).toBe('boi');
    expect(trangThaiNv({ boi: false, ngoiXe: true, dangDi: true, chay: false })).toBe('ngoi');
    expect(trangThaiNv({ boi: false, ngoiXe: false, dangDi: true, chay: true })).toBe('chay');
    expect(trangThaiNv({ boi: false, ngoiXe: false, dangDi: false, chay: true })).toBe('dung');
  });
});
