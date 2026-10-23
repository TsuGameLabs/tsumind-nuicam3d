/**
 * PHẦN CHUNG của thủy vân (B1) và thủy vân màn tải (U1, 23/10/2026): vẽ chữ lặp chéo, GIỮ LỚP SỐNG (tự dựng lại khi bị gỡ / ẩn / đổi
 * kiểu) và xin mã truy vết. Tệp NHẸ - nằm trong gói khởi động của trang chơi vì màn tải dùng; lớp B1 (`thuy-van.ts`) vẫn nạp trễ.
 */
import { boCucThuyVan, coChuThuyVan, type CauHinhThuyVan, type TrangBaoMat } from '../loi/thuy-van';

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

/** Mã truy vết của trang công khai (Pages Function -> Worker). Lỗi / máy dev không có Worker -> null. */
export const xinMaCongKhai = (trang: TrangBaoMat): Promise<KetQuaMa> =>
  fetch('/api/truy-vet', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trang }) })
    .then(docData).then((d) => d as KetQuaMa).catch(() => null);
