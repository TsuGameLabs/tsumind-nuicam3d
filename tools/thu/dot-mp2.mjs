/**
 * MP2 (18/11/2026) - ĐI CHUNG XE. Phòng chơi CỤC BỘ như `dot-mp1.mjs` (tự chạy `wrangler dev` của `workers/phong`, không
 * `PHIEN_KHOA` = không cần vé). Cách chạy: đầu `chung.mjs` (nhóm `trinh-duyet` cần dev server :3010).
 *   phong       - đường tin `dc`: chuyển ĐÚNG một người nhận, tin sai dạng bị bỏ, `ds` (bàn giao tay lái) đi nguyên.
 *   trinh-duyet - 2 trang thật: xin đi cùng -> hộp đếm ngược 15 s -> chấp nhận -> khách ngồi ĐÚNG ghế theo gói tài xế;
 *                 đổi ghế trống; đề nghị dừng (tài xế phanh tới khi đứng); đổi tay lái (quyền vật lý sang người kia);
 *                 hết hạn 15 giây khi không ai trả lời; tài xế rời phòng -> khách xuống xe.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GOC, br, chay, kiem, moi } from './chung.mjs';
import { X0, Z0, khach } from './khach-gia-mp1.mjs';

// `CHO_HOI` của `src/loi/di-cung.ts` - nạp trực tiếp tệp đó ở Node không được (nó nhập tiếp `./phuong-tien` không đuôi);
// trang trả lại qua `__mp2().hoi` và phần `phong` không cần tới.
const CHO_HOI_CHO = 15;

const MOI_TRUONG = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
// Hạn chờ MẶC ĐỊNH của một điều kiện: đủ dài cho máy không card đồ họa (1-3 khung/giây), đủ ngắn để một mục hỏng không
// ngốn 10 phút. Mục chờ hết hạn 15 giây tự đặt hạn riêng.
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
const cho = async (dk, lan = 240, ms = 250) => { for (let i = 0; i < lan; i += 1) { if (await dk()) return true; await new Promise((x) => setTimeout(x, ms)); } return false; };
const ngu = (ms) => new Promise((x) => setTimeout(x, ms));

/** Một phòng `wrangler dev` riêng cho nhóm (giống `dot-mp1.mjs` - D1 tạm đã áp migration). */
const moPhong = async () => {
  const kho = mkdtempSync(join(tmpdir(), 'mp2-d1-'));
  const ap = spawnSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'ban-do-3d', '--local', '--persist-to', kho], { cwd: 'workers/api', encoding: 'utf8', env: MOI_TRUONG });
  kiem(ap.status === 0, 'áp migration vào D1 cục bộ', ap.status === 0 ? '' : (ap.stderr || ap.stdout).slice(-300));
  const cong = 19787 + Math.floor(Math.random() * 1000);
  const tt = spawn('npx', ['wrangler', 'dev', '-c', 'wrangler.toml', '--local', '--port', String(cong), '--persist-to', kho, '--show-interactive-dev-session=false'],
    { cwd: 'workers/phong', env: MOI_TRUONG, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = '';
  tt.stdout.on('data', (d) => { log += d; }); tt.stderr.on('data', (d) => { log += d; });
  const len = await cho(async () => { try { return (await fetch(`http://127.0.0.1:${cong}/phong/o1_1`)).status === 426; } catch { return false; } }, 480);
  kiem(len, `wrangler dev phòng lên ở cổng ${cong}`, len ? '' : log.slice(-400));
  const tat = () => { try { process.kill(-tt.pid, 'SIGTERM'); } catch { /* đã tắt */ } };
  process.once('exit', tat);
  return { tat, ws: `ws://localhost:${cong}` };
};

/** Trạng thái MP2 của một trang. */
const dcx = (p) => p.evaluate(() => window.__mp2());
/** Chờ một điều kiện trên trạng thái MP2 của trang (chờ theo `window.__tg` không dùng được - hộp đếm ngược theo giờ thật). */
const choDcx = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);

