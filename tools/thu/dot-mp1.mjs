/**
 * MP1 (16/11/2026) - ĐỒNG BỘ THỜI GIAN THỰC. Phòng chơi CỤC BỘ: bài thử tự chạy `wrangler dev` của `workers/phong` (workerd thật,
 * D1 tạm, KHÔNG `PHIEN_KHOA` = không cần vé) ở một cổng ngẫu nhiên rồi tắt theo nhóm tiến trình của chính nó. Cách chạy: đầu
 * `chung.mjs` (nhóm `trinh-duyet` cần dev server :3010; nhóm `phong` thì không). Khách giả: `khach-gia-mp1.mjs` (4 worker thread).
 *   phong       - TẢI NẶNG 20 khách giả đi vòng 20 Hz cạnh nhau: mỗi khách nhận gói của đủ 19 người kia, ping -> pong; trễ / nhịp chỉ IN
 *                 (wrangler dev qua proxy trên máy dùng chung không đại diện production; `TRE_TRAN=150` thì chặn). TẢI THƯỜNG 5 khách:
 *                 delta (trạng thái chỉ ở gói khóa);
 *                 LƯỚI QUAN TÂM: khách ở xa (> 2 ô 64 m) chỉ nhận ~1 gói / giây / người; máy khách JSON cũ (gt 1) nhận tin `vt`
 *                 JSON <= 4 / giây và gói của nó tới khách nhị phân; người mới vào thấy NGAY người đứng yên (chỗ trong `chao-mung`);
 *                 hạn mức 30 gói / giây / người.
 *   trinh-duyet - 2 trang trò chơi thật + 20 khách giả: hai trang thấy nhau + đủ khách; chấm mạng có số; chỗ vẽ khách đi vòng khớp
 *                 quỹ đạo thật ở mốc vẽ (nội suy 100 ms trên đồng hồ chung); người đứng yên vào trước vẫn hiện; xe + đèn pha + còi +
 *                 phanh của khách giả tới trang (còi kêu ở máy nghe); trang A đi rồi dừng thì trang B thấy A đúng chỗ.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GOC, br, chay, kiem, moi } from './chung.mjs';
import { HAN_NHI_PHAN, NGOAI_SUY_TOI_DA } from '../../src/loi/dong-bo.ts';
import { X0, Z0, chayNhom, khach, quyDao } from './khach-gia-mp1.mjs';

const MOI_TRUONG = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
const TRE_TRAN = Number(process.env.TRE_TRAN ?? 150);
const cho = async (dk, lan = 240, ms = 250) => { for (let i = 0; i < lan; i += 1) { if (await dk()) return true; await new Promise((x) => setTimeout(x, ms)); } return false; };
const ngu = (ms) => new Promise((x) => setTimeout(x, ms));
const phanVi = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };

/** Một phòng `wrangler dev` riêng cho nhóm (D1 tạm áp migration để bảng chặn IP có thật). */
const moPhong = async () => {
  const kho = mkdtempSync(join(tmpdir(), 'mp1-d1-'));
  const ap = spawnSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'ban-do-3d', '--local', '--persist-to', kho], { cwd: 'workers/api', encoding: 'utf8', env: MOI_TRUONG });
  kiem(ap.status === 0, 'áp migration vào D1 cục bộ', ap.status === 0 ? '' : (ap.stderr || ap.stdout).slice(-300));
  const cong = 18787 + Math.floor(Math.random() * 1000);
  const tt = spawn('npx', ['wrangler', 'dev', '-c', 'wrangler.toml', '--local', '--port', String(cong), '--persist-to', kho, '--show-interactive-dev-session=false'],
    { cwd: 'workers/phong', env: MOI_TRUONG, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = '';
  tt.stdout.on('data', (d) => { log += d; }); tt.stderr.on('data', (d) => { log += d; });
  const len = await cho(async () => { try { return (await fetch(`http://127.0.0.1:${cong}/phong/o1_1`)).status === 426; } catch { return false; } }, 480);
  kiem(len, `wrangler dev phòng lên ở cổng ${cong}`, len ? '' : log.slice(-400));
  // Tắt CẢ nhóm tiến trình do bài thử tạo (npx -> wrangler -> workerd) - nhóm riêng nhờ `detached`, không đụng tiến trình khác.
  const tat = () => { try { process.kill(-tt.pid, 'SIGTERM'); } catch { /* đã tắt */ } };
  process.once('exit', tat);
  return { tat, ws: `ws://localhost:${cong}` };
};

/** 20 khách giả chia 4 worker thread; `dac(i)` = quỹ đạo khách thứ i (`nhip` riêng nếu có). Trả { ids, batDau, xoa, so, dong }. */
const haiMuoi = async (url, dac = (i) => ({ i }), nhip = 50, tim = 0) => {
  const nhom = [];
  for (let w = 0; w < 4; w += 1) nhom.push(await chayNhom(url, Array.from({ length: 5 }, (_, j) => ({ ten: `Gia ${w * 5 + j}`, quy: dac(w * 5 + j), nhip: dac(w * 5 + j).nhip ?? nhip, tim }))));
  return {
    ids: nhom.flatMap((n) => n.ids),
    batDau: () => Promise.all(nhom.map((n) => n.batDau())),
    xoa: () => Promise.all(nhom.map((n) => n.xoa())),
    so: async () => (await Promise.all(nhom.map((n) => n.so()))).flat(),
    dong: () => Promise.all(nhom.map((n) => n.dong())),
  };
};

await chay({
  async phong() {
    console.log('MP1 - PHÒNG (workerd cục bộ, 20 khách giả nhị phân + JSON cũ)');
    const ph = await moPhong();
    let hm = null;
    const le = [];
    try {
      // TẢI NẶNG: 20 khách cùng chỗ x 20 Hz = 400 gói vào / 7.600 gói ra mỗi giây. Kiểm CHỨC NĂNG (đủ nguồn); trễ / nhịp là số đo
      // của CẢ MÁY THỬ (wrangler dev qua proxy, máy dùng chung) - chỉ chặn khi đặt TRE_TRAN (máy rảnh / đo trên phòng thật).
      hm = await haiMuoi(ph.ws);
      await hm.batDau();
      await ngu(1500);
      kiem((await hm.so()).every((k) => k.pong >= 1), 'ping -> pong mang giờ máy chủ (mọi khách)');
      await hm.xoa();
      await ngu(5000);
      const s = await hm.so();
      kiem(s.every((k) => k.nguon === 19), 'tải nặng 20 x 20 Hz: mỗi khách nhận gói của đủ 19 người kia', s.map((k) => k.nguon).join(','));
      const nhip = s.map((k) => k.nhan / 19 / 5);
      const tre = s.flatMap((k) => k.tre);
      const so = `${Math.min(...nhip).toFixed(1)}-${Math.max(...nhip).toFixed(1)} Hz nhận, trễ p50 ${phanVi(tre, 0.5).toFixed(0)} / p95 ${phanVi(tre, 0.95).toFixed(0)} ms (${tre.length} gói)`;
      if (process.env.TRE_TRAN) kiem(phanVi(tre, 0.95) < TRE_TRAN && Math.min(...nhip) > 14, `tải nặng: p95 < ${TRE_TRAN} ms + >= 15 Hz`, so);
      else console.log(`  ℹ tải nặng (chỉ số đo, TRE_TRAN= để chặn): ${so}`);
      await hm.dong();
      hm = null;
      await ngu(2000);

      // TẢI THƯỜNG: 5 khách cùng chỗ x 20 Hz (một nhóm người chơi gần nhau) - delta + các luật của phòng.
      const nho = await chayNhom(ph.ws, Array.from({ length: 5 }, (_, i) => ({ ten: `Gan ${i}`, quy: { i } })));
      hm = { ids: nho.ids, dong: nho.dong };
      await nho.batDau();
      await ngu(1500);
      await nho.xoa();
      await ngu(4000);
      const s5 = await nho.so();
      const tre5 = s5.flatMap((k) => k.tre);
      kiem(s5.every((k) => k.nguon === 4), '5 khách gần nhau: mỗi khách nhận gói của đủ 4 người kia');
      console.log(`  ℹ tải thường 5 x 20 Hz: trễ p50 ${phanVi(tre5, 0.5).toFixed(0)} / p95 ${phanVi(tre5, 0.95).toFixed(0)} ms, ${(s5.reduce((x, k) => x + k.nhan, 0) / 20 / 4).toFixed(1)} Hz nhận`);
      kiem(s5[0].khoa > 0 && s5[0].khoa < s5[0].nhan / 5, 'delta: trạng thái chỉ đi kèm gói khóa (thưa)', `${s5[0].khoa} / ${s5[0].nhan}`);

      // LƯỚI QUAN TÂM: khách ở xa (cách 500 m, cùng ô phòng 600 m) - 5 người gần nhau gửi 20 Hz chỉ nhận ~1 gói / giây / người.
      const xa = (await khach(ph.ws, { ten: 'Xa', quy: { loai: 'dung', cx: X0 + 400, cz: Z0 + 300 }, nhip: 100 })).batDau();
      le.push(xa);
      await ngu(1500);
      xa.nhan.length = 0;
      await ngu(5000);
      const hzXa = xa.nhan.length / 5 / 5;
      kiem(hzXa <= 1.3 && hzXa >= 0.6, 'khách ở xa (> 2 ô 64 m) nhận ~1 gói / giây / người', `${hzXa.toFixed(2)} Hz`);
      kiem(xa.nhan.length > 0 && xa.nhan.every((n) => n.khoa && n.pt === 'di-bo'), 'gói tới người xa luôn ĐẦY ĐỦ trạng thái (tt / pt / đèn)', `${xa.nhan.filter((n) => n.khoa).length} / ${xa.nhan.length}`);

      // Máy khách JSON CŨ (gt 1) vẫn chơi được.
      const cu = (await khach(ph.ws, { ten: 'Cu', gt: 1, quy: { i: 3, r: 4 }, nhip: 300 })).batDau();
      le.push(cu);
      await ngu(1000);
      cu.json.length = 0;
      await ngu(3000);
      const tuMot = cu.json.filter((n) => n.id === hm.ids[0]);
      kiem(tuMot.length >= 6 && tuMot.length <= 13, 'máy khách JSON cũ nhận tin `vt` JSON (<= 4 / giây / người)', `${tuMot.length} tin / 3 giây từ khách 0`);

      // NGƯỜI ĐỨNG YÊN: gửi MỘT gói rồi im; người vào sau thấy ngay chỗ đứng trong `chao-mung`.
      const dung = await khach(ph.ws, { ten: 'Dung', quy: { loai: 'dung', cx: X0 + 3, cz: Z0 - 2 }, nhip: 0 });
      le.push(dung);
      await ngu(500);
      const sau = await khach(ph.ws, { ten: 'Sau', quy: { loai: 'dung' }, nhip: 0 });
      le.push(sau);
      const thay = sau.chaoMung?.dang?.find((d) => d.id === dung.id);
      kiem(thay?.vt && Math.abs(thay.vt.x - (X0 + 3)) < 0.02 && thay.vt.tt === 'dung', 'người vào sau thấy NGAY người đứng yên (chỗ trong chao-mung)', JSON.stringify(thay?.vt));
      sau.json.length = 0;
      await ngu(1500);
      kiem(sau.json.some((n) => n.id === cu.id), 'tin JSON của máy khách cũ tới khách nhị phân');

      // HẠN MỨC: 100 gói trong 1 giây -> phòng chỉ chuyển <= 30.
      sau.nhan.length = 0;
      for (let i = 0; i < 100; i += 1) dung.guiMot();
      await ngu(1500);
      const toi = sau.nhan.filter((n) => n.id === dung.id).length;
      // Loạt 100 gói có thể vắt qua HAI cửa sổ 1 giây khi máy thử chậm -> trần 2 x hạn mức.
      kiem(toi <= 2 * HAN_NHI_PHAN && toi > 0, `hạn mức ${HAN_NHI_PHAN} gói / giây / người (loạt 100 gói)`, `${toi} / 100 tới`);
    } finally {
      for (const k of le) k.dong();
      await hm?.dong();
      ph.tat();
    }
  },

  async 'trinh-duyet'() {
    console.log('MP1 - HAI TRÌNH DUYỆT + 20 KHÁCH GIẢ');
    // Làm nóng Vite (dev server mới biến đổi lại mọi module ở lượt đầu - quá 30 giây của `moi` trên máy dùng chung).
    const nong = await br.newPage();
    await nong.goto(`${GOC}/tham-quan.html?nhieu=0&dong=0`, { timeout: 600000, waitUntil: 'load' }).catch(() => null);
    await nong.close();
    const ph = await moPhong();
    let hm = null;
    const ctx = [];
    const le = [];
    try {
      // Người ĐỨNG YÊN vào trước mọi trang: chỉ nhịp tim 1 giây (người chơi thật đứng chờ không bao giờ im hẳn).
      const dung = await khach(ph.ws, { ten: 'Dung yen', quy: { loai: 'dung', cx: X0 + 6, cz: Z0 + 6 }, nhip: 0, tim: 1000 });
      le.push(dung);
      // Khách 0-3 đi vòng + khách 19 lái ô tô bật pha, bóp còi, phanh (vòng 18 m) - ở GẦN, 10 Hz. Khách 4-18 đứng thành một nhóm cách
      // ~280 m (nhịp tim 1 giây): trang nhận họ qua lưới quan tâm (~1 gói / giây, đủ trạng thái). Tổng ~1.000 gói / giây ra - 20 khách
      // cùng chỗ (~4.600 gói / giây) làm wrangler dev cục bộ bão hòa (nhóm `phong` đo riêng phần đó).
      const DI = 4;
      const XE = { i: 0, r: 18, them: { pt: 'o-to', tt: 'lai', den: 2, coi: true, phanh: true } };
      const NHOM_XA = (i) => ({ loai: 'dung', cx: X0 + 200 + (i % 5) * 3, cz: Z0 + 200 + Math.floor(i / 5) * 3, nhip: 1000 });
      hm = await haiMuoi(ph.ws, (i) => (i === 19 ? XE : i < DI ? { i } : NHOM_XA(i)), 100, 1000);
      const idXe = hm.ids[19];
      const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
      const DUONG = `/tham-quan.html?dong=0&nhieu=1&phong=${encodeURIComponent(ph.ws)}&x=${X0}&z=${Z0}`;
      // Vé phòng: dev server không có API - trả 404 để trang nối không vé (phòng cục bộ không có PHIEN_KHOA).
      const tuyen = [['**/api/ve-phong*', (r) => r.fulfill({ status: 404, body: '{}' })]];
      // Khung vẽ nhỏ: hai trang SwiftShader cùng lúc trên máy dùng chung - bài này đo dữ liệu đồng bộ, không đo hình.
      const khung = { width: 480, height: 300 };
      const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
      const a = await moi(DUONG, { kho: KHO, tuyen, khung, ua });
      const b = await moi(DUONG, { kho: { ...KHO, 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' }, tuyen, khung, ua });
      ctx.push(a.context(), b.context());
      for (const p of [a, b]) p.setDefaultTimeout(240000);
      // Khách giả bắt đầu đi SAU khi hai trang đã chạy (nạp trang trên SwiftShader + máy dùng chung đã đủ nặng); trước đó mỗi khách chỉ
      // gửi nhịp tim 1 giây - phòng lưu chỗ nên trang vẫn thấy họ ngay khi vào.
      await hm.batDau();
      const du = await Promise.all([a, b].map((p) => p.waitForFunction(() => { const s = window.__mp1(); return s.noi && s.khac.filter((k) => Number.isFinite(k.x)).length >= 22; }, null, { timeout: 480000, polling: 1000 }).then(() => true).catch(() => false)));
      const [sa, sb] = await Promise.all([a, b].map((p) => p.evaluate(() => window.__mp1())));
      kiem(du.every(Boolean), 'mỗi trang thấy >= 22 người có chỗ (trang kia + 20 khách + người đứng yên)', `${sa.khac.length} / ${sb.khac.length}`);
      const la = (s, khac) => s.khac.filter((k) => !khac.includes(k.id)).map((k) => ({ id: k.id, ten: k.ten, x: k.x, luc: s.bay - k.luc }));
      kiem(sa.khac.some((k) => k.id === sb.id) && sb.khac.some((k) => k.id === sa.id), 'hai trang thấy nhau', `A ${sa.id} thấy ${JSON.stringify(la(sa, [...hm.ids, dung.id]))}; B ${sb.id} thấy ${JSON.stringify(la(sb, [...hm.ids, dung.id]))}`);
      const dy = sa.khac.find((k) => k.id === dung.id);
      kiem(dy && Math.hypot(dy.x - (X0 + 6), dy.z - (Z0 + 6)) < 0.05, 'người đứng yên (vào trước, chỉ nhịp tim) vẫn hiện đúng chỗ', JSON.stringify(dy && [dy.x, dy.z]));
      kiem(typeof sa.treMs === 'number' && sa.mang !== 'mat' && sa.mang !== '', 'chấm mạng HUD có số đo ping / pong', `${sa.treMs} ms, ${sa.mang}`);
      kiem(sa.muc === 'gan' && sa.sanSang, 'có người ở gần -> nhịp cao (mức gan)', sa.muc);
      kiem(Math.abs(sa.lechMs - sb.lechMs) < 100, 'đồng hồ chung: hai trang đo cùng độ lệch (< 100 ms)', `${sa.lechMs.toFixed(1)} / ${sb.lechMs.toFixed(1)} ms`);

      // NỘI SUY: chỗ vẽ khách đi vòng ở mốc vẽ `tVe` khớp quỹ đạo thật. Lấy vài lượt (máy chậm vẽ thưa).
      const sai = [];
      let dungCho = 0;
      const mau = [];
      for (let lan = 0; lan < 12; lan += 1) {
        const s = await a.evaluate(() => window.__mp1());
        hm.ids.forEach((id, i) => {
          if (i >= DI) return;
          const v = s.khac.find((x) => x.id === id);
          if (!v || !Number.isFinite(v.tVe)) return;
          // Máy thử quá tải làm gói tới trễ > 350 ms thì người khác đứng chờ ('giu') - đúng thiết kế, không phải sai nội suy: đếm riêng.
          if (v.tVe > v.tCuoi + NGOAI_SUY_TOI_DA) { dungCho += 1; return; }
          const q = quyDao({ i })(v.tVe);
          const e = Math.hypot(v.x - q.x, v.z - q.z);
          sai.push(e);
          if (e > 0.3 && mau.length < 3) mau.push({ i, e: +e.toFixed(2), tVe: v.tVe, tDau: v.tDau, tCuoi: v.tCuoi, n: v.n, lx: +v.lx.toFixed(2), lz: +v.lz.toFixed(2), bay: s.bay, lech: s.lechMs, x: +v.x.toFixed(2), qx: +q.x.toFixed(2) });
        });
        await ngu(700);
      }
      kiem(sai.length >= 15 && phanVi(sai, 0.95) < 0.3, 'chỗ vẽ (nội suy / ngoại suy) khớp quỹ đạo thật ở mốc vẽ (p95 < 0,3 m)', `${sai.length} mẫu, p50 ${phanVi(sai, 0.5).toFixed(3)} / p95 ${phanVi(sai, 0.95).toFixed(3)} m; ${dungCho} mẫu đứng chờ vì gói trễ${mau.length ? ` ${JSON.stringify(mau)}` : ''}`);

      // XE + ĐÈN + CÒI + PHANH.
      const vx = sa.khac.find((k) => k.id === idXe);
      kiem(vx?.pt === 'o-to' && vx.den === 2 && vx.coi && vx.phanh, 'xe khách giả tới trang: ô tô, đèn pha, còi, phanh', JSON.stringify(vx && { pt: vx.pt, den: vx.den, coi: vx.coi, phanh: vx.phanh }));
      kiem(await a.waitForFunction(() => window.__mp1().coi === 'o-to', null, { timeout: 60000, polling: 200 }).then(() => true).catch(() => false), 'trang nghe còi ô tô của người ở gần');

      // TRANG A ĐI RỒI DỪNG -> TRANG B THẤY A ĐÚNG CHỖ.
      await a.keyboard.down('KeyW');
      await a.evaluate(() => window.__tg).then((t0) => a.waitForFunction((x) => window.__tg - x >= 3, t0, { timeout: 300000 }));
      await a.keyboard.up('KeyW');
      await a.evaluate(() => window.__tg).then((t0) => a.waitForFunction((x) => window.__tg - x >= 1, t0, { timeout: 300000 }));
      const ta = await a.evaluate(() => window.__mp1());
      const daDi = Math.hypot(ta.nv[0] - sa.nv[0], ta.nv[1] - sa.nv[1]);
      const toiDung = await b.waitForFunction(([id, x, z]) => { const k = window.__mp1().khac.find((v) => v.id === id); return k && Math.hypot(k.x - x, k.z - z) < 0.3; }, [ta.id, ta.nv[0], ta.nv[1]], { timeout: 120000, polling: 500 }).then(() => true).catch(() => false);
      const ab = (await b.evaluate(() => window.__mp1())).khac.find((k) => k.id === ta.id);
      kiem(daDi > 1 && toiDung, 'A đi rồi dừng: B thấy A đứng đúng chỗ (< 0,3 m)', `A đi ${daDi.toFixed(1)} m; B thấy lệch ${ab ? Math.hypot(ab.x - ta.nv[0], ab.z - ta.nv[1]).toFixed(3) : '?'} m`);
    } finally {
      for (const k of le) k.dong();
      await hm?.dong();
      for (const c of ctx) await c.close().catch(() => null);
      ph.tat();
    }
  },
});
