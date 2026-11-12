/** Phiếu 20261112-01 bước 5: tên miền một nguồn (`src/loi/ten-mien.ts`), chạy song song hai thế hệ, chỗ giữ trong tệp tĩnh. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHO_GIU, DU_AN_DANG_PHUC_VU, DU_AN_PAGES, GOC_CU, GOC_STUDIO, GOC_TRO_CHOI, NGUON_NHUNG_NGOAI, gocTroChoiCho, laNguonTroChoi, thayChoGiu, XEM_TRUOC_STUDIO } from '../ten-mien';
import { NGUON_NHUNG, cho3dTheoNguon } from '../nhung';
import { dsNguon, nguonHopLe } from '../bao-ve-studio';

describe('tên miền một nguồn', () => {
  it('gốc tsudev là gốc chính, tên miền cũ chỉ chuyển tiếp', () => {
    expect(GOC_TRO_CHOI).toBe('https://ban-do-3d.tsudev.com');
    expect(GOC_STUDIO).toBe('https://studio-ban-do-3d.tsudev.com');
    for (const o of [GOC_TRO_CHOI, GOC_CU.troChoi, 'https://a1b2.tsudev-ban-do-3d.pages.dev', 'http://localhost:3010']) expect(laNguonTroChoi(o), o).toBe(true);
    for (const o of [null, '', 'https://ban-do-3d.tsudev.com.evil.vn', 'https://evil.pages.dev', GOC_STUDIO]) expect(laNguonTroChoi(o), String(o)).toBe(false);
  });
  it('liên kết cùng thế hệ: studio cũ -> trò chơi cũ, còn lại -> mới', () => {
    expect(gocTroChoiCho(GOC_CU.studio)).toBe(GOC_CU.troChoi);
    expect(gocTroChoiCho(GOC_STUDIO)).toBe(GOC_TRO_CHOI);
    expect(gocTroChoiCho('https://x.tsudev-ban-do-3d-studio.pages.dev')).toBe(GOC_TRO_CHOI);
  });
  it('studio + nhúng nhận cả hai thế hệ; khách ngoài chỉ 2D', () => {
    const ds = dsNguon(undefined);
    expect(nguonHopLe(GOC_STUDIO, ds) && nguonHopLe(GOC_CU.studio, ds)).toBe(true);
    expect(XEM_TRUOC_STUDIO.test('https://abc.tsudev-ban-do-3d-studio.pages.dev')).toBe(true);
    for (const k of NGUON_NHUNG_NGOAI) { expect(NGUON_NHUNG).toContain(k); expect(cho3dTheoNguon(true, k, false)).toBe(false); }
    expect(cho3dTheoNguon(true, GOC_STUDIO, false)).toBe(true);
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
