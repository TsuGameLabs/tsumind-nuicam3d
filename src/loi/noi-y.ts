/**
 * NV1 (16/11/2026) - NỘI Y LỚP NỀN + KHOẢNG CÁCH HAI CHÂN - phần THUẦN (không three.js).
 *
 * NỘI Y (kế hoạch 11/11 mục 2.2): lớp nền DƯỚI quần áo - trang phục mặc định không đổi, không lộ thêm; chỉ thấy khi người chơi chọn
 * "Không áo ngoài" / "Không quần ngoài". Nam: quần đùi bó; nữ: áo ngực ngắn + quần bikini; màu trung tính. Lưới SINH LÚC CHẠY từ lưới
 * thân của tệp nhân vật bằng ĐÚNG cách `tools/blender/nhan-vat.py` may quần áo (`may_do`): chép các mặt của thân mà vùng nhận (theo
 * xương trội của từng đỉnh + độ cao tâm mặt ở tư thế nghỉ) rồi đẩy ra theo pháp tuyến vài milimét - không cần tệp .glb mới, dùng chung
 * cho người chơi, NPC và người qua lại (cùng `the-gioi/mo-hinh.ts`).
 *
 * KHOẢNG CÁCH HAI CHÂN: tỉ lệ 0..1 trên thanh trượt -> khoảng cách TÂM hai mắt cá (mét, hệ lưới) mà bộ IK bước chân giữ; chặn dưới =
 * lúc hai mắt cá CHẠM nhau = 2 x bán kính mắt cá đo trên lưới thật (+ khe 4 mm), chặn trên = dáng đứng của hoạt ảnh x 1,2.
 */
import type { GioiTinh } from './nhan-vat';

export type ManhNoiY = 'quan-lot' | 'ao-nguc';
/** Màu trung tính: xám nhạt cho nữ (be thì lẫn màu da - trông như không mặc), xám than cho nam. */
export const MAU_NOI_Y: Record<GioiTinh, string> = { nam: '#4a4f57', nu: '#8b8f99' };
/** Đẩy ra theo pháp tuyến (m) - mỏng hơn mọi lớp quần áo của Blender (quần bơi 12 mm) nên không bao giờ lòi ra ngoài áo / quần. */
export const DAY_NOI_Y = 0.006;

/** Các mảnh nội y HIỆN: chỉ khi ô áo / quần tương ứng là "Không ..." (có lớp ngoài thì lớp nền bị che hoàn toàn - không vẽ). */
export const manhNoiYHien = (h: { gioiTinh: GioiTinh; ao?: string; quan?: string }): ManhNoiY[] => {
  const ra: ManhNoiY[] = [];
  if (h.quan === 'khong') ra.push('quan-lot');
  if (h.ao === 'khong' && h.gioiTinh === 'nu') ra.push('ao-nguc');
  return ra;
};

