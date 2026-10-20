/**
 * NHẬP DỮ LIỆU BẢN ĐỒ (đợt 9 Q19 - W4.3 "GeoJSON / KML / Shapefile / GPKG", DXF) - phần THUẦN, không DOM: GeoJSON, KML, GPX,
 * Shapefile (.shp + .dbf), DXF (ASCII: LINE, LWPOLYLINE, POLYLINE / VERTEX, POINT). Ra danh sách đối tượng chung (điểm / đường /
 * vùng + thuộc tính + lớp) theo tọa độ GỐC của tệp; người gọi đổi hệ tọa độ (proj4) rồi `sangThaoTac` thành thao tác studio.
 * GPKG (SQLite) không đọc - xuất GeoJSON từ QGIS rồi nhập.
 */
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

/** DXF ASCII: LINE, LWPOLYLINE (cờ 70 bit 1 = khép -> vùng), POLYLINE + VERTEX, POINT; mỗi đối tượng mang tên LỚP (mã 8). */
export const docDxf = (chu: string): DoiTuongGis[] => {
  const dong = chu.split(/\r?\n/);
  const cap: Array<[number, string]> = [];
  for (let i = 0; i + 1 < dong.length; i += 2) cap.push([Number(dong[i].trim()), dong[i + 1].trim()]);
  const ra: DoiTuongGis[] = [];
  let i = cap.findIndex(([c, v]) => c === 2 && v === 'ENTITIES');
  if (i < 0) i = 0;
  while (i < cap.length) {
    const [c, v] = cap[i];
    if (c !== 0) { i += 1; continue; }
    if (v === 'ENDSEC' || v === 'EOF') break;
    let j = i + 1; const nhom: Array<[number, string]> = [];
    while (j < cap.length && cap[j][0] !== 0) { nhom.push(cap[j]); j += 1; }
    const lop = nhom.find(([k]) => k === 8)?.[1] ?? '0';
    const so = (k: number) => nhom.filter(([q]) => q === k).map(([, s]) => Number(s));
    if (v === 'LINE') { const [x1] = so(10); const [y1] = so(20); const [x2] = so(11); const [y2] = so(21); ra.push({ kieu: 'duong', toaDo: [[x1, y1], [x2, y2]], thuocTinh: { lop }, lop }); }
    else if (v === 'POINT') ra.push({ kieu: 'diem', toaDo: [[so(10)[0], so(20)[0]]], thuocTinh: { lop }, lop });
    else if (v === 'LWPOLYLINE') { const xs = so(10); const ys = so(20); const pts = xs.map((x, k): P => [x, ys[k]]); const khep = ((so(70)[0] ?? 0) & 1) === 1; if (pts.length >= 2) ra.push({ kieu: khep && pts.length >= 3 ? 'vung' : 'duong', toaDo: pts, thuocTinh: { lop }, lop }); }
    else if (v === 'POLYLINE') {
      const khep = ((so(70)[0] ?? 0) & 1) === 1; const pts: P[] = [];
      while (j < cap.length && !(cap[j][0] === 0 && cap[j][1] === 'SEQEND')) {
        if (cap[j][0] === 0 && cap[j][1] === 'VERTEX') { let k = j + 1; let x = NaN; let y = NaN; while (k < cap.length && cap[k][0] !== 0) { if (cap[k][0] === 10) x = Number(cap[k][1]); if (cap[k][0] === 20) y = Number(cap[k][1]); k += 1; } pts.push([x, y]); j = k; } else j += 1;
      }
      if (pts.length >= 2) ra.push({ kieu: khep && pts.length >= 3 ? 'vung' : 'duong', toaDo: pts, thuocTinh: { lop }, lop });
    }
    i = j;
  }
  return ra.filter((d) => d.toaDo.every(([a, b]) => Number.isFinite(a) && Number.isFinite(b)));
};

/** Tọa độ trông như kinh / vĩ độ (WGS84)? */
export const laKinhVi = (ds: readonly DoiTuongGis[]): boolean => ds.length > 0 && ds.every((d) => d.toaDo.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90));
