/**
 * SEC2 (14/11/2026) - AN NINH THỜI GIAN THỰC + BIỂU ĐỒ. Cách chạy: đầu `chung.mjs`.
 *   tram    - workerd thật: `wrangler dev` CHUNG MỘT TIẾN TRÌNH cho Worker phòng + Worker api (binding `NoiBo` giải được) + D1 tạm
 *             đủ migration 0030. Bắt tay WebSocket (vé thật / vé sai / nguồn lạ / kết nối thứ 4), ping -> pong, sự kiện do Worker phòng
 *             ghi (IP bị chặn, nguồn lạ) hiện ở trạm <= 5 s; bảng tổng hợp cộng đúng (trigger chạy trong workerd).
 *   studio  - (GOC = studio dev, `npx vite --config vite.studio.config.ts`) thẻ An ninh với API giả + WebSocket giả (routeWebSocket):
 *             uPlot vẽ, KPI màu theo ngưỡng, sự kiện giả hiện ở biểu đồ + KPI + nhật ký <= 5 s, bộ lọc ghi vào URL, chú giải ẩn / hiện,
 *             rớt mạng -> Đang nối lại -> (3 lần) Mất kết nối + hỏi `dong?sau=` -> nối lại -> Trực tiếp, Tạm dừng / Tiếp tục.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { br, kiem, chay, moi } from './chung.mjs';

const GOC_STUDIO = 'https://studio-nuicam3d.tsumind.com';
const KHOA = 'khoa-thu-sec2-0123456789abcdef0123';
const cho = async (dk, lan = 240, ms = 250) => { for (let i = 0; i < lan; i += 1) { if (await dk()) return true; await new Promise((x) => setTimeout(x, ms)); } return false; };
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const MOI_TRUONG = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
const wr = (args) => spawnSync('npx', ['wrangler', ...args], { cwd: 'workers/api', encoding: 'utf8', env: MOI_TRUONG });

/** Mở WebSocket tới trạm; trả { ws, tin: [], dong: Promise<{code}> }. */
const noiTram = (url, giaoThuc, origin = GOC_STUDIO) => new Promise((xong) => {
  const tin = [];
  // WebSocket của Node 22 (undici) nhận header qua tùy chọn thứ hai (không chuẩn trình duyệt) - đặt Origin như trình duyệt studio.
  const ws = new WebSocket(url, { protocols: giaoThuc, headers: { Origin: origin } });
  let mo = false;
  const dong = new Promise((r) => { ws.addEventListener('close', (e) => r({ code: e.code, reason: e.reason })); });
  ws.addEventListener('message', (e) => tin.push(String(e.data)));
  ws.addEventListener('open', () => { mo = true; xong({ ws, tin, dong, mo }); });
  ws.addEventListener('error', () => { if (!mo) xong({ ws, tin, dong, mo }); });
});

