/**
 * MOT cho DUY NHAT chuyen toa do (muc 3.2 cua ke hoach): WGS84 (EPSG:4326) <-> UTM 48N (EPSG:32648) <-> toa do CANH.
 * Canh: 1 don vi = 1 met, goc (0,0) tai TAM hop bao cua xa, X = dong, Z = NAM (three.js: -Z la bac), Y = do cao.
 * Cam moi noi tu chuyen doi mot kieu - moi script va moi lop du lieu di qua tep nay.
 */
import proj4 from 'proj4';

const UTM48N = '+proj=utm +zone=48 +datum=WGS84 +units=m +no_defs';
const chieu = proj4('EPSG:4326', UTM48N);

/** [kinh do, vi do] -> [E, N] met. */
export const sangUtm = (lon, lat) => chieu.forward([lon, lat]);
/** [E, N] met -> [kinh do, vi do]. */
export const tuUtm = (e, n) => chieu.inverse([e, n]);

/** Dung bo chuyen canh tu GOC UTM (tam xa). */
export const taoCanh = (gocE, gocN) => ({
  gocE, gocN,
  /** [lon, lat] -> [x, z] cua canh. */
  tuLonLat: (lon, lat) => { const [e, n] = sangUtm(lon, lat); return [e - gocE, -(n - gocN)]; },
  /** [x, z] cua canh -> [lon, lat]. */
  sangLonLat: (x, z) => tuUtm(x + gocE, -z + gocN),
});
