/**
 * GÓI THẾ GIỚI -> NỀN BẢN ĐỒ NHÚNG (21/10/2026, người dùng: "sửa ở studio thì web nhúng cũng cập nhật theo") - THUẦN.
 *
 * Trang nhúng `/nhung` và trang studio `/ranh-gioi` trước chỉ vẽ dữ liệu SINH (OSM, DEM trong gói phát hành) nên mọi sửa ở World
 * Editor (đường, nhà, vùng, hạ tầng, bút địa hình, mô hình đặt thêm) không tới web nhúng. Nay đọc CÙNG gói thế giới đã xuất bản mà trò
 * chơi đọc (`GET /api/the-gioi`) và áp bằng CHÍNH hàm của trò chơi (`apPatch`, `apSuaDat`) - hai nơi không thể lệch nhau.
 *
 * Bản đồ nhúng là 2D / 3D nhẹ (không nạp mô hình .glb): đường, nhà, vùng, hạ tầng tuyến vẽ vào ảnh nền; mô hình đặt thêm + công trình
 * tham số vẽ thành dấu / khối mặt bằng; địa hình sửa thật (lưới độ cao).
 */
import { apPatch, apSuaDat, diTruPatch, type KieuVung, type LuoiCao } from './the-gioi-patch';
import type { KieuHt } from './ha-tang-tuyen';
import { nhomCuaMau } from './thu-vien';
import type { Duong, Nha } from '../the-gioi/duong-nha';

type D = [number, number];
export interface NenTheGioi {
  duong: Array<{ diem: D[]; rong: number }>;
  nha: Array<{ vong: D[] }>;
  vung: Array<{ kieu: KieuVung; vong: D[]; lo?: D[][] }>;
  tuyen: Array<{ kieu: KieuHt; diem: D[]; rong: number }>;
  /** Mô hình đặt thêm (vị trí). */
  diem: D[];
  /** Công trình tham số: mặt bằng chữ nhật (tâm, rộng, sâu, hướng rad). */
  khoi: Array<{ x: number; z: number; rong: number; sau: number; huong: number }>;
  soSuaDat: number;
  /** Thao tác trỏ vào đối tượng sinh không còn (dữ liệu dựng lại) - bị bỏ qua, như trò chơi. */
  boQua: number;
}

/** Bề rộng mặc định khi thao tác hạ tầng không ghi (m) - chỉ để vẽ. */
const RONG_HT: Partial<Record<KieuHt, number>> = { song: 20, muong: 3, ranh: 1, 'duong-ruong': 2, 'bo-dat': 3, 'cau-be-tong': 6, 'cau-sat': 5, cong: 4 };

/**
 * `tho` = `data.patch` của `/api/the-gioi`. Hỏng / rỗng -> null (bản đồ giữ dữ liệu sinh). Lưới `d` bị SỬA TẠI CHỖ (bút địa hình) -
 * người gọi giữ bản gốc để áp lại khi gói đổi.
 */
export const apGoiLenNen = (tho: unknown, nhaGoc: readonly Nha[], duongGoc: readonly Duong[], d: LuoiCao): NenTheGioi | null => {
  const g = tho ? diTruPatch(tho) : null;
  if (!g) return null;
  const kq = apPatch(g.patch, nhaGoc as Nha[], duongGoc as Duong[]);
  const soSuaDat = kq.suaDat.length ? apSuaDat(d, kq.suaDat) : 0;
  return {
    duong: kq.duong.map((x) => ({ diem: x.diem, rong: x.rong })),
    nha: kq.nha.map((x) => ({ vong: x.vong })),
    vung: kq.vung.map((v) => ({ kieu: v.kieu, vong: v.vong, ...(v.lo ? { lo: v.lo } : {}) })),
    tuyen: kq.haTang.map((t) => ({ kieu: t.kieu, diem: t.diem, rong: t.rong ?? RONG_HT[t.kieu] ?? 2 })),
    diem: kq.them.map((t) => [t.x, t.z] as D),
    khoi: kq.congTrinhTs.map((t) => ({ x: t.x, z: t.z, rong: t.mau?.rong ?? 12, sau: t.mau?.sau ?? 10, huong: t.huong })),
    soSuaDat,
    boQua: kq.boQua.length,
  };
};

// ---- Kế hoạch N3 (21/10/2026): LỚP THẾ GIỚI TĨNH của 3D nhúng (`src/ban-do/the-gioi-tinh.ts`) - người dùng chốt "nhà + công trình +
// cây do biên tập viên đặt / rải / sửa; KHÔNG xe, KHÔNG người, KHÔNG NPC".

/** Vùng studio có VẬT THỂ đứng (nhà mẫu, cây, cọc rào) - vùng chỉ là mặt phủ (ruộng, bãi đỗ, mặt nước, khu cấm) đã vẽ vào ảnh nền. */
export const VUNG_TINH: ReadonlySet<KieuVung> = new Set<KieuVung>(['khu-dan-cu', 'vuon-cay', 'hang-rao']);
const NHOM_BO = new Set(['phuong-tien', 'nguoi']);
/**
 * Mô hình đặt thêm có vào 3D nhúng không: bỏ phương tiện / người (theo nhóm thư viện tài nguyên `nhomNgoai` cho mã `tn-...`, theo tên
 * tệp cho mẫu dựng sẵn) và mọi mô hình CHẠY THEO TUYẾN (xe buýt, cáp treo... - vật động).
 */
export const laMoHinhTinh = (t: { mo: string; tuyen?: unknown }, nhomNgoai: ReadonlyMap<string, string> = new Map()): boolean =>
  !t.tuyen && !NHOM_BO.has(nhomNgoai.get(t.mo) ?? nhomCuaMau(t.mo));
