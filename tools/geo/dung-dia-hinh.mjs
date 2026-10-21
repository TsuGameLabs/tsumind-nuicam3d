/**
 * DUNG DIA HINH tu du lieu mo (Giai doan 0): Copernicus DEM GLO-30 (ESA, giay phep cho dung tu do co ghi nguon) ->
 * luoi do cao deu 30 m trong he UTM 48N, cat theo hop bao cua ranh gioi xa + le.
 *
 * Doc DEM qua tools/geo/dem.mjs (dung chung voi vanh dai - ke hoach R2).
 * Ket qua (public/data/):
 *   dia-hinh.bin   Int16 little-endian, don vi DECIMET, theo hang tu BAC xuong NAM, moi hang tu TAY sang DONG.
 *   dia-hinh.json  kich thuoc luoi, buoc, goc UTM, do cao min/max, nguon.
 *   ranh-gioi.json da giac ranh gioi trong toa do CANH (met) + trang thai phap ly.
 *
 * Chay: npm run geo
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dungLuoi, NGUON_DEM } from './dem.mjs';
import { sangUtm, taoCanh } from './reproject.mjs';

const BUOC = 30; // met - bang do phan giai goc cua GLO-30
const LE = 600; // met le quanh hop bao de nhan vat dung o ranh gioi van thay dia hinh ben ngoai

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

console.log(`Luoi ${cot} x ${hang} (${BUOC} m), goc UTM48N E=${gocE} N=${gocN}`);
const { cao, min, max, thieu } = await dungLuoi(canh, { cot, hang, buoc: BUOC, x0, z0 });
if (thieu) console.warn(`CANH BAO: ${thieu} o khong co du lieu do cao (dat 0).`);

const ra = new URL('../../public/data/', import.meta.url);
await mkdir(ra, { recursive: true });
await writeFile(new URL('dia-hinh.bin', ra), Buffer.from(cao.buffer));
await writeFile(new URL('dia-hinh.json', ra), JSON.stringify({
  cot, hang, buoc: BUOC, donVi: 'decimet', x0, z0, gocUtm: { e: gocE, n: gocN, epsg: 32648 },
  caoMin: Math.round(min * 10) / 10, caoMax: Math.round(max * 10) / 10,
  nguon: NGUON_DEM,
}, null, 1));
await writeFile(new URL('ranh-gioi.json', ra), JSON.stringify({
  trangThai: ranh.features[0].properties.trang_thai, nguon: ranh.features[0].properties.nguon, giayPhep: ranh.features[0].properties.giay_phep,
  vong: vong.map((v) => v.map(([lon, lat]) => canh.tuLonLat(lon, lat).map((t) => Math.round(t * 10) / 10))),
}));
console.log(`Xong: do cao ${min.toFixed(1)} .. ${max.toFixed(1)} m, ${(cao.byteLength / 1024).toFixed(0)} kB.`);
