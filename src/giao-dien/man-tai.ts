/**
 * MÀN TẢI (đợt 2 ngày 13/10/2026, Phase 1): chữ luân phiên có hiệu ứng gợn sóng + thanh tiến độ theo SỐ BYTE THẬT.
 * Kích thước từng tệp trong `public/data` và `public/models` được Vite ghi vào `__KICH_THUOC__` lúc dựng (xem `vite.config.ts`);
 * trong lúc tải, `fetch` được bọc để đếm byte chảy qua của đúng các tệp đó. Ảnh nạp bằng thẻ `img` (ảnh vệ tinh) không đi qua
 * `fetch` nên không nằm trong tổng. Chưa xong thì không bao giờ báo 100%.
 *
 * Đợt 3 ngày 14/10/2026: (1) gợn sóng chạy MỘT LƯỢT từ chữ đầu tới dấu "..." rồi NGHỈ 2 giây mới chạy lượt sau (trước đây mọi chữ
 * nhấp nhô liên tục); câu đổi sang câu kế ở cuối mỗi lượt. (2) Số phần trăm trên màn hình tăng TỪNG 1% đuổi theo số thật - không
 * nhảy cóc 12% -> 47% khi một tệp lớn về một lúc.
 */
import { dinhDangMB } from '../loi/dinh-dang-mb';

export type KichThuoc = Record<string, number>;

/** Tổng số byte phải tải của các tệp `tinh(duong) === true`. THUẦN. */
export const tongCanTai = (kt: KichThuoc, tinh: (duong: string) => boolean): number =>
  Object.entries(kt).reduce((t, [d, b]) => (tinh(d) ? t + b : t), 0);

/** Phần trăm hiện trên thanh: 0..99 khi đang tải (kể cả khi đếm vượt tổng), 100 CHỈ khi đã xong. THUẦN. */
export const phanTram = (daTai: number, tong: number, xong: boolean): number =>
  (xong ? 100 : tong > 0 ? Math.max(0, Math.min(99, Math.floor((daTai / tong) * 100))) : 0);

/** Một lượt gợn sóng của câu dài `n` ký tự (ms): chữ cuối bắt đầu sau `(n - 1) * BUOC_SONG`, mỗi chữ nhô `NHO_SONG`, rồi nghỉ. */
export const BUOC_SONG = 55;
export const NHO_SONG = 600;
export const NGHI_SONG = 2000;
export const chuKySong = (n: number): number => Math.max(0, n - 1) * BUOC_SONG + NHO_SONG + NGHI_SONG;

/** Số hiện ở bước kế: tăng đúng 1 về phía `that` (không bao giờ vượt, không lùi). THUẦN. */
export const buocHien = (dangHien: number, that: number): number => (dangHien < that ? dangHien + 1 : dangHien);

/**
 * Đợt 9 Q1 (Z32): NỀN MÀN TẢI là ảnh kết xuất từ chính trò chơi (`src/anh/nen-tai/*.webp`, chụp bằng `tools/thu/chup-nen.mjs`),
 * xoay vòng mỗi `DOI_NEN` ms, mờ chồng. Ảnh đầu chọn theo phút hiện tại (mỗi lần vào thấy cảnh khác). Ảnh chỉ hiện khi đã TẢI XONG
 * (không chớp nền trống); máy giảm chuyển động thì đứng một ảnh. THUẦN: `nenDau`, `nenKe`.
 */
export const DOI_NEN = 6000;
export const nenDau = (n: number, phut: number): number => (n > 0 ? ((Math.floor(phut) % n) + n) % n : -1);
export const nenKe = (i: number, n: number): number => (n > 0 ? (i + 1) % n : -1);
const ANH_NEN: string[] = Object.values(import.meta.glob<string>('../anh/nen-tai/*.webp', { eager: true, query: '?url', import: 'default' }));

export interface ManTai {
  /** Các câu luân phiên của giai đoạn hiện tại. */
  chu: (cau: string[]) => void;
  /** Báo lỗi: chữ đứng yên, ẩn thanh tiến độ. */
  loi: (chu: string) => void;
  /** Tải xong: số chạy tới 100% rồi màn tải ẩn đi; trả lại `fetch` gốc. */
  xong: () => void;
  daTai: () => number;
}

