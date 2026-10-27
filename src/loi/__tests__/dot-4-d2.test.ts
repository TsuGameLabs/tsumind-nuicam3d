/** Đợt 4, Phase D2: trình sửa của studio - thao tác bất biến, hoàn tác / làm lại, nháp, xuất qua bộ kiểm của trò chơi. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { KHOA_NHAP, LichSu, docNhap, doiMoHinh, hienLai, luuNhap, maMoi, themMoHinh, xoaDoiTuong, xuatPatch } from '../../studio/trinh-sua';
import { nguonGame } from './nguon-game';

const khoGia = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('trình sửa', () => {
  it('thêm -> đổi -> xóa; mỗi bước tạo danh sách MỚI (bất biến)', () => {
    const a = themMoHinh([], 'xoai', 300.1234, 10, 0);
    expect(a.id).toBe('them-1');
    expect(a.ds[0]).toMatchObject({ loai: 'them', mo: 'xoai', x: 300.12, co: 1 });
    const b = doiMoHinh(a.ds, 'them-1', { x: 5, xoay: 1.23456, co: 2 });
    expect(b[0]).toMatchObject({ x: 5, xoay: 1.235, co: 2 });
    expect(a.ds[0]).toMatchObject({ x: 300.12 });
    expect(xoaDoiTuong(b, 'them-1')).toEqual([]);
  });
  it('xóa đối tượng SINH = thêm thao tác ẩn (một lần); hiện lại bỏ ẩn', () => {
    const a = xoaDoiTuong([], 'nha:nha:abc');
    expect(a).toEqual([{ loai: 'an', id: 'nha:nha:abc' }]);
    expect(xoaDoiTuong(a, 'nha:nha:abc')).toHaveLength(1);
    expect(hienLai(a, 'nha:nha:abc')).toEqual([]);
  });
  it('mã mới không tái dùng mã đã xóa trong phiên (hoàn tác an toàn)', () => {
    expect(maMoi([{ loai: 'them', id: 'them-4', mo: 'x', x: 0, z: 0, xoay: 0, co: 1 }])).toBe('them-5');
    expect(maMoi([], 7)).toBe('them-8');
  });
  it('lịch sử: hoàn tác / làm lại / nhánh mới xóa làm lại / trần số bước', () => {
    const ls = new LichSu<number>(0, 3);
    ls.them(1); ls.them(2); ls.them(3);
    expect(ls.hoanTac()).toBe(2);
    ls.them(9);
    expect(ls.coLamLai).toBe(false);
    let n = 0; while (ls.hoanTac() !== null) n += 1;
    expect(n).toBe(2);
  });
  it('nháp: lưu -> đọc lại y nguyên; thao tác hỏng không lọt qua bộ kiểm; nháp hỏng = rỗng', () => {
    const kho = khoGia();
    const ds = themMoHinh(xoaDoiTuong([], 'nha:nha:abc'), 'xoai', 1, 2).ds;
    luuNhap(kho, ds);
    expect(docNhap(kho)).toEqual(ds);
    expect(xuatPatch([...ds, { loai: 'them', id: 'x', mo: '../hack', x: 0, z: 0, xoay: 0, co: 1 }]).hong).toBe(1);
    kho.setItem(KHOA_NHAP, '{hỏng');
    expect(docNhap(kho)).toEqual([]);
  });
  it('studio KHÔNG vào bản phát hành của trò chơi (từ C3 build riêng bằng vite.studio.config.ts); game đọc nháp bằng đúng khóa', () => {
    // Kế hoạch M (20/10/2026) thêm lối vào `nhung` (trang nhúng công khai) - vẫn KHÔNG có studio / quan-tri / ranh-gioi.
    expect(readFileSync('vite.config.ts', 'utf8')).toMatch(/input: \{ index: resolve\(__dirname, 'index\.html'\), 'tham-quan': resolve\(__dirname, 'tham-quan\.html'\), nhung: resolve\(__dirname, 'nhung\.html'\) \}/);
    expect(nguonGame()).toContain(`getItem('${KHOA_NHAP}')`);
  });
});
