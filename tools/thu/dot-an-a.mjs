/**
 * AN-A (12/11/2026) - MÃ THIẾT BỊ + CHẶN LEO THANG. Cách chạy: đầu `chung.mjs` (nhóm trình duyệt cần dev server :3010; nhóm `worker` tự
 * dựng Worker THẬT bằng `wrangler dev --local` + D1 cục bộ tạm, không cần mạng / tài khoản Cloudflare).
 *   worker    - workerd thật: áp đủ migration vào D1 cục bộ, xin mã thiết bị, BẮN 320 request bằng script -> request 301 bị 403 `chanTb`
 *               bậc 1 (15 phút), request sau vẫn 403; xóa cookie xin mã lại vẫn ra mã đó + 403; D1 có vi_pham_tan_suat + chan_thiet_bi
 *   tro-choi  - trang chơi gửi tín hiệu (GPU, độ phân giải, luồng, múi giờ...) tới /api/ma-thiet-bi TRƯỚC /api/truy-vet (thủy vân lấy mã
 *               thiết bị); không gửi gì ngoài danh sách
 *   chan      - máy chủ trả 403 `chanTb` -> màn "Kết nối bị chặn" hiện mã #XXXX-XXXX + giờ tự mở
 *   studio    - An ninh > Chặn thiết bị: bảng chặn, ngưỡng tự động, "Mở chặn" bắt buộc lý do (gửi lyDo), bậc 4 không có nút cho vai trò
 *               không phải Quản trị
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chay, kiem, moi } from './chung.mjs';

const tra = (r, data, status = 200, them = {}) => r.fulfill({ status, contentType: 'application/json', headers: them, body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const cho = async (dk, lan = 240) => { for (let i = 0; i < lan && !(await dk()); i += 1) await new Promise((x) => setTimeout(x, 250)); };
const GOC_GAME = 'https://nuicam3d.tsumind.com';

const CHAN_DS = [
  { ma: 'K7Q2M9XA', muc: 1, hetHan: '2099-01-01 00:00:00', chiQuanTri: 0, lyDo: 'Vượt 301 request / phút', boi: 'tu-dong', taoLuc: '2026-11-12 10:00:00', capNhatLuc: '2026-11-12 10:00:00', moBoi: null, moLyDo: null, moLuc: null },
  { ma: 'ZZZZ0001', muc: 4, hetHan: '2099-01-01 00:00:00', chiQuanTri: 1, lyDo: 'Tái phạm', boi: 'tu-dong', taoLuc: '2026-11-12 10:00:00', capNhatLuc: '2026-11-12 10:00:00', moBoi: null, moLyDo: null, moLuc: null },
];
const CH = { bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 10080, 43200], lanBac3: 4, nguongRuiRo: 60 };
const gioCot = () => Array.from({ length: 168 }, (_, i) => ({ gio: `2026-11-12 ${String(i % 24).padStart(2, '0')}`, so: { 'thong-tin': 0, nghi: 0, 'khach-la': 0, chan: 0 } }));
const TUYEN_STUDIO = (o) => [[/\/api\/studio\//, (r) => {
  const q = r.request(); const u = new URL(q.url()); const p = decodeURIComponent(u.pathname.slice('/api/studio/'.length)); const m = q.method();
  if (p === 'toi') return tra(r, { email: 'qt@xa.vn', vaiTro: [o.vaiTro], chuSoHuu: o.vaiTro === 'quan-tri', phamVi: null, csrf: 'MA-1' });
  if (p === 'an-ninh/thong-ke') return tra(r, { cot: gioCot(), dem60: {}, nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, canhBao: [] });
  if (p === 'an-ninh/dong') return tra(r, { ds: [], tiep: null });
  if (p === 'chan-ip') return tra(r, []);
  if (p === 'kiem-toan') return tra(r, { ds: [], tiep: null });
  if (p === 'chan-thiet-bi' && m === 'GET') return tra(r, CHAN_DS);
  if (p === 'chan-thiet-bi/cau-hinh') { if (m === 'PUT') o.ch = JSON.parse(q.postData()); return tra(r, o.ch ?? CH); }
  if (/^chan-thiet-bi\/[0-9A-Z]{8}\/mo$/.test(p)) { o.mo.push({ p, than: JSON.parse(q.postData()) }); return tra(r, { ma: p.split('/')[1], moLuc: '2026-11-12 10:00:00' }); }
  if (p === 'cau-hinh/bao-mat') return tra(r, {});
  if (p === 'truy-vet') return tra(r, { ma: 'MA', tuDong: false }, 201);
  return tra(r, { status: 'error', code: 'khong-tim-thay', message: 'không có' }, 404);
}]];

// ---------------------------------------------------------------- Worker thật (wrangler dev --local)
const wr = (thu, args, o = {}) => spawnSync('npx', ['wrangler', ...args], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, ...o });

export const nhom = {
  async worker() {
    console.log('WORKER THẬT (wrangler dev --local) - bắn request bằng script');
    const kho = mkdtempSync(join(tmpdir(), 'an-a-d1-'));
    const ap = wr('', ['d1', 'migrations', 'apply', 'ban-do-3d', '--local', '--persist-to', kho]);
    kiem(ap.status === 0, 'áp đủ migration (có 0023) vào D1 cục bộ', ap.status === 0 ? '' : (ap.stderr || ap.stdout).slice(-400));
    if (ap.status !== 0) return;
    const cong = 18787 + Math.floor(Math.random() * 1000);
    const tt = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(cong), '--persist-to', kho, '--var', 'PHIEN_KHOA:khoa-thu-an-a-0123456789', '--show-interactive-dev-session=false'],
      { cwd: 'workers/api', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let log = '';
    tt.stdout.on('data', (d) => { log += d; }); tt.stderr.on('data', (d) => { log += d; });
    const GOC = `http://127.0.0.1:${cong}`;
    const h = (them = {}) => ({ 'x-khach': '1', 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'Mozilla/5.0 Chrome/141 (bai thu an-a)', origin: GOC_GAME, 'accept-language': 'vi', 'content-type': 'application/json', ...them });
    try {
      await cho(async () => { try { return (await fetch(`${GOC}/api/cau-hinh-bao-mat`)).status > 0; } catch { return false; } }, 360);
      const tinHieu = { gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)', rong: 1920, cao: 1080, dpr: 1, luong: 12, ram: 8, muiGio: 'Asia/Saigon', nenTang: 'Win32', ngonNgu: 'vi-VN' };
      const a = await fetch(`${GOC}/api/ma-thiet-bi`, { method: 'POST', headers: h(), body: JSON.stringify({ tinHieu, rui: {} }) });
      const ja = await a.json().catch(() => ({}));
      const cookie = /__Host-tb=[^;]+/.exec(a.headers.get('set-cookie') ?? '')?.[0];
      kiem(a.status === 200 && /^#[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(ja?.data?.ma ?? '') && Boolean(cookie), 'xin mã: 200 + #XXXX-XXXX + cookie __Host-tb', `${a.status} ${ja?.data?.ma}`);
      const ff = await fetch(`${GOC}/api/ma-thiet-bi`, { method: 'POST', headers: h({ 'cf-connecting-ip': '203.0.113.99' }), body: JSON.stringify({ tinHieu: { ...tinHieu, gpu: 'NVIDIA GeForce RTX 3060/PCIe/SSE2', ram: 0, nenTang: 'Windows' }, rui: {} }) });
      kiem((await ff.json())?.data?.ma === ja?.data?.ma, 'Firefox cùng máy cùng mạng /24 -> cùng mã');
      const tt0 = Date.now();
      const st = [];
      // AN-B: /api/tai-nguyen nay cần chữ ký `x-ky` - bắn vào tuyến KHÔNG ký để chỉ đo ngưỡng request.
      for (let i = 0; i < 320; i += 1) st.push((await fetch(`${GOC}/api/suc-khoe`, { headers: h({ cookie }) })).status);
      const dau403 = st.indexOf(403);
      kiem(dau403 === 300 && st.slice(300).every((s) => s === 403) && st.slice(0, 300).every((s) => s !== 403), 'request thứ 301 trong một phút -> 403, mọi request sau 403', `đầu 403 ở #${dau403 + 1}; ${((Date.now() - tt0) / 1000).toFixed(1)} s`);
      const r = await fetch(`${GOC}/api/suc-khoe`, { headers: h({ cookie }) });
      const jr = await r.json().catch(() => ({}));
      kiem(r.headers.get('x-chan-tb') === ja?.data?.ma && jr?.chanTb?.muc === 1 && Math.abs(Date.parse(jr.chanTb.den) - Date.now() - 15 * 60_000) < 120_000, '403 mang mã thiết bị, bậc 1, mở lại sau ~15 phút', JSON.stringify(jr?.chanTb));
      const lai = await fetch(`${GOC}/api/ma-thiet-bi`, { method: 'POST', headers: h({ 'cf-connecting-ip': '203.0.113.200' }), body: JSON.stringify({ tinHieu, rui: {} }) });
      kiem(lai.status === 403 && lai.headers.get('x-chan-tb') === ja?.data?.ma, 'xóa cookie, xin mã lại (cùng máy cùng mạng) -> vẫn mã đó + 403', String(lai.status));
      const kt = await fetch(`${GOC}/api/kiem-trang`, { headers: h({ cookie }) });
      kiem(kt.status === 403, 'đang chặn: tải trang (kiem-trang) cũng 403', String(kt.status));
      // `d1 execute` mở cùng tệp D1 với wrangler dev - đọc SAU mọi request.
      const sql = (c) => { const x = wr('', ['d1', 'execute', 'ban-do-3d', '--local', '--persist-to', kho, '--json', '--command', c]); try { return JSON.parse(x.stdout)[0].results; } catch { return []; } };
      const vp = sql('SELECT loai, dem, muc FROM vi_pham_tan_suat');
      const ctb = sql('SELECT ma_tb, muc, boi FROM chan_thiet_bi');
      kiem(vp.length === 1 && vp[0].loai === 'api' && vp[0].muc === 1 && ctb.length === 1 && ctb[0].boi === 'tu-dong' && `#${ctb[0].ma_tb.slice(0, 4)}-${ctb[0].ma_tb.slice(4)}` === ja?.data?.ma, 'D1: MỘT dòng vi phạm (không ghi mỗi request) + một dòng chặn tự động', JSON.stringify({ vp, ctb }));
    } finally {
      try { process.kill(-tt.pid, 'SIGTERM'); } catch { /* đã thoát */ }
      if (process.env.LOG_WR) console.log(log.slice(-3000));
    }
  },

  async 'tro-choi'() {
    console.log('TRÒ CHƠI - gửi tín hiệu mã thiết bị trước truy vết');
    const thay = [];
    const p = await moi('/tham-quan.html', {
      choGame: false,
      tuyen: [
        ['**/api/ma-thiet-bi', (r) => { thay.push(['ma', JSON.parse(r.request().postData() ?? '{}')]); return tra(r, { ma: '#K7Q2-M9XA', diem: 0 }); }],
        ['**/api/truy-vet', (r) => { thay.push(['tv', null]); return tra(r, { ma: 'K7Q2M9XA', tuDong: false, thietBi: true }, 201); }],
      ],
    });
    await cho(() => thay.length >= 2);
    const [loai0, than] = thay[0] ?? [];
    kiem(loai0 === 'ma' && thay[1]?.[0] === 'tv', '/api/ma-thiet-bi đi TRƯỚC /api/truy-vet', JSON.stringify(thay.map((x) => x[0])));
    const t = than?.tinHieu ?? {};
    kiem(Object.keys(t).sort().join(',') === 'cao,dpr,gpu,luong,muiGio,nenTang,ngonNgu,ram,rong' && t.gpu.length > 0 && t.rong > 0 && t.luong > 0 && t.muiGio, 'tín hiệu đủ + chỉ đúng danh sách (GPU đọc được)', JSON.stringify(t));
    kiem(than?.rui && typeof than.rui.webdriver === 'boolean', 'gửi dấu hiệu tự động hóa (webdriver / headless)', JSON.stringify(than?.rui));
    kiem(thay.filter((x) => x[0] === 'ma').length === 1, 'xin mã MỘT lần mỗi trang (thủy vân màn tải + lớp B1 dùng chung)', String(thay.length));
    await cho(async () => (await p.evaluate(() => document.body.innerText)).includes('#K7Q2-M9XA'), 120);
    kiem((await p.evaluate(() => document.body.innerText)).includes('#K7Q2-M9XA'), 'thủy vân màn tải hiện MÃ THIẾT BỊ #K7Q2-M9XA');
    await p.context().close();
  },

  async chan() {
    console.log('TRÒ CHƠI - 403 chanTb -> màn "Kết nối bị chặn"');
    const den = new Date(Date.now() + 15 * 60_000).toISOString();
    const p = await moi('/tham-quan.html', {
      choGame: false,
      tuyen: [['**/api/ma-thiet-bi', (r) => r.fulfill({ status: 403, contentType: 'application/json', headers: { 'x-chan-tb': '#K7Q2-M9XA' }, body: JSON.stringify({ status: 'error', message: 'x', chanTb: { ma: 'K7Q2M9XA', den, muc: 1, ip: false } }) })]],
    });
    await p.waitForSelector('#ket-noi-bi-chan', { timeout: 120000 }).catch(() => null);
    const chu = await p.locator('#ket-noi-bi-chan').innerText().catch(() => '');
    kiem(chu.includes('#K7Q2-M9XA') && /quá nhiều yêu cầu/.test(chu) && /Tự gỡ lúc/.test(chu), 'màn chặn: mã thiết bị + lý do chung + giờ tự gỡ (không lộ ghi chú quản trị)', chu.replace(/\s+/g, ' ').slice(0, 200));
    await p.context().close();
  },

  async studio() {
    console.log('STUDIO - An ninh > Chặn thiết bị');
    for (const vaiTro of ['quan-tri', 'an-ninh-chan']) {
      const o = { vaiTro, mo: [], ch: null };
      const p = await moi('/an-ninh/chan-thiet-bi', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN_STUDIO(o) });
      await p.waitForSelector('#an-ninh-chan-thiet-bi td:has-text("#K7Q2-M9XA")', { timeout: 120000 }).catch(() => null);
      const bang = p.locator('#an-ninh-chan-thiet-bi');
      kiem(await bang.locator('td:has-text("#K7Q2-M9XA")').count() === 1 && await bang.locator('td:has-text("Tự động")').count() >= 1, `${vaiTro}: bảng chặn hiện mã + "Tự động"`);
      const nutBac4 = await bang.locator('tr:has-text("#ZZZZ-0001") button:has-text("Mở chặn")').count();
      kiem(nutBac4 === (vaiTro === 'quan-tri' ? 1 : 0), `${vaiTro}: nút mở chặn bậc 4 ${vaiTro === 'quan-tri' ? 'có' : 'KHÔNG có'}`);
      if (vaiTro === 'quan-tri') {
        await bang.locator('tr:has-text("#K7Q2-M9XA") button:has-text("Mở chặn")').click();
        await p.waitForSelector('#hop[open]');
        await p.click('#hop-luu');
        await p.waitForTimeout(300);
        kiem(o.mo.length === 0 && await p.locator('#hop[open]').count() === 1, 'không lý do -> trình duyệt chặn gửi (ô bắt buộc)');
        await p.fill('#hop-than input[name="lyDo"]', 'Người chơi khiếu nại, mạng trường học');
        await p.click('#hop-luu');
        await cho(() => o.mo.length > 0, 40);
        kiem(o.mo[0]?.p === 'chan-thiet-bi/K7Q2M9XA/mo' && o.mo[0]?.than?.lyDo === 'Người chơi khiếu nại, mạng trường học', 'mở chặn gửi lyDo', JSON.stringify(o.mo));
        await bang.locator('input[aria-label="Request API / phút / mã"]').fill('500');
        await bang.locator('button:has-text("Lưu ngưỡng chặn")').click();
        await cho(() => o.ch !== null, 40);
        kiem(o.ch?.apiPhut === 500 && o.ch?.trangPhut === 30 && Array.isArray(o.ch?.phut), 'lưu ngưỡng chặn tự động', JSON.stringify(o.ch));
      } else {
        kiem(await bang.locator('input[aria-label="Request API / phút / mã"]').isDisabled(), 'an-ninh-chan: ô ngưỡng khóa (không có quyền ngưỡng)');
      }
      await p.context().close();
    }
  },
};

await chay(nhom);
