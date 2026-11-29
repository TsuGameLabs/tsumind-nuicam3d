/**
 * NHẬP / XUẤT CHUYÊN NGHIỆP của studio (đợt 9 Q19 - W4.3 "Nhập GIS", "Xuất", W4.4 P2 "đường bay camera"). Chỉ trong bản studio, nạp
 * TRỄ khi mở bảng "Nhập / Xuất".
 *   NHẬP: GeoJSON, KML, GPX, Shapefile (.shp + .dbf), DXF - chọn HỆ TỌA ĐỘ (WGS84, UTM 48N, VN-2000 UTM 48N, VN-2000 KTT 104°45'
 *         An Giang) rồi ÁNH XẠ: điểm / đường / vùng (theo LỚP DXF) -> mô hình, đường (cấp), hạ tầng, vùng (kiểu), nhà, bỏ qua.
 *   XUẤT: GeoJSON (WGS84), DXF (UTM 48N, mét), GLB (các lớp đang thấy), ảnh PNG, PDF A4 / A3 có tỉ lệ 1:N + thước + chú giải + mũi
 *         tên Bắc (vẽ trên ảnh), đường bay camera theo khung hình khóa + quay video WebM (MediaRecorder).
 */
import * as THREE from 'three';
import proj4 from 'proj4';
import { docDxf, docGeoJson, docGpx, docKml, docShp, laKinhVi, type DoiTuongGis } from '../loi/nhap-gis';
import { KHO_GIAY, taoPdfAnh, tiLeBanVe, xuatDxf, xuatGeoJson, type DoiTuongXuat } from '../loi/xuat-gis';
import { catmullRom } from '../loi/ha-tang-tuyen';
import { NHAN_HT, type KieuHt } from '../loi/ha-tang-tuyen';
import type { CapDuong, KieuVung, ThaoTac } from '../loi/the-gioi-patch';
import * as TS from './trinh-sua';
import { nut, oChon, oSo, tao } from './dom';

type D = [number, number];
/** VN-2000 (QĐ 05/2007/QĐ-BTNMT): 7 tham số chuyển về WGS84. */
const VN2000 = '+ellps=WGS84 +towgs84=-191.90441429,-39.30318279,-111.45032835,-0.00928836,0.01975479,-0.00427372,0.252906278 +units=m +no_defs';
export const HE_TOA_DO: Record<string, { nhan: string; def: string | null }> = {
  'EPSG:4326': { nhan: 'WGS84 kinh / vĩ độ (GeoJSON, KML, GPX)', def: null },
  'EPSG:32648': { nhan: 'WGS84 / UTM vùng 48N (mét)', def: '+proj=utm +zone=48 +datum=WGS84 +units=m +no_defs' },
  'EPSG:3405': { nhan: 'VN-2000 / UTM vùng 48N', def: `+proj=utm +zone=48 ${VN2000}` },
  'VN2000-AG': { nhan: 'VN-2000 kinh tuyến trục 104°45\' (An Giang, múi 3°)', def: `+proj=tmerc +lat_0=0 +lon_0=104.75 +k=0.9999 +x_0=500000 +y_0=0 ${VN2000}` },
};

export interface NguCanhNhapXuat {
  ds: () => readonly ThaoTac[];
  apLenh: (ds: ThaoTac[]) => void;
  bao: (s: string) => void;
  sangCanh: (lon: number, lat: number) => D;
  sangLonLat: (x: number, z: number) => D;
  gocUtm: { e: number; n: number };
  duongHien: () => Array<{ id: string; d: { cap: string; rong: number; ten: string | null; diem: D[]; mat?: string } }>;
  nhaHien: () => Array<{ id: string; n: { vong: D[]; cao?: number; loai?: string } }>;
  diaDanh: () => Array<{ ma: string; ten: string; loai: string; viDo: number; kinhDo: number }>;
  ve: THREE.WebGLRenderer; may: THREE.PerspectiveCamera; canh: THREE.Scene; dk: { target: THREE.Vector3; update: () => void };
  nhom: () => Array<{ ten: string; o: THREE.Object3D | null }>;
  metMoiDiemAnh: () => number;
  phuongVi: () => number;
  MAU: { duong: string; nha: string; vung: Record<string, string>; haTang: string };
  NHAN_VUNG: Record<string, string>;
  NHAN_CAP: Record<string, string>;
}

