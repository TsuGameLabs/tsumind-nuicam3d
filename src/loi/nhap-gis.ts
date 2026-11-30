/**
 * NHẬP DỮ LIỆU BẢN ĐỒ (đợt 9 Q19 - W4.3 "GeoJSON / KML / Shapefile / GPKG", DXF) - phần THUẦN, không DOM: GeoJSON, KML, GPX,
 * Shapefile (.shp + .dbf), DXF (ASCII: LINE, LWPOLYLINE, POLYLINE / VERTEX, POINT; E4 thêm 3DFACE + INSERT / BLOCK). Ra danh
 * sách đối tượng chung (điểm / đường /
 * vùng + thuộc tính + lớp) theo tọa độ GỐC của tệp; người gọi đổi hệ tọa độ (proj4) rồi `sangThaoTac` thành thao tác studio.
 * GPKG (SQLite) không đọc - xuất GeoJSON từ QGIS rồi nhập.
 */
import { noiVao } from './mang';

export type P = [number, number];
export interface DoiTuongGis { kieu: 'diem' | 'duong' | 'vung'; toaDo: P[]; lo?: P[][]; thuocTinh: Record<string, unknown>; lop?: string }

const tuGeom = (g: { type?: string; coordinates?: unknown; geometries?: unknown[] } | null | undefined, tt: Record<string, unknown>, ra: DoiTuongGis[]) => {
  if (!g || typeof g !== 'object') return;
  const c = g.coordinates as unknown;
  const p2 = (x: unknown): P => [Number((x as number[])[0]), Number((x as number[])[1])];
  switch (g.type) {
    case 'Point': ra.push({ kieu: 'diem', toaDo: [p2(c)], thuocTinh: tt }); break;
    case 'MultiPoint': for (const q of c as unknown[]) ra.push({ kieu: 'diem', toaDo: [p2(q)], thuocTinh: tt }); break;
    case 'LineString': ra.push({ kieu: 'duong', toaDo: (c as unknown[]).map(p2), thuocTinh: tt }); break;
    case 'MultiLineString': for (const l of c as unknown[][]) ra.push({ kieu: 'duong', toaDo: l.map(p2), thuocTinh: tt }); break;
    case 'Polygon': { const [n, ...lo] = (c as unknown[][]).map((r) => r.map(p2)); ra.push({ kieu: 'vung', toaDo: boLap(n), lo: lo.map(boLap), thuocTinh: tt }); break; }
    case 'MultiPolygon': for (const poly of c as unknown[][][]) { const [n, ...lo] = poly.map((r) => r.map(p2)); ra.push({ kieu: 'vung', toaDo: boLap(n), lo: lo.map(boLap), thuocTinh: tt }); } break;
    case 'GeometryCollection': for (const x of g.geometries ?? []) tuGeom(x as never, tt, ra); break;
    default: break;
  }
};
/** Bỏ đỉnh cuối trùng đỉnh đầu của vòng khép. */
const boLap = (v: P[]): P[] => (v.length > 1 && v[0][0] === v[v.length - 1][0] && v[0][1] === v[v.length - 1][1] ? v.slice(0, -1) : v);

export const docGeoJson = (x: unknown): { ds: DoiTuongGis[]; crs: string | null } => {
  const o = x as { type?: string; features?: unknown[]; crs?: { properties?: { name?: string } }; geometry?: unknown; properties?: Record<string, unknown> };
  const ra: DoiTuongGis[] = [];
  if (o?.type === 'FeatureCollection') for (const f of o.features ?? []) { const ft = f as { geometry?: never; properties?: Record<string, unknown> }; tuGeom(ft.geometry, ft.properties ?? {}, ra); }
  else if (o?.type === 'Feature') tuGeom(o.geometry as never, o.properties ?? {}, ra);
  else tuGeom(o as never, {}, ra);
  const ten = o?.crs?.properties?.name ?? null;
  const m = ten ? /EPSG:{1,2}(\d+)/i.exec(ten) : null;
  return { ds: ra.filter((d) => d.toaDo.every(([a, b]) => Number.isFinite(a) && Number.isFinite(b))), crs: m ? `EPSG:${m[1]}` : null };
};

