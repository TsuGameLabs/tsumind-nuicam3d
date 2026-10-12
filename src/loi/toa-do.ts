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
