/**
 * XUẤT DỮ LIỆU (đợt 9 Q19 - W4.3 Export) - phần THUẦN: GeoJSON (WGS84), DXF ASCII R12 (UTM / mét - mở bằng AutoCAD, QGIS), PDF MỘT
 * TRANG chứa ảnh JPEG đã vẽ sẵn tỉ lệ + chú giải (chữ tiếng Việt vẽ trên ảnh - không phải nhúng phông vào PDF).
 */
export type P = [number, number];
export interface DoiTuongXuat { kieu: 'diem' | 'duong' | 'vung'; toaDo: P[]; lo?: P[][]; thuocTinh: Record<string, unknown>; lop: string }

export const xuatGeoJson = (ds: readonly DoiTuongXuat[]): string => JSON.stringify({
  type: 'FeatureCollection',
  features: ds.map((d) => ({
    type: 'Feature', properties: { ...d.thuocTinh, lop: d.lop },
    geometry: d.kieu === 'diem' ? { type: 'Point', coordinates: d.toaDo[0] } : d.kieu === 'duong' ? { type: 'LineString', coordinates: d.toaDo } : { type: 'Polygon', coordinates: [[...d.toaDo, d.toaDo[0]], ...(d.lo ?? []).map((l) => [...l, l[0]])] },
  })),
});

/** DXF R12: bảng LỚP + POLYLINE (khép = cờ 1) / POINT; tên lớp chỉ giữ A-Z 0-9 _ - (chuẩn DXF cũ). */
export const xuatDxf = (ds: readonly DoiTuongXuat[]): string => {
  const ten = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9_-]/g, '_').toUpperCase().slice(0, 31) || '0';
  const lop = [...new Set(ds.map((d) => ten(d.lop)))];
  const ra: string[] = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(lop.length)];
  lop.forEach((l, i) => ra.push('0', 'LAYER', '2', l, '70', '0', '62', String((i % 6) + 1), '6', 'CONTINUOUS'));
  ra.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
  const f = (n: number) => n.toFixed(3);
  for (const d of ds) {
    const l = ten(d.lop);
    if (d.kieu === 'diem') { ra.push('0', 'POINT', '8', l, '10', f(d.toaDo[0][0]), '20', f(d.toaDo[0][1]), '30', '0'); continue; }
    for (const vong of [d.toaDo, ...(d.kieu === 'vung' ? d.lo ?? [] : [])]) {
      ra.push('0', 'POLYLINE', '8', l, '66', '1', '70', d.kieu === 'vung' ? '1' : '0');
      for (const [x, y] of vong) ra.push('0', 'VERTEX', '8', l, '10', f(x), '20', f(y), '30', '0');
      ra.push('0', 'SEQEND', '8', l);
    }
  }
  ra.push('0', 'ENDSEC', '0', 'EOF');
  return `${ra.join('\n')}\n`;
};

/**
 * PDF 1.4 một trang cỡ (rộng x cao) điểm in (1 pt = 1/72 inch), ảnh JPEG phủ kín trang. `jpeg` là byte JPEG (DCTDecode), (w, h) cỡ
 * điểm ảnh. THUẦN.
 */
export const taoPdfAnh = (jpeg: Uint8Array, w: number, h: number, trang: [number, number]): Uint8Array => {
  const enc = new TextEncoder();
  const phan: Uint8Array[] = []; const viTri: number[] = []; let co = 0;
  const day = (x: Uint8Array | string) => { const b = typeof x === 'string' ? enc.encode(x) : x; phan.push(b); co += b.length; };
  day('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const obj = (n: number, noiDung: () => void) => { viTri[n] = co; day(`${n} 0 obj\n`); noiDung(); day('\nendobj\n'); };
  const [W, H] = trang;
  const ve = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(1, () => day('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => day('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => day(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { day(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`); day(jpeg); day('\nendstream'); });
  obj(5, () => day(`<< /Length ${ve.length} >>\nstream\n${ve}\nendstream`));
  const xref = co;
  day(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => `${String(viTri[n]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const ra = new Uint8Array(co); let o = 0; for (const p of phan) { ra.set(p, o); o += p.length; }
  return ra;
};
/** Khổ giấy (pt) nằm ngang. */
export const KHO_GIAY: Record<'A4' | 'A3', [number, number]> = { A4: [842, 595], A3: [1191, 842] };
/** Tỉ lệ bản vẽ 1:N cho `metMoiDiemAnh` trên ảnh rộng `rongAnh` in vừa khổ rộng `rongPt` (pt). Làm tròn số đẹp. THUẦN. */
export const tiLeBanVe = (metMoiDiemAnh: number, rongAnh: number, rongPt: number): number => {
  const mTrenGiay = (rongPt / 72) * 0.0254;
  const n = (metMoiDiemAnh * rongAnh) / mTrenGiay;
  const mu = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 2.5, 5, 10].map((k) => k * mu).find((k) => k >= n) ?? n;
};
