/**
 * LỚP THỦY VÂN (kế hoạch B1, 23/10/2026) - dùng chung trò chơi / trang giới thiệu / bản đồ nhúng / studio. Nạp TRỄ (không vào gói
 * khởi động). Bố cục + cấu hình ở lõi thuần `src/loi/thuy-van.ts`.
 *  - Một `canvas` cố định phủ toàn màn, `pointer-events: none`, trên HUD dưới hộp thoại (hộp thoại modal ở top layer). Vẽ lại khi
 *    đổi cỡ - KHÔNG vẽ mỗi khung hình.
 *  - Tự dựng lại khi bị gỡ / ẩn / đổi kiểu (MutationObserver + kiểm định kỳ, giới hạn tần suất). Người có DevTools vẫn gỡ được -
 *    vì vậy ảnh / phim của chế độ Ảnh / Phim được IN thủy vân vào điểm ảnh (`veLen`).
 *  - Cấu hình lấy từ máy chủ, nhớ bản cuối ở localStorage (ngoại tuyến vẫn hiện đúng); lỗi mạng mà chưa có bản nhớ -> mặc định.
 */
import { boCucThuyVan, coChuThuyVan, docCauHinhBaoMat, dongThuyVan, nenHienThuyVan, type CauHinhThuyVan, type TrangBaoMat } from '../loi/thuy-van';

export interface NguonThuyVan {
  /** Cấu hình bảo mật (JSON thô). */
  cauHinh: () => Promise<unknown>;
  /** Mã truy vết cho phiên này + cờ Tự động. */
  ma: () => Promise<{ ma: string; tuDong: boolean } | null>;
}

const KHOA_NHO = 'thuy-van-cau-hinh';
const docJson = async (r: Response) => { if (!r.ok) throw new Error(String(r.status)); return ((await r.json()) as { data?: unknown }).data; };

/** Nguồn của trang công khai (Pages Function -> Worker). */
export const nguonCongKhai = (trang: TrangBaoMat): NguonThuyVan => ({
  cauHinh: () => fetch('/api/cau-hinh-bao-mat', { credentials: 'same-origin' }).then(docJson),
  ma: () => fetch('/api/truy-vet', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trang }) })
    .then(docJson).then((d) => d as { ma: string; tuDong: boolean }).catch(() => null),
});

