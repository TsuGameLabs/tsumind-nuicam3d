/**
 * NT4 (30/11/2026) - HIỆU NĂNG: ĐO THẬT TRONG TRÌNH DUYỆT. Cách chạy: như đầu `chung.mjs` (cần dev server).
 *   CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome RA_JSON=<tệp> node tools/thu/dot-nt4.mjs [nhóm...]
 *
 *   khung  - thời gian khung (p50 / p95 / p99 / lớn nhất) + số khung > 100 ms sau 10 giây đầu (chỉ tiêu mục 6.2) và thời
 *            gian khởi động tới lúc CHƠI ĐƯỢC; ghi ra JSON cho `npm run kpi -- --thu <tệp> --moc <tệp>`.
 *   mucdoi - bộ thích ứng có THẬT SỰ phản ứng: máy chậm thì phải thấy `ha-phan-giai` / `ha-muc` trong `__chatLuong.doi`.
 *   nentang - bản WEB đi đúng đường web: `__taiNguyen()` phải báo nền `web`, KTX2 TẮT, tài nguyên KHÔNG nằm trong máy,
 *            và trang không nạp bộ dựng hình WebGPU (đường WebGPU tắt khi không có cờ).
 *
 * CHÚ Ý KHI ĐỌC SỐ: máy không có card đồ họa chạy SwiftShader (1-3 khung/giây) nên p99 ở đây KHÔNG phải số của người chơi -
 * nó là mốc của CHÍNH máy này để so trước / sau. Chỉ tiêu mục 6.2 chỉ được kết luận trên THIẾT BỊ THẬT (NT8 đo lại).
 */
import { writeFileSync } from 'node:fs';
import { ANH, GOC, chay, kiem, moi, sanSang } from './chung.mjs';

/** Nơi ghi số đo: biến môi trường `RA_JSON` (KHÔNG dùng tham số dòng lệnh - `chay` của `chung.mjs` coi tham số là TÊN NHÓM). */
const RA = process.env.RA_JSON ?? null;
/** Số khung muốn lấy và hạn thời gian - máy chậm thì lấy được bao nhiêu dùng bấy nhiêu (nhưng >= 30 mới có p99 nghĩa lý). */
const SO_KHUNG = Number(process.env.SO_KHUNG ?? 240);
const HAN_DO_MS = Number(process.env.HAN_DO ?? 60000);
const bao = {};
/** Ghi số đo ra JSON (gọi lại nhiều lần được - chạy riêng một nhóm vẫn có tệp). */
const ghiRa = () => { if (RA) { writeFileSync(RA, `${JSON.stringify(bao, null, 1)}\n`); console.log(`  -> số đo ghi vào ${RA}`); } };

