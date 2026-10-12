/**
 * DUNG DIA HINH tu du lieu mo (Giai doan 0): Copernicus DEM GLO-30 (ESA, giay phep cho dung tu do co ghi nguon) ->
 * luoi do cao deu 30 m trong he UTM 48N, cat theo hop bao cua ranh gioi xa + le.
 *
 * Doc thang tep COG tren kho mo AWS bang truy van theo KHOANG BYTE (khong tai ca 35 MB), noi suy song tuyen tinh.
 * Ket qua (public/data/):
 *   dia-hinh.bin   Int16 little-endian, don vi DECIMET, theo hang tu BAC xuong NAM, moi hang tu TAY sang DONG.
 *   dia-hinh.json  kich thuoc luoi, buoc, goc UTM, do cao min/max, nguon.
 *   ranh-gioi.json da giac ranh gioi trong toa do CANH (met) + trang thai phap ly.
 *
 * Chay: npm run geo
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fromUrl } from 'geotiff';
import { sangUtm, taoCanh } from './reproject.mjs';

const BUOC = 30; // met - bang do phan giai goc cua GLO-30
const LE = 600; // met le quanh hop bao de nhan vat dung o ranh gioi van thay dia hinh ben ngoai
const DEM = 'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N10_00_E104_00_DEM/Copernicus_DSM_COG_10_N10_00_E104_00_DEM.tif';
const DEM2 = 'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N10_00_E105_00_DEM/Copernicus_DSM_COG_10_N10_00_E105_00_DEM.tif';

const ranh = JSON.parse(await readFile(new URL('../../data/boundary/nui-cam.geojson', import.meta.url), 'utf8'));
const hinh = ranh.features[0].geometry;
const vong = hinh.type === 'Polygon' ? hinh.coordinates : hinh.coordinates.flat();
const utm = vong.map((v) => v.map(([lon, lat]) => sangUtm(lon, lat)));
const tatCa = utm.flat();
const minE = Math.min(...tatCa.map((p) => p[0])) - LE, maxE = Math.max(...tatCa.map((p) => p[0])) + LE;
const minN = Math.min(...tatCa.map((p) => p[1])) - LE, maxN = Math.max(...tatCa.map((p) => p[1])) + LE;
const gocE = Math.round((minE + maxE) / 2), gocN = Math.round((minN + maxN) / 2);
const cot = Math.ceil((maxE - minE) / BUOC) + 1, hang = Math.ceil((maxN - minN) / BUOC) + 1;
const canh = taoCanh(gocE, gocN);
const x0 = -((cot - 1) * BUOC) / 2, z0 = -((hang - 1) * BUOC) / 2; // goc TAY-BAC cua luoi trong canh

/** Doc mot o 1x1 do cua GLO-30 thanh ham lay do cao theo (lon, lat); ngoai o tra null. */
const moDem = async (url) => {
  const tiff = await fromUrl(url);
  const anh = await tiff.getImage();
  const [w, s, e, n] = anh.getBoundingBox();
  const W = anh.getWidth(), H = anh.getHeight();
  // Chi doc cua so phu hop bao (them 4 diem anh le cho noi suy).
  const lonLat = [canh.sangLonLat(x0, z0), canh.sangLonLat(-x0, z0), canh.sangLonLat(x0, -z0), canh.sangLonLat(-x0, -z0)];
  const lo = Math.min(...lonLat.map((p) => p[0])), hi = Math.max(...lonLat.map((p) => p[0]));
  const la = Math.min(...lonLat.map((p) => p[1])), ha = Math.max(...lonLat.map((p) => p[1]));
  const px = (lon) => ((lon - w) / (e - w)) * W, py = (lat) => ((n - lat) / (n - s)) * H;
  const c0 = Math.max(0, Math.floor(px(lo)) - 4), c1 = Math.min(W, Math.ceil(px(hi)) + 4);
  const r0 = Math.max(0, Math.floor(py(ha)) - 4), r1 = Math.min(H, Math.ceil(py(la)) + 4);
  if (c1 <= c0 || r1 <= r0) return null;
  const [d] = await anh.readRasters({ window: [c0, r0, c1, r1] });
  const cw = c1 - c0, ch = r1 - r0;
  return (lon, lat) => {
    // Tam diem anh nam o +0.5.
    let fx = px(lon) - 0.5 - c0, fy = py(lat) - 0.5 - r0;
    // MEP MANH: giua tam diem anh cuoi cua manh nay va tam diem anh dau cua manh ke la nua diem anh khong manh nao "phu".
    // Cho phep lech toi da nua diem anh roi KEP vao mep - khong thi duong noi hai manh (kinh tuyen 105) thanh mot ranh sau 0 m.
    if (fx < -0.51 || fy < -0.51 || fx > cw - 0.49 || fy > ch - 0.49) return null;
    fx = Math.min(cw - 1, Math.max(0, fx)); fy = Math.min(ch - 1, Math.max(0, fy));
    const ix = Math.min(cw - 2, Math.floor(fx)), iy = Math.min(ch - 2, Math.floor(fy));
    const tx = fx - ix, ty = fy - iy;
    const g = (a, b) => d[b * cw + a];
    return (g(ix, iy) * (1 - tx) + g(ix + 1, iy) * tx) * (1 - ty) + (g(ix, iy + 1) * (1 - tx) + g(ix + 1, iy + 1) * tx) * ty;
  };
};

