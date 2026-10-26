/**
 * BIẾN ĐỔI HÌNH của World Editor (kế hoạch E2, 26/10/2026) - phần THUẦN: LẬT (phản xạ qua một đường), CO GIÃN theo điểm neo, khung
 * bao, kiểm tự cắt. Áp cho từng hình (mảng đỉnh) và cho cả thao tác TẠO (`ThaoTac`, qua `bienDoiOp` của `chon-nhieu.ts`).
 * Tọa độ cảnh (x, z) mét; bắc = z NHỎ (khớp `canChinh`). Lật vòng kín thì đảo thứ tự đỉnh để giữ chiều vòng (diện tích có dấu).
 * Góc: `xoay` / `huong` theo `rotation.y` của three.js, mặt trước = (sin a, cos a) - lật giữ mặt trước đối xứng qua trục lật.
 */
import type { ThaoTac } from './the-gioi-patch';
import { bienDoiOp } from './chon-nhieu';
import { lonNhat, nhoNhat } from './mang';

export type D = [number, number];
/** Trục lật quanh tâm phần chọn: `dong-tay` đổi đông <-> tây (x), `bac-nam` đổi bắc <-> nam (z). */
export type KieuLat = 'dong-tay' | 'bac-nam';
export type Neo = 'tam' | 'tay-bac' | 'dong-bac' | 'tay-nam' | 'dong-nam';
export const NHAN_NEO: Record<Neo, string> = { tam: 'Tâm', 'tay-bac': 'Góc tây bắc', 'dong-bac': 'Góc đông bắc', 'tay-nam': 'Góc tây nam', 'dong-nam': 'Góc đông nam' };

/** Phản xạ điểm p qua đường thẳng đi qua a, b (a trùng b -> giữ nguyên). */
export const phanXa = (p: D, a: D, b: D): D => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-12) return [p[0], p[1]];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2;
  const [hx, hz] = [a[0] + t * dx, a[1] + t * dz];
  return [2 * hx - p[0], 2 * hz - p[1]];
};
/** Lật hình qua đường a-b; `khep` (vòng kín) -> đảo thứ tự đỉnh để giữ chiều vòng. */
export const latHinh = (ds: readonly D[], a: D, b: D, khep = false): D[] => {
  const r = ds.map((p) => phanXa(p, a, b));
  return khep ? r.reverse() : r;
};
/** Co giãn quanh điểm neo: x' = neo + (x - neo) * sx (sx, sz > 0). */
export const coGianHinh = (ds: readonly D[], neo: D, sx: number, sz = sx): D[] =>
  ds.map(([x, z]) => [neo[0] + (x - neo[0]) * sx, neo[1] + (z - neo[1]) * sz]);
/** Diện tích CÓ DẤU (dây giày) - dấu cho biết chiều vòng. */
export const dienTichCoDau = (v: readonly D[]): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += v[j][0] * v[i][1] - v[i][0] * v[j][1];
  return s / 2;
};
const cheo = (o: D, a: D, b: D) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const catNhau = (p1: D, p2: D, q1: D, q2: D): boolean => {
  const [d1, d2, d3, d4] = [cheo(q1, q2, p1), cheo(q1, q2, p2), cheo(p1, p2, q1), cheo(p1, p2, q2)];
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
};
/** Hình TỰ CẮT: hai cạnh không kề nhau cắt nhau (cắt hẳn, không tính chạm). `khep` = có cạnh cuối -> đầu. */
export const tuCat = (v: readonly D[], khep = true): boolean => {
  const n = v.length;
  const soCanh = khep ? n : n - 1;
  for (let i = 0; i < soCanh; i += 1) {
    for (let j = i + 2; j < soCanh; j += 1) {
      if (khep && i === 0 && j === n - 1) continue;
      if (catNhau(v[i], v[(i + 1) % n], v[j], v[(j + 1) % n])) return true;
    }
  }
  return false;
};

