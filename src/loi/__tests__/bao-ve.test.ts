/** Kế hoạch B2 (23/10/2026): cấu hình chống sao chép + phím cấm + phát hiện DevTools (bảng ca dương tính giả). */
import { describe, expect, it } from 'vitest';
import { BAO_VE_MAC_DINH, docCauHinhBaoVe, laPhimCam } from '../bao-ve';
import { buocDevtools, chamDiemDevtools, laThietBiCamUng, TRANG_THAI_DAU, type MauDevtools } from '../phat-hien-devtools';
import { docCauHinhBaoMat } from '../thuy-van';

describe('cấu hình baoVe', () => {
  it('rỗng / rác -> mặc định; giữ trường hợp lệ, bỏ trường hỏng', () => {
    expect(docCauHinhBaoVe(null)).toEqual(BAO_VE_MAC_DINH);
    expect(docCauHinhBaoVe([1, 2])).toEqual(BAO_VE_MAC_DINH);
    const c = docCauHinhBaoVe({ 'tro-choi': { chuotPhai: false, devtools: 'ghi', boiDen: 'co' }, studio: { devtools: 'xoa-het' } });
    expect(c['tro-choi']).toEqual({ ...BAO_VE_MAC_DINH['tro-choi'], chuotPhai: false, devtools: 'ghi' });
    expect(c.studio.devtools).toBe(BAO_VE_MAC_DINH.studio.devtools);
  });
  it('studio mặc định không chặn chuột phải / chép (editor + quản trị cần), DevTools chỉ ghi', () => {
    expect(BAO_VE_MAC_DINH.studio).toMatchObject({ chuotPhai: false, saoChep: false, devtools: 'ghi' });
    expect(BAO_VE_MAC_DINH['tro-choi'].devtools).toBe('man-den');
  });
  it('docCauHinhBaoMat chuẩn hóa luôn baoVe + giữ thủy vân', () => {
    const c = docCauHinhBaoMat({ thuyVan: { cheDo: 'tat' }, baoVe: { nhung: { inAn: false } } });
    expect(c.thuyVan.cheDo).toBe('tat');
    expect(c.baoVe.nhung.inAn).toBe(false);
    expect(c.baoVe['gioi-thieu']).toEqual(BAO_VE_MAC_DINH['gioi-thieu']);
  });
});

describe('phím cấm', () => {
  const p = (key: string, m: Partial<{ ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; code: string }> = {}) =>
    laPhimCam({ key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...m });
  it.each([
    ['F12', {}], ['s', { ctrlKey: true }], ['S', { metaKey: true }], ['u', { ctrlKey: true }], ['p', { ctrlKey: true }],
    ['I', { ctrlKey: true, shiftKey: true }], ['J', { ctrlKey: true, shiftKey: true }], ['C', { ctrlKey: true, shiftKey: true }],
    ['ˆ', { metaKey: true, altKey: true, code: 'KeyI' }], ['ü', { metaKey: true, altKey: true, code: 'KeyU' }],
  ])('chặn %s %o', (k, m) => expect(p(k, m)).toBe(true));
  it.each([
    ['c', { ctrlKey: true }], ['v', { ctrlKey: true }], ['z', { ctrlKey: true }], ['f', { ctrlKey: true }], ['d', { ctrlKey: true }],
    ['p', {}], ['s', {}], ['i', { shiftKey: true }], ['Enter', {}], ['F5', {}],
  ])('không chặn %s %o (editor / chơi / gõ chữ)', (k, m) => expect(p(k, m)).toBe(false));
});

describe('chấm điểm DevTools - ca dương tính giả', () => {
  const m = (oW: number, oH: number, iW: number, iH: number, them: Partial<MauDevtools> = {}): MauDevtools => ({ ngoaiRong: oW, ngoaiCao: oH, trongRong: iW, trongCao: iH, ...them });
  it.each([
    ['cửa sổ toàn màn 1080p', m(1936, 1048, 1920, 920)],
    ['cửa sổ hẹp', m(500, 900, 500, 780)],
    ['zoom 150 %', m(1920, 1040, 1280, 613)],
    ['zoom 50 %', m(1920, 1040, 3840, 1840)],
    ['zoom 175 % + thanh dấu trang', m(1536, 824, 878, 400)],
    ['màn 4K dpr 2', m(1920, 1080, 1920, 960)],
    ['thanh thông báo tự động', m(1920, 1040, 1920, 860)],
    ['toàn màn hình (bỏ kích thước)', m(1920, 1080, 1100, 1080, { boKichThuoc: true })],
    ['cửa sổ thu nhỏ', m(0, 0, 0, 0)],
    ['máy yếu: cả log và table chậm', m(1920, 1040, 1920, 920, { tLog: 4, tBang: 30 })],
    ['table chậm vừa (dưới 10 lần)', m(1920, 1040, 1920, 920, { tLog: 1, tBang: 9 })],
    ['tỉ lệ cao nhưng quá nhanh (< 5 ms)', m(1920, 1040, 1920, 920, { tLog: 0.1, tBang: 4 })],
    ['console nhanh', m(1920, 1040, 1920, 920, { tLog: 0.05, tBang: 0.2 })],
  ])('%s -> < 2', (_t, x) => expect(chamDiemDevtools(x).diem).toBeLessThan(2));
  it('bảng bên của trình duyệt (danh sách đọc) chỉ là tín hiệu yếu', () => expect(chamDiemDevtools(m(1920, 1040, 1500, 920)).diem).toBe(1));
  it.each([
    ['gắn dưới', m(1920, 1040, 1920, 520)],
    ['gắn dưới + zoom 150 %', m(1920, 1040, 1280, 300)],
    ['gắn bên + console chậm', m(1920, 1040, 1300, 920, { tLog: 0.1, tBang: 12 })],
    ['tách cửa sổ: chỉ console', m(1920, 1040, 1920, 920, { tLog: 0.2, tBang: 25 })],
    ['giả lập Pixel (đo 23/10: 14x / 27 ms)', m(1919, 1040, 924, 412, { boKichThuoc: true, tLog: 1.9, tBang: 27 })],
  ])('%s -> >= 2', (_t, x) => expect(chamDiemDevtools(x).diem).toBeGreaterThanOrEqual(2));
});

describe('trễ (hysteresis)', () => {
  it('một mẫu cao lẻ không mở; hai liên tiếp mới mở; ba thấp liên tiếp mới đóng', () => {
    let t = buocDevtools(TRANG_THAI_DAU, 2);
    expect(t.mo).toBe(false);
    t = buocDevtools(buocDevtools(t, 0), 2);
    expect(t.mo).toBe(false);
    t = buocDevtools(t, 3);
    expect(t.mo).toBe(true);
    t = buocDevtools(buocDevtools(t, 0), 0);
    expect(t.mo).toBe(true);
    t = buocDevtools(t, 2);
    t = buocDevtools(buocDevtools(buocDevtools(t, 1), 0), 0);
    expect(t.mo).toBe(false);
  });
});

describe('thiết bị cảm ứng', () => {
  it.each([
    ['Mozilla/5.0 (Linux; Android 14; SM-A546E) Mobile', 5, true, true],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5, true, true],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, true, true],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, false, false],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10, false, false],
    ['Mozilla/5.0 (X11; Linux x86_64)', 0, false, false],
  ])('%s chạm=%d thô=%s -> %s', (ua, c, tho, kq) => expect(laThietBiCamUng(ua, c, tho)).toBe(kq));
});
