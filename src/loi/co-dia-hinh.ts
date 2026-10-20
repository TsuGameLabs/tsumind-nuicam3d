/**
 * BIÊN TẬP ĐỊA HÌNH (đợt 9 Q14 = đợt 8 P12 + TER-01..08) - phần THUẦN, dùng chung studio + trò chơi + Worker (kiểm gói).
 *   TER-01/02/03  NÉT CỌ: nâng / hạ / san phẳng (về cao độ chọn trước hoặc điểm bấm đầu) / làm mịn; bán kính, cường độ, độ mờ biên
 *                 (tuyến tính / mượt / hằng), ÁP LỰC BÚT từng điểm (`PointerEvent.pressure`).
 *   TER-07        SAN NỀN dưới đa giác (nhà, vùng, công trình): trong đa giác về một cao độ, dải biên `le` m vuốt dần về đất cũ.
 *   TER-04/05     NHẬP heightmap ESRI ASCII (.asc), RAW 16-bit, PNG 16-bit (giải nén do người gọi cấp - `DecompressionStream`);
 *                 XUẤT PNG 16-bit + world file (.pgw). Lưới nhập lấy mẫu song tuyến lên lưới địa hình (thay / cộng thêm).
 *   Gói thế giới   lưới nhập mã hóa Uint16 (min..max) base64 - gọn, kiểm được.
 * Mọi phép sửa áp TẠI CHỖ lên `LuoiCao` theo ĐÚNG thứ tự thao tác (sau cùng thắng), trước khi dựng lưới hiển thị / vật lý.
 */
import type { LuoiCao } from './the-gioi-patch';
import { chuoiNhiPhan, lonNhat, nhoNhat } from './mang';

export type KieuCo = 'nang' | 'ha' | 'phang' | 'muot';
export type Falloff = 'tuyen' | 'muot' | 'hang';
export const NHAN_CO: Record<KieuCo, string> = { nang: 'Nâng', ha: 'Hạ', phang: 'San phẳng', muot: 'Làm mịn' };
export const NHAN_FALLOFF: Record<Falloff, string> = { muot: 'Mượt', tuyen: 'Tuyến tính', hang: 'Hằng (biên cứng)' };
export interface NetCo { kieu: KieuCo; diem: Array<[number, number]>; apLuc?: number[]; banKinh: number; cuong: number; falloff: Falloff; muc?: number }

/** Trọng số theo khoảng cách chuẩn hóa k = d / r (0 tâm, 1 mép). THUẦN. */
export const heSoFalloff = (k: number, f: Falloff): number => {
  if (k >= 1) return 0;
  if (f === 'hang') return 1;
  if (f === 'tuyen') return 1 - k;
  const u = 1 - k;
  return u * u * (3 - 2 * u);
};

/** Duyệt nút lưới trong bán kính quanh (x, z): gọi `f(chiSo, k)`. */
const quanh = (d: LuoiCao, x: number, z: number, r: number, f: (i: number, k: number) => void): number => {
  const rr = Math.max(r, d.buoc * 0.75);
  const c0 = Math.max(0, Math.floor((x - rr - d.x0) / d.buoc)); const c1 = Math.min(d.cot - 1, Math.ceil((x + rr - d.x0) / d.buoc));
  const h0 = Math.max(0, Math.floor((z - rr - d.z0) / d.buoc)); const h1 = Math.min(d.hang - 1, Math.ceil((z + rr - d.z0) / d.buoc));
  let n = 0;
  for (let h = h0; h <= h1; h += 1) for (let c = c0; c <= c1; c += 1) {
    const k = Math.hypot(d.x0 + c * d.buoc - x, d.z0 + h * d.buoc - z) / rr;
    if (k < 1) { f(h * d.cot + c, k); n += 1; }
  }
  return n;
};

