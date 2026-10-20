import { describe, expect, it } from 'vitest';
import { docDbf, docDxf, docGeoJson, docGpx, docKml, docShp, laKinhVi } from '../nhap-gis';
import { KHO_GIAY, taoPdfAnh, tiLeBanVe, xuatDxf, xuatGeoJson } from '../xuat-gis';

describe('Đợt 9 Q19 - nhập GIS', () => {
  it('GeoJSON: điểm / đường / đa giác có lỗ / multi; CRS đặt tên', () => {
    const g = docGeoJson({ type: 'FeatureCollection', crs: { properties: { name: 'urn:ogc:def:crs:EPSG::32648' } }, features: [
      { type: 'Feature', properties: { ten: 'A' }, geometry: { type: 'Point', coordinates: [105, 10.5] } },
      { type: 'Feature', properties: { highway: 'tertiary' }, geometry: { type: 'MultiLineString', coordinates: [[[0, 0], [1, 1]], [[2, 2], [3, 3]]] } },
      { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[0, 0], [10, 0], [10, 10], [0, 0]], [[2, 2], [3, 2], [3, 3], [2, 2]]] } },
    ] });
    expect(g.crs).toBe('EPSG:32648');
    expect(g.ds.map((d) => d.kieu)).toEqual(['diem', 'duong', 'duong', 'vung']);
    expect(g.ds[3].toaDo).toHaveLength(3); expect(g.ds[3].lo).toHaveLength(1);
    expect(laKinhVi(g.ds.slice(0, 1))).toBe(true);
  });
  it('KML + GPX', () => {
    const k = docKml('<kml><Document><Placemark><name>Chùa &amp; cổng</name><ExtendedData><Data name="so"><value>5</value></Data></ExtendedData><Point><coordinates>105.01,10.48,0</coordinates></Point></Placemark><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>1,1 2,1 2,2 1,1</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>');
    expect(k[0]).toMatchObject({ kieu: 'diem', toaDo: [[105.01, 10.48]], thuocTinh: { ten: 'Chùa & cổng', so: '5' } });
    expect(k[1].kieu).toBe('vung');
    const g = docGpx('<gpx><wpt lat="10.5" lon="105.1"><name>Mốc</name></wpt><trk><name>Đi</name><trkseg><trkpt lat="10" lon="105"/><trkpt lat="10.1" lon="105.1"/></trkseg></trk></gpx>');
    expect(g.find((d) => d.kieu === 'duong')?.toaDo).toEqual([[105, 10], [105.1, 10.1]]);
    expect(g.find((d) => d.kieu === 'diem')).toMatchObject({ toaDo: [[105.1, 10.5]], thuocTinh: { ten: 'Mốc' } });
  });
  it('Shapefile (đa giác + dbf) dựng tay', () => {
    // .shp một đa giác 4 điểm (vòng ngoài theo chiều kim đồng hồ).
    const pts = [[0, 0], [0, 10], [10, 10], [0, 0]];
    const noiDung = 44 + 4 + pts.length * 16;
    const b = new Uint8Array(100 + 8 + noiDung); const v = new DataView(b.buffer);
    v.setInt32(0, 9994); v.setInt32(24, b.length / 2); v.setInt32(28, 1000, true); v.setInt32(32, 5, true);
    v.setInt32(100, 1); v.setInt32(104, noiDung / 2); v.setInt32(108, 5, true); v.setInt32(144, 1, true); v.setInt32(148, pts.length, true); v.setInt32(152, 0, true);
    pts.forEach(([x, y], i) => { v.setFloat64(156 + i * 16, x, true); v.setFloat64(164 + i * 16, y, true); });
    // .dbf một trường chữ TEN dài 10.
    const d = new Uint8Array(32 + 32 + 1 + 1 + 10); const dv = new DataView(d.buffer);
    d[0] = 3; dv.setUint32(4, 1, true); dv.setUint16(8, 65, true); dv.setUint16(10, 11, true);
    d.set(new TextEncoder().encode('TEN'), 32); d[43] = 'C'.charCodeAt(0); d[48] = 10; d[64] = 0x0d; d[65] = 0x20; d.set(new TextEncoder().encode('Ruong A   '), 66);
    expect(docDbf(d)).toEqual([{ TEN: 'Ruong A' }]);
    const r = docShp(b, d);
    expect(r).toHaveLength(1); expect(r[0]).toMatchObject({ kieu: 'vung', thuocTinh: { TEN: 'Ruong A' } }); expect(r[0].toaDo).toHaveLength(3);
    expect(() => docShp(new Uint8Array(120))).toThrow();
  });
  it('DXF: LINE, LWPOLYLINE khép, POLYLINE + VERTEX, POINT, theo lớp', () => {
    const t = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', 'GIAO_THONG', '10', '1', '20', '2', '11', '3', '21', '4',
      '0', 'LWPOLYLINE', '8', 'THUA_DAT', '70', '1', '10', '0', '20', '0', '10', '5', '20', '0', '10', '5', '20', '5',
      '0', 'POLYLINE', '8', 'KENH', '70', '0', '0', 'VERTEX', '10', '0', '20', '0', '0', 'VERTEX', '10', '9', '20', '9', '0', 'SEQEND',
      '0', 'POINT', '8', 'MOC', '10', '7', '20', '8', '0', 'ENDSEC', '0', 'EOF'].join('\n');
    const r = docDxf(t);
    expect(r.map((d) => `${d.kieu}:${d.lop}`)).toEqual(['duong:GIAO_THONG', 'vung:THUA_DAT', 'duong:KENH', 'diem:MOC']);
    expect(r[2].toaDo).toEqual([[0, 0], [9, 9]]);
  });
});

