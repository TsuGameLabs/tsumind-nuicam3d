/**
 * E6 (29/11/2026) - CHÍNH XÁC KIỂU AUTOCAD, phần THUẦN (không DOM, không three.js). Ba việc mà studio chưa có:
 *   1. `docNhapSo`  Ô NHẬP SỐ ĐỘNG cạnh con trỏ: gõ số thay vì bấm chuột. Các dạng như AutoCAD -
 *                     `35`          dài 35 m theo HƯỚNG con trỏ đang chỉ (cần `huong`),
 *                     `35<120`      dài 35 m theo góc 120 độ (cực, gốc là điểm trước),
 *                     `1200,-350`   TỌA ĐỘ TUYỆT ĐỐI của cảnh (x, z),
 *                     `@30,-10`     TƯƠNG ĐỐI so với điểm trước,
 *                     `@50<30`      tương đối theo cực.
 *                   Dấu thập phân là DẤU CHẤM (dấu phẩy đã dùng để tách x với z - đúng quy ước CAD). Góc theo `huongDo`:
 *                   0 = Bắc (-z), tăng theo chiều kim đồng hồ.
 *   2. `chiaDoan`   CHIA ĐOẠN ĐỀU: N phần bằng nhau, hoặc mỗi d mét - trả các điểm CHIA (không gồm hai đầu).
 *   3. `chenDiemChia` chèn luôn các điểm chia vào tuyến (giữ nguyên hình) - studio dùng cho nút "Chia đều".
 * Bắt điểm nâng cao 7 loại (đầu / đỉnh / cạnh / giữa / giao / vuông / trục + bắt lưới) đã có từ đợt 9 Q16 (`batDiem` của
 * `hinh-hoc-duong.ts`), căn / phân bố đã có ở E2 (`phanBoDeu` của `chon-nhieu.ts`), OFFSET đã có đủ: đường bằng `duongSongSong` /
 * `lechDuong`, VÙNG bằng `demVung` (`vung-hinh.ts` - buffer Minkowski qua polygon-clipping, xử lý cả lỗ và kết quả nhiều mảnh, tốt
 * hơn vát nhọn tự viết) -> KHÔNG viết lại offset ở đây.
 */
import { diemTai, quangDuong, type Diem } from './hinh-hoc-duong';

const tron = (v: number) => Math.round(v * 100) / 100;
const tronD = (p: Diem): Diem => [tron(p[0]), tron(p[1])];
const RAD = Math.PI / 180;

/** Vector đơn vị của hướng `g` độ theo `huongDo` (0 = Bắc = -z, tăng theo chiều kim đồng hồ). */
export const vectoHuong = (g: number): Diem => [Math.sin(g * RAD), -Math.cos(g * RAD)];

export interface NguCanhNhap { truoc?: Diem; huong?: number }
export interface KetQuaNhapSo { diem: Diem; dang: 'tuyet-doi' | 'tuong-doi' | 'cuc' | 'dai' }
/**
 * Đọc chuỗi người dùng gõ trong ô nhập số động. Trả `null` khi chuỗi không hợp lệ HOẶC thiếu ngữ cảnh cần thiết
 * (dạng tương đối / cực / dài đều cần `truoc`; dạng `dài` cần cả `huong`).
 */
export const docNhapSo = (chu: string, o: NguCanhNhap = {}): KetQuaNhapSo | null => {
  const s = chu.trim().replace(/\s+/g, '');
  if (!s) return null;
  const tuongDoi = s.startsWith('@');
  const t = tuongDoi ? s.slice(1) : s;
  const so = (x: string): number | null => { if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(x)) return null; const v = Number(x); return Number.isFinite(v) ? v : null; };

  const cuc = t.split('<');
  if (cuc.length === 2) {
    const [d, g] = [so(cuc[0]), so(cuc[1])];
    if (d === null || g === null || !o.truoc) return null;
    const v = vectoHuong(g);
    return { diem: tronD([o.truoc[0] + v[0] * d, o.truoc[1] + v[1] * d]), dang: 'cuc' };
  }
  const xz = t.split(',');
  if (xz.length === 2) {
    const [x, z] = [so(xz[0]), so(xz[1])];
    if (x === null || z === null) return null;
    if (!tuongDoi) return { diem: tronD([x, z]), dang: 'tuyet-doi' };
    if (!o.truoc) return null;
    return { diem: tronD([o.truoc[0] + x, o.truoc[1] + z]), dang: 'tuong-doi' };
  }
  // Chỉ một số = CHIỀU DÀI theo hướng con trỏ đang chỉ.
  const d = so(t);
  if (d === null || !o.truoc || o.huong === undefined) return null;
  const v = vectoHuong(o.huong);
  return { diem: tronD([o.truoc[0] + v[0] * d, o.truoc[1] + v[1] * d]), dang: 'dai' };
};

/**
 * Mốc quãng đường của các điểm chia: `phan` = số phần bằng nhau (cho `phan - 1` mốc), hoặc `moi` = cách nhau mỗi `moi` mét.
 * Không gồm hai đầu. Trả rỗng khi đầu vào vô lý (chặn luôn trường hợp sinh hàng triệu điểm làm treo trình duyệt).
 */
const mocChia = (dai: number, o: { phan?: number; moi?: number }): number[] => {
  if (!(dai > 0)) return [];
  const ra: number[] = [];
  if (o.phan !== undefined) {
    const n = Math.floor(o.phan);
    if (!(n >= 2) || n > 1000) return [];
    for (let i = 1; i < n; i += 1) ra.push((dai * i) / n);
    return ra;
  }
  const b = o.moi ?? 0;
  if (!(b > 0) || dai / b > 1000) return [];
  for (let s = b; s < dai - 1e-6; s += b) ra.push(s);
  return ra;
};

/** Các ĐIỂM chia của một tuyến (không gồm hai đầu). `phan` ưu tiên hơn `moi`. */
export const chiaDoan = (ds: readonly Diem[], o: { phan?: number; moi?: number }): Diem[] => {
  if (ds.length < 2) return [];
  const sc = quangDuong(ds);
  return mocChia(sc[sc.length - 1], o).map((s) => tronD(diemTai(ds, s, sc)));
};

/**
 * Tuyến ĐÃ CHÈN các điểm chia vào đúng vị trí giữa hai đỉnh gốc - để studio "Chia đều" một đường / hạ tầng thành các đoạn bằng
 * nhau mà vẫn giữ nguyên hình. Mốc trùng đỉnh gốc (sai số 1 cm) thì bỏ, không sinh đỉnh trùng.
 */
export const chenDiemChia = (ds: readonly Diem[], o: { phan?: number; moi?: number }): Diem[] => {
  const goc = ds.map((p): Diem => [p[0], p[1]]);
  if (goc.length < 2) return goc;
  const sc = quangDuong(goc);
  const moc = mocChia(sc[sc.length - 1], o);
  if (!moc.length) return goc;
  const ra: Diem[] = [];
  let k = 0;
  for (let i = 0; i < goc.length - 1; i += 1) {
    ra.push(goc[i]);
    while (k < moc.length && moc[k] < sc[i + 1] - 0.01) {
      if (moc[k] > sc[i] + 0.01) ra.push(tronD(diemTai(goc, moc[k], sc)));
      k += 1;
    }
  }
  ra.push(goc[goc.length - 1]);
  return ra;
};
