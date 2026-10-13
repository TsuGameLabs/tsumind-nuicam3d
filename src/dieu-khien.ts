/**
 * ĐIỀU KHIỂN (mục 7.1): bàn phím WASD / mũi tên, Shift chạy, Space nhảy; kéo chuột (hoặc một ngón) xoay camera, lăn chuột
 * thu phóng; trên màn cảm ứng có cần điều khiển ảo bên trái và nút Nhảy / Chạy bên phải.
 */
export interface TrangThaiDieuKhien {
  /** Hướng muốn đi trong hệ CAMERA: x = phải, z = tiến (dương). Độ dài <= 1. */
  ngang: number;
  doc: number;
  chay: boolean;
  nhay: boolean;
  /** Góc xoay camera quanh nhân vật (rad) và góc ngẩng. */
  xoay: number;
  ngang90: number;
  khoangCach: number;
  /** Chạy tự động (đợt 2 ngày 13/10/2026): giữ cần rồi vuốt lên quá vành, nhả tay - nhân vật tự chạy thẳng tới khi chạm lại cần. */
  tuChay: boolean;
  /** Mốc `performance.now()` của lần kéo góc nhìn gần nhất - camera theo xe chỉ tự về sau xe khi người chơi không vừa kéo. */
  lucKeo: number;
}

import { docCan, doiTruc } from './loi/bo-cuc';

/**
 * Đích của sự kiện là nơi người dùng đang GÕ CHỮ (ô nhập, ô chọn, vùng soạn). Lỗi 13/10/2026: phím cách bị chặn trên toàn trang
 * (để nhảy) nên ô tìm địa danh không gõ được từ thứ hai. THUẦN về hình dạng: chỉ đọc `tagName` / `isContentEditable`.
 */
export const dangGoChu = (dich: unknown): boolean => {
  const e = dich as { tagName?: string; isContentEditable?: boolean } | null;
  return Boolean(e && (e.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(String(e.tagName ?? '').toUpperCase())));
};

