/**
 * BẢO VỆ TRANG (kế hoạch B2, 23/10/2026) - module NẠP TRỄ dùng chung trò chơi / trang giới thiệu / bản đồ nhúng / studio. Một lần
 * đọc cấu hình bảo mật (studio thẻ "Bảo mật") rồi gắn: thủy vân B1 + các lớp chống sao chép + theo dõi DevTools. Chunk này được LÀM
 * RỐI ở bản build (plugin `lam-roi` trong vite config). Quyết định thuần ở `src/loi/bao-ve.ts` + `src/loi/phat-hien-devtools.ts`.
 *  - Chặn chỉ bằng `preventDefault` ở pha bắt (capture), KHÔNG `stopPropagation`: phím tắt của editor / trò chơi vẫn nhận sự kiện.
 *  - Ô nhập (chat, tìm kiếm, biểu mẫu) luôn chọn / chép / chuột phải được (`CHON_CHO_PHEP`).
 *  - DevTools: lấy mẫu mỗi 1,5 giây (KHÔNG trong vòng lặp khung hình), bỏ qua máy dev; cảm ứng chỉ đo console.
 */
import { CHON_CHO_PHEP, laPhimCam, type LopBaoVe } from '../loi/bao-ve';
import { buocDevtools, chamDiemDevtools, laThietBiCamUng, TRANG_THAI_DAU, type MauDevtools } from '../loi/phat-hien-devtools';
import { docCauHinhBaoMat, type TrangBaoMat } from '../loi/thuy-van';
import { docCauHinhNho, ganThuyVan, type LopThuyVan, type NguonThuyVan } from '../giao-dien/thuy-van';
import type { KetQuaMa } from '../giao-dien/ve-thuy-van';

export { nguonCongKhai, nguonStudio } from '../giao-dien/thuy-van';

const choPhep = (t: EventTarget | null): boolean => t instanceof Element && !!t.closest(CHON_CHO_PHEP);
/** Vùng chọn hiện tại nằm trong ô nhập / vùng cho chép? */
const chonTrongOCho = (): boolean => {
  if (choPhep(document.activeElement) && document.activeElement !== document.body) return true;
  const n = getSelection()?.anchorNode ?? null;
  return !!n && choPhep(n instanceof Element ? n : n.parentElement);
};

/** Gắn các lớp chống sao chép theo cấu hình MỘT trang. Trả hàm gỡ. */
export const ganChongSaoChep = (lop: LopBaoVe): (() => void) => {
  const go: Array<() => void> = [];
  const nghe = <K extends keyof DocumentEventMap>(ten: K, f: (e: DocumentEventMap[K]) => void) => {
    document.addEventListener(ten, f, true); go.push(() => document.removeEventListener(ten, f, true));
  };
  const html = document.documentElement;
  const lopCss: string[] = [];
  if (lop.chuotPhai) nghe('contextmenu', (e) => { if (!choPhep(e.target)) e.preventDefault(); });
  if (lop.boiDen) { lopCss.push('bv-chon'); nghe('selectstart', (e) => { if (!choPhep(e.target)) e.preventDefault(); }); }
  if (lop.keoTha) {
    lopCss.push('bv-keo');
    nghe('dragstart', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      // Phần tử tự khai báo kéo được (thư viện / outliner của studio) giữ nguyên.
      if (t && !t.closest('[draggable="true"]') && /^(IMG|CANVAS|VIDEO|SVG|A|PICTURE)$/i.test(t.tagName)) e.preventDefault();
    });
  }
  if (lop.saoChep) for (const ten of ['copy', 'cut'] as const) nghe(ten, (e) => { if (!chonTrongOCho()) e.preventDefault(); });
  if (lop.phim) nghe('keydown', (e) => { if (laPhimCam(e)) e.preventDefault(); });
  if (lop.inAn) lopCss.push('bv-in');
  if (lopCss.length) {
    const st = document.createElement('style');
    st.textContent = [
      'html.bv-chon body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
      `html.bv-chon :is(${CHON_CHO_PHEP}),html.bv-chon :is(${CHON_CHO_PHEP}) *{-webkit-user-select:text;user-select:text}`,
      'html.bv-keo :is(img,canvas,video,svg){-webkit-user-drag:none}',
      '@media print{html.bv-in body{display:none!important}}',
    ].join('');
    document.head.append(st);
    html.classList.add(...lopCss);
    go.push(() => { st.remove(); html.classList.remove(...lopCss); });
    if (lop.keoTha) for (const a of document.querySelectorAll('img')) a.draggable = false;
  }
  return () => { for (const f of go.splice(0)) f(); };
};

// ---------------------------------------------------------------- DevTools
/** Tham chiếu console GIÁN TIẾP: bản build xóa mọi lời gọi `console.*` trực tiếp (esbuild `drop`) - phép đo cần gọi thật. */
type Console1 = { log: (...a: unknown[]) => void; table: (...a: unknown[]) => void; clear: () => void };
// 50 hàng x 100 cột (cùng một đối tượng - không tốn bộ nhớ): bảng phải tuần tự hóa 5000 ô, log chỉ xem trước vài trường.
const hangDo = Object.fromEntries(Array.from({ length: 100 }, (_, j) => [`c${j}`, j]));
const bangDo = Array.from({ length: 50 }, () => hangDo);

