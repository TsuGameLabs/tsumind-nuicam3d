/**
 * CT2a (13/11/2026): CÔNG VIÊN NƯỚC THANH LONG - KHẢO SÁT + BỐ CỤC. Phần THUẦN (không three.js / DOM).
 *
 * Số đo ước lượng từ hai video tham khảo: `docs/tham-khao/CONG_VIEN_NUOC.md`. Bố cục viết trong HỆ RIÊNG của khu:
 *   v = đi SÂU từ cổng vào khu (m), u = ngang (m, dương = bên phải khi đứng ở cổng nhìn vào). Gốc (0, 0) = cổng (địa danh).
 * `raThe(neo, huong)` đổi sang thế giới: `huong` = góc (rad) của hướng đi vào khu trong mặt (x, z): f = (cos, sin), phải = (-sin, cos).
 *
 * Sinh danh sách thao tác patch CÓ MÃ CỐ ĐỊNH `cvn-*` (áp lại = thay đúng bộ cũ, không nhân đôi) để studio đưa vào bản nháp - người
 * biên tập sửa tiếp từng phần như đối tượng vẽ tay, rồi gửi duyệt / xuất bản như mọi thay đổi khác. Công trình cũ của khu chỉ bị ẨN
 * bằng thao tác `an` (dữ liệu gốc OSM không bị xóa); đối tượng studio đã vẽ trong khu chỉ được LIỆT KÊ để người biên tập tự quyết.
 * Mô hình máng trượt / núi đá / thác / mái che... là phần CT2b (chỗ đã chừa sẵn bằng mặt bằng mang tên).
 */
import { boDau } from './so-tay';
import { laCongKhu } from './cong-trinh';
import { mauNha, type CongTrinhTs } from './dung-cong-trinh';
import { maNha, type ThaoTac } from './the-gioi-patch';
import type { VatLieuMb } from './mat-bang';
import type { Nha } from '../the-gioi/duong-nha';

type Diem = [number, number];

export const TEN_CONG_VIEN_NUOC = 'Công viên nước Thanh Long';
/** Nhóm Outliner chung của mọi thao tác bố cục. */
export const NHOM_CVN = TEN_CONG_VIEN_NUOC;
/** Tiền tố mã thao tác - áp lại thì thay cả bộ. */
export const TIEN_TO_CVN = 'cvn-';

export { laCongKhu };

/** Địa danh nên được đề xuất bố cục công viên nước: tên cũ của khu hoặc đã đổi tên. */
export const laDiaDanhCvn = (ten: string): boolean => {
  const t = boDau(ten).toLowerCase();
  return /cong vien nuoc|thanh long/.test(t) || (/(^| )(kdl|khu du lich|lam vien)( |$)/.test(t) && /nui cam/.test(t));
};

