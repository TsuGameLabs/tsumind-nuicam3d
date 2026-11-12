/** Phase SEC1 (13/11/2026): tiêu đề biên + báo cáo CSP (lõi, Worker trên SQLite thật đủ 0025, hai Pages Function) + security.txt. */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BAN_GHI_TOI_DA, chuoiKhoaCsp, CSP_THEO_DOI, docBaoCaoCsp, DUONG_BAO_CAO, gomBanGhi, gonChan, gonTrang, layMau, nguonBaoCao, nguonGuiCheo,
  THAN_TOI_DA, TI_LE_MAU, tieuDeBaoCao,
} from '../bao-cao-csp';
import { GOC_STUDIO, GOC_TRO_CHOI } from '../ten-mien';
import { TRAN_DONG, TRAN_IP, xoaDemBaoCao, xuLyBaoCaoCsp, xuLyBaoCaoCspStudio } from '../../../workers/api/src/bao-cao-csp';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as moiTuyen } from '../../../functions/api/[[path]].js';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as giuaTroChoi } from '../../../functions/_middleware.js';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as giuaStudio } from '../../../studio-pages/functions/_middleware.js';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const reports = (...body: Array<Record<string, unknown>>) => JSON.stringify(body.map((b) => ({ type: 'csp-violation', age: 1, url: `${GOC_TRO_CHOI}/tham-quan`, user_agent: 'x', body: b })));
const VP_TT = { documentURL: `${GOC_TRO_CHOI}/tham-quan?lk=BI-MAT#x`, blockedURL: 'trusted-types-sink', effectiveDirective: 'require-trusted-types-for', disposition: 'report', sample: "Element innerHTML|<b>xin chao</b>", sourceFile: `${GOC_TRO_CHOI}/assets/main-abc.js`, lineNumber: 12 };
const VP_CHAN = { documentURL: `${GOC_TRO_CHOI}/`, blockedURL: 'https://ke-xau.example/thu.js?token=bi-mat', effectiveDirective: 'script-src-elem', disposition: 'enforce', sourceFile: 'chrome-extension://abc/x.js', lineNumber: 0 };

