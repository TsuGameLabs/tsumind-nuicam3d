/**
 * NGƯỜI TỰ ĐỘNG TẤT ĐỊNH (đợt 9 Q5 = đợt 8 P6, Y16 - "NPC đồng bộ MỌI thiết bị") - phần THUẦN.
 *
 * Trước đây mỗi máy tự bước người tự động bằng `Math.random` từ lúc mở trang: hai người chơi đứng cạnh nhau thấy cùng một người ở hai
 * chỗ khác nhau, làm hai việc khác nhau. Nay vị trí / việc đang làm là HÀM của (hạt giống người đó, ĐỒNG HỒ CHUNG) - không mô phỏng
 * từng khung, không cần gửi gì qua mạng; máy nào tính cũng ra cùng kết quả:
 *  - Thời gian chia thành LƯỢT `LUOT` giây (lệch pha theo hạt giống). Lượt k: đi từ điểm của lượt k-1 tới điểm của lượt k (qua "chỗ
 *    tụ" của nhà - đoạn nào cũng đã dò không vướng tường / nước / lòng đường), tới nơi thì đứng / làm một cử chỉ tới hết lượt.
 *  - Điểm của lượt k chọn bằng số giả ngẫu nhiên (hạt giống, k) trong DANH SÁCH ĐIỂM ĐI ĐƯỢC quanh nhà, dò một lần lúc người đó vào tầm.
 *    Phép dò chỉ dùng dữ liệu TĨNH (đường, nhà, công trình, nước) - giống nhau trên mọi máy.
 * Phản ứng với người chơi (vẫy chào, giật mình khi xe lao tới) vẫn tính tại máy (hướng mặt + hoạt ảnh, không dời chỗ).
 * Đồng hồ chung = giờ máy + độ lệch đo với phòng chơi (`dongHoChung`); không có phòng thì giờ máy (máy nào cũng đồng bộ NTP, lệch < 1 giây).
 */

import { DAI_CU_CHI } from './nhan-vat-that';

/** Độ dài một lượt (giây): đi tối đa 2 x `BAN_KINH_DI` m với 1,3 m/giây rồi nghỉ phần còn lại. */
export const LUOT = 24;
export const BAN_KINH_DI = 11;
export const TOC_DI_TD = 1.3;
/** Số điểm thử quanh nhà, số điểm giữ lại. */
const SO_THU = 28;
export const SO_DIEM = 7;

