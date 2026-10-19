/**
 * SỔ CÁI ĐIỂM (đợt 4, Phase E2) - phần THUẦN: sự kiện từ Outbox của máy khách -> bút toán sổ cái. Máy chủ KHÔNG tin điểm máy khách
 * tự tính: câu trả lời được CHẤM LẠI từ gói nội dung gốc (có đáp án, chỉ máy chủ giữ), quãng đường bị kẹp theo tốc độ hợp lý và trần
 * ngày. Sổ cái CHỈ-THÊM (trigger chặn sửa / xóa); mỗi sự kiện có `id` duy nhất -> gửi lại không cộng trùng (INSERT OR IGNORE).
 *
 * Ba loại số (Q9 - điểm chỉ đổi vật phẩm trong game):
 *   thuong  : điểm thưởng, TIÊU được ở cửa hàng (trả lời đúng: 10 x độ khó; trần 300 / ngày)
 *   y-thuc  : điểm ý thức giao thông = uy tín (+1 mỗi 2 km lái xe, -3 mỗi lần bị nhắc vi phạm), không tiêu được
 *   xp      : kinh nghiệm / cấp (+5 mỗi câu trả lời, +2 mỗi km đi được; trần 50 km / ngày)
 */

export type LoaiDiem = 'thuong' | 'y-thuc' | 'xp';
export type SuKien =
  | { id: string; loai: 'tra-loi'; luc: number; cauHoi: string; chon: number }
  | { id: string; loai: 'quang-duong'; luc: number; met: number; laiXe: boolean }
  | { id: string; loai: 'vi-pham'; luc: number; kieu: string };

export interface ButToan { suKien: string; loai: LoaiDiem; diem: number; lyDo: string }
export interface NguCanhCham {
  /** Đáp án gốc: mã câu hỏi -> { dapAn, doKho } (từ gói nội dung đã xuất bản trong D1). */
  dapAn: ReadonlyMap<string, { dapAn: number; doKho: number }>;
  /** Đã cộng hôm nay (theo thiết bị / tài khoản), để áp trần. */
  homNay: { thuong: number; met: number };
  /** Câu hỏi đã được chấm trước đây (mỗi câu chỉ tính điểm thưởng MỘT lần). */
  daTraLoi: ReadonlySet<string>;
  /** Thời điểm (ms) của sự kiện quãng đường trước đó - để kẹp tốc độ. */
  quangDuongTruoc: number | null;
}

export const TRAN = { thuongNgay: 300, metNgay: 50000, tocDoMax: 35, loSuKien: 100 } as const;
const MA = /^[A-Za-z0-9_-]{8,64}$/;

/** Kiểm + chuẩn hóa lô sự kiện thô (dữ liệu máy khách gửi). Hỏng thì bỏ, không làm hỏng cả lô. */
export const docLo = (tho: unknown, bayGio: number): SuKien[] => {
  const ds = Array.isArray((tho as { suKien?: unknown })?.suKien) ? (tho as { suKien: unknown[] }).suKien.slice(0, TRAN.loSuKien) : [];
  const ra: SuKien[] = [];
  for (const x of ds as Array<Record<string, unknown>>) {
    const id = typeof x?.id === 'string' && MA.test(x.id) ? x.id : null;
    const luc = Number(x?.luc);
    // Thời điểm trong 7 ngày qua và không ở tương lai (lệch đồng hồ cho phép 5 phút) - Outbox offline giữ tối đa vài ngày.
    if (!id || !Number.isFinite(luc) || luc > bayGio + 300_000 || luc < bayGio - 7 * 86_400_000) continue;
    if (x.loai === 'tra-loi' && typeof x.cauHoi === 'string' && Number.isInteger(x.chon)) ra.push({ id, loai: 'tra-loi', luc, cauHoi: x.cauHoi.slice(0, 64), chon: x.chon as number });
    else if (x.loai === 'quang-duong' && Number.isFinite(Number(x.met)) && Number(x.met) > 0) ra.push({ id, loai: 'quang-duong', luc, met: Math.min(5000, Number(x.met)), laiXe: x.laiXe === true });
    else if (x.loai === 'vi-pham' && typeof x.kieu === 'string') ra.push({ id, loai: 'vi-pham', luc, kieu: x.kieu.slice(0, 32) });
  }
  return ra.sort((a, b) => a.luc - b.luc);
};

/** Chấm một lô (đã sắp theo thời gian). Trả bút toán; ngữ cảnh `ng` được CẬP NHẬT tại chỗ để sự kiện sau thấy trần đã dùng. */
export const chamLo = (ds: readonly SuKien[], ng: NguCanhCham): ButToan[] => {
  const ra: ButToan[] = [];
  const daTra = new Set(ng.daTraLoi);
  for (const s of ds) {
    if (s.loai === 'tra-loi') {
      const g = ng.dapAn.get(s.cauHoi);
      if (!g) continue; // câu không có trong gói đã xuất bản: không chấm
      ra.push({ suKien: s.id, loai: 'xp', diem: 5, lyDo: `tra-loi:${s.cauHoi}` });
      if (s.chon === g.dapAn && !daTra.has(s.cauHoi)) {
        const d = Math.max(0, Math.min(g.doKho * 10, TRAN.thuongNgay - ng.homNay.thuong));
        if (d > 0) { ra.push({ suKien: `${s.id}:t`, loai: 'thuong', diem: d, lyDo: `dung:${s.cauHoi}` }); ng.homNay.thuong += d; }
      }
      daTra.add(s.cauHoi);
    } else if (s.loai === 'quang-duong') {
      // Kẹp theo tốc độ hợp lý giữa hai sự kiện (35 m/s ~ 126 km/h) và trần ngày - không thể "cày" bằng sự kiện giả.
      const tg = ng.quangDuongTruoc === null ? 60 : Math.max(0, (s.luc - ng.quangDuongTruoc) / 1000);
      ng.quangDuongTruoc = s.luc;
      const met = Math.max(0, Math.min(s.met, tg * TRAN.tocDoMax, TRAN.metNgay - ng.homNay.met));
      // Dòng 0 điểm ghi số mét ĐÃ KẸP + mốc thời gian (kể cả 0 m) - lượt sau dựa vào đó để áp trần ngày và kẹp tốc độ.
      ra.push({ suKien: `${s.id}:qd`, loai: 'xp', diem: 0, lyDo: `qd:${Math.round(met)}` });
      if (met <= 0) continue;
      const kmTruoc = Math.floor(ng.homNay.met / 1000); ng.homNay.met += met; const kmSau = Math.floor(ng.homNay.met / 1000);
      if (kmSau > kmTruoc) ra.push({ suKien: s.id, loai: 'xp', diem: 2 * (kmSau - kmTruoc), lyDo: 'quang-duong' });
      if (s.laiXe && Math.floor(ng.homNay.met / 2000) > Math.floor((ng.homNay.met - met) / 2000)) ra.push({ suKien: `${s.id}:y`, loai: 'y-thuc', diem: 1, lyDo: 'lai-an-toan' });
    } else {
      ra.push({ suKien: s.id, loai: 'y-thuc', diem: -3, lyDo: `vi-pham:${s.kieu}` });
    }
  }
  return ra;
};

/** Cấp từ XP: cấp n cần 50 x n x (n + 1) / 2 XP (50, 150, 300, ...). */
export const capTuXp = (xp: number): { cap: number; conThieu: number } => {
  let cap = 0;
  while (50 * ((cap + 1) * (cap + 2)) / 2 <= xp) cap += 1;
  return { cap, conThieu: 50 * ((cap + 1) * (cap + 2)) / 2 - xp };
};
