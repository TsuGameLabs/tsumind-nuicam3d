/**
 * U1 (11/11/2026) - HUD + NHÃN NHANH. Sáu việc của dòng phase U1 (kế hoạch 11/11 mục 5):
 *   (a) khối địa danh giữa phía trên: nền kính SÁNG chữ tối, thanh vàng có dải sáng quét 2,4 s, nút "Xem chi tiết" ngay dưới tên
 *       có hoa văn + hover tương phản.
 *   (b) nhãn "BẢN THỬ KỸ THUẬT" + phiên bản căn giữa khi khổ < 600 px.
 *   (c) HUD góc trên trái: ô không nền, chữ đổ bóng hai lớp, chấm FPS + chấm MẠNG, ô GIÓ đọc từ `loi/gio.ts`.
 *   (d) nhắc vi phạm: chỉ chữ màu theo mức, nút "Góp ý cảnh báo sai".
 *   (e) ô tô tối đa 148 km/h.
 *   (f) đồ họa Thấp ẩn cột màu địa danh + mây.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GIO_THOI_TIET, HUONG_NEN, TEN_HUONG, capGio, kmhGio, tenHuongGio, tinhGio, type Gio } from '../gio';
import { mucFps, mucMang } from '../bo-cuc';
import { heSoMay, hienCotDiaDanh } from '../chat-luong';
import { HE_SO_TANG_TOC, TRAN_KMH, kmh, tocDinh } from '../toc-do';
import { thamSoXe } from '../lai-xe';
import { CAC_LOAI_XE } from '../phuong-tien';
import { LOI_NHAC } from '../vi-pham';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const main = nguonGame();

describe('U1 (c) - lõi GIÓ', () => {
  it('gió theo thời tiết: mưa mạnh nhất, sương mù yếu nhất; tốc độ không bao giờ âm', () => {
    expect(GIO_THOI_TIET.mua.tb).toBeGreaterThan(GIO_THOI_TIET.quang.tb);
    expect(GIO_THOI_TIET['suong-mu'].tb).toBeLessThan(GIO_THOI_TIET['nang-gat'].tb);
    for (const tt of ['quang', 'nang-gat', 'suong-mu', 'mua'] as const) {
      for (let t = 0; t < 600; t += 0.7) expect(tinhGio(t, tt).toc).toBeGreaterThanOrEqual(0);
    }
  });
  it('tất định theo đồng hồ trò chơi và GHI TẠI CHỖ (không cấp phát mỗi khung)', () => {
    expect(tinhGio(123.5, 'quang')).toEqual(tinhGio(123.5, 'quang'));
    const ra: Gio = { huong: 0, toc: 0 };
    expect(tinhGio(77, 'mua', ra)).toBe(ra);
    expect(ra.toc).toBeGreaterThan(0);
  });
  it('nhiễu CHẬM: đổi ít trong một giây, nhưng có đổi trong một phút', () => {
    const a = tinhGio(300, 'quang');
    const b = tinhGio(301, 'quang', { huong: 0, toc: 0 });
    const c = tinhGio(360, 'quang', { huong: 0, toc: 0 });
    expect(Math.abs(a.toc - b.toc)).toBeLessThan(0.7);
    expect(Math.abs(a.toc - c.toc)).toBeGreaterThan(0.05);
  });
  it('hướng dao động quanh hướng nền, trong biên của thời tiết', () => {
    for (let t = 0; t < 600; t += 1.3) {
      expect(Math.abs(tinhGio(t, 'quang').huong - HUONG_NEN)).toBeLessThanOrEqual(GIO_THOI_TIET.quang.lech + 1e-9);
    }
  });
  it('tên hướng = hướng gió ĐẾN TỪ, tám hướng có tiền tố "hướng " (khóa từ điển không trùng "Nam" giới tính)', () => {
    expect(tenHuongGio(0)).toBe('hướng Bắc');
    expect(tenHuongGio(Math.PI / 2)).toBe('hướng Đông');
    expect(tenHuongGio(Math.PI)).toBe('hướng Nam');
    expect(tenHuongGio(-Math.PI / 2)).toBe('hướng Tây');
    expect(tenHuongGio(Math.PI * 2 + 0.01)).toBe('hướng Bắc');
    expect(TEN_HUONG.every((h) => h.startsWith('hướng '))).toBe(true);
    expect(TU_DIEN_EN['hướng Nam']).toBe('from the south');
    expect(TU_DIEN_EN['Nam']).toBe('Male');
  });
  it('km/h làm tròn; cấp gió Beaufort 0-12', () => {
    expect(kmhGio(10)).toBe(36);
    expect([capGio(0), capGio(1), capGio(10), capGio(40)]).toEqual([0, 1, 5, 12]);
  });
});

describe('U1 (c) - HUD hai chấm + ô gió', () => {
  it('ngưỡng FPS theo mục 2.1: xanh >= 50, vàng 30-49, đỏ < 30', () => {
    expect([mucFps(50), mucFps(49), mucFps(30), mucFps(29)]).toEqual(['tot', 'vua', 'vua', 'kem']);
  });
  it('ngưỡng chấm MẠNG: xanh < 80 ms, vàng 80-200, đỏ > 200, xám khi chưa nối phòng', () => {
    expect([mucMang(10), mucMang(79), mucMang(80), mucMang(200), mucMang(201)]).toEqual(['tot', 'tot', 'vua', 'vua', 'kem']);
    expect([mucMang(null), mucMang(NaN), mucMang(-1)]).toEqual(['mat', 'mat', 'mat']);
  });
  it('HUD có ô chấm mạng + ô gió (biểu tượng, số, đơn vị, mũi tên hướng)', () => {
    expect(html).toMatch(/class="hud-o hud-mang" data-muc="mat"/);
    expect(html).toMatch(/class="hud-o hud-gio"[\s\S]*?class="hud-dv">km\/h<[\s\S]*?class="hud-mui"/);
  });
  it('ô HUD không nền / không viền, chữ đổ bóng HAI lớp; mũi tên quay theo biến --gio-goc', () => {
    expect(css).toMatch(/#hud \.hud-o \{[^}]*background: none;[^}]*box-shadow: none;/);
    expect(css).toMatch(/#hud \.hud-o \{[^}]*text-shadow: 0 1px 1px rgb\(2 6 23 \/ 0\.95\), 0 0 8px rgb\(2 6 23 \/ 0\.75\);/);
    expect(css).toContain('transform: rotate(var(--gio-goc, 0deg))');
    expect(css).toMatch(/#hud \.hud-mang\[data-muc="mat"\] \.hud-den \{ background: #94a3b8;/);
  });
  it('vòng lặp đọc độ trễ phòng + gió, chỉ ghi DOM khi đổi', () => {
    expect(main).toContain('mucMang(tre)');
    expect(main).toContain('nhieuNguoi.treMs()');
    expect(main).toContain("tinhGio((window as any).__tg ?? 0, thoiTiet.dang(), gioDang)");
    expect(main).toContain("if (sGio !== hudGhi.gio)");
    expect(main).toContain("hudGioO.style.setProperty('--gio-goc', gocGio)");
  });
});

describe('U1 (a) - khối địa danh giữa phía trên', () => {
  it('tên trên nền kính SÁNG (trắng ~0,72 + mờ nền 8 px) chữ TỐI', () => {
    expect(css).toMatch(/#dia-danh h2 \{[\s\S]*?background: rgb\(255 255 255 \/ 0\.72\);[\s\S]*?blur\(8px\)/);
    expect(css).toMatch(/#dia-danh h2 \{[\s\S]*?color: #16202e;/);
  });
  it('thanh vàng có dải sáng quét trái -> phải bằng background-position 2,4 s vô hạn, tắt khi giảm hoạt ảnh', () => {
    expect(css).toContain('animation: dd-quet 2.4s linear infinite');
    expect(css).toMatch(/@keyframes dd-quet \{ from \{ background-position: -45% 0, 0 0; \} to \{ background-position: 145% 0, 0 0; \} \}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ #dia-danh h2::after \{ animation: none;/);
  });
  it('nút "Xem chi tiết" NGAY DƯỚI tên (khối xếp dọc) + nền hoa văn sóng / mây, hover vàng đậm chữ tối', () => {
    expect(css).toMatch(/#dia-danh \{ flex-direction: column;/);
    expect(html).toMatch(/<h2 id="dia-danh-ten"><\/h2>\s*<button type="button" id="dd-xem"/);
    expect(css).toContain('--hoa-van-nut: url("data:image/svg+xml,');
    expect(css).toMatch(/#dd-xem:hover, #dd-xem:focus-visible \{[\s\S]*?#e0a33a\);[\s\S]*?color: #2b1d04;/);
  });
});

describe('U1 (b) - nhãn bản thử căn giữa ở khổ hẹp', () => {
  it('dưới 600 px: nhãn về giữa màn (không còn neo mép phải)', () => {
    expect(css).toMatch(/@media \(max-width: 599\.9px\) \{\s*#nhan-thu \{ right: auto; left: 50%; transform: translateX\(-50%\); align-items: center; text-align: center;/);
  });
});

describe('U1 (d) - nhắc vi phạm chỉ còn chữ màu', () => {
  it('mỗi lời nhắc có MỨC; nguy hiểm trực tiếp = lỗi, mách nước = tin', () => {
    expect(LOI_NHAC['nguoc-chieu'].muc).toBe('loi');
    expect(LOI_NHAC['qua-toc-do'].muc).toBe('loi');
    expect(LOI_NHAC['lan-lan'].muc).toBe('nhac');
    expect(LOI_NHAC['leo-via-he'].muc).toBe('nhac');
    expect(LOI_NHAC['cham-toi-thieu'].muc).toBe('tin');
    expect(Object.values(LOI_NHAC).every((l) => ['tin', 'nhac', 'loi'].includes(l.muc))).toBe(true);
  });
  it('thẻ không nền / viền, màu chữ theo data-muc; main đặt data-muc từ bảng', () => {
    expect(css).toMatch(/#nhac-vp \{[\s\S]*?border: 0;[\s\S]*?background: none;[\s\S]*?box-shadow: none;/);
    expect(css).toContain('#nhac-vp[data-muc="tin"] { --vp-mau: #93c5fd; }');
    expect(css).toContain('#nhac-vp[data-muc="nhac"] { --vp-mau: #fcd34d; }');
    expect(css).toContain('#nhac-vp[data-muc="loi"] { --vp-mau: #fca5a5; }');
    expect(main).toContain('theVp.dataset.muc = l.muc');
  });
  it('nút đổi chữ thành "Góp ý cảnh báo sai" (id giữ nguyên)', () => {
    expect(html).toContain('<button type="button" id="nhac-vp-sai">Góp ý cảnh báo sai</button>');
    expect(TU_DIEN_EN['Góp ý cảnh báo sai']).toBe('Feedback on a wrong warning');
  });
});

describe('U1 (e) - ô tô tối đa 148 km/h', () => {
  it('trần ô tô đúng 148 km/h, xe máy và xe khách thấp hơn', () => {
    expect(TRAN_KMH['o-to']).toBe(148);
    expect(TRAN_KMH['xe-may']).toBeLessThan(TRAN_KMH['o-to']);
    expect(TRAN_KMH['xe-khach']).toBeLessThan(TRAN_KMH['o-to']);
    expect(TRAN_KMH['xe-dap']).toBeLessThan(TRAN_KMH['xe-may']);
  });
  it('hệ số tăng tốc SUY RA từ trần: giữ tăng tốc là đạt đúng trần (sai số làm tròn < 0,2 km/h)', () => {
    for (const l of CAC_LOAI_XE) {
      const dinh = thamSoXe(l).tocToiDa * HE_SO_TANG_TOC[l];
      expect(Math.abs(kmh(dinh) - TRAN_KMH[l])).toBeLessThan(0.2);
      expect(kmh(tocDinh(l))).toBeCloseTo(TRAN_KMH[l], 9);
    }
  });
  it('vòng lặp + bộ giữ tốc độ dùng `tocDinh` (một nguồn), không nhân tay nữa', () => {
    expect(main).toContain('tocDinh(ptDung as LoaiXe) * heSoMat');
    expect(main).toContain('Math.min(tocDinh(phuongTien), tranTheoBien(batGioiHan, gioiHanDang) ?? Infinity)');
    expect(main).not.toContain('tocToiDa * HE_SO_TANG_TOC');
  });
});

describe('U1 (f) - đồ họa Thấp ẩn cột màu địa danh + mây', () => {
  it('Thấp: không cột màu, không mây; Vừa / Cao giữ nguyên', () => {
    expect([hienCotDiaDanh('thap'), hienCotDiaDanh('vua'), hienCotDiaDanh('cao')]).toEqual([false, true, true]);
    expect([heSoMay('thap'), heSoMay('vua'), heSoMay('cao')]).toEqual([0, 1, 1]);
  });
  it('lớp địa danh tắt CẢ cụm cột trong một lượt; main nối vào lúc đổi mức', () => {
    const dd = readFileSync('src/the-gioi/dia-danh.ts', 'utf8');
    expect(dd).toContain("cumCot.name = 'dia-danh-cot'");
    expect(dd).toContain('datCot(hien) { cumCot.visible = hien; }');
    expect(main).toContain('datCotDiaDanh?.(hienCotDiaDanh(m))');
    expect(main).toContain('datCotDiaDanh = diaDanh.datCot');
  });
  it('mây nhân `heSoMay(muc)` trước khi vào vòm trời', () => {
    expect(main).toContain('const hsMay = heSoMay(muc);');
    expect(main).toContain('thamVom.may = sTroi.may * hsMay');
    expect(main).toContain('thamVom.mayToi = sTroi.mayToi * hsMay');
  });
});