/** Cao độ song tuyến tại (x, z) trên lưới (ngoài lưới -> kẹp mép). THUẦN. */
export const caoLuoi = (d: Pick<LuoiCao, 'cot' | 'hang' | 'buoc' | 'x0' | 'z0' | 'cao'>, x: number, z: number): number => {
  const fx = Math.min(d.cot - 1, Math.max(0, (x - d.x0) / d.buoc)); const fz = Math.min(d.hang - 1, Math.max(0, (z - d.z0) / d.buoc));
  const c = Math.min(d.cot - 2, Math.floor(fx)); const h = Math.min(d.hang - 2, Math.floor(fz));
  const [u, v] = [fx - c, fz - h];
  const a = d.cao[h * d.cot + c]; const b = d.cao[h * d.cot + c + 1]; const e = d.cao[(h + 1) * d.cot + c]; const g = d.cao[(h + 1) * d.cot + c + 1];
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + e * (1 - u) * v + g * u * v;
};

/**
 * Áp MỘT nét cọ: lấy mẫu dọc nét mỗi r/3 m (mỗi mẫu một "chấm"), mỗi chấm đổi các nút trong bán kính theo trọng số falloff x áp lực.
 * Nâng / hạ: `cuong` mét mỗi chấm. San phẳng: kéo về `muc` (không có thì cao độ ở điểm đầu nét) tỉ lệ `cuong` (0-1). Làm mịn: kéo về
 * trung bình 4 nút kề tỉ lệ `cuong`. THUẦN (sửa tại chỗ), trả số lần đổi nút.
 */
export const apNetCo = (d: LuoiCao, n: NetCo): number => {
  if (!n.diem.length) return 0;
  const muc = n.muc ?? caoLuoi(d, n.diem[0][0], n.diem[0][1]);
  const cham: Array<[number, number, number]> = [];
  const buoc = Math.max(1, n.banKinh / 3);
  for (let i = 0; i < n.diem.length; i += 1) {
    const p = n.apLuc?.[i] ?? 1;
    if (i === 0) { cham.push([n.diem[0][0], n.diem[0][1], p]); continue; }
    const [a, b] = [n.diem[i - 1], n.diem[i]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const so = Math.max(1, Math.floor(L / buoc));
    const p0 = n.apLuc?.[i - 1] ?? 1;
    for (let k = 1; k <= so; k += 1) cham.push([a[0] + ((b[0] - a[0]) * k) / so, a[1] + ((b[1] - a[1]) * k) / so, p0 + ((p - p0) * k) / so]);
  }
  let dem = 0;
  for (const [x, z, p] of cham) {
    const apLuc = Math.max(0, Math.min(1, p));
    if (n.kieu === 'muot') {
      // Tính hết giá trị mới từ cao độ TRƯỚC chấm này rồi mới ghi (không sao chép cả lưới).
      const moi: number[] = [];
      dem += quanh(d, x, z, n.banKinh, (i, k) => {
        const c = i % d.cot; const h = Math.floor(i / d.cot);
        let s = 0; let m = 0;
        for (const [a, b] of [[c - 1, h], [c + 1, h], [c, h - 1], [c, h + 1]]) if (a >= 0 && b >= 0 && a < d.cot && b < d.hang) { s += d.cao[b * d.cot + a]; m += 1; }
        moi.push(i, d.cao[i] + (s / (m || 1) - d.cao[i]) * Math.min(1, n.cuong) * heSoFalloff(k, n.falloff) * apLuc);
      });
      for (let q = 0; q < moi.length; q += 2) d.cao[moi[q]] = moi[q + 1];
    } else {
      dem += quanh(d, x, z, n.banKinh, (i, k) => {
        const w = heSoFalloff(k, n.falloff) * apLuc;
        if (n.kieu === 'nang') d.cao[i] += n.cuong * w;
        else if (n.kieu === 'ha') d.cao[i] -= n.cuong * w;
        else d.cao[i] += (muc - d.cao[i]) * Math.min(1, n.cuong) * w;
      });
    }
  }
  return dem;
};

const trongVong = (v: ReadonlyArray<readonly [number, number]>, x: number, z: number): boolean => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t;
  return t;
};
const cachVien = (v: ReadonlyArray<readonly [number, number]>, x: number, z: number): number => {
  let m = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [ax, az] = v[j]; const [bx, bz] = v[i];
    const dx = bx - ax; const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return m;
};

/**
 * SAN NỀN (TER-07): nút trong đa giác về cao độ `muc` (không có thì TRUNG BÌNH đất ở các đỉnh + tâm), dải `le` m ngoài viền vuốt
 * mượt về đất cũ. THUẦN (sửa tại chỗ). Trả cao độ đã dùng.
 */