/** Mốc độ cao tư thế nghỉ (m, hệ lưới, trục lên): `hang` = đáy quần (đầu xương đùi - 7,5 cm như Blender), `co` = chân cổ. */
export interface MocThan { hang: number; co: number }
const DUOI = new Set(['pelvis', 'spine_01', 'thigh_l', 'thigh_r']);
const NGUC = new Set(['spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'spine_01']);

/**
 * Một mặt (ba đỉnh) có thuộc mảnh không. `yTam` = độ cao tâm mặt; `xuong` = tên xương trội của ba đỉnh. Tỉ lệ theo `L` = cổ - đáy
 * quần để hợp cả hai tệp (nam / nữ cao khác nhau). Quần đùi bó nam: từ eo xuống ~13 cm dưới đáy quần; bikini nữ: cạp thấp, ống cắt
 * cao trên đùi; áo ngực ngắn: dải ngực, không dây vai (chỉ xương thân - cánh tay không bao giờ lọt vào).
 */
export const matThuocNoiY = (manh: ManhNoiY, gioi: GioiTinh, yTam: number, xuong: readonly string[], m: MocThan): boolean => {
  const L = Math.max(0.2, m.co - m.hang);
  if (manh === 'quan-lot') {
    if (!xuong.every((x) => DUOI.has(x))) return false;
    if (gioi === 'nam') return yTam > m.hang - 0.2 * L && yTam < m.hang + 0.3 * L;
    const dui = xuong.some((x) => x.startsWith('thigh_'));
    return yTam < m.hang + 0.22 * L && yTam > (dui ? m.hang + 0.02 * L : m.hang - 0.06 * L);
  }
  return xuong.every((x) => NGUC.has(x)) && yTam > m.hang + 0.6 * L && yTam < m.hang + 0.84 * L;
};

/**
 * Chọn mặt cho một mảnh. `y` = độ cao từng đỉnh, `xuongDinh` = tên xương trội từng đỉnh, `chiSo` = bộ ba chỉ số đỉnh (null = lưới không
 * chỉ số: mỗi 3 đỉnh một mặt). Trả danh sách chỉ số đỉnh của các mặt giữ lại (bộ ba liền nhau).
 */
export const chonMatNoiY = (manh: ManhNoiY, gioi: GioiTinh, y: ArrayLike<number>, xuongDinh: readonly string[], chiSo: ArrayLike<number> | null, m: MocThan): number[] => {
  const ra: number[] = [];
  const soMat = Math.floor((chiSo ? chiSo.length : y.length) / 3);
  const ba: string[] = ['', '', ''];
  for (let f = 0; f < soMat; f += 1) {
    const a = chiSo ? chiSo[f * 3] : f * 3;
    const b = chiSo ? chiSo[f * 3 + 1] : f * 3 + 1;
    const c = chiSo ? chiSo[f * 3 + 2] : f * 3 + 2;
    ba[0] = xuongDinh[a]; ba[1] = xuongDinh[b]; ba[2] = xuongDinh[c];
    if (matThuocNoiY(manh, gioi, (y[a] + y[b] + y[c]) / 3, ba, m)) ra.push(a, b, c);
  }
  return ra;
};

// ------------------------------------------------------------------------------------------------ khoảng cách hai chân

/** Mặc định của thanh trượt: HẸP hơn dáng đứng cũ của hoạt ảnh (vitest giữ điều này với số đo thật của hai tệp). */
export const KHOANG_CHAN_MAC_DINH = 0.3;
export const KHE_MAT_CA = 0.004;

/**
 * Bán kính mắt cá từ các đỉnh lưới quanh mắt cá (một bên chân): nửa bề NGANG (trục trái - phải) của dải đỉnh. Ít hơn 4 đỉnh (lưới lạ)
 * -> `macDinh`. THUẦN.
 */
export const banKinhMatCa = (ngang: ArrayLike<number>, macDinh = 0.04): number => {
  if (ngang.length < 4) return macDinh;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < ngang.length; i += 1) { lo = Math.min(lo, ngang[i]); hi = Math.max(hi, ngang[i]); }
  return (hi - lo) / 2;
};

/** Khoảng cách tâm hai mắt cá tối thiểu (chạm nhau) theo bán kính mắt cá. */
export const chanToiThieu = (rMatCa: number): number => 2 * rMatCa + KHE_MAT_CA;

/** Tỉ lệ thanh trượt -> khoảng cách tâm hai mắt cá đích (m). `dung` = khoảng cách ở dáng đứng của hoạt ảnh. THUẦN. */
export const khoangChanDich = (k: number, rMatCa: number, dung: number): number => {
  const lo = chanToiThieu(rMatCa);
  const hi = Math.max(lo + 0.05, dung * 1.2);
  const t = Number.isFinite(k) ? Math.min(1, Math.max(0, k)) : KHOANG_CHAN_MAC_DINH;
  return lo + (hi - lo) * t;
};

/**
 * Mỗi khung hình: khoảng cách hai chân MỚI khi dời cả dáng (đi / chạy / đứng) đi `dich - dung` mà vẫn không cho mắt cá chồng nhau.
 * `hienTai` = khoảng cách ngang (dương = chân trái ở bên trái) sau hoạt ảnh. Trả về độ DỜI mỗi chân ra ngoài (m; âm = khép vào). THUẦN.
 */
export const doiMoiChan = (hienTai: number, dung: number, dich: number, rMatCa: number): number => {
  const moi = Math.max(chanToiThieu(rMatCa), hienTai + (dich - dung));
  return (moi - hienTai) / 2;
};

/** Trạng thái hoạt ảnh ĐỨNG / ĐI trên hai chân - chỉ các trạng thái này mới chỉnh khoảng cách chân (bơi, ngồi, nằm, bò... thì không). */
const TREN_HAI_CHAN = new Set(['dung', 'di', 'chay', 'voi', 'chay-bo', 'chup-anh', 'nghiem', 'chao', 'tho-doc', 'lau-mo-hoi', 'gai-dau', 'giat-minh', 'vay-tay', 'nhin-quanh', 'noi-chuyen', 'ke-chuyen', 'bat-ngo', 'cuoi-lon', 'vay-xa']);
export const dungTrenHaiChan = (tt: string): boolean => TREN_HAI_CHAN.has(tt);
