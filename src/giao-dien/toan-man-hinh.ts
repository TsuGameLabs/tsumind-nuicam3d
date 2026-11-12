/**
 * MÀN HÌNH KHÔNG TỰ TẮT + GỢI Ý TOÀN MÀN HÌNH TRÊN IPHONE (đợt 3 ngày 14/10/2026, Phase 1).
 *
 * Giữ màn hình sáng: Screen Wake Lock API (Chrome / Edge / Android, Safari 16.4+). Trình duyệt tự nhả khóa khi thẻ bị ẩn - quay lại
 * thẻ thì xin lại. Trình duyệt không hỗ trợ thì thôi: KHÔNG dùng mẹo phát video ẩn (tốn pin, bị chặn tự phát).
 *
 * Toàn màn hình: Android vào toàn màn hình + khóa ngang ở lượt chạm đầu (`main.ts` `khoaNgang`). Safari trên iPhone KHÔNG cho trang
 * web ẩn thanh địa chỉ (không có Fullscreen API cho phần tử thường) - lối duy nhất là "Thêm vào Màn hình chính": trang mở từ biểu
 * tượng đó chạy theo `display: fullscreen` của `manifest.webmanifest`, không còn thanh trình duyệt. Gợi ý hiện MỘT lần mỗi máy.
 */
type KhoaSang = { release: () => Promise<void>; released?: boolean };

/** U4 (c): cần NHẢ được khóa khi rảnh 30 phút (để hệ điều hành tự khóa màn) rồi XIN lại khi người chơi quay lại. */
export interface GiuManHinh {
  xin: () => void;
  nha: () => void;
  dangGiu: () => boolean;
}

export const batGiuManHinh = (): GiuManHinh => {
  const wl = (navigator as Navigator & { wakeLock?: { request: (k: 'screen') => Promise<KhoaSang> } }).wakeLock;
  let khoa: KhoaSang | null = null;
  let muon = true;
  const xin = () => {
    if (!wl || !muon || document.visibilityState !== 'visible' || (khoa && !khoa.released)) return;
    wl.request('screen').then((k) => { khoa = k; if (!muon) void k.release().catch(() => undefined); }).catch(() => { /* bị từ chối (tiết kiệm pin...): bỏ qua */ });
  };
  const nha = () => {
    muon = false;
    const k = khoa;
    khoa = null;
    if (k && !k.released) void k.release().catch(() => undefined);
  };
  const giu: GiuManHinh = {
    xin: () => { muon = true; xin(); },
    nha,
    dangGiu: () => muon && Boolean(khoa) && khoa?.released !== true,
  };
  xin();
  document.addEventListener('visibilitychange', xin);
  // Vài trình duyệt chỉ cho xin khi có thao tác của người dùng.
  window.addEventListener('pointerup', xin, { passive: true });
  return giu;
};

/** iPhone / iPad dùng Safari (hoặc trình duyệt khác trên iOS - cùng nhân WebKit) và CHƯA mở từ Màn hình chính. THUẦN theo tham số. */
export const canGoiYManHinhChinh = (ua: string, coCham: boolean, daChayRieng: boolean): boolean =>
  !daChayRieng && (/iPhone|iPod/.test(ua) || (/iPad|Macintosh/.test(ua) && coCham));

export const KHOA_DA_GOI_Y = 'ban-do-3d.da-goi-y-man-hinh-chinh';

export const goiYManHinhChinh = (kho: Storage | null, bao: (chu: string) => void, chu: string): void => {
  const rieng = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (!canGoiYManHinhChinh(navigator.userAgent, navigator.maxTouchPoints > 0, rieng)) return;
  try { if (kho?.getItem(KHOA_DA_GOI_Y)) return; kho?.setItem(KHOA_DA_GOI_Y, '1'); } catch { /* riêng tư */ }
  window.setTimeout(() => bao(chu), 2500);
};
