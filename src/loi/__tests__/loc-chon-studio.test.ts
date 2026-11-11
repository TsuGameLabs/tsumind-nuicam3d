import { describe, expect, it } from 'vitest';
import type { ThaoTac } from '../the-gioi-patch';
import * as L from '../loc-chon-studio';
import { KICH_CONG_TRINH, trongKhuonVien } from '../cong-trinh';

const mh = (id: string, mo: string, x: number, z: number): ThaoTac => ({ loai: 'them', id, mo, x, z, xoay: 0, co: 1 });
const ds: ThaoTac[] = [
  mh('them-1', 'thung-rac', 10, 10), mh('them-2', 'thung-rac', 20, 10), mh('them-3', 'ghe-da', 5, 5),
  { loai: 'vung', id: 'vung-1', kieu: 'hang-rao', vong: [[0, 0], [30, 0], [30, 30], [0, 30]] },
  { loai: 'an', id: 'w-9' } as ThaoTac,
];

describe('ST2 cây loại', () => {
  it('khóa loại theo mẫu / kiểu', () => {
    expect(L.khoaLoai(ds[0])).toBe('them:thung-rac');
    expect(L.khoaLoai(ds[3])).toBe('vung:hang-rao');
    expect(L.khopKhoa(ds[0], 'them')).toBe(true);
    expect(L.khopKhoa(ds[0], 'them:ghe-da')).toBe(false);
  });
  it('đếm số bản, bỏ thao tác không phải tạo, sắp giảm dần', () => {
    const c = L.cayLoai(ds);
    expect(c.map((n) => [n.khoa, n.dem])).toEqual([['them', 3], ['vung', 1]]);
    expect(c[0].conCay.map((n) => [n.khoa, n.dem])).toEqual([['them:thung-rac', 2], ['them:ghe-da', 1]]);
  });
  it('ẩn theo loại cha và con', () => {
    expect(L.anTheoLoai(ds[0], new Set(['them']))).toBe(true);
    expect(L.anTheoLoai(ds[2], new Set(['them:thung-rac']))).toBe(false);
    expect(L.anTheoLoai(ds[1], new Set(['them:thung-rac']))).toBe(true);
  });
  it('đổi ẩn: hiện một con khi cha ẩn -> ẩn anh em; ẩn đủ con -> gộp thành cha', () => {
    const c = L.cayLoai(ds);
    const a = L.doiAnLoai(c, new Set(['them']), 'them:ghe-da', true);
    expect([...a].sort()).toEqual(['them:thung-rac']);
    const b = L.doiAnLoai(c, a, 'them:ghe-da', false);
    expect([...b]).toEqual(['them']);
    expect([...L.doiAnLoai(c, b, 'them', true)]).toEqual([]);
  });
  it('chỉ loại này', () => {
    const c = L.cayLoai(ds);
    expect([...L.chiLoai(c, 'them:thung-rac')].sort()).toEqual(['them:ghe-da', 'vung']);
    expect([...L.chiLoai(c, 'vung')]).toEqual(['them']);
  });
  it('vị trí + mã theo loại', () => {
    expect(L.viTriTheoLoai(ds, 'them:thung-rac')).toEqual([{ id: 'them-1', x: 10, z: 10 }, { id: 'them-2', x: 20, z: 10 }]);
    expect(L.idTheoLoai(ds, 'them')).toEqual(['them-1', 'them-2', 'them-3']);
  });
});

describe('ST2 chọn khung + nút', () => {
  it('chế độ khung theo phím', () => {
    expect(L.cheDoKhung({})).toBe('thay');
    expect(L.cheDoKhung({ shift: true })).toBe('them');
    expect(L.cheDoKhung({ ctrl: true, shift: true })).toBe('bot');
  });
  it('gộp phần chọn', () => {
    expect(L.gopChon(['a', 'b'], ['c', 'a'], 'thay')).toEqual(['c', 'a']);
    expect(L.gopChon(['a', 'b'], ['c', 'a'], 'them')).toEqual(['a', 'b', 'c']);
    expect(L.gopChon(['a', 'b'], ['a'], 'bot')).toEqual(['b']);
  });
  it('ngưỡng khung', () => { expect(L.laKhung(2, 3)).toBe(false); expect(L.laKhung(4, 3)).toBe(true); });
  it('chọn nút: Ctrl bỏ, Shift đảo, thường chỉ một; Ctrl+A tất cả', () => {
    expect(L.chonNut([1, 2, 3], 2, { ctrl: true })).toEqual([1, 3]);
    expect(L.chonNut([1, 3], 2, { shift: true })).toEqual([1, 2, 3]);
    expect(L.chonNut([1, 3], 3, { shift: true })).toEqual([1]);
    expect(L.chonNut([1, 3], 5, {})).toEqual([5]);
    expect(L.tatCaNut(4)).toEqual([0, 1, 2, 3]);
    expect(L.tatCaNut(-1)).toEqual([]);
  });
});

describe('ST2 đối tượng trong vùng', () => {
  it('vòng chứa của vùng / hàng rào khép', () => {
    expect(L.vongChua(ds[3])).toHaveLength(4);
    expect(L.vongChua(ds[0])).toBeNull();
    const ht = (diem: Array<[number, number]>): ThaoTac => ({ loai: 'ha-tang', id: 'ht-1', kieu: 'hang-rao', diem } as unknown as ThaoTac);
    expect(L.vongChua(ht([[0, 0], [10, 0], [10, 10], [0, 0.5]]))).not.toBeNull();
    expect(L.vongChua(ht([[0, 0], [10, 0], [10, 10]]))).toBeNull();
  });
  it('liệt kê theo tâm, bỏ chính vật chứa', () => {
    const r = L.trongVung([...ds, mh('them-4', 'ghe-da', 50, 50)], L.vongChua(ds[3])!, 'vung-1').map((t) => t.id);
    expect(r).toEqual(['them-1', 'them-2', 'them-3']);
  });
  it('khung khuôn viên khớp trongKhuonVien', () => {
    const c = { ma: 'k', mau: 'cho' as const, x: 100, z: -40, huong: 0.7 };
    const { rong, sau } = KICH_CONG_TRINH.cho;
    for (const [x, z] of L.vongKhuonVien(c, rong, sau)) expect(trongKhuonVien(c, x, z, 0.01)).toBe(true);
    for (const [x, z] of L.vongKhuonVien(c, rong + 2, sau + 2)) expect(trongKhuonVien(c, x, z, 0.5)).toBe(false);
  });
});
