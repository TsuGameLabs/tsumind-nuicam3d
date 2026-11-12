/**
 * PHẦN CHUNG của thủy vân (B1) và thủy vân màn tải (U1, 23/10/2026): vẽ chữ lặp chéo, GIỮ LỚP SỐNG (tự dựng lại khi bị gỡ / ẩn / đổi
 * kiểu) và xin mã truy vết. Tệp NHẸ - nằm trong gói khởi động của trang chơi vì màn tải dùng; lớp B1 (`thuy-van.ts`) vẫn nạp trễ.
 */
import { boCucThuyVan, coChuThuyVan, type CauHinhThuyVan, type TrangBaoMat } from '../loi/thuy-van';
import { bocFetchKy, type TuyenKy } from '../loi/url-ky';

/**
 * Vẽ thủy vân lên một ngữ cảnh 2D cỡ `w` x `h` (điểm ảnh của ngữ cảnh). `heSo` = điểm ảnh / px CSS (cỡ chữ nhân theo).
 * Dùng cho lớp phủ, ảnh chụp, khung phim, màn tải và bản xem trước ở studio.
 */
export const veThuyVan = (g: CanvasRenderingContext2D, w: number, h: number, tv: Pick<CauHinhThuyVan, 'kieu' | 'goc' | 'doMo'>, dong: readonly string[], heSo = 1): void => {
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

/** `a:b;c:d` -> mỗi khai báo kèm `!important` (thuộc tính style `!important` thắng cả quy tắc `!important` của bảng kiểu chèn thêm). */
export const kieuCung = (k: string): string => k.split(';').filter(Boolean).map((x) => `${x} !important`).join(';');

/** Đặt lại kiểu / bỏ `hidden` + `class` / gắn lại vào `cha`. Chỉ đặt khi khác: đặt y nguyên vẫn sinh biến đổi -> quan sát gọi vẽ mãi. */
export const dungLai = (el: HTMLElement, kieu: string, cha: Node): void => {
  if (el.getAttribute('style') !== kieu) el.setAttribute('style', kieu);
  for (const a of ['hidden', 'class']) if (el.hasAttribute(a)) el.removeAttribute(a);
  if (!el.isConnected) cha.appendChild(el);
};

export interface GiuLop { henVe: () => void; huy: () => void }

/**
 * Giữ `el` sống: bị gỡ khỏi `cha`, đổi thuộc tính, hay bị che bằng CSS chèn thêm (kiểm kiểu tính toán mỗi 3 giây) -> gọi `ve`.
 * Giới hạn ~4 lần / giây: một vòng gỡ - dựng lại liên tục không chiếm luồng chính. `lech()` = điều kiện vẽ lại thêm (đổi cỡ...).
 */
export const giuLop = (el: HTMLElement, cha: Node, ve: () => void, o: { nghi?: () => boolean; lech?: () => boolean } = {}): GiuLop => {
  let lanCuoi = 0; let hen = 0;
  const henVe = () => {
    if (hen) return;
    hen = window.setTimeout(() => { hen = 0; lanCuoi = performance.now(); ve(); }, Math.max(0, 250 - (performance.now() - lanCuoi)));
  };
  const quanSat = new MutationObserver((ds) => {
    if (ds.some((d) => (d.type === 'attributes' && d.target === el) || (d.type === 'childList' && [...d.removedNodes].includes(el)))) henVe();
  });
  quanSat.observe(cha, { childList: true });
  quanSat.observe(el, { attributes: true });
  const dinhKy = window.setInterval(() => {
    if (o.nghi?.()) return;
    const k = getComputedStyle(el);
    if (!el.isConnected || k.display === 'none' || k.visibility !== 'visible' || Number(k.opacity) < 0.99 || o.lech?.()) henVe();
  }, 3000);
  return { henVe, huy: () => { quanSat.disconnect(); clearInterval(dinhKy); clearTimeout(hen); } };
};

export type KetQuaMa = { ma: string; tuDong: boolean } | null;
const docData = async (r: Response) => { if (!r.ok) throw new Error(String(r.status)); return ((await r.json()) as { data?: unknown }).data; };

/**
 * AN-A (12/11/2026): tín hiệu CHUNG giữa các trình duyệt để máy chủ tính MÃ THIẾT BỊ (`src/loi/ma-thiet-bi.ts` - máy chủ chuẩn hóa lại,
 * không tin máy khách). GPU đọc bằng ngữ cảnh WebGL 1x1 tạm rồi nhả ngay (màn tải chạy trước bộ dựng hình). Không gửi gì định danh
 * người (không danh sách phông, không canvas hash).
 */
const docTinHieu = () => {
  let gpu = '';
  try {
    const cv = document.createElement('canvas'); cv.width = 1; cv.height = 1;
    const gl = cv.getContext('webgl', { failIfMajorPerformanceCaveat: false, powerPreference: 'low-power' });
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* không WebGL */ }
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { platform?: string } };
  let muiGio = '';
  try { muiGio = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* trình duyệt cũ */ }
  return {
    tinHieu: {
      gpu, rong: screen.width, cao: screen.height, dpr: devicePixelRatio || 1, luong: nav.hardwareConcurrency || 0, ram: nav.deviceMemory || 0,
      muiGio, nenTang: nav.userAgentData?.platform || nav.platform || '', ngonNgu: nav.language || '',
    },
    rui: { webdriver: nav.webdriver === true, headless: /HeadlessChrome/.test(nav.userAgent) },
  };
};