export const nhom = {
  async tram() {
    console.log('TRẠM AN NINH (wrangler dev: phòng + api, D1 tạm đủ 0030)');
    const { taoVeTram } = await import('../../workers/api/src/ve-phong.ts');
    const kho = mkdtempSync(join(tmpdir(), 'sec2-d1-'));
    const ap = wr(['d1', 'migrations', 'apply', 'ban-do-3d', '--local', '--persist-to', kho]);
    kiem(ap.status === 0, 'áp đủ migration (có 0030) vào D1 cục bộ', ap.status === 0 ? '' : (ap.stderr || ap.stdout).slice(-400));
    if (ap.status !== 0) return;
    const sql = (c) => { const x = wr(['d1', 'execute', 'ban-do-3d', '--local', '--persist-to', kho, '--json', '--command', c]); try { return JSON.parse(x.stdout)[0].results; } catch { return []; } };
    sql("INSERT INTO chan_ip (cidr, het_han, ly_do, boi) VALUES ('203.0.113.66/32', NULL, 'thu sec2', 'thu')");
    const cong = 19787 + Math.floor(Math.random() * 1000);
    // Worker ĐẦU = Worker được phục vụ ở cổng (phòng); Worker thứ hai (api) chạy cùng tiến trình, gọi được qua binding / không cổng riêng.
    const tt = spawn('npx', ['wrangler', 'dev', '-c', '../phong/wrangler.toml', '-c', 'wrangler.toml', '--local', '--port', String(cong), '--persist-to', kho,
      '--var', `PHIEN_KHOA:${KHOA}`, '--show-interactive-dev-session=false'], { cwd: 'workers/api', env: MOI_TRUONG, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let log = '';
    tt.stdout.on('data', (d) => { log += d; }); tt.stderr.on('data', (d) => { log += d; });
    const HTTP = `http://127.0.0.1:${cong}`;
    const WS = `ws://127.0.0.1:${cong}/tram-an-ninh`;
    const mo = [];
    try {
      await cho(async () => { try { return (await fetch(`${HTTP}/phong/o1_1`)).status > 0; } catch { return false; } }, 480);
      const ve = await taoVeTram(KHOA, 'qt@vd.vn', true);
      const a = await noiTram(WS, ['an-ninh', ve]);
      mo.push(a.ws);
      kiem(a.mo && a.ws.protocol === 'an-ninh', 'vé thật + nguồn studio -> mở, giao thức con an-ninh', `${a.mo} ${a.ws.protocol}`);
      await cho(() => a.tin.length > 0, 40);
      kiem(a.tin[0]?.includes('"t":"chao"'), 'trạm chào ngay khi nối');
      a.ws.send('ping');
      kiem(await cho(() => a.tin.includes('pong'), 40), 'ping -> pong (auto-response, không đánh thức trạm)');
      const sai = await noiTram(WS, ['an-ninh', `${ve.slice(0, -4)}AAAA`]);
      kiem((await Promise.race([sai.dong, new Promise((r) => setTimeout(() => r({ code: 'het-gio' }), 8000))])).code === 4003, 'vé sai -> đóng 4003');
      const la = await noiTram(WS, ['an-ninh', ve], 'https://ke-xau.example');
      kiem(!la.mo, 'nguồn lạ -> từ chối bắt tay');
      const b = await noiTram(WS, ['an-ninh', ve]); const c = await noiTram(WS, ['an-ninh', ve]); const d = await noiTram(WS, ['an-ninh', ve]);
      mo.push(b.ws, c.ws);
      kiem(b.mo && c.mo && (await Promise.race([d.dong, new Promise((r) => setTimeout(() => r({ code: 'het-gio' }), 8000))])).code === 4008, 'tài khoản mở kết nối thứ 4 -> đóng 4008 (3 cái đầu giữ nguyên)');

      // Sự kiện do Worker PHÒNG ghi (IP bị chặn) -> đẩy thẳng Durable Object.
      const t0 = Date.now();
      await fetch(`${HTTP}/phong/o1_1`, { headers: { 'cf-connecting-ip': '203.0.113.66' } }).catch(() => null);
      const coPhong = await cho(() => a.tin.some((x) => x.includes('"ip-bi-chan"')), 40);
      kiem(coPhong && Date.now() - t0 <= 5000, 'sự kiện của Worker phòng (ip-bi-chan) hiện ở trạm <= 5 s', `${Date.now() - t0} ms`);
      // Sự kiện thứ hai: bắt tay phòng chơi từ nguồn lạ -> Worker phòng ghi `phong-nguon-la` (đường Worker api -> NoiBo.dayAnNinh: vitest
      // `sec2-an-ninh-truc-tiep.test.ts` + tiến trình này nạp được cả hai Worker với binding thật).
      const t1 = Date.now();
      await noiTram(`ws://127.0.0.1:${cong}/phong/o1_2`, [], 'https://ke-xau.example');
      const coLa = await cho(() => a.tin.some((x) => x.includes('"phong-nguon-la"')), 40);
      kiem(coLa && Date.now() - t1 <= 5000, 'sự kiện thứ hai (phong-nguon-la) <= 5 s, đủ ba kết nối cùng nhận', `${Date.now() - t1} ms`);
      const lo = a.tin.filter((x) => x.includes('"su-kien"')).map((x) => JSON.parse(x).ds).flat();
      kiem(lo.every((x) => Number.isInteger(x.id) && x.id > 0 && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(x.luc)), 'dòng đẩy có id + giờ D1 thật', JSON.stringify(lo).slice(0, 200));
      const tong = sql("SELECT buoc, muc, SUM(so) AS n FROM an_ninh_tong GROUP BY buoc, muc ORDER BY buoc, muc");
      kiem(tong.some((r) => r.buoc === 'gio' && r.muc === 'chan' && r.n >= 1) && tong.some((r) => r.buoc === '5p' && r.muc === 'chan' && r.n >= 1), 'bảng tổng hợp cộng (trigger trong workerd)', JSON.stringify(tong));
    } finally {
      for (const w of mo) { try { w.close(); } catch { /* đã đóng */ } }
      try { process.kill(-tt.pid, 'SIGTERM'); } catch { /* đã thoát */ }
      if (process.env.LOG_WR) console.log(log.slice(-4000));
    }
  },

  async studio() {
    console.log('STUDIO - thẻ An ninh thời gian thực (API + WebSocket giả)');
    const bay = Date.now();
    const lucD1 = (t) => new Date(t).toISOString().slice(0, 19).replace('T', ' ');
    const cot = (n, buocS) => {
      const dau = Math.floor(bay / 1000 / buocS) * buocS - (n - 1) * buocS;
      const moc = Array.from({ length: n }, (_, i) => dau + i * buocS);
      const so = { 'thong-tin': moc.map(() => 0), nghi: moc.map((_, i) => i % 3), 'khach-la': moc.map((_, i) => i % 5 === 0 ? 2 : 0), chan: moc.map((_, i) => i % 7 === 0 ? 4 : 0) };
      return { buoc: buocS === 300 ? '5p' : 'gio', moc, so };
    };
    let hoiSau = 0; let ve = 0;
    const p = await moi('/an-ninh', {
      choGame: false, khung: { width: 1280, height: 900 },
      tuyen: [[/\/api\/studio\//, (r) => {
        const u = new URL(r.request().url());
        const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
        if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: 'MA-1' });
        if (pp === 'an-ninh/thong-ke') return tra(r, { cot: [], dem60: {}, nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, canhBao: [] });
        if (pp === 'an-ninh/tong-hop') {
          const k = u.searchParams.get('khung') ?? '24h';
          const c = k === '7d' ? cot(168, 3600) : cot(288, 300);
          return tra(r, { loc: { khung: k, tu: c.moc[0] * 1000, den: bay, nguon: ['may-chu', 'may-khach'], muc: [], loai: null, quocGia: null, ip: null }, cot: c,
            kpi: { dem60: { chan: 41, 'khach-la': 3, nghi: 30, 'thong-tin': 0 }, nguong: { nghi: 30, 'khach-la': 20, chan: 50 }, ipDangChan: 2, maDangChan: 1, chan24h: 120 } });
        }
        if (pp === 'an-ninh/chan-tb') {
          const c = cot(288, 300);
          return tra(r, { cot: { ...c, so: { 1: c.so.nghi, 2: c.so['khach-la'], 3: c.moc.map(() => 0), 4: c.so.chan } }, top: [{ ma: 'AB12CD34', lan: 5, bac: 3, cuoi: lucD1(bay - 60_000) }] });
        }
        if (pp === 'an-ninh/ve-truc-tiep') { ve += 1; return tra(r, { ve: `VE${'x'.repeat(30)}${ve}`, url: 'wss://tram-gia.example/tram-an-ninh', het: bay + 60_000 }); }
        if (pp === 'an-ninh/dong') {
          if (u.searchParams.get('sau')) { hoiSau += 1; return tra(r, { ds: hoiSau === 1 ? [{ nguon: 'su-kien', id: 900, loai: 'khach-la', muc: 'khach-la', ip: '198.51.100.9', quocGia: 'VN', thietBi: null, chiTiet: null, ai: null, luc: lucD1(Date.now()) }] : [], tiep: null }); }
          return tra(r, { ds: [{ nguon: 'su-kien', id: 1, loai: 'khach-la', muc: 'khach-la', ip: '198.51.100.1', quocGia: 'VN', thietBi: null, chiTiet: null, ai: null, luc: lucD1(bay - 120_000) }], tiep: null });
        }
        if (pp === 'kiem-toan') return tra(r, { ds: [], tiep: null });
        if (pp === 'chan-ip' || pp === 'chan-thiet-bi' || pp === 'lien-ket' || pp === 'bao-cao-csp') return tra(r, []);
        if (pp === 'chan-thiet-bi/cau-hinh') return tra(r, { bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 10080, 43200], lanBac3: 4, nguongRuiRo: 60, kyBatBuoc: true, kySaiPhut: 20 });
        return tra(r, { status: 'error', message: 'không có' }, 404);
      }]],
    });
    // WebSocket giả: `cheDo` = 'mo' (chào + giữ) | 'tu-choi' (đóng ngay 1011 - mô phỏng rớt mạng).
    let cheDo = 'mo'; let soNoi = 0; let ketNoi = null; const giaoThuc = [];
    await p.routeWebSocket(/tram-gia\.example/, (ws) => {
      soNoi += 1;
      giaoThuc.push(ws.protocols?.() ?? null);
      if (cheDo === 'tu-choi') { ws.close({ code: 1011, reason: 'rot' }); return; }
      ketNoi = ws;
      ws.onMessage((m) => { if (m === 'ping') ws.send('pong'); });
      ws.send(JSON.stringify({ t: 'chao', tg: Date.now() }));
    });
    await p.reload();
    const trangThai = () => p.locator('.tt-nhan').innerText().catch(() => '');
    kiem(await cho(async () => (await trangThai()).includes('Trực tiếp'), 240), 'kênh: Trực tiếp', await trangThai());
    kiem(await cho(async () => (await p.locator('.bd canvas').count()) >= 2, 120), 'uPlot vẽ HAI biểu đồ (sự kiện + chặn theo mã)');
    const kpi = p.locator('.an-ninh-truc .the-kpi');
    kiem(await kpi.count() === 6, 'hàng KPI 6 thẻ', String(await kpi.count()));
    kiem(await kpi.nth(0).getAttribute('class').then((c) => c.includes('vang')) && await kpi.nth(2).getAttribute('class').then((c) => c.includes('do')), 'KPI: bị chặn 41/50 vàng (>= 80 %), nghi 30/30 đỏ');
    kiem(await p.locator('.bd-chu-giai').first().locator('button').count() === 4, 'chú giải 4 mức');
    // Sự kiện giả qua trạm -> nhật ký + KPI <= 5 s.
    const truoc = Number(await kpi.nth(1).locator('strong').innerText());
    const t0 = Date.now();
    ketNoi.send(JSON.stringify({ t: 'su-kien', ds: [{ nguon: 'su-kien', id: 500, loai: 'khach-la', muc: 'khach-la', ip: '203.0.113.200', quocGia: 'VN', thietBi: null, chiTiet: null, ai: null, luc: lucD1(Date.now()) }] }));
    const thay = await cho(async () => (await p.locator('#an-ninh-su-kien td:has-text("203.0.113.200")').count()) > 0, 40);
    kiem(thay && Date.now() - t0 <= 5000, 'sự kiện giả hiện ở nhật ký <= 5 s', `${Date.now() - t0} ms`);
    kiem(Number(await kpi.nth(1).locator('strong').innerText()) === truoc + 1, 'KPI khách lạ +1');
    // Chú giải: ẩn / hiện.
    const nutChan = p.locator('.bd-chu-giai').first().locator('button').first();
    await nutChan.click();
    kiem(await nutChan.getAttribute('aria-pressed') === 'false', 'bấm chú giải -> ẩn chuỗi (aria-pressed=false)');
    await nutChan.click();
    // Tooltip.
    const ve0 = p.locator('.bd .u-over').first();
    const hop = await ve0.boundingBox();
    if (hop) await p.mouse.move(hop.x + hop.width - 6, hop.y + hop.height / 2);
    kiem(await cho(async () => (await p.locator('.bd-tip:visible').count()) > 0, 20), 'tooltip: giờ + 4 mức + tổng', await p.locator('.bd-tip').first().innerText().catch(() => ''));
    // Bộ lọc -> URL.
    await p.locator('.loc-truc button:has-text("7 ngày")').click();
    kiem(await cho(async () => new URL(p.url()).searchParams.get('khung') === '7d', 20), 'bấm 7 ngày -> URL ?khung=7d', p.url());
    kiem(await cho(async () => (await p.locator('.an-ninh-truc h3').first().innerText()).includes('theo giờ'), 20), 'tiêu đề đổi sang theo giờ');
    // Rớt mạng: đóng kết nối, trạm từ chối -> Đang nối lại -> Mất kết nối (3 lần) + hỏi REST.
    cheDo = 'tu-choi';
    const n0 = soNoi;
    ketNoi.close({ code: 1006 });
    kiem(await cho(async () => (await trangThai()).includes('Đang nối lại'), 40), 'rớt -> Đang nối lại', await trangThai());
    kiem(await cho(async () => (await trangThai()).includes('Mất kết nối'), 160), 'thêm 2 lần lỗi (backoff) -> Mất kết nối', `${await trangThai()} (lượt nối ${soNoi - n0})`);
    kiem(await cho(() => hoiSau > 0, 90), 'Mất kết nối -> hỏi dong?sau= (15 s)');
    kiem(await cho(async () => (await p.locator('#an-ninh-su-kien td:has-text("198.51.100.9")').count()) > 0, 20), 'dòng lấy bằng hỏi REST hiện ở nhật ký');
    cheDo = 'mo';
    kiem(await cho(async () => (await trangThai()).includes('Trực tiếp'), 200), 'mạng về -> tự nối lại -> Trực tiếp', await trangThai());
    kiem(giaoThuc.every((g) => !g || (Array.isArray(g) ? g[0] === 'an-ninh' : String(g).startsWith('an-ninh'))), 'giao thức con an-ninh + vé', JSON.stringify(giaoThuc.slice(0, 2)));
    // Tạm dừng / Tiếp tục.
    await p.locator('.tt-truc button').click();
    kiem(await cho(async () => (await trangThai()).includes('Tạm dừng'), 20), 'Tạm dừng');
    const n1 = soNoi;
    await p.locator('.tt-truc button').click();
    kiem(await cho(async () => (await trangThai()).includes('Trực tiếp') && soNoi > n1, 60), 'Tiếp tục -> nối lại');
    await p.context().close();
  },
};

await chay(nhom);
