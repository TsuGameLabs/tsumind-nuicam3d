/**
 * CUỘN BẰNG NGÓN TAY KHI VÙNG CHƠI ĐANG QUAY (đợt 3 ngày 14/10/2026, Phase 1).
 *
 * Điện thoại cầm dọc: `#vung.xoay` quay cả giao diện 90 độ. Vuốt "lên" trong trò chơi là vuốt NGANG trên màn hình. Đo 14/10:
 *  - `touch-action: pan-y` (theo trục MÀN HÌNH) chặn đúng cú vuốt đó -> Cài đặt / Nhân vật không cuộn được, nút Xong / Đóng khuất;
 *  - mở cả `pan-x pan-y` thì cuộn được, nhưng vuốt tiếp khi hộp đã chạm đáy lan thành cử chỉ "quay lại trang trước" của Chrome và
 *    người chơi bị đưa ra khỏi trò chơi; `overscroll-behavior: none` ở hộp lẫn ở gốc trang KHÔNG chặn được.
 * Nên khi đang quay: CSS đặt `touch-action: none` cho hộp thoại / bảng địa danh (trình duyệt không nhận cử chỉ nào) và mã này tự cuộn
 * hộp gần nhất theo trục của trò chơi (`doiTruc`), có quán tính khi nhả tay. Kéo quá 8 điểm ảnh thì cú `click` theo sau bị nuốt -
 * vuốt để cuộn không vô tình bấm nút / mở ô chọn nằm dưới ngón tay.
 * Màn hình ngang (không quay): giữ cuộn gốc của trình duyệt (`pan-y`).
 */
import { doiTruc } from '../loi/bo-cuc';

/** Hộp cuộn được theo chiều dọc gần nhất từ `e` đi lên (dừng ở `goc`). Ô kéo (thanh trượt), bản đồ, khung xem nhân vật: không cuộn. */
const hopCuon = (e: Element | null, goc: Element): HTMLElement | null => {
  for (let x = e; x && x !== goc; x = x.parentElement) {
    if (x.matches('input[type="range"], canvas, #nv-xem, [data-can], [data-nut]')) return null;
    if (!(x instanceof HTMLElement)) continue;
    const oy = getComputedStyle(x).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && x.scrollHeight > x.clientHeight + 1) return x;
  }
  return null;
};

/** Vận tốc quán tính sau `dt` ms với hệ số tắt dần mỗi 16 ms. THUẦN. */
export const tatDan = (v: number, dt: number, heSo = 0.94): number => v * heSo ** (dt / 16);

export const ganCuonKhiXoay = (vung: HTMLElement): void => {
  let keo: { id: number; hop: HTMLElement; x: number; y: number; v: number; t: number; quang: number } | null = null;
  let quanTinh = 0;
  vung.addEventListener('pointerdown', (e) => {
    if (!vung.classList.contains('xoay') || e.pointerType === 'mouse') return;
    const hop = hopCuon(e.target as Element, vung);
    if (!hop) return;
    cancelAnimationFrame(quanTinh);
    keo = { id: e.pointerId, hop, x: e.clientX, y: e.clientY, v: 0, t: e.timeStamp, quang: 0 };
  }, true);
  vung.addEventListener('pointermove', (e) => {
    if (!keo || e.pointerId !== keo.id) return;
    const [, dy] = doiTruc(e.clientX - keo.x, e.clientY - keo.y, true);
    keo.quang += Math.hypot(e.clientX - keo.x, e.clientY - keo.y);
    keo.hop.scrollTop -= dy;
    const dt = Math.max(1, e.timeStamp - keo.t);
    keo.v = 0.8 * (-dy / dt) + 0.2 * keo.v;
    keo.x = e.clientX; keo.y = e.clientY; keo.t = e.timeStamp;
  }, true);
  const nha = (e: PointerEvent) => {
    if (!keo || e.pointerId !== keo.id) return;
    const { hop, quang } = keo;
    let v = keo.v;
    keo = null;
    if (quang > 8) {
      // Nuốt đúng một `click` ngay sau cú kéo (cả khi nó tới trước hay không tới - tự gỡ sau 400 ms).
      const nuot = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
      window.addEventListener('click', nuot, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', nuot, { capture: true }), 400);
    }
    if (e.type !== 'pointerup' || Math.abs(v) < 0.05) return;
    let truoc = performance.now();
    const buoc = (bay: number) => {
      const dt = bay - truoc;
      truoc = bay;
      hop.scrollTop += v * dt;
      v = tatDan(v, dt);
      if (Math.abs(v) > 0.02) quanTinh = requestAnimationFrame(buoc);
    };
    quanTinh = requestAnimationFrame(buoc);
  };
  vung.addEventListener('pointerup', nha, true);
  vung.addEventListener('pointercancel', nha, true);
};