/** Mọi tọa độ của một thao tác (gom qua `bienDoiOp` với phép đồng nhất). */
export const diemCuaOp = (t: ThaoTac): D[] => {
  const ra: D[] = [];
  bienDoiOp(t, (p) => { ra.push([p[0], p[1]]); return p; });
  return ra;
};
/** Khung bao [x0, z0, x1, z1] của nhiều thao tác; không có tọa độ -> null. */
export const khungBao = (ops: readonly ThaoTac[]): [number, number, number, number] | null => {
  const p = ops.flatMap(diemCuaOp);
  if (!p.length) return null;
  const xs = p.map((q) => q[0]); const zs = p.map((q) => q[1]);
  return [nhoNhat(xs), nhoNhat(zs), lonNhat(xs), lonNhat(zs)];
};
export const diemNeo = (k: readonly [number, number, number, number], neo: Neo): D =>
  neo === 'tam' ? [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2] : [neo.startsWith('tay') ? k[0] : k[2], neo.endsWith('bac') ? k[1] : k[3]];
/** Hai điểm của trục lật qua tâm `tam`. */
export const trucLat = (kieu: KieuLat, tam: D): [D, D] => (kieu === 'dong-tay' ? [tam, [tam[0], tam[1] + 1]] : [tam, [tam[0] + 1, tam[1]]]);

/** Thao tác KHÔNG lật / co giãn được, kèm lý do (ô lưới cao độ có hướng cố định; đỉnh chèn bám đường sinh; công trình sinh). */
export const lyDoKhongBienDoi = (t: ThaoTac): string | null =>
  t.loai === 'luoi-cao' ? 'lưới cao độ nhập không lật / co giãn được' : t.loai === 'chen-dinh' ? 'đỉnh chèn bám đường sinh' : t.loai === 'cong-trinh' ? 'công trình sinh từ dữ liệu' : !diemCuaOp(t).length ? 'không có tọa độ' : null;

/** LẬT một thao tác qua đường a-b: tọa độ phản xạ, vòng kín đảo chiều, mặt trước (sin a, cos a) phản xạ theo (a' = pi - 2 phi - a). */
export const latOp = (t: ThaoTac, a: D, b: D): ThaoTac | null => {
  if (lyDoKhongBienDoi(t)) return null;
  const phi = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return bienDoiOp(t, (p) => phanXa(p, a, b), (g) => Math.PI - 2 * phi - g, true);
};
/** CO GIÃN một thao tác quanh neo. Co đều (sx = sz) thì mô hình đổi cỡ theo; bán kính cọ / bề rộng đường giữ nguyên. */
export const coGianOp = (t: ThaoTac, neo: D, sx: number, sz = sx): ThaoTac | null => {
  if (lyDoKhongBienDoi(t) || !(sx > 0) || !(sz > 0)) return null;
  const r = bienDoiOp(t, (p) => coGianHinh([p], neo, sx, sz)[0]);
  if (r.loai === 'them' && Math.abs(sx - sz) < 1e-9) return { ...r, co: Math.round(r.co * sx * 1000) / 1000 };
  return r;
};

export interface KetQuaBienDoi { ds: ThaoTac[]; doi: string[]; bo: Array<{ id: string; lyDo: string }> }
const apNhieu = (ds: readonly ThaoTac[], ids: readonly string[], f: (t: ThaoTac) => ThaoTac | null): KetQuaBienDoi => {
  const s = new Set(ids);
  const doi: string[] = []; const bo: Array<{ id: string; lyDo: string }> = [];
  const r = ds.map((t) => {
    if (!s.has(t.id)) return t;
    const ly = lyDoKhongBienDoi(t);
    const m = ly ? null : f(t);
    if (!m) { bo.push({ id: t.id, lyDo: ly ?? 'tham số không hợp lệ' }); return t; }
    doi.push(t.id);
    return m;
  });
  return { ds: r, doi, bo };
};
const opChon = (ds: readonly ThaoTac[], ids: readonly string[]) => { const s = new Set(ids); return ds.filter((t) => s.has(t.id) && !lyDoKhongBienDoi(t)); };

/** LẬT các thao tác đã chọn quanh tâm khung bao chung (giữ vị trí tương đối như một khối). THUẦN. */
export const latNhieu = (ds: readonly ThaoTac[], ids: readonly string[], kieu: KieuLat): KetQuaBienDoi => {
  const k = khungBao(opChon(ds, ids));
  if (!k) return apNhieu(ds, ids, () => null);
  const [a, b] = trucLat(kieu, diemNeo(k, 'tam'));
  return apNhieu(ds, ids, (t) => latOp(t, a, b));
};
/** CO GIÃN các thao tác đã chọn quanh điểm neo của khung bao chung. THUẦN. */
export const coGianNhieu = (ds: readonly ThaoTac[], ids: readonly string[], sx: number, sz: number, neo: Neo): KetQuaBienDoi => {
  const k = khungBao(opChon(ds, ids));
  if (!k) return apNhieu(ds, ids, () => null);
  const p = diemNeo(k, neo);
  return apNhieu(ds, ids, (t) => coGianOp(t, p, sx, sz));
};