await chay({
  async khung() {
    console.log('NT4 - THỜI GIAN KHUNG + KHỞI ĐỘNG');
    const t0 = Date.now();
    const p = await moi('/tham-quan.html', { choGame: false });
    await sanSang(p);
    const khoiDongMs = Date.now() - t0;
    console.log(`  khởi động tới lúc chơi được: ${(khoiDongMs / 1000).toFixed(2)} s`);
    // Đo trong TRANG bằng requestAnimationFrame (đồng hồ của chính vòng lặp vẽ), không đoán từ bên ngoài.
    const khung = await p.evaluate(({ so, han, boQua }) => new Promise((xong) => {
      const ds = [];
      const batDau = performance.now();
      let truoc = -1;
      let vuot = 0;
      const buoc = (t) => {
        if (truoc >= 0) {
          const dt = t - truoc;
          ds.push(dt);
          if (dt > 100 && t - batDau > boQua * 1000) vuot += 1;
        }
        truoc = t;
        if (ds.length < so && performance.now() - batDau < han) requestAnimationFrame(buoc);
        else {
          const sx = [...ds].sort((a, b) => a - b);
          const pv = (q) => (sx.length ? sx[Math.min(sx.length - 1, Math.max(0, Math.ceil(q * sx.length) - 1))] : 0);
          xong({ so: sx.length, p50: pv(0.5), p95: pv(0.95), p99: pv(0.99), max: sx[sx.length - 1] ?? 0, soVuot: vuot, giayDo: (performance.now() - batDau) / 1000 });
        }
      };
      requestAnimationFrame(buoc);
    }), { so: SO_KHUNG, han: HAN_DO_MS, boQua: 10 });
    console.log(`  ${khung.so} khung trong ${khung.giayDo.toFixed(1)} s · p50 ${khung.p50.toFixed(1)} ms · p95 ${khung.p95.toFixed(1)} ms · p99 ${khung.p99.toFixed(1)} ms · lớn nhất ${khung.max.toFixed(1)} ms`);
    kiem(khung.so >= 30, 'lấy được ít nhất 30 khung để tính phân vị', `${khung.so} khung`);
    kiem(khung.p50 > 0 && khung.p99 >= khung.p50, 'phân vị hợp lý (p99 >= p50 > 0)');
    bao.khoiDongMs = khoiDongMs;
    bao.khung = khung;
    bao.may = process.env.MAY_DO ?? 'máy dev không card đồ họa (SwiftShader)';
    const tt = await p.evaluate(() => window.__chatLuong.trangThai());
    console.log(`  mức ${tt.muc} · hệ số phân giải ${tt.heSo} · tỉ lệ điểm ảnh thật ${tt.tiLe} · trần ${tt.tran}`);
    bao.chatLuong = tt;
    if (ANH) await p.screenshot({ path: `${ANH}/nt4-khung.png` });
    await p.context().close();
    ghiRa();
  },

  async mucdoi() {
    console.log('NT4 - BỘ THÍCH ỨNG CÓ PHẢN ỨNG THẬT');
    const p = await moi('/tham-quan.html');
    // Chờ qua cửa sổ đo 3 giây đầu + vài lượt xét của bộ thích ứng (theo ĐỒNG HỒ TRÒ CHƠI - máy chậm thì đồng hồ thật vô nghĩa).
    await p.waitForFunction(() => window.__tg > 14, null, { timeout: 300000 });
    const { doi, tt } = await p.evaluate(() => ({ doi: window.__chatLuong.doi, tt: window.__chatLuong.trangThai() }));
    console.log(`  các lần đổi: ${doi.length ? doi.join(' -> ') : '(không đổi)'}`);
    const cham = bao.khung ? bao.khung.p95 > 1000 / 30 : true;
    if (cham) kiem(doi.some((x) => x.startsWith('ha-')), 'máy chậm (p95 > 33 ms) thì bộ thích ứng PHẢI hạ', doi.join(' '));
    else kiem(true, 'máy đủ nhanh: không cần hạ');
    kiem(tt.tiLe > 0 && tt.tiLe <= 2, 'tỉ lệ điểm ảnh nằm trong khoảng hợp lệ', String(tt.tiLe));
    bao.doi = doi;
    await p.context().close();
  },

  async nentang() {
    console.log('NT4 - BẢN WEB ĐI ĐÚNG ĐƯỜNG WEB (KTX2 tắt, không WebGPU)');
    const p = await moi('/tham-quan.html');
    const tn = await p.evaluate(() => (window.__taiNguyen ? window.__taiNguyen() : null));
    kiem(tn !== null, 'có móc `__taiNguyen` của AssetManager');
    if (tn) {
      console.log(`  nền ${tn.nen} · tài nguyên trong máy: ${tn.trongMay} · KTX2: ${tn.ktx2} · manifest: ${tn.coManifest}`);
      kiem(tn.nen === 'web', 'nền đang chạy là `web`', tn.nen);
      kiem(tn.ktx2 === false, 'KTX2 TẮT ở bản web (mục 1 kế hoạch native)');
      kiem(tn.trongMay === false, 'tài nguyên bản web KHÔNG nằm trong máy (vẫn qua CDN)');
      kiem(tn.coManifest === true, 'đọc được manifest mô hình qua lớp nền tảng');
    }
    const basis = p.yeuCau.filter((u) => /\/basis\//.test(u));
    kiem(basis.length === 0, 'bản web KHÔNG tải bộ giải mã Basis', basis.join(', '));
    const wgpu = p.yeuCau.filter((u) => /webgpu/i.test(u));
    kiem(wgpu.length === 0, 'không nạp bộ dựng hình WebGPU khi chưa có cờ', wgpu.join(', '));
    bao.coWebGpu = await p.evaluate(() => 'gpu' in navigator);
    console.log(`  WebView này ${bao.coWebGpu ? 'CÓ' : 'KHÔNG có'} WebGPU (cờ vẫn tắt - xem src/nen-tang/do-hoa.ts)`);
    bao.tep = p.yeuCau.filter((u) => u.startsWith(GOC)).length;
    await p.context().close();
    ghiRa();
  },
});