describe('lõi: báo cáo CSP', () => {
  it('lấy mẫu: [0, tỉ lệ) mới chọn; số hỏng không chọn; trò chơi 10 %, studio 100 %', () => {
    expect(TI_LE_MAU).toEqual({ troChoi: 0.1, studio: 1 });
    expect(layMau(0, 0.1)).toBe(true);
    expect(layMau(0.0999, 0.1)).toBe(true);
    expect(layMau(0.1, 0.1)).toBe(false);
    expect(layMau(Number.NaN, 1)).toBe(false);
    expect(layMau(0.999, TI_LE_MAU.studio)).toBe(true);
  });
  it('tieuDeBaoCao: thêm report-to MỘT lần, giữ nonce; Report-Only = Trusted Types', () => {
    const t = tieuDeBaoCao("default-src 'self'; script-src 'self' 'nonce-abc'", DUONG_BAO_CAO);
    expect(t.csp).toBe("default-src 'self'; script-src 'self' 'nonce-abc'; report-to csp");
    expect(tieuDeBaoCao(t.csp, DUONG_BAO_CAO).csp).toBe(t.csp);
    expect(t.cspTheoDoi).toBe(`${CSP_THEO_DOI}; report-to csp`);
    expect(t.diemBaoCao).toBe('csp="/api/csp-bao-cao"');
  });
  it('làm gọn: nguồn bị chặn bỏ đường dẫn / token, trang bỏ query, tiện ích trình duyệt chỉ còn scheme', () => {
    expect(gonChan('https://ke-xau.example/a/b?token=1')).toBe('https://ke-xau.example');
    expect(gonChan('inline')).toBe('inline');
    expect(gonChan('eval')).toBe('eval');
    expect(gonChan('chrome-extension://abc/x.js')).toBe('chrome-extension');
    expect(gonChan('')).toBe('khong-ro');
    expect(gonTrang(`${GOC_TRO_CHOI}/tham-quan?x=1`, nguonBaoCao)).toBe('/tham-quan');
    expect(gonTrang('https://la.example/', nguonBaoCao)).toBeNull();
  });
  it('đọc Reporting API + dạng cũ; bỏ trang lạ / loại khác; trần bản ghi / thân / kiểu nội dung', () => {
    const ds = docBaoCaoCsp('application/reports+json', reports(VP_TT, VP_CHAN, { ...VP_CHAN, documentURL: 'https://la.example/' }), nguonBaoCao);
    expect(Array.isArray(ds) && ds.length).toBe(2);
    const [a, b] = ds as Exclude<typeof ds, string>;
    expect(a).toEqual({ cheDo: 'theo-doi', chiThi: 'require-trusted-types-for', chan: 'trusted-types-sink', trang: '/tham-quan', tep: '/assets/main-abc.js', dong: 12, mau: 'Element innerHTML|<b>xin chao</b>' });
    expect(b).toMatchObject({ cheDo: 'chan', chiThi: 'script-src-elem', chan: 'https://ke-xau.example', trang: '/', tep: 'chrome-extension', dong: 0 });
    const cu = docBaoCaoCsp('application/csp-report', JSON.stringify({ 'csp-report': { 'document-uri': `${GOC_STUDIO}/an-ninh`, 'blocked-uri': 'inline', 'violated-directive': 'style-src-attr', 'script-sample': '' } }), nguonBaoCao);
    expect(cu).toEqual([{ cheDo: 'chan', chiThi: 'style-src-attr', chan: 'inline', trang: '/an-ninh', tep: '', dong: 0, mau: '' }]);
    expect(docBaoCaoCsp('application/reports+json', JSON.stringify([{ type: 'deprecation', body: VP_TT }]), nguonBaoCao)).toEqual([]);
    expect(docBaoCaoCsp('text/plain', '[]', nguonBaoCao)).toBe('Kiểu nội dung không hợp lệ.');
    expect(docBaoCaoCsp('application/reports+json', 'x'.repeat(THAN_TOI_DA + 1), nguonBaoCao)).toBe('Thân quá lớn.');
    expect(docBaoCaoCsp('application/reports+json', '{hong', nguonBaoCao)).toBe('JSON hỏng.');
    expect((docBaoCaoCsp('application/reports+json', reports(...Array.from({ length: 50 }, () => VP_TT)), nguonBaoCao) as unknown[]).length).toBe(BAN_GHI_TOI_DA);
    expect((docBaoCaoCsp('application/reports+json', reports({ ...VP_TT, effectiveDirective: "script-src 'x'; drop" }), nguonBaoCao) as unknown[]).length).toBe(1);
    expect((docBaoCaoCsp('application/reports+json', reports({ ...VP_TT, effectiveDirective: 'X<script>' }), nguonBaoCao) as unknown[]).length).toBe(0);
    expect((docBaoCaoCsp('application/reports+json', reports({ ...VP_TT, sample: 'a'.repeat(200) }), nguonBaoCao) as Array<{ mau: string }>)[0]!.mau).toHaveLength(40);
  });
  it('gom trùng trong một thân; khóa khác khi khác chế độ', () => {
    const ds = docBaoCaoCsp('application/reports+json', reports(VP_TT, VP_TT, VP_TT, VP_CHAN), nguonBaoCao) as Exclude<ReturnType<typeof docBaoCaoCsp>, string>;
    expect(gomBanGhi(ds).map(([, n]) => n)).toEqual([3, 1]);
    expect(chuoiKhoaCsp(ds[0]!)).not.toBe(chuoiKhoaCsp({ ...ds[0]!, cheDo: 'chan' }));
  });
  it('preflight chéo nguồn chỉ cho studio (+ bản xem trước)', () => {
    expect(nguonGuiCheo(GOC_STUDIO)).toBe(true);
    expect(nguonGuiCheo('https://abc123.tsudev-nuicam3d-studio.pages.dev')).toBe(true);
    expect(nguonGuiCheo(GOC_TRO_CHOI)).toBe(false);
    expect(nguonGuiCheo('https://la.example')).toBe(false);
    expect(nguonGuiCheo(null)).toBe(false);
  });
});

const yc = (than: string, them: Record<string, string> = {}, loai = 'application/reports+json') => new Request(`https://api.noi-bo${DUONG_BAO_CAO}`, { method: 'POST', headers: { 'content-type': loai, 'x-khach': '1', 'cf-connecting-ip': '203.0.113.9', ...them }, body: than });

