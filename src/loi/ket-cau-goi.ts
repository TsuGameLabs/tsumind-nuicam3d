/**
 * KẾT CẤU TỪ GÓI THẾ GIỚI (ST5g, 21/11/2026) - LÕI THUẦN, không three.js / DOM.
 *
 * ST5 (luồng B) đã cho studio vẽ CẦU THANG (`loi/cau-thang.ts`), NỀN MÓNG + sàn (`loi/nen-mong.ts`) và nét cọ RẢI THẢM CỎ
 * (`loi/co-rai.ts`), nhưng trò chơi bỏ qua ba kiểu thao tác đó. Đây là phần thuần của việc dựng đúng trong trò chơi:
 *   - `locNenMong` / `locCauThang` / `locCoRai`: bỏ bản ghi SAI (tọa độ không hữu hạn, ít đỉnh, cả hình ở ngoài vùng chơi, mã
 *     trùng) mà KHÔNG làm hỏng cả gói - cùng nếp `locNpcGoi` của ST6g; có trần số lượng để một gói hỏng không treo máy yếu.
 *   - `hopVatLy`: `Hop` của ST5 (nửa kích thước + `goc` quay local x -> (cos, sin)) sang hộp Rapier của `loi/vat-ly.ts`
 *     (`huong` quay local x -> (cos, -sin)), nên `huong = -goc`. Bậc / chiếu nghỉ / ô đệm / lan can / cột đều là hộp tĩnh.
 *   - `vatCanCoGoi` + `camTaiGop`: ô cấm của cỏ. Studio né theo HÌNH VẼ (`taoCamTai`); trò chơi còn có vật lý thật, nên ở đây
 *     ghép hai nguồn: lọc HÌNH trước (rẻ, tất định, khớp bản xem trước của studio) rồi mới dò VẬT LÝ (`vl.camTai` của
 *     `tim-duong.ts`) cho những điểm còn sót, có NGÂN SÁCH dò để một thảm 40.000 bụi không thành 40.000 lượt thả tia.
 *   - `docTai`: độ dốc (độ) tại một điểm để `sinhCoRai` bỏ vách đá (cỏ không mọc ngang trên sườn dựng).
 */
import type { CauThang } from './cau-thang';
import type { CoRai, VatCanCo } from './co-rai';
import type { Hop } from './khoi-hop';
import type { NenMong } from './nen-mong';
import { trongVungChoi, type RanhGioi } from './ranh-gioi';

type Diem = [number, number];

/** Hộp va chạm tĩnh của `loi/vat-ly.ts themHop`. */
export interface HopVl { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }

/** Trần số bản ghi mỗi kiểu (gói hỏng / cố ý phình không được treo máy yếu). */
export const TRAN_NM = 300;
export const TRAN_CT = 200;
export const TRAN_CO = 200;
/** Trần hộp va chạm đưa vào Rapier (một thang dài có thể ra vài trăm bậc). */
export const TRAN_HOP = 2400;
/** Trần tổng số bụi cỏ của cả gói (lõi ST5 đã chặn 40.000 bụi MỖI nét). */
export const TRAN_BUI_CO = 60000;
/** Số lượt dò vật lý tối đa cho cỏ; hết thì chỉ còn lọc theo hình. */
export const NGAN_SACH_DO = 20000;
/** Nửa kích thước nhỏ nhất của hộp va chạm (Rapier không nhận hộp dẹt 0). */
const NUA_TOI_THIEU = 0.03;

const laSo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const diemDung = (d: unknown): d is Diem[] =>
  Array.isArray(d) && d.length > 0 && d.every((p) => Array.isArray(p) && p.length >= 2 && laSo(p[0]) && laSo(p[1]));

/** Hình có ít nhất một đỉnh trong vùng chơi (cả hình ở ngoài thì trò chơi không dựng). */
const chamVungChoi = (d: readonly Diem[], ranh: RanhGioi | null): boolean =>
  !ranh || d.some(([x, z]) => trongVungChoi(ranh, x, z));

