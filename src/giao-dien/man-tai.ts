/**
 * MÀN TẢI (đợt 2 ngày 13/10/2026, Phase 1): chữ luân phiên có hiệu ứng gợn sóng + thanh tiến độ theo SỐ BYTE THẬT.
 * Kích thước từng tệp trong `public/data` và `public/models` được Vite ghi vào `__KICH_THUOC__` lúc dựng (xem `vite.config.ts`);
 * trong lúc tải, `fetch` được bọc để đếm byte chảy qua của đúng các tệp đó. Ảnh nạp bằng thẻ `img` (ảnh vệ tinh) không đi qua
 * `fetch` nên không nằm trong tổng. Chưa xong thì không bao giờ báo 100%.
 */
export type KichThuoc = Record<string, number>;

/** Tổng số byte phải tải của các tệp `tinh(duong) === true`. THUẦN. */
export const tongCanTai = (kt: KichThuoc, tinh: (duong: string) => boolean): number =>
  Object.entries(kt).reduce((t, [d, b]) => (tinh(d) ? t + b : t), 0);

/** Phần trăm hiện trên thanh: 0..99 khi đang tải (kể cả khi đếm vượt tổng), 100 CHỈ khi đã xong. THUẦN. */
export const phanTram = (daTai: number, tong: number, xong: boolean): number =>
  (xong ? 100 : tong > 0 ? Math.max(0, Math.min(99, Math.floor((daTai / tong) * 100))) : 0);

export interface ManTai {
  /** Các câu luân phiên của giai đoạn hiện tại. */
  chu: (cau: string[]) => void;
  /** Báo lỗi: chữ đứng yên, ẩn thanh tiến độ. */
  loi: (chu: string) => void;
  /** Tải xong: thanh chạy tới 100% rồi màn tải ẩn đi; trả lại `fetch` gốc. */
  xong: () => void;
  daTai: () => number;
}

export const taoManTai = (goc: HTMLElement, kt: KichThuoc, tong: number): ManTai => {
  const oChu = goc.querySelector<HTMLElement>('#tai-chu') as HTMLElement;
  const thanh = goc.querySelector<HTMLElement>('#tai-thanh') as HTMLElement;
  const ruot = goc.querySelector<HTMLElement>('#tai-ruot') as HTMLElement;
  const so = goc.querySelector<HTMLElement>('#tai-pt') as HTMLElement;
  let cau: string[] = [];
  let luot = 0;
  let dem = 0;
  let daXong = false;
  const veChu = () => {
    const c = cau[luot % Math.max(1, cau.length)] ?? '';
    // Mỗi chữ cái một `span` lệch pha -> gợn sóng. Trình đọc màn hình đọc `aria-label`, không đọc từng chữ.
    oChu.setAttribute('aria-label', c);
    oChu.replaceChildren(...[...c].map((k, i) => {
      const s = document.createElement('span');
      s.textContent = k === ' ' ? ' ' : k;
      s.style.setProperty('--i', String(i));
      s.setAttribute('aria-hidden', 'true');
      return s;
    }));
  };
  const hen = window.setInterval(() => { luot += 1; if (cau.length > 1) veChu(); }, 2200);
  const veThanh = () => {
    const pt = phanTram(dem, tong, daXong);
    ruot.style.width = `${pt}%`;
    so.textContent = `${pt}%`;
    thanh.setAttribute('aria-valuenow', String(pt));
  };
  veThanh();

  const fetchGoc = window.fetch;
  window.fetch = async (vao: RequestInfo | URL, tc?: RequestInit): Promise<Response> => {
    const r = await fetchGoc.call(window, vao, tc);
    try {
      const url = new URL(typeof vao === 'string' ? vao : vao instanceof URL ? vao.href : vao.url, window.location.href);
      const cho = url.origin === window.location.origin ? kt[url.pathname] : undefined;
      if (!cho || !r.ok || !r.body || typeof TransformStream === 'undefined') return r;
      let rieng = 0;
      const dong = new TransformStream<Uint8Array, Uint8Array>({
        // Mỗi tệp không bao giờ tính quá kích thước đã ghi (tệp đổi sau lúc dựng thì thanh vẫn không vượt).
        transform(k, c) { const them = Math.min(k.byteLength, cho - rieng); rieng += them; dem += them; veThanh(); c.enqueue(k); },
      });
      return new Response(r.body.pipeThrough(dong), { status: r.status, statusText: r.statusText, headers: r.headers });
    } catch { return r; }
  };

  return {
    chu(c) { cau = c; luot = 0; veChu(); },
    loi(c) { window.clearInterval(hen); window.fetch = fetchGoc; cau = [c]; oChu.classList.add('dung'); veChu(); thanh.hidden = true; so.hidden = true; },
    xong() {
      daXong = true;
      window.clearInterval(hen);
      window.fetch = fetchGoc;
      veThanh();
      goc.classList.add('xong');
      // Chờ thanh chạy tới 100% rồi mới ẩn (người dùng kịp thấy "100%"); phép thử đọc `hidden`.
      window.setTimeout(() => { goc.hidden = true; }, 350);
    },
    daTai: () => dem,
  };
};