export const sanNen = (d: LuoiCao, vong: ReadonlyArray<readonly [number, number]>, le = 15, muc?: number): number => {
  const xs = vong.map((p) => p[0]); const zs = vong.map((p) => p[1]);
  const tam: [number, number] = [xs.reduce((a, b) => a + b, 0) / xs.length, zs.reduce((a, b) => a + b, 0) / zs.length];
  const m = muc ?? [...vong, tam].reduce((a, p) => a + caoLuoi(d, p[0], p[1]), 0) / (vong.length + 1);
  const c0 = Math.max(0, Math.floor((nhoNhat(xs) - le - d.x0) / d.buoc)); const c1 = Math.min(d.cot - 1, Math.ceil((lonNhat(xs) + le - d.x0) / d.buoc));
  const h0 = Math.max(0, Math.floor((nhoNhat(zs) - le - d.z0) / d.buoc)); const h1 = Math.min(d.hang - 1, Math.ceil((lonNhat(zs) + le - d.z0) / d.buoc));
  for (let h = h0; h <= h1; h += 1) for (let c = c0; c <= c1; c += 1) {
    const [x, z] = [d.x0 + c * d.buoc, d.z0 + h * d.buoc];
    const i = h * d.cot + c;
    if (trongVong(vong, x, z)) { d.cao[i] = m; continue; }
    const k = le > 0 ? cachVien(vong, x, z) / le : 1;
    if (k < 1) d.cao[i] += (m - d.cao[i]) * heSoFalloff(k, 'muot');
  }
  return m;
};

// ---- HEIGHTMAP nhập / xuất.
export interface LuoiNhap { cot: number; hang: number; x0: number; z0: number; buoc: number; cao: Float32Array }

/**
 * Lưới nhập đặt lên địa hình: mỗi nút địa hình nằm trong lưới nhập lấy cao độ song tuyến của lưới nhập (`thay`) hoặc cộng thêm
 * (`cong`, lưới nhập là độ CHÊNH). Hàng 0 của lưới nhập là mép BẮC (z nhỏ nhất) như lưới địa hình. THUẦN, trả số nút đổi.
 */
export const apLuoiNhap = (d: LuoiCao, l: LuoiNhap, cheDo: 'thay' | 'cong'): number => {
  let n = 0;
  const [xa, xb, za, zb] = [l.x0, l.x0 + (l.cot - 1) * l.buoc, l.z0, l.z0 + (l.hang - 1) * l.buoc];
  for (let h = 0; h < d.hang; h += 1) {
    const z = d.z0 + h * d.buoc;
    if (z < za || z > zb) continue;
    for (let c = 0; c < d.cot; c += 1) {
      const x = d.x0 + c * d.buoc;
      if (x < xa || x > xb) continue;
      const v = caoLuoi(l, x, z);
      d.cao[h * d.cot + c] = cheDo === 'thay' ? v : d.cao[h * d.cot + c] + v;
      n += 1;
    }
  }
  return n;
};

/**
 * ESRI ASCII grid (.asc): ncols, nrows, xllcorner / xllcenter, yllcorner / yllcenter, cellsize, NODATA_value + các hàng từ BẮC xuống.
 * Trả lưới theo tọa độ GỐC của tệp (x = easting, z = -northing của góc trên) - người gọi đổi sang hệ cảnh. NODATA -> trung bình. THUẦN.
 */
