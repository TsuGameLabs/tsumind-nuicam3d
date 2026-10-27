import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BIEU_TUONG, BT_NUT_CO_SAN } from '../../studio/bieu-tuong';
import { NUT_RIBBON } from '../../studio/ribbon-ds';
import { NHAN_CONG_CU, chuBatLuoi, chuCheDo } from '../thanh-trang-thai';

// X3 (27/10/2026): biểu tượng cho nút có sẵn của studio.html, thanh trạng thái (chế độ + bắt lưới), bảng thuộc tính bên phải.
const html = readFileSync('studio.html', 'utf8');
const css = readFileSync('src/studio/studio.css', 'utf8');
const chung = readFileSync('src/studio/chung.ts', 'utf8');

describe('X3 - World Editor giao diện', () => {
  it('biểu tượng nút có sẵn: khóa có trong studio.html (data-bang / id), giá trị có trong BIEU_TUONG', () => {
    for (const [k, v] of Object.entries(BT_NUT_CO_SAN)) {
      expect(html.includes(`data-bang="${k}"`) || html.includes(`id="${k}"`), k).toBe(true);
      expect(BIEU_TUONG[v], `${k} -> ${v}`).toBeTruthy();
    }
    // Mọi nút bảng phụ ở dải dọc đều có biểu tượng (không sót nút chữ lẻ loi).
    for (const m of html.matchAll(/data-bang="([a-z-]+)"/g)) expect(BT_NUT_CO_SAN[m[1]], m[1]).toBeTruthy();
    // Nút đổi chữ theo trạng thái không được gắn biểu tượng (textContent sẽ xóa).
    for (const k of ['che-do-nhin', 'la-ban', 'nut-chu-de']) expect(BT_NUT_CO_SAN[k], k).toBeUndefined();
  });
  it('biểu tượng ribbon: mọi nút có bieuTuong trỏ khóa có thật', () => {
    for (const b of NUT_RIBBON) if (b.bieuTuong) expect(BIEU_TUONG[b.bieuTuong], b.ma).toBeTruthy();
  });
  it('chế độ: đủ nhãn cho mọi công cụ của studio; ghép công cụ + thành phần + số chọn', () => {
    const cc = /export type CongCu = ([^;]+);/.exec(chung)![1].match(/'([a-z-]+)'/g)!.map((x) => x.slice(1, -1));
    for (const c of cc) expect(NHAN_CONG_CU[c], c).toBeTruthy();
    expect(chuCheDo('chon', null, 0)).toBe('Chọn');
    expect(chuCheDo('chon', 'dinh', 1)).toBe('Chọn · Thành phần: Đỉnh · 1 đối tượng');
    expect(chuCheDo('duong', null, 3)).toBe('Đường · 3 đối tượng');
    expect(chuCheDo('la', null, 0)).toBe('la');
  });
  it('bắt lưới: chữ + tooltip có phím X', () => {
    expect(chuBatLuoi(true).chu).toBe('Bắt lưới: BẬT');
    expect(chuBatLuoi(false).chu).toBe('Bắt lưới: tắt');
    expect(chuBatLuoi(true).mo).toContain('phím X');
  });
  it('bảng thuộc tính bên PHẢI ở máy rộng, giữ id cho module + bài thử', () => {
    expect(html).toContain('<aside id="trai" aria-label="Bảng thuộc tính">');
    expect(html).toContain('id="bang-trai"');
    expect(css).toMatch(/@media \(min-width: 901px\) \{\s*#khung \{ order: 1; \}\s*#phai \{ order: 2; \}\s*#trai \{ order: 3;/);
  });
});
