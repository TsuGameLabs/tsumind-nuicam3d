/**
 * BỘ BIỂU TƯỢNG NÚT CẢM ỨNG (đợt 9 Q1, Z16): một nguồn SVG cho mọi nút hành động (chạy, nhảy, còi, đèn tắt / cos / pha, tăng tốc,
 * thả dù, đáp đất, chân ga, chân phanh, khóa chạy). Vẽ NỘI TUYẾN (không `<use>`) để CSS chọn được từng phần bên trong - hoạt ảnh chạy
 * theo `data-viec` / `data-den` khi nút đang được chạm (`.an`, `.dang-giu`) - xem mục "ĐỢT 9 Q1" của `tham-quan.css`.
 * Nét vẽ theo khung 24 x 24, `currentColor`, cùng kiểu với biểu tượng thanh nút (`.bt`).
 */
import type { ViecNut } from '../loi/bo-tri-nut';

export type MaBieuTuong = ViecNut | 'ga' | 'phanh' | 'khoa';

const NGUOI_CHAY = '<circle cx="15" cy="4.2" r="2"/><path class="than" d="M13 8.2 11 14M7.8 10.6l5.2-2.4 3 3 3 .6"/><path class="chan" d="m11 14 3 3-1 4M11 14l-3 3H5"/>';
const HINH: Record<MaBieuTuong, string> = {
  chay: NGUOI_CHAY,
  'chay-nhanh': `${NGUOI_CHAY}<path class="vet" d="M1.5 8.5h3M1 12h2.5M2 15.5h2"/>`,
  nhay: '<g class="nguoi"><circle cx="12" cy="3.6" r="2"/><path d="M12 7v6M7 5.2l5 2.4 5-2.4M12 13l-3.5 4M12 13l3.5 4"/></g><path class="dat" d="M5 21h14"/>',
  // U3 (d): CÒI là KÈN XE (loa kèn xoắn + bầu bóp + sóng âm), không phải loa âm lượng - người dùng báo nhìn ra nút tắt tiếng.
  coi: '<g class="loa"><path d="M3.2 10.6h3.1l5.4-3.9v10.6l-5.4-3.9H3.2z" transform="rotate(-12 8 12)"/><path d="M12.5 7.2c2.6 0 4 1.9 4 4.8s-1.4 4.8-4 4.8"/></g><path class="song" d="M18.6 8.6a5.2 5.2 0 0 1 0 6.8M21.3 6.2a9 9 0 0 1 0 11.6"/>',
  'tha-du': '<g class="du"><path d="M3 11.5a9 7.5 0 0 1 18 0zM3 11.5l9 6.5 9-6.5M12 11.5V18"/><path d="M10.6 18h2.8v3.2h-2.8z"/></g>',
  'dap-dat': '<g class="mui"><path d="M12 2.5v11M7.5 9.2 12 13.7l4.5-4.5"/></g><path d="M4 19.5h16M7 22h10"/>',
  den: '<path class="bong-den" d="M10.5 5.2C5.8 5.2 3.4 8.4 3.4 12s2.4 6.8 7.1 6.8z"/><path class="tia tia-pha" d="M13.5 7.6h7M13.5 12h7M13.5 16.4h7"/><path class="tia tia-cos" d="m13.5 8.2 7 2.2M13.5 12.4l7 2.2M13.5 16.6l7 2.2"/><path class="gach" d="m3 3 18 18"/>',
  'tang-toc': '<path class="mui-1" d="m5 6 6 6-6 6"/><path class="mui-2" d="m12 6 6 6-6 6"/>',
  ga: '<g class="ban-dap"><rect x="7.5" y="2.5" width="9" height="16" rx="2"/><path d="M9.8 6.5h4.4M9.8 10h4.4M9.8 13.5h4.4"/></g><path d="M9 21.5h6"/>',
  phanh: '<g class="ban-dap"><rect x="3" y="6" width="18" height="10" rx="2"/><path d="M6.5 9.5h11M6.5 12.5h11"/></g><path d="M8 20h8"/>',
  khoa: '<path class="cang" d="M7.5 11V7.8a4.5 4.5 0 0 1 9 0V11"/><rect x="5.5" y="11" width="13" height="9.5" rx="2"/><path d="M12 14.6v2.4"/>',
};

/** Chuỗi SVG nội tuyến của một biểu tượng (thuộc tính tĩnh, không chứa dữ liệu người dùng). */
export const svgBieuTuong = (ma: MaBieuTuong, lop = 'bt bt-nut'): string =>
  `<svg class="${lop}" data-bt="${ma}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${HINH[ma]}</svg>`;

/** Đặt biểu tượng + nhãn chữ nhỏ vào nút (chữ vẫn là tên đọc được của nút cho trình đọc màn hình qua `aria-label`). */
export const datNutBieuTuong = (nut: HTMLElement, ma: MaBieuTuong, nhan: string): void => {
  nut.innerHTML = `${svgBieuTuong(ma)}<span class="nhan-nut"></span>`;
  (nut.querySelector('.nhan-nut') as HTMLElement).textContent = nhan;
  nut.setAttribute('aria-label', nhan);
};

/**
 * Gắn hoạt ảnh "đang chạm" cho mọi nút cảm ứng (`[data-nut]`): thêm `.an` lúc nhấn, gỡ lúc nhả / hủy / rời. Cụm lái (`[data-lai]`)
 * đã có `.dang-giu` từ `dieu-khien.ts`. Nghe ở pha BẮT để không đổi thứ tự trình nghe sẵn có của nút.
 */
export const ganHoatAnhNut = (vung: HTMLElement): void => {
  vung.addEventListener('pointerdown', (e) => {
    const nut = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-nut]') : null;
    if (!nut || vung.classList.contains('chinh-nut')) return;
    nut.classList.add('an');
    const nha = () => { nut.classList.remove('an'); for (const sk of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) nut.removeEventListener(sk, nha); };
    for (const sk of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) nut.addEventListener(sk, nha);
  }, true);
};
