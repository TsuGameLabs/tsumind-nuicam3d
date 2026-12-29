/** Phiếu 20261112-01 bước 5: tên miền một nguồn (`src/loi/ten-mien.ts`), chạy song song hai thế hệ, chỗ giữ trong tệp tĩnh. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHO_GIU, DU_AN_DANG_PHUC_VU, DU_AN_PAGES, GOC_CU, GOC_STUDIO, GOC_TRO_CHOI, NGUON_NHUNG_NGOAI, PHONG_WSS, laNguonTroChoi, thayChoGiu, XEM_TRUOC_STUDIO } from '../ten-mien';
import { NGUON_NHUNG, cho3dTheoNguon } from '../nhung';
import { dsNguon, nguonHopLe } from '../bao-ve-studio';

describe('tên miền một nguồn', () => {
  it('gốc là tsumind.com; origin tsudev còn được nhận, nguồn lạ và hệ thống cũ bị từ chối', () => {
    expect(GOC_TRO_CHOI).toBe('https://nuicam3d.tsumind.com');
    expect(GOC_STUDIO).toBe('https://studio-nuicam3d.tsumind.com');
    for (const o of [GOC_TRO_CHOI, GOC_CU.troChoi, 'https://a1b2.tsudev-nuicam3d.pages.dev', 'http://localhost:3010']) expect(laNguonTroChoi(o), o).toBe(true);
    for (const o of [null, '', 'https://nuicam3d.tsumind.com.evil.vn', 'https://evil.pages.dev', GOC_STUDIO, GOC_CU.studio, 'https://nuicam3d.tsudev.com.evil.vn', 'https://3d.xanui' + 'cam.vn', 'https://x.ub' + 'nd-3d.pages.dev']) expect(laNguonTroChoi(o), String(o)).toBe(false);
  });
  it('studio + nhúng nhận gốc tsumind + tsudev; khách ngoài chỉ 2D', () => {
    const ds = dsNguon(undefined);
    for (const o of [GOC_STUDIO, GOC_CU.studio]) expect(nguonHopLe(o, ds), o).toBe(true);
    expect(XEM_TRUOC_STUDIO.test('https://abc.tsudev-nuicam3d-studio.pages.dev')).toBe(true);
    expect(NGUON_NHUNG_NGOAI).toEqual([]); // chủ project 12/11/2026: không khách nhúng ngoài
    expect(NGUON_NHUNG).toEqual([GOC_STUDIO, GOC_CU.studio]);
    expect(thayChoGiu(readFileSync('public/_headers', 'utf8'))).toContain(`frame-ancestors ${GOC_STUDIO} ${GOC_CU.studio};`);
    expect(cho3dTheoNguon(true, GOC_STUDIO, false)).toBe(true);
  });
  it('Worker phòng khai đủ tên miền mới + cũ (deploy gỡ tên nào không khai); trang chỉ sinh tên mới', () => {
    const toml = readFileSync('workers/phong/wrangler.toml', 'utf8').split('\n').filter((d) => !d.trim().startsWith('#')).join('\n');
    const ds = [...toml.matchAll(/pattern = "([^"]+)", custom_domain = true/g)].map((m) => m[1]);
    expect(ds).toEqual([PHONG_WSS.replace('wss://', ''), 'phong-nuicam3d.tsudev.com']);
    for (const g of [GOC_TRO_CHOI, GOC_STUDIO, PHONG_WSS]) expect(g).toMatch(/nuicam3d\.tsumind\.com$/);
  });
  it('project đang phục vụ nằm trong danh sách; wrangler.toml khớp', () => {
    expect(DU_AN_PAGES.troChoi).toContain(DU_AN_DANG_PHUC_VU.troChoi);
    expect(DU_AN_PAGES.studio).toContain(DU_AN_DANG_PHUC_VU.studio);
    expect(readFileSync('wrangler.toml', 'utf8')).toMatch(new RegExp(`^name = "${DU_AN_DANG_PHUC_VU.troChoi}"$`, 'm'));
    expect(readFileSync('studio-pages/wrangler.toml', 'utf8')).toMatch(new RegExp(`^name = "${DU_AN_DANG_PHUC_VU.studio}"$`, 'm'));
  });
  it('chỗ giữ trong _headers + HTML: thay hết, CSP nhận đủ nguồn; chỗ giữ lạ là lỗi', () => {
    for (const tep of ['public/_headers', 'studio-pages/_headers', 'index.html', 'tham-quan.html', 'nhung.html']) {
      const ra = thayChoGiu(readFileSync(tep, 'utf8'));
      expect(ra, tep).not.toMatch(/__(GOC|PHONG|KHUNG|NGUON)_[A-Z_]*__/);
    }
    const h = thayChoGiu(readFileSync('public/_headers', 'utf8'));
    expect(h).toContain(`frame-ancestors ${CHO_GIU.__KHUNG_NHUNG__};`);
    expect(h).toContain(`connect-src 'self' blob: ${CHO_GIU.__PHONG_WSS__};`);
    expect(thayChoGiu(readFileSync('studio-pages/_headers', 'utf8'))).toContain(`frame-src ${GOC_TRO_CHOI} ${GOC_CU.troChoi};`);
    expect(thayChoGiu(readFileSync('index.html', 'utf8'))).toContain(`<link rel="canonical" href="${GOC_TRO_CHOI}/" />`);
    expect(() => thayChoGiu('x __GOC_LA__ y')).toThrow();
  });
});
