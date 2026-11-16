/**
 * Phase SEC4 (16/11/2026): NIÊM PHONG NHẬT KÝ KIỂM TOÁN (SPEC MON-02 - bất biến thật). THUẦN (Web Crypto có ở Worker, trình duyệt, Node).
 *
 * `kiem_toan` đã CHỈ THÊM ở mức trigger (AN1). Trigger không chống được người có quyền quản trị D1 (xóa trigger rồi sửa). Thêm hai lớp:
 *  1. CHUỖI BĂM: cron gom các dòng kiểm toán mới thành một "niêm" (`niem_kiem_toan`): bam = SHA-256 nối tiếp từng dòng, bắt đầu từ
 *     `bam` của niêm trước (niêm đầu bắt đầu từ `GOC_CHUOI`). Sửa / xóa / chèn một dòng đã niêm = băm lệch ở đúng niêm đó.
 *  2. BẢN SAO WORM: mỗi niêm ghi MỘT đối tượng R2 `kiem-toan/<den_id 12 số>.json` (dòng + băm) - bucket bật Bucket Lock thì không
 *     ai (kể cả token Worker) sửa / xóa được trong hạn khóa. Viết lại cả chuỗi trong D1 vẫn lệch với bản R2.
 *
 * Dòng quá 365 ngày bị cron dọn hợp lệ (DAT-05) - niêm có dòng đầu quá hạn mà thiếu dòng là "hết hạn", không tính là hỏng.
 */

export const GOC_CHUOI = '0'.repeat(64);
/** Số dòng tối đa mỗi niêm (một lượt cron). */
export const DONG_MOI_NIEM = 500;
/** Kiểm toán giữ 365 ngày (`donKiemToan`); cộng 1 ngày cho lệch giờ cron. */
export const GIU_KIEM_TOAN_NGAY = 365;

export interface DongKiemToanGoc {
  id: number; luc: string; email: string; hanh_dong: string; doi_tuong: string | null;
  truoc: string | null; sau: string | null; ip: string | null; ua: string | null;
}
export interface NiemKiemToan {
  den_id: number; tu_id: number; so_dong: number; bam_truoc: string; bam: string;
  luc_dau: string; luc_cuoi: string; luc: string; r2_luc: string | null;
}

const hex = (b: ArrayBuffer): string => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
export const sha256Hex = async (s: string): Promise<string> => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

/** Dạng chuẩn của một dòng (thứ tự cột cố định, null giữ nguyên) - đổi hàm này = mọi niêm cũ lệch, KHÔNG đổi. */
export const chuoiDong = (d: DongKiemToanGoc): string =>
  JSON.stringify([Number(d.id), d.luc, d.email, d.hanh_dong, d.doi_tuong ?? null, d.truoc ?? null, d.sau ?? null, d.ip ?? null, d.ua ?? null]);

/** Băm nối tiếp: h_i = SHA-256(h_{i-1} + "\n" + chuoiDong(d_i)). */
export const bamNoi = async (truoc: string, ds: readonly DongKiemToanGoc[]): Promise<string> => {
  let h = truoc;
  for (const d of ds) h = await sha256Hex(`${h}\n${chuoiDong(d)}`);
  return h;
};

/** Khóa R2 của niêm - đệm 12 chữ số để liệt kê theo thứ tự. */
export const khoaR2Niem = (denId: number): string => `kiem-toan/${String(Math.trunc(denId)).padStart(12, '0')}.json`;

/** Nội dung bản sao R2 (đọc lại để đối chiếu ở `xacMinhBanSao`). */
export interface BanSaoNiem {
  phienBan: 1; tuId: number; denId: number; soDong: number; bamTruoc: string; bam: string; luc: string; dong: DongKiemToanGoc[];
}
export const taoBanSao = (n: Pick<NiemKiemToan, 'tu_id' | 'den_id' | 'so_dong' | 'bam_truoc' | 'bam' | 'luc'>, dong: DongKiemToanGoc[]): BanSaoNiem => ({
  phienBan: 1, tuId: n.tu_id, denId: n.den_id, soDong: n.so_dong, bamTruoc: n.bam_truoc, bam: n.bam, luc: n.luc, dong,
});

/** Dựng niêm mới cho các dòng (đã sắp theo id tăng) sau niêm `truoc` (null = niêm đầu). Không có dòng -> null. */
export const dungNiem = async (truoc: Pick<NiemKiemToan, 'bam'> | null, ds: readonly DongKiemToanGoc[], luc: string): Promise<Omit<NiemKiemToan, 'r2_luc'> | null> => {
  if (!ds.length) return null;
  const bamTruoc = truoc?.bam ?? GOC_CHUOI;
  return {
    tu_id: Number(ds[0].id), den_id: Number(ds[ds.length - 1].id), so_dong: ds.length, bam_truoc: bamTruoc, bam: await bamNoi(bamTruoc, ds),
    luc_dau: ds[0].luc, luc_cuoi: ds[ds.length - 1].luc, luc,
  };
};

