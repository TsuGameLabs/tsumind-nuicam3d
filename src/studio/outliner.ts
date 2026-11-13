/** KHÓA / ẨN / CÔ LẬP + OUTLINER (đợt 9 Q16): chỉ ở studio, nhớ trên máy - không vào gói thế giới. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { type SuaDuong } from '../loi/the-gioi-patch';
import { type Duong } from '../the-gioi/duong-nha';
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import * as GT from '../loi/gan-toa';
import { type Diem } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import { tao } from './dom';
import { kho, MAU_VUNG, type Chon } from './chung';
import type { NguCanh } from './ngu-canh';
import { luoiVachKe, SO_DIEM_VK } from '../loi/vach-ke-mat';

export const khoiOutliner = (nc: NguCanh) => {
  // ---- Đợt 9 Q16 (W4.3 khóa / ẩn / cô lập; Outliner): chỉ ở studio, nhớ trên máy - không vào gói thế giới.
  const docBo = (k: string) => { try { return new Set<string>(JSON.parse(kho?.getItem(k) ?? '[]') as string[]); } catch { return new Set<string>(); } };
  const anDT = docBo('ban-do-3d.studio-an'); const khoaDT = docBo('ban-do-3d.studio-khoa'); const anLoai = docBo('ban-do-3d.studio-an-loai');
  const luuBo = () => { try { kho?.setItem('ban-do-3d.studio-an', JSON.stringify([...anDT])); kho?.setItem('ban-do-3d.studio-khoa', JSON.stringify([...khoaDT])); kho?.setItem('ban-do-3d.studio-an-loai', JSON.stringify([...anLoai])); } catch { /* riêng tư */ } };
  const laTuyen = (c: Chon): boolean => Boolean(c) && (c!.kieu === 'duong-sinh' || (c!.kieu === 'tao' && nc.opCua(c!.id)?.loai === 'them-duong'));
  const thongTinTuyen = (c: Chon) => {
    if (!c) return null;
    if (c.kieu === 'duong-sinh') {
      const x = nc.duongHien.find((q) => q.id === c.id);
      if (!x) return null;
      const { cap, rong, ten, diem, ...con } = x.d as Duong & SuaDuong;
      return { id: c.id, moi: false, cap, rong, ten, diem, thuocTinh: Object.fromEntries(Object.entries(con).filter(([k]) => ['mat', 'matNen', 'tocDo', 'tocMin', 'motChieu', 'viaHe', 'ranh', 'sauRanh', 'cachCong', 'phanCach', 'cotDoc', 'vachKe', 'gachHe', 'gachHeDoan'].includes(k))) };
    }
    const t = nc.opCua(c.id);
    if (t?.loai !== 'them-duong') return null;
    const { loai: _l, id: _i, cap, rong, ten, diem, ...con } = t;
    return { id: c.id, moi: true, cap, rong, ten, diem, thuocTinh: con as Record<string, unknown> };
  };
  const veChon = () => {
    nc.huy(nc.nhomChon);
    const ve1 = (v: readonly Diem[], khep: boolean) => nc.nhomChon.add(nc.net(v, '#38bdf8', khep, 2));
    for (const c of nc.chonThem) {
      const x = thongTinTuyen(c); if (x) { nc.nhomChon.add(nc.net(x.diem, '#c084fc', false, 2.2)); continue; }
      const t = c ? nc.opCua(c.id) : undefined; const v = t ? CN.viTriOp(t) : null;
      if (t && v) { const h = TS.hinhCua(t); nc.nhomChon.add(nc.net(h ?? Array.from({ length: 16 }, (_, i): Diem => [v[0] + Math.cos((i / 16) * Math.PI * 2) * 3, v[1] + Math.sin((i / 16) * Math.PI * 2) * 3]), '#c084fc', !h || t.loai !== 'them-duong', 2.2)); }
    }
    if (nc.chon?.kieu === 'duong-sinh') { const id = nc.chon.id; const x = nc.duongHien.find((q) => q.id === id); if (x) ve1(x.d.diem, false); }
    if (nc.chon?.kieu === 'nha-sinh') { const id = nc.chon.id; const x = nc.nhaHien.find((q) => q.id === id); if (x) ve1(x.n.vong, true); }
    // E2d: ghim đang chọn đã gắn tòa -> viền hổ phách quanh khung tòa + nét nối ghim -> tâm tòa.
    if (nc.chon?.kieu === 'dia-danh' || nc.chon?.kieu === 'don-vi') {
      const g = GT.ganCua(nc.ds, nc.chon.kieu === 'don-vi' ? 'dv' : 'dd', nc.chon.id);
      const pg = nc.ghimViTri.get(`${nc.chon.kieu === 'don-vi' ? 'dv' : 'dd'}:${nc.chon.id}`);
      if (g) { nc.nhomChon.add(nc.net(GT.noVong(g.vong, 0.8), '#f59e0b', true, 3)); if (pg) nc.nhomChon.add(nc.net([[pg.x, pg.z], GT.tamVong(g.vong)], '#f59e0b', false, 1.5)); }
    }
    const h = nc.hinhChon();
    if (h) {
      const khep = nc.khepChon();
      ve1(h, khep);
      if (!khep && nc.doanChon >= 0 && nc.doanChon < h.length - 1) nc.nhomChon.add(nc.net([h[nc.doanChon], h[nc.doanChon + 1]], '#f43f5e', false, 3.5));
      if (nc.tpBat() && nc.cheDoTP === 'canh') for (const i of BD.chiSoHopLe(BD.soCanh(h.length, khep), nc.tpCanh)) nc.nhomChon.add(nc.net([h[i], h[(i + 1) % h.length]], '#f43f5e', false, 3.5));
      if (nc.tpBat() && nc.cheDoTP === 'mat' && nc.tpDinh.length) nc.nhomChon.add(nc.net(h, '#fb923c', true, 3.5));
      const dinh = new THREE.BufferGeometry().setFromPoints(h.map(([x, z]) => new THREE.Vector3(x, nc.cao(x, z) + 2, z)));
      const mau = new Float32Array(h.length * 3);
      const doDinh = new Set(nc.tpBat() ? nc.dinhTP() : [nc.dinhChon]);
      h.forEach((_, i) => { const c = new THREE.Color(doDinh.has(i) ? '#f43f5e' : nc.tpBat() ? '#fde68a' : '#ffffff'); mau.set([c.r, c.g, c.b], i * 3); });
      dinh.setAttribute('color', new THREE.BufferAttribute(mau, 3));
      const pd = new THREE.Points(dinh, new THREE.PointsMaterial({ size: 11, sizeAttenuation: false, vertexColors: true, depthTest: false }));
      pd.renderOrder = 30; nc.nhomChon.add(pd);
      const giua: THREE.Vector3[] = [];
      for (let i = 0; i < h.length - (khep ? 0 : 1); i += 1) { const a = h[i]; const b = h[(i + 1) % h.length]; const x = (a[0] + b[0]) / 2; const z = (a[1] + b[1]) / 2; giua.push(new THREE.Vector3(x, nc.cao(x, z) + 2, z)); }
      const pg = new THREE.Points(new THREE.BufferGeometry().setFromPoints(giua), new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, color: '#94a3b8', depthTest: false }));
      pg.renderOrder = 29; nc.nhomChon.add(pg);
    }
    const o = nc.chon?.kieu === 'tao' ? nc.vatThe.get(nc.chon.id) : undefined;
    if (o) nc.gizmo.attach(o); else nc.gizmo.detach();
    nc.veVien(); // ST1 (c)
    // E2b: tay cầm 2D (dời + vòng xoay) ở tâm các đỉnh chọn.
    nc.tamTP = h && nc.tpBat() ? BD.tamDinh(h, nc.dinhTP()) : null;
    nc.gizmoTP.hidden = !nc.tamTP;
    nc.datViTriGizmoTP();
    for (const m of ['dinh', 'canh', 'mat'] as const) for (const e of document.querySelectorAll(`#cong-cu [data-r="tp-${m}"], #cong-cu [data-r="ng-tp-${m}"]`)) e.setAttribute('aria-pressed', String(nc.tpBat() && nc.cheDoTP === m));
  };
  const vlXemVk = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide });
  const veDangVe = () => {
    nc.huy(nc.nhomVe);
    if (!nc.dangVe.length) return;
    const khep = nc.veDaGiac();
    const mau = nc.cc === 'cau-thang' ? '#fb923c' : nc.cc === 'nen-mong' ? '#d6d3d1' : nc.cc === 'mat-bang' ? '#e2e8f0' : nc.cc === 'vach-ke' ? '#facc15' : nc.cc === 'rai' ? '#4ade80' : nc.cc === 'ha-tang' ? nc.MAU_HT[nc.tuyChon.kieuHt] : nc.cc === 'duong' ? '#facc15' : nc.cc === 'nha' ? '#f87171' : MAU_VUNG[nc.tuyChon.kieuVung];
    const ds2: Diem[] = nc.conTro ? [...nc.dangVe, [nc.conTro.x, nc.conTro.z]] : nc.dangVe;
    if (ds2.length >= 2) nc.nhomVe.add(nc.net(ds2, mau, khep && ds2.length >= 3, 2));
    // ST4: xem trước HÌNH vạch kẻ theo con trỏ (ô đỗ, mũi tên, chữ...) trước khi bấm điểm cuối.
    if (nc.cc === 'vach-ke') {
      const o = nc.tuyChon.vk; const can = SO_DIEM_VK[o.kieu];
      const diem = can ? ds2.slice(0, can) : ds2;
      if (diem.length >= (can || 2)) {
        const l = luoiVachKe([{ kieu: o.kieu, diem, mau: o.mau, net: o.net, goc: o.goc, muiTen: o.muiTen, chu: o.chu }], nc.cao);
        if (l.vt.length) {
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.vt, 3));
          const m = new THREE.Mesh(g, vlXemVk);
          m.renderOrder = 29; nc.nhomVe.add(m);
        }
      }
    }
    const pd = new THREE.Points(new THREE.BufferGeometry().setFromPoints(nc.dangVe.map(([x, z]) => new THREE.Vector3(x, nc.cao(x, z) + 2, z))), new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, color: mau, depthTest: false }));
    pd.renderOrder = 30; nc.nhomVe.add(pd);
  };
  return { anDT, khoaDT, anLoai, luuBo, laTuyen, thongTinTuyen, veChon, veDangVe };
};
