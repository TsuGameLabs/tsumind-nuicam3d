/** Đợt 4, Phase B1: hồ sơ nhân vật v2 (slot áo / quần / giày, hoa văn, biểu cảm, khuôn mặt, mã chia sẻ). */
import { describe, expect, it } from 'vitest';
import {
  BO_TOAN_THAN, KENH_MAT, MAC_DINH_V2, NHAN_AO, NHAN_BIEU_CAM, NHAN_GIAY, NHAN_HOA_VAN, NHAN_KENH_MAT, NHAN_QUAN, CHI_NU,
  chuanHoaV2, docHoSo, docMaChiaSe, luuHoSo, maChiaSe, monTheoGioi, slotKhoa,
} from '../nhan-vat-v2';
import { TU_DIEN_EN } from '../tu-dien-en';

const kho = (dl: Record<string, string> = {}) => ({ getItem: (k: string) => dl[k] ?? null, setItem: (k: string, v: string) => { dl[k] = v; }, dl });

describe('hồ sơ v2', () => {
  it('hồ sơ v1 đã lưu DI TRÚ: giữ trường cũ, slot mới = theo bộ, mặt gốc', () => {
    const k = kho({ 'ban-do-3d.nhan-vat': JSON.stringify({ gioiTinh: 'nu', dang: 'dam', toc: 'tet', trangPhuc: 'ao-ba-ba', mauAo: 3 }) });
    const h = docHoSo(k)!;
    expect(h).toMatchObject({ v: 2, gioiTinh: 'nu', dang: 'dam', toc: 'tet', trangPhuc: 'ao-ba-ba', mauAo: 3, ao: 'theo-bo', quan: 'theo-bo', giay: 'theo-bo', bieuCam: 'binh-thuong' });
    expect(Object.values(h.mat).every((v) => v === 0)).toBe(true);
  });
  it('lưu rồi đọc lại giữ slot mới; dữ liệu hỏng -> mặc định', () => {
    const k = kho();
    luuHoSo(k, chuanHoaV2({ ...MAC_DINH_V2, ao: 'polo', quan: 'ong-loe', giay: 'dep-to-ong', hoaVanAo: 'caro', bieuCam: 'vui-ve', mat: { matTo: 0.5 } }));
    expect(docHoSo(k)).toMatchObject({ ao: 'polo', quan: 'ong-loe', giay: 'dep-to-ong', hoaVanAo: 'caro', bieuCam: 'vui-ve' });
    expect(docHoSo(k)!.mat.matTo).toBe(0.5);
    expect(docHoSo(kho({ 'ban-do-3d.nhan-vat': '{hỏng' }))).toBeNull();
    expect(chuanHoaV2({ ao: 'ao-giap', quan: 1, giay: null })).toMatchObject({ ao: 'theo-bo', quan: 'theo-bo', giay: 'theo-bo' });
  });
  it('đồ TOÀN THÂN (áo dài, Khmer) khoá áo + quần, giày vẫn đổi được', () => {
    for (const bo of BO_TOAN_THAN.filter((b) => b !== 'cskv')) {
      const h = chuanHoaV2({ trangPhuc: bo, ao: 'polo', quan: 'dui', giay: 'guoc' });
      expect([h.ao, h.quan, h.giay]).toEqual(['theo-bo', 'theo-bo', 'guoc']);
      expect(slotKhoa(h)).toEqual({ ao: true, quan: true });
    }
    expect(slotKhoa(chuanHoaV2({ trangPhuc: 'du-khach' }))).toEqual({ ao: false, quan: false });
  });
  it('thanh trượt mặt bị kẹp trong giới hạn chống méo, giá trị lạ về 0', () => {
    const m = chuanHoaV2({ mat: { matXech: 5, goMa: -9, cam: 'x', ham: 0.333 } }).mat;
    expect(m.matXech).toBe(0.7);
    expect(m.goMa).toBe(-0.7);
    expect(m.cam).toBe(0);
    expect(m.ham).toBe(0.33);
    expect(Object.keys(m)).toEqual([...KENH_MAT]);
  });
  it('danh sách theo giới: nam không thấy croptop / váy / guốc mặc định', () => {
    expect(monTheoGioi(NHAN_AO, CHI_NU.ao, 'nam')).not.toContain('croptop');
    expect(monTheoGioi(NHAN_QUAN, CHI_NU.quan, 'nam')).not.toContain('vay');
    expect(monTheoGioi(NHAN_QUAN, CHI_NU.quan, 'nu')).toContain('chan-vay');
  });
});

describe('mã chia sẻ', () => {
  const h = chuanHoaV2({ ...MAC_DINH_V2, gioiTinh: 'nu', ao: 'so-mi-cach-dieu', hoaVanAo: 'hoa', bieuCam: 'cao-quy', mat: { songMui: 0.4, moiDay: -0.3 } });
  it('mã hoá rồi giải mã ra đúng hồ sơ; không mang tên hiển thị', () => {
    const ma = maChiaSe({ ...h, ten: 'Lan' } as typeof h);
    expect(ma).toMatch(/^NC2\.[A-Za-z0-9_-]+\.[0-9a-z]{4}$/);
    expect(docMaChiaSe(ma)).toEqual(h);
    expect(ma).not.toContain(btoa('Lan').slice(0, 3) + 'x');
  });
  it('sửa một ký tự -> sai kiểm tổng -> null; mã lạ / quá dài -> null', () => {
    const ma = maChiaSe(h);
    const sai = ma.slice(0, 6) + (ma[6] === 'A' ? 'B' : 'A') + ma.slice(7);
    expect(docMaChiaSe(sai)).toBeNull();
    expect(docMaChiaSe('xyz')).toBeNull();
    expect(docMaChiaSe(`NC2.${'A'.repeat(3000)}.abcd`)).toBeNull();
  });
});

describe('bản dịch', () => {
  it('mọi nhãn mới có bản dịch tiếng Anh', () => {
    const tat = [NHAN_AO, NHAN_QUAN, NHAN_GIAY, NHAN_HOA_VAN, NHAN_BIEU_CAM, NHAN_KENH_MAT].flatMap((b) => Object.values(b));
    expect(tat.filter((x) => !(x in TU_DIEN_EN))).toEqual([]);
  });
});
