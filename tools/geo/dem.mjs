/**
 * DOC DEM Copernicus GLO-30 (dung chung cho dung-dia-hinh.mjs va dung-vanh-dai.mjs - ke hoach R2, 21/10/2026).
 * Doc thang tep COG tren kho mo AWS bang truy van theo KHOANG BYTE (khong tai ca 35 MB), noi suy song tuyen tinh.
 */
import { fromUrl } from 'geotiff';

export const DEM_URL = [
  'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N10_00_E104_00_DEM/Copernicus_DSM_COG_10_N10_00_E104_00_DEM.tif',
  'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N10_00_E105_00_DEM/Copernicus_DSM_COG_10_N10_00_E105_00_DEM.tif',
];
export const NGUON_DEM = 'Copernicus DEM GLO-30 (c) DLR e.V. 2010-2014 va (c) Airbus Defence and Space GmbH 2014-2018, cung cap theo chuong trinh COPERNICUS boi Lien minh chau Au va ESA';

/**
 * Doc mot o 1x1 do cua GLO-30 thanh ham lay do cao theo (lon, lat); ngoai o tra null. `goc` = bon goc vung can doc ([lon, lat]) -
 * chi doc cua so phu chung (them 4 diem anh le cho noi suy).
 */
export const moDem = async (url, goc) => {
  const tiff = await fromUrl(url);
  const anh = await tiff.getImage();
  const [w, s, e, n] = anh.getBoundingBox();
  const W = anh.getWidth(), H = anh.getHeight();
  const lo = Math.min(...goc.map((p) => p[0])), hi = Math.max(...goc.map((p) => p[0]));
  const la = Math.min(...goc.map((p) => p[1])), ha = Math.max(...goc.map((p) => p[1]));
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

/**
 * Luoi do cao `cot` x `hang` buoc `buoc` tu goc TAY-BAC (x0, z0) cua canh -> { cao: Int16Array decimet, min, max, thieu }.
 * O khong co du lieu dat 0 (dem trong `thieu`).
 */
export const dungLuoi = async (canh, { cot, hang, buoc, x0, z0 }) => {
  const x1 = x0 + (cot - 1) * buoc, z1 = z0 + (hang - 1) * buoc;
  const goc = [canh.sangLonLat(x0, z0), canh.sangLonLat(x1, z0), canh.sangLonLat(x0, z1), canh.sangLonLat(x1, z1)];
  const nguon = (await Promise.all(DEM_URL.map((u) => moDem(u, goc)))).filter(Boolean);
  if (!nguon.length) throw new Error('Khong o DEM nao phu vung can dung.');
  const cao = new Int16Array(cot * hang);
  let min = Infinity, max = -Infinity, thieu = 0;
  for (let r = 0; r < hang; r += 1) {
    for (let c = 0; c < cot; c += 1) {
      const [lon, lat] = canh.sangLonLat(x0 + c * buoc, z0 + r * buoc);
      let h = null;
      for (const lay of nguon) { h = lay(lon, lat); if (h !== null) break; }
      if (h === null || !Number.isFinite(h)) { thieu += 1; h = 0; }
      min = Math.min(min, h); max = Math.max(max, h);
      cao[r * cot + c] = Math.round(h * 10);
    }
  }
  return { cao, min, max, thieu };
};
