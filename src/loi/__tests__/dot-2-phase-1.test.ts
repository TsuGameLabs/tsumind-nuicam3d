/**
 * ĐỢT 2 ngày 13/10/2026 - PHASE 1: phím cách trong ô nhập, tìm theo từng từ không dấu, màn tải theo byte thật, giờ theo thiết bị,
 * nhãn bản thử mới. Phần bấm thật trên trình duyệt: `tools/thu/dot2-phase-1.mjs`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dangGoChu } from '../../dieu-khien/dieu-khien';
import { locDiaDanh } from '../so-tay';
import { phanTram, tongCanTai } from '../../giao-dien/man-tai';
import { buocGio, docCheDoGio, gioThietBi, gioTuUrl, laGioBatDen, luuCheDoGio } from '../thoi-gian';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

describe('phím trong ô nhập', () => {
  it('ô nhập, ô chọn, vùng soạn là nơi đang gõ chữ; cảnh và nút thì không', () => {
    expect(dangGoChu({ tagName: 'INPUT' })).toBe(true);
    expect(dangGoChu({ tagName: 'textarea' })).toBe(true);
    expect(dangGoChu({ tagName: 'SELECT' })).toBe(true);
    expect(dangGoChu({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(dangGoChu({ tagName: 'CANVAS' })).toBe(false);
    expect(dangGoChu({ tagName: 'BUTTON' })).toBe(false);
    expect(dangGoChu(null)).toBe(false);
  });
  it('mã nguồn: trình nghe keydown bỏ qua khi đang gõ TRƯỚC khi chặn phím cách; wheel chỉ chặn trên cảnh', () => {
    const ma = readFileSync('src/dieu-khien/dieu-khien.ts', 'utf8');
    expect(ma.indexOf('if (dangGoChu(e.target)) return;')).toBeGreaterThan(0);
    expect(ma.indexOf('if (dangGoChu(e.target)) return;')).toBeLessThan(ma.indexOf("if (ma && ['Space'"));
    const wheel = ma.slice(ma.indexOf("addEventListener('wheel'"));
    expect(wheel.indexOf("e.target.id !== 'canh') return;")).toBeLessThan(wheel.indexOf('e.preventDefault()'));
  });
});

describe('tìm địa danh', () => {
  const ds = [
    { ma: 'a', ten: 'Chợ An Hảo' }, { ma: 'b', ten: 'Chùa Vạn Linh' }, { ma: 'c', ten: 'Hồ Thủy Liêm' }, { ma: 'd', ten: 'Ga đi Cáp treo Núi Cấm' },
  ];
  const ten = (tim: string) => locDiaDanh(ds, tim, new Set()).map((p) => p.ten);
  it('nhiều từ có dấu cách, không dấu, không cần đúng thứ tự', () => {
    expect(ten('cho an hao')).toEqual(['Chợ An Hảo']);
    expect(ten('hao cho')).toEqual(['Chợ An Hảo']);
    expect(ten('  chua   van ')).toEqual(['Chùa Vạn Linh']);
    expect(ten('ga di cap treo')).toEqual(['Ga đi Cáp treo Núi Cấm']);
    expect(ten('HO thuy')).toEqual(['Hồ Thủy Liêm']);
  });
  it('ô trống ra tất cả; từ không có ra rỗng; chữ phụ (loại) cũng tìm được', () => {
    expect(ten('')).toHaveLength(4);
    expect(ten('cho xyz')).toEqual([]);
    expect(locDiaDanh(ds, 'tin nguong', new Set(), (p) => (p.ma === 'b' ? 'Tín ngưỡng' : '')).map((p) => p.ma)).toEqual(['b']);
  });
});

describe('màn tải', () => {
  it('phần trăm theo byte, không bao giờ 100 khi chưa xong, không vượt 99 khi đếm dư', () => {
    expect(phanTram(0, 1000, false)).toBe(0);
    expect(phanTram(500, 1000, false)).toBe(50);
    expect(phanTram(1000, 1000, false)).toBe(99);
    expect(phanTram(5000, 1000, false)).toBe(99);
    expect(phanTram(10, 0, false)).toBe(0);
    expect(phanTram(10, 1000, true)).toBe(100);
  });
  it('tổng chỉ gồm tệp được chọn', () => {
    expect(tongCanTai({ '/data/a.bin': 10, '/models/b.glb': 20, '/data/c.webp': 99 }, (d) => !d.endsWith('.webp'))).toBe(30);
  });
  it('chữ màn tải và nhãn mới có trong trang, có bản dịch; chữ cũ đã gỡ', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    const ma = nguonGame();
    // Đợt 8 P1 (người dùng 18/10): nhãn rút gọn còn "BẢN THỬ KỸ THUẬT", góc dưới phải.
    expect(html).toContain('<p id="nhan-thu"><span>BẢN THỬ KỸ THUẬT</span><span id="nhan-ban"></span></p>');
    expect(ma).toContain("t('Đang tải tài nguyên...'), t('Đang tải địa hình xã Núi Cấm...')");
    expect(ma).toContain("t('Đang khởi động...')");
    expect(ma).toContain("t('Vị trí địa lý đang được xây dựng và phát triển')");
    for (const tep of [html, ma, readFileSync('index.html', 'utf8').replace(/<!--[\s\S]*?-->/g, ''), JSON.stringify(TU_DIEN_EN)]) {
      expect(tep).not.toMatch(/CHƯA DUYỆT|chưa duyệt|khởi động vật lý|NOT APPROVED/);
    }
    // Quyết định 11.1 VẪN GIỮ: đổi chữ trên nhãn không phải là gỡ noindex.
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(readFileSync('public/_headers', 'utf8')).toContain('X-Robots-Tag: noindex');
  });
});

describe('giờ trong ngày', () => {
  const kho = (dl: Record<string, string>) => ({ getItem: (k: string) => dl[k] ?? null, setItem: (k: string, v: string) => { dl[k] = v; } });
  it('giờ thiết bị là giờ + phút của đồng hồ máy', () => {
    expect(gioThietBi(new Date(2026, 9, 13, 18, 30, 0))).toBeCloseTo(18.5, 5);
    expect(gioThietBi(new Date(2026, 9, 13, 0, 0, 0))).toBe(0);
  });
  it('ba chế độ: theo thiết bị / tự trôi một ngày 24 phút / đứng yên', () => {
    const luc = new Date(2026, 9, 13, 7, 15, 0);
    expect(buocGio('thiet-bi', 3, 1, luc)).toBeCloseTo(7.25, 5);
    expect(buocGio('tu-troi', 23.99, 60, luc)).toBeCloseTo(0.99, 5);
    expect(buocGio('tu-troi', 8, 24 * 60, luc)).toBeCloseTo(8, 5);
    expect(buocGio('co-dinh', 12, 100, luc)).toBe(12);
  });
  it('mặc định theo thiết bị; chỉ nhớ "tự trôi"; giờ đã kéo không nhớ sang lần sau', () => {
    expect(docCheDoGio(null)).toBe('thiet-bi');
    const k = kho({});
    luuCheDoGio(k, 'tu-troi');
    expect(docCheDoGio(k)).toBe('tu-troi');
    luuCheDoGio(k, 'co-dinh');
    expect(docCheDoGio(k)).toBe('thiet-bi');
  });
  it('?gio= chỉ nhận số 0..24', () => {
    expect(gioTuUrl('?gio=18.5')).toBe(18.5);
    expect(gioTuUrl('?gio=0')).toBe(0);
    expect(gioTuUrl('?gio=abc')).toBeNull();
    expect(gioTuUrl('?gio=30')).toBeNull();
    expect(gioTuUrl('?x=1')).toBeNull();
  });
  it('đèn bật từ 18:00 tới trước 05:30', () => {
    expect(laGioBatDen(17.99)).toBe(false);
    expect(laGioBatDen(18)).toBe(true);
    expect(laGioBatDen(2)).toBe(true);
    expect(laGioBatDen(5.5)).toBe(false);
    expect(laGioBatDen(12)).toBe(false);
  });
});

describe('Phase 2 - bố cục theo thiết bị', () => {
  it('điện thoại cầm dọc: quay, vùng chơi nằm ngang; máy tính bảng và máy tính không quay', async () => {
    const { boCuc } = await import('../bo-cuc');
    expect(boCuc({ rong: 390, cao: 844, camUng: true, tuXoay: true })).toEqual({ rong: 844, cao: 390, xoay: true, cham: true, gon: true, thap: true, mayTinh: false });
    expect(boCuc({ rong: 844, cao: 390, camUng: true, tuXoay: true })).toMatchObject({ rong: 844, cao: 390, xoay: false, thap: true });
    expect(boCuc({ rong: 390, cao: 844, camUng: true, tuXoay: false })).toMatchObject({ rong: 390, cao: 844, xoay: false, gon: true, thap: false });
    expect(boCuc({ rong: 768, cao: 1024, camUng: true, tuXoay: true })).toMatchObject({ xoay: false, cham: true, gon: true });
    expect(boCuc({ rong: 390, cao: 844, camUng: false, tuXoay: true })).toMatchObject({ xoay: false, cham: false, gon: true });
    expect(boCuc({ rong: 1920, cao: 1080, camUng: false, tuXoay: true })).toEqual({ rong: 1920, cao: 1080, xoay: false, cham: false, gon: false, thap: false, mayTinh: true });
  });
  it('đổi trục khi quay: vuốt sang phải màn hình là vuốt LÊN trong trò chơi', async () => {
    const { doiTruc } = await import('../bo-cuc');
    expect(doiTruc(3, 4, false)).toEqual([3, 4]);
    const [x, y] = doiTruc(1, 0, true);
    expect([x, y]).toEqual([0, -1]);
    expect(doiTruc(0, 1, true)).toEqual([1, -0]);
  });
  it('cần điều khiển: hướng không dài quá 1; vuốt lên quá vành mới vào vùng khóa', async () => {
    const { docCan } = await import('../bo-cuc');
    expect(docCan(0, -0.5)).toEqual({ ngang: 0, doc: 0.5, khoa: false });
    const xa = docCan(3, -4);
    expect(Math.hypot(xa.ngang, xa.doc)).toBeCloseTo(1, 6);
    expect(docCan(0, -2.0).khoa).toBe(false); // đợt 3: ngưỡng 2,3 bán kính, xa vành cần
    expect(docCan(0, -2.4).khoa).toBe(true);
    expect(docCan(1.5, -2.4).khoa).toBe(false);
    expect(docCan(0, 1.8).khoa).toBe(false);
  });
  it('tên màu: mỗi màu một tên, có bản dịch', async () => {
    const nv = await import('../nhan-vat');
    expect(nv.TEN_MAU_DA).toHaveLength(nv.MAU_DA.length);
    expect(nv.TEN_MAU_TOC).toHaveLength(nv.MAU_TOC.length);
    expect(nv.TEN_MAU_AO).toHaveLength(nv.MAU_AO.length);
    expect([...nv.TEN_MAU_DA, ...nv.TEN_MAU_TOC, ...nv.TEN_MAU_AO].filter((x) => !(x in TU_DIEN_EN))).toEqual([]);
  });
});