/** Số giả ngẫu nhiên [0, 1) từ (a, b, c) - tất định, nhanh (băm kiểu mulberry32). THUẦN. */
export const ngauNhienTd = (a: number, b: number, c = 0): number => {
  let t = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b) ^ Math.imul((c | 0) + 0x165667b1, 0xc2b2ae35)) >>> 0;
  t = (t + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export interface DiemDi { x: number; z: number }
/** Bộ điểm đi được của một người: `tu` = chỗ tụ (giữa các đường đi), `ds` = điểm quanh đó. */
export interface BanDoDi { tu: DiemDi; ds: DiemDi[] }

/**
 * Dò điểm đi được quanh nhà. `diDuoc(x, z, tuX, tuZ)`: điểm tới đứng được VÀ đường thẳng từ (tuX, tuZ) tới đó không vướng. Chỗ tụ: điểm
 * gần nhà nhất đứng được (nhà thường là giữa sân / mái công trình). Không tìm được gì: đứng yên ở chỗ sinh. THUẦN (với `diDuoc` tĩnh).
 */
export const doBanDoDi = (hatGiong: number, sinhX: number, sinhZ: number, diDuoc: (x: number, z: number, tuX?: number, tuZ?: number) => boolean): BanDoDi => {
  let tu: DiemDi = { x: sinhX, z: sinhZ };
  if (!diDuoc(sinhX, sinhZ)) {
    for (let j = 0; j < SO_THU; j += 1) {
      const g = ngauNhienTd(hatGiong, 900 + j) * Math.PI * 2;
      const r = 2 + (j / SO_THU) * BAN_KINH_DI;
      const [x, z] = [sinhX + Math.sin(g) * r, sinhZ + Math.cos(g) * r];
      if (diDuoc(x, z)) { tu = { x, z }; break; }
    }
  }
  const ds: DiemDi[] = [];
  for (let j = 0; j < SO_THU && ds.length < SO_DIEM; j += 1) {
    const g = ngauNhienTd(hatGiong, j, 1) * Math.PI * 2;
    const r = 3 + ngauNhienTd(hatGiong, j, 2) * (BAN_KINH_DI - 3);
    const [x, z] = [tu.x + Math.sin(g) * r, tu.z + Math.cos(g) * r];
    if (diDuoc(x, z, tu.x, tu.z)) ds.push({ x, z });
  }
  if (!ds.length) ds.push({ ...tu });
  return { tu, ds };
};

/** Việc làm lúc tới nơi (tên hoạt ảnh); `dung` = đứng nghỉ. */
const VIEC_TOI_NOI = ['dung', 'dung', 'dung', 'nhin-quanh', 'gai-dau', 'noi-chuyen', 'vay-tay'] as const;
export type ViecTd = 'di' | (typeof VIEC_TOI_NOI)[number];

export interface TrangThaiTd { x: number; z: number; huong: number; viec: ViecTd; /** Giây đã làm việc hiện tại (cho pha hoạt ảnh). */ da: number }

const diemLuot = (hatGiong: number, k: number, bd: BanDoDi): DiemDi => bd.ds[Math.floor(ngauNhienTd(hatGiong, k, 7) * bd.ds.length) % bd.ds.length];

/**
 * Trạng thái của một người ở thời điểm `t` (giây, đồng hồ chung). Ghi vào `ra` (không cấp phát mỗi khung). THUẦN.
 * Đường đi lượt k: điểm(k-1) -> chỗ tụ -> điểm(k); hướng mặt theo đoạn đang đi; tới nơi quay theo hướng đoạn cuối.
 */
export const trangThaiTai = (hatGiong: number, bd: BanDoDi, t: number, ra: TrangThaiTd): TrangThaiTd => {
  const lech = ngauNhienTd(hatGiong, 3) * LUOT;
  const u = t + lech;
  const k = Math.floor(u / LUOT);
  const trong = u - k * LUOT;
  const a = diemLuot(hatGiong, k - 1, bd);
  const b = diemLuot(hatGiong, k, bd);
  const c = bd.tu;
  const d1 = Math.hypot(c.x - a.x, c.z - a.z);
  const d2 = Math.hypot(b.x - c.x, b.z - c.z);
  // Cùng điểm với lượt trước: không đi qua chỗ tụ.
  const quaTu = a !== b;
  const quang = trong * TOC_DI_TD;
  if (quaTu && quang < d1) {
    const f = quang / Math.max(1e-6, d1);
    ra.x = a.x + (c.x - a.x) * f; ra.z = a.z + (c.z - a.z) * f; ra.huong = Math.atan2(c.x - a.x, c.z - a.z); ra.viec = 'di'; ra.da = trong;
    return ra;
  }
  if (quaTu && quang < d1 + d2) {
    const f = (quang - d1) / Math.max(1e-6, d2);
    ra.x = c.x + (b.x - c.x) * f; ra.z = c.z + (b.z - c.z) * f; ra.huong = Math.atan2(b.x - c.x, b.z - c.z); ra.viec = 'di'; ra.da = trong;
    return ra;
  }
  ra.x = b.x; ra.z = b.z;
  ra.huong = quaTu && d2 > 1e-3 ? Math.atan2(b.x - c.x, b.z - c.z) : ngauNhienTd(hatGiong, k, 5) * Math.PI * 2;
  ra.viec = VIEC_TOI_NOI[Math.floor(ngauNhienTd(hatGiong, k, 6) * VIEC_TOI_NOI.length) % VIEC_TOI_NOI.length];
  ra.da = trong - (quaTu ? (d1 + d2) / TOC_DI_TD : 0);
  // Cử chỉ làm một lượt rồi đứng nghỉ (không lặp một động tác 15 giây).
  if (ra.viec !== 'dung' && ra.da > DAI_CU_CHI[ra.viec]) ra.viec = 'dung';
  return ra;
};

/**
 * Độ lệch đồng hồ máy so với máy chủ phòng (ms): máy chủ gửi giờ của nó lúc chào; nửa thời gian khứ hồi coi là trễ một chiều.
 * Lấy mẫu có khứ hồi NGẮN nhất (ít nhiễu nhất). THUẦN.
 */
export const lechDongHo = (mau: Array<{ gui: number; nhan: number; mayChu: number }>): number => {
  if (!mau.length) return 0;
  const tot = mau.reduce((a, b) => (b.nhan - b.gui < a.nhan - a.gui ? b : a));
  return tot.mayChu + (tot.nhan - tot.gui) / 2 - tot.nhan;
};

/**
 * NPC CÓ TÊN (hỏi đáp) quay sang NGƯỜI ĐẾN SAU (Y16): `den` = mốc lúc từng người (mã) bước vào tầm; `gan` = mã những người đang
 * trong tầm. Cập nhật `den` (thêm người mới với mốc `t`, bỏ người đã ra) rồi trả mã người đến SAU CÙNG (null = không ai). Cuộc trò
 * chuyện của người đến trước KHÔNG bị đóng - chỉ NPC quay mặt. THUẦN (đổi `den`).
 */
export const nguoiDuocNhin = (den: Map<number, number>, gan: readonly number[], t: number): number | null => {
  for (const id of [...den.keys()]) if (!gan.includes(id)) den.delete(id);
  for (const id of gan) if (!den.has(id)) den.set(id, t);
  let chon: number | null = null; let moc = -Infinity;
  for (const [id, m] of den) if (m > moc || (m === moc && chon !== null && id > chon)) { chon = id; moc = m; }
  return chon;
};