// ------------------------------------------------------------------------------------------------ hình học hệ riêng
const chuNhat = (u0: number, v0: number, u1: number, v1: number): Diem[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const elip = (u: number, v: number, ru: number, rv: number, n = 20): Diem[] => Array.from({ length: n }, (_, i): Diem => [u + Math.cos((i / n) * Math.PI * 2) * ru, v + Math.sin((i / n) * Math.PI * 2) * rv]);

/** Hồ tạo sóng: hình QUẠT - đầu hẹp sát tòa nhà tạo sóng (v = vSau), loe ra phía bãi cạn (v = vTruoc) có bờ cong. */
const quat = (uTam: number, vTruoc: number, vSau: number, rongSau: number, rongTruoc: number, n = 10): Diem[] => {
  const ra: Diem[] = [[uTam - rongSau / 2, vSau], [uTam + rongSau / 2, vSau]];
  const vLoe = vTruoc + rongTruoc * 0.18;
  ra.push([uTam + rongTruoc / 2, vLoe]);
  // Bờ cạn cong (nửa elip dẹt) từ phải sang trái.
  for (let i = 1; i < n; i += 1) { const a = (i / n) * Math.PI; ra.push([uTam + Math.cos(a) * rongTruoc / 2, vLoe - Math.sin(a) * (vLoe - vTruoc)]); }
  ra.push([uTam - rongTruoc / 2, vLoe]);
  return ra;
};

/** Vành (đa giác nới đều `d` m theo pháp tuyến đỉnh) - đủ cho đa giác lồi / gần lồi của bố cục. */
const noi = (vong: readonly Diem[], d: number): Diem[] => {
  const [cu, cv] = [vong.reduce((a, p) => a + p[0], 0) / vong.length, vong.reduce((a, p) => a + p[1], 0) / vong.length];
  return vong.map(([u, v]): Diem => { const l = Math.hypot(u - cu, v - cv) || 1; return [u + ((u - cu) / l) * d, v + ((v - cv) / l) * d]; });
};

// ------------------------------------------------------------------------------------------------ bố cục (hệ riêng)
export type HangMucCvn = 'ranh' | 'cong' | 'nha-ve' | 'bai-xe' | 'nha-xe' | 'loi-di' | 'nha-hang' | 'ho-tao-song' | 'bai-cat' | 'nha-tao-song'
  | 'tre-em' | 'be-boi' | 'khu-truot' | 'nui-da' | 'co' | 'thay-do';

interface MatBangBc { hm: HangMucCvn; ma: string; ten: string; vl: VatLieuMb; vong: Diem[]; boVia?: number }
interface NuocBc { hm: HangMucCvn; ma: string; ten: string; vong: Diem[] }
interface NhaBc { hm: HangMucCvn; ma: string; ten: string; u: number; v: number; rong: number; sau: number; soTang: number; caoTang?: number; mai: CongTrinhTs['mai']['kieu']; mau: NonNullable<CongTrinhTs['mau']>; /** Mặt trước nhìn về hướng (du, dv) trong hệ riêng. */ nhin: Diem }

/** RANH khu (hệ riêng) - san nền + lọc công trình cũ cần ẩn. */
export const RANH_CVN: readonly Diem[] = [[-125, -2], [100, -2], [100, 236], [-125, 236]];
/** Bờ chuyển tiếp san nền (m). */
export const LE_SAN_NEN = 20;

const XANH_MAI = '#2f7d4a';
const KEM = '#f1e7cf';

/** Mặt bằng THEO THỨ TỰ VẼ (cái sau đè cái trước): nền cỏ -> lối đi -> sân / bãi -> bãi cát -> chỗ chừa mô hình CT2b. */
export const MAT_BANG_CVN: readonly MatBangBc[] = [
  { hm: 'co', ma: 'co-nen', ten: 'Thảm cỏ nhân tạo (nền khu)', vl: 'co-nhan-tao', vong: chuNhat(-120, 30, 96, 232) },
  { hm: 'cong', ma: 'san-cong', ten: 'Quảng trường cổng', vl: 'gach', vong: chuNhat(-22, 0, 22, 30), boVia: 0.15 },
  { hm: 'bai-xe', ma: 'bai-xe', ten: 'Bãi xe ô tô (mái pin mặt trời)', vl: 'nhua', vong: chuNhat(26, 0, 98, 62), boVia: 0.15 },
  { hm: 'loi-di', ma: 'loi-truc', ten: 'Lối đi trục chính', vl: 'be-tong', vong: chuNhat(-4, 30, 4, 130) },
  { hm: 'loi-di', ma: 'loi-ngang', ten: 'Lối đi ngang', vl: 'be-tong', vong: chuNhat(-112, 110, 92, 118) },
  { hm: 'loi-di', ma: 'loi-bai-xe', ten: 'Lối từ bãi xe', vl: 'be-tong', vong: chuNhat(22, 64, 30, 110) },
  { hm: 'nui-da', ma: 'san-nhac-nuoc', ten: 'Quảng trường nhạc nước (núi đá + thác - mô hình CT2b)', vl: 'gach', vong: elip(0, 52, 16, 14), boVia: 0.2 },
  { hm: 'nui-da', ma: 'nui-da', ten: 'Chỗ chừa núi đá nhân tạo + thác (CT2b)', vl: 'da', vong: chuNhat(-18, 68, 18, 80) },
  { hm: 'bai-cat', ma: 'bai-cat', ten: 'Bãi cát hồ tạo sóng', vl: 'cat', vong: noi(quat(-75, 124, 212, 26, 72), 9) },
  { hm: 'tre-em', ma: 'san-tre-em', ten: 'Sàn khu trẻ em', vl: 'gach', vong: elip(-8, 168, 22, 22, 24), boVia: 0.15 },
  { hm: 'be-boi', ma: 'san-be-boi', ten: 'Sàn bể bơi', vl: 'gach', vong: chuNhat(32, 120, 90, 144), boVia: 0.15 },
  { hm: 'khu-truot', ma: 'chan-thap-truot', ten: 'Chân tháp máng trượt (mô hình CT2b)', vl: 'be-tong', vong: chuNhat(46, 178, 66, 196), boVia: 0.2 },
];

/** Mặt nước (vùng `mat-nuoc` - trò chơi dựng bằng lớp nước sẵn có, bơi được). */
export const NUOC_CVN: readonly NuocBc[] = [
  { hm: 'ho-tao-song', ma: 'ho-tao-song', ten: 'Hồ tạo sóng', vong: quat(-75, 124, 212, 26, 72) },
  { hm: 'tre-em', ma: 'be-tre-em', ten: 'Bể khu trẻ em (thủy cung)', vong: elip(-8, 168, 16, 16, 24) },
  { hm: 'be-boi', ma: 'be-boi', ten: 'Bể bơi', vong: chuNhat(36, 124, 86, 140) },
  { hm: 'khu-truot', ma: 'be-don-truot', ten: 'Bể đón máng trượt', vong: elip(56, 162, 14, 9, 20) },
  { hm: 'nui-da', ma: 'be-nhac-nuoc', ten: 'Bể nhạc nước', vong: elip(0, 56, 8, 6, 16) },
];

/** Công trình tham số (thân nhà; chi tiết kiến trúc theo video ở CT2b). */
export const NHA_CVN: readonly NhaBc[] = [
  { hm: 'nha-ve', ma: 'nha-ve', ten: 'Nhà vé', u: -30, v: 14, rong: 12, sau: 7, soTang: 1, mai: 'doc-2', mau: { tuong: KEM, mai: XANH_MAI }, nhin: [1, 0] },
  { hm: 'nha-xe', ma: 'nha-xe', ten: 'Nhà xe máy', u: 62, v: 76, rong: 32, sau: 9, soTang: 1, caoTang: 3.2, mai: 'doc-2', mau: { tuong: '#d9d4c7', mai: '#3b6ea8' }, nhin: [0, -1] },
  { hm: 'nha-hang', ma: 'nha-hang', ten: 'Nhà hàng', u: 62, v: 98, rong: 30, sau: 12, soTang: 1, caoTang: 4, mai: 'doc-4', mau: { tuong: KEM, mai: XANH_MAI }, nhin: [-1, 0] },
  { hm: 'thay-do', ma: 'nha-thay-do', ten: 'Nhà thay đồ + nhà vệ sinh', u: -30, v: 96, rong: 18, sau: 8, soTang: 1, mai: 'doc-2', mau: { tuong: KEM, mai: XANH_MAI }, nhin: [0, 1] },
  { hm: 'nha-tao-song', ma: 'nha-tao-song', ten: 'Tòa nhà tạo sóng', u: -75, v: 224, rong: 24, sau: 12, soTang: 5, caoTang: 3.8, mai: 'bang', mau: { tuong: '#e8c547', mai: '#8a3b2a' }, nhin: [0, -1] },
];

/** Hàng mái pin mặt trời trên bãi xe (tuyến `ha-tang` kiểu `pin-mat-troi`). */
export const PIN_CVN: ReadonlyArray<{ ma: string; diem: Diem[] }> = [10, 24, 38, 52].map((v, i) => ({ ma: `pin-${i + 1}`, diem: [[32, v], [92, v]] }));

/** Hạng mục -> nhãn (bảng khảo sát + bảng studio). */
export const NHAN_HANG_MUC: Record<HangMucCvn, string> = {
  ranh: 'Ranh khu (san nền)', cong: 'Cổng + quảng trường', 'nha-ve': 'Nhà vé', 'bai-xe': 'Bãi xe', 'nha-xe': 'Nhà xe', 'loi-di': 'Lối đi',
  'nha-hang': 'Nhà hàng', 'ho-tao-song': 'Hồ tạo sóng', 'bai-cat': 'Bãi cát', 'nha-tao-song': 'Tòa nhà tạo sóng', 'tre-em': 'Khu trẻ em',
  'be-boi': 'Bể bơi', 'khu-truot': 'Khu trượt', 'nui-da': 'Núi đá + nhạc nước', co: 'Thảm cỏ', 'thay-do': 'Nhà thay đồ',
};

// ------------------------------------------------------------------------------------------------ sang thế giới
export interface NeoCvn { x: number; z: number; /** Góc hướng đi vào khu (rad). */ huong: number }

/** Hệ riêng -> thế giới. THUẦN. */
export const raThe = (neo: NeoCvn) => {
  const [c, s] = [Math.cos(neo.huong), Math.sin(neo.huong)];
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return (u: number, v: number): Diem => [r2(neo.x + v * c - u * s), r2(neo.z + v * s + u * c)];
};

/**
 * Hướng vào khu mặc định: từ điểm gần nhất trên đường tới địa danh (cổng nằm mép đường, khu ở phía sau cổng). Không có đường -> hướng
 * nam (-z... quy ước giống `huongRaDuong`: mặt tiền đón nắng, khu ở sau).
 */
export const huongVaoKhu = (cong: { x: number; z: number }, duongGan: { x: number; z: number } | null): number => {
  if (!duongGan || Math.hypot(cong.x - duongGan.x, cong.z - duongGan.z) < 0.5) return -Math.PI / 2;
  return Math.atan2(cong.z - duongGan.z, cong.x - duongGan.x);
};

/** Điểm (x, z) nằm trong đa giác (chẵn-lẻ). */
const trong = (x: number, z: number, vong: readonly Diem[]): boolean => {
  let o = false;
  for (let i = 0, j = vong.length - 1; i < vong.length; j = i, i += 1) {
    const [xi, zi] = vong[i]; const [xj, zj] = vong[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) o = !o;
  }
  return o;
};

export interface KetQuaCvn {
  /** Thao tác MỚI của bố cục (mã `cvn-*`), theo thứ tự vẽ. */
  ops: ThaoTac[];
  /** Mã nhà OSM bị ẩn (đã nằm trong `ops` dưới dạng `an`). */
  an: string[];
  /** Ranh khu trong thế giới. */
  ranh: Diem[];
}

/**
 * BỐ CỤC công viên nước tại `neo`. `nha` = nhà sinh (OSM) hiện có để ẩn những nhà có tâm trong ranh khu (không xóa dữ liệu gốc). THUẦN.
 */
export const boCucCvn = (neo: NeoCvn, nha: ReadonlyArray<Pick<Nha, 'loai' | 'vong'>> = []): KetQuaCvn => {
  const T = raThe(neo);
  const doi = (vong: readonly Diem[]) => vong.map(([u, v]) => T(u, v));
  const goc = (d: Diem) => { const [a, b] = T(d[0], d[1]); const [o0, o1] = T(0, 0); return [a - o0, b - o1] as Diem; };
  const ranh = doi(RANH_CVN);
  const ops: ThaoTac[] = [];
  const nhan = <K extends ThaoTac>(t: K, ten: string): K => Object.assign(t, { nhom: NHOM_CVN, the: ['cong-vien-nuoc'], ten });
  // 1. San nền cả khu (mặt bằng nước / sân cần phẳng); cao độ = trung bình địa hình trong ranh (bộ áp `sanNen` tự tính).
  ops.push(nhan({ loai: 'san-nen', id: `${TIEN_TO_CVN}san-nen`, vong: ranh, le: LE_SAN_NEN }, 'San nền khu công viên nước'));
  // 2. Ẩn công trình cũ (nhà OSM có tâm trong ranh).
  const an: string[] = [];
  for (const n of nha) {
    if (n.vong.length < 3) continue;
    const [cx, cz] = [n.vong.reduce((a, p) => a + p[0], 0) / n.vong.length, n.vong.reduce((a, p) => a + p[1], 0) / n.vong.length];
    if (trong(cx, cz, ranh)) an.push(maNha(n));
  }
  for (const id of an) ops.push({ loai: 'an', id });
  // 3. Mặt bằng theo thứ tự vẽ.
  for (const m of MAT_BANG_CVN) ops.push(nhan({ loai: 'mat-bang', id: `${TIEN_TO_CVN}${m.ma}`, vong: doi(m.vong), vl: m.vl, ...(m.boVia ? { boVia: m.boVia } : {}) }, m.ten));
  // 4. Mặt nước.
  for (const n of NUOC_CVN) ops.push(nhan({ loai: 'vung', id: `${TIEN_TO_CVN}${n.ma}`, kieu: 'mat-nuoc', vong: doi(n.vong) }, n.ten));
  // 5. Mái pin mặt trời trên bãi xe.
  for (const p of PIN_CVN) ops.push(nhan({ loai: 'ha-tang', id: `${TIEN_TO_CVN}${p.ma}`, kieu: 'pin-mat-troi', diem: doi(p.diem) }, 'Mái pin mặt trời bãi xe'));
  // 6. Công trình tham số. Mặt trước (-z riêng của công trình) nhìn về (-sin h, -cos h) -> h = atan2(-dx, -dz).
  for (const b of NHA_CVN) {
    const [x, z] = T(b.u, b.v); const [dx, dz] = goc(b.nhin);
    const huong = Math.round(Math.atan2(-dx, -dz) * 1000) / 1000;
    const ts = mauNha({ rong: b.rong, sau: b.sau, soTang: b.soTang, caoTang: b.caoTang, mai: b.mai, mau: b.mau });
    ops.push(nhan({ loai: 'cong-trinh-ts', id: `${TIEN_TO_CVN}${b.ma}`, x, z, huong, ten: b.ten, ts, mau: { rong: b.rong, sau: b.sau, soTang: b.soTang } }, b.ten));
  }
  return { ops, an, ranh };
};

/**
 * ÁP bố cục vào bản nháp `ds`: bỏ mọi thao tác `cvn-*` cũ + `an` cũ của nhà sẽ ẩn lại (không nhân đôi), nối bộ mới vào cuối. Trả danh
 * sách đối tượng studio ĐÃ vẽ nằm trong ranh (không phải của bố cục) để người biên tập tự quyết - KHÔNG xóa. THUẦN.
 */
export const apBoCucCvn = (ds: readonly ThaoTac[], kq: KetQuaCvn, viTri: (t: ThaoTac) => Diem | null): { ds: ThaoTac[]; trongKhu: ThaoTac[] } => {
  const anMoi = new Set(kq.an);
  const giu = ds.filter((t) => !t.id.startsWith(TIEN_TO_CVN) && !(t.loai === 'an' && anMoi.has(t.id)));
  const trongKhu = giu.filter((t) => t.loai !== 'an' && t.loai !== 'sua-sinh' && t.loai !== 'sua-nha' && t.loai !== 'sua-duong' && t.loai !== 'sua-ho' && t.loai !== 'gan-toa' && t.loai !== 'chen-dinh' && t.loai !== 'cong-trinh' && (() => { const p = viTri(t); return Boolean(p && trong(p[0], p[1], kq.ranh)); })());
  return { ds: [...giu, ...kq.ops], trongKhu };
};
