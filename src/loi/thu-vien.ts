/**
 * THƯ VIỆN TÀI NGUYÊN (đợt 9 Q12 = đợt 8 P9, W4.3) - phần THUẦN dùng chung studio + trò chơi + Worker.
 *  - Nhóm (thẻ phân loại) cho MỌI mẫu: mô hình dựng sẵn trong `public/models` (theo tên tệp) + mô hình người dùng nhập (mã `tn-...`).
 *  - Kiểm dữ liệu tài nguyên gửi lên Worker (tên, nhóm, thẻ, tỉ lệ).
 *  - Báo cáo nhập (tam giác trước / sau, dung lượng, cảnh báo) + đơn vị / trục cho bước CHUẨN HOÁ.
 */
import { lonNhat } from './mang';
export const NHOM_TN = ['nha', 'cong-trinh', 'thuc-vat', 'hang-rao', 'phuong-tien', 'nguoi', 'bien-bao', 'den', 'tien-ich', 'tuy-chinh'] as const;
export type NhomTn = (typeof NHOM_TN)[number];
export const NHAN_NHOM: Record<NhomTn, string> = {
  nha: 'Nhà', 'cong-trinh': 'Công trình công cộng', 'thuc-vat': 'Thực vật', 'hang-rao': 'Hàng rào', 'phuong-tien': 'Phương tiện', nguoi: 'Người',
  'bien-bao': 'Biển báo', den: 'Đèn', 'tien-ich': 'Tiện ích', 'tuy-chinh': 'Mô hình tùy chỉnh',
};
export const laNhomTn = (v: unknown): v is NhomTn => typeof v === 'string' && (NHOM_TN as readonly string[]).includes(v);
/** Mã tài nguyên người dùng: `tn-` + 6-20 ký tự thường / số. */
export const laMaTn = (v: unknown): v is string => typeof v === 'string' && /^tn-[a-z0-9]{6,20}$/.test(v);

/** Nhóm của mô hình dựng sẵn theo tên tệp (manifest). Không đoán được thì Tiện ích. THUẦN. */
export const nhomCuaMau = (ma: string): NhomTn => {
  // KHÔNG `^nha` trơn: khớp cả `nhan-vat-*` (người) - lọc "không người" của 3D nhúng (kế hoạch N3) bắt được lỗi này.
  if (/^nha($|-)|^quan$/.test(ma)) return 'nha';
  if (/^(tru-so|van-phong-ap|cong-an|tram-y-te|truong-hoc|cho|chua|chua-khmer|cong-chao|ga-cap-treo)/.test(ma)) return 'cong-trinh';
  if (/^(thot-not|dua|xoai|tre|cay|co-|hoa|lua)/.test(ma)) return 'thuc-vat';
  if (/^(hang-rao|rao|coc)/.test(ma)) return 'hang-rao';
  if (/^(xe|o-to|may-|can-cau|ca-no|thuyen|cabin|toa)/.test(ma)) return 'phuong-tien';
  if (/^nhan-vat|^nguoi/.test(ma)) return 'nguoi';
  if (/^bien/.test(ma)) return 'bien-bao';
  if (/^den|^cot-den/.test(ma)) return 'den';
  return 'tien-ich';
};

export interface TaiNguyenVao { ten: string; nhom: NhomTn; the: string[]; tiLe: number }
/** Kiểm + chuẩn hóa dữ liệu sửa tài nguyên (Worker). Lỗi -> ném `Error` thông điệp tiếng Việt. THUẦN. */
export const docTaiNguyenVao = (b: Record<string, unknown>): TaiNguyenVao => {
  const ten = typeof b.ten === 'string' ? b.ten.trim() : '';
  if (!ten || ten.length > 120) throw new Error('Tên tài nguyên 1-120 ký tự.');
  if (!laNhomTn(b.nhom)) throw new Error('Nhóm tài nguyên không hợp lệ.');
  const the = Array.isArray(b.the) ? [...new Set(b.the.filter((x): x is string => typeof x === 'string').map((x) => x.trim().toLowerCase()).filter((x) => x && x.length <= 30))].slice(0, 12) : [];
  const tiLe = typeof b.tiLe === 'number' && Number.isFinite(b.tiLe) ? Math.min(100, Math.max(0.01, b.tiLe)) : 1;
  return { ten, nhom: b.nhom, the, tiLe };
};

/** Đơn vị của tệp nguồn -> hệ số ra mét (chuẩn hóa). */
export const DON_VI: Record<'m' | 'cm' | 'mm' | 'inch' | 'ft', number> = { m: 1, cm: 0.01, mm: 0.001, inch: 0.0254, ft: 0.3048 };
/**
 * Đoán đơn vị theo kích thước hộp bao lớn nhất (m nếu đọc thẳng): > 400 "mét" mà là một mô hình thì gần như chắc là cm / mm. THUẦN.
 */