/** Lọc chung: bản ghi có `id` lạ / trùng, hình sai, hình ở ngoài vùng chơi đều bị bỏ. */
const loc = <T extends { id: string }>(ds: unknown, hinh: (t: T) => unknown, duDinh: (t: T) => boolean, ranh: RanhGioi | null, tran: number): T[] => {
  if (!Array.isArray(ds)) return [];
  const ra: T[] = [];
  const da = new Set<string>();
  for (const v of ds) {
    if (!v || typeof v !== 'object') continue;
    const t = v as T;
    if (typeof t.id !== 'string' || !t.id || da.has(t.id)) continue;
    const d = hinh(t);
    if (!diemDung(d) || !duDinh(t) || !chamVungChoi(d, ranh)) continue;
    da.add(t.id);
    ra.push(t);
    if (ra.length >= tran) break;
  }
  return ra;
};

export type NenMongId = NenMong & { id: string };
export type CauThangId = CauThang & { id: string };
export type CoRaiId = CoRai & { id: string };

/** Nền móng dựng được: đa giác >= 3 đỉnh, cao độ sàn hữu hạn. THUẦN. */
export const locNenMong = (ds: unknown, ranh: RanhGioi | null, tran = TRAN_NM): NenMongId[] =>
  loc<NenMongId>(ds, (t) => t.vong, (t) => t.vong.length >= 3 && (t.muc === undefined || laSo(t.muc)), ranh, tran);

/** Cầu thang dựng được: tuyến >= 2 điểm, bề rộng dương, có ít nhất một đoạn. THUẦN. */
export const locCauThang = (ds: unknown, ranh: RanhGioi | null, tran = TRAN_CT): CauThangId[] =>
  loc<CauThangId>(ds, (t) => t.diem, (t) => t.diem.length >= 2 && laSo(t.rong) && t.rong > 0
    && Array.isArray(t.doan) && t.doan.length > 0 && t.doan.every((d) => laSo(d.caoBac) && d.caoBac > 0 && laSo(d.sauBac) && d.sauBac > 0), ranh, tran);

/** Nét cọ cỏ dựng được: >= 1 điểm, bán kính + mật độ dương. THUẦN. */
export const locCoRai = (ds: unknown, ranh: RanhGioi | null, tran = TRAN_CO): CoRaiId[] =>
  loc<CoRaiId>(ds, (t) => t.diem, (t) => laSo(t.banKinh) && t.banKinh > 0 && laSo(t.matDo) && t.matDo > 0, ranh, tran);

/**
 * `Hop` của ST5 -> hộp tĩnh của Rapier. Hộp không hữu hạn / dẹt hẳn bị bỏ; nửa kích thước kẹp sàn `NUA_TOI_THIEU`.
 * `huong = -goc` vì `dinhHop` quay local x về (cos goc, sin goc) còn Rapier quay về (cos huong, -sin huong). THUẦN.
 */
export const hopVatLy = (ds: readonly Hop[], tran = TRAN_HOP): HopVl[] => {
  const ra: HopVl[] = [];
  for (const h of ds) {
    if (!laSo(h.x) || !laSo(h.y) || !laSo(h.z) || !laSo(h.hx) || !laSo(h.hy) || !laSo(h.hz) || !laSo(h.goc)) continue;
    if (h.hy <= 1e-4) continue;
    ra.push({
      x: h.x, y: h.y, z: h.z,
      nuaX: Math.max(NUA_TOI_THIEU, h.hx), nuaY: Math.max(NUA_TOI_THIEU, h.hy), nuaZ: Math.max(NUA_TOI_THIEU, h.hz),
      huong: -h.goc,
    });
    if (ra.length >= tran) break;
  }
  return ra;
};

