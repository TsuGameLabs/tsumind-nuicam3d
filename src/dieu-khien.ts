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
}

/**
 * Đích của sự kiện là nơi người dùng đang GÕ CHỮ (ô nhập, ô chọn, vùng soạn). Lỗi 13/10/2026: phím cách bị chặn trên toàn trang
 * (để nhảy) nên ô tìm địa danh không gõ được từ thứ hai. THUẦN về hình dạng: chỉ đọc `tagName` / `isContentEditable`.
 */
export const dangGoChu = (dich: unknown): boolean => {
  const e = dich as { tagName?: string; isContentEditable?: boolean } | null;
  return Boolean(e && (e.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(String(e.tagName ?? '').toUpperCase())));
};

export const ganDieuKhien = (vung: HTMLElement): TrangThaiDieuKhien => {
  const tt: TrangThaiDieuKhien = { ngang: 0, doc: 0, chay: false, nhay: false, xoay: 0, ngang90: 0.35, khoangCach: 9 };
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
    tt.xoay -= (e.clientX - px) * 0.005;
    tt.ngang90 = Math.min(1.35, Math.max(-1, tt.ngang90 + (e.clientY - py) * 0.004));
    px = e.clientX; py = e.clientY;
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
    const dat = (e: PointerEvent) => {
      const o = can.getBoundingClientRect();
      const bk = o.width / 2;
      let dx = (e.clientX - (o.left + bk)) / bk;
      let dy = (e.clientY - (o.top + bk)) / bk;
      const dai = Math.hypot(dx, dy);
      if (dai > 1) { dx /= dai; dy /= dai; }
      tt.ngang = dx; tt.doc = -dy;
      num.style.transform = `translate(${dx * bk * 0.6}px, ${dy * bk * 0.6}px)`;
    };
    can.addEventListener('pointerdown', (e) => { id = e.pointerId; can.setPointerCapture(e.pointerId); dat(e); });
    can.addEventListener('pointermove', (e) => { if (id === e.pointerId) dat(e); });
    const nha = (e: PointerEvent) => {
      if (id !== e.pointerId) return;
      id = null; tt.ngang = 0; tt.doc = 0; num.style.transform = '';
    };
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
