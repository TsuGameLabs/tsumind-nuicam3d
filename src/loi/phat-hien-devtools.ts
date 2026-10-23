/**
 * PHÁT HIỆN DEVTOOLS (kế hoạch B2, 23/10/2026) - LÕI THUẦN, chấm điểm nhiều tín hiệu + trễ (hysteresis). Đây là ƯỚC ĐOÁN, có
 * dương tính giả -> luôn có công tắc ở studio; lớp DOM (`src/bao-ve/`) chỉ lấy mẫu rồi gọi các hàm ở đây.
 *
 * Tín hiệu:
 *  - KÍCH THƯỚC: DevTools gắn trong cửa sổ làm vùng nội dung hụt MỘT chiều. Thu phóng trang co cả HAI chiều theo cùng tỉ lệ, nên ước
 *    tỉ lệ thu phóng từ chiều còn lại rồi đo phần hụt (không cần biết mức zoom). Gắn DƯỚI (hụt > 300 px - thanh công cụ trình duyệt
 *    không cao thế) = tín hiệu mạnh; gắn BÊN (hụt > 200 px) = yếu vì bảng bên của trình duyệt (danh sách đọc, trợ lý) cũng chiếm chỗ.
 *  - THỜI GIAN CONSOLE: khi DevTools mở, `console.table` một mảng lớn chậm hơn hẳn `console.log` (phải dựng bảng). Đo tỉ lệ, không
 *    đo tuyệt đối (máy yếu chậm cả hai). Bắt được cả DevTools tách cửa sổ.
 * Điện thoại / máy tính bảng: không có DevTools tại chỗ -> không đo (bàn phím ảo / thanh địa chỉ co giãn = dương tính giả).
 */

export interface MauDevtools {
  ngoaiRong: number; ngoaiCao: number; trongRong: number; trongCao: number;
  /** Đang toàn màn hình / cửa sổ thu nhỏ -> bỏ tín hiệu kích thước. */
  boKichThuoc?: boolean;
  /** Mili giây của `console.log` / `console.table` cùng dữ liệu; thiếu = không đo được. */
  tLog?: number; tBang?: number;
}

export const NGUONG_DUOI = 300;
export const NGUONG_BEN = 200;

export interface DiemDevtools { diem: number; lyDo: string[] }

/** Điểm một mẫu: >= 2 coi là mở. Gắn dưới 2, gắn bên 1, console chậm 2. */
export const chamDiemDevtools = (m: MauDevtools): DiemDevtools => {
  const lyDo: string[] = [];
  let diem = 0;
  const { ngoaiRong: oW, ngoaiCao: oH, trongRong: iW, trongCao: iH } = m;
  if (!m.boKichThuoc && oW > 0 && oH > 0 && iW > 0 && iH > 0) {
    const tlNgang = oW / iW; const tlDoc = oH / iH;
    // Hụt dọc ước theo tỉ lệ ngang (chiều ngang gần như không có khung trình duyệt).
    const hutDoc = oH - iH * tlNgang;
    // Hụt ngang ước theo tỉ lệ NHỎ hơn (tỉ lệ dọc lớn hơn thật vì thanh công cụ -> hụt ngang bị đánh giá thấp: thận trọng).
    const hutNgang = oW - iW * Math.min(tlNgang, tlDoc);
    if (hutDoc > NGUONG_DUOI) { diem += 2; lyDo.push(`duoi:${Math.round(hutDoc)}`); } else if (hutNgang > NGUONG_BEN) { diem += 1; lyDo.push(`ben:${Math.round(hutNgang)}`); }
  }
  if (m.tLog !== undefined && m.tBang !== undefined && Number.isFinite(m.tLog) && Number.isFinite(m.tBang) && m.tBang >= 3 && m.tBang > 8 * Math.max(m.tLog, 0.1)) {
    diem += 2; lyDo.push(`console:${m.tBang.toFixed(1)}/${m.tLog.toFixed(1)}`);
  }
  return { diem, lyDo };
};

export interface TrangThaiDevtools { mo: boolean; lienCao: number; lienThap: number }
export const TRANG_THAI_DAU: TrangThaiDevtools = { mo: false, lienCao: 0, lienThap: 0 };

/** Trễ: cần `soMo` mẫu LIÊN TIẾP đạt ngưỡng mới mở, `soDong` mẫu liên tiếp dưới ngưỡng mới đóng (một lần GC / giật không lật cờ). */
export const buocDevtools = (tt: TrangThaiDevtools, diem: number, o: { nguong?: number; soMo?: number; soDong?: number } = {}): TrangThaiDevtools => {
  const nguong = o.nguong ?? 2; const soMo = o.soMo ?? 2; const soDong = o.soDong ?? 3;
  const cao = diem >= nguong;
  const lienCao = cao ? tt.lienCao + 1 : 0; const lienThap = cao ? 0 : tt.lienThap + 1;
  const mo = tt.mo ? lienThap < soDong : lienCao >= soMo;
  return { mo, lienCao, lienThap };
};

/** Thiết bị cảm ứng chính (điện thoại / máy tính bảng, kể cả iPadOS báo là Mac) -> không đo. */
export const laThietBiCamUng = (ua: string, diemCham: number, troThoMo: boolean): boolean =>
  /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && diemCham > 1) || (troThoMo && diemCham > 0);
