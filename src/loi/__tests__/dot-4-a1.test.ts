/** Đợt 4, Phase A1: bàn phím chống bộ gõ tiếng Việt, "Đậm" -> "Ú", Cài đặt dạng thẻ. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BoGiuPhim, doBoGo, maPhim } from '../ban-phim';
import { NHAN_DANG } from '../nhan-vat';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

// Sự kiện kiểu Unikey: gói ký tự (VK_PACKET), không có `code`, keyCode 231.
const goi = (key: string) => ({ code: '', key, keyCode: 231 });
const that = (code: string, key = '') => ({ code, key, keyCode: 0 });

describe('maPhim - suy phím vật lý qua bộ gõ', () => {
  it('code thật thắng, kể cả khi key là Process (bộ gõ TSF của Windows)', () => {
    expect(maPhim({ code: 'KeyW', key: 'Process', keyCode: 229 })).toBe('KeyW');
    expect(maPhim(that('Space', ' '))).toBe('Space');
  });
  it('Telex: ư/ơ/ă -> W, đ -> D, dấu thanh -> phím dấu, dấu mũ -> nguyên âm', () => {
    expect(maPhim(goi('ư'))).toBe('KeyW');
    expect(maPhim(goi('Ư'))).toBe('KeyW');
    expect(maPhim(goi('ă'))).toBe('KeyW');
    expect(maPhim(goi('đ'))).toBe('KeyD');
    expect(maPhim(goi('á'))).toBe('KeyS');
    expect(maPhim(goi('ấ'))).toBe('KeyS'); // dấu thanh là phím bấm cuối, thắng dấu mũ
    expect(maPhim(goi('à'))).toBe('KeyF');
    expect(maPhim(goi('ả'))).toBe('KeyR');
    expect(maPhim(goi('ã'))).toBe('KeyX');
    expect(maPhim(goi('ạ'))).toBe('KeyJ');
    expect(maPhim(goi('â'))).toBe('KeyA');
    expect(maPhim(goi('w'))).toBe('KeyW');
  });
  it('không đoán bừa: keyCode 229 / 231 không ký tự -> bỏ qua; keyCode chữ cái -> phím đó', () => {
    expect(maPhim({ code: '', key: 'Process', keyCode: 229 })).toBeNull();
    expect(maPhim({ code: '', key: 'Unidentified', keyCode: 231 })).toBeNull();
    expect(maPhim({ code: '', key: 'Unidentified', keyCode: 87 })).toBe('KeyW');
    expect(maPhim({ code: 'Unidentified', key: '', keyCode: 37 })).toBe('ArrowLeft');
  });
  it('doBoGo chỉ đúng với sự kiện không có code thật', () => {
    expect(doBoGo(goi('ư'))).toBe(true);
    expect(doBoGo(that('KeyW'))).toBe(false);
  });
});

describe('BoGiuPhim - giữ phím liên tục', () => {
  it('giữ W khi bật Telex: chuỗi gói ư (mỗi gói keydown + keyup giả), nghỉ 500 ms sau gói đầu - phím không bao giờ nhả giữa chừng', () => {
    const b = new BoGiuPhim();
    const lo: number[] = [];
    const nhap = (t: number) => { b.nhan(goi('ư'), t); b.nha(goi('ư'), t + 1); };
    nhap(0);
    for (let t = 500; t <= 2000; t += 33) nhap(t);
    for (let t = 0; t <= 2000; t += 5) { b.nhip(t); if (!b.co('KeyW')) lo.push(t); }
    expect(lo).toEqual([]);
    // Thả tay: nhả trong vòng 140 ms sau gói cuối.
    b.nhip(2000 + 140);
    expect(b.co('KeyW')).toBe(false);
  });
  it('phím thật: keyup giả chèn giữa chuỗi lặp không làm đứt; keyup thật nhả sau 40 ms', () => {
    const b = new BoGiuPhim();
    b.nhan(that('KeyW'), 0);
    b.nha(that('KeyW'), 100);
    b.nhan(that('KeyW'), 110); // keydown lặp tới ngay sau keyup giả
    b.nhip(200);
    expect(b.co('KeyW')).toBe(true);
    b.nha(that('KeyW'), 300);
    b.nhip(339);
    expect(b.co('KeyW')).toBe(true);
    b.nhip(340);
    expect(b.co('KeyW')).toBe(false);
  });
  it('"bấm mới" chỉ một lần cho cả chuỗi gói lặp - phím bật / tắt không nhảy liên tục', () => {
    const b = new BoGiuPhim();
    const moi = [0, 500, 533, 566].map((t) => b.nhan(goi('x'), t).moi);
    expect(moi).toEqual([true, false, false, false]);
    b.nhip(566 + 140);
    expect(b.nhan(goi('x'), 1000).moi).toBe(true);
  });
  it('phím thật bấm liên tiếp thật nhanh (nhả rồi bấm lại trong 40 ms) vẫn là nhiều lần bấm', () => {
    const b = new BoGiuPhim();
    const moi: boolean[] = [];
    for (let i = 0; i < 3; i += 1) { moi.push(b.nhan(that('KeyX'), i * 10).moi); b.nha(that('KeyX'), i * 10 + 2); }
    expect(moi).toEqual([true, true, true]);
    // keydown lặp của hệ điều hành (không có keyup giữa chừng) thì không phải lần mới.
    const c = new BoGiuPhim();
    expect([c.nhan(that('KeyV'), 0).moi, c.nhan(that('KeyV'), 500).moi]).toEqual([true, false]);
  });
  it('giữ A rồi bấm S trong Telex (bộ gõ đổi thành "á"): cả A lẫn S đều đang giữ', () => {
    const b = new BoGiuPhim();
    b.nhan(that('KeyA'), 0);
    b.nhan(goi('á'), 200);
    b.nhip(300);
    expect(b.co('KeyA', 'KeyS')).toBe(true);
    expect(b.co('KeyA') && b.co('KeyS')).toBe(true);
  });
  it('xoaHet nhả tất cả (mất tiêu điểm / ẩn thẻ)', () => {
    const b = new BoGiuPhim();
    b.nhan(that('KeyW'), 0); b.nhan(goi('đ'), 0);
    b.xoaHet();
    expect(b.co('KeyW', 'KeyD')).toBe(false);
    expect(b.hanGanNhat()).toBe(Infinity);
  });
});

describe('Dáng người và Cài đặt dạng thẻ', () => {
  it('"Đậm" đổi thành "Ú" ở mọi nơi, có bản dịch', () => {
    expect(NHAN_DANG.dam).toBe('Ú');
    expect(TU_DIEN_EN['Ú']).toBeTruthy();
    for (const f of ['src/loi/nhan-vat.ts', 'src/loi/ngon-ngu.ts', 'tham-quan.html', 'src/main.ts']) expect(readFileSync(f, 'utf8')).not.toContain('Đậm');
  });
  // Đợt 5 P6: thẻ "Nút cảm ứng" gộp vào thẻ "Điều khiển" (người dùng 17/10) - còn 8 thẻ.
  it('8 thẻ: mỗi thẻ trỏ đúng một bảng, chỉ bảng đầu hiện, đúng vai trò ARIA', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    const the = [...html.matchAll(/<button type="button" role="tab" id="(cd-the-[a-z-]+)" aria-controls="(cd-o-[a-z-]+)" aria-selected="(true|false)"/g)];
    expect(the).toHaveLength(8);
    expect(the.filter((m) => m[3] === 'true')).toHaveLength(1);
    for (const [, id, bang] of the) {
      const o = html.match(new RegExp(`<section role="tabpanel" id="${bang}" aria-labelledby="${id}"( hidden)?>`));
      expect(o, bang).toBeTruthy();
    }
    expect(html).toContain('role="tablist" aria-orientation="vertical"');
    // Mọi ô cài đặt cũ vẫn còn (main.ts đọc theo id).
    for (const id of ['chon-muc', 'hien-so-do', 'tu-xoay', 'kieu-lai', 'gio', 'thoi-tiet', 'am-thanh', 'nhac-nen', 'am-hieu-ung', 'am-nhac', 'khung-anh', 'ngon-ngu', 'mo-huong-dan', 'thoat-ket', 'chep-vi-tri', 'xoa-du-lieu', 'dong-cai-dat']) {
      expect(html, id).toContain(`id="${id}"`);
    }
  });
  it('mã nguồn: phím tắt đi qua bộ chuẩn hóa (không đọc e.code trực tiếp), có nhả khi ẩn thẻ', () => {
    const main = nguonGame();
    const dk = readFileSync('src/dieu-khien/dieu-khien.ts', 'utf8');
    expect(main).not.toMatch(/e\.code === 'Key/);
    expect(dk).toContain("addEventListener('visibilitychange'");
    expect(dk).not.toMatch(/phim\.add\(e\.code\)/);
  });
});