/** Thế giới của trò chơi, phần cỏ phải né (đường / nhà / mặt bằng / nền móng / thang / chân mô hình). */
export interface TheGioiCoRai {
  duong?: ReadonlyArray<{ diem: readonly Diem[]; rong?: number }>;
  nha?: ReadonlyArray<readonly Diem[]>;
  matBang?: ReadonlyArray<readonly Diem[]>;
  nenMong?: ReadonlyArray<readonly Diem[]>;
  cauThang?: ReadonlyArray<{ diem: readonly Diem[]; rong: number }>;
  haTang?: ReadonlyArray<{ diem: readonly Diem[]; rong?: number }>;
  /** Chân vật đứng (mô hình studio đặt, thùng rác, cột, cây): tâm + bán kính. */
  chan?: ReadonlyArray<{ x: number; z: number; r: number }>;
}

/** Nới thêm quanh vật cản (m) - cỏ không được dính vào mép đường / mép bậc. */
export const NOI_DUONG = 0.6;
export const NOI_THANG = 0.4;
export const RONG_HA_TANG = 3;

/** Vật cản cho `taoCamTai` của ST5 từ dữ liệu thế giới trò chơi. THUẦN. */
export const vatCanCoGoi = (v: TheGioiCoRai): VatCanCo => ({
  tuyen: [
    ...(v.duong ?? []).filter((x) => x.diem.length >= 2).map((x) => ({ diem: x.diem, rong: (laSo(x.rong) ? x.rong : 6) + NOI_DUONG })),
    ...(v.cauThang ?? []).filter((x) => x.diem.length >= 2).map((x) => ({ diem: x.diem, rong: x.rong + NOI_THANG })),
    ...(v.haTang ?? []).filter((x) => x.diem.length >= 2).map((x) => ({ diem: x.diem, rong: (laSo(x.rong) ? x.rong : RONG_HA_TANG) + NOI_DUONG })),
  ],
  daGiac: [...(v.nha ?? []), ...(v.matBang ?? []), ...(v.nenMong ?? [])].filter((d) => d.length >= 3),
  tron: (v.chan ?? []).filter((c) => laSo(c.x) && laSo(c.z) && laSo(c.r) && c.r > 0),
});

/**
 * Ô cấm của cỏ trong trò chơi: HÌNH trước (rẻ, tất định), rồi VẬT LÝ cho điểm còn sót, tối đa `nganSach` lượt dò.
 * `dam()` cho biết đã dò bao nhiêu và còn ngân sách không (bài thử / `__st5g` đọc). THUẦN (hai hàm vào, một hàm ra).
 */
export const camTaiGop = (
  hinh: (x: number, z: number) => boolean,
  vatLy: ((x: number, z: number) => boolean) | null,
  nganSach = NGAN_SACH_DO,
): { cam: (x: number, z: number) => boolean; dam: () => { do: number; conNganSach: boolean } } => {
  let soDo = 0;
  return {
    cam: (x, z) => {
      if (hinh(x, z)) return true;
      if (!vatLy || soDo >= nganSach) return false;
      soDo += 1;
      return vatLy(x, z);
    },
    dam: () => ({ do: soDo, conNganSach: soDo < nganSach }),
  };
};

/** Độ dốc mặt đất tại (x, z) theo ĐỘ, lấy sai phân trung tâm bước `b` m. THUẦN. */
export const docTai = (cao: (x: number, z: number) => number, x: number, z: number, b = 1): number => {
  const gx = (cao(x + b, z) - cao(x - b, z)) / (2 * b);
  const gz = (cao(x, z + b) - cao(x, z - b)) / (2 * b);
  return (Math.atan(Math.hypot(gx, gz)) * 180) / Math.PI;
};

/** Trần bụi cỏ còn lại sau khi đã gộp `da` bụi (0 = thôi, không dựng thêm ô nào). THUẦN. */
export const conBuiCo = (da: number, tran = TRAN_BUI_CO): number => Math.max(0, tran - da);
