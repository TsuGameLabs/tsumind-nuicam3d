/**
 * WGS84 -> VN-2000 (hệ tọa độ quốc gia - bản đồ địa chính), THUẦN (kế hoạch M, 20/10/2026). Dùng ở API công khai
 * `GET /api/ban-do/v1/ap?crs=vn2000` và nút xuất của trang Ranh giới ấp - Worker không kéo proj4.
 *
 * Tham số: 7 tham số Helmert của Thông tư 973/2001/TT-TCĐC (như `+towgs84` của EPSG:4756, quy ước Position Vector), phép chiếu
 * UTM múi 3 độ, kinh tuyến trục TỈNH AN GIANG 104°45', k0 = 0,9999, E0 = 500 000 m (Thông tư 973 phụ lục). Elipxoit VN-2000 là
 * WGS84. Phép thử đối chiếu với proj4 (sai < 1 cm).
 */
const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);

/** VN-2000 -> WGS84 (m, giây cung, ppm). */
const TX = -191.90441429; const TY = -39.30318279; const TZ = -111.45032835;
const GIAY = Math.PI / 648000;
const RX = -0.00928836 * GIAY; const RY = 0.01975479 * GIAY; const RZ = -0.00427372 * GIAY;
const S = 0.252906278e-6;

export const KINH_TUYEN_TRUC_AN_GIANG = 104.75;

const N_ = F / (2 - F);
const A_ = (A / (1 + N_)) * (1 + N_ ** 2 / 4 + N_ ** 4 / 64);
const ALPHA = [N_ / 2 - (2 / 3) * N_ ** 2 + (5 / 16) * N_ ** 3, (13 / 48) * N_ ** 2 - (3 / 5) * N_ ** 3, (61 / 240) * N_ ** 3];

/** Mercator ngang (chuỗi Krüger) trên elipxoit WGS84: [kinh, vĩ] độ -> [E, N] mét. */
export const tmXuoi = (kinhDo: number, viDo: number, kinhTuyenTruc: number, k0: number, e0 = 500000): [number, number] => {
  const phi = (viDo * Math.PI) / 180;
  const lam = ((kinhDo - kinhTuyenTruc) * Math.PI) / 180;
  const e = Math.sqrt(E2);
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
  const xi = Math.atan2(t, Math.cos(lam));
  const eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let x = eta;
  let y = xi;
  for (let j = 1; j <= 3; j += 1) {
    x += ALPHA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    y += ALPHA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
  }
  return [e0 + k0 * A_ * x, k0 * A_ * y];
};

/** [kinh, vĩ] WGS84 -> [kinh, vĩ] VN-2000 (độ cao 0). */
export const wgs84SangVn2000 = (kinhDo: number, viDo: number): [number, number] => {
  const phi = (viDo * Math.PI) / 180; const lam = (kinhDo * Math.PI) / 180;
  const n = A / Math.sqrt(1 - E2 * Math.sin(phi) ** 2);
  const xw = n * Math.cos(phi) * Math.cos(lam); const yw = n * Math.cos(phi) * Math.sin(lam); const zw = n * (1 - E2) * Math.sin(phi);
  // Ngược của X_w = T + (1 + s) R X_v; R gần đơn vị nên R^-1 = R^T (sai bậc 1e-15).
  const [dx, dy, dz] = [(xw - TX) / (1 + S), (yw - TY) / (1 + S), (zw - TZ) / (1 + S)];
  const x = dx + RZ * dy - RY * dz;
  const y = -RZ * dx + dy + RX * dz;
  const z = RY * dx - RX * dy + dz;
  const p = Math.hypot(x, y);
  let ph = Math.atan2(z, p * (1 - E2));
  for (let i = 0; i < 6; i += 1) { const nn = A / Math.sqrt(1 - E2 * Math.sin(ph) ** 2); ph = Math.atan2(z + E2 * nn * Math.sin(ph), p); }
  return [(Math.atan2(y, x) * 180) / Math.PI, (ph * 180) / Math.PI];
};

/** [kinh, vĩ] WGS84 -> [E (Y địa chính), N (X địa chính)] mét VN-2000 An Giang. */
export const sangVn2000AnGiang = (kinhDo: number, viDo: number): [number, number] => {
  const [l, b] = wgs84SangVn2000(kinhDo, viDo);
  return tmXuoi(l, b, KINH_TUYEN_TRUC_AN_GIANG, 0.9999);
};

/** Chuỗi proj4 tương đương - để người dùng QGIS khai báo đúng hệ khi mở tệp xuất. */
export const PROJ4_VN2000_AN_GIANG = '+proj=tmerc +lat_0=0 +lon_0=104.75 +k=0.9999 +x_0=500000 +y_0=0 +ellps=WGS84 +towgs84=-191.90441429,-39.30318279,-111.45032835,-0.00928836,0.01975479,-0.00427372,0.252906278 +units=m +no_defs';
