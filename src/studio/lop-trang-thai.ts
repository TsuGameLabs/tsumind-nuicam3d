/** LỚP TRẠNG THÁI (đợt 9 Q9): viền màu + độ mờ theo nháp / đã gửi duyệt + chú giải đếm. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { KIEU_TRANG_THAI, demTrangThai, phanTrangThai } from '../loi/trang-thai-op';
import * as THREE from 'three';
import { type Diem } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import { hoi, tao } from './dom';
import type { NguCanh } from './ngu-canh';

export const khoiLopTrangThai = (nc: NguCanh) => {
  // ---- Đợt 9 Q9 (Z9): lớp TRẠNG THÁI - viền màu + độ mờ theo nháp / đã gửi duyệt (bản đã xuất bản không tô) + chú giải đếm.
  const nhomTrangThai = new THREE.Group();
  nc.canh.add(nhomTrangThai);
  const veTrangThai = () => {
    nc.huy(nhomTrangThai);
    const tt = phanTrangThai(nc.ds, nc.banPhat?.ds ?? [], nc.choCuaToi);
    const gom = new Map<keyof typeof KIEU_TRANG_THAI, number[]>();
    for (const t of nc.ds) {
      const s = tt.get(t.id);
      if (!s || s === 'da-xuat-ban' || t.loai === 'an') continue;
      const k = KIEU_TRANG_THAI[s];
      const v = TS.hinhCua(t) ?? (t.loai === 'them' || t.loai === 'do-cao' || t.loai === 'bien-bao' || t.loai === 'hu-hong' || t.loai === 'cong-trinh-ts' ? Array.from({ length: 20 }, (_, i): Diem => [t.x + Math.cos((i / 20) * Math.PI * 2) * 3, t.z + Math.sin((i / 20) * Math.PI * 2) * 3]) : t.loai === 'sua-duong' ? nc.duongHien.find((q) => q.id === t.id)?.d.diem ?? null : null);
      if (!v) continue;
      // Đợt 9 Q15 (W6): gom mọi viền CÙNG trạng thái thành một LineSegments (10.000 đối tượng nháp = 2 lượt vẽ thay vì 10.000).
      const khep = t.loai !== 'them-duong' && t.loai !== 'sua-duong' && t.loai !== 'ha-tang' && t.loai !== 'cau-thang' && !(t.loai === 'vach-ke' && t.kieu !== 'dao');
      const g = gom.get(s) ?? gom.set(s, []).get(s)!;
      for (let i = 0; i + 1 < v.length + (khep ? 1 : 0); i += 1) { const [a0, b0] = [v[i], v[(i + 1) % v.length]]; g.push(a0[0], nc.cao(a0[0], a0[1]) + 4, a0[1], b0[0], nc.cao(b0[0], b0[1]) + 4, b0[1]); }
    }
    for (const [s2, vt] of gom) {
      const k = KIEU_TRANG_THAI[s2];
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
      const l = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: k.mau, depthTest: false, transparent: true, opacity: k.mo }));
      l.renderOrder = 10; nhomTrangThai.add(l);
    }
    const d = demTrangThai(tt);
    hoi('#chu-giai-tt').replaceChildren(...(['nhap', 'cho-duyet', 'da-xuat-ban'] as const).map((x) => tao('span', { lop: `tt-${x}`, title: KIEU_TRANG_THAI[x].nhan, textContent: `${KIEU_TRANG_THAI[x].nhan}: ${d[x]}` })));
  };
  return { veTrangThai };
};
