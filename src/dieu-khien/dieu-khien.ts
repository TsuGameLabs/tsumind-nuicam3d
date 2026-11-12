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
  /** Đợt 3 ngày 14/10/2026, Phase 2. Giữ phím C: nằm trườn (KHÔNG dùng Ctrl - Ctrl+W đóng thẻ trình duyệt). */
  truon: boolean;
  /** Đang bấm còi: phím Q hoặc nút "Còi" trên màn cảm ứng (chỉ hiện khi đang lái). */
  coi: boolean;
  /** Phanh (chân phanh của kiểu điều khiển nút bấm). */
  phanh: boolean;
  /** Đang giữ phím L (đợt 4 Phase A5): bấm nhanh đổi đèn, giữ là nháy pha. */
  giuDen: boolean;
  /**
   * U3 (11/11/2026): NHẢ HẾT đầu vào đang giữ - phím, cần điều khiển, cụm nút lái, còi, khóa chạy. Máy trạng thái điều khiển
   * (`loi/trang-thai-dieu-khien.ts`) gọi ở MỌI lượt chuyển trạng thái: tập nút đang giữ nằm trong closure của bộ đọc, nếu chỉ gán
   * `ngang = 0` từ ngoài thì khung sau bộ đọc ghi lại giá trị cũ (gốc lỗi "xe tự tăng tốc không dừng").
   */
  nhaHet: () => void;
  /** CAM1 (b): đang GIỮ chuột phải trên cảnh - góc thứ ba hiện tâm ngắm nhỏ (ngắm thẳng phía trước). */
  giuPhai: boolean;
}

/**
 * Kiểu điều khiển thứ hai khi lái xe trên màn cảm ứng: nút mũi tên tiến / lùi / trái / phải + chân ga / chân phanh. Các nút đang
 * giữ -> đầu vào lái. Ga = tiến; TĂNG TỐC (đợt 8 P4) = tiến + nhanh; phanh = phanh tay. THUẦN.
 */
export const docNutLai = (giu: ReadonlySet<string>): { ngang: number; doc: number; chay: boolean; phanh: boolean } => ({
  ngang: (giu.has('phai') ? 1 : 0) - (giu.has('trai') ? 1 : 0),
  doc: (giu.has('tien') || giu.has('ga') || giu.has('tang-toc') ? 1 : 0) - (giu.has('lui') ? 1 : 0),
  chay: giu.has('tang-toc'),
  phanh: giu.has('phanh'),
});

import { docCan, doiTruc } from '../loi/bo-cuc';
import { kepKcCam } from '../loi/camera';
import { xoaDauVao } from '../loi/trang-thai-dieu-khien';
import { BoGiuPhim, maPhim } from '../loi/ban-phim';

/**
 * Đích của sự kiện là nơi người dùng đang GÕ CHỮ (ô nhập, ô chọn, vùng soạn). Lỗi 13/10/2026: phím cách bị chặn trên toàn trang
 * (để nhảy) nên ô tìm địa danh không gõ được từ thứ hai. THUẦN về hình dạng: chỉ đọc `tagName` / `isContentEditable`.
 */
export const dangGoChu = (dich: unknown): boolean => {
  const e = dich as { tagName?: string; isContentEditable?: boolean } | null;
  return Boolean(e && (e.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(String(e.tagName ?? '').toUpperCase())));
};

/**
 * `dangXoay()` = vùng chơi đang bị quay 90 độ (điện thoại cầm dọc) - mọi độ dời con trỏ phải đổi trục.
 * `khiBamPhim(ma, e)` = phím vừa đổi từ NHẢ sang GIỮ (mã vật lý đã chuẩn hóa qua bộ gõ) - nơi đặt phím tắt bật / tắt. Gói lặp của bộ
 * gõ tiếng Việt không gọi lại, nên giữ X không đổi xe liên tục (đợt 4, Phase A1).
 * `khiThayBoGo()` = lần đầu thấy phím do bộ gõ gửi ra (để nhắc người chơi một lần).
 */
