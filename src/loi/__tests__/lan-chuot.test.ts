import { describe, expect, it } from 'vitest';
import { laConLanChuot, taoBoPhanLoaiLan, type LanTho } from '../lan-chuot';

const ev = (deltaY: number, o: Partial<LanTho> = {}): LanTho => ({ deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, t: 0, ...o });

describe('phân loại lăn: con lăn chuột / bàn di chuột / chụm', () => {
  it('con lăn chuột ở các nền tảng', () => {
    expect(laConLanChuot(ev(100, { wheelDeltaY: -120 }))).toBe(true); // Chrome / Edge Windows
    expect(laConLanChuot(ev(-200, { wheelDeltaY: 240 }))).toBe(true);
    expect(laConLanChuot(ev(53, { wheelDeltaY: -120 }))).toBe(true); // Linux
    expect(laConLanChuot(ev(3, { deltaMode: 1 }))).toBe(true); // Firefox theo dòng
    expect(laConLanChuot(ev(4.000244140625 * 3, { wheelDeltaY: -360 }))).toBe(true); // Chrome macOS
    expect(laConLanChuot(ev(-4.000244140625))).toBe(true);
    expect(laConLanChuot(ev(102))).toBe(true); // không có wheelDelta, nấc lớn
  });
  it('bàn di chuột ở các nền tảng', () => {
    expect(laConLanChuot(ev(2, { deltaX: 5 }))).toBe(false); // vuốt chéo
    expect(laConLanChuot(ev(7, { wheelDeltaY: -21 }))).toBe(false); // macOS: wheelDelta = 3 x delta
    expect(laConLanChuot(ev(60, { wheelDeltaY: -180 }))).toBe(false); // macOS vuốt nhanh
    expect(laConLanChuot(ev(12.5, { wheelDeltaY: -15 }))).toBe(false); // Windows bàn di chính xác
    expect(laConLanChuot(ev(4))).toBe(false); // nhỏ, không phải bội nấc macOS
    expect(laConLanChuot(ev(0))).toBe(false);
  });
  it('giữ kết luận suốt một chuỗi; deltaX giữa chuỗi -> bàn di; Ctrl -> chụm', () => {
    const pl = taoBoPhanLoaiLan(180);
    // Bàn di chuột: sự kiện đầu nhỏ, sau đó (quán tính) có thể lớn - vẫn là bàn di.
    expect(pl(ev(3, { t: 0 }))).toBe('ban-di');
    expect(pl(ev(120, { t: 16, wheelDeltaY: -120 }))).toBe('ban-di');
    // Lặng > 180 ms: chuỗi mới - nấc con lăn.
    expect(pl(ev(100, { t: 500, wheelDeltaY: -120 }))).toBe('chuot');
    expect(pl(ev(100, { t: 560, wheelDeltaY: -120 }))).toBe('chuot');
    // Giữa chuỗi xuất hiện thành phần ngang -> thực ra là bàn di.
    expect(pl(ev(50, { t: 600, deltaX: 3 }))).toBe('ban-di');
    expect(pl(ev(-0.5, { t: 650, ctrlKey: true }))).toBe('chum');
    expect(pl(ev(100, { t: 2000, ctrlKey: true, wheelDeltaY: -120 }))).toBe('chum'); // Ctrl + con lăn = phóng
  });
});
