import { describe, expect, it } from 'vitest';
import { nguonStudio } from './nguon-studio';
import { readFileSync } from 'node:fs';
import { MENU_RIBBON, NHOM_RIBBON, NUT_NHANH, NUT_RIBBON, THE_RIBBON, chuTooltip, dieuKhienNhom, khoaPhim, nhomTheoThe, timLenh } from '../../studio/ribbon-ds';
import { BIEU_TUONG } from '../../studio/bieu-tuong';
import { KIEU_HT } from '../ha-tang-tuyen';
import { RONG_MAC_DINH } from '../the-gioi-patch';

// E1 (26/10/2026): ribbon World Editor. Nút nào cũng gọi một việc CÓ THẬT của `main.ts` (không mồ côi), mọi công cụ / bảng phụ
// đều có nút (không sót), một phím tắt chỉ một việc. Bấm thật ở `tools/thu/dot-e1.mjs`.
const main = nguonStudio();
const html = readFileSync('studio.html', 'utf8');
const congCu = /type CongCu = ([^;]+);/.exec(main)![1].match(/'([a-z-]+)'/g)!.map((x) => x.slice(1, -1));
const phimCc = Object.fromEntries([...(/const congCu: Record<string, CongCu> = \{([^}]+)\}/.exec(main)![1].matchAll(/'?(\w)'?: '([a-z-]+)'/g))].map((m) => [m[2], m[1]]));
const bangMain = [...(/const bang: Record<string, string> = \{([^}]+)\}/.exec(main)![1].matchAll(/: '([a-z-]+)'/g))].map((m) => m[1]);
const bangHtml = [...html.matchAll(/data-bang="([a-z-]+)"/g)].map((m) => m[1]);

