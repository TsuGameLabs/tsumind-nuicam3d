/**
 * DI ĐỘNG BỀN (U4, 11/11/2026 - kế hoạch 11/11 mục 2.1 + dòng U4 (b) (c)) - lớp nối DOM. Luật rảnh ở `loi/ranh-roi.ts`.
 *
 * Ba việc người dùng báo:
 *  1. "Về từ app khác thì lộ thanh địa chỉ / thanh điều hướng, màn trắng một lúc". Trình duyệt CẤM tự vào toàn màn hình khi không
 *     có thao tác, nên: tính lại khung ở `pageshow` / `visibilitychange` / `resize` / `orientationchange`; GIỮ KHUNG CUỐI làm nền
 *     (ảnh chụp nhỏ `drawImage` ngay sau lượt vẽ - KHÔNG bật `preserveDrawingBuffer`) để không thấy màn trắng; và một lớp
 *     "Chạm để tiếp tục" TRONG SUỐT: cú chạm đầu xin lại toàn màn hình + Wake Lock.
 *  2. "Màn tắt khi đang tải": Wake Lock xin NGAY lúc khởi động, không đợi tải xong.
 *  3. "Tiết kiệm pin khi rảnh": 15 phút phủ tối dần + giảm trần khung hình, 30 phút dừng vẽ + nhả Wake Lock (hệ điều hành tự khóa
 *     màn theo cài đặt của máy - web không được phép tự khóa).
 */
import { doToi, giuWakeLock, phaRanh, tranFpsRanh, type PhaRanh } from '../loi/ranh-roi';
import type { GiuManHinh } from './toan-man-hinh';
import { LA_APP } from '../nen-tang';

/** Bề rộng ảnh chụp khung cuối (px) - nhỏ để `drawImage` gần như không tốn gì trên máy yếu. */
const RONG_CHUP = 384;
/** Chụp lại khung cuối mỗi bao nhiêu giây (đồng hồ thật). App không chụp: chép khung WebGL bắt GPU điện thoại dừng chờ (LO-0130), vỏ có màu nền sẵn. */
const GIAY_CHUP = 2;

export interface BenDiDong {
  /** Gọi NGAY SAU `ve.render(...)` mỗi khung: chụp khung cuối khi tới hạn và ẩn nền giữ khung. */
  sauKhiVe: () => void;
  /** Gọi mỗi khung với bước thời gian (giây). Module tự giữ đồng hồ rảnh và tự đặt lại khi người chơi thao tác. */
  apRanh: (dt: number) => { pha: PhaRanh; tranFps: number; dungVe: boolean };
  /** Đồng hồ rảnh hiện tại (giây) - chế độ kiosk đọc. */
  giayRanh: () => number;
  /** Người chơi vừa thao tác: thôi phủ tối, xin lại Wake Lock. */
  thuc: () => void;
}

export const ganBenDiDong = (
  vung: HTMLElement,
  khung: HTMLCanvasElement,
  giuMan: GiuManHinh,
  tinhLaiKhung: () => void,
  dich: (s: string) => string,
): BenDiDong => {
  // ---- Nền GIỮ KHUNG CUỐI + lớp "Chạm để tiếp tục" (trong suốt, không đen).
  const nen = document.createElement('canvas');
  nen.id = 'khung-cuoi';
  nen.setAttribute('aria-hidden', 'true');
  nen.hidden = true;
  const lopCham = document.createElement('button');
  lopCham.id = 'cham-tiep';
  lopCham.type = 'button';
  lopCham.hidden = true;
  lopCham.textContent = dich('Chạm để tiếp tục');
  const toi = document.createElement('div');
  toi.id = 'phu-toi';
  toi.setAttribute('aria-hidden', 'true');
  toi.hidden = true;
  vung.append(nen, toi, lopCham);
  const ctx = nen.getContext('2d');

  let chupLuc = 0;
  let dangGiuKhung = false;
  const hienNen = (hien: boolean) => { if (dangGiuKhung !== hien) { dangGiuKhung = hien; nen.hidden = !hien; } };

  const chup = () => {
    if (!ctx || khung.width === 0) return;
    const w = Math.min(RONG_CHUP, khung.width);
    const h = Math.max(1, Math.round((khung.height / khung.width) * w));
    if (nen.width !== w || nen.height !== h) { nen.width = w; nen.height = h; }
    // Phải gọi NGAY SAU lượt vẽ: không bật `preserveDrawingBuffer` nên ngoài khung vẽ đệm đã bị xóa.
    try { ctx.drawImage(khung, 0, 0, w, h); } catch { /* ngữ cảnh đang mất: bỏ lượt chụp */ }
  };

  const sauKhiVe = () => {
    hienNen(false);
    if (LA_APP) return;
    const t = performance.now();
    if (t - chupLuc >= GIAY_CHUP * 1000) { chupLuc = t; chup(); }
  };

  // ---- Quay lại trang: tính lại khung + giữ khung cuối tới lượt vẽ mới + mời chạm để xin lại toàn màn hình.
  const canXinLai = () => window.matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && !document.fullscreenElement;
  const veLai = () => {
    hienNen(true);
    // Hai khung: trình duyệt có thể còn đang đổi cỡ khung nhìn (thanh địa chỉ trượt).
    requestAnimationFrame(() => { tinhLaiKhung(); requestAnimationFrame(tinhLaiKhung); });
    giuMan.xin();
    lopCham.hidden = !canXinLai();
  };
  window.addEventListener('pageshow', veLai);
  window.addEventListener('orientationchange', veLai);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') veLai(); });
  window.visualViewport?.addEventListener('resize', tinhLaiKhung);
  lopCham.addEventListener('click', () => {
    lopCham.hidden = true;
    giuMan.xin();
    void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
  });

  // ---- RẢNH: phủ tối dần -> dừng vẽ + nhả Wake Lock.
  let phaCu: PhaRanh | null = null;
  let toiCu = -1;
  let giayRoi = 0;
  const apRanh = (dt: number) => {
    giayRoi += dt;
    const pha = phaRanh(giayRoi);
    const d = doToi(giayRoi);
    if (d !== toiCu) {
      toiCu = d;
      toi.hidden = d <= 0;
      toi.style.opacity = String(d);
    }
    if (pha !== phaCu) {
      phaCu = pha;
      if (giuWakeLock(pha)) giuMan.xin(); else giuMan.nha();
    }
    return { pha, tranFps: tranFpsRanh(pha), dungVe: pha === 'ngung' };
  };

  const thuc = () => {
    giayRoi = 0;
    if (phaCu !== 'thuc') { phaCu = 'thuc'; giuMan.xin(); }
    if (toiCu !== 0) { toiCu = 0; toi.hidden = true; toi.style.opacity = '0'; }
  };
  // Bất kỳ thao tác nào cũng đặt lại đồng hồ rảnh (chạm, phím, lăn chuột, tay cầm cắm vào).
  for (const sk of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'gamepadconnected'] as const) {
    window.addEventListener(sk, thuc, { passive: true });
  }
  return { sauKhiVe, apRanh, giayRanh: () => giayRoi, thuc };
};