describe('Đợt 9 Q19 - xuất', () => {
  const ds = [{ kieu: 'duong' as const, toaDo: [[0, 0], [1, 1]] as Array<[number, number]>, thuocTinh: { ten: 'Đường 1' }, lop: 'duong-tertiary' },
    { kieu: 'vung' as const, toaDo: [[0, 0], [1, 0], [1, 1]] as Array<[number, number]>, lo: [], thuocTinh: {}, lop: 'vùng ruộng' },
    { kieu: 'diem' as const, toaDo: [[5, 5]] as Array<[number, number]>, thuocTinh: {}, lop: 'mo-hinh' }];
  it('GeoJSON khứ hồi qua bộ đọc', () => {
    const g = docGeoJson(JSON.parse(xuatGeoJson(ds)));
    expect(g.ds.map((d) => d.kieu)).toEqual(['duong', 'vung', 'diem']);
    expect(g.ds[1].toaDo).toEqual([[0, 0], [1, 0], [1, 1]]);
  });
  it('DXF khứ hồi: lớp ASCII (bỏ dấu), vùng khép', () => {
    const t = xuatDxf(ds);
    expect(t).toContain('VUNG_RUONG');
    const r = docDxf(t);
    expect(r.map((d) => d.kieu)).toEqual(['duong', 'vung', 'diem']);
  });
  it('PDF một trang hợp lệ (đầu, xref, trailer); tỉ lệ bản vẽ', () => {
    const pdf = taoPdfAnh(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 10, 10, KHO_GIAY.A4);
    const s = new TextDecoder('latin1').decode(pdf);
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    expect(s).toContain('/MediaBox [0 0 842 595]');
    const xref = Number(/startxref\n(\d+)/.exec(s)![1]);
    expect(s.slice(xref, xref + 4)).toBe('xref');
    expect(tiLeBanVe(1, 1000, 842)).toBeGreaterThanOrEqual(3000);
    expect([1, 2, 2.5, 5, 10].some((k) => tiLeBanVe(1, 1000, 842) % (k * 1000) === 0)).toBe(true);
  });
});