export type LoiNiem = 'noi-chuoi' | 'sua' | 'xoa' | 'them' | 'ban-sao-lech' | 'thieu-ban-sao';
export const NHAN_LOI_NIEM: Record<LoiNiem, string> = {
  'noi-chuoi': 'Chuỗi niêm bị cắt / chèn (băm trước không khớp niêm liền trước)',
  sua: 'Dòng đã niêm bị SỬA (băm lệch)',
  xoa: 'Dòng đã niêm bị XÓA trước hạn 365 ngày',
  them: 'Có dòng lạ chen vào khoảng đã niêm',
  'ban-sao-lech': 'Bản sao R2 khác D1 (D1 có thể đã bị viết lại)',
  'thieu-ban-sao': 'Thiếu bản sao R2 của niêm',
};
export interface KetQuaXacMinh {
  nguyenVen: boolean;
  soNiem: number; soDongDaNiem: number; hetHan: number; chuaNiem: number;
  loi: Array<{ denId: number; loai: LoiNiem }>;
  /** Niêm cuối (đầu chuỗi) - in vào sổ tay / Telegram làm mốc ngoài. */
  dauChuoi: { denId: number; bam: string; luc: string } | null;
}

const msD1 = (s: string): number => Date.parse(`${s.replace(' ', 'T')}Z`);

/**
 * Xác minh chuỗi: `niem` sắp theo den_id tăng; `dongCua(tu, den)` trả các dòng HIỆN CÓ trong khoảng (sắp id). `chuaNiem` = số dòng có
 * id > niêm cuối. Dòng đầu của niêm quá 365 ngày mà thiếu dòng = hết hạn hợp lệ (cron dọn) - không băm lại được, bỏ qua.
 */
export const xacMinhChuoi = async (
  niem: readonly NiemKiemToan[], dongCua: (tu: number, den: number) => Promise<DongKiemToanGoc[]>, chuaNiem: number, bayGio: number,
): Promise<KetQuaXacMinh> => {
  const loi: KetQuaXacMinh['loi'] = [];
  let hetHan = 0; let soDong = 0;
  const moc = bayGio - (GIU_KIEM_TOAN_NGAY - 1) * 86_400_000;
  for (let i = 0; i < niem.length; i += 1) {
    const n = niem[i];
    const truoc = i === 0 ? GOC_CHUOI : niem[i - 1].bam;
    if (n.bam_truoc !== truoc || (i > 0 && n.tu_id <= niem[i - 1].den_id)) loi.push({ denId: n.den_id, loai: 'noi-chuoi' });
    const ds = await dongCua(n.tu_id, n.den_id);
    if (ds.length > n.so_dong) { loi.push({ denId: n.den_id, loai: 'them' }); continue; }
    if (ds.length < n.so_dong) {
      if (msD1(n.luc_dau) <= moc) { hetHan += 1; continue; }
      loi.push({ denId: n.den_id, loai: 'xoa' }); continue;
    }
    soDong += ds.length;
    if ((await bamNoi(n.bam_truoc, ds)) !== n.bam) loi.push({ denId: n.den_id, loai: 'sua' });
  }
  const cuoi = niem.length ? niem[niem.length - 1] : null;
  return {
    nguyenVen: loi.length === 0, soNiem: niem.length, soDongDaNiem: soDong, hetHan, chuaNiem, loi: loi.slice(0, 50),
    dauChuoi: cuoi ? { denId: cuoi.den_id, bam: cuoi.bam, luc: cuoi.luc } : null,
  };
};

/** Đối chiếu bản sao R2 với niêm D1 (cùng khoảng, cùng băm, và băm lại được từ dòng trong bản sao). */
export const xacMinhBanSao = async (n: NiemKiemToan, bs: unknown): Promise<LoiNiem | null> => {
  if (!bs || typeof bs !== 'object') return 'thieu-ban-sao';
  const b = bs as Partial<BanSaoNiem>;
  if (b.denId !== n.den_id || b.tuId !== n.tu_id || b.bam !== n.bam || b.bamTruoc !== n.bam_truoc || !Array.isArray(b.dong)) return 'ban-sao-lech';
  return (await bamNoi(b.bamTruoc, b.dong)) === b.bam ? null : 'ban-sao-lech';
};
