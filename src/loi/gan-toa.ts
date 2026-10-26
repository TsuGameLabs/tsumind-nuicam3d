/**
 * E2d (26/10/2026): GẮN ĐỊA DANH / ĐƠN VỊ VÀO TÒA NHÀ - THUẦN. Địa danh, đơn vị là GHIM điểm ở D1; tòa nhà là đối tượng của thế giới
 * (mô hình đặt thêm, nhà mới, nhà OSM, công trình tham số, khuôn viên). Liên kết nằm trong gói thế giới (thao tác `gan-toa`), một
 * đơn vị một liên kết, NHIỀU đơn vị chung một tòa (người dùng chốt 26/10: "Phòng Kinh tế" + các phòng khác trong tòa trụ sở).
 *
 * Thao tác mang KHUNG tòa chụp lúc gắn (`vong` + `cao`) và điểm neo (`x`, `z`): trò chơi tô sáng theo khung mà không phải tìm lại
 * hình của từng loại tòa; studio so khung với tòa hiện tại để báo "tòa đã dời / đã xóa".
 */
import type { DonViTaiDiem, Poi } from './poi';
import type { ThaoTac } from './the-gioi-patch';

type D = [number, number];
export type GanToa = Extract<ThaoTac, { loai: 'gan-toa' }>;
export type KieuGan = GanToa['kieu'];
/** Khung một tòa nhà như studio thấy LÚC NÀY. */
export interface KhungToa { toa: string; x: number; z: number; vong: D[]; cao: number }

export const maGan = (kieu: KieuGan, ma: string): string => `gan:${kieu}:${ma}`;
const r2 = (v: number) => Math.round(v * 100) / 100;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Bao lồi (chuỗi đơn điệu Andrew), ngược chiều kim đồng hồ trong mặt XZ, không lặp điểm đầu. Dưới 3 điểm khác nhau -> []. */
export const baoLoi = (ds: readonly D[]): D[] => {
  const p = [...ds].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return [];
  const cheo = (o: D, a: D, b: D) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const duoi: D[] = []; const tren: D[] = [];
  for (const q of p) { while (duoi.length >= 2 && cheo(duoi[duoi.length - 2], duoi[duoi.length - 1], q) <= 0) duoi.pop(); duoi.push(q); }
  for (let i = p.length - 1; i >= 0; i -= 1) { const q = p[i]; while (tren.length >= 2 && cheo(tren[tren.length - 2], tren[tren.length - 1], q) <= 0) tren.pop(); tren.push(q); }
  const h = duoi.slice(0, -1).concat(tren.slice(0, -1));
  return h.length >= 3 ? h : [];
};

/** Khung gọn để lưu: tối đa `toiDa` đỉnh (đa giác nhiều đỉnh hơn -> bao lồi, vẫn nhiều thì lấy cách đều), làm tròn 1 cm. */
export const gonVong = (v: readonly D[], toiDa = 64): D[] => {
  let h: readonly D[] = v.length > toiDa ? baoLoi(v) : v;
  if (h.length > toiDa) { const b = h.length / toiDa; h = Array.from({ length: toiDa }, (_, i) => h[Math.floor(i * b)]); }
  return h.map(([x, z]) => [r2(x), r2(z)]);
};

/** Trọng tâm DIỆN TÍCH (khác trung bình đỉnh khi đỉnh dồn một phía); đa giác suy biến -> trung bình đỉnh. */
export const tamVong = (v: readonly D[]): D => {
  let a = 0; let cx = 0; let cz = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const k = v[j][0] * v[i][1] - v[i][0] * v[j][1];
    a += k; cx += (v[j][0] + v[i][0]) * k; cz += (v[j][1] + v[i][1]) * k;
  }
  if (Math.abs(a) < 1e-9) return [v.reduce((s, p) => s + p[0], 0) / v.length, v.reduce((s, p) => s + p[1], 0) / v.length];
  return [cx / (3 * a), cz / (3 * a)];
};

/** Hình chữ nhật `rong` x `sau` quanh (x, z), quay `huong` (rad, cùng quy ước khuôn viên: mặt trước là (-sin, -cos)). */
export const khungChuNhat = (x: number, z: number, rong: number, sau: number, huong: number): D[] => {
  const s = Math.sin(huong); const c = Math.cos(huong);
  // Trục ngang (c, -s), trục trước (-s, -c) - nghịch đảo của `trongKhuonVien`.
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => {
    const ng = (a * rong) / 2; const tr = (b * sau) / 2;
    return [r2(x + ng * c - tr * s), r2(z - ng * s - tr * c)] as D;
  });
};