describe.skipIf(!coPython())('Worker: báo cáo CSP (SQLite thật, migration 0025)', { timeout: 60_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  beforeEach(async () => { xoaDemBaoCao(); await db.chayLo([{ sql: 'DELETE FROM bao_cao_csp', thamSo: [] }]); });

  it('gom theo khóa: cùng vi phạm hai lượt -> MỘT dòng, so_lan cộng dồn; không lưu IP / query', async () => {
    expect((await xuLyBaoCaoCsp(yc(reports(VP_TT, VP_TT, VP_CHAN)), db))!.status).toBe(204);
    expect((await xuLyBaoCaoCsp(yc(reports(VP_TT)), db))!.status).toBe(204);
    const ds = await db.tatCa<{ che_do: string; so_lan: number; trang: string; chan: string }>('SELECT che_do, so_lan, trang, chan FROM bao_cao_csp ORDER BY che_do');
    expect(ds).toEqual([
      { che_do: 'chan', so_lan: 1, trang: '/', chan: 'https://ke-xau.example' },
      { che_do: 'theo-doi', so_lan: 3, trang: '/tham-quan', chan: 'trusted-types-sink' },
    ]);
    const tho = JSON.stringify(await db.tatCa('SELECT * FROM bao_cao_csp'));
    expect(tho).not.toContain('203.0.113.9');
    expect(tho).not.toContain('BI-MAT');
    expect(tho).not.toContain('token');
  });
  it('trần IP: quá TRAN_IP thân / phút -> 204 x-bo-qua: tran, không ghi', async () => {
    for (let i = 0; i < TRAN_IP; i += 1) await xuLyBaoCaoCsp(yc(reports(VP_TT)), db);
    const r = await xuLyBaoCaoCsp(yc(reports(VP_CHAN)), db);
    expect(r!.status).toBe(204);
    expect(r!.headers.get('x-bo-qua')).toBe('tran');
    expect(await db.tatCa('SELECT 1 FROM bao_cao_csp WHERE che_do = ?1', 'chan')).toEqual([]);
    expect((await xuLyBaoCaoCsp(yc(reports(VP_CHAN), { 'cf-connecting-ip': '198.51.100.1' }), db))!.headers.get('x-bo-qua')).toBeNull();
  });
  it('trần dòng: đầy thì chỉ tăng đếm dòng đã có', async () => {
    await xuLyBaoCaoCsp(yc(reports(VP_TT)), db);
    const lenh = Array.from({ length: TRAN_DONG }, (_, i) => ({ sql: "INSERT INTO bao_cao_csp (khoa, che_do, chi_thi, chan, trang) VALUES (?1, 'chan', 'img-src', 'data', '/')", thamSo: [`e${i.toString(16).padStart(31, '0')}`] }));
    await db.chayLo(lenh);
    xoaDemBaoCao();
    await xuLyBaoCaoCsp(yc(reports(VP_TT, VP_CHAN)), db);
    const [n] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM bao_cao_csp');
    expect(n!.n).toBe(TRAN_DONG + 1);
    const [tt] = await db.tatCa<{ so_lan: number }>("SELECT so_lan FROM bao_cao_csp WHERE che_do = 'theo-doi'");
    expect(tt!.so_lan).toBe(2);
  });
  it('sai kiểu / sai phương thức / tuyến khác', async () => {
    expect((await xuLyBaoCaoCsp(yc('[]', {}, 'text/plain'), db))!.status).toBe(400);
    expect((await xuLyBaoCaoCsp(new Request(`https://api.noi-bo${DUONG_BAO_CAO}`), db))!.status).toBe(405);
    expect(await xuLyBaoCaoCsp(new Request('https://api.noi-bo/api/bao-loi', { method: 'POST' }), db)).toBeNull();
    expect((await xuLyBaoCaoCsp(yc(reports({ ...VP_TT, documentURL: 'https://la.example/' })), db))!.headers.get('x-bo-qua')).toBe('rong');
  });
  it('studio: xem cần quyền An ninh; chỉ GET', async () => {
    await xuLyBaoCaoCsp(yc(reports(VP_TT)), db);
    const ok = (d: unknown, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s });
    const loi = (s: number, m: string) => new Response(JSON.stringify({ status: 'error', message: m }), { status: s });
    const r = await xuLyBaoCaoCspStudio(['bao-cao-csp'], 'GET', { db, anNinh: { xem: true }, ok, loi });
    const d = ((await r!.json()) as { data: Array<{ cheDo: string; soLan: number }> }).data;
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ cheDo: 'theo-doi', soLan: 1 });
    expect((await xuLyBaoCaoCspStudio(['bao-cao-csp'], 'GET', { db, anNinh: { xem: false }, ok, loi }))!.status).toBe(403);
    expect((await xuLyBaoCaoCspStudio(['bao-cao-csp'], 'DELETE', { db, anNinh: { xem: true }, ok, loi }))!.status).toBe(405);
    expect(await xuLyBaoCaoCspStudio(['lien-ket'], 'GET', { db, anNinh: { xem: true }, ok, loi })).toBeNull();
  });
});

