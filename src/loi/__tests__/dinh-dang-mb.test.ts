import { describe, expect, it } from 'vitest';
import { dinhDangMB, MB } from '../dinh-dang-mb';
import { nguonGame } from './nguon-game';

const so = (s: string) => s.split(' / ').map((x) => Number(x.replace(' MB', '').replace(',', '.')));

describe('G1 - dinhDangMB', () => {
  it('dấu phẩy thập phân, một chữ số lẻ', () => {
    expect(dinhDangMB(12.4 * MB, 21.7 * MB)).toBe('12,4 MB / 21,7 MB');
    expect(dinhDangMB(0, 0)).toBe('0,0 MB / 0,0 MB');
  });
  it('không bao giờ hiện đã tải > tổng; tổng tự nâng khi đếm vượt', () => {
    for (const [a, b] of [[5 * MB, 3 * MB], [21.75 * MB, 21.7 * MB], [123_456, 123_000], [MB - 1, MB - 5]]) {
      const [da, tong] = so(dinhDangMB(a, b));
      expect(da).toBeLessThanOrEqual(tong);
    }
  });
  it('đơn điệu: số đã tải hiện không lùi khi byte tăng', () => {
    let truoc = -1;
    for (let b = 0; b < 3 * MB; b += 37_000) { const [da] = so(dinhDangMB(b, 2 * MB)); expect(da).toBeGreaterThanOrEqual(truoc); truoc = da; }
  });
  it('âm / NaN-an toàn', () => { expect(dinhDangMB(-5, -1)).toBe('0,0 MB / 0,0 MB'); });
});

describe('G1 - poi.json dự phòng khớp D1 (tools/thu/dong-bo-poi.mjs)', () => {
  it('không còn tên lỗi thời', async () => {
    const { readFileSync } = await import('node:fs');
    const s = readFileSync('public/data/poi.json', 'utf8');
    expect(s).not.toContain('Chau Buru Son');
    expect(s).not.toContain('Vồ Ông Bướm');
    expect(s).toContain('Chùa Bửu Sơn');
  });
  it('bỏ câu nhắc bộ gõ (im lặng)', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/main.ts', 'tham-quan.html', 'src/loi/tu-dien-en.ts']) expect(readFileSync(f, 'utf8')).not.toContain('Bật bộ gõ tiếng Việt');
    expect(nguonGame()).not.toContain('nhacBoGo');
  });
});