/** Nguồn của studio (sau Cloudflare Access): cấu hình đầy đủ + mã gắn email Access. */
export const nguonStudio = (): NguonThuyVan => ({
  cauHinh: () => fetch('/api/studio/cau-hinh/bao-mat', { credentials: 'same-origin' }).then(docJson),
  ma: () => fetch('/api/studio/truy-vet', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-studio': '1' }, body: JSON.stringify({ trang: 'studio' }) })
    .then(docJson).then((d) => d as { ma: string; tuDong: boolean }).catch(() => null),
});

/**
 * Vẽ thủy vân lên một ngữ cảnh 2D cỡ `w` x `h` (điểm ảnh của ngữ cảnh). `heSo` = điểm ảnh / px CSS (cỡ chữ nhân theo).
 * Dùng cho lớp phủ, ảnh chụp, khung phim và bản xem trước ở studio.
 */
export const veThuyVan = (g: CanvasRenderingContext2D, w: number, h: number, tv: CauHinhThuyVan, dong: readonly string[], heSo = 1): void => {
  if (!dong.length) return;
  const co = coChuThuyVan(w / heSo, h / heSo, tv.kieu) * heSo;
  const coNho = Math.round(co * 0.62);
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${co}px system-ui, sans-serif`;
  const rong0 = g.measureText(dong[0]).width;
  g.font = `600 ${coNho}px system-ui, sans-serif`;
  const rong = dong.slice(1).reduce((m, s) => Math.max(m, g.measureText(s).width), rong0);
  const cao = co + (dong.length - 1) * coNho * 1.25;
  const a = (tv.goc * Math.PI) / 180;
  const mo = tv.doMo / 100;
  g.lineJoin = 'round';
  for (const p of boCucThuyVan(w, h, tv.kieu, tv.goc, rong, cao)) {
    g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), p.x, p.y);
    let y = -cao / 2 + co / 2;
    dong.forEach((s, i) => {
      g.font = i === 0 ? `700 ${co}px system-ui, sans-serif` : `600 ${coNho}px system-ui, sans-serif`;
      // Viền tối + chữ sáng: đọc được trên cả trời sáng lẫn đêm.
      g.lineWidth = Math.max(1, (i === 0 ? co : coNho) * 0.08);
      g.strokeStyle = `rgba(15, 23, 42, ${mo})`; g.strokeText(s, 0, y);
      g.fillStyle = `rgba(255, 255, 255, ${mo})`; g.fillText(s, 0, y);
      y += i === 0 ? co / 2 + coNho * 0.75 : coNho * 1.25;
    });
  }
  g.restore();
};

export interface LopThuyVan {
  dangHien: () => boolean;
  /** In thủy vân (nếu đang hiện) vào ảnh / khung phim. */
  veLen: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  ma: () => string | null;
  /** Bật hiện cho phiên này (B2: phát hiện DevTools -> chế độ Tự động hiện). */
  ganCo: () => void;
  huy: () => void;
}

export const ganThuyVan = async (o: { trang: TrangBaoMat; phienBan: string; nguon: NguonThuyVan }): Promise<LopThuyVan> => {
  let tho: unknown = null;
  try { tho = await o.nguon.cauHinh(); try { localStorage.setItem(KHOA_NHO, JSON.stringify(tho)); } catch { /* kho bị chặn */ } } catch {
    try { tho = JSON.parse(localStorage.getItem(KHOA_NHO) ?? 'null'); } catch { tho = null; }
  }
  const tv = docCauHinhBaoMat(tho).thuyVan;
  let co = false; let ma: string | null = null;
  const lop: LopThuyVan = {
    dangHien: () => nenHienThuyVan(tv, o.trang, co),
    veLen: (g, w, h) => { if (lop.dangHien()) veThuyVan(g, w, h, tv, dongThuyVan(tv, o.phienBan, ma), Math.max(1, Math.min(w, h) / 720)); },
    ma: () => ma,
    ganCo: () => { if (!co) { co = true; ve(); } },
    huy: () => { tat = true; quanSat?.disconnect(); clearInterval(dinhKy); removeEventListener('resize', henVe); cv.remove(); },
  };
  let tat = tv.cheDo === 'tat' || !tv.trang.includes(o.trang);
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  // `!important` trong thuộc tính style thắng cả quy tắc `!important` của bảng kiểu chèn thêm.
  const KIEU = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:20;display:block;visibility:visible;opacity:1;margin:0;padding:0;border:0;transform:none;filter:none;clip-path:none'
    .split(';').map((x) => `${x} !important`).join(';');
  let quanSat: MutationObserver | null = null; let dinhKy = 0;
  let lanCuoi = 0; let hen = 0;
  const ve = () => {
    if (tat) return;
    if (!lop.dangHien()) { cv.remove(); return; }
    // Chỉ đặt khi khác: đặt lại y nguyên vẫn sinh biến đổi thuộc tính -> MutationObserver gọi vẽ lại mãi.
    if (cv.getAttribute('style') !== KIEU) cv.setAttribute('style', KIEU);
    for (const a of ['hidden', 'class']) if (cv.hasAttribute(a)) cv.removeAttribute(a);
    if (!cv.isConnected) document.body.append(cv);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(innerWidth * dpr)); const h = Math.max(1, Math.round(innerHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, w, h);
    veThuyVan(g, w, h, tv, dongThuyVan(tv, o.phienBan, ma), dpr);
    lanCuoi = performance.now();
  };
  // Giới hạn tần suất: tối đa ~4 lần / giây (một vòng gỡ - dựng lại liên tục không chiếm luồng chính).
  function henVe() { if (hen) return; hen = window.setTimeout(() => { hen = 0; ve(); }, Math.max(0, 250 - (performance.now() - lanCuoi))); }
  if (tat) return lop;
  const kq = await o.nguon.ma().catch(() => null);
  if (kq) { ma = kq.ma; co = kq.tuDong; }
  ve();
  addEventListener('resize', henVe);
  quanSat = new MutationObserver((ds) => {
    if (ds.some((d) => (d.type === 'attributes' && d.target === cv) || (d.type === 'childList' && [...d.removedNodes].includes(cv)))) henVe();
  });
  quanSat.observe(document.body, { childList: true });
  quanSat.observe(cv, { attributes: true });
  // Bị che bằng CSS chèn thêm (không đổi thuộc tính của chính canvas): kiểm kiểu tính toán mỗi 3 giây.
  dinhKy = window.setInterval(() => {
    if (!lop.dangHien()) return;
    const k = getComputedStyle(cv);
    if (!cv.isConnected || k.display === 'none' || k.visibility !== 'visible' || Number(k.opacity) < 0.99 || cv.width !== Math.round(innerWidth * Math.min(2, devicePixelRatio || 1))) ve();
  }, 3000);
  return lop;
};