const dsToaDoKml = (s: string): P[] => s.trim().split(/\s+/).map((t) => t.split(',').map(Number)).filter((q) => q.length >= 2 && q.every(Number.isFinite)).map((q) => [q[0], q[1]]);
const theTrong = (xml: string, ten: string): string[] => { const ra: string[] = []; const re = new RegExp(`<(?:\\w+:)?${ten}\\b[^>]*>([\\s\\S]*?)</(?:\\w+:)?${ten}>`, 'g'); let m; while ((m = re.exec(xml))) ra.push(m[1]); return ra; };
const vanBan = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
/** KML (Google Earth): Placemark Point / LineString / Polygon (ngoài + lỗ), tên + mô tả + ExtendedData. Kinh / vĩ độ WGS84. */
export const docKml = (xml: string): DoiTuongGis[] => {
  const ra: DoiTuongGis[] = [];
  for (const pm of theTrong(xml, 'Placemark')) {
    const tt: Record<string, unknown> = {};
    const ten = theTrong(pm, 'name')[0]; if (ten) tt.ten = vanBan(ten);
    const mt = theTrong(pm, 'description')[0]; if (mt) tt.moTa = vanBan(mt);
    for (const m of pm.matchAll(/<Data\s+name="([^"]+)"[^>]*>\s*<value>([\s\S]*?)<\/value>/g)) tt[m[1]] = vanBan(m[2]);
    for (const p of theTrong(pm, 'Point')) { const c = dsToaDoKml(theTrong(p, 'coordinates')[0] ?? ''); if (c.length) ra.push({ kieu: 'diem', toaDo: [c[0]], thuocTinh: tt }); }
    for (const l of theTrong(pm, 'LineString')) { const c = dsToaDoKml(theTrong(l, 'coordinates')[0] ?? ''); if (c.length >= 2) ra.push({ kieu: 'duong', toaDo: c, thuocTinh: tt }); }
    for (const g of theTrong(pm, 'Polygon')) {
      const n = dsToaDoKml(theTrong(theTrong(g, 'outerBoundaryIs')[0] ?? '', 'coordinates')[0] ?? '');
      const lo = theTrong(g, 'innerBoundaryIs').map((b) => boLap(dsToaDoKml(theTrong(b, 'coordinates')[0] ?? ''))).filter((v) => v.length >= 3);
      if (n.length >= 3) ra.push({ kieu: 'vung', toaDo: boLap(n), lo, thuocTinh: tt });
    }
  }
  return ra;
};
/** GPX: vết (trk / trkseg), tuyến (rte) -> đường; điểm (wpt) -> điểm. */
export const docGpx = (xml: string): DoiTuongGis[] => {
  const ra: DoiTuongGis[] = [];
  const diem = (s: string, the: string): P[] => [...s.matchAll(new RegExp(`<${the}\\s+[^>]*lat="([-\\d.]+)"[^>]*lon="([-\\d.]+)"|<${the}\\s+[^>]*lon="([-\\d.]+)"[^>]*lat="([-\\d.]+)"`, 'g'))].map((m) => (m[1] !== undefined ? [Number(m[2]), Number(m[1])] : [Number(m[3]), Number(m[4])]));
  for (const t of theTrong(xml, 'trk')) { const ten = theTrong(t, 'name')[0]; for (const seg of theTrong(t, 'trkseg')) { const c = diem(seg, 'trkpt'); if (c.length >= 2) ra.push({ kieu: 'duong', toaDo: c, thuocTinh: ten ? { ten: vanBan(ten) } : {} }); } }
  for (const r of theTrong(xml, 'rte')) { const c = diem(r, 'rtept'); const ten = theTrong(r, 'name')[0]; if (c.length >= 2) ra.push({ kieu: 'duong', toaDo: c, thuocTinh: ten ? { ten: vanBan(ten) } : {} }); }
  for (const m of xml.matchAll(/<wpt\s+([^>]*)>([\s\S]*?)<\/wpt>/g)) {
    const lat = /lat="([-\d.]+)"/.exec(m[1]); const lon = /lon="([-\d.]+)"/.exec(m[1]); const ten = theTrong(m[2], 'name')[0];
    if (lat && lon) ra.push({ kieu: 'diem', toaDo: [[Number(lon[1]), Number(lat[1])]], thuocTinh: ten ? { ten: vanBan(ten) } : {} });
  }
  return ra;
};