export const docAsc = (chu: string): { cot: number; hang: number; xTay: number; yBac: number; buoc: number; cao: Float32Array } => {
  const dong = chu.split(/\r?\n/);
  const dau: Record<string, number> = {};
  let i = 0;
  for (; i < dong.length; i += 1) {
    const m = /^\s*([a-z_]+)\s+(-?[\d.eE+-]+)\s*$/i.exec(dong[i]);
    if (!m) break;
    dau[m[1].toLowerCase()] = Number(m[2]);
  }
  const [cot, hang, buoc] = [dau.ncols, dau.nrows, dau.cellsize];
  if (!(cot >= 2 && hang >= 2 && buoc > 0)) throw new Error('Tệp ASC thiếu ncols / nrows / cellsize.');
  const so = dong.slice(i).join(' ').trim().split(/\s+/).map(Number);
  if (so.length < cot * hang) throw new Error(`Tệp ASC thiếu số liệu (${so.length} / ${cot * hang}).`);
  const khong = dau.nodata_value;
  const hop = so.slice(0, cot * hang).filter((v) => v !== khong && Number.isFinite(v));
  const tb = hop.reduce((a, b) => a + b, 0) / (hop.length || 1);
  const cao = Float32Array.from(so.slice(0, cot * hang), (v) => (v === khong || !Number.isFinite(v) ? tb : v));
  const xTay = dau.xllcorner ?? (dau.xllcenter ?? 0) - buoc / 2;
  const yNam = dau.yllcorner ?? (dau.yllcenter ?? 0) - buoc / 2;
  return { cot, hang, xTay: xTay + buoc / 2, yBac: yNam + (hang - 0.5) * buoc, buoc, cao };
};

/** RAW 16-bit không dấu (little-endian) cot x hang, ánh xạ 0..65535 -> min..max (m). THUẦN. */
export const docRaw16 = (b: Uint8Array, cot: number, hang: number, min: number, max: number): Float32Array => {
  if (b.length < cot * hang * 2) throw new Error(`Tệp RAW cần ${cot * hang * 2} byte (${cot} x ${hang} x 2), có ${b.length}.`);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return Float32Array.from({ length: cot * hang }, (_, i) => min + ((max - min) * v.getUint16(i * 2, true)) / 65535);
};

/** Mã hóa lưới cao độ về Uint16 (min..max) -> base64 little-endian - cho thao tác `luoi-cao` của gói thế giới. THUẦN. */
export const maHoaLuoi = (cao: Float32Array): { min: number; max: number; du: string } => {
  let min = Infinity; let max = -Infinity;
  for (const v of cao) { min = Math.min(min, v); max = Math.max(max, v); }
  if (max - min < 1e-6) max = min + 1;
  const b = new Uint8Array(cao.length * 2);
  const dv = new DataView(b.buffer);
  cao.forEach((v, i) => dv.setUint16(i * 2, Math.round(((v - min) / (max - min)) * 65535), true));
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += chuoiNhiPhan(b.subarray(i, i + 0x8000));
  return { min: Math.round(min * 100) / 100, max: Math.round(max * 100) / 100, du: btoa(s) };
};
export const giaiMaLuoi = (du: string, n: number, min: number, max: number): Float32Array | null => {
  let b: Uint8Array;
  try { b = Uint8Array.from(atob(du), (c) => c.charCodeAt(0)); } catch { return null; }
  if (b.length !== n * 2) return null;
  const dv = new DataView(b.buffer);
  return Float32Array.from({ length: n }, (_, i) => min + ((max - min) * dv.getUint16(i * 2, true)) / 65535);
};