let maThietBi: Promise<boolean> | null = null;
/**
 * Xin mã thiết bị MỘT lần mỗi trang (cookie `__Host-tb` do máy chủ đặt - JS không đọc được). Máy chủ báo đang bị chặn -> màn "Kết nối bị
 * chặn" (module nạp trễ, như chặn IP của B3) kèm mã thiết bị + giờ tự mở.
 */
const xinMaThietBi = (): Promise<boolean> => (maThietBi ??= fetch('/api/ma-thiet-bi', {
  method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(docTinHieu()),
}).then((r) => {
  if (r.status === 403 && r.headers.get('x-chan-tb')) {
    void r.json().then((j: unknown) => import('./ket-noi-bi-chan').then((m) => { const tt = m.docThongTinChan(j); if (tt) m.hienKetNoiBiChan(tt); })).catch(() => {});
  }
  return r.ok;
}).catch(() => false));

/** AN-B: bộ chữ ký tuyến động (`GET /api/ky`) - xin SAU mã thiết bị vì chữ ký gắn với cookie `__Host-tb`. Lỗi / máy dev -> null. */
const xinKy = (): Promise<{ conLai: number; ky: Partial<Record<TuyenKy, string>> } | null> => xinMaThietBi()
  .then(() => fetch('/api/ky', { credentials: 'same-origin', headers: { accept: 'application/json' } }))
  .then((r) => (r.ok ? r.json() as Promise<{ data?: { conLai?: number; ky?: Partial<Record<TuyenKy, string>> } }> : null))
  .then((j) => (j?.data?.ky ? { conLai: Number(j.data.conLai) || 0, ky: j.data.ky } : null))
  .catch(() => null);

let daCaiKy = false;
/**
 * AN-B: bọc `window.fetch` MỘT lần mỗi trang - lượt gọi `/api/the-gioi`, `/api/tai-nguyen`, `/api/ban-do-3d/public` tự mang header `x-ky`
 * (lõi `src/loi/url-ky.ts bocFetchKy`). Gọi ĐẦU trang (trước lượt tải dữ liệu đầu tiên) - mọi chỗ gọi `fetch` giữ nguyên.
 */
export const caiKyYeuCau = (): void => {
  if (daCaiKy || typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  daCaiKy = true;
  window.fetch = bocFetchKy(window.fetch.bind(window), () => window.location.origin, xinKy, () => performance.now());
};

/** Mã truy vết của trang công khai (Pages Function -> Worker). Lỗi / máy dev không có Worker -> null. Có mã thiết bị thì máy chủ trả
 * MÃ THIẾT BỊ (AN-A) - cùng mã với trang chặn và danh sách chặn ở studio. */
export const xinMaCongKhai = (trang: TrangBaoMat): Promise<KetQuaMa> =>
  xinMaThietBi().then(() => fetch('/api/truy-vet', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trang }) }))
    .then(docData).then((d) => d as KetQuaMa).catch(() => null);
