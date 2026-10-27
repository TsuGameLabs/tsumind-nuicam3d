/** LỚP PHỦ: vùng, ranh giới, lưới ô, nét địa hình, chọn, vẽ, ghim, mô hình. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { dungHaTang, type KieuHt } from '../loi/ha-tang-tuyen';
import * as THREE from 'three';
import { type ThaoTac } from '../loi/the-gioi-patch';
import { lay } from '../tai-nguyen/quan-ly';
import { dungLopRai } from '../the-gioi/rai';
import { docTai } from '../loi/dia-hinh';
import { dungLopCongTrinhTs } from '../the-gioi/cong-trinh-ts';
import { dungLopSonDat } from '../the-gioi/son-dat';
import { trongDaGiac, type Diem } from '../loi/kiem-the-gioi';
import { MAU_VUNG } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiLopPhu = (nc: NguCanh) => {
  // ================================================================ lớp phủ (vùng, ranh giới, lưới ô, nét địa hình, chọn, vẽ, ghim, mô hình)
  const nhomVung = new THREE.Group(); const nhomRanh = new THREE.Group(); const nhomLuoi = new THREE.Group(); const nhomNet = new THREE.Group();
  const nhomChon = new THREE.Group(); const nhomVe = new THREE.Group(); const nhomGhim = new THREE.Group(); const nhomThem = new THREE.Group();
  nc.canh.add(nhomVung, nhomRanh, nhomLuoi, nhomNet, nhomChon, nhomVe, nhomGhim, nhomThem);
  const huy = (g: THREE.Group) => { for (const o of [...g.children]) { g.remove(o); o.traverse((x) => { (x as THREE.Mesh).geometry?.dispose(); }); } };
  const net = (v: readonly Diem[], mau: string, khep: boolean, nang = 1.5) => {
    const g = new THREE.BufferGeometry().setFromPoints(v.map(([x, z]) => new THREE.Vector3(x, nc.cao(x, z) + nang, z)));
    const m = new THREE.LineBasicMaterial({ color: mau, depthTest: false, transparent: true });
    const l = khep ? new THREE.LineLoop(g, m) : new THREE.Line(g, m);
    l.renderOrder = 10;
    return l;
  };
  const veVung = () => {
    huy(nhomVung);
    for (const t of nc.ds) if (t.loai === 'vung') { nhomVung.add(net(t.vong, MAU_VUNG[t.kieu], true)); for (const l of t.lo ?? []) nhomVung.add(net(l, MAU_VUNG[t.kieu], true, 1.5)); }
    nhomVung.visible = nc.lop.vung;
  };
  if (nc.ranh) for (const v of nc.ranh.vong) nhomRanh.add(net(v, '#fde047', true, 3));
  const veLuoi = () => {
    huy(nhomLuoi);
    if (!nc.lop.luoi) return;
    const x0 = nc.mt.x0; const z0 = nc.mt.z0; const x1 = nc.mt.x0 + (nc.mt.cot - 1) * nc.mt.buoc; const z1 = nc.mt.z0 + (nc.mt.hang - 1) * nc.mt.buoc;
    const y = nc.mt.caoMax + 5;
    const p: THREE.Vector3[] = [];
    for (let x = Math.ceil(x0 / 256) * 256; x <= x1; x += 256) p.push(new THREE.Vector3(x, y, z0), new THREE.Vector3(x, y, z1));
    for (let z = Math.ceil(z0 / 256) * 256; z <= z1; z += 256) p.push(new THREE.Vector3(x0, y, z), new THREE.Vector3(x1, y, z));
    nhomLuoi.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.35, depthTest: false })));
  };
  const veNetDat = () => {
    huy(nhomNet);
    for (const t of nc.ds) if (t.loai === 'do-cao') {
      const v: Diem[] = Array.from({ length: 32 }, (_, i) => [t.x + Math.cos((i / 32) * Math.PI * 2) * t.banKinh, t.z + Math.sin((i / 32) * Math.PI * 2) * t.banKinh]);
      nhomNet.add(net(v, t.doi >= 0 ? '#f97316' : '#0ea5e9', true, 2));
    }
    nhomNet.visible = nc.lop.net;
  };
  // Đợt 9 Q11: HẠ TẦNG theo tuyến (dựng đúng hình như trò chơi - cùng hàm thuần) + HƯ HỎNG (vòng cam) + viền hồ OSM.
  const nhomHt = new THREE.Group();
  nc.canh.add(nhomHt);
  const MAU_HT: Record<KieuHt, string> = { 'cau-be-tong': '#e5e7eb', 'cau-sat': '#f87171', cong: '#a8a29e', 'bo-dat': '#a16207', 'duong-ruong': '#d97706', ranh: '#9ca3af', muong: '#38bdf8', song: '#0284c7', 'day-dien': '#fde047', 'ranh-gioi': '#f43f5e', 'pin-mat-troi': '#1e3a8a' };
  const veHaTang = () => {
    huy(nhomHt);
    const c = new THREE.Color();
    for (const t of nc.ds) {
      if (t.loai === 'ha-tang') {
        const h = dungHaTang(t, nc.cao);
        if (h.vt.length) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(h.vt, 3));
          g.setAttribute('color', new THREE.Float32BufferAttribute(h.mau.map((v, i, a) => (i % 3 === 0 ? (c.setRGB(a[i], a[i + 1], a[i + 2], THREE.SRGBColorSpace), c.r) : i % 3 === 1 ? c.g : c.b)), 3));
          g.computeVertexNormals();
          nhomHt.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
        }
        if (h.nuoc.length) {
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.nuoc, 3));
          nhomHt.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2b6f73', transparent: true, opacity: 0.8, side: THREE.DoubleSide })));
        }
        if (h.day.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.day, 3)); nhomHt.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#1f2937' }))); }
        nhomHt.add(net(t.diem, MAU_HT[t.kieu], false, t.kieu === 'song' ? 3 : 2));
      } else if (t.loai === 'hu-hong') {
        nhomHt.add(net(Array.from({ length: 16 }, (_, i): Diem => [t.x + Math.cos((i / 16) * Math.PI * 2) * Math.max(1, t.r), t.z + Math.sin((i / 16) * Math.PI * 2) * Math.max(1, t.r)]), '#fb923c', true, 3));
      }
    }
    if (nc.lop.nuoc) for (const h of nc.dlHo.ho) nhomHt.add(net(h.vong, nc.ds.some((t) => t.loai === 'sua-ho' && t.id === `ho:${h.osm}`) ? '#22d3ee' : '#38bdf8', true, 1.5));
    nhomHt.visible = nc.lop.haTang;
  };
  // Đợt 9 Q13: CÔNG TRÌNH THAM SỐ - dựng đúng như trò chơi (cùng hàm); "xem tới tầng" cắt bỏ tầng trên + mái của công trình đó.
  const nhomCtts = new THREE.Group();
  nc.canh.add(nhomCtts);
  const xemTang = new Map<string, number>();
  const veCtts = () => {
    huy(nhomCtts);
    const dsCt = nc.ds.filter((t): t is Extract<ThaoTac, { loai: 'cong-trinh-ts' }> => t.loai === 'cong-trinh-ts');
    if (!dsCt.length) { nc.canhBaoCtts = new Map(); nc.vienCtts = new Map(); return; }
    const l = dungLopCongTrinhTs(dsCt, nc.cao, (id) => xemTang.get(id));
    nhomCtts.add(...l.nhom.children);
    nc.canhBaoCtts = l.canhBao;
    nc.vienCtts = new Map(dsCt.map((t, i) => [t.id, l.vien[i]]));
    nhomCtts.visible = nc.lop.nha;
  };
  // Đợt 9 Q17: lớp RẢI (cùng hàm với trò chơi, instancing) + đường đo.
  const nhomRai = new THREE.Group(); nc.canh.add(nhomRai);
  let khoaRai = '';
  const veRai = () => {
    const dsR = nc.ds.filter((t): t is Extract<ThaoTac, { loai: 'rai' }> => t.loai === 'rai');
    const k = JSON.stringify(dsR) + nc.khoaDat;
    if (k === khoaRai) return;
    khoaRai = k;
    const tren = new Set<THREE.Object3D>(nhomRai.children); for (const o of tren) nhomRai.remove(o);
    if (!dsR.length) return;
    const nhaV = nc.nhaHien.map((x) => x.n.vong);
    void dungLopRai(dsR, { caoMat: nc.cao, docTai: (x, z) => docTai(nc.d, x, z), trenDuong: (x, z) => nc.chiMuc.tren(x, z, 1.5), ganNha: (x, z) => nhaV.some((v) => trongDaGiac(x, z, v)) }, (ma) => lay(ma)).then((l) => { if (khoaRai === k) nhomRai.add(l.nhom); });
  };
  const nhomDo = new THREE.Group(); nc.canh.add(nhomDo);
  const veDo = () => {
    huy(nhomDo);
    if (!nc.diemDo.length) return;
    if (nc.diemDo.length >= 2) nhomDo.add(net(nc.diemDo, '#facc15', nc.khepDo && nc.diemDo.length >= 3, 2.5));
    const pd = new THREE.Points(new THREE.BufferGeometry().setFromPoints(nc.diemDo.map(([x, z]) => new THREE.Vector3(x, nc.cao(x, z) + 2, z))), new THREE.PointsMaterial({ size: 8, sizeAttenuation: false, color: '#facc15', depthTest: false }));
    pd.renderOrder = 30; nhomDo.add(pd);
  };
  // Đợt 9 Q14: lớp SƠN MẶT ĐẤT (cùng hàm với trò chơi).
  const nhomSon = new THREE.Group();
  nc.canh.add(nhomSon);
  let khoaSon = '';
  const veSon = () => {
    const dsS = nc.ds.filter((t): t is Extract<ThaoTac, { loai: 'son-dat' }> => t.loai === 'son-dat');
    const k = JSON.stringify(dsS) + nc.khoaDat;
    if (k === khoaSon) return;
    khoaSon = k;
    huy(nhomSon);
    if (dsS.length) nhomSon.add(dungLopSonDat(dsS, nc.cao));
  };
  // Đợt 9 Q10 (Z11): biển báo đặt - vòng đỏ 1,5 m + vạch chỉ hướng mặt biển.
  const nhomBien = new THREE.Group();
  nc.canh.add(nhomBien);
  const veBienBao = () => {
    huy(nhomBien);
    for (const t of nc.ds) if (t.loai === 'bien-bao') {
      nhomBien.add(net(Array.from({ length: 16 }, (_, i): Diem => [t.x + Math.cos((i / 16) * Math.PI * 2) * 1.5, t.z + Math.sin((i / 16) * Math.PI * 2) * 1.5]), '#ef4444', true, 3));
      nhomBien.add(net([[t.x, t.z], [t.x + Math.sin(t.huong) * 3, t.z + Math.cos(t.huong) * 3]], '#fde047', false, 3));
    }
  };
  return { nhomVung, nhomNet, nhomRanh, nhomVe, nhomThem, nhomGhim, nhomChon, huy, net, veVung, veLuoi, veNetDat, nhomHt, MAU_HT, veHaTang, nhomCtts, xemTang, veCtts, nhomRai, veRai, veDo, veSon, veBienBao };
};
