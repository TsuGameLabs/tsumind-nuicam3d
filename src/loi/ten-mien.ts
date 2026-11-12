/**
 * TÊN MIỀN + NGUỒN ĐƯỢC PHÉP - NGUỒN DUY NHẤT (phiếu 20261112-01 bước 5, 12/11/2026). Trò chơi, studio, trang nhúng, Worker api, Worker
 * phòng, Pages Function, `vite.config.ts` (thẻ `<head>`, `_headers`) đều đọc từ đây. Cổng `tools/kiem-tra/dau-vet.mjs` chặn chuỗi tên
 * miền / tổ chức cũ rải ở nơi khác. THUẦN: không DOM, không `import.meta.env` (tệp vào cả Worker).
 *
 * Chuyển đổi song song: tên miền tsudev là gốc CHÍNH (canonical, liên kết mới); tên miền cũ trong `GOC_CU` vẫn được NHẬN (CORS,
 * Origin, frame) tới khi DNS mới chạy và bản cũ chỉ còn chuyển hướng - lúc đó xóa `GOC_CU` + dòng tương ứng của `DU_AN_PAGES`.
 */

export const GOC_TRO_CHOI = 'https://ban-do-3d.tsudev.com';
export const GOC_STUDIO = 'https://studio-ban-do-3d.tsudev.com';

/** Tên miền CŨ - chỉ để chuyển tiếp (AGENTS.md B.4). KHÔNG dùng làm gốc cho liên kết mới. */
export const GOC_CU = { troChoi: 'https://3d.xanuicam.vn', studio: 'https://studio3d.xanuicam.vn' } as const;

/** Pages project (bản xem trước `<id>.<du-an>.pages.dev` cũng là nguồn hợp lệ). Phần tử đầu = project chính. */
export const DU_AN_PAGES = { troChoi: ['tsudev-ban-do-3d', 'ubnd-3d'], studio: ['tsudev-ban-do-3d-studio', 'ubnd-3d-studio'] } as const;

/**
 * Pages project ĐANG phục vụ production (`./agents.sh phat-hanh` deploy vào đây). Đổi sang phần tử đầu của `DU_AN_PAGES` khi người dùng đã
 * tạo project mới + gắn tên miền (+ Cloudflare Access cho studio TRƯỚC bản deploy đầu) - AGENTS.md B.4.
 */
export const DU_AN_DANG_PHUC_VU = { troChoi: DU_AN_PAGES.troChoi[1], studio: DU_AN_PAGES.studio[1] } as const;

export const NGUON_TRO_CHOI: readonly string[] = [GOC_TRO_CHOI, GOC_CU.troChoi];
export const NGUON_STUDIO: readonly string[] = [GOC_STUDIO, GOC_CU.studio];

/**
 * KHÁCH NHÚNG NGOÀI của `/nhung` (Q2 = giữ khách ngoài khai qua cấu hình, không chia sẻ dữ liệu / tài khoản). Thêm / bớt khách = sửa
 * mảng này rồi phát hành (frame-ancestors của `/nhung`, `/nhung-choi` sinh từ đây lúc build). Khách ngoài CHỈ có bản đồ 2D.
 */
export const NGUON_NHUNG_NGOAI: readonly string[] = ['https://trungtamdieuhanh.xanuicam.vn'];

/** Máy chủ phòng nhiều người (Worker `ban-do-3d-phong`, tên `workers.dev` theo tài khoản Cloudflare - AGENTS.md B.4). */
export const PHONG_WSS = 'wss://ban-do-3d-phong.dieuhanhcongviecxanuicam.workers.dev';

const thoat = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const xemTruoc = (dsDuAn: readonly string[]): RegExp => new RegExp(`^https://([a-z0-9-]{1,63}\\.)?(${dsDuAn.map(thoat).join('|')})\\.pages\\.dev$`);
export const XEM_TRUOC_TRO_CHOI = xemTruoc(DU_AN_PAGES.troChoi);
export const XEM_TRUOC_STUDIO = xemTruoc(DU_AN_PAGES.studio);

/** Origin được gọi API trò chơi (cookie thiết bị, báo lỗi, đăng ký...): gốc trò chơi + bản xem trước + localhost. */
export const laNguonTroChoi = (o: string | null | undefined): boolean =>
  !!o && (NGUON_TRO_CHOI.includes(o) || XEM_TRUOC_TRO_CHOI.test(o) || /^http:\/\/localhost(:\d+)?$/.test(o));

/** Gốc trò chơi CÙNG THẾ HỆ với một origin (cũ -> cũ, còn lại -> mới) - liên kết / chuyển hướng không nhảy sang tên miền chưa chạy. */
export const gocTroChoiCho = (o: string | null | undefined): string =>
  o === GOC_CU.studio || o === GOC_CU.troChoi ? GOC_CU.troChoi : GOC_TRO_CHOI;

/** Nguồn được đặt `/nhung` trong iframe = khách ngoài + studio (khớp `NGUON_NHUNG` của `src/loi/nhung.ts`). */
const KHUNG_NHUNG: readonly string[] = [...NGUON_NHUNG_NGOAI, ...NGUON_STUDIO];

/**
 * Chỗ giữ tên miền trong tệp TĨNH (`public/_headers`, `studio-pages/_headers`, thẻ `<head>` của các trang HTML) - `vite.config.ts` /
 * `vite.studio.config.ts` thay lúc build, nên tên miền chỉ viết ở tệp này. Còn chỗ giữ nào sót lại là lỗi build.
 */
export const CHO_GIU: Readonly<Record<string, string>> = {
  __GOC_TRO_CHOI__: GOC_TRO_CHOI,
  __PHONG_WSS__: PHONG_WSS,
  __KHUNG_NHUNG__: KHUNG_NHUNG.join(' '),
  __NGUON_TRO_CHOI__: NGUON_TRO_CHOI.join(' '),
};
export const thayChoGiu = (s: string): string => {
  const ra = s.replace(/__[A-Z_]+__/g, (k) => CHO_GIU[k] ?? k);
  const sot = ra.match(/__(GOC|PHONG|KHUNG|NGUON)_[A-Z_]*__/);
  if (sot) throw new Error(`Chỗ giữ tên miền chưa khai trong CHO_GIU: ${sot[0]}`);
  return ra;
};
