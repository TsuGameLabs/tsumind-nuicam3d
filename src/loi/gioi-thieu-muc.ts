/**
 * BỐ CỤC TRANG GIỚI THIỆU (kế hoạch G4, 21/11/2026) - LÕI THUẦN: danh sách mục của trang, thư viện ảnh và phép tính "đang xem mục
 * nào" cho mục lục dính. Không DOM, không three.js, để `src/gioi-thieu.ts` chỉ còn phần nối dây.
 *
 * MỘT nguồn duy nhất: `MUC_TRANG` quyết định cả thứ tự khối trong `index.html` lẫn mục lục; phép thử `g4-gioi-thieu.test.ts` soát
 * HTML đúng thứ tự này (thêm khối mà quên mục lục = hỏng phép thử).
 */

/** Một mục của trang. `ma` = `id` của thẻ `<section>` / `<details>` trong `index.html`. */
export interface MucTrang {
  ma: string;
  /** Khóa `data-chu` của tiêu đề mục (mục lục lấy lại chính chữ này, không dịch hai nơi). */
  khoa: string;
  /** Hiện trong mục lục dính hay không (khối pháp lý cuối trang thì không). */
  mucLuc: boolean;
}

export const MUC_TRANG: readonly MucTrang[] = [
  { ma: 'nhiem-vu', khoa: 'td-nhiem-vu', mucLuc: true },
  { ma: 'thu-vien', khoa: 'td-anh', mucLuc: true },
  { ma: 'dieu-khien', khoa: 'td-dieu-khien', mucLuc: true },
  { ma: 'tai-ve', khoa: 'td-tai-ve', mucLuc: true },
  { ma: 'ban-moi', khoa: 'td-moi', mucLuc: true },
  { ma: 'hoi-dap', khoa: 'td-hoi-dap', mucLuc: true },
  { ma: 'muc-dich', khoa: 'td-muc-dich', mucLuc: true },
  { ma: 'dieu-khoan', khoa: 'td-dieu-khoan', mucLuc: false },
  { ma: 'rieng-tu', khoa: 'td-rieng-tu', mucLuc: false },
  { ma: 'nguon', khoa: 'td-nguon', mucLuc: false },
];

/** Ảnh thư viện: tệp `src/anh/gioi-thieu/<ten>.webp` (1280x720) + `<ten>-640.webp`, chú thích lấy từ khóa `data-chu`. */
export interface AnhThuVien {
  ten: string;
  khoa: string;
}

export const THU_VIEN: readonly AnhThuVien[] = [
  { ten: 'tru-so', khoa: 'anh1' },
  { ten: 'ho-thuy-liem', khoa: 'anh2' },
  { ten: 'cap-treo', khoa: 'anh3' },
  { ten: 'phum-soc', khoa: 'anh4' },
  { ten: 'dem', khoa: 'anh5' },
];

/** Khổ ảnh thư viện (dùng cho `width` / `height` của `<img>` - giữ chỗ sẵn, không nhảy bố cục khi ảnh về). */
export const KHO_ANH = { rong: 1280, cao: 720 } as const;

/**
 * Mục đang xem (mục lục dính tô sáng). Vạch đọc nằm ở 1/3 trên khung nhìn: mục nào có đỉnh nằm TRÊN vạch và gần vạch nhất thì
 * đang xem. Chưa qua mục nào -> chuỗi rỗng (mục lục không tô gì, đang ở ảnh bìa).
 * @param dinh đỉnh từng mục theo toạ độ TRANG (px), đúng thứ tự `MUC_TRANG`.
 */
export const mucDangXem = (dinh: readonly { ma: string; dinh: number }[], cuon: number, caoKhung: number): string => {
  const vach = cuon + caoKhung / 3;
  let ra = '';
  for (const m of dinh) if (m.dinh <= vach) ra = m.ma;
  return ra;
};

/** Ảnh kế tiếp trong hộp xem lớn (cuộn vòng; `buoc` = +1 / -1). */
export const anhKe = (i: number, buoc: number, tong: number): number => (tong <= 0 ? 0 : (((i + buoc) % tong) + tong) % tong);