describe('Pages Function: tuyến báo cáo + gắn tiêu đề', () => {
  const goi: Request[] = [];
  const env = { API: { fetch: async (r: Request) => { goi.push(r); return new Response(null, { status: 204 }); } } };
  beforeEach(() => { goi.length = 0; });
  it('POST chuyển ĐÚNG content-type + IP + UA, không cookie; thân lớn -> 413; GET -> 405', async () => {
    const r = await moiTuyen({ request: new Request(`${GOC_TRO_CHOI}/api/csp-bao-cao`, { method: 'POST', headers: { 'content-type': 'application/reports+json', cookie: 'a=1', 'cf-connecting-ip': '203.0.113.9', 'user-agent': 'Chrome' }, body: reports(VP_TT) }), params: { path: ['csp-bao-cao'] }, env });
    expect(r.status).toBe(204);
    expect(goi).toHaveLength(1);
    expect(goi[0]!.url).toBe('https://api.noi-bo/api/csp-bao-cao');
    expect(goi[0]!.headers.get('content-type')).toBe('application/reports+json');
    expect(goi[0]!.headers.get('cf-connecting-ip')).toBe('203.0.113.9');
    expect(goi[0]!.headers.get('cookie')).toBeNull();
    const lon = await moiTuyen({ request: new Request(`${GOC_TRO_CHOI}/api/csp-bao-cao`, { method: 'POST', headers: { 'content-type': 'application/reports+json' }, body: 'x'.repeat(THAN_TOI_DA + 1) }), params: { path: ['csp-bao-cao'] }, env });
    expect(lon.status).toBe(413);
    expect((await moiTuyen({ request: new Request(`${GOC_TRO_CHOI}/api/csp-bao-cao`), params: { path: ['csp-bao-cao'] }, env })).status).toBe(405);
    expect(goi).toHaveLength(1);
  });
  it('preflight: studio được CORS, nguồn lạ không', async () => {
    const pf = (o: string) => moiTuyen({ request: new Request(`${GOC_TRO_CHOI}/api/csp-bao-cao`, { method: 'OPTIONS', headers: { origin: o, 'access-control-request-method': 'POST' } }), params: { path: ['csp-bao-cao'] }, env });
    const s = await pf(GOC_STUDIO);
    expect(s.status).toBe(204);
    expect(s.headers.get('access-control-allow-origin')).toBe(GOC_STUDIO);
    expect(s.headers.get('access-control-allow-headers')).toBe('content-type');
    expect((await pf('https://la.example')).headers.get('access-control-allow-origin')).toBeNull();
  });
  const trangHtml = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" } });
  it('middleware trò chơi: lượt được chọn có report-to + Report-Only + Reporting-Endpoints, lượt khác chỉ nonce', async () => {
    const goc = Math.random;
    try {
      Math.random = () => 0.05;
      const co = await giuaTroChoi({ request: new Request(`${GOC_TRO_CHOI}/tham-quan`, { method: 'POST' }), env: {}, next: async () => trangHtml() });
      expect(co.headers.get('content-security-policy')).toMatch(/script-src 'self' 'wasm-unsafe-eval' 'nonce-[A-Za-z0-9+/]{22}=='; report-to csp$/);
      expect(co.headers.get('content-security-policy-report-only')).toBe("require-trusted-types-for 'script'; report-to csp");
      expect(co.headers.get('reporting-endpoints')).toBe('csp="/api/csp-bao-cao"');
      Math.random = () => 0.5;
      const khong = await giuaTroChoi({ request: new Request(`${GOC_TRO_CHOI}/tham-quan`, { method: 'POST' }), env: {}, next: async () => trangHtml() });
      expect(khong.headers.get('content-security-policy')).toMatch(/'nonce-[^']+'$/);
      expect(khong.headers.get('content-security-policy-report-only')).toBeNull();
      expect(khong.headers.get('reporting-endpoints')).toBeNull();
    } finally { Math.random = goc; }
  });
  it('middleware studio: mọi lượt, báo cáo gửi sang gốc trò chơi', async () => {
    const r = await giuaStudio({ request: new Request(`${GOC_STUDIO}/`), next: async () => trangHtml() });
    expect(r.headers.get('reporting-endpoints')).toBe(`csp="${GOC_TRO_CHOI}/api/csp-bao-cao"`);
    expect(r.headers.get('content-security-policy')).toMatch(/report-to csp$/);
    expect(r.headers.get('content-security-policy-report-only')).toContain('require-trusted-types-for');
  });
});