/** dBASE (.dbf) - bảng thuộc tính đi kèm .shp. Chữ giải mã UTF-8 (tệp xuất từ QGIS mặc định). */
export const docDbf = (b: Uint8Array): Array<Record<string, unknown>> => {
  if (b.length < 32) return [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const soDong = v.getUint32(4, true); const dauDai = v.getUint16(8, true); const dongDai = v.getUint16(10, true);
  const truong: Array<{ ten: string; kieu: string; dai: number }> = [];
  for (let o = 32; o + 32 <= dauDai && b[o] !== 0x0d; o += 32) truong.push({ ten: new TextDecoder().decode(b.subarray(o, o + 11)).replace(/\0.*$/, '').trim(), kieu: String.fromCharCode(b[o + 11]), dai: b[o + 16] });
  const ra: Array<Record<string, unknown>> = [];
  const td = new TextDecoder();
  for (let i = 0; i < soDong; i += 1) {
    let o = dauDai + i * dongDai + 1; const dong: Record<string, unknown> = {};
    for (const t of truong) { const s = td.decode(b.subarray(o, o + t.dai)).trim(); dong[t.ten] = t.kieu === 'N' || t.kieu === 'F' ? (s === '' ? null : Number(s)) : s; o += t.dai; }
    ra.push(dong);
  }
  return ra;
};
/** Shapefile .shp: điểm (1, 11, 21), đường (3, 13, 23), vùng (5, 15, 25 - vòng ngược chiều kim đồng hồ là lỗ). */
export const docShp = (b: Uint8Array, dbf?: Uint8Array): DoiTuongGis[] => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 100 || v.getInt32(0) !== 9994) throw new Error('Không phải tệp .shp hợp lệ.');
  const tt = dbf ? docDbf(dbf) : [];
  const ra: DoiTuongGis[] = [];
  let o = 100; let i = 0;
  const dienTichKy = (r: P[]) => { let s = 0; for (let k = 0, j = r.length - 1; k < r.length; j = k, k += 1) s += (r[j][0] - r[k][0]) * (r[j][1] + r[k][1]); return s / 2; };
  while (o + 8 <= b.length) {
    const dai = v.getInt32(o + 4) * 2; const t = v.getInt32(o + 8, true); const q = o + 12;
    const thuocTinh = tt[i] ?? {};
    if (t === 1 || t === 11 || t === 21) ra.push({ kieu: 'diem', toaDo: [[v.getFloat64(q, true), v.getFloat64(q + 8, true)]], thuocTinh });
    else if ([3, 13, 23, 5, 15, 25].includes(t)) {
      const soPhan = v.getInt32(q + 32, true); const soDiem = v.getInt32(q + 36, true);
      const dau = Array.from({ length: soPhan }, (_, k) => v.getInt32(q + 40 + k * 4, true));
      const goc = q + 40 + soPhan * 4;
      const phan = dau.map((s, k) => Array.from({ length: (k + 1 < soPhan ? dau[k + 1] : soDiem) - s }, (_, n): P => [v.getFloat64(goc + (s + n) * 16, true), v.getFloat64(goc + (s + n) * 16 + 8, true)]));
      if (t === 3 || t === 13 || t === 23) for (const p of phan) ra.push({ kieu: 'duong', toaDo: p, thuocTinh });
      else {
        // Vòng theo chiều kim đồng hồ = vòng ngoài; ngược = lỗ của vòng ngoài trước nó.
        let cur: DoiTuongGis | null = null;
        for (const p of phan) { const r = boLap(p); if (dienTichKy(r) >= 0 || !cur) { cur = { kieu: 'vung', toaDo: r, lo: [], thuocTinh }; ra.push(cur); } else cur.lo!.push(r); }
      }
    }
    o += 8 + dai; i += 1;
  }
  return ra;
};

