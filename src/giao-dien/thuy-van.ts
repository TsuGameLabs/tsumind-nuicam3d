/**
 * LỚP THỦY VÂN (kế hoạch B1, 23/10/2026) - dùng chung trò chơi / trang giới thiệu / bản đồ nhúng / studio. Nạp TRỄ (không vào gói
 * khởi động). Bố cục + cấu hình ở lõi thuần `src/loi/thuy-van.ts`.
 *  - Một `canvas` cố định phủ toàn màn, `pointer-events: none`, trên HUD dưới hộp thoại (hộp thoại modal ở top layer). Vẽ lại khi
 *    đổi cỡ - KHÔNG vẽ mỗi khung hình.
 *  - Tự dựng lại khi bị gỡ / ẩn / đổi kiểu (MutationObserver + kiểm định kỳ, giới hạn tần suất). Người có DevTools vẫn gỡ được -
 *    vì vậy ảnh / phim của chế độ Ảnh / Phim được IN thủy vân vào điểm ảnh (`veLen`).
 *  - Cấu hình lấy từ máy chủ, nhớ bản cuối ở localStorage (ngoại tuyến vẫn hiện đúng); lỗi mạng mà chưa có bản nhớ -> mặc định.
 */
import { docCauHinhBaoMat, dongThuyVan, nenHienThuyVan, type TrangBaoMat } from '../loi/thuy-van';
import { dungLai, giuLop, kieuCung, veThuyVan, xinMaCongKhai, type GiuLop, type KetQuaMa } from './ve-thuy-van';

export { veThuyVan };

export interface NguonThuyVan {
  /** Cấu hình bảo mật (JSON thô). */
  cauHinh: () => Promise<unknown>;
  /** Mã truy vết cho phiên này + cờ Tự động. */
  ma: () => Promise<KetQuaMa>;
}

const KHOA_NHO = 'thuy-van-cau-hinh';
const docJson = async (r: Response) => { if (!r.ok) throw new Error(String(r.status)); return ((await r.json()) as { data?: unknown }).data; };

/** Nguồn của trang công khai (Pages Function -> Worker). */
export const nguonCongKhai = (trang: TrangBaoMat): NguonThuyVan => ({
  cauHinh: () => fetch('/api/cau-hinh-bao-mat', { credentials: 'same-origin' }).then(docJson),
  ma: () => xinMaCongKhai(trang),
});

/** Nguồn của studio (sau Cloudflare Access): cấu hình đầy đủ + mã gắn email Access. */
export const nguonStudio = (): NguonThuyVan => ({
  cauHinh: () => fetch('/api/studio/cau-hinh/bao-mat', { credentials: 'same-origin' }).then(docJson),
  ma: () => fetch('/api/studio/truy-vet', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-studio': '1' }, body: JSON.stringify({ trang: 'studio' }) })
    .then(docJson).then((d) => d as KetQuaMa).catch(() => null),
});

export interface LopThuyVan {
  dangHien: () => boolean;
  /** In thủy vân (nếu đang hiện) vào ảnh / khung phim. */
  veLen: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  ma: () => string | null;
  /** Bật hiện cho phiên này (B2: phát hiện DevTools -> chế độ Tự động hiện). */
  ganCo: () => void;
  huy: () => void;
}

/** Cấu hình bảo mật thô: máy chủ, lỗi mạng thì bản nhớ cuối, không có thì null (= mặc định). Dùng chung thủy vân + bảo vệ B2. */
export const docCauHinhNho = async (nguon: NguonThuyVan): Promise<unknown> => {
  try { const tho = await nguon.cauHinh(); try { localStorage.setItem(KHOA_NHO, JSON.stringify(tho)); } catch { /* kho bị chặn */ } return tho; } catch {
    try { return JSON.parse(localStorage.getItem(KHOA_NHO) ?? 'null'); } catch { return null; }
  }
};

/** `maSan`: mã đã xin sẵn ở MÀN TẢI (U1) - một phiên một mã, lớp này dùng lại thay vì xin lần hai. `cauHinh`: bản đã đọc sẵn (B2). */
export const ganThuyVan = async (o: { trang: TrangBaoMat; phienBan: string; nguon: NguonThuyVan; maSan?: Promise<KetQuaMa>; cauHinh?: unknown }): Promise<LopThuyVan> => {
  const tho = o.cauHinh !== undefined ? o.cauHinh : await docCauHinhNho(o.nguon);
  const tv = docCauHinhBaoMat(tho).thuyVan;
  let co = false; let ma: string | null = null;
  let giu: GiuLop | null = null;
  const lop: LopThuyVan = {
    dangHien: () => nenHienThuyVan(tv, o.trang, co),
    veLen: (g, w, h) => { if (lop.dangHien()) veThuyVan(g, w, h, tv, dongThuyVan(tv, o.phienBan, ma), Math.max(1, Math.min(w, h) / 720)); },
    ma: () => ma,
    ganCo: () => { if (!co) { co = true; ve(); } },
    huy: () => { tat = true; giu?.huy(); removeEventListener('resize', henVe); cv.remove(); },
  };
  let tat = tv.cheDo === 'tat' || !tv.trang.includes(o.trang);
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  const KIEU = kieuCung('position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:20;display:block;visibility:visible;opacity:1;margin:0;padding:0;border:0;transform:none;filter:none;clip-path:none');
  const ve = () => {
    if (tat) return;
    if (!lop.dangHien()) { cv.remove(); return; }
    dungLai(cv, KIEU, document.body);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(innerWidth * dpr)); const h = Math.max(1, Math.round(innerHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, w, h);
    veThuyVan(g, w, h, tv, dongThuyVan(tv, o.phienBan, ma), dpr);
  };
  function henVe() { giu?.henVe(); }
  if (tat) return lop;
  const kq = await (o.maSan ?? o.nguon.ma()).catch(() => null);
  if (kq) { ma = kq.ma; co = kq.tuDong; }
  ve();
  addEventListener('resize', henVe);
  giu = giuLop(cv, document.body, ve, { nghi: () => !lop.dangHien(), lech: () => cv.width !== Math.round(innerWidth * Math.min(2, devicePixelRatio || 1)) });
  return lop;
};
