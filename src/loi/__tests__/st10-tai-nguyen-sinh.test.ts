import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as S from '../tai-nguyen-sinh';
import { apPatch, diTruPatch, khoaO, type ThaoTac } from '../the-gioi-patch';
import { chuanBiDuong } from '../mat-duong';
import { tuyenNganNhat } from '../hinh-duong';
import { datDoc } from '../cap-treo';
import { datThungRac } from '../duoi-nuoc';
import type { DiaHinh } from '../dia-hinh';

const goc = resolve(__dirname, '../../..');
const doc = (p: string) => readFileSync(resolve(goc, p), 'utf8');
const duongTho = JSON.parse(doc('public/data/duong.json')) as { duong: Array<{ cap: string; rong: number; ten: string | null; diem: Array<[number, number]> }> };
const poi = JSON.parse(doc('public/data/poi.json')) as { diem: Array<{ ten: string; x: number; z: number }> };

describe('ST10 - kiểm kê tài nguyên sinh từ mã', () => {
  it('mỗi mục có hàm sinh còn trong tệp nguồn, mã không trùng, loại bản thể đủ trong danh mục', () => {
    const ma = new Set<string>();
    for (const m of S.DANH_MUC_SINH) {
      expect(doc(m.nguon.tep), `${m.ma}: ${m.nguon.tep}`).toMatch(new RegExp(`export const ${m.nguon.ham}\\b`));
      expect(ma.has(m.ma)).toBe(false); ma.add(m.ma);
      expect(m.cach.length).toBeGreaterThan(5);
    }
    for (const l of S.LOAI_BAN_THE) expect(S.DANH_MUC_SINH.find((m) => m.ma === l)?.sua).toBe('ban-the');
    expect(S.DANH_MUC_SINH.length).toBeGreaterThanOrEqual(18);
  });
  it('trò chơi dùng CHÍNH hàm lõi (một nguồn): dungVenDuong gọi viTriVenDuong, chuanBiTheGioi gọi duongNhuTroChoi', () => {
    expect(doc('src/the-gioi/ha-tang.ts')).toMatch(/viTriVenDuong\(ds, hopLe\)/);
    expect(doc('src/the-gioi/ha-tang.ts')).not.toMatch(/datDoc\(d\.diem, 32/);
    expect(doc('src/the-gioi/dung-the-gioi.ts')).toMatch(/duongNhuTroChoi\(dlDuongTho\.duong, dlPoi\.diem\)/);
  });
});

describe('ST10 - bản thể ảo tất định', () => {
  const chuan = S.duongNhuTroChoi(duongTho.duong, poi.diem);
  it('duongNhuTroChoi = luật cũ của trò chơi (đường lên núi + vỉa hè mặc định)', () => {
    const chua = poi.diem.find((q) => q.ten === 'Chùa Vạn Linh')!;
    const cu = chuanBiDuong(duongTho.duong, new Set(tuyenNganNhat(duongTho.duong, (q) => q.cap === 'secondary', chua)));
    expect(chuan).toEqual(cu);
    expect(chuan.some((d) => (d as { nui?: boolean }).nui)).toBe(true);
  });
  it('viTriVenDuong: đèn mỗi 32 m so le, cột điện mỗi 45 m - đúng như lớp ven đường cũ', () => {
    const d = { rong: 8, viaHe: 2.5, diem: [[0, 0], [200, 0]] as Array<[number, number]> };
    const v = S.viTriVenDuong([d]);
    expect(v.den.map((q) => [q.x, q.z])).toEqual(datDoc(d.diem, 32, 4.6, true).map((q) => [q.x, q.z]));
    expect(v.cot).toEqual(datDoc(d.diem, 45, 4 + 2.5 - 0.3));
    expect(S.viTriVenDuong([{ ...d, viaHe: 0 }])).toEqual({ den: [], cot: [] });
    // hopLe bỏ đèn ở giao lộ.
    expect(S.viTriVenDuong([d], () => false).den).toEqual([]);
    // Cột dọc tuyến studio đặt THAY cách tự đặt.
    const c = S.viTriVenDuong([{ ...d, cotDoc: { kieu: 'den', cach: 20, ben: 'phai' } as never }]);
    expect(c.cot).toEqual([]); expect(c.den.length).toBe(10);
  });
  it('banTheVenDuong trên dữ liệu thật: đủ loại, mã duy nhất, chạy lại ra y hệt', () => {
    const a = S.banTheVenDuong(chuan);
    const b = S.banTheVenDuong(chuan);
    expect(a).toEqual(b);
    const dem = S.demTheoLoai(a);
    expect(dem['den-duong']).toBeGreaterThan(50); expect(dem['cot-dien']).toBeGreaterThan(50);
    expect(dem['thung-rac']).toBe(new Set(datThungRac(chuan).map((t) => S.maBanThe('thung-rac', t.x, t.z))).size);
    expect(new Set(a.map((x) => x.id)).size).toBe(a.length);
    for (const x of a.slice(0, 50)) { expect(S.laMaSinh(x.id)).toBe(true); expect(S.loaiCuaMa(x.id)).toBe(x.loai); }
    // Biển thi công chỉ có ở tuyến mặt "Đang thi công".
    expect(dem['bien-thi-cong']).toBe(0);
    expect(S.demTheoLoai(S.banTheVenDuong([{ rong: 6, diem: [[0, 0], [80, 0]], mat: 'thi-cong' }]))['bien-thi-cong']).toBeGreaterThan(0);
  });
  it('banTheCay: mã theo ô lưới 30 m, tất định', () => {
    const d = { x0: -300, z0: -300, buoc: 30, cot: 20, hang: 20, cao: new Float32Array(400).fill(10), rong: 600, dai: 600 } as unknown as DiaHinh;
    const v = { d, trongXa: () => true, trongNuoc: () => false, rung: () => 0.9 };
    const a = S.banTheCay(v);
    expect(a.length).toBeGreaterThan(100);
    expect(a).toEqual(S.banTheCay(v));
    for (const c of a) {
      const [cot, hang] = c.id.split(':')[2].split('_').map(Number);
      expect(c.x).toBeGreaterThanOrEqual(-300 + cot * 30); expect(c.x).toBeLessThan(-300 + (cot + 1) * 30);
      expect(c.z).toBeGreaterThanOrEqual(-300 + hang * 30);
    }
  });
});

describe('ST10 - cụ thể hóa thành patch', () => {
  const b: S.BanThe = { id: S.maBanThe('den-duong', 12.34, -56.78), loai: 'den-duong', x: 12.34, z: -56.78, huong: 0 };
  it('mã: làm tròn 0,1 m', () => { expect(b.id).toBe('sinh:den-duong:123_-568'); expect(S.laMaSinh('nha:x:1')).toBe(false); });
  it('cuTheHoa gộp sửa cũ, về mặc định thì bỏ thao tác; ẩn / hiện / khôi phục', () => {
    let ds: ThaoTac[] = S.cuTheHoa([], b, { dx: 2 });
    ds = S.cuTheHoa(ds, b, { xoay: 0.5 });
    expect(ds).toEqual([{ loai: 'sua-sinh', id: b.id, x: 12.3, z: -56.8, gt: { dx: 2, xoay: 0.5 } }]);
    expect(S.cuTheHoa(S.cuTheHoa(ds, b, { dx: 0 }), b, { xoay: 0 })).toEqual([]);
    ds = S.anBanThe(ds, b.id); expect(S.anBanThe(ds, b.id)).toEqual(ds);
    expect(S.hienBanThe(ds, b.id).some((t) => t.loai === 'an')).toBe(false);
    expect(S.khoiPhucBanThe(ds, b.id)).toEqual([]);
  });
  it('diTruPatch: kiểm + kẹp, gom ô theo điểm neo; mã lạ / không có gì để sửa bị bỏ', () => {
    const r = diTruPatch([
      { loai: 'sua-sinh', id: b.id, x: 12.3, z: -56.8, gt: { dx: 2, co: 9, xoay: 0.5 } },
      { loai: 'sua-sinh', id: 'nha:x:1', x: 0, z: 0, gt: { dx: 1 } },
      { loai: 'sua-sinh', id: b.id, x: 1, z: 1, gt: { co: 1 } },
      { loai: 'an', id: b.id },
    ])!;
    expect(r.hong).toBe(2);
    expect(r.patch.o[khoaO(12.3, -56.8)]).toEqual([{ loai: 'sua-sinh', id: b.id, x: 12.3, z: -56.8, gt: { dx: 2, xoay: 0.5 } }]);
  });
  it('apPatch: gom anSinh / suaSinh, KHÔNG vào boQua, không ẩn nhầm đối tượng khác; apBanThe áp đúng', () => {
    const p = diTruPatch({ v: 1, o: { '0_0': [{ loai: 'an', id: 'sinh:cay:3_4' }, { loai: 'sua-sinh', id: b.id, x: 12.3, z: -56.8, gt: { dx: 2 } }, { loai: 'sua-sinh', id: b.id, x: 12.3, z: -56.8, gt: { co: 2 } }] } })!.patch;
    const kq = apPatch(p, [], []);
    expect(kq.boQua).toEqual([]);
    expect([...kq.anSinh]).toEqual(['sinh:cay:3_4']);
    expect(kq.suaSinh.get(b.id)).toEqual({ dx: 2, co: 2 });
    const cay: S.BanThe = { id: 'sinh:cay:3_4', loai: 'cay', x: 0, z: 0, huong: 0, co: 1.1 };
    const ra = S.apBanThe([b, cay], kq.anSinh, kq.suaSinh);
    expect(ra).toEqual([{ ...b, x: b.x + 2, co: 2, daSua: true }]);
  });
  it('khongKhop: sửa tro vào bản không còn (dữ liệu nguồn đổi) - chỉ xét loại đã liệt kê', () => {
    const ds: ThaoTac[] = [{ loai: 'an', id: 'sinh:den-duong:1_1' }, { loai: 'an', id: b.id }, { loai: 'an', id: 'sinh:cay:9_9' }];
    expect(S.khongKhop(ds, [b], new Set(['den-duong']))).toEqual(['sinh:den-duong:1_1']);
  });
  it('trò chơi chưa dựng (ST10g) - BANG_DUNG_3D có mục sua-sinh, studio không coi là đối tượng tạo', () => {
    expect(doc('src/loi/dung-3d-studio.ts')).toMatch(/'sua-sinh': \{/);
    expect(doc('src/loi/loc-chon-studio.ts')).toMatch(/KHONG_TAO = new Set\(\['an', 'sua-sinh'/);
  });
});