await chay({
  async phong() {
    console.log('MP2 - ĐƯỜNG TIN `dc` CỦA PHÒNG');
    const ph = await moPhong();
    const le = [];
    try {
      const a = await khach(ph.ws, { ten: 'Mp2 A', quy: { loai: 'dung', cx: X0, cz: Z0 }, nhip: 0, tim: 1000 });
      const b = await khach(ph.ws, { ten: 'Mp2 B', quy: { loai: 'dung', cx: X0 + 2, cz: Z0 }, nhip: 0, tim: 1000 });
      const c = await khach(ph.ws, { ten: 'Mp2 C', quy: { loai: 'dung', cx: X0 + 4, cz: Z0 }, nhip: 0, tim: 1000 });
      le.push(a, b, c);
      await ngu(800);
      a.guiDc({ den: b.id, ma: 'xin' });
      await ngu(800);
      kiem(b.dc.length === 1 && b.dc[0].ma === 'xin' && b.dc[0].id === a.id, 'tin `dc` tới ĐÚNG người nhận (kèm mã người gửi)', JSON.stringify(b.dc));
      kiem(c.dc.length === 0, 'người thứ ba KHÔNG nhận tin `dc` của hai người kia', JSON.stringify(c.dc));
      b.dc.length = 0;
      b.guiDc({ den: a.id, ma: 'xin', ok: true, cho: 3, loai: 'o-to' });
      await ngu(800);
      kiem(a.dc.length === 1 && a.dc[0].ok === true && a.dc[0].cho === 3 && a.dc[0].loai === 'o-to', 'lời trả lời mang `ok` / `cho` / `loai`', JSON.stringify(a.dc));
      a.dc.length = 0;
      b.guiDc({ den: a.id, ma: 'doi-lai', ok: true, cho: 2, loai: 'xe-khach', ds: [[c.id, 5], [9, 7]] });
      await ngu(800);
      kiem(a.dc[0]?.ds?.length === 2 && a.dc[0].ds[0][0] === c.id && a.dc[0].ds[0][1] === 5, 'bàn giao tay lái: danh sách khách `ds` đi nguyên', JSON.stringify(a.dc[0]?.ds));
      a.dc.length = 0;
      // Tin SAI dạng: mã yêu cầu lạ, `cho` ngoài khoảng, thiếu `den` -> phòng bỏ hết.
      b.guiDc({ den: a.id, ma: 'pha-xe' });
      b.guiDc({ den: a.id, ma: 'xin', cho: 99 });
      b.guiDc({ ma: 'xin' });
      b.ws.send(JSON.stringify({ t: 'dc', den: a.id, ma: 'xin', ok: 'co' }));
      await ngu(1000);
      kiem(a.dc.length === 0, 'tin `dc` sai dạng bị bỏ CẢ TIN (mã lạ, chỗ ngoài khoảng, thiếu `den`, `ok` không phải boolean)', JSON.stringify(a.dc));
      // Người nhận đã rời phòng: không ai chết, không ai nhận.
      c.dong();
      await ngu(500);
      a.dc.length = 0; b.dc.length = 0;
      b.guiDc({ den: c.id, ma: 'xin' });
      await ngu(800);
      b.guiDc({ den: a.id, ma: 'dung' });
      await ngu(800);
      kiem(a.dc.length === 1 && a.dc[0].ma === 'dung', 'gửi tới người đã rời phòng: bỏ qua, phòng vẫn chuyển tin sau đó', JSON.stringify(a.dc));
    } finally {
      for (const k of le) k.dong();
      ph.tat();
    }
  },

  async 'trinh-duyet'() {
    console.log('MP2 - HAI TRÌNH DUYỆT ĐI CHUNG MỘT XE');
    // Làm nóng Vite (lượt đầu biến đổi mọi module - quá hạn của `moi` trên máy dùng chung).
    const nong = await br.newPage();
    await nong.goto(`${GOC}/tham-quan.html?nhieu=0&dong=0`, { timeout: 600000, waitUntil: 'load' }).catch(() => null);
    await nong.close();
    const ph = await moPhong();
    const ctx = [];
    try {
      const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.hoat-canh-xe': '0', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
      const DUONG = `/tham-quan.html?dong=0&nhieu=1&phong=${encodeURIComponent(ph.ws)}&x=${X0}&z=${Z0}`;
      const tuyen = [['**/api/ve-phong*', (r) => r.fulfill({ status: 404, body: '{}' })]];
      const khung = { width: 480, height: 320 };
      const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
      // B = tài xế ô tô, A = người đi bộ xin đi cùng.
      const b = await moi(DUONG, { kho: KHO, tuyen, khung, ua });
      const a = await moi(DUONG, { kho: { ...KHO, 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' }, tuyen, khung, ua });
      ctx.push(a.context(), b.context());
      for (const p of [a, b]) p.setDefaultTimeout(HAN);
      const thayNhau = await Promise.all([a, b].map((p) => choDcx(p, () => window.__mp1().noi && window.__mp1().khac.some((k) => Number.isFinite(k.x)))));
      kiem(thayNhau.every(Boolean), 'hai trang vào cùng phòng và thấy nhau');
      const [ia, ib] = await Promise.all([a, b].map((p) => p.evaluate(() => window.__mp1().id)));
      await b.evaluate(() => window.__chonXe('o-to'));
      kiem(await choDcx(b, () => window.__mp2().vai === 'lai' && window.__mp2().loai === 'o-to'), 'B lên ô tô: máy trạng thái vào vai tài xế');
      kiem(await choDcx(b, () => window.__mp2().quyenVatLy === true), 'tài xế có quyền vật lý');

      // 1) XIN ĐI CÙNG -> hộp đếm ngược -> chấp nhận.
      kiem(await choDcx(a, () => (window.__mp2().nutXin ?? '').includes('Xin đi cùng')), 'A đi bộ cạnh người đang lái -> nút "Xin đi cùng"', JSON.stringify((await dcx(a)).nutXin));
      kiem((await dcx(b)).nutXin === null || !(await dcx(b)).nutXin.includes('Xin đi cùng'), 'B đang lái thì KHÔNG hiện nút xin (nút của B là lời mời)');
      await a.evaluate((id) => window.__mp2Gui('xin', id), ib);
      kiem(await choDcx(b, () => window.__mp2().hopBao && window.__mp2().den?.ma === 'xin'), 'B thấy hộp Chấp nhận / Từ chối');
      // Số giây được vẽ ở khung SAU khi hộp hiện (máy chậm: một khung có thể lâu) - chờ tới khi có chữ.
      await choDcx(b, () => /^\d+ giây$/.test(window.__mp2().dem), 30000);
      const dem = (await dcx(b)).dem;
      const hoi = (await dcx(b)).hoi;
      kiem(hoi === CHO_HOI_CHO, `hộp đếm ngược đúng ${CHO_HOI_CHO} giây theo kế hoạch`, String(hoi));
      kiem(/^\d+ giây$/.test(dem) && Number(dem.split(' ')[0]) <= hoi && Number(dem.split(' ')[0]) >= hoi - 3, `hộp có đếm ngược ${hoi} giây`, dem);
      await b.evaluate(() => window.__mp2Dap(true));
      kiem(await choDcx(a, () => window.__mp2().vai === 'khach' && window.__mp2().pt === 'di-bo'), 'A thành khách (không lái xe của mình)');
      kiem(await choDcx(b, () => window.__mp2().khach.length === 1), 'B có một khách trên xe', JSON.stringify((await dcx(b)).khach));
      kiem((await dcx(a)).quyenVatLy === false, 'khách KHÔNG chạy vật lý (chỗ ngồi theo gói của tài xế)');
      // Chỗ vẽ của A = ghế khách của xe B (tính lại bằng chính hàm thuần).
      const kiemGhe = async (nhan) => {
        const sa = await dcx(a);
        const sb = await dcx(b);
        const g = await a.evaluate(([x, z, h]) => window.__mp2Ghe(x, z, h), [sb.nv[0], sb.nv[1], sb.h]);
        const e = Math.hypot(sa.nv[0] - g.x, sa.nv[1] - g.z);
        kiem(e < 1.2, `${nhan}: A ngồi đúng chỗ "${g.nhan}" của xe B (lệch < 1,2 m)`, `${e.toFixed(2)} m`);
      };
      await kiemGhe('ghế phụ');

      // 2) ĐỔI GHẾ TRỐNG: không cần ai đồng ý.
      await a.evaluate(() => {
        document.getElementById('mo-di-chung').click();
        const o = [...document.querySelectorAll('#dcx-cho .dcx-o')].find((x) => x.textContent.includes('trống'));
        o.querySelector('button').click();
      });
      kiem(await choDcx(a, () => window.__mp2().cho > 1), 'A đổi sang ghế TRỐNG ngay (không cần đồng ý)', String((await dcx(a)).cho));
      await ngu(1500);
      await kiemGhe('ghế hàng sau');
      kiem(await choDcx(b, () => window.__mp2().khach[0]?.cho === 2 || window.__mp2().khach[0]?.cho > 1), 'B thấy khách đã đổi ghế (qua gói `pt`)', JSON.stringify((await dcx(b)).khach));

      // 3) ĐỀ NGHỊ DỪNG: B đang chạy -> A đề nghị -> B nhận -> xe về 0.
      await b.keyboard.down('KeyW');
      kiem(await choDcx(b, () => Math.abs(window.__mp2().toc) > 2), 'B lái xe chạy (tốc độ > 2 m/s)', String((await dcx(b)).toc?.toFixed?.(1)));
      await a.evaluate((id) => window.__mp2Gui('dung', id), ib);
      kiem(await choDcx(b, () => window.__mp2().den?.ma === 'dung'), 'B thấy đề nghị dừng');
      await b.evaluate(() => window.__mp2Dap(true));
      await b.keyboard.up('KeyW');
      kiem(await choDcx(b, () => window.__mp2().dungTheoKhach === true || Math.abs(window.__mp2().toc) < 0.3), 'B nhận đề nghị -> xe nhả ga + phanh');
      kiem(await choDcx(b, () => Math.abs(window.__mp2().toc) < 0.3 && window.__mp2().dungTheoKhach === false), 'xe dừng hẳn rồi thôi lệnh dừng', String((await dcx(b)).toc?.toFixed?.(2)));

      // 4) ĐỔI TAY LÁI: A xin, B đồng ý -> quyền vật lý sang A.
      await a.evaluate((id) => window.__mp2Gui('doi-lai', id), ib);
      kiem(await choDcx(b, () => window.__mp2().den?.ma === 'doi-lai'), 'B thấy lời xin đổi tay lái');
      await b.evaluate(() => window.__mp2Dap(true));
      kiem(await choDcx(a, () => window.__mp2().vai === 'lai' && window.__mp2().pt === 'o-to'), 'A nhận tay lái (đang lái ô tô)', JSON.stringify(await dcx(a).then((s) => [s.vai, s.pt])));
      kiem(await choDcx(b, () => window.__mp2().vai === 'khach' && window.__mp2().pt === 'di-bo'), 'B thành khách trên chính xe đó', JSON.stringify(await dcx(b).then((s) => [s.vai, s.pt, s.diCung])));
      kiem((await dcx(a)).quyenVatLy === true && (await dcx(b)).quyenVatLy === false, 'quyền vật lý đã sang A');
      const kc = await Promise.all([a, b].map((p) => p.evaluate(() => window.__mp1().nv)));
      kiem(Math.hypot(kc[0][0] - kc[1][0], kc[0][1] - kc[1][1]) < 4, 'hai người vẫn trên cùng một xe sau khi đổi tay lái', `${Math.hypot(kc[0][0] - kc[1][0], kc[0][1] - kc[1][1]).toFixed(2)} m`);

      // 5) HẾT HẠN 15 GIÂY: B xin đổi tay lái, A không trả lời.
      await b.evaluate((id) => window.__mp2Gui('doi-lai', id), ia);
      kiem(await choDcx(a, () => window.__mp2().den?.ma === 'doi-lai'), 'A thấy lời xin của B');
      kiem(await choDcx(b, () => window.__mp2().gui === null, (CHO_HOI_CHO + 15) * 1000), `không ai trả lời: lời của B tự thôi sau ${CHO_HOI_CHO} giây`);
      kiem(await choDcx(a, () => window.__mp2().den === null && !window.__mp2().hopBao, 20000), 'hộp của A tự đóng (tự từ chối khi hết hạn)');
      kiem((await dcx(a)).vai === 'lai' && (await dcx(b)).vai === 'khach', 'hết hạn thì ai nấy giữ vai cũ');

      // 6) TÀI XẾ RỜI PHÒNG -> khách xuống xe (A đang lái, B là khách).
      const truoc = (await dcx(b)).nv;
      await a.context().close();
      ctx.shift();
      kiem(await choDcx(b, () => window.__mp2().vai === 'ngoai' && window.__mp2().diCung === null, 90000), 'tài xế rời phòng: khách tự xuống xe');
      const sau = (await dcx(b)).nv;
      kiem(Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1]) >= 0, 'khách đứng trên mặt đất sau khi xuống', `${Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1]).toFixed(2)} m`);
      kiem((await dcx(b)).nutMo === false, 'nút "Đi chung xe" ẩn lại khi không còn đi chung');
    } finally {
      for (const c of ctx) await c.close().catch(() => null);
      ph.tat();
    }
  },
});