const taiVe = (ten: string, du: BlobPart, loai: string) => { const a = tao('a', { href: URL.createObjectURL(new Blob([du], { type: loai })), download: ten }); document.body.append(a); a.click(); a.remove(); };
const ngayGio = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

export const taoNhapXuat = (ng: NguCanhNhapXuat) => {
  // ================================================================ NHẬP
  let dsNhap: DoiTuongGis[] = [];
  let heToaDo = 'EPSG:4326';
  /** Ánh xạ theo LỚP (DXF) hoặc theo kiểu hình (các tệp khác: lớp = "(diem)", "(duong)", "(vung)"). */
  const anhXa = new Map<string, string>();
  const lopCua = (d: DoiTuongGis) => d.lop ?? `(${d.kieu})`;
  const sangCanhP = (p: D): D => {
    if (heToaDo === 'EPSG:4326') return ng.sangCanh(p[0], p[1]);
    const def = HE_TOA_DO[heToaDo]?.def;
    const [lon, lat] = def ? proj4(def, 'EPSG:4326', p) as D : p;
    return ng.sangCanh(lon, lat);
  };
  const docTep = async (tep: File[]): Promise<DoiTuongGis[]> => {
    const ten = (d: string) => tep.find((f) => f.name.toLowerCase().endsWith(d));
    const shp = ten('.shp');
    if (shp) {
      const dbf = ten('.dbf');
      const prj = ten('.prj');
      if (prj) { const t = await prj.text(); heToaDo = /VN.?2000/i.test(t) ? (/104_45|104\.75/.test(t) ? 'VN2000-AG' : 'EPSG:3405') : /UTM_Zone_48N|UTM zone 48N/i.test(t) ? 'EPSG:32648' : /GEOGCS/.test(t) && !/PROJCS/.test(t) ? 'EPSG:4326' : heToaDo; }
      return docShp(new Uint8Array(await shp.arrayBuffer()), dbf ? new Uint8Array(await dbf.arrayBuffer()) : undefined);
    }
    const f = tep[0];
    if (!f) return [];
    const chu = await f.text();
    const d = f.name.toLowerCase();
    if (d.endsWith('.kml')) { heToaDo = 'EPSG:4326'; return docKml(chu); }
    if (d.endsWith('.gpx')) { heToaDo = 'EPSG:4326'; return docGpx(chu); }
    if (d.endsWith('.dxf')) { const r = docDxf(chu); if (laKinhVi(r)) heToaDo = 'EPSG:4326'; else if (heToaDo === 'EPSG:4326') heToaDo = 'VN2000-AG'; return r; }
    const g = docGeoJson(JSON.parse(chu));
    heToaDo = g.crs && HE_TOA_DO[g.crs] ? g.crs : laKinhVi(g.ds) ? 'EPSG:4326' : 'EPSG:32648';
    return g.ds;
  };
  const LUA_CHON: Record<DoiTuongGis['kieu'], Record<string, string>> = {
    diem: { 'bo-qua': 'Bỏ qua', 'mo:xoai': 'Mô hình: cây xoài', 'mo:dua': 'Mô hình: cây dừa', 'bien:nguy-hiem': 'Biển báo nguy hiểm' },
    duong: { 'bo-qua': 'Bỏ qua', ...Object.fromEntries(Object.entries(ng.NHAN_CAP).filter(([k]) => k !== 'track').map(([k, v]) => [`duong:${k}`, `Đường: ${v}`])), ...Object.fromEntries(Object.entries(NHAN_HT).map(([k, v]) => [`ht:${k}`, `Hạ tầng: ${v}`])) },
    vung: { 'bo-qua': 'Bỏ qua', 'nha:6': 'Nhà (cao 6 m)', 'nha:z': 'Nhà (cao = cao độ của mặt 3DFACE)', ...Object.fromEntries(Object.entries(ng.NHAN_VUNG).map(([k, v]) => [`vung:${k}`, `Vùng: ${v}`])) },
  };
  const macDinh = (d: DoiTuongGis): string => {
    const t = d.thuocTinh;
    if (d.kieu === 'diem') return 'bo-qua';
    if (d.kieu === 'duong') { const h = String(t.highway ?? t.cap ?? ''); return h && `duong:${h}` in LUA_CHON.duong ? `duong:${h}` : t.waterway ? 'ht:muong' : 'duong:residential'; }
    return t.building ? 'nha:6' : t.landuse === 'farmland' || t.loai === 'ruong' ? 'vung:ruong-lua' : 'vung:khu-dan-cu';
  };
  /** Đổi đối tượng đã đọc thành thao tác studio theo ánh xạ. Trả danh sách mới + số đã thêm / bỏ qua. */
  const apNhap = (): { them: number; bo: number } => {
    let ds = [...ng.ds()]; let them = 0; let bo = 0;
    const r1 = (v: D[]) => v.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as D);
    for (const d of dsNhap.slice(0, 5000)) {
      const k = anhXa.get(lopCua(d)) ?? macDinh(d);
      const toa = r1(d.toaDo.map(sangCanhP));
      const ten = typeof d.thuocTinh.ten === 'string' ? d.thuocTinh.ten : typeof d.thuocTinh.name === 'string' ? d.thuocTinh.name : typeof d.thuocTinh.Name === 'string' ? d.thuocTinh.Name : null;
      const [loai, gt] = k.split(':');
      if (loai === 'bo-qua') { bo += 1; continue; }
      if (loai === 'mo' && d.kieu === 'diem') { ds = TS.themMoHinh(ds, gt, toa[0][0], toa[0][1]).ds; them += 1; }
      else if (loai === 'bien' && d.kieu === 'diem') { ds = TS.themBienBao(ds, gt as never, toa[0][0], toa[0][1], 0); them += 1; }
      else if (loai === 'duong' && toa.length >= 2) { ds = TS.themDuongMoi(ds, toa, gt as CapDuong, ten).ds; them += 1; }
      else if (loai === 'ht' && toa.length >= 2) { const r = TS.themHaTang(ds, gt as KieuHt, toa); ds = r.ds; if (ten) ds = TS.suaThuocTinh(ds, r.id, { ten }); them += 1; }
      else if (loai === 'vung' && toa.length >= 3) { ds = TS.themVung(ds, gt as KieuVung, toa); const lo = (d.lo ?? []).map((l) => r1(l.map(sangCanhP))).filter((l) => l.length >= 3); if (lo.length || ten) ds = TS.suaThuocTinh(ds, ds[ds.length - 1].id, { ...(lo.length ? { lo } : {}), ...(ten ? { ten } : {}) }); them += 1; }
      // E4: `nha:z` lấy chiều cao từ cao độ của mặt 3DFACE (`thuocTinh.z` do `docDxf` tính) - nhập mái nhà từ bản vẽ CAD.
      else if (loai === 'nha' && toa.length >= 3) { ds = TS.themNhaMoi(ds, toa, (gt === 'z' ? Number(d.thuocTinh.z) : Number(gt)) || 6, 'nha').ds; them += 1; }
      else bo += 1;
    }
    ng.apLenh(ds);
    return { them, bo };
  };
  const khoiNhap = (veLai: () => void): HTMLElement => {
    const chon = tao('input', { type: 'file', multiple: true, accept: '.geojson,.json,.kml,.gpx,.shp,.dbf,.prj,.dxf' });
    const ketQua = tao('div', {});
    chon.addEventListener('change', async () => {
      try { dsNhap = await docTep([...(chon.files ?? [])]); anhXa.clear(); veLai(); }
      catch (e) { ng.bao((e as Error).message || 'Không đọc được tệp.'); }
    });
    const lop = [...new Set(dsNhap.map(lopCua))];
    if (dsNhap.length) {
      const dem = (k: string) => dsNhap.filter((d) => d.kieu === k).length;
      ketQua.append(
        tao('p', { lop: 'tam', textContent: `Đọc được ${dsNhap.length} đối tượng: ${dem('diem')} điểm, ${dem('duong')} đường, ${dem('vung')} vùng${dsNhap.length > 5000 ? ' (chỉ nhập 5.000 đầu)' : ''}.` }),
        oChon('Hệ tọa độ của tệp', heToaDo, Object.fromEntries(Object.entries(HE_TOA_DO).map(([k, v]) => [k, v.nhan])) as Record<string, string>, (v) => { heToaDo = v; }),
        tao('h3', { textContent: 'Ánh xạ sang đối tượng studio' }),
        ...lop.map((l) => { const mau = dsNhap.find((d) => lopCua(d) === l)!; return oChon(`${l} (${dsNhap.filter((d) => lopCua(d) === l).length})`, anhXa.get(l) ?? macDinh(mau), LUA_CHON[mau.kieu], (v) => anhXa.set(l, v)); }),
        tao('div', { lop: 'hang' }, nut('Nhập vào bản nháp', () => { const r = apNhap(); ng.bao(`Đã nhập ${r.them} đối tượng (bỏ qua ${r.bo}) - một bước hoàn tác.`); dsNhap = []; veLai(); }, 'chinh'), nut('Hủy', () => { dsNhap = []; veLai(); })),
      );
    }
    return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Nhập dữ liệu bản đồ' }),
      tao('label', {}, 'GeoJSON, KML, GPX, Shapefile (.shp + .dbf + .prj), DXF', chon),
      tao('p', { lop: 'tam', textContent: 'DXF đọc LINE, LWPOLYLINE, POLYLINE, POINT, 3DFACE (mặt mang cao độ) và INSERT (bung block theo điểm chèn / tỉ lệ / góc xoay). AutoCAD (DWG): lưu thành DXF rồi nhập. SketchUp (SKP): xuất DAE hoặc GLB rồi nhập ở "Nhập mô hình...". GPKG: xuất GeoJSON từ QGIS. Tọa độ VN-2000 chuyển bằng 7 tham số chuẩn.' }),
      ketQua);
  };

  // ================================================================ XUẤT
  const dsXuat = (): DoiTuongXuat[] => {
    const ra: DoiTuongXuat[] = [];
    for (const x of ng.duongHien()) ra.push({ kieu: 'duong', toaDo: x.d.diem, thuocTinh: { ma: x.id, cap: x.d.cap, rong: x.d.rong, ten: x.d.ten, mat: x.d.mat ?? null }, lop: `duong-${x.d.cap}` });
    for (const x of ng.nhaHien()) ra.push({ kieu: 'vung', toaDo: x.n.vong, thuocTinh: { ma: x.id, cao: x.n.cao ?? null }, lop: 'nha' });
    for (const t of ng.ds()) {
      if (t.loai === 'vung') ra.push({ kieu: 'vung', toaDo: t.vong, lo: t.lo, thuocTinh: { ma: t.id, kieu: t.kieu, ten: (t as { ten?: string }).ten ?? null }, lop: `vung-${t.kieu}` });
      else if (t.loai === 'ha-tang') ra.push({ kieu: t.kieu === 'song' ? 'duong' : 'duong', toaDo: t.diem, thuocTinh: { ma: t.id, kieu: t.kieu, rong: t.rong ?? null, ten: t.ten ?? null }, lop: `ha-tang-${t.kieu}` });
      else if (t.loai === 'them') ra.push({ kieu: 'diem', toaDo: [[t.x, t.z]], thuocTinh: { ma: t.id, mo: t.mo }, lop: 'mo-hinh' });
      else if (t.loai === 'bien-bao') ra.push({ kieu: 'diem', toaDo: [[t.x, t.z]], thuocTinh: { ma: t.id, kieu: t.kieu }, lop: 'bien-bao' });
    }
    for (const g of ng.diaDanh()) { const [x, z] = ng.sangCanh(g.kinhDo, g.viDo); ra.push({ kieu: 'diem', toaDo: [[x, z]], thuocTinh: { ma: g.ma, ten: g.ten, loai: g.loai }, lop: `dia-danh-${g.loai}` }); }
    return ra;
  };
  const doi = (ds: DoiTuongXuat[], f: (p: D) => D): DoiTuongXuat[] => ds.map((d) => ({ ...d, toaDo: d.toaDo.map(f), lo: d.lo?.map((l) => l.map(f)) }));
  const xuatGeo = () => { taiVe(`ban-do-xa-nui-cam-${ngayGio()}.geojson`, xuatGeoJson(doi(dsXuat(), ([x, z]) => ng.sangLonLat(x, z).map((v) => Math.round(v * 1e7) / 1e7) as D)), 'application/geo+json'); ng.bao('Đã xuất GeoJSON (WGS84).'); };
  const xuatCad = () => { taiVe(`ban-do-xa-nui-cam-${ngayGio()}.dxf`, xuatDxf(doi(dsXuat(), ([x, z]) => [x + ng.gocUtm.e, ng.gocUtm.n - z])), 'application/dxf'); ng.bao('Đã xuất DXF (UTM vùng 48N WGS84, mét; lớp theo loại đối tượng).'); };
  const xuatGlb = async () => {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const g = new THREE.Group(); g.name = 'xa-nui-cam';
    for (const n of ng.nhom()) if (n.o && n.o.visible) { const c = n.o.clone(true); c.name = n.ten; const vien: import('three').Object3D[] = []; c.traverse((x) => { if (x.userData.vienChon) vien.push(x); }); for (const x of vien) x.removeFromParent(); g.add(c); }
    const b = await new GLTFExporter().parseAsync(g, { binary: true, onlyVisible: true }) as ArrayBuffer;
    taiVe(`ban-do-xa-nui-cam-${ngayGio()}.glb`, b, 'model/gltf-binary');
    ng.bao(`Đã xuất GLB (${(b.byteLength / 1048576).toFixed(1)} MB, hệ tọa độ cảnh: mét, Y lên).`);
  };
  const chupAnh = async (loai: 'image/png' | 'image/jpeg'): Promise<HTMLCanvasElement> => {
    ng.ve.render(ng.canh, ng.may);
    const c = document.createElement('canvas'); c.width = ng.ve.domElement.width; c.height = ng.ve.domElement.height;
    c.getContext('2d')!.drawImage(ng.ve.domElement, 0, 0);
    void loai;
    return c;
  };
  const xuatAnh = async () => { const c = await chupAnh('image/png'); c.toBlob((b) => { if (b) taiVe(`anh-ban-do-${ngayGio()}.png`, b, 'image/png'); }, 'image/png'); };
  /** PDF: khung bản đồ + tiêu đề + tỉ lệ 1:N + thước + chú giải + mũi tên Bắc + nguồn, vẽ trên canvas rồi nhúng JPEG. */
  const xuatPdf = async (kho: 'A4' | 'A3', tieuDe: string) => {
    const anh = await chupAnh('image/jpeg');
    const [W, H] = KHO_GIAY[kho]; const k = 2.4;
    const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    const le = 18 * k; const chuGiaiW = 150 * k; const tieuDeH = 34 * k;
    const [bx, by, bw, bh] = [le, le + tieuDeH, c.width - 2 * le - chuGiaiW, c.height - 2 * le - tieuDeH];
    const s = Math.min(bw / anh.width, bh / anh.height);
    const [dw, dh] = [anh.width * s, anh.height * s];
    g.drawImage(anh, bx, by, dw, dh);
    g.strokeStyle = '#111827'; g.lineWidth = 1.5; g.strokeRect(bx, by, dw, dh);
    g.fillStyle = '#111827'; g.font = `700 ${16 * k}px system-ui, sans-serif`; g.fillText(tieuDe, le, le + 20 * k);
    g.font = `${8 * k}px system-ui, sans-serif`; g.fillText(`Xuất từ World Editor xã Núi Cấm · ${new Date().toLocaleString('vi-VN')}`, le, le + 31 * k);
    // Tỉ lệ: mét / điểm ảnh của khung nhìn -> trên giấy.
    const mPx = ng.metMoiDiemAnh() / s * (anh.width / ng.ve.domElement.clientWidth);
    const rongPt = (dw / c.width) * W;
    const n = Math.round(tiLeBanVe(ng.metMoiDiemAnh(), ng.ve.domElement.clientWidth, rongPt));
    const xC = bx + dw + 12 * k;
    g.font = `700 ${10 * k}px system-ui, sans-serif`; g.fillText(`Tỉ lệ ~ 1:${n.toLocaleString('vi-VN')}`, xC, by + 12 * k);
    const dep = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((m) => m / mPx > 60 * k) ?? 5000;
    g.fillRect(xC, by + 20 * k, dep / mPx, 4 * k); g.font = `${8 * k}px system-ui, sans-serif`; g.fillText(dep >= 1000 ? `${dep / 1000} km` : `${dep} m`, xC, by + 34 * k);
    // Mũi tên Bắc theo phương vị camera.
    g.save(); g.translate(xC + 20 * k, by + 62 * k); g.rotate(-ng.phuongVi()); g.beginPath(); g.moveTo(0, -14 * k); g.lineTo(-6 * k, 8 * k); g.lineTo(0, 3 * k); g.lineTo(6 * k, 8 * k); g.closePath(); g.fill(); g.restore();
    g.fillText('B', xC + 17 * k, by + 86 * k);
    // Chú giải.
    let y = by + 104 * k;
    g.font = `700 ${9 * k}px system-ui, sans-serif`; g.fillText('Chú giải', xC, y); y += 12 * k;
    g.font = `${8 * k}px system-ui, sans-serif`;
    const dong = (mau: string, chu: string, kieu: 'net' | 'o') => { g.fillStyle = mau; g.strokeStyle = mau; if (kieu === 'net') { g.lineWidth = 3 * k; g.beginPath(); g.moveTo(xC, y - 3 * k); g.lineTo(xC + 16 * k, y - 3 * k); g.stroke(); } else g.fillRect(xC, y - 7 * k, 16 * k, 8 * k); g.fillStyle = '#111827'; g.fillText(chu, xC + 22 * k, y); y += 12 * k; };
    dong(ng.MAU.duong, 'Đường', 'net'); dong(ng.MAU.nha, 'Nhà / công trình', 'o'); dong(ng.MAU.haTang, 'Hạ tầng (cầu, mương...)', 'net');
    for (const [kv, nhan] of Object.entries(ng.NHAN_VUNG)) if (ng.ds().some((t) => t.loai === 'vung' && t.kieu === kv)) dong(ng.MAU.vung[kv] ?? '#888', nhan, 'o');
    g.fillStyle = '#6b7280'; g.font = `${7 * k}px system-ui, sans-serif`;
    g.fillText('Nền: ảnh Copernicus Sentinel-2 / dữ liệu OpenStreetMap (ODbL). Ranh giới TẠM, chưa duyệt.', le, c.height - le / 2);
    const jpeg = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
    if (!jpeg) { ng.bao('Không tạo được ảnh bản vẽ.'); return; }
    taiVe(`ban-ve-${kho}-${ngayGio()}.pdf`, taoPdfAnh(new Uint8Array(await jpeg.arrayBuffer()), c.width, c.height, [W, H]), 'application/pdf');
    ng.bao(`Đã xuất PDF ${kho} tỉ lệ ~1:${n.toLocaleString('vi-VN')} (nên chuyển 2D - phím D - trước khi in).`);
  };

  // ================================================================ ĐƯỜNG BAY CAMERA (W4.4 P2)
  const khung: Array<{ m: THREE.Vector3; t: THREE.Vector3 }> = [];
  let dangChay = 0;
  const bay = (giay: number, quay: boolean) => {
    if (khung.length < 2) { ng.bao('Cần ít nhất 2 khung hình khóa.'); return; }
    const mDs = catmullRom(khung.map((k) => [k.m.x, k.m.z] as D), 12); const tDs = catmullRom(khung.map((k) => [k.t.x, k.t.z] as D), 12);
    const yM = (u: number) => { const f = u * (khung.length - 1); const i = Math.min(khung.length - 2, Math.floor(f)); return khung[i].m.y + (khung[i + 1].m.y - khung[i].m.y) * (f - i); };
    const yT = (u: number) => { const f = u * (khung.length - 1); const i = Math.min(khung.length - 2, Math.floor(f)); return khung[i].t.y + (khung[i + 1].t.y - khung[i].t.y) * (f - i); };
    let ghi: MediaRecorder | null = null; const manh: Blob[] = [];
    if (quay && 'MediaRecorder' in window) {
      ghi = new MediaRecorder(ng.ve.domElement.captureStream(30), { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
      ghi.ondataavailable = (e) => { if (e.data.size) manh.push(e.data); };
      ghi.onstop = () => { taiVe(`duong-bay-${ngayGio()}.webm`, new Blob(manh, { type: 'video/webm' }), 'video/webm'); ng.bao('Đã quay xong video đường bay.'); };
      ghi.start();
    }
    const bd = performance.now(); const ma = ++dangChay;
    const buoc = () => {
      if (ma !== dangChay) return;
      const u = Math.min(1, (performance.now() - bd) / (giay * 1000));
      const i = Math.min(mDs.length - 1, Math.round(u * (mDs.length - 1)));
      ng.may.position.set(mDs[i][0], yM(u), mDs[i][1]); ng.dk.target.set(tDs[i][0], yT(u), tDs[i][1]); ng.dk.update();
      if (u < 1) requestAnimationFrame(buoc); else ghi?.stop();
    };
    requestAnimationFrame(buoc);
  };
  const khoiBay = (veLai: () => void): HTMLElement => {
    const o = { giay: 12 };
    return tao('div', { lop: 'o' }, tao('h3', { textContent: `Đường bay camera (${khung.length} khung hình khóa)` }),
      tao('div', { lop: 'hang' },
        nut('Thêm khung hình hiện tại', () => { khung.push({ m: ng.may.position.clone(), t: ng.dk.target.clone() }); veLai(); }, 'nho'),
        khung.length ? nut('Xóa các khung', () => { khung.length = 0; veLai(); }, 'nho nguy') : ''),
      oSo('Thời lượng (giây)', o.giay, (v) => { o.giay = Math.max(2, Math.min(300, v)); }, { min: 2, max: 300, buoc: 1 }),
      tao('div', { lop: 'hang' }, nut('Xem trước', () => bay(o.giay, false)), nut('Quay video (WebM)', () => bay(o.giay, true), 'chinh'), nut('Dừng', () => { dangChay += 1; })),
      tao('p', { lop: 'tam', textContent: 'Đặt góc nhìn, bấm "Thêm khung hình hiện tại", đổi góc, thêm tiếp... Đường bay cong mượt qua các khung (spline).' }));
  };

  const bang = (veLai: () => void, veToanBo: (b: boolean) => void): Array<Node | string> => [
    khoiNhap(veLai),
    tao('div', { lop: 'o' }, tao('h3', { textContent: 'Xuất' }),
      tao('div', { lop: 'hang' }, nut('GeoJSON (WGS84)', xuatGeo), nut('DXF (UTM 48N)', xuatCad), nut('GLB (lớp đang thấy)', () => void xuatGlb()), nut('Ảnh PNG', () => void xuatAnh())),
      tao('div', { lop: 'hang' }, nut('PDF A4 có tỉ lệ', () => void xuatPdf('A4', 'Bản đồ xã Núi Cấm')), nut('PDF A3 có tỉ lệ', () => void xuatPdf('A3', 'Bản đồ xã Núi Cấm'))),
      tao('p', { lop: 'tam', textContent: 'GeoJSON / DXF gồm đường, nhà, vùng, hạ tầng, mô hình đặt thêm, biển báo, địa danh. PDF in đúng khung nhìn hiện tại - nên chuyển 2D trước.' })),
    khoiBay(veLai),
    (() => { const i = tao('input', { type: 'checkbox' }); i.addEventListener('change', () => veToanBo(i.checked)); return tao('label', { lop: 'tich' }, i, 'Ẩn toàn bộ giao diện (chụp / quay sạch) - Esc để hiện lại'); })(),
  ];
  return { bang, dsXuat, apNhap, docTep, datNhap: (d: DoiTuongGis[], he: string) => { dsNhap = d; heToaDo = he; } };
};
