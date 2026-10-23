/**
 * TRUY CẬP CỦA THIẾT BỊ (kế hoạch Q1, 23/10/2026): mỗi lần mở trò chơi (`/api/toi`), tạo thiết bị (`/api/thiet-bi`) và xin vé phòng
 * chơi (`/api/ve-phong`) -> MỘT câu UPSERT vào `truy_cap` (gộp theo thiết bị + IP đã băm + ngày giờ VN) + cập nhật cột tóm tắt trên
 * `thiet_bi`, chạy TRONG CÙNG lô D1 với câu sẵn có của tuyến đó (không thêm lượt khứ hồi).
 * IP THÔ là dữ liệu cá nhân: chỉ vào D1 (studio Quản trị / Giám sát xem), không ra log Worker; cron 90 ngày xóa IP thô, giữ bản băm.
 */
import type { CsdlGhi, Lenh } from './csdl';
import { bamIp } from './gioi-han';
import { tachTrinhDuyet } from '../../../src/loi/thuy-van';
import { tomTrinhDuyet } from '../../../src/loi/bao-loi';

/** Ngày theo giờ Việt Nam (UTC+7) - một dòng `truy_cap` mỗi (thiết bị, IP, ngày). */
export const ngayVn = (bayGio: number): string => new Date(bayGio + 7 * 3600_000).toISOString().slice(0, 10);

/** Phiên bản trò chơi trình duyệt gửi kèm (`/api/toi?v=0.21.0`) - chỉ nhận dạng SemVer. */
export const docPhienBan = (x: string | null): string | null => (x && /^\d{1,3}\.\d{1,3}\.\d{1,4}$/.test(x) ? x : null);

export interface ThongTinTruyCap { ip: string | null; ipBam: string | null; quocGia: string | null; asn: string | null; heDieuHanh: string | null; trinhDuyet: string | null; phienBan: string | null }

export const docTruyCap = async (req: Request, muoi: string): Promise<ThongTinTruyCap> => {
  const h = req.headers;
  const ip = (h.get('cf-connecting-ip') ?? '').slice(0, 64) || null;
  const { trinhDuyet, heDieuHanh } = tachTrinhDuyet(tomTrinhDuyet((h.get('user-agent') ?? '').slice(0, 300)));
  return {
    ip, ipBam: ip ? await bamIp(ip, muoi) : null,
    quocGia: (h.get('cf-ipcountry') ?? '').slice(0, 4).toUpperCase() || null,
    asn: (h.get('x-asn') ?? '').replace(/[^\w .-]/g, '').slice(0, 80) || null,
    heDieuHanh: heDieuHanh || null, trinhDuyet: trinhDuyet || null,
    phienBan: docPhienBan(new URL(req.url).searchParams.get('v')),
  };
};

/**
 * Lệnh ghi một lần truy cập. Không có IP (máy dev / lượt nội bộ) thì chỉ cập nhật `lan_cuoi` + HĐH / trình duyệt. Thiết bị đã xóa
 * (`xoa_luc`) không được cập nhật lại (dữ liệu cá nhân đã dọn).
 */
export const lenhTruyCap = (tb: string, v: ThongTinTruyCap, bayGio = Date.now()): Lenh[] => [
  ...(v.ipBam ? [{
    sql: `INSERT INTO truy_cap (thiet_bi_id, ip_bam, ngay, ip, quoc_gia, asn, he_dieu_hanh, trinh_duyet, phien_ban) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
          ON CONFLICT (thiet_bi_id, ip_bam, ngay) DO UPDATE SET so_lan = so_lan + 1, luc = datetime('now'), ip = COALESCE(excluded.ip, ip),
            asn = COALESCE(excluded.asn, asn), phien_ban = COALESCE(excluded.phien_ban, phien_ban)`,
    thamSo: [tb, v.ipBam, ngayVn(bayGio), v.ip, v.quocGia, v.asn, v.heDieuHanh, v.trinhDuyet, v.phienBan],
  }] : []),
  {
    sql: `UPDATE thiet_bi SET lan_cuoi = datetime('now'), ip_cuoi = COALESCE(?2, ip_cuoi), ip_bam_cuoi = COALESCE(?3, ip_bam_cuoi), quoc_gia = COALESCE(?4, quoc_gia),
            he_dieu_hanh = COALESCE(?5, he_dieu_hanh), trinh_duyet_gon = COALESCE(?6, trinh_duyet_gon), phien_ban = COALESCE(?7, phien_ban)
          WHERE id = ?1 AND xoa_luc IS NULL`,
    thamSo: [tb, v.ip, v.ipBam, v.quocGia, v.heDieuHanh, v.trinhDuyet, v.phienBan],
  },
];

/** Cron: IP thô quá 90 ngày -> NULL (giữ `ip_bam` cho lọc "cùng IP"); dòng quá 365 ngày -> xóa. */
export const donTruyCap = (db: CsdlGhi) => db.chayLo([
  { sql: "UPDATE truy_cap SET ip = NULL, asn = NULL WHERE ip IS NOT NULL AND luc < datetime('now', '-90 days')", thamSo: [] },
  { sql: "DELETE FROM truy_cap WHERE luc < datetime('now', '-365 days')", thamSo: [] },
  { sql: "UPDATE thiet_bi SET ip_cuoi = NULL WHERE ip_cuoi IS NOT NULL AND lan_cuoi < datetime('now', '-90 days')", thamSo: [] },
]);