/**
 * DXF ASCII -> đối tượng chung. Thực thể đọc được: LINE, LWPOLYLINE (cờ 70 bit 1 = khép -> vùng), POLYLINE + VERTEX, POINT,
 * 3DFACE (E4: tam giác / tứ giác -> vùng, cao độ trung bình ở `thuocTinh.z`), INSERT (E4: tham chiếu BLOCK - bung thực thể của
 * block theo điểm chèn 10/20 + tỉ lệ 41/42 + góc xoay 50, lồng tối đa 4 cấp để không lặp vô hạn).
 * Mỗi đối tượng mang tên LỚP (mã 8); thực thể trong block có lớp `0` thì THEO LỚP của INSERT (đúng quy ước DXF).
 */
type Cap = [number, string];
/** Một thực thể đã cắt khỏi dòng cặp: tên + nhóm cặp của chính nó + các đỉnh con (chỉ POLYLINE). */
interface ThucThe { ten: string; nhom: Cap[]; dinh: Cap[][] }
interface Block { goc: P; ds: ThucThe[] }

/** Cắt [tu, den) thành danh sách thực thể; dừng ở ENDSEC / EOF / ENDBLK. */
const catThucThe = (cap: Cap[], tu: number, den: number): ThucThe[] => {
  const ra: ThucThe[] = [];
  let i = tu;
  while (i < den) {
    if (cap[i][0] !== 0) { i += 1; continue; }
    const ten = cap[i][1];
    if (ten === 'ENDSEC' || ten === 'EOF' || ten === 'ENDBLK') break;
    let j = i + 1; const nhom: Cap[] = [];
    while (j < den && cap[j][0] !== 0) { nhom.push(cap[j]); j += 1; }
    const dinh: Cap[][] = [];
    if (ten === 'POLYLINE') {
      while (j < den && !(cap[j][0] === 0 && cap[j][1] === 'SEQEND')) {
        if (cap[j][0] === 0 && cap[j][1] === 'VERTEX') {
          let k = j + 1; const v: Cap[] = [];
          while (k < den && cap[k][0] !== 0) { v.push(cap[k]); k += 1; }
          dinh.push(v); j = k;
        } else j += 1;
      }
      if (j < den) j += 1;
    }
    ra.push({ ten, nhom, dinh });
    i = j;
  }
  return ra;
};

const docThucThe = (ds: readonly ThucThe[], block: Map<string, Block>, lopNgoai: string | null, bd: ((p: P) => P) | null, sau: number): DoiTuongGis[] => {
  const ra: DoiTuongGis[] = [];
  const doi = bd ?? ((p: P): P => p);
  for (const { ten, nhom, dinh } of ds) {
    const so = (k: number) => nhom.filter(([q]) => q === k).map(([, s]) => Number(s));
    const lopGoc = nhom.find(([k]) => k === 8)?.[1] ?? '0';
    const lop = lopGoc === '0' && lopNgoai ? lopNgoai : lopGoc;
    const tt = { lop };
    if (ten === 'LINE') ra.push({ kieu: 'duong', toaDo: [doi([so(10)[0], so(20)[0]]), doi([so(11)[0], so(21)[0]])], thuocTinh: tt, lop });
    else if (ten === 'POINT') ra.push({ kieu: 'diem', toaDo: [doi([so(10)[0], so(20)[0]])], thuocTinh: tt, lop });
    else if (ten === 'LWPOLYLINE') {
      const xs = so(10); const ys = so(20);
      const pts = xs.map((x, k): P => doi([x, ys[k]]));
      const khep = ((so(70)[0] ?? 0) & 1) === 1;
      if (pts.length >= 2) ra.push({ kieu: khep && pts.length >= 3 ? 'vung' : 'duong', toaDo: pts, thuocTinh: tt, lop });
    } else if (ten === 'POLYLINE') {
      const khep = ((so(70)[0] ?? 0) & 1) === 1;
      const pts = dinh.map((v): P => {
        const g = (k: number) => Number(v.find(([q]) => q === k)?.[1] ?? NaN);
        return doi([g(10), g(20)]);
      });
      if (pts.length >= 2) ra.push({ kieu: khep && pts.length >= 3 ? 'vung' : 'duong', toaDo: pts, thuocTinh: tt, lop });
    } else if (ten === '3DFACE') {
      const goc: P[] = [];
      for (const [mx, my] of [[10, 20], [11, 21], [12, 22], [13, 23]] as const) {
        const x = so(mx)[0]; const y = so(my)[0];
        if (Number.isFinite(x) && Number.isFinite(y)) goc.push([x, y]);
      }
      // Góc 4 trùng góc 3 = tam giác (quy ước DXF); bỏ cả đỉnh trùng liền nhau và đỉnh cuối trùng đỉnh đầu.
      const v = boLap(goc.filter((p, k) => k === 0 || p[0] !== goc[k - 1][0] || p[1] !== goc[k - 1][1]));
      const z = [30, 31, 32, 33].map((k) => so(k)[0]).filter((x) => Number.isFinite(x));
      if (v.length >= 3) ra.push({ kieu: 'vung', toaDo: v.map(doi), thuocTinh: z.length ? { lop, z: z.reduce((a, b) => a + b, 0) / z.length } : tt, lop });
    } else if (ten === 'INSERT') {
      const b = block.get((nhom.find(([k]) => k === 2)?.[1] ?? '').toUpperCase());
      if (!b || sau >= 4) continue;
      const ix = so(10)[0] ?? 0; const iy = so(20)[0] ?? 0;
      const sx = so(41)[0] || 1; const sy = so(42)[0] || 1;
      const g = ((so(50)[0] ?? 0) * Math.PI) / 180;
      const cs = Math.cos(g); const sn = Math.sin(g);
      const tai = (p: P): P => {
        const x = (p[0] - b.goc[0]) * sx; const y = (p[1] - b.goc[1]) * sy;
        return doi([ix + x * cs - y * sn, iy + x * sn + y * cs]);
      };
      noiVao(ra, docThucThe(b.ds, block, lop, tai, sau + 1));   // block lớn -> KHÔNG trải mảng vào đối số (tràn ngăn xếp)
    }
  }
  return ra;
};