export const ganDieuKhien = (
  vung: HTMLElement,
  dangXoay: () => boolean = () => false,
  khiBamPhim?: (ma: string, e: KeyboardEvent) => void,
  khiThayBoGo?: () => void,
  khiNhaPhim?: (ma: string) => void,
): TrangThaiDieuKhien => {
  const nhaTat: Array<() => void> = [];
  const tt: TrangThaiDieuKhien = {
    ngang: 0, doc: 0, chay: false, nhay: false, xoay: 0, ngang90: 0.35, khoangCach: 9, tuChay: false, lucKeo: -1e9,
    truon: false, coi: false, phanh: false, giuDen: false, giuPhai: false,
    nhaHet: () => { xoaDauVao(tt); phim.xoaHet(); for (const f of nhaTat) f(); },
  };
  const phim = new BoGiuPhim();
  let nutCoi = false;
  let daNhacBoGo = false;
  const capNhatPhim = () => {
    const co = (...k: string[]) => phim.co(...k);
    tt.ngang = (co('KeyD', 'ArrowRight') ? 1 : 0) - (co('KeyA', 'ArrowLeft') ? 1 : 0);
    tt.doc = (co('KeyW', 'ArrowUp') ? 1 : 0) - (co('KeyS', 'ArrowDown') ? 1 : 0);
    tt.chay = co('ShiftLeft', 'ShiftRight');
    tt.nhay = co('Space');
    tt.truon = co('KeyC');
    tt.coi = co('KeyQ') || nutCoi;
    tt.giuDen = co('KeyL');
  };
  // Phím do bộ gõ gửi không có keyup thật: hẹn giờ nhả theo hạn gần nhất.
  let hen: ReturnType<typeof setTimeout> | undefined;
  const henNhip = () => {
    clearTimeout(hen);
    const h = phim.hanGanNhat();
    if (h === Infinity) return;
    hen = setTimeout(() => { if (phim.nhip(performance.now())) capNhatPhim(); henNhip(); }, Math.max(0, h - performance.now()) + 2);
  };
  window.addEventListener('keydown', (e) => {
    // Đang gõ trong ô nhập: phím thuộc về ô đó - không chặn, không tính là phím đi.
    if (dangGoChu(e.target)) return;
    const ma = maPhim(e);
    if (ma && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ma)) e.preventDefault();
    const kq = phim.nhan(e, performance.now());
    if (!kq.ma) return;
    if (!daNhacBoGo && phim.coBoGo()) { daNhacBoGo = true; khiThayBoGo?.(); }
    // Bấm một phím đi là thôi chạy tự động.
    if (/^(Key[WASD]|Arrow)/.test(kq.ma)) tt.tuChay = false;
    capNhatPhim();
    henNhip();
    if (kq.moi && !e.repeat) khiBamPhim?.(kq.ma, e);
  });
  window.addEventListener('keyup', (e) => { phim.nha(e, performance.now()); henNhip(); const ma = maPhim(e); if (ma && !dangGoChu(e.target)) khiNhaPhim?.(ma); });
  const xoaHet = () => { phim.xoaHet(); capNhatPhim(); };
  window.addEventListener('blur', xoaHet);
  document.addEventListener('visibilitychange', () => { if (document.hidden) xoaHet(); });

  // Xoay camera: kéo trên vùng cảnh (chuột hoặc ngón tay không nằm trên cần điều khiển).
  let dangKeo: number | null = null;
  let px = 0;
  let py = 0;
  // CAM1 (b): giữ chuột phải trên cảnh = đang ngắm (tâm ngắm nhỏ hiện ra); nhả / mất con trỏ là thôi.
  vung.addEventListener('pointerdown', (e) => { if (e.button === 2 && e.target instanceof HTMLCanvasElement && e.target.id === 'canh') tt.giuPhai = true; });
  for (const ten of ['pointerup', 'pointercancel', 'pointerleave', 'blur'] as const) vung.addEventListener(ten, () => { tt.giuPhai = false; });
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
    // U2 (f): thu phóng CHỈ trong khoảng của thanh "Khoảng cách camera" (3 - 20 m) - trước đây tới 400 m, nhân vật thành một điểm.
    tt.khoangCach = kepKcCam(tt.khoangCach * (e.deltaY > 0 ? 1.12 : 0.89));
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
      // Ngưỡng / cỡ dấu khóa do màn "Chỉnh vị trí và cỡ nút" đặt lên `data-khoa-kc` / `data-khoa-co` (đợt 9 Q1).
      const c = docCan(dx, dy, Number(can.dataset.khoaKc) || undefined, Number(can.dataset.khoaCo) || undefined);
      tt.ngang = c.ngang; tt.doc = c.doc;
      if (c.khoa !== sapKhoa) { sapKhoa = c.khoa; if (sapKhoa) navigator.vibrate?.(15); veKhoa(); }
      num.style.transform = `translate(${c.ngang * bk * 0.6}px, ${-c.doc * bk * 0.6}px)`;
    };
    can.addEventListener('pointerdown', (e) => { id = e.pointerId; tt.tuChay = false; can.setPointerCapture(e.pointerId); dat(e); veKhoa(); });
    can.addEventListener('pointermove', (e) => { if (id === e.pointerId) dat(e); });
    const nha = (e: PointerEvent) => {
      if (id !== e.pointerId) return;
      id = null; tt.ngang = 0; tt.doc = 0;
      // Nhả tay trong vùng khóa: chạy tự động, núm đứng ở đỉnh cần để người chơi thấy đang khóa.
      tt.tuChay = sapKhoa && e.type === 'pointerup';
      sapKhoa = false;
      num.style.transform = tt.tuChay ? `translate(0px, ${-o6()}px)` : '';
      veKhoa();
    };
    const o6 = () => (can.getBoundingClientRect().width / 2) * 0.6;
    can.addEventListener('pointerup', nha);
    can.addEventListener('pointercancel', nha);
    // U3: `nhaHet` phải nhả cả NGÓN đang đặt trên cần (không thì khung sau `dat` ghi lại hướng cũ) và tắt dấu khóa.
    nhaTat.push(() => { id = null; sapKhoa = false; num.style.transform = ''; veKhoa(); });
  }
  for (const nut of document.querySelectorAll<HTMLElement>('[data-nut]')) {
    const ten = nut.dataset.nut as 'nhay' | 'chay' | 'coi';
    if (ten === 'coi') {
      // Chỉ đổi `coi` - gọi lại cả `capNhatPhim` là xóa hướng đi của cần điều khiển đang giữ ở tay kia.
      nut.addEventListener('pointerdown', () => { nutCoi = true; tt.coi = true; });
      const tha = () => { nutCoi = false; tt.coi = phim.co('KeyQ'); };
      nut.addEventListener('pointerup', tha);
      nut.addEventListener('pointercancel', tha);
      nut.addEventListener('pointerleave', tha);
      continue;
    }
    nut.addEventListener('pointerdown', () => { tt[ten] = true; });
    const nha = () => { tt[ten] = false; };
    nut.addEventListener('pointerup', nha);
    nut.addEventListener('pointercancel', nha);
    nut.addEventListener('pointerleave', nha);
  }
  // Cụm nút lái (mũi tên + chân ga / phanh): mỗi nút nhớ ngón đang giữ; nhiều ngón cùng lúc được (ga + bẻ lái).
  const giu = new Set<string>();
  const apNutLai = () => { const v = docNutLai(giu); tt.ngang = v.ngang; tt.doc = v.doc; tt.chay = v.chay; tt.phanh = v.phanh; };
  // U3: tập nút lái đang giữ là NGUỒN ghi lại `ngang / doc / chay / phanh` mỗi lượt chạm - `nhaHet` phải xóa chính tập này.
  nhaTat.push(() => { if (!giu.size) return; giu.clear(); for (const n of document.querySelectorAll('[data-lai].dang-giu')) n.classList.remove('dang-giu'); });
  nhaTat.push(() => { tt.giuPhai = false; nutCoi = false; for (const n of document.querySelectorAll('[data-nut].dang-giu, [data-nut].an')) n.classList.remove('dang-giu', 'an'); });
  for (const nut of document.querySelectorAll<HTMLElement>('[data-lai]')) {
    const ten = nut.dataset.lai as string;
    nut.addEventListener('pointerdown', (e) => { e.preventDefault(); nut.setPointerCapture(e.pointerId); giu.add(ten); nut.classList.add('dang-giu'); apNutLai(); });
    const tha = () => { if (!giu.delete(ten)) return; nut.classList.remove('dang-giu'); apNutLai(); };
    nut.addEventListener('pointerup', tha);
    nut.addEventListener('pointercancel', tha);
    nut.addEventListener('lostpointercapture', tha);
  }
  return tt;
};