describe('E1 - ribbon World Editor', () => {
  it('mã nút không trùng; thẻ nào cũng có nút; nút nào cũng thuộc thẻ có thật', () => {
    expect(new Set(NUT_RIBBON.map((b) => b.ma)).size).toBe(NUT_RIBBON.length);
    for (const t of THE_RIBBON) expect(nhomTheoThe(t.ma).length, t.ma).toBeGreaterThan(0);
    const the = new Set(THE_RIBBON.map((t) => t.ma));
    for (const b of NUT_RIBBON) expect(the.has(b.the), b.ma).toBe(true);
  });
  it('không mồ côi: công cụ / bảng / lệnh trỏ tới thứ có trong main.ts', () => {
    for (const b of NUT_RIBBON) {
      if ('cc' in b.lam) expect(congCu, b.ma).toContain(b.lam.cc);
      if ('bang' in b.lam) expect(bangHtml, b.ma).toContain(b.lam.bang);
      if ('lenh' in b.lam) expect(main, b.ma).toContain(`'${b.lam.lenh}'`);
    }
  });
  it('không sót: mọi công cụ và mọi bảng phụ đều có nút ribbon', () => {
    const cc = new Set(NUT_RIBBON.flatMap((b) => ('cc' in b.lam ? [b.lam.cc] : [])));
    for (const c of congCu) expect(cc.has(c), c).toBe(true);
    const bang = new Set(NUT_RIBBON.flatMap((b) => ('bang' in b.lam ? [b.lam.bang] : [])));
    for (const x of new Set([...bangMain, ...bangHtml])) expect(bang.has(x), x).toBe(true);
  });
  it('một phím tắt chỉ một việc TRONG MỖI NGỮ CẢNH; phím ghi trên nút công cụ khớp bảng phím của main.ts', () => {
    const viec = new Map<string, string>();
    for (const b of NUT_RIBBON) {
      const k0 = khoaPhim(b.lam) ?? ('cc' in b.lam ? phimCc[b.lam.cc] : null) ?? (('bang' in b.lam || b.ngu) && b.phimTat ? b.phimTat.toLowerCase() : null);
      if (!k0) continue;
      const k = `${b.ngu ?? 'chung'}|${k0}`;
      const v = JSON.stringify(b.lam);
      expect(viec.get(k) ?? v, `${b.ma}: phím ${k}`).toBe(v);
      viec.set(k, v);
    }
    for (const b of NUT_RIBBON) if ('cc' in b.lam && b.phimTat) expect(b.phimTat.toLowerCase(), b.ma).toBe(phimCc[b.lam.cc]);
  });
  it('E2b: nhóm Thành phần - phím 1 / 2 / 3 ngữ cảnh riêng, khớp PHIM_TP của main.ts, xét TRƯỚC phím công cụ', () => {
    const phimTp = Object.fromEntries([...(/const PHIM_TP: Record<string, BD\.CheDoTP> = \{([^}]+)\}/.exec(main)![1].matchAll(/'?(\w)'?: '([a-z-]+)'/g))].map((m) => [m[2], m[1]]));
    const tp = NUT_RIBBON.filter((b) => b.ngu === 'thanh-phan');
    expect(tp.map((b) => b.ma)).toEqual(['tp-dinh', 'tp-canh', 'tp-mat', 'tp-chen', 'tp-xoa']);
    for (const b of tp) {
      expect(b.the, b.ma).toBe('sua');
      if (b.phimTat) expect(b.phimTat, b.ma).toBe(phimTp[(b.lam as { lenh: string }).lenh.slice(3)]);
    }
    // Ngữ cảnh: phím Thành phần chỉ khi công cụ Chọn + một hình; phải đứng TRƯỚC bảng phím công cụ.
    const iTp = main.indexOf('if (PHIM_TP[k] && coTP())'); const iCc = main.indexOf('if (congCu[k]) {');
    expect(iTp).toBeGreaterThan(0);
    expect(iTp).toBeLessThan(iCc);
  });
  it('tooltip ghép phím, theo phím người dùng đã đổi', () => {
    const duong = NUT_RIBBON.find((b) => b.ma === 'duong')!;
    expect(chuTooltip(duong)).toBe('Đường mới (2)');
    expect(chuTooltip(duong, (g) => (g === '2' ? 'j' : g))).toBe('Đường mới (J)');
    expect(chuTooltip(NUT_RIBBON.find((b) => b.ma === 'lam-lai')!)).toBe('Làm lại (Ctrl+Shift+Z)');
  });
  it('studio.html: ribbon thay dải công cụ cũ, giữ nút hoàn tác / xuất bản có id', () => {
    expect(html).toMatch(/<div class="ribbon" id="cong-cu"><\/div>/);
    expect(html).not.toContain('data-cc=');
    for (const id of ['hoan-tac', 'lam-lai', 'nut-xuat-ban', 'so-thay-doi']) expect(html).toContain(`id="${id}"`);
    expect(main).toContain("dungRibbon(hoi('#cong-cu')");
  });
});