/** Liên kết hiện có của một địa danh / đơn vị (thao tác sau cùng thắng). */
export const ganCua = (ds: readonly ThaoTac[], kieu: KieuGan, ma: string): GanToa | undefined => {
  const id = maGan(kieu, ma);
  for (let i = ds.length - 1; i >= 0; i -= 1) { const t = ds[i]; if (t.loai === 'gan-toa' && t.id === id) return t; }
  return undefined;
};

/** Gắn (hoặc gắn lại) - thay liên kết cũ cùng mã, khung lấy từ `k`. */
export const ganVaoToa = (ds: readonly ThaoTac[], kieu: KieuGan, ma: string, k: KhungToa): ThaoTac[] => {
  const id = maGan(kieu, ma);
  const vong = gonVong(k.vong);
  return [...ds.filter((t) => t.id !== id), { loai: 'gan-toa', id, kieu, ma, toa: k.toa, x: r2(k.x), z: r2(k.z), vong, cao: r1(Math.max(0.5, Math.min(200, k.cao))) }];
};
export const boGan = (ds: readonly ThaoTac[], kieu: KieuGan, ma: string): ThaoTac[] => { const id = maGan(kieu, ma); return ds.filter((t) => t.id !== id); };

/** Mọi liên kết vào một tòa (để studio liệt kê "đơn vị trong tòa này"). */
export const ganVaoCungToa = (ds: readonly ThaoTac[], toa: string): GanToa[] => ds.filter((t): t is GanToa => t.loai === 'gan-toa' && t.toa === toa);

/**
 * Tòa đã đổi so với lúc gắn? `null` = khớp; `mat` = tòa không còn; `doi` = điểm neo dời, trọng tâm khung dời hoặc cao đổi quá `le` m.
 * Khung hiện tại chưa biết hình (`vong` < 3 đỉnh - mô hình chưa nạp) thì chỉ so điểm neo.
 */
export const lechKhung = (g: GanToa, k: KhungToa | null, le = 0.5): 'mat' | 'doi' | null => {
  if (!k) return 'mat';
  if (k.vong.length < 3) return Math.hypot(g.x - k.x, g.z - k.z) > le ? 'doi' : null;
  const [ax, az] = tamVong(g.vong); const [bx, bz] = tamVong(k.vong);
  return Math.hypot(g.x - k.x, g.z - k.z) > le || Math.hypot(ax - bx, az - bz) > le || Math.abs(g.cao - k.cao) > le ? 'doi' : null;
};

/** Một vấn đề cho bảng Vấn đề của studio (cùng dạng `VanDe` của `kiem-the-gioi`). `id` = `dv:<mã>` / `dd:<mã>` - studio chọn ghim. */
export interface VanDeGan { muc: 'loi' | 'canh-bao'; ma: string; id: string; x: number; z: number; tb: string }

/**
 * Kiểm liên kết: đơn vị CHƯA gắn tòa (cảnh báo), liên kết trỏ tòa đã xóa (lỗi), tòa đã dời / đổi hình (cảnh báo - gắn lại để chụp
 * khung mới), liên kết của địa danh / đơn vị không còn (cảnh báo). Địa danh không bắt buộc gắn (đỉnh núi, điểm ngắm không là nhà).
 */
export const kiemGan = (
  ds: readonly ThaoTac[],
  ghim: { donVi: ReadonlyArray<{ ma: string; ten: string; x: number; z: number }>; diaDanh: ReadonlyArray<{ ma: string; ten: string; x: number; z: number }> },
  /** `undefined` = chưa biết (lớp chứa tòa chưa nạp) - bỏ qua, không báo nhầm. */
  khungTheo: (toa: string) => KhungToa | null | undefined,
): VanDeGan[] => {
  const ra: VanDeGan[] = [];
  const gan = new Map<string, GanToa>();
  for (const t of ds) if (t.loai === 'gan-toa') gan.set(t.id, t);
  const ten = new Map<string, string>();
  for (const g of ghim.donVi) {
    ten.set(maGan('dv', g.ma), g.ten);
    if (!gan.has(maGan('dv', g.ma))) ra.push({ muc: 'canh-bao', ma: 'don-vi-chua-gan', id: `dv:${g.ma}`, x: g.x, z: g.z, tb: `Đơn vị "${g.ten}" chưa gắn tòa nhà - chọn đơn vị, bấm "Gắn vào tòa nhà".` });
  }
  for (const g of ghim.diaDanh) ten.set(maGan('dd', g.ma), g.ten);
  for (const g of gan.values()) {
    const idGhim = `${g.kieu}:${g.ma}`;
    const tenG = ten.get(g.id);
    if (tenG === undefined) { ra.push({ muc: 'canh-bao', ma: 'gan-thua', id: g.id, x: g.x, z: g.z, tb: `Liên kết tòa nhà của ${g.kieu === 'dv' ? 'đơn vị' : 'địa danh'} mã "${g.ma}" không còn ghim - xóa ở Danh sách thay đổi nếu đã bỏ.` }); continue; }
    const k = khungTheo(g.toa);
    if (k === undefined) continue;
    const l = lechKhung(g, k);
    if (l === 'mat') ra.push({ muc: 'loi', ma: 'gan-mat-toa', id: idGhim, x: g.x, z: g.z, tb: `"${tenG}" gắn vào tòa đã xóa / đã ẩn - gắn lại tòa khác hoặc bỏ gắn.` });
    else if (l === 'doi') ra.push({ muc: 'canh-bao', ma: 'gan-doi-toa', id: idGhim, x: g.x, z: g.z, tb: `Tòa nhà của "${tenG}" đã dời / đổi hình - chọn "${tenG}", bấm "Cập nhật khung".` });
  }
  return ra;
};

