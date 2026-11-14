/**
 * VÙNG + ĐỀ XUẤT CỦA AGENT (đợt 4, Phase D4) - THUẦN.
 *
 * 1. Lấy mẫu TẤT ĐỊNH cho hiệu ứng vùng trong trò chơi (ruộng, vườn, hàng rào, khu dân cư, bãi đỗ): cùng đa giác + cùng mã vùng ->
 *    cùng vị trí cây / nhà / cọc ở mọi máy, mọi lần nạp.
 * 2. `kiemDeXuat`: cổng cho thao tác do agent sinh ra (`tools/studio-cli`) trước khi vào bản nháp - đúng lược đồ, mô hình có trong
 *    thư viện, trong ngân sách tam giác, không đè lên đường / nhà.
 */
import { diTruPatch, maNha, type ThaoTac } from './the-gioi-patch';

export const trongDaGiac = (x: number, z: number, v: ReadonlyArray<[number, number]>): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};

export const dienTich = (v: ReadonlyArray<[number, number]>): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += v[j][0] * v[i][1] - v[i][0] * v[j][1];
  return Math.abs(s) / 2;
};

/** Bộ sinh số tất định theo chuỗi (mã vùng). */
export const sinhTheoMa = (ma: string): (() => number) => {
  let h = 2166136261;
  for (let i = 0; i < ma.length; i += 1) h = Math.imul(h ^ ma.charCodeAt(i), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
};

/** Điểm theo lưới `buoc` m trong đa giác, lệch ngẫu nhiên (tất định) tối đa `lech` phần ô; tối đa `toiDa` điểm. */
export const diemTrongVung = (v: ReadonlyArray<[number, number]>, buoc: number, ma: string, lech = 0.35, toiDa = 400): Array<[number, number]> => {
  const r = sinhTheoMa(ma);
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of v) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const ra: Array<[number, number]> = [];
  for (let z = z0 + buoc / 2; z < z1; z += buoc) for (let x = x0 + buoc / 2; x < x1; x += buoc) {
    const px = x + (r() * 2 - 1) * lech * buoc; const pz = z + (r() * 2 - 1) * lech * buoc;
    if (trongDaGiac(px, pz, v)) ra.push([px, pz]);
    if (ra.length >= toiDa) return ra;
  }
  return ra;
};

/** Điểm cách đều `buoc` m dọc viền đa giác khép kín (cọc hàng rào, mốc khu cấm). */
export const diemDocVien = (v: ReadonlyArray<[number, number]>, buoc: number, toiDa = 600): Array<[number, number]> => {
  const ra: Array<[number, number]> = [];
  for (let i = 0; i < v.length && ra.length < toiDa; i += 1) {
    const [ax, az] = v[i]; const [bx, bz] = v[(i + 1) % v.length];
    const l = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < l && ra.length < toiDa; s += buoc) ra.push([ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l]);
  }
  return ra;
};

// ---- Đề xuất của agent.
export interface NguCanhKiem {
  /** id mô hình -> số tam giác (manifest). */
  moHinh: Record<string, number>;
  /** Điểm (x, z) có nằm trên mặt đường (cộng lề `le` m) không. */
  trenDuong: (x: number, z: number, le: number) => boolean;
  nha: ReadonlyArray<{ loai: 'nha' | 'chua'; vong: Array<[number, number]> }>;
  /** Trần tam giác cho TOÀN BỘ mô hình thêm trong một đề xuất. */
  tranTamGiac?: number;
}
export interface KetQuaKiem { nhan: ThaoTac[]; loi: string[]; tamGiac: number }

/**
 * Kiểm một đề xuất (JSON thô do agent sinh). Thao tác lỗi bị TỪ CHỐI kèm lý do (không sửa giùm). Đề xuất vượt ngân sách tam giác thì
 * từ chối CẢ đề xuất (người duyệt phải tách nhỏ) - để không có cảnh nhận một nửa.
 */
export const kiemDeXuat = (tho: unknown, ng: NguCanhKiem, daCo: readonly ThaoTac[] = []): KetQuaKiem => {
  const r = diTruPatch(Array.isArray(tho) ? tho : (tho as { thaoTac?: unknown })?.thaoTac ?? tho);
  const loi: string[] = [];
  if (!r) return { nhan: [], loi: ['Đề xuất không đúng lược đồ WorldPatch (hoặc phiên bản lạ hơn bản studio biết).'], tamGiac: 0 };
  if (r.hong) loi.push(`${r.hong} thao tác sai lược đồ đã bị bỏ.`);
  const maDaCo = new Set(daCo.map((t) => t.id));
  const nhaCo = new Set(ng.nha.map((n) => maNha(n)));
  const nhan: ThaoTac[] = [];
  let tamGiac = 0;
  for (const t of Object.values(r.patch.o).flat()) {
    if (maDaCo.has(t.id) && t.loai !== 'an' && t.loai !== 'sua-sinh' && t.loai !== 'sua-duong' && t.loai !== 'sua-nha') { loi.push(`${t.id}: trùng mã đã có trong bản nháp.`); continue; }
    if (t.loai === 'them') {
      const tg = ng.moHinh[t.mo];
      if (tg === undefined) { loi.push(`${t.id}: mô hình "${t.mo}" không có trong thư viện.`); continue; }
      if (ng.trenDuong(t.x, t.z, 2)) { loi.push(`${t.id}: đè lên đường.`); continue; }
      if (ng.nha.some((n) => trongDaGiac(t.x, t.z, n.vong))) { loi.push(`${t.id}: đè lên nhà.`); continue; }
      tamGiac += tg;
    } else if (t.loai === 'vung') {
      if (dienTich(t.vong) < 4) { loi.push(`${t.id}: vùng quá nhỏ.`); continue; }
    } else if ((t.loai === 'an' || t.loai === 'sua-nha') && t.id.startsWith('nha:') && !nhaCo.has(t.id)) {
      loi.push(`${t.id}: không có nhà sinh nào mang mã này.`); continue;
    }
    nhan.push(t);
  }
  const tran = ng.tranTamGiac ?? 200000;
  if (tamGiac > tran) return { nhan: [], loi: [...loi, `Vượt ngân sách: ${tamGiac.toLocaleString('vi-VN')} / ${tran.toLocaleString('vi-VN')} tam giác - tách đề xuất nhỏ hơn.`], tamGiac };
  return { nhan, loi, tamGiac };
};
