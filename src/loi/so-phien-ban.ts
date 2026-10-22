/**
 * SỐ PHIÊN BẢN (kế hoạch G1, 22/10/2026): SemVer ở `package.json` (bắt đầu 0.11.0; tăng MINOR mỗi phase phát hành, PATCH cho sửa
 * nóng) + mã bản dựng `YYMMDD.<7 ký tự commit>` gắn lúc dựng (`vite.config.ts` -> `__PHIEN_BAN__`). Hiện ở `#nhan-thu` (dòng 2) và
 * gửi kèm báo lỗi. THUẦN.
 */

/** Ngày dựng dạng YYMMDD theo giờ Việt Nam (UTC+7) - bản dựng lúc 23 h UTC vẫn mang đúng ngày ở xã. */
export const ngayDung = (d: Date): string => {
  const vn = new Date(d.getTime() + 7 * 3600_000);
  const h = (n: number) => String(n).padStart(2, '0');
  return `${h(vn.getUTCFullYear() % 100)}${h(vn.getUTCMonth() + 1)}${h(vn.getUTCDate())}`;
};

/** `v0.11.0 · build 261022.411e2e6`. Thiếu mã commit (không có git) thì `build 261022.0000000`. */
export const chuoiPhienBan = (semver: string, d: Date, sha: string): string => {
  const ma = /^[0-9a-f]{7,}$/i.test(sha.trim()) ? sha.trim().slice(0, 7).toLowerCase() : '0000000';
  return `v${semver.replace(/^v/, '')} · build ${ngayDung(d)}.${ma}`;
};

/** Kiểm dạng chuỗi phiên bản (bài thử + Worker nhận báo lỗi). */
export const DANG_PHIEN_BAN = /^v\d+\.\d+\.\d+ · build \d{6}\.[0-9a-f]{7}$/;

/**
 * Mã bản gửi kèm báo lỗi (cột `ban` của D1 `bao_loi`, <= 40 ký tự, chỉ `[\w.-]`): `v0.11.0 · build 261022.411e2e6` ->
 * `v0.11.0-261022.411e2e6`. Không đúng dạng thì giữ `duPhong` (tên tệp JS chính - cách cũ).
 */
export const maBanBaoLoi = (phienBan: string, duPhong: string): string => {
  const m = /^(v\d+\.\d+\.\d+) · build (\d{6}\.[0-9a-f]{7})$/.exec(phienBan);
  return m ? `${m[1]}-${m[2]}` : duPhong;
};
