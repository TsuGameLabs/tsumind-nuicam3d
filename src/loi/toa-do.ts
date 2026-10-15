/**
 * WGS84 (kinh độ, vĩ độ) -> UTM 48N -> toạ độ CẢNH, chạy trong TRÌNH DUYỆT (Giai đoạn 2). Địa danh từ máy chủ đến ở dạng
 * kinh/vĩ độ; công cụ dựng dữ liệu (`tools/geo/reproject.mjs`) dùng proj4, còn ở đây là công thức chuỗi Krüger chuẩn của
 * phép chiếu Mercator ngang - đủ chính xác dưới 1 mm trong múi - để không kéo cả thư viện proj4 vào gói tải của trang.
 * Phép thử đối chiếu hai đường với nhau trên chính ranh giới xã.
 */
const A = 6378137;
const F = 1 / 298.257223563;
const K0 = 0.9996;
const KINH_TUYEN_TRUC = 105; // múi 48: 102 - 108 độ đông

const N_ = F / (2 - F);
const A_ = (A / (1 + N_)) * (1 + N_ ** 2 / 4 + N_ ** 4 / 64);
const ALPHA = [
  N_ / 2 - (2 / 3) * N_ ** 2 + (5 / 16) * N_ ** 3,
  (13 / 48) * N_ ** 2 - (3 / 5) * N_ ** 3,
  (61 / 240) * N_ ** 3,
];

/** [kinh độ, vĩ độ] (độ) -> [E, N] mét trong UTM 48N. */
export const sangUtm48 = (kinhDo: number, viDo: number): [number, number] => {
  const phi = (viDo * Math.PI) / 180;
  const lam = ((kinhDo - KINH_TUYEN_TRUC) * Math.PI) / 180;
  const e = Math.sqrt(F * (2 - F));
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
  const xi = Math.atan2(t, Math.cos(lam));
  const eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let x = eta;
  let y = xi;
  for (let j = 1; j <= 3; j += 1) {
    x += ALPHA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    y += ALPHA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
  }
  return [500000 + K0 * A_ * x, K0 * A_ * y];
};

/** [kinh độ, vĩ độ] -> [x, z] của cảnh (X = đông, Z = NAM) với gốc UTM của lưới địa hình. */
export const sangCanh = (kinhDo: number, viDo: number, goc: { e: number; n: number }): [number, number] => {
  const [e, n] = sangUtm48(kinhDo, viDo);
  return [e - goc.e, -(n - goc.n)];
};

// ---- Chiều NGƯỢC (đợt 4, Phase A3): toạ độ cảnh -> kinh / vĩ độ để hiện dưới bản đồ nhỏ và trên bản đồ lớn.
const BETA = [
  N_ / 2 - (2 / 3) * N_ ** 2 + (37 / 96) * N_ ** 3,
  (1 / 48) * N_ ** 2 + (1 / 15) * N_ ** 3,
  (17 / 480) * N_ ** 3,
];
const DELTA = [
  2 * N_ - (2 / 3) * N_ ** 2 - 2 * N_ ** 3,
  (7 / 3) * N_ ** 2 - (8 / 5) * N_ ** 3,
  (56 / 15) * N_ ** 3,
];

/** [E, N] mét UTM 48N -> [kinh độ, vĩ độ] (độ). Chuỗi Krüger ngược - sai dưới 1 mm trong múi. */
export const tuUtm48 = (e: number, n: number): [number, number] => {
  const xi = n / (K0 * A_);
  const eta = (e - 500000) / (K0 * A_);
  let xi1 = xi;
  let eta1 = eta;
  for (let j = 1; j <= 3; j += 1) {
    xi1 -= BETA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    eta1 -= BETA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  }
  const chi = Math.asin(Math.sin(xi1) / Math.cosh(eta1));
  let phi = chi;
  for (let j = 1; j <= 3; j += 1) phi += DELTA[j - 1] * Math.sin(2 * j * chi);
  const lam = Math.atan2(Math.sinh(eta1), Math.cos(xi1));
  return [KINH_TUYEN_TRUC + (lam * 180) / Math.PI, (phi * 180) / Math.PI];
};

/** [x, z] của cảnh -> [kinh độ, vĩ độ]. */
export const sangLonLat = (x: number, z: number, goc: { e: number; n: number }): [number, number] => tuUtm48(x + goc.e, -z + goc.n);

/** Chuỗi hiện cho người chơi: "10.48172° B, 104.99001° Đ" (5 chữ số thập phân ~ 1 m). */
export const chuToaDo = (kinhDo: number, viDo: number, en = false): string =>
  `${Math.abs(viDo).toFixed(5)}° ${viDo >= 0 ? 'N' : 'S'}, ${Math.abs(kinhDo).toFixed(5)}° ${kinhDo >= 0 ? 'E' : 'W'}`
    .replace(/° N/, en ? '° N' : '° B').replace(/° S/, en ? '° S' : '° N').replace(/° E/, en ? '° E' : '° Đ').replace(/° W/, en ? '° W' : '° T');

/**
 * Đọc toạ độ người chơi gõ vào ô "Đi tới toạ độ": "10.48172, 104.99001" (vĩ, kinh - kiểu Google Maps), "10.48172 104.99001",
 * hoặc toạ độ cảnh "x -1812 z -679" / "-1812, -679" khi có chữ x/z. Trả `null` nếu không đọc được. Số nằm trong khoảng kinh / vĩ độ
 * hợp lệ của Việt Nam thì hiểu là kinh / vĩ độ (tự đảo nếu gõ ngược thứ tự).
 */
export const docToaDo = (chu: string, goc: { e: number; n: number }): [number, number] | null => {
  const s = chu.trim().toLowerCase().replace(/[°]/g, ' ');
  const so = [...s.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  if (so.length !== 2 || so.some((v) => !Number.isFinite(v))) return null;
  if (/[xz]/.test(s)) return [so[0], so[1]];
  let [a, b] = so;
  const laVi = (v: number) => v >= 5 && v <= 25;
  const laKinh = (v: number) => v >= 100 && v <= 112;
  if (laKinh(a) && laVi(b)) [a, b] = [b, a];
  if (!(laVi(a) && laKinh(b))) return null;
  return sangCanh(b, a, goc);
};

/** Giờ trò chơi (số thực, 0-24) -> "08:15" + buổi. */
export const gioBuoi = (gio: number): { hhmm: string; buoi: 'Sáng' | 'Trưa' | 'Chiều' | 'Tối' | 'Đêm' } => {
  const phut = Math.floor((((gio % 24) + 24) % 24) * 60 + 1e-6);
  const h = Math.floor(phut / 60) % 24;
  const buoi = h >= 5 && h < 11 ? 'Sáng' : h >= 11 && h < 13 ? 'Trưa' : h >= 13 && h < 18 ? 'Chiều' : h >= 18 && h < 22 ? 'Tối' : 'Đêm';
  return { hhmm: `${String(h).padStart(2, '0')}:${String(phut % 60).padStart(2, '0')}`, buoi };
};
