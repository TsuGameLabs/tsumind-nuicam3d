import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { NUT_RIBBON, THE_RIBBON, chuTooltip, khoaPhim, nhomTheoThe } from '../../studio/ribbon-ds';

// E1 (26/10/2026): ribbon World Editor. Nút nào cũng gọi một việc CÓ THẬT của `main.ts` (không mồ côi), mọi công cụ / bảng phụ
// đều có nút (không sót), một phím tắt chỉ một việc. Bấm thật ở `tools/thu/dot-e1.mjs`.
const main = readFileSync('src/studio/main.ts', 'utf8');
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
