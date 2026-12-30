/**
 * TÊN MIỀN + NGUỒN ĐƯỢC PHÉP - NGUỒN DUY NHẤT (phiếu 20261112-01 bước 5, 12/11/2026). Trò chơi, studio, trang nhúng, Worker api, Worker
 * phòng, Pages Function, `vite.config.ts` (thẻ `<head>`, `_headers`) đều đọc từ đây. Cổng `tools/kiem-tra/dau-vet.mjs` chặn chuỗi tên
 * miền / tổ chức cũ rải ở nơi khác. THUẦN: không DOM, không `import.meta.env` (tệp vào cả Worker).
 *
 * Từ 30/12/2026 (phiếu HD-0007) gốc là `tsumind.com`. `nuicam3d.tsudev.com` đã chuyển hướng 301 từ 04/12/2026, nhưng trang còn mở / nằm
 * trong bộ đệm ngoại tuyến vẫn gọi từ origin cũ, nên origin tsudev CÒN ĐƯỢC NHẬN (`GOC_CU`), không bao giờ được SINH RA (canonical, link).
 */

export const GOC_TRO_CHOI = 'https://nuicam3d.tsumind.com';
export const GOC_STUDIO = 'https://studio-nuicam3d.tsumind.com';

/** Origin thế hệ trước: chỉ để NHẬN yêu cầu (trang cũ còn mở, studio còn phục vụ ở cả hai tên). */
export const GOC_CU = {
  troChoi: 'https://nuicam3d.tsudev.com', // TMNC-EXCEPTION: nhận origin cũ trong lúc chuyển tên miền (HD-0007)
  studio: 'https://studio-nuicam3d.tsudev.com', // TMNC-EXCEPTION: studio còn mở được ở tên cũ sau Cloudflare Access (HD-0007)
} as const;

/** Pages project (bản xem trước `<id>.<du-an>.pages.dev` cũng là nguồn hợp lệ). Phần tử đầu = project chính. */
export const DU_AN_PAGES = { troChoi: ['tsudev-nuicam3d'], studio: ['tsudev-nuicam3d-studio'] } as const;

/**
 * Pages project ĐANG phục vụ production (`./agents.sh phat-hanh` deploy vào đây) - tài khoản Cloudflare tsudev từ phiếu 20261112-02.
 */
export const DU_AN_DANG_PHUC_VU = { troChoi: DU_AN_PAGES.troChoi[0], studio: DU_AN_PAGES.studio[0] } as const;

export const NGUON_TRO_CHOI: readonly string[] = [GOC_TRO_CHOI, GOC_CU.troChoi];
export const NGUON_STUDIO: readonly string[] = [GOC_STUDIO, GOC_CU.studio];

/**
 * KHÁCH NHÚNG NGOÀI của `/nhung` + API ranh giới (CORS): KHÔNG CÓ (chủ project 12/11/2026 - giữ quyền sở hữu, không website nào ngoài
 * hệ tsudev nhúng / gọi bản đồ). `/nhung` chỉ cho studio nhúng. Thêm phần tử vào đây là quyết định của CHỦ PROJECT, không phải agent
 * (bài thử `ten-mien.test.ts` khóa danh sách rỗng).
 */
export const NGUON_NHUNG_NGOAI: readonly string[] = [];

/** Máy chủ phòng nhiều người: Worker `ban-do-3d-phong`, Custom Domain (`workers/phong/wrangler.toml`, giữ cả tên cũ cho trang cũ còn mở). */
export const PHONG_WSS = 'wss://phong-nuicam3d.tsumind.com';

const thoat = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const xemTruoc = (dsDuAn: readonly string[]): RegExp => new RegExp(`^https://([a-z0-9-]{1,63}\\.)?(${dsDuAn.map(thoat).join('|')})\\.pages\\.dev$`);
export const XEM_TRUOC_TRO_CHOI = xemTruoc(DU_AN_PAGES.troChoi);
export const XEM_TRUOC_STUDIO = xemTruoc(DU_AN_PAGES.studio);

/** Origin được gọi API trò chơi (cookie thiết bị, báo lỗi, đăng ký...): gốc trò chơi + bản xem trước + localhost. */
export const laNguonTroChoi = (o: string | null | undefined): boolean =>
  !!o && (NGUON_TRO_CHOI.includes(o) || XEM_TRUOC_TRO_CHOI.test(o) || /^http:\/\/localhost(:\d+)?$/.test(o));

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