// E1b (27/10/2026): ribbon kiểu Office - menu / nút tách không rỗng, biểu tượng có thật, thẻ ngữ cảnh chỉ là lối tắt, tìm lệnh.
const lopMain = /const lop = \{([^}]+)\}/.exec(main)![1].match(/(\w+):/g)!.map((x) => x.slice(0, -1));
const khoiMain = [...main.matchAll(/tao\('details', \{ lop: '([a-z-]+)'/g)].map((m) => m[1]);
describe('E1b - ribbon kiểu Office', () => {
  it('menu / nút tách: mã không trùng, không rỗng (>= 2 mục), cùng thẻ + nhóm với mục, mặc định của nút tách là một mục', () => {
    expect(new Set(MENU_RIBBON.map((m) => m.ma)).size).toBe(MENU_RIBBON.length);
    for (const m of MENU_RIBBON) {
      const muc = NUT_RIBBON.filter((b) => b.trong === m.ma);
      expect(muc.length, m.ma).toBeGreaterThanOrEqual(2);
      for (const b of muc) expect([b.the, b.nhom], b.ma).toEqual([m.the, m.nhom]);
      if (m.kieu === 'tach') expect(muc.map((b) => b.ma), m.ma).toContain(m.macDinh);
    }
    for (const b of NUT_RIBBON) if (b.trong) expect(MENU_RIBBON.some((m) => m.ma === b.trong), b.ma).toBe(true);
  });
  it('biểu tượng: mọi điều khiển đứng riêng + menu có biểu tượng, khóa có trong BIEU_TUONG', () => {
    for (const b of NUT_RIBBON) {
      if (!b.trong) expect(b.bieuTuong, b.ma).toBeTruthy();
      if (b.bieuTuong) expect(BIEU_TUONG[b.bieuTuong], `${b.ma}: ${b.bieuTuong}`).toBeTruthy();
    }
    for (const m of MENU_RIBBON) expect(BIEU_TUONG[m.bieuTuong], m.ma).toBeTruthy();
  });
  it('thẻ Sửa gom 25+ nút còn <= 14 điều khiển; thẻ Tệp là Backstage đủ mục', () => {
    const sua = nhomTheoThe('sua').flatMap((g) => dieuKhienNhom(g.nut));
    expect(nhomTheoThe('sua').flatMap((g) => g.nut).length).toBeGreaterThanOrEqual(25);
    expect(sua.length).toBeLessThanOrEqual(14);
    const tep = NUT_RIBBON.filter((b) => b.the === 'tep').map((b) => b.nhan);
    for (const x of ['Mở / Nhập', 'Xuất', 'Xuất bản', 'Phiên bản', 'Lịch sử', 'Phím tắt', 'Ranh giới ấp', 'Về Quản trị']) expect(tep).toContain(x);
  });
  it('tùy chọn vẽ / lớp / khối trỏ tới thứ có thật', () => {
    for (const b of NUT_RIBBON) {
      const h = b.lam;
      if ('tuy' in h && h.tuy === 'cap') expect(Object.keys(RONG_MAC_DINH), b.ma).toContain(h.gt);
      if ('tuy' in h && h.tuy === 'kieuHt') expect(KIEU_HT as readonly string[], b.ma).toContain(h.gt);
      if ('lop' in h) expect(lopMain, b.ma).toContain(h.lop);
    }
    for (const [k, v] of Object.entries(NHOM_RIBBON)) {
      const the = k.slice(0, k.indexOf('/')); const nhom = k.slice(k.indexOf('/') + 1);
      expect(nhomTheoThe(the as never).map((g) => g.nhom), k).toContain(nhom);
      if (v.hop && 'khoi' in v.hop) expect(khoiMain, k).toContain(v.hop.khoi);
      if (v.hop && 'bang' in v.hop) expect(bangHtml, k).toContain(v.hop.bang);
    }
    for (const ma of NUT_NHANH) expect(NUT_RIBBON.some((b) => b.ma === ma), ma).toBe(true);
    expect(main).toContain("else if ('tuy' in h)");
    expect(main).toContain('ribbon.datNguCanh(khi)');
  });
  it('thẻ ngữ cảnh: có điều kiện hiện, nút là LỐI TẮT của việc đã có ở thẻ thường (trừ tới ô Tầng / Mái)', () => {
    const thuong = new Set(NUT_RIBBON.filter((b) => !THE_RIBBON.find((t) => t.ma === b.the)?.ngu).map((b) => JSON.stringify(b.lam)));
    const ngu = THE_RIBBON.filter((t) => t.ngu);
    expect(ngu.map((t) => t.ngu).sort()).toEqual(['mo-hinh', 'nha', 'thanh-phan']);
    for (const t of ngu) for (const b of NUT_RIBBON.filter((x) => x.the === t.ma)) if (!('truong' in b.lam)) expect(thuong.has(JSON.stringify(b.lam)), b.ma).toBe(true);
  });
  it('tìm lệnh: không dấu, nhãn trước mô tả, bỏ thẻ ngữ cảnh đang ẩn', () => {
    expect(timLenh('lat').slice(0, 3).map((b) => b.ma)).toEqual(['lat-dong-tay', 'lat-bac-nam', 'lat-duong']);
    expect(timLenh('cau be').map((b) => b.ma)).toContain('ht-cau-be-tong');
    expect(timLenh('dinh', () => false).length).toBe(0);
    expect(timLenh('dinh', (t) => t !== 'ng-tp').some((b) => b.the === 'ng-tp')).toBe(false);
    expect(timLenh('   ')).toEqual([]);
  });
});