console.log(`Luoi ${cot} x ${hang} (${BUOC} m), goc UTM48N E=${gocE} N=${gocN}`);
const nguon = (await Promise.all([moDem(DEM), moDem(DEM2)])).filter(Boolean);
if (!nguon.length) throw new Error('Khong o DEM nao phu hop bao cua xa.');

const cao = new Int16Array(cot * hang);
let min = Infinity, max = -Infinity, thieu = 0;
for (let r = 0; r < hang; r += 1) {
  for (let c = 0; c < cot; c += 1) {
    const [lon, lat] = canh.sangLonLat(x0 + c * BUOC, z0 + r * BUOC);
    let h = null;
    for (const lay of nguon) { h = lay(lon, lat); if (h !== null) break; }
    if (h === null || !Number.isFinite(h)) { thieu += 1; h = 0; }
    min = Math.min(min, h); max = Math.max(max, h);
    cao[r * cot + c] = Math.round(h * 10);
  }
}
if (thieu) console.warn(`CANH BAO: ${thieu} o khong co du lieu do cao (dat 0).`);

const ra = new URL('../../public/data/', import.meta.url);
await mkdir(ra, { recursive: true });
await writeFile(new URL('dia-hinh.bin', ra), Buffer.from(cao.buffer));
await writeFile(new URL('dia-hinh.json', ra), JSON.stringify({
  cot, hang, buoc: BUOC, donVi: 'decimet', x0, z0, gocUtm: { e: gocE, n: gocN, epsg: 32648 },
  caoMin: Math.round(min * 10) / 10, caoMax: Math.round(max * 10) / 10,
  nguon: 'Copernicus DEM GLO-30 (c) DLR e.V. 2010-2014 va (c) Airbus Defence and Space GmbH 2014-2018, cung cap theo chuong trinh COPERNICUS boi Lien minh chau Au va ESA',
}, null, 1));
await writeFile(new URL('ranh-gioi.json', ra), JSON.stringify({
  trangThai: ranh.features[0].properties.trang_thai, nguon: ranh.features[0].properties.nguon, giayPhep: ranh.features[0].properties.giay_phep,
  vong: vong.map((v) => v.map(([lon, lat]) => canh.tuLonLat(lon, lat).map((t) => Math.round(t * 10) / 10))),
}));
console.log(`Xong: do cao ${min.toFixed(1)} .. ${max.toFixed(1)} m, ${(cao.byteLength / 1024).toFixed(0)} kB.`);