const KHOANG_TRANG_KHONG_NGAT = ' ';

export const taoManTai = (goc: HTMLElement, kt: KichThuoc, tong: number): ManTai => {
  const oChu = goc.querySelector<HTMLElement>('#tai-chu') as HTMLElement;
  const thanh = goc.querySelector<HTMLElement>('#tai-thanh') as HTMLElement;
  const ruot = goc.querySelector<HTMLElement>('#tai-ruot') as HTMLElement;
  const so = goc.querySelector<HTMLElement>('#tai-pt') as HTMLElement;
  // G1: góc dưới phải dải tải - "12,4 MB / 21,7 MB" (trang nhúng không có ô này).
  const oMb = goc.querySelector<HTMLElement>('#tai-mb');
  let chuMb = '';
  // Byte của tệp cùng nguồn NGOÀI danh sách dựng sẵn (API D1, gói thế giới...): theo `content-length`, cộng vào cả đã tải lẫn tổng.
  let them = 0;
  // Hai lớp nền chồng nhau: lớp mới tải xong thì hiện lên, lớp cũ mờ đi.
  const lopNen = [0, 1].map(() => { const l = document.createElement('div'); l.className = 'tai-nen'; l.setAttribute('aria-hidden', 'true'); goc.prepend(l); return l; });
  let nenDang = nenDau(ANH_NEN.length, Date.now() / 60000);
  let lopDang = 0;
  let henNen = 0;
  const hienNen = (i: number) => {
    if (i < 0) return;
    const anh = new Image();
    anh.decoding = 'async';
    anh.onload = () => {
      if (goc.hidden) return;
      const moi = lopNen[lopDang ^ 1];
      moi.style.backgroundImage = `url("${ANH_NEN[i]}")`;
      moi.classList.remove('hien');
      void moi.offsetWidth;
      moi.classList.add('hien');
      lopNen[lopDang].classList.remove('hien');
      lopDang ^= 1;
    };
    anh.src = ANH_NEN[i];
  };
  let cau: string[] = [];
  let luot = 0;
  let dem = 0;
  let daXong = false;
  let dung = false;
  const giam = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let henCau = 0;
  const veChu = () => {
    const c = cau[luot % Math.max(1, cau.length)] ?? '';
    // Mỗi chữ cái một `span` lệch pha -> gợn sóng. Trình đọc màn hình đọc `aria-label`, không đọc từng chữ.
    oChu.setAttribute('aria-label', c);
    // Câu báo lỗi: chữ thường, ngắt dòng ở dấu cách như mọi đoạn văn (bản cũ ngắt giữa từ: "si ze exceeded").
    if (dung) { oChu.textContent = c; return; }
    const kyTu = [...c];
    const T = chuKySong(kyTu.length);
    // Mỗi TỪ một khối không ngắt chứa các chữ cái; giữa các từ là dấu cách thường -> chỉ xuống dòng giữa hai từ (20/10/2026).
    const tuNay: HTMLSpanElement[] = [];
    let tu: HTMLSpanElement | null = null;
    kyTu.forEach((k, i) => {
      if (k === ' ') { tu = null; return; }
      if (!tu) { tu = document.createElement('span'); tu.className = 'tu'; tu.setAttribute('aria-hidden', 'true'); tuNay.push(tu); }
      const s = document.createElement('span');
      s.textContent = k;
      // Web Animations: mọi chữ cùng chu kỳ T, lệch `i * BUOC_SONG` -> một đợt sóng chạy qua cả câu, rồi cả câu đứng yên ~2 giây.
      if (!giam && typeof s.animate === 'function') {
        s.animate([
          { transform: 'translateY(0)', opacity: 0.85, offset: 0 },
          { transform: 'translateY(-0.32em)', opacity: 1, offset: NHO_SONG / 2 / T },
          { transform: 'translateY(0)', opacity: 0.85, offset: NHO_SONG / T },
          { transform: 'translateY(0)', opacity: 0.85, offset: 1 },
        ], { duration: T, delay: i * BUOC_SONG, iterations: Infinity, easing: 'ease-in-out' });
      }
      tu.append(s);
    });
    oChu.replaceChildren(...tuNay.flatMap((x, i) => (i ? [document.createTextNode(' '), x] : [x])));
    // Đổi câu ở CUỐI lượt sóng (lúc cả câu đang đứng yên), không cắt ngang giữa đợt.
    window.clearTimeout(henCau);
    if (cau.length > 1 && !dung) henCau = window.setTimeout(() => { luot += 1; veChu(); }, T);
  };
  // Số hiện trên màn hình đuổi theo số thật từng 1% (`buocHien`), nhịp 12 ms: 0 -> 100% mất tối đa ~1,2 giây.
  let hien = 0;
  const veThanh = () => {
    ruot.style.width = `${hien}%`;
    so.textContent = `${hien}%`;
    thanh.setAttribute('aria-valuenow', String(hien));
  };
  const nhip = window.setInterval(() => {
    const moi = buocHien(hien, phanTram(dem, tong, daXong));
    if (moi !== hien) { hien = moi; veThanh(); }
    const mb = dinhDangMB(dem + them, tong + them);
    if (oMb && mb !== chuMb) { chuMb = mb; oMb.textContent = mb; }
  }, 12);
  veThanh();
  hienNen(nenDang);
  if (ANH_NEN.length > 1 && !giam) henNen = window.setInterval(() => { nenDang = nenKe(nenDang, ANH_NEN.length); hienNen(nenDang); }, DOI_NEN);

  const fetchGoc = window.fetch;
  window.fetch = async (vao: RequestInfo | URL, tc?: RequestInit): Promise<Response> => {
    const r = await fetchGoc.call(window, vao, tc);
    try {
      const url = new URL(typeof vao === 'string' ? vao : vao instanceof URL ? vao.href : vao.url, window.location.href);
      const cho = url.origin === window.location.origin ? kt[url.pathname] : undefined;
      if (!cho && r.ok && url.origin === window.location.origin) them += Number(r.headers.get('content-length')) || 0;
      if (!cho || !r.ok || !r.body || typeof TransformStream === 'undefined') return r;
      let rieng = 0;
      const dong = new TransformStream<Uint8Array, Uint8Array>({
        // Mỗi tệp không bao giờ tính quá kích thước đã ghi (tệp đổi sau lúc dựng thì thanh vẫn không vượt).
        transform(k, c) { const them = Math.min(k.byteLength, cho - rieng); rieng += them; dem += them; c.enqueue(k); },
      });
      return new Response(r.body.pipeThrough(dong), { status: r.status, statusText: r.statusText, headers: r.headers });
    } catch { return r; }
  };

  return {
    chu(c) { cau = c; luot = 0; veChu(); },
    loi(c) {
      dung = true;
      window.clearInterval(nhip);
      window.clearTimeout(henCau);
      window.fetch = fetchGoc;
      cau = [c];
      oChu.classList.add('dung');
      veChu();
      thanh.hidden = true;
      so.hidden = true;
      if (oMb) oMb.hidden = true;
    },
    xong() {
      daXong = true;
      window.fetch = fetchGoc;
      // Chờ số chạy tới 100% (từng 1%, tối đa 1,5 giây) rồi mờ dần và ẩn; phép thử đọc `hidden`.
      const batDau = performance.now();
      const cho = window.setInterval(() => {
        if (hien < 100 && performance.now() - batDau < 1500) return;
        window.clearInterval(cho);
        window.clearInterval(nhip);
        window.clearTimeout(henCau);
        window.clearInterval(henNen);
        hien = 100;
        veThanh();
        goc.classList.add('xong');
        window.setTimeout(() => {
          goc.hidden = true;
          for (const a of oChu.getAnimations?.({ subtree: true }) ?? []) a.cancel();
        }, 350);
      }, 20);
    },
    daTai: () => dem,
  };
};