// ---- PNG 16-bit xám (xuất / nhập).
const BANG_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export const crc32 = (b: Uint8Array): number => { let c = 0xffffffff; for (const x of b) c = BANG_CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const khoi = (loai: string, du: Uint8Array): Uint8Array => {
  const ra = new Uint8Array(12 + du.length); const v = new DataView(ra.buffer);
  v.setUint32(0, du.length);
  for (let i = 0; i < 4; i += 1) ra[4 + i] = loai.charCodeAt(i);
  ra.set(du, 8);
  v.setUint32(8 + du.length, crc32(ra.subarray(4, 8 + du.length)));
  return ra;
};
/** Dữ liệu ảnh thô (mỗi hàng: byte lọc 0 + mẫu 16-bit big-endian) - đem nén zlib rồi `dongGoiPng`. THUẦN. */
export const hangPng16 = (rong: number, cao: number, mau: Uint16Array): Uint8Array => {
  const ra = new Uint8Array(cao * (1 + rong * 2));
  for (let y = 0; y < cao; y += 1) { const o = y * (1 + rong * 2); ra[o] = 0; for (let x = 0; x < rong; x += 1) { const v = mau[y * rong + x]; ra[o + 1 + x * 2] = v >> 8; ra[o + 2 + x * 2] = v & 0xff; } }
  return ra;
};
export const dongGoiPng = (rong: number, cao: number, idatZlib: Uint8Array, doSau: 8 | 16 = 16): Uint8Array => {
  const ihdr = new Uint8Array(13); const v = new DataView(ihdr.buffer);
  v.setUint32(0, rong); v.setUint32(4, cao); ihdr[8] = doSau; ihdr[9] = 0; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const phan = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), khoi('IHDR', ihdr), khoi('IDAT', idatZlib), khoi('IEND', new Uint8Array())];
  const ra = new Uint8Array(phan.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of phan) { ra.set(p, o); o += p.length; }
  return ra;
};
/** Đọc đầu PNG + gom IDAT (nén zlib) - người gọi giải nén rồi `boLocPng`. Chỉ ảnh xám / RGB / xám-alpha / RGBA, 8 hoặc 16 bit. THUẦN. */
export const docDauPng = (b: Uint8Array): { rong: number; cao: number; doSau: number; kieuMau: number; idat: Uint8Array } => {
  if (b.length < 33 || b[0] !== 137 || b[1] !== 80 || b[2] !== 78 || b[3] !== 71) throw new Error('Không phải tệp PNG.');
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let o = 8; let rong = 0; let cao = 0; let doSau = 0; let kieuMau = 0; const idat: Uint8Array[] = [];
  while (o + 8 <= b.length) {
    const n = v.getUint32(o); const loai = chuoiNhiPhan(b.subarray(o + 4, o + 8));
    if (loai === 'IHDR') { rong = v.getUint32(o + 8); cao = v.getUint32(o + 12); doSau = b[o + 16]; kieuMau = b[o + 17]; if (b[o + 20] !== 0) throw new Error('PNG xen kẽ (interlace) chưa hỗ trợ.'); }
    if (loai === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + n));
    if (loai === 'IEND') break;
    o += 12 + n;
  }
  if (![0, 2, 4, 6].includes(kieuMau) || ![8, 16].includes(doSau)) throw new Error(`PNG ${doSau}-bit kiểu màu ${kieuMau} chưa hỗ trợ (dùng ảnh xám 16-bit).`);
  const ra = new Uint8Array(idat.reduce((a, p) => a + p.length, 0));
  let k = 0; for (const p of idat) { ra.set(p, k); k += p.length; }
  return { rong, cao, doSau, kieuMau, idat: ra };
};
/** Bỏ bộ lọc dòng PNG (0-4) + lấy kênh đầu, chuẩn hóa 0..1. THUẦN. */
export const boLocPng = (tho: Uint8Array, rong: number, cao: number, doSau: number, kieuMau: number): Float32Array => {
  const kenh = kieuMau === 0 ? 1 : kieuMau === 2 ? 3 : kieuMau === 4 ? 2 : 4;
  const bpp = kenh * (doSau / 8);
  const dongB = rong * bpp;
  const ra = new Float32Array(rong * cao);
  let truoc = new Uint8Array(dongB);
  for (let y = 0; y < cao; y += 1) {
    const o = y * (dongB + 1); const loc = tho[o];
    const d = tho.slice(o + 1, o + 1 + dongB);
    for (let i = 0; i < dongB; i += 1) {
      const a = i >= bpp ? d[i - bpp] : 0; const b = truoc[i]; const c = i >= bpp ? truoc[i - bpp] : 0;
      const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
      d[i] = (d[i] + (loc === 1 ? a : loc === 2 ? b : loc === 3 ? (a + b) >> 1 : loc === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0)) & 0xff;
    }
    for (let x = 0; x < rong; x += 1) ra[y * rong + x] = doSau === 16 ? ((d[x * bpp] << 8) | d[x * bpp + 1]) / 65535 : d[x * bpp] / 255;
    truoc = d;
  }
  return ra;
};
/** World file (.pgw) cho ảnh: cỡ điểm ảnh x, 0, 0, -cỡ y, tâm điểm ảnh góc trên trái (UTM). THUẦN. */
export const worldFile = (buoc: number, eTay: number, nBac: number): string => `${buoc}\n0\n0\n${-buoc}\n${eTay}\n${nBac}\n`;