export const docDxf = (chu: string): DoiTuongGis[] => {
  const dong = chu.split(/\r?\n/);
  const cap: Cap[] = [];
  for (let i = 0; i + 1 < dong.length; i += 2) cap.push([Number(dong[i].trim()), dong[i + 1].trim()]);
  // BLOCKS: mỗi 0/BLOCK ... 0/ENDBLK = một block (tên mã 2, điểm gốc 10/20) -> cắt thực thể bên trong.
  const block = new Map<string, Block>();
  const dauBlocks = cap.findIndex(([c, v]) => c === 2 && v === 'BLOCKS');
  if (dauBlocks >= 0) {
    let i = dauBlocks;
    while (i < cap.length) {
      if (cap[i][0] === 0 && cap[i][1] === 'ENDSEC') break;
      if (!(cap[i][0] === 0 && cap[i][1] === 'BLOCK')) { i += 1; continue; }
      let j = i + 1; const nhom: Cap[] = [];
      while (j < cap.length && cap[j][0] !== 0) { nhom.push(cap[j]); j += 1; }
      const ten = (nhom.find(([k]) => k === 2)?.[1] ?? '').toUpperCase();
      const gx = Number(nhom.find(([k]) => k === 10)?.[1] ?? 0);
      const gy = Number(nhom.find(([k]) => k === 20)?.[1] ?? 0);
      let het = j;
      while (het < cap.length && !(cap[het][0] === 0 && (cap[het][1] === 'ENDBLK' || cap[het][1] === 'ENDSEC'))) het += 1;
      if (ten) block.set(ten, { goc: [Number.isFinite(gx) ? gx : 0, Number.isFinite(gy) ? gy : 0], ds: catThucThe(cap, j, het) });
      i = het;   // dừng ngay tại ENDBLK / ENDSEC để vòng ngoài kiểm lại
    }
  }
  let dau = cap.findIndex(([c, v]) => c === 2 && v === 'ENTITIES');
  if (dau < 0) dau = 0;
  const ra = docThucThe(catThucThe(cap, dau, cap.length), block, null, null, 0);
  return ra.filter((d) => d.toaDo.every(([a, b]) => Number.isFinite(a) && Number.isFinite(b)));
};

/** Tọa độ trông như kinh / vĩ độ (WGS84)? */
export const laKinhVi = (ds: readonly DoiTuongGis[]): boolean => ds.length > 0 && ds.every((d) => d.toaDo.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90));