export const doanDonVi = (canhLonNhat: number): keyof typeof DON_VI => (canhLonNhat > 4000 ? 'mm' : canhLonNhat > 400 ? 'cm' : 'm');

export const GIOI_HAN_NHAP = { tamGiac: 150000, tamGiacCanhBao: 30000, coTep: 8 * 1024 * 1024 } as const;
export interface BaoCaoNhap { tamGiacTruoc: number; tamGiacSau: number[]; coTruoc: number; coSau: number; canhBao: string[] }
/** Cảnh báo theo số đo sau tối ưu (ngân sách tài liệu tài nguyên: một mô hình đặt thêm <= 30k tam giác). THUẦN. */
export const canhBaoNhap = (b: Omit<BaoCaoNhap, 'canhBao'>, kich: [number, number, number]): string[] => {
  const ra: string[] = [];
  if (b.tamGiacSau[0] > GIOI_HAN_NHAP.tamGiacCanhBao) ra.push(`Mức chi tiết cao nhất còn ${b.tamGiacSau[0].toLocaleString('vi-VN')} tam giác (> ${GIOI_HAN_NHAP.tamGiacCanhBao.toLocaleString('vi-VN')}) - nặng khi đặt nhiều bản.`);
  if (b.coSau > GIOI_HAN_NHAP.coTep) ra.push(`Tệp sau tối ưu ${(b.coSau / 1048576).toFixed(1)} MB > 8 MB - máy chủ sẽ từ chối.`);
  if (lonNhat(kich) > 200) ra.push(`Mô hình rộng ${lonNhat(kich).toFixed(0)} m - kiểm lại đơn vị.`);
  if (lonNhat(kich) < 0.05) ra.push('Mô hình nhỏ hơn 5 cm - kiểm lại đơn vị.');
  return ra;
};
/** Tỉ lệ tam giác của các mức LOD (mức 0 = gốc sau khi gộp đỉnh). */
export const TI_LE_LOD = [1, 0.4, 0.12] as const;
/** Khoảng cách (m) đổi mức LOD trong trò chơi theo bán kính mô hình. THUẦN. */
export const khoangLod = (banKinh: number): [number, number, number] => [0, Math.max(25, banKinh * 12), Math.max(70, banKinh * 35)];

/** Số lần một mẫu được dùng trong danh sách thao tác (đặt mô hình `them`). THUẦN. */
export const soLanDung = (ds: ReadonlyArray<{ loai: string }>, ma: string): number => ds.filter((t) => t.loai === 'them' && (t as { mo?: string }).mo === ma).length;

/**
 * Mô hình CHẠY THEO TUYẾN (W4.3 "phương tiện tĩnh hoặc chạy theo tuyến"): vị trí + hướng tại thời điểm `t` (giây), đi tới cuối tuyến
 * rồi quay đầu chạy về (tuyến khép kín thì chạy vòng). `ra` ghi đè tại chỗ - KHÔNG cấp phát (gọi mỗi khung). Hướng theo quy ước
 * mô hình nhìn về (-sin h, -cos h). THUẦN.
 */
export const viTriTheoTuyen = (diem: ReadonlyArray<readonly [number, number]>, dai: readonly number[], tocMs: number, t: number, ra: { x: number; z: number; huong: number }): void => {
  const L = dai[dai.length - 1];
  if (!(L > 0)) { ra.x = diem[0][0]; ra.z = diem[0][1]; return; }
  const khep = Math.hypot(diem[0][0] - diem[diem.length - 1][0], diem[0][1] - diem[diem.length - 1][1]) < 0.5;
  const q = (t * tocMs) % (khep ? L : 2 * L);
  const tien = q <= L;
  const s = tien ? q : 2 * L - q;
  let i = 0;
  while (i < dai.length - 2 && dai[i + 1] < s) i += 1;
  const [a, b] = [diem[i], diem[i + 1]];
  const f = (s - dai[i]) / ((dai[i + 1] - dai[i]) || 1);
  ra.x = a[0] + (b[0] - a[0]) * f; ra.z = a[1] + (b[1] - a[1]) * f;
  const [dx, dz] = tien ? [b[0] - a[0], b[1] - a[1]] : [a[0] - b[0], a[1] - b[1]];
  ra.huong = Math.atan2(-dx, -dz);
};
/** Quãng tích luỹ dọc tuyến (dùng một lần lúc nạp). THUẦN. */
export const daiTichLuy = (diem: ReadonlyArray<readonly [number, number]>): number[] => {
  const ra = [0];
  for (let i = 1; i < diem.length; i += 1) ra.push(ra[i - 1] + Math.hypot(diem[i][0] - diem[i - 1][0], diem[i][1] - diem[i - 1][1]));
  return ra;
};