// ================================================================ E2b: CHẾ ĐỘ THÀNH PHẦN (đỉnh / cạnh / mặt của MỘT hình)
/** Chế độ thành phần khi đang sửa một hình (phím 1 / 2 / 3 như Blender). `mat` = cả mặt bằng của vòng kín (đẩy mặt: E2c). */
export type CheDoTP = 'dinh' | 'canh' | 'mat';
export const NHAN_TP: Record<CheDoTP, string> = { dinh: 'Đỉnh', canh: 'Cạnh', mat: 'Mặt' };
/** Kết quả biến đổi thành phần: hình mới, hoặc lý do từ chối (hình giữ nguyên). */
export type KetQuaTP = { hinh: D[]; loi?: undefined } | { hinh?: undefined; loi: string };

/** Áp `f` lên các đỉnh có chỉ số trong `chiSo`; đỉnh khác chép nguyên. THUẦN. */
export const apDinh = (h: readonly D[], chiSo: Iterable<number>, f: (p: D, i: number) => D): D[] => {
  const s = new Set(chiSo);
  return h.map((p, i) => (s.has(i) ? f([p[0], p[1]], i) : [p[0], p[1]]));
};
/** Chỉ số hợp lệ, không trùng, tăng dần. */
export const chiSoHopLe = (n: number, chiSo: Iterable<number>): number[] => [...new Set(chiSo)].filter((i) => Number.isInteger(i) && i >= 0 && i < n).sort((a, b) => a - b);
/** Tâm (trung bình) các đỉnh chọn; không có -> null. */
export const tamDinh = (h: readonly D[], chiSo: Iterable<number>): D | null => {
  const c = chiSoHopLe(h.length, chiSo);
  if (!c.length) return null;
  return [c.reduce((a, i) => a + h[i][0], 0) / c.length, c.reduce((a, i) => a + h[i][1], 0) / c.length];
};
/** Cạnh i nối đỉnh i với i+1 (vòng kín: cạnh cuối nối về đỉnh 0). Số cạnh = n (khép) hoặc n - 1 (hở). */
export const soCanh = (n: number, khep: boolean) => (khep ? n : Math.max(0, n - 1));
/** Đỉnh của các cạnh chọn (hợp hai đầu mút). */
export const dinhCuaCanh = (canh: Iterable<number>, n: number, khep: boolean): number[] =>
  chiSoHopLe(n, chiSoHopLe(soCanh(n, khep), canh).flatMap((i) => [i, (i + 1) % n]));