/** Chỗ đứng NGOÀI tòa để dịch chuyển tới: cách mép đông của khung `cach` m, ngang trọng tâm. */
export const choDungToa = (vong: readonly D[], cach = 4): { x: number; z: number } => {
  const [, z] = tamVong(vong);
  return { x: vong.reduce((m, p) => Math.max(m, p[0]), -Infinity) + cach, z };
};

/**
 * Danh sách điểm của trò chơi sau khi áp liên kết: địa danh gắn tòa dời về trọng tâm tòa; đơn vị gắn tòa TÁCH khỏi điểm gộp-theo-
 * khoảng-cách cũ và GỘP theo tòa (mọi đơn vị cùng tòa = một điểm, bảng thông tin liệt kê đủ). Điểm mang `toa` để trò chơi tô sáng.
 * Đơn vị / địa danh không gắn giữ nguyên. `caoTai` = cao mặt đất (m). Không đổi mảng vào.
 */
export const gopTheoToa = (poi: readonly Poi[], gan: readonly GanToa[], caoTai: (x: number, z: number) => number): Poi[] => {
  if (!gan.length) return [...poi];
  const theoMa = new Map(gan.map((g) => [`${g.kieu}:${g.ma}`, g]));
  const ra: Poi[] = [];
  const theoToa = new Map<string, Poi>();
  const datToa = (p: Poi, g: GanToa): Poi => {
    const [x, z] = tamVong(g.vong);
    return { ...p, x: r1(x), z: r1(z), cao: r1(caoTai(x, z)), toa: { id: g.toa, vong: g.vong, cao: g.cao } };
  };
  for (const p of poi) {
    if (!p.donVi) { const g = theoMa.get(`dd:${p.ma}`); ra.push(g ? datToa(p, g) : p); continue; }
    const conLai: DonViTaiDiem[] = [];
    for (const dv of p.donVi) {
      const g = dv.ma ? theoMa.get(`dv:${dv.ma}`) : undefined;
      if (!g) { conLai.push(dv); continue; }
      const co = theoToa.get(g.toa);
      if (co) { co.donVi!.push(dv); continue; }
      // Mã điểm cũ để lại cho phần còn lại (khuôn viên / bảng tên tra theo mã đó) - điểm theo tòa lấy mã đơn vị, trùng thì thêm hậu tố.
      const moi = datToa({ ...p, ma: dv.ma === p.ma ? `${p.ma}-toa` : dv.ma!, ten: dv.ten, moTa: dv.moTa, donVi: [dv], ...(p.cong ? { cong: { ...p.cong } } : {}) }, g);
      theoToa.set(g.toa, moi); ra.push(moi);
    }
    if (conLai.length === p.donVi.length) ra.push(p);
    else if (conLai.length) ra.push({ ...p, ten: conLai[0].ten, moTa: conLai[0].moTa, donVi: conLai });
  }
  return ra;
};

/** Nới khung ra ngoài `d` m theo hướng từ trọng tâm (đủ cho khung lồi / gần lồi) - lớp tô sáng không chìm trong tường. */
export const noVong = (v: readonly D[], d: number): D[] => {
  const [cx, cz] = tamVong(v);
  return v.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; return [x + ((x - cx) / l) * d, z + ((z - cz) / l) * d]; });
};

/** Độ sáng tô tòa theo thời gian (s): sáng mạnh 2 s đầu rồi nhịp thở nhẹ 0,35..0,65 - không nháy gắt. */
export const nhipToSang = (t: number): number => (t < 2 ? 1 - t * 0.2 : 0.5 + 0.15 * Math.sin((t - 2) * 2.4));

/** Điểm (x, z) trong khung (tia chẵn lẻ) - trò chơi dùng mỗi khung, không cấp phát. */
export const trongVong = (x: number, z: number, v: readonly D[]): boolean => {
  let trong = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) trong = !trong;
  }
  return trong;
};