const layMau = (c: Console1 | undefined, mau: MauDevtools): MauDevtools => {
  mau.ngoaiRong = outerWidth; mau.ngoaiCao = outerHeight; mau.trongRong = innerWidth; mau.trongCao = innerHeight;
  mau.boKichThuoc = !!document.fullscreenElement || outerWidth === 0 || document.visibilityState !== 'visible'
    || laThietBiCamUng(navigator.userAgent, navigator.maxTouchPoints || 0, matchMedia('(pointer: coarse)').matches);
  mau.tLog = undefined; mau.tBang = undefined;
  if (c) {
    try {
      let t = performance.now(); c.log(bangDo); mau.tLog = performance.now() - t;
      t = performance.now(); c.table(bangDo); mau.tBang = performance.now() - t;
      c.clear();
    } catch { /* console bị thay */ }
  }
  return mau;
};

export interface TheoDoiDevtools { mo: () => boolean; huy: () => void }

/** `doConsole` false: chỉ tín hiệu kích thước (bài thử: Playwright nối CDP làm console chậm như khi DevTools mở). */
export const theoDoiDevtools = (khiDoi: (mo: boolean, lyDo: string[]) => void, chuKy = 1500, doConsole = true): TheoDoiDevtools => {
  const c = doConsole ? (globalThis as Record<string, unknown>)[['con', 'sole'].join('')] as Console1 | undefined : undefined;
  let tt = TRANG_THAI_DAU; let hen = 0; let tat = false;
  const mau: MauDevtools = { ngoaiRong: 0, ngoaiCao: 0, trongRong: 0, trongCao: 0 };
  const buoc = () => {
    if (tat) return;
    if (document.visibilityState === 'visible') {
      const d = chamDiemDevtools(layMau(c, mau));
      const moi = buocDevtools(tt, d.diem);
      if (moi.mo !== tt.mo) khiDoi(moi.mo, d.lyDo);
      tt = moi;
    }
    hen = window.setTimeout(buoc, chuKy);
  };
  hen = window.setTimeout(buoc, chuKy);
  return { mo: () => tt.mo, huy: () => { tat = true; clearTimeout(hen); } };
};

const ganManDen = (): { hien: (co: boolean) => void } => {
  let el: HTMLElement | null = null;
  return {
    hien: (co) => {
      if (!co) { el?.remove(); el = null; return; }
      if (el?.isConnected) return;
      el = document.createElement('div');
      el.setAttribute('role', 'alertdialog');
      el.setAttribute('aria-live', 'assertive');
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;color:#e8e8e8;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font:600 18px/1.5 system-ui,sans-serif;pointer-events:auto';
      el.textContent = 'Đóng công cụ nhà phát triển để tiếp tục.';
      document.body.append(el);
    },
  };
};

// ---------------------------------------------------------------- gắn cả bộ
export interface BaoMatTrang { thuyVan: LopThuyVan; huy: () => void }

export interface TuyChonBaoMat {
  trang: TrangBaoMat; phienBan: string; nguon: NguonThuyVan; maSan?: Promise<KetQuaMa>;
  /** DevTools mở / đóng ở chế độ màn đen: trò chơi dừng vẽ + tắt âm / khôi phục. */
  khiManDen?: (mo: boolean) => void;
  /** Gửi tín hiệu `devtools` lên máy chủ (trang công khai; studio không gửi). */
  guiTinHieu?: boolean;
}

export const ganBaoMat = async (o: TuyChonBaoMat): Promise<BaoMatTrang> => {
  const tho = await docCauHinhNho(o.nguon);
  const lop = docCauHinhBaoMat(tho).baoVe[o.trang];
  const thuyVan = await ganThuyVan({ trang: o.trang, phienBan: o.phienBan, nguon: o.nguon, maSan: o.maSan, cauHinh: tho });
  const go = [ganChongSaoChep(lop), thuyVan.huy];
  // Máy dev (Vite) không đo - người phát triển mở DevTools liên tục. Trình duyệt tự động (`webdriver`: bài đo KPI, bot - đã có tín
  // hiệu `webdriver` riêng) cũng không: CDP làm console chậm như DevTools mở. Bài thử bật lại bằng `?thu-devtools` (chỉ kích thước) hoặc
  // `?thu-devtools=console` (đo console: CDP của Playwright đóng vai DevTools mở).
  const tsThu = new URLSearchParams(location.search);
  const thu = tsThu.has('thu-devtools');
  const boQua = (import.meta.env.DEV || navigator.webdriver) && !thu;
  if (lop.devtools !== 'tat' && !boQua) {
    const manDen = lop.devtools === 'man-den' ? ganManDen() : null;
    let daGui = false;
    const td = theoDoiDevtools((mo, lyDo) => {
      if (mo) {
        thuyVan.ganCo();
        if (o.guiTinHieu && !daGui) {
          daGui = true;
          void fetch('/api/tin-hieu', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loai: 'devtools', chiTiet: `${o.trang} ${lyDo.join(' ')}` }) }).catch(() => null);
        }
      }
      if (manDen) { manDen.hien(mo); o.khiManDen?.(mo); }
    }, 1500, !thu || tsThu.get('thu-devtools') === 'console');
    go.push(td.huy, () => manDen?.hien(false));
  }
  return { thuyVan, huy: () => { for (const f of go.splice(0)) f(); } };
};
