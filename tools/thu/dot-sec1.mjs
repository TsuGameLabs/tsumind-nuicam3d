/**
 * SEC1 (13/11/2026) - TIÊU ĐỀ BIÊN + BÁO CÁO CSP. Cách chạy: đầu `chung.mjs`.
 *   worker       - workerd thật (`wrangler dev --local` + D1 tạm, đủ migration 0025): POST báo cáo -> 204 + MỘT dòng gom, trần IP -> bỏ
 *   bien         - tiêu đề THẬT trên Pages (BIEN=<gốc bản xem trước / production>; máy dev không có `_headers`): HSTS preload, CORP,
 *                  Permissions-Policy, CSP không unsafe-eval, nonce; lấy mẫu báo cáo ~10 % lượt tải; security.txt; preflight studio
 *   trinh-duyet  - Chromium mở BIEN/tham-quan: Permissions-Policy cho fullscreen + wake lock, chặn camera; không tài nguyên nào bị
 *                  CORP / CSP chặn; trò chơi chạy (đồng hồ `__tg` tiến)
 *   studio       - (GOC = studio dev) An ninh > Báo cáo CSP: bảng hiện chế độ / chỉ thị / số lần
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { br, chay, kiem, moi } from './chung.mjs';

const BIEN = (process.env.BIEN ?? '').replace(/\/$/, '');
const GOC_GAME = 'https://nuicam3d.tsumind.com';
const GOC_STUDIO = 'https://studio-nuicam3d.tsumind.com';
const cho = async (dk, lan = 240) => { for (let i = 0; i < lan && !(await dk()); i += 1) await new Promise((x) => setTimeout(x, 250)); };
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const wr = (args) => spawnSync('npx', ['wrangler', ...args], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
const baoCao = (goc, ...body) => JSON.stringify(body.map((b) => ({ type: 'csp-violation', age: 1, url: `${goc}/tham-quan`, user_agent: 'x', body: b })));
const TT = { documentURL: `${GOC_GAME}/tham-quan?lk=BI-MAT`, blockedURL: 'trusted-types-sink', effectiveDirective: 'require-trusted-types-for', disposition: 'report', sample: 'Element innerHTML|<b>', sourceFile: `${GOC_GAME}/assets/a.js`, lineNumber: 3 };

export const nhom = {
  async worker() {
    console.log('WORKER THẬT (wrangler dev --local) - tuyến báo cáo CSP');
    const kho = mkdtempSync(join(tmpdir(), 'sec1-d1-'));
    const ap = wr(['d1', 'migrations', 'apply', 'ban-do-3d', '--local', '--persist-to', kho]);
    kiem(ap.status === 0, 'áp đủ migration (có 0025) vào D1 cục bộ', ap.status === 0 ? '' : (ap.stderr || ap.stdout).slice(-400));
    if (ap.status !== 0) return;
    const cong = 19787 + Math.floor(Math.random() * 1000);
    const tt = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(cong), '--persist-to', kho, '--var', 'PHIEN_KHOA:khoa-thu-sec1-0123456789', '--show-interactive-dev-session=false'],
      { cwd: 'workers/api', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let log = '';
    tt.stdout.on('data', (d) => { log += d; }); tt.stderr.on('data', (d) => { log += d; });
    const GOC = `http://127.0.0.1:${cong}`;
    // Bản báo cáo của trình duyệt: không Origin / Sec-Fetch / Accept-Language - vẫn phải được nhận (đi trước bộ chấm khách lạ).
    const gui = (than, ip = '203.0.113.21') => fetch(`${GOC}/api/csp-bao-cao`, { method: 'POST', headers: { 'x-khach': '1', 'cf-connecting-ip': ip, 'user-agent': 'Mozilla/5.0 Chrome/141', 'content-type': 'application/reports+json' }, body: than });
    try {
      await cho(async () => { try { return (await fetch(`${GOC}/api/cau-hinh-bao-mat`)).status > 0; } catch { return false; } }, 360);
      const a = await gui(baoCao(GOC_GAME, TT, TT));
      const b = await gui(baoCao(GOC_GAME, TT));
      kiem(a.status === 204 && b.status === 204 && !a.headers.get('x-bo-qua'), 'POST báo cáo (không header điều hướng) -> 204', `${a.status} ${b.status} ${a.headers.get('x-bo-qua')}`);
      const sql = (c) => { const x = wr(['d1', 'execute', 'ban-do-3d', '--local', '--persist-to', kho, '--json', '--command', c]); try { return JSON.parse(x.stdout)[0].results; } catch { return []; } };
      const ds = sql('SELECT che_do, chi_thi, trang, so_lan FROM bao_cao_csp');
      kiem(ds.length === 1 && ds[0].so_lan === 3 && ds[0].trang === '/tham-quan' && ds[0].che_do === 'theo-doi', 'D1: MỘT dòng gom, 3 lần, trang bỏ query', JSON.stringify(ds));
      kiem(sql("SELECT 1 FROM su_kien_an_ninh WHERE tuyen LIKE '%csp-bao-cao%'").length === 0, 'không sinh sự kiện "khách lạ" rác cho báo cáo');
      let cuoi;
      for (let i = 0; i < 22; i += 1) cuoi = await gui(baoCao(GOC_GAME, TT), '203.0.113.99');
      kiem(cuoi.status === 204 && cuoi.headers.get('x-bo-qua') === 'tran', 'quá 20 thân / phút / IP -> 204 x-bo-qua: tran', `${cuoi.status} ${cuoi.headers.get('x-bo-qua')}`);
      kiem((await gui(baoCao('https://la.example', { ...TT, documentURL: 'https://la.example/' }), '198.51.100.3')).headers.get('x-bo-qua') === 'rong', 'trang lạ -> bỏ');
      kiem((await fetch(`${GOC}/api/csp-bao-cao`)).status === 405, 'GET -> 405');
    } finally {
      try { process.kill(-tt.pid, 'SIGTERM'); } catch { /* đã thoát */ }
      if (process.env.LOG_WR) console.log(log.slice(-3000));
    }
  },

  async bien() {
    console.log(`TIÊU ĐỀ THẬT trên Pages - ${BIEN || '(thiếu BIEN)'}`);
    if (!BIEN.startsWith('https://')) { kiem(false, 'đặt BIEN=<gốc https của bản xem trước / production>'); return; }
    const lay = (duong, o = {}) => fetch(`${BIEN}${duong}`, { redirect: 'manual', headers: { accept: 'text/html,*/*', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/141 bai-thu-sec1', ...(o.headers ?? {}) }, ...o });
    for (const duong of ['/', '/tham-quan', '/nhung']) {
      const r = await lay(duong);
      const h = (k) => r.headers.get(k) ?? '';
      kiem(r.status === 200, `${duong}: 200`, String(r.status));
      kiem(/max-age=63072000; includeSubDomains; preload/.test(h('strict-transport-security')), `${duong}: HSTS 2 năm + preload`, h('strict-transport-security'));
      kiem(h('cross-origin-resource-policy') === 'same-site', `${duong}: CORP same-site (một giá trị)`, h('cross-origin-resource-policy'));
      kiem(h('cross-origin-opener-policy') === 'same-origin', `${duong}: COOP same-origin`);
      kiem(/camera=\(\)/.test(h('permissions-policy')) && /screen-wake-lock=\(self\)/.test(h('permissions-policy')), `${duong}: Permissions-Policy`);
      const csp = h('content-security-policy');
      kiem(/'nonce-[A-Za-z0-9+/]{22}=='/.test(csp) && !/[^-]'unsafe-eval'/.test(csp) && !/script-src[^;]*'unsafe-inline'/.test(csp), `${duong}: CSP có nonce, không unsafe-eval / unsafe-inline ở script-src`);
      kiem(h('x-content-type-options') === 'nosniff' && h('referrer-policy') === 'no-referrer', `${duong}: nosniff + no-referrer`);
    }
    // Lấy mẫu ~10 %: 60 lượt -> kỳ vọng 6, chấp nhận 1-18 (xác suất trượt < 0,3 %).
    let co = 0; let dungDang = true;
    for (let i = 0; i < 60; i += 1) {
      const r = await lay('/tham-quan');
      const ep = r.headers.get('reporting-endpoints');
      if (ep) {
        co += 1;
        dungDang &&= ep === 'csp="/api/csp-bao-cao"' && /report-to csp$/.test(r.headers.get('content-security-policy') ?? '') && r.headers.get('content-security-policy-report-only') === "require-trusted-types-for 'script'; report-to csp";
      }
      await r.arrayBuffer();
    }
    kiem(co >= 1 && co <= 18 && dungDang, 'lấy mẫu báo cáo ~10 % lượt tải, tiêu đề đúng dạng', `${co}/60`);
    const st = await lay('/.well-known/security.txt');
    const stt = await st.text();
    kiem(st.status === 200 && /^Contact: https:/m.test(stt) && /^Expires: 20\d\d-/m.test(stt) && /text\/plain/.test(st.headers.get('content-type') ?? ''), 'security.txt 200 text/plain, Contact + Expires', `${st.status} ${st.headers.get('content-type')}`);
    const pf = await lay('/api/csp-bao-cao', { method: 'OPTIONS', headers: { origin: GOC_STUDIO, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
    kiem(pf.status === 204 && pf.headers.get('access-control-allow-origin') === GOC_STUDIO, 'preflight từ studio -> 204 + CORS', `${pf.status} ${pf.headers.get('access-control-allow-origin')}`);
    const la = await lay('/api/csp-bao-cao', { method: 'OPTIONS', headers: { origin: 'https://la.example', 'access-control-request-method': 'POST' } });
    kiem(!la.headers.get('access-control-allow-origin'), 'preflight nguồn lạ -> không CORS');
    const post = await lay('/api/csp-bao-cao', { method: 'POST', headers: { 'content-type': 'application/reports+json' }, body: baoCao(BIEN, { ...TT, documentURL: `${BIEN}/tham-quan` }) });
    // Worker production chưa deploy tuyến mới -> Worker trả 404; Function vẫn nhận (không 5xx).
    kiem(post.status < 500, 'POST báo cáo qua Function -> không lỗi 5xx', String(post.status));
  },

  async 'trinh-duyet'() {
    console.log(`TRÌNH DUYỆT trên Pages - ${BIEN || '(thiếu BIEN)'}`);
    if (!BIEN.startsWith('https://')) { kiem(false, 'đặt BIEN=<gốc https>'); return; }
    const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
    await ctx.addInitScript(() => { localStorage.setItem('ban-do-3d.da-xem-huong-dan', '1'); localStorage.setItem('ban-do-3d.nhan-vat', '{"gioiTinh":"nu"}'); });
    const p = await ctx.newPage();
    const chan = []; const cspLoi = [];
    p.on('requestfailed', (r) => { const e = r.failure()?.errorText ?? ''; if (/BLOCKED_BY_RESPONSE|BLOCKED_BY_CSP|blocked/i.test(e)) chan.push(`${e} ${r.url()}`); });
    p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(t)) cspLoi.push(t.slice(0, 200)); });
    await p.goto(`${BIEN}/tham-quan`);
    const pp = await p.evaluate(() => {
      const fp = document.featurePolicy ?? document.permissionsPolicy;
      return fp ? { fs: fp.allowsFeature('fullscreen'), wl: fp.allowsFeature('screen-wake-lock'), cam: fp.allowsFeature('camera'), geo: fp.allowsFeature('geolocation') } : null;
    });
    kiem(pp && pp.fs && pp.wl && !pp.cam && !pp.geo, 'Permissions-Policy: fullscreen + wake lock được, camera + vị trí bị tắt', JSON.stringify(pp));
    const t0 = await p.waitForFunction(() => typeof window.__tg === 'number' && window.__tg > 0 ? window.__tg : 0, null, { timeout: 240000 }).then((h) => h.jsonValue()).catch(() => 0);
    const t1 = await p.waitForFunction((a) => window.__tg > a + 1 ? window.__tg : 0, t0, { timeout: 120000 }).then((h) => h.jsonValue()).catch(() => 0);
    kiem(t0 > 0 && t1 > t0, 'trò chơi chạy (đồng hồ __tg tiến)', `${t0} -> ${t1}`);
    kiem(chan.length === 0, 'không tài nguyên nào bị CORP / CSP chặn', chan.slice(0, 3).join(' | '));
    kiem(cspLoi.length === 0, 'không lỗi CSP chặn thật trên console', cspLoi.slice(0, 2).join(' | '));
    await ctx.close();
  },

  async studio() {
    console.log('STUDIO - An ninh > Báo cáo CSP');
    const gioCot = () => Array.from({ length: 168 }, (_, i) => ({ gio: `2026-11-13 ${String(i % 24).padStart(2, '0')}`, so: { 'thong-tin': 0, nghi: 0, 'khach-la': 0, chan: 0 } }));
    const p = await moi('/an-ninh/csp', {
      choGame: false, khung: { width: 1280, height: 900 },
      tuyen: [[/\/api\/studio\//, (r) => {
        const pp = decodeURIComponent(new URL(r.request().url()).pathname.slice('/api/studio/'.length));
        if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: 'MA-1' });
        if (pp === 'an-ninh/thong-ke') return tra(r, { cot: gioCot(), dem60: {}, nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, canhBao: [] });
        if (pp === 'an-ninh/dong' || pp === 'kiem-toan') return tra(r, { ds: [], tiep: null });
        if (pp === 'chan-ip' || pp === 'chan-thiet-bi' || pp === 'lien-ket') return tra(r, []);
        if (pp === 'chan-thiet-bi/cau-hinh') return tra(r, { bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 10080, 43200], lanBac3: 4, nguongRuiRo: 60, kyBatBuoc: true, kySaiPhut: 20 });
        if (pp === 'bao-cao-csp') {
          return tra(r, [
            { cheDo: 'theo-doi', chiThi: 'require-trusted-types-for', chan: 'trusted-types-sink', trang: '/tham-quan', tep: '/assets/a.js', dong: 3, mau: 'Element innerHTML|<b>', soLan: 41, lanDau: '2026-11-13 01:00:00', lanCuoi: '2026-11-13 02:00:00' },
            { cheDo: 'chan', chiThi: 'script-src-elem', chan: 'https://ke-xau.example', trang: '/', tep: 'chrome-extension', dong: 0, mau: '', soLan: 2, lanDau: '2026-11-13 01:30:00', lanCuoi: '2026-11-13 01:31:00' },
          ]);
        }
        return tra(r, { status: 'error', message: 'không có' }, 404);
      }]],
    });
    await p.waitForSelector('#an-ninh-csp td:has-text("require-trusted-types-for")', { timeout: 120000 }).catch(() => null);
    const bang = p.locator('#an-ninh-csp');
    kiem(await bang.locator('td:has-text("Theo dõi (Report-Only)")').count() === 1 && await bang.locator('td:has-text("Đang chặn")').count() === 1, 'bảng: hai chế độ có nhãn');
    kiem(await bang.locator('td:has-text("/assets/a.js:3")').count() === 1 && await bang.locator('td:has-text("41")').count() >= 1, 'bảng: tệp : dòng + số lần');
    await p.context().close();
  },
};

await chay(nhom);