describe('tiêu đề tĩnh + security.txt + phiếu Giai đoạn 2', () => {
  const khoi = (tep: string, luat: string): string => {
    const s = readFileSync(tep, 'utf8');
    const i = s.indexOf(`\n${luat}\n`);
    const j = s.indexOf('\n\n', i + 1);
    return s.slice(i, j < 0 ? undefined : j);
  };
  for (const tep of ['public/_headers', 'studio-pages/_headers']) {
    it(`${tep}: HSTS 2 năm + preload, CORP same-site MỘT lần, Permissions-Policy đủ`, () => {
      const goc = khoi(tep, '/*');
      expect(goc).toContain('Strict-Transport-Security: max-age=63072000; includeSubDomains; preload');
      expect(goc).toContain('Cross-Origin-Resource-Policy: same-site');
      expect(goc).toContain('Cross-Origin-Opener-Policy: same-origin');
      const pp = /Permissions-Policy: (.*)/.exec(goc)![1]!;
      for (const f of ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'serial', 'hid', 'bluetooth', 'midi', 'accelerometer', 'gyroscope', 'magnetometer', 'display-capture', 'browsing-topics']) expect(pp, f).toContain(`${f}=()`);
      expect(pp).toContain('fullscreen=(self)');
      expect(pp).toContain('screen-wake-lock=(self)');
      // Pages nối giá trị trùng bằng dấu phẩy: CORP chỉ được khai ở /*.
      expect(readFileSync(tep, 'utf8').match(/^\s+Cross-Origin-Resource-Policy:/gm)).toHaveLength(1);
      // CSP tĩnh không có báo cáo (middleware lấy mẫu mới gắn) và không unsafe-eval.
      expect(goc).not.toMatch(/report-to|report-uri|[^-]'unsafe-eval'/);
    });
  }
  it('security.txt: Contact + Expires còn >= 60 ngày (hết hạn thì cổng đỏ - gia hạn tệp)', () => {
    const s = readFileSync('public/.well-known/security.txt', 'utf8');
    expect(s).toMatch(/^Contact: https:\/\//m);
    expect(s).toMatch(/^Preferred-Languages: vi, en$/m);
    const het = Date.parse(/^Expires: (.+)$/m.exec(s)![1]!);
    expect(het - Date.now()).toBeGreaterThan(60 * 86_400_000);
    expect(het - Date.now()).toBeLessThan(366 * 86_400_000);
    expect(readFileSync('public/_headers', 'utf8')).toContain('/.well-known/security.txt');
  });
  it('migration 0025 có mã băm; studio có thẻ /an-ninh/csp; tsconfig hết sdk', () => {
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toMatch(/^[0-9a-f]{64} {2}0025_bao_cao_csp\.sql$/m);
    expect(readFileSync('studio-pages/_routes.json', 'utf8')).toContain('"/an-ninh/csp"');
    expect(readFileSync('tsconfig.json', 'utf8')).not.toContain('"sdk"');
  });
});