/** `dangXoay()` = vùng chơi đang bị quay 90 độ (điện thoại cầm dọc) - mọi độ dời con trỏ phải đổi trục. */
export const ganDieuKhien = (vung: HTMLElement, dangXoay: () => boolean = () => false): TrangThaiDieuKhien => {
  const tt: TrangThaiDieuKhien = { ngang: 0, doc: 0, chay: false, nhay: false, xoay: 0, ngang90: 0.35, khoangCach: 9, tuChay: false, lucKeo: -1e9 };
  const phim = new Set<string>();
  const capNhatPhim = () => {
    const co = (...k: string[]) => k.some((x) => phim.has(x));
    tt.ngang = (co('KeyD', 'ArrowRight') ? 1 : 0) - (co('KeyA', 'ArrowLeft') ? 1 : 0);
    tt.doc = (co('KeyW', 'ArrowUp') ? 1 : 0) - (co('KeyS', 'ArrowDown') ? 1 : 0);
    tt.chay = co('ShiftLeft', 'ShiftRight');
    tt.nhay = co('Space');
  };
  window.addEventListener('keydown', (e) => {
    // Đang gõ trong ô nhập: phím thuộc về ô đó - không chặn, không tính là phím đi.
    if (dangGoChu(e.target)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    phim.add(e.code);
    // Bấm một phím đi là thôi chạy tự động.
    if (/^(Key[WASD]|Arrow)/.test(e.code)) tt.tuChay = false;
    capNhatPhim();
  });
  window.addEventListener('keyup', (e) => { phim.delete(e.code); capNhatPhim(); });
  window.addEventListener('blur', () => { phim.clear(); capNhatPhim(); });

  // Xoay camera: kéo trên vùng cảnh (chuột hoặc ngón tay không nằm trên cần điều khiển).
  let dangKeo: number | null = null;
  let px = 0;
  let py = 0;
  vung.addEventListener('pointerdown', (e) => {
    // CHỈ bắt kéo khi bấm THẲNG lên cảnh 3D. `setPointerCapture` chuyển mọi sự kiện sau đó về `vung`, nên bắt cả khi bấm lên
    // một nút của giao diện thì nút đó không bao giờ nhận được `click` (lỗi thật: Cài đặt / Địa danh / Thoát bấm không ăn).
    if (!(e.target instanceof HTMLCanvasElement) || e.target.id !== 'canh') return;
    dangKeo = e.pointerId; px = e.clientX; py = e.clientY;
    vung.setPointerCapture(e.pointerId);
  });
  vung.addEventListener('pointermove', (e) => {
    if (dangKeo !== e.pointerId) return;
    const [dx, dy] = doiTruc(e.clientX - px, e.clientY - py, dangXoay());
    tt.xoay -= dx * 0.005;
    tt.ngang90 = Math.min(1.35, Math.max(-1, tt.ngang90 + dy * 0.004));
    px = e.clientX; py = e.clientY;
    tt.lucKeo = performance.now();
  });
  const tha = (e: PointerEvent) => { if (dangKeo === e.pointerId) dangKeo = null; };
  vung.addEventListener('pointerup', tha);
  vung.addEventListener('pointercancel', tha);
  vung.addEventListener('wheel', (e) => {
    // CHỈ thu phóng khi con trỏ nằm trên CẢNH. Hộp thoại và bảng địa danh nằm trong `vung`: chặn ở đây là thanh cuộn của chúng
    // đứng im khi lăn chuột (lỗi 13/10/2026).
    if (!(e.target instanceof HTMLCanvasElement) || e.target.id !== 'canh') return;
    e.preventDefault();
    tt.khoangCach = Math.min(400, Math.max(3, tt.khoangCach * (e.deltaY > 0 ? 1.12 : 0.89)));
  }, { passive: false });

  // Cần điều khiển ảo (chỉ hiện trên thiết bị cảm ứng - CSS quyết định).
  const can = document.querySelector<HTMLElement>('[data-can]');
  const num = document.querySelector<HTMLElement>('[data-can-num]');
  if (can && num) {
    let id: number | null = null;
    let sapKhoa = false;
    const veKhoa = () => { can.classList.toggle('sap-khoa', sapKhoa); can.classList.toggle('khoa', tt.tuChay); };
    const dat = (e: PointerEvent) => {
      const o = can.getBoundingClientRect();
      const bk = o.width / 2;
      const [dx, dy] = doiTruc((e.clientX - (o.left + bk)) / bk, (e.clientY - (o.top + bk)) / bk, dangXoay());
      const c = docCan(dx, dy);
      tt.ngang = c.ngang; tt.doc = c.doc;
      if (c.khoa !== sapKhoa) { sapKhoa = c.khoa; if (sapKhoa) navigator.vibrate?.(15); veKhoa(); }
      num.style.transform = `translate(${c.ngang * bk * 0.6}px, ${-c.doc * bk * 0.6}px)`;
    };
    can.addEventListener('pointerdown', (e) => { id = e.pointerId; tt.tuChay = false; can.setPointerCapture(e.pointerId); dat(e); veKhoa(); });
    can.addEventListener('pointermove', (e) => { if (id === e.pointerId) dat(e); });
    const nha = (e: PointerEvent) => {
      if (id !== e.pointerId) return;
      id = null; tt.ngang = 0; tt.doc = 0;
      // Nhả tay trong vùng khoá: chạy tự động, núm đứng ở đỉnh cần để người chơi thấy đang khoá.
      tt.tuChay = sapKhoa && e.type === 'pointerup';
      sapKhoa = false;
      num.style.transform = tt.tuChay ? `translate(0px, ${-o6()}px)` : '';
      veKhoa();
    };
    const o6 = () => (can.getBoundingClientRect().width / 2) * 0.6;
    can.addEventListener('pointerup', nha);
    can.addEventListener('pointercancel', nha);
  }
  for (const nut of document.querySelectorAll<HTMLElement>('[data-nut]')) {
    const ten = nut.dataset.nut as 'nhay' | 'chay';
    nut.addEventListener('pointerdown', () => { tt[ten] = true; });
    const nha = () => { tt[ten] = false; };
    nut.addEventListener('pointerup', nha);
    nut.addEventListener('pointercancel', nha);
    nut.addEventListener('pointerleave', nha);
  }
  return tt;
};
