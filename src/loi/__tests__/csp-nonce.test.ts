/** 23/10/2026 (sau Q1): nonce CSP cho script Cloudflare chèn (Bot Fight Mode / JavaScript Detections) - không nới CSP. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { canNonce, taoNonce, themNonce } from '../csp-nonce';
import { BAY_TUYEN_PAGES } from '../tuyen-bay';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as trungGianTroChoi } from '../../../functions/_middleware.js';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as trungGianStudio } from '../../../studio-pages/functions/_middleware.js';

const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'";
const cspCua = (tep: string, luat = '/*') => {
  const s = readFileSync(tep, 'utf8');
  const i = s.split('\n').findIndex((d) => d === luat);
  return s.split('\n').slice(i + 1).find((d) => d.includes('Content-Security-Policy:'))!.split('Content-Security-Policy:')[1].trim();
};

describe('nonce CSP', () => {
  it('chỉ thêm nonce vào script-src, giữ nguyên các chỉ thị khác; KHÔNG unsafe-inline / unsafe-eval', () => {
    const r = themNonce(CSP, 'AAAAAAAAAAAAAAAAAAAAAA==');
    expect(r).toBe("default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'nonce-AAAAAAAAAAAAAAAAAAAAAA=='; style-src 'self' 'unsafe-inline'; object-src 'none'");
    expect(r).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    // CSP thật của trò chơi / nhúng / studio.
    for (const [tep, luat] of [['public/_headers', '/*'], ['public/_headers', '/nhung'], ['studio-pages/_headers', '/*']]) {
      const c = cspCua(tep, luat);
      const m = themNonce(c, taoNonce());
      expect(m, `${tep} ${luat}`).toMatch(/script-src 'self' 'wasm-unsafe-eval' 'nonce-[A-Za-z0-9+/]{22}=='/);
      expect(m.replace(/ 'nonce-[^']+'/, '')).toBe(c.replace(/;\s*/g, '; ').replace(/;\s*$/, ''));
    }
  });
  it('nonce sai dạng / đã có nonce / không có script-src -> giữ nguyên; nonce 128 bit mỗi lần khác', () => {
    expect(themNonce(CSP, "x' 'unsafe-inline")).toBe(CSP);
    expect(themNonce(CSP, 'ngan')).toBe(CSP);
    const mot = themNonce(CSP, 'AAAAAAAAAAAAAAAAAAAAAA==');
    expect(themNonce(mot, 'BBBBBBBBBBBBBBBBBBBBBB==')).toBe(mot);
    expect(themNonce("default-src 'self'", 'AAAAAAAAAAAAAAAAAAAAAA==')).toBe("default-src 'self'");
    const ds = new Set(Array.from({ length: 50 }, taoNonce));
    expect(ds.size).toBe(50);
    for (const n of ds) expect(atob(n)).toHaveLength(16);
    expect(canNonce('text/html; charset=utf-8', CSP)).toBe(true);
    expect(canNonce('application/json', CSP)).toBe(false);
    expect(canNonce('text/html', null)).toBe(false);
  });
  it('middleware trò chơi + studio: HTML có CSP -> nonce mới mỗi lượt, giữ tiêu đề khác + thân + mã; JSON / không CSP trả NGUYÊN', async () => {
    const request = new Request('https://studio-nuicam3d.tsumind.com/');
    for (const tg0 of [trungGianTroChoi, trungGianStudio]) {
      const tg = (o: { next: (r?: Request) => Promise<Response> }) => tg0({ request, ...o });
      const html = () => new Response('<p>x</p>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP, 'strict-transport-security': 'max-age=1', 'x-frame-options': 'DENY' } });
      const a = await tg({ next: async () => html() });
      const b = await tg({ next: async () => html() });
      const na = /'nonce-([^']+)'/.exec(a.headers.get('content-security-policy'))![1];
      const nb = /'nonce-([^']+)'/.exec(b.headers.get('content-security-policy'))![1];
      expect(na).not.toBe(nb);
      expect(a.headers.get('strict-transport-security')).toBe('max-age=1');
      expect(a.headers.get('x-frame-options')).toBe('DENY');
      expect(await a.text()).toBe('<p>x</p>');
      const goc = new Response('{}', { status: 404, headers: { 'content-type': 'application/json', 'content-security-policy': CSP } });
      expect(await tg({ next: async () => goc })).toBe(goc);
      const khong = new Response('<p/>', { headers: { 'content-type': 'text/html' } });
      expect(await tg({ next: async () => khong })).toBe(khong);
    }
  });
  it('X2 middleware studio: đường thẻ quản trị -> phục vụ tệp `/` (quan-tri.html) + nonce; đường khác giữ nguyên', async () => {
    const goi: string[] = [];
    const next = async (r?: Request) => { goi.push(r ? new URL(r.url).pathname : '-'); return new Response('<p>qt</p>', { headers: { 'content-type': 'text/html', 'content-security-policy': CSP } }); };
    for (const d of ['/an-ninh', '/an-ninh/chan-ip', '/nguoi-choi', '/', '/studio', '/api/studio/toi', '/an-ninh/la']) {
      const r = await trungGianStudio({ request: new Request(`https://studio-nuicam3d.tsumind.com${d}`), next });
      expect(r.headers.get('content-security-policy')).toMatch(/'nonce-/);
    }
    expect(goi).toEqual(['/', '/', '/', '-', '-', '-', '-']);
  });
  it('_routes.json: Function chỉ chạy ở /api/* + đúng các trang HTML + tuyến bẫy SEC5 (không ở assets / models / data)', () => {
    const kiem = (tep: string, html: string[]) => {
      const r = JSON.parse(readFileSync(tep, 'utf8')) as { version: number; include: string[]; exclude: string[] };
      expect(r.version).toBe(1);
      expect(r.include).toContain('/api/*');
      for (const h of html) expect(r.include, `${tep} ${h}`).toEqual(expect.arrayContaining(h === 'index' ? ['/', '/index.html'] : [`/${h}`, `/${h}.html`]));
      // SEC5: trang trò chơi thêm tuyến BẪY (`/wp-admin/*`...) - ĐÚNG danh sách của `src/loi/tuyen-bay.ts`, không hơn.
      const sao = tep === 'public/_routes.json' ? ['/api/*', ...BAY_TUYEN_PAGES.filter((x) => x.includes('*'))] : ['/api/*'];
      expect(r.include.filter((x) => x.includes('*'))).toEqual(sao);
      // Tệp TĨNH không bao giờ được gọi Function (hạn mức 100.000 lượt / ngày của gói free).
      for (const tinh of ['/assets', '/models', '/data', '/basis', '/sw.js']) {
        expect(r.include.some((x) => (x.endsWith('/*') ? tinh.startsWith(x.slice(0, -1)) : x === tinh)), `${tep} ${tinh}`).toBe(false);
      }
      expect(r.include.length).toBeLessThanOrEqual(100);
    };
    kiem('public/_routes.json', ['tham-quan', 'nhung', 'index']);
    kiem('studio-pages/_routes.json', ['quan-tri', 'studio', 'ranh-gioi', 'tham-quan', 'index']);
    expect(readFileSync('vite.studio.config.ts', 'utf8')).toContain("copyFileSync(resolve(__dirname, 'studio-pages/_routes.json'), resolve(ra, '_routes.json'))");
  });
});
