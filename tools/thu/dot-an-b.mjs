/**
 * AN-B (12/11/2026) - URL KÝ. Cách chạy: đầu `chung.mjs` (nhóm trình duyệt cần dev server :3010; nhóm `worker` tự dựng Worker THẬT bằng
 * `wrangler dev --local` + D1 cục bộ tạm, không cần mạng / tài khoản Cloudflare).
 *   worker    - workerd thật, đủ migration (0024): /api/the-gioi thiếu chữ ký -> 403 `x-ky: thieu`; xin /api/ky (sau mã thiết bị) -> có chữ
 *               ký thì qua; chữ ký của thiết bị khác / sửa -> 403 sai; 21 lần sai / phút -> chặn AN-A; link: tạo -> mở -> thu hồi -> 410;
 *               token giả -> 403
 *   tro-choi  - trang chơi: /api/ma-thiet-bi -> /api/ky -> /api/the-gioi + /api/ban-do-3d/public MANG header x-ky; máy chủ báo het-han
 *               -> xin lại + thử lại một lần
 *   lien-ket  - mở /tham-quan?lk=<token> -> trang hỏi /api/lien-ket/<token>; "Chép liên kết vị trí" -> POST /api/lien-ket
 *   studio    - An ninh > Liên kết ký: bảng + "Thu hồi" bắt buộc lý do; ô "Bắt buộc chữ ký URL" trong ngưỡng chặn
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chay, kiem, moi } from './chung.mjs';

const tra = (r, data, status = 200, them = {}) => r.fulfill({ status, contentType: 'application/json', headers: them, body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const cho = async (dk, lan = 240) => { for (let i = 0; i < lan && !(await dk()); i += 1) await new Promise((x) => setTimeout(x, 250)); };
const GOC_GAME = 'https://nuicam3d.tsumind.com';
const TOKEN = `${'7'.repeat(26)}.${(Date.now() + 86_400_000).toString(36)}.${'A'.repeat(22)}`;
const wr = (args, o = {}) => spawnSync('npx', ['wrangler', ...args], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, ...o });

export const nhom = {
  async worker() {
    console.log('WORKER THẬT (wrangler dev --local) - chữ ký tuyến động + link ký');
    const kho = mkdtempSync(join(tmpdir(), 'an-b-d1-'));
    const ap = wr(['d1', 'migrations', 'apply', 'ban-do-3d', '--local', '--persist-to', kho]);
    kiem(ap.status === 0, 'áp đủ migration (có 0024) vào D1 cục bộ', ap.status === 0 ? '' : (ap.stderr || ap.stdout).slice(-400));
    if (ap.status !== 0) return;
    const cong = 19787 + Math.floor(Math.random() * 1000);
    const tt = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(cong), '--persist-to', kho, '--var', 'PHIEN_KHOA:khoa-thu-an-b-0123456789', '--show-interactive-dev-session=false'],
      { cwd: 'workers/api', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let log = '';
    tt.stdout.on('data', (d) => { log += d; }); tt.stderr.on('data', (d) => { log += d; });
    const GOC = `http://127.0.0.1:${cong}`;
    const h = (them = {}) => ({ 'x-khach': '1', 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'Mozilla/5.0 Chrome/141 (bai thu an-b)', origin: GOC_GAME, 'accept-language': 'vi', 'content-type': 'application/json', ...them });
    try {
      await cho(async () => { try { return (await fetch(`${GOC}/api/cau-hinh-bao-mat`)).status > 0; } catch { return false; } }, 360);
      const tinHieu = { gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)', rong: 1920, cao: 1080, dpr: 1, luong: 12, ram: 8, muiGio: 'Asia/Saigon', nenTang: 'Win32', ngonNgu: 'vi-VN' };
      const a = await fetch(`${GOC}/api/ma-thiet-bi`, { method: 'POST', headers: h(), body: JSON.stringify({ tinHieu, rui: {} }) });
      const cookie = /__Host-tb=[^;]+/.exec(a.headers.get('set-cookie') ?? '')?.[0];
      kiem(a.status === 200 && Boolean(cookie), 'xin mã thiết bị -> cookie __Host-tb', String(a.status));
      const thieu = await fetch(`${GOC}/api/the-gioi`, { headers: h({ cookie }) });
      kiem(thieu.status === 403 && thieu.headers.get('x-ky') === 'thieu', '/api/the-gioi KHÔNG chữ ký -> 403 x-ky: thieu', `${thieu.status} ${thieu.headers.get('x-ky')}`);
      const k = await fetch(`${GOC}/api/ky`, { headers: h({ cookie }) });
      const jk = await k.json().catch(() => ({}));
      const ky = jk?.data?.ky ?? {};
      kiem(k.status === 200 && jk?.data?.conLai === 600 && ['/api/the-gioi', '/api/tai-nguyen', '/api/ban-do-3d/public'].every((d) => /^[0-9a-z]+\.[\w-]{32}$/.test(ky[d] ?? '')), '/api/ky: chữ ký cho 3 tuyến, 600 giây', JSON.stringify(jk?.data ?? {}).slice(0, 160));
      const dung = await fetch(`${GOC}/api/the-gioi`, { headers: h({ cookie, 'x-ky': ky['/api/the-gioi'] }) });
      kiem(dung.status !== 403, 'có chữ ký đúng -> qua (200 / 404 chưa có gói)', String(dung.status));
      const tn = await fetch(`${GOC}/api/tai-nguyen`, { headers: h({ cookie, 'x-ky': ky['/api/tai-nguyen'] }) });
      kiem(tn.status === 200, '/api/tai-nguyen có chữ ký -> 200', String(tn.status));
      const cheo = await fetch(`${GOC}/api/tai-nguyen`, { headers: h({ cookie, 'x-ky': ky['/api/the-gioi'] }) });
      kiem(cheo.status === 403 && cheo.headers.get('x-ky') === 'sai', 'chữ ký của tuyến khác -> 403 sai', String(cheo.status));
      const khongCookie = await fetch(`${GOC}/api/the-gioi`, { headers: h({ 'x-ky': ky['/api/the-gioi'] }) });
      kiem(khongCookie.status === 403, 'chữ ký gắn mã thiết bị: không cookie -> 403', String(khongCookie.status));
      // Link ký.
      const tao = await fetch(`${GOC}/api/lien-ket`, { method: 'POST', headers: h({ cookie }), body: JSON.stringify({ x: 120.5, z: -340, huong: 1.2 }) });
      const token = (await tao.json().catch(() => ({})))?.data?.token ?? '';
      kiem(tao.status === 201 && /^[0-9A-Z]{26}\.[0-9a-z]+\.[\w-]{22}$/.test(token), 'tạo link: 201 + token mã 128 bit.hạn.chữ ký', `${tao.status} ${token}`);
      const mo = await fetch(`${GOC}/api/lien-ket/${token}`, { headers: h() });
      const jm = await mo.json().catch(() => ({}));
      kiem(mo.status === 200 && jm?.data?.x === 120.5 && jm?.data?.z === -340, 'mở link (thiết bị khác, không cookie) -> đúng tọa độ', JSON.stringify(jm?.data));
      const gia = `${token.split('.').slice(0, 2).join('.')}.${'B'.repeat(22)}`;
      kiem((await fetch(`${GOC}/api/lien-ket/${gia}`, { headers: h() })).status === 403, 'token giả (đúng mã, chữ ký bịa) -> 403');
      kiem((await fetch(`${GOC}/api/lien-ket/${token}`, { method: 'DELETE', headers: h() })).status === 403, 'thu hồi không phải thiết bị tạo -> 403');
      kiem((await fetch(`${GOC}/api/lien-ket/${token}`, { method: 'DELETE', headers: h({ cookie }) })).status === 200, 'thiết bị tạo thu hồi -> 200');
      kiem((await fetch(`${GOC}/api/lien-ket/${token}`, { headers: h() })).status === 410, 'sau thu hồi -> 410');
      // Chữ ký sai liên tục -> chặn leo thang AN-A.
      const st = [];
      for (let i = 0; i < 22; i += 1) st.push(await fetch(`${GOC}/api/tai-nguyen`, { headers: h({ cookie, 'x-ky': `${(Date.now() + 1000).toString(36)}.${'c'.repeat(32)}` }) }));
      const cuoi = await st.at(-1).json().catch(() => ({}));
      kiem(cuoi?.chanTb?.muc === 1, '21 chữ ký sai / phút -> bị chặn bậc 1 (AN-A)', JSON.stringify(cuoi?.chanTb ?? cuoi).slice(0, 160));
      const sql = (c) => { const x = wr(['d1', 'execute', 'ban-do-3d', '--local', '--persist-to', kho, '--json', '--command', c]); try { return JSON.parse(x.stdout)[0].results; } catch { return []; } };
      const lk = sql('SELECT loai, thu_hoi_boi, luot_mo FROM lien_ket_ky');
      kiem(lk.length === 1 && lk[0].thu_hoi_boi === 'thiet-bi' && lk[0].luot_mo === 1, 'D1: một dòng link, đã thu hồi bởi thiết bị, 1 lượt mở', JSON.stringify(lk));
      const vp = sql('SELECT loai, dem FROM vi_pham_tan_suat');
      kiem(vp.length === 1 && vp[0].loai === 'api', 'D1: MỘT vi phạm cho cả đợt chữ ký sai', JSON.stringify(vp));
    } finally {
      try { process.kill(-tt.pid, 'SIGTERM'); } catch { /* đã thoát */ }
      if (process.env.LOG_WR) console.log(log.slice(-3000));
    }
  },

  async 'tro-choi'() {
    console.log('TRÒ CHƠI - tuyến động mang chữ ký');
    const thay = [];
    let lanKy = 0;
    let hetHanMotLan = true;
    const ghi = (ten) => (r) => {
      const ky = r.request().headers()['x-ky'] ?? null;
      thay.push([ten, ky]);
      if (ten === 'the-gioi' && hetHanMotLan) { hetHanMotLan = false; return r.fulfill({ status: 403, contentType: 'application/json', headers: { 'x-ky': 'het-han' }, body: '{}' }); }
      return r.fallback();
    };
    const p = await moi('/tham-quan.html', {
      choGame: false,
      tuyen: [
        ['**/api/ma-thiet-bi', (r) => { thay.push(['ma', null]); return tra(r, { ma: '#K7Q2-M9XA', diem: 0 }); }],
        ['**/api/ky', (r) => { lanKy += 1; thay.push(['ky', null]); return tra(r, { het: 0, conLai: 600, ky: { '/api/the-gioi': `k${lanKy}.${'a'.repeat(32)}`, '/api/tai-nguyen': `t${lanKy}.${'a'.repeat(32)}`, '/api/ban-do-3d/public': `p${lanKy}.${'a'.repeat(32)}` } }); }],
        ['**/api/the-gioi', ghi('the-gioi')],
        ['**/api/ban-do-3d/public*', ghi('public')],
      ],
    });
    await cho(() => thay.filter((x) => x[0] === 'the-gioi').length >= 2 && thay.some((x) => x[0] === 'public'));
    const ten = thay.map((x) => x[0]);
    kiem(ten.indexOf('ma') >= 0 && ten.indexOf('ma') < ten.indexOf('ky') && ten.indexOf('ky') < ten.indexOf('the-gioi'), 'thứ tự: /api/ma-thiet-bi -> /api/ky -> tuyến động', ten.join(' '));
    const tg = thay.filter((x) => x[0] === 'the-gioi').map((x) => x[1]);
    kiem(tg[0]?.startsWith('k1.') && tg[1]?.startsWith('k2.'), 'the-gioi mang x-ky; 403 het-han -> xin chữ ký mới + thử lại đúng một lần', JSON.stringify(tg));
    kiem(thay.filter((x) => x[0] === 'public').every((x) => /^[pk]?\w*\./.test(x[1] ?? '') && x[1]?.startsWith('p')), '/api/ban-do-3d/public mang x-ky', JSON.stringify(thay.filter((x) => x[0] === 'public')));
    await p.context().close();
  },

  async 'lien-ket'() {
    console.log('TRÒ CHƠI - mở link ký ?lk=');
    const hoi = [];
    const p = await moi(`/tham-quan.html?lk=${TOKEN}`, {
      choGame: false,
      tuyen: [
        ['**/api/ma-thiet-bi', (r) => tra(r, { ma: '#K7Q2-M9XA', diem: 0 })],
        ['**/api/lien-ket/**', (r) => { hoi.push(new URL(r.request().url()).pathname); return tra(r, { x: 0, z: 0, het: '2099-01-01T00:00:00.000Z' }); }],
      ],
    });
    await cho(() => hoi.length > 0);
    kiem(hoi[0] === `/api/lien-ket/${TOKEN}`, 'trang hỏi máy chủ đúng token', JSON.stringify(hoi));
    await p.context().close();
  },

  async studio() {
    console.log('STUDIO - An ninh > Liên kết ký');
    const thuHoi = [];
    const DS = [
      { ma: '7'.repeat(26), loai: 'vi-tri', duLieu: '{"x":1,"z":2}', maTb: 'K7Q2M9XA', boi: null, hetHan: '2099-01-01 00:00:00', taoLuc: '2026-11-12 10:00:00', luotMo: 3, dungLuc: null, thuHoiLuc: null, thuHoiBoi: null, thuHoiLyDo: null, conHan: true },
    ];
    const gioCot = () => Array.from({ length: 168 }, (_, i) => ({ gio: `2026-11-12 ${String(i % 24).padStart(2, '0')}`, so: { 'thong-tin': 0, nghi: 0, 'khach-la': 0, chan: 0 } }));
    const p = await moi('/an-ninh/lien-ket', {
      choGame: false, khung: { width: 1280, height: 900 },
      tuyen: [[/\/api\/studio\//, (r) => {
        const q = r.request(); const u = new URL(q.url()); const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
        if (pp === 'toi') return tra(r, { email: 'qt@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: 'MA-1' });
        if (pp === 'an-ninh/thong-ke') return tra(r, { cot: gioCot(), dem60: {}, nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, canhBao: [] });
        if (pp === 'an-ninh/dong') return tra(r, { ds: [], tiep: null });
        if (pp === 'chan-ip' || pp === 'chan-thiet-bi') return tra(r, []);
        if (pp === 'kiem-toan') return tra(r, { ds: [], tiep: null });
        if (pp === 'chan-thiet-bi/cau-hinh') return tra(r, { bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 10080, 43200], lanBac3: 4, nguongRuiRo: 60, kyBatBuoc: true, kySaiPhut: 20 });
        if (pp === 'lien-ket') return tra(r, DS);
        if (/^lien-ket\/[0-9A-Z]{26}\/thu-hoi$/.test(pp)) { thuHoi.push(JSON.parse(q.postData())); return tra(r, { ma: DS[0].ma, thuHoiLuc: 'x' }); }
        return tra(r, { status: 'error', message: 'không có' }, 404);
      }]],
    });
    await p.waitForSelector('#an-ninh-lien-ket td:has-text("x 1, z 2")', { timeout: 120000 }).catch(() => null);
    const bang = p.locator('#an-ninh-lien-ket');
    kiem(await bang.locator('td:has-text("Còn hiệu lực")').count() === 1 && await bang.locator('td:has-text("#K7Q2-M9XA")').count() === 1, 'bảng liên kết: trạng thái + mã thiết bị tạo');
    kiem(await p.locator('#an-ninh-chan-thiet-bi input[type=checkbox]').count() >= 2, 'ngưỡng chặn có ô "Bắt buộc chữ ký URL"');
    await bang.locator('button:has-text("Thu hồi")').click();
    await p.waitForSelector('#hop[open]');
    await p.click('#hop-luu');
    await p.waitForTimeout(300);
    kiem(thuHoi.length === 0, 'không lý do -> không gửi');
    await p.fill('#hop-than input[name="lyDo"]', 'Link lan truyền sai mục đích');
    await p.click('#hop-luu');
    await cho(() => thuHoi.length > 0, 40);
    kiem(thuHoi[0]?.lyDo === 'Link lan truyền sai mục đích', 'thu hồi gửi lyDo', JSON.stringify(thuHoi));
    await p.context().close();
  },
};

await chay(nhom);
