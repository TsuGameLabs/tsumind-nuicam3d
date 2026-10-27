/** Đợt 4, Phase A5: đèn cos / pha, đèn phanh, gọi xe, chân chống. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GIAY_CHAY, NHAN_DEN, QUANG_GOI, THONG_SO_DEN, batDauGoi, dangPhanh, denKeTiep, huongToiCua, trangThaiDen, tuTheChan, viTriGoi } from '../goi-xe';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

describe('đèn xe', () => {
  // Đợt 5 P3: "Đèn tự động" thành "Tắt đèn" (người dùng 17/10) - đèn không tự bật theo giờ nữa.
  it('phím L đổi vòng tắt -> cos -> pha -> tắt', () => {
    expect(denKeTiep('tat')).toBe('cos');
    expect(denKeTiep('cos')).toBe('pha');
    expect(denKeTiep('pha')).toBe('tat');
  });
  it('tắt: tối vẫn tắt; cos / pha bật; giữ L = nháy pha kể cả khi đang tắt', () => {
    expect(trangThaiDen('tat')).toEqual({ bat: false, pha: false });
    expect(trangThaiDen('cos')).toEqual({ bat: true, pha: false });
    expect(trangThaiDen('pha')).toEqual({ bat: true, pha: true });
    expect(trangThaiDen('tat', true)).toEqual({ bat: true, pha: true });
  });
  it('pha chiếu xa và hẹp hơn cos', () => {
    expect(THONG_SO_DEN.pha.tam).toBeGreaterThan(THONG_SO_DEN.cos.tam * 2);
    // Đợt 8 P4 (Y4): pha RỘNG hơn cos và sáng hơn hẳn.
    expect(THONG_SO_DEN.pha.goc).toBeGreaterThan(THONG_SO_DEN.cos.goc);
    expect(THONG_SO_DEN.pha.cuongDo).toBeGreaterThan(THONG_SO_DEN.cos.cuongDo * 4);
  });
  // Đợt 5 P3: đèn hậu sáng LIÊN TỤC khi giữ phanh / phím cách (kể cả đã đứng) và suốt lúc lùi.
  it('đèn phanh: phanh tay, đạp ngược chiều, đang lùi hoặc giữ phím lùi; chạy tới bình thường thì không', () => {
    expect(dangPhanh({ phanhTay: true, ga: 0, toc: 0 })).toBe(true);
    expect(dangPhanh({ phanhTay: false, ga: -1, toc: 5 })).toBe(true);
    expect(dangPhanh({ phanhTay: false, ga: 1, toc: -3 })).toBe(true);
    expect(dangPhanh({ phanhTay: false, ga: -1, toc: 0 })).toBe(true);
    expect(dangPhanh({ phanhTay: false, ga: 0, toc: -1 })).toBe(true);
    expect(dangPhanh({ phanhTay: false, ga: 1, toc: 5 })).toBe(false);
    expect(dangPhanh({ phanhTay: false, ga: 0, toc: 5 })).toBe(false);
  });
  it('nhãn có bản dịch', () => expect(Object.values(NHAN_DEN).filter((x) => !(x in TU_DIEN_EN))).toEqual([]));
});

describe('gọi xe', () => {
  // Người đứng ở gốc, nhìn về -Z (huong = 0): phải là +X, sau là +Z.
  const g = batDauGoi('o-to', 0, 0, 0);
  it('xe xuất hiện PHÍA SAU người 28 m, đỗ bên PHẢI, song song hướng người', () => {
    expect(g.den[0]).toBeGreaterThan(1);
    expect(g.tu[1] - g.den[1]).toBeCloseTo(QUANG_GOI);
    expect(g.huong).toBe(0);
  });
  it('cửa ghế lái ở bên TRÁI xe (phía người đang đứng), cách người dưới 1,2 m', () => {
    expect(g.cua[0]).toBeLessThan(g.den[0]);
    expect(Math.hypot(g.cua[0], g.cua[1])).toBeLessThan(1.2);
  });
  it('chạy tới chậm dần, tới nơi sau GIAY_CHAY giây', () => {
    const a = viTriGoi({ ...g, t: 0 });
    const b = viTriGoi({ ...g, t: GIAY_CHAY / 2 });
    const c = viTriGoi({ ...g, t: GIAY_CHAY });
    expect(a.toi).toBe(false);
    expect(c.toi).toBe(true);
    expect(Math.hypot(c.x - g.den[0], c.z - g.den[1])).toBeLessThan(1e-9);
    expect(Math.abs(b.z - a.z)).toBeGreaterThan(Math.abs(c.z - b.z));
    expect(c.toc).toBe(0);
  });
  it('người đi tới cửa; tới trong 0,45 m thì trả null (lên xe)', () => {
    const h = huongToiCua(g, 3, 0)!;
    expect(Math.hypot(h.x, h.z)).toBeCloseTo(1);
    expect(huongToiCua(g, g.cua[0] + 0.2, g.cua[1])).toBeNull();
  });
  it('xe máy: cửa sát bên trái yên', () => {
    const m = batDauGoi('xe-may', 10, 10, Math.PI / 2);
    expect(Math.hypot(m.cua[0] - m.den[0], m.cua[1] - m.den[1])).toBeLessThan(1);
  });
});

describe('chân chống xe hai bánh', () => {
  it('đứng yên: chống chân trái; lùi: chống hai chân; chạy: gác chân; ô tô: luôn gác', () => {
    expect(tuTheChan('xe-may', 0)).toBe('chong-trai');
    expect(tuTheChan('xe-dap', -1)).toBe('chong-hai');
    expect(tuTheChan('xe-may', 5)).toBe('gac');
    expect(tuTheChan('o-to', 0)).toBe('gac');
  });
  it('main.ts: chân chống + ngoái đầu nối vào IK; HTML có đồng hồ tốc độ + ô hoạt cảnh', () => {
    const m = nguonGame();
    expect(m).toContain("ngoi.quayDau = 1.15");
    expect(m).toContain("taoDenChieu(canh, muc !== 'thap')");
    const h = readFileSync('tham-quan.html', 'utf8');
    for (const id of ['dong-ho-toc', 'hoat-canh-xe']) expect(h).toContain(`id="${id}"`);
  });
});
