/**
 * THANH TRẠNG THÁI World Editor (kế hoạch X3, 27/10/2026) - chữ THUẦN cho ô "chế độ" và nút bắt lưới ở dải dưới bản đồ: công cụ
 * đang bật, chế độ thành phần (đỉnh / cạnh / mặt) khi có, số đối tượng đang chọn. Lớp DOM: `src/studio/bo-cuc.ts`.
 */
export const NHAN_CONG_CU: Readonly<Record<string, string>> = {
  chon: 'Chọn', diem: 'Điểm', duong: 'Đường', vung: 'Vùng', nha: 'Nhà', 'mo-hinh': 'Mô hình', 'dia-hinh': 'Địa hình',
  'ha-tang': 'Hạ tầng', 'hu-hong': 'Hư hỏng', 'cong-trinh': 'Công trình', rai: 'Rải cây', do: 'Đo', 'mat-bang': 'Mặt bằng', 'vach-ke': 'Vạch kẻ', 'cau-thang': 'Cầu thang', 'nen-mong': 'Nền móng', 'co-rai': 'Rải cỏ',
};
export const NHAN_TP: Readonly<Record<string, string>> = { dinh: 'Đỉnh', canh: 'Cạnh', mat: 'Mặt' };

/** "Chọn · Thành phần: Đỉnh · 3 đối tượng". Công cụ lạ giữ nguyên mã; không chọn gì thì bỏ phần số. */
export const chuCheDo = (cc: string, tp: string | null, soChon: number): string => {
  const ra = [NHAN_CONG_CU[cc] ?? cc];
  if (tp) ra.push(`Thành phần: ${NHAN_TP[tp] ?? tp}`);
  if (soChon > 0) ra.push(`${soChon} đối tượng`);
  return ra.join(' · ');
};

/** Chữ + tooltip của nút bắt lưới (bước 1 m, 15 độ, 0,1 lần - khớp `mo-hinh-dat.ts`). */
export const chuBatLuoi = (bat: boolean): { chu: string; mo: string } =>
  ({ chu: bat ? 'Bắt lưới: BẬT' : 'Bắt lưới: tắt', mo: `Bật / tắt bắt lưới (1 m, 15 độ, 0,1 lần) - phím X. Đang ${bat ? 'bật' : 'tắt'}.` });