/** Chặn kết quả xấu: tọa độ không hữu hạn, hai đỉnh liền trùng nhau, vòng kín tự cắt (`tuCat`). */
export const kiemHinhTP = (h: readonly D[], khep: boolean): string | null => {
  if (h.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return 'tọa độ không hợp lệ';
  for (let i = 0; i < soCanh(h.length, khep); i += 1) { const a = h[i]; const b = h[(i + 1) % h.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return 'hai đỉnh liền nhau trùng chỗ'; }
  if (khep && h.length >= 4 && tuCat(h, true)) return 'hình sẽ tự cắt';
  return null;
};
const xong = (h: D[], khep: boolean): KetQuaTP => { const l = kiemHinhTP(h, khep); return l ? { loi: l } : { hinh: h }; };
const can = (h: readonly D[], chiSo: Iterable<number>) => { const c = chiSoHopLe(h.length, chiSo); return c.length ? c : null; };

/** DỜI các đỉnh chọn (dx đông, dz nam). */
export const dichDinh = (h: readonly D[], chiSo: Iterable<number>, dx: number, dz: number, khep: boolean): KetQuaTP => {
  const c = can(h, chiSo); if (!c) return { loi: 'chưa chọn đỉnh' };
  return xong(apDinh(h, c, ([x, z]) => [x + dx, z + dz]), khep);
};
/** XOAY các đỉnh chọn quanh `tam` (mặc định tâm của chúng), cùng chiều `xoayHinh` (góc dương: +x quay về +z). */
export const xoayDinh = (h: readonly D[], chiSo: Iterable<number>, goc: number, khep: boolean, tam?: D): KetQuaTP => {
  const c = can(h, chiSo); if (!c) return { loi: 'chưa chọn đỉnh' };
  const t = tam ?? tamDinh(h, c)!;
  const [cs, sn] = [Math.cos(goc), Math.sin(goc)];
  return xong(apDinh(h, c, ([x, z]) => [t[0] + (x - t[0]) * cs - (z - t[1]) * sn, t[1] + (x - t[0]) * sn + (z - t[1]) * cs]), khep);
};
/** CO GIÃN các đỉnh chọn quanh `tam` (mặc định tâm của chúng); sx, sz > 0. */
export const coGianDinh = (h: readonly D[], chiSo: Iterable<number>, sx: number, sz: number, khep: boolean, tam?: D): KetQuaTP => {
  const c = can(h, chiSo); if (!c) return { loi: 'chưa chọn đỉnh' };
  if (!(sx > 0) || !(sz > 0)) return { loi: 'tỉ lệ phải lớn hơn 0' };
  return xong(apDinh(h, c, (p) => coGianHinh([p], tam ?? tamDinh(h, c)!, sx, sz)[0]), khep);
};
/** LẬT các đỉnh chọn qua trục đông-tây / bắc-nam đi qua tâm của chúng. Lật CẢ vòng kín thì đảo thứ tự (giữ chiều vòng như `latHinh`). */
export const latDinh = (h: readonly D[], chiSo: Iterable<number>, kieu: KieuLat, khep: boolean): KetQuaTP => {
  const c = can(h, chiSo); if (!c) return { loi: 'chưa chọn đỉnh' };
  const [a, b] = trucLat(kieu, tamDinh(h, c)!);
  const r = apDinh(h, c, (p) => phanXa(p, a, b));
  return xong(khep && c.length === h.length ? r.reverse() : r, khep);
};
/** CHÈN một đỉnh giữa mỗi cạnh chọn. Trả hình mới + chỉ số các đỉnh vừa chèn (để chọn sẵn). */
export const chenGiuaCanh = (h: readonly D[], canh: Iterable<number>, khep: boolean): { hinh: D[]; moi: number[] } | { loi: string } => {
  const c = chiSoHopLe(soCanh(h.length, khep), canh);
  if (!c.length) return { loi: 'chưa chọn cạnh' };
  const s = new Set(c);
  const r: D[] = []; const moi: number[] = [];
  h.forEach((p, i) => {
    r.push([p[0], p[1]]);
    if (!s.has(i)) return;
    const q = h[(i + 1) % h.length];
    moi.push(r.length); r.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  });
  return { hinh: r, moi };
};
/** XOÁ nhiều đỉnh, giữ MỘT hình: còn lại phải >= 3 (vòng kín) / >= 2 (tuyến hở). */
export const xoaCacDinh = (h: readonly D[], chiSo: Iterable<number>, khep: boolean): KetQuaTP => {
  const c = can(h, chiSo); if (!c) return { loi: 'chưa chọn đỉnh' };
  const s = new Set(c);
  const r = h.filter((_, i) => !s.has(i)).map((p): D => [p[0], p[1]]);
  const toiThieu = khep ? 3 : 2;
  if (r.length < toiThieu) return { loi: `phải còn ít nhất ${toiThieu} đỉnh` };
  return xong(r, khep);
};
/** Chỉ số các điểm (tọa độ màn hình, null = sau camera) nằm trong khung [x0, y0, x1, y1] (thứ tự góc bất kỳ). */
export const trongKhung = (diem: ReadonlyArray<readonly [number, number] | null>, k: readonly [number, number, number, number]): number[] => {
  const [x0, x1] = [Math.min(k[0], k[2]), Math.max(k[0], k[2])]; const [y0, y1] = [Math.min(k[1], k[3]), Math.max(k[1], k[3])];
  const ra: number[] = [];
  diem.forEach((p, i) => { if (p && p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) ra.push(i); });
  return ra;
};
/** Shift + bấm: thêm nếu chưa có, bỏ nếu đã có. Bấm thường: chỉ còn nó. */
export const doiChon = (cu: Iterable<number>, i: number, them: boolean): number[] => {
  if (!them) return [i];
  const s = new Set(cu);
  if (s.has(i)) s.delete(i); else s.add(i);
  return [...s].sort((a, b) => a - b);
};
