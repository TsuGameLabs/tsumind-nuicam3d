/**
 * THỬ G1 (kế hoạch nâng cấp toàn diện, 22/10/2026) - màn tải + im lặng + phiên bản. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   manTai   - dải kính mờ ở ĐÁY (nửa dưới khung) ở 1280x720 + 390x844 dọc; chữ "x,y MB / z,w MB" đúng dạng, tăng đơn điệu, đã <= tổng
 *   boGo     - gõ Telex giả (gói ký tự "ư", keyCode 231) -> nhân vật vẫn nhận phím, KHÔNG có câu nhắc bộ gõ
 *   phienBan - `#nhan-thu` hai dòng: BẢN THỬ KỸ THUẬT + `v0.11.0 · build YYMMDD.sha`, góc dưới phải, mờ
 */
import { chay, kiem, moi } from './chung.mjs';

const DANG_PB = /^v\d+\.\d+\.\d+ · build \d{6}\.[0-9a-f]{7}$/;
const DANG_MB = /^(\d+),(\d) MB \/ (\d+),(\d) MB$/;
// Ghi lại MỌI giá trị của `#tai-mb` từ lúc trang mở (MutationObserver gắn trước mã của trang).
const ghiMb = () => {
  window.__mbDs = [];
  new MutationObserver(() => { const o = document.querySelector('#tai-mb'); if (o && o.textContent && window.__mbDs.at(-1) !== o.textContent) window.__mbDs.push(o.textContent); })
    .observe(document, { subtree: true, childList: true, characterData: true });
};
const hopTai = (p) => p.evaluate(() => {
  const k = document.querySelector('#tai .tai-khoi').getBoundingClientRect();
  return { tren: k.top, duoi: k.bottom, trai: k.left, phai: k.right, cao: innerHeight, rong: innerWidth };
});

await chay({
  manTai: async () => {
    console.log('MÀN TẢI - DẢI ĐÁY + MB');
    for (const khung of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
      const p = await moi('/tham-quan.html?dong=0', { khung, choGame: false, truoc: ghiMb, mayChu: 'that' });
      await p.waitForSelector('#tai .tai-khoi', { timeout: 60000 });
      const h = await hopTai(p);
      kiem(Math.abs(h.duoi - h.cao) <= 1 && h.tren > h.cao * 0.55, `${khung.width}x${khung.height}: dải tải sát đáy, ở nửa dưới`, JSON.stringify(h));
      kiem(h.trai <= 1 && Math.abs(h.phai - h.rong) <= 1, `${khung.width}x${khung.height}: dải tải hết bề ngang`);
      await p.waitForFunction(() => document.querySelector('#tai')?.hidden, null, { timeout: 600000 });
      const ds = await p.evaluate(() => window.__mbDs);
      const so = ds.map((s) => DANG_MB.exec(s)).filter(Boolean).map((m) => [Number(`${m[1]}.${m[2]}`), Number(`${m[3]}.${m[4]}`)]);
      kiem(ds.length >= 3 && so.length === ds.length, 'chữ MB đúng dạng "12,4 MB / 21,7 MB"', `${ds.length} giá trị: ${ds.slice(0, 3).join(' | ')} ... ${ds.at(-1)}`);
      kiem(so.every(([a, b], i) => a <= b && (i === 0 || a >= so[i - 1][0])), 'đã tải tăng đơn điệu, không bao giờ > tổng');
      kiem(so.length > 0 && so.at(-1)[0] > 1, 'cuối lượt tải > 1 MB', ds.at(-1));
      await p.context().close();
    }
  },
  boGo: async () => {
    console.log('IM LẶNG - BỘ GÕ');
    const p = await moi('/tham-quan.html?dong=0');
    const truoc = await p.evaluate(() => window.__viTriNv?.() ?? null);
    await p.evaluate(() => {
      window.__thongBao = [];
      const o = document.querySelector('#thong-bao');
      new MutationObserver(() => window.__thongBao.push(o.textContent)).observe(o, { childList: true, characterData: true, subtree: true });
      const gui = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ư', code: '', keyCode: 231, bubbles: true }));
      gui(); window.__goi = setInterval(gui, 80);
    });
    const tg0 = await p.evaluate(() => window.__tg);
    await p.waitForFunction((t) => window.__tg > t + 1.5, tg0, { timeout: 300000 });
    await p.evaluate(() => clearInterval(window.__goi));
    const tb = await p.evaluate(() => window.__thongBao.join(' | '));
    kiem(!/bộ gõ|kiểu gõ/i.test(tb), 'không có câu nhắc bộ gõ', tb || '(không thông báo)');
    const sau = await p.evaluate(() => window.__viTriNv?.() ?? null);
    if (truoc && sau) kiem(Math.hypot(sau.x - truoc.x, sau.z - truoc.z) > 0.3, 'gói "ư" vẫn đi tới (W)', `${JSON.stringify(truoc)} -> ${JSON.stringify(sau)}`);
    await p.context().close();
  },
  phienBan: async () => {
    console.log('SỐ PHIÊN BẢN');
    for (const khung of [{ width: 1920, height: 1080 }, { width: 844, height: 390 }]) {
      const p = await moi('/tham-quan.html?dong=0', { khung });
      const r = await p.evaluate(() => {
        const n = document.querySelector('#nhan-thu'); const b = n.getBoundingClientRect(); const cs = getComputedStyle(n);
        return { dong: [...n.children].map((x) => x.textContent), phai: innerWidth - b.right, duoi: innerHeight - b.bottom, trai: b.left, opacity: Number(cs.opacity), co: parseFloat(cs.fontSize), hien: b.width > 0 };
      });
      kiem(r.hien && r.dong[0] === 'BẢN THỬ KỸ THUẬT' && DANG_PB.test(r.dong[1]), `${khung.width}x${khung.height}: hai dòng, phiên bản đúng dạng`, r.dong.join(' / '));
      kiem(r.phai < 40 && r.duoi < 40 && r.trai > khung.width / 2, 'góc dưới phải', JSON.stringify(r));
      kiem(r.opacity > 0.3 && r.opacity < 0.6, 'mờ (opacity ~0,45)');
      if (khung.width === 1920) kiem(r.co >= 12, 'màn lớn: chữ lớn hơn (>= 12 px)', `${r.co}px`);
      await p.context().close();
    }
  },
});
