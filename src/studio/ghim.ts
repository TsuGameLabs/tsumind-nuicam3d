/** GHIM địa danh / đơn vị (D1 qua API studio; không có máy chủ studio thì bản công khai - chỉ xem). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import type { DuLieuLuocDo } from '../loi/luoc-do-form';
import * as THREE from 'three';
import { gomCum } from '../loi/gom-cum';
import { sangCanh } from '../loi/toa-do';
import { api, MAU_DD, type DiaDanhMay, type DonViMay } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiGhim = (nc: NguCanh) => {
  // ---- Ghim địa danh / đơn vị (D1 qua API studio; không có máy chủ studio thì bản công khai - chỉ xem).
  const kieuGhim = new Map<string, THREE.SpriteMaterial>();
  const vatLieuGhim = (mau: string, vuong: boolean, mo: boolean) => {
    const k = `${mau}${vuong}${mo}`;
    if (!kieuGhim.has(k)) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = mau; g.strokeStyle = '#0f172a'; g.lineWidth = 6;
      if (vuong) { g.fillRect(10, 10, 44, 44); g.strokeRect(10, 10, 44, 44); } else { g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.fill(); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      kieuGhim.set(k, new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, transparent: true, opacity: mo ? 0.45 : 1 }));
    }
    return kieuGhim.get(k)!;
  };
  const ghimViTri = new Map<string, THREE.Vector3>();
  // Đợt 9 Q17 (W4.2): GOM CỤM ghim khi thu nhỏ - ghim chồng nhau trên màn hình (ô 40 điểm ảnh) thành một vòng có số đếm; bấm vòng = phóng tới.
  const ghimGom = new Set<string>();
  const nhomCum = new THREE.Group(); nc.canh.add(nhomCum);
  const vlCum = new Map<number, THREE.SpriteMaterial>();
  const vatLieuCum = (n: number) => {
    if (!vlCum.has(n)) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
      g.fillStyle = '#1d4ed8'; g.strokeStyle = '#e2e8f0'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 26px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n > 99 ? '99+' : String(n), 32, 34);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      vlCum.set(n, new THREE.SpriteMaterial({ map: tx, depthTest: false, sizeAttenuation: false, transparent: true }));
    }
    return vlCum.get(n)!;
  };
  const gomGhim = () => {
    nc.huy(nhomCum); ghimGom.clear();
    const mh = [...ghimViTri].map(([k, p]) => { const s2 = nc.raManHinh(p.x, p.y, p.z); return s2 ? { ma: k, x: s2[0], y: s2[1] } : null; }).filter((x): x is { ma: string; x: number; y: number } => Boolean(x));
    for (const c of gomCum(mh, 40)) {
      if (c.ma.length < 2) continue;
      const pts = c.ma.map((k) => ghimViTri.get(k)!);
      const p = pts.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / pts.length);
      const sp = new THREE.Sprite(vatLieuCum(c.ma.length)); sp.position.copy(p); sp.scale.setScalar(0.034); sp.renderOrder = 21; sp.userData.cum = c.ma;
      nhomCum.add(sp);
      for (const k of c.ma) ghimGom.add(k);
    }
    for (const s2 of nc.nhomGhim.children) s2.visible = !ghimGom.has(s2.userData.khoa as string);
  };
  const veGhim = () => {
    for (const o of [...nc.nhomGhim.children]) nc.nhomGhim.remove(o);
    ghimViTri.clear();
    const dat = (khoa: string, kinh: number, vi: number, vl: THREE.SpriteMaterial) => {
      const [x, z] = sangCanh(kinh, vi, nc.gocUtm);
      const p = new THREE.Vector3(x, nc.cao(x, z) + 6, z);
      const s = new THREE.Sprite(vl); s.position.copy(p); s.scale.setScalar(0.028); s.renderOrder = 20; s.userData.khoa = khoa;
      nc.nhomGhim.add(s); ghimViTri.set(khoa, p);
    };
    if (nc.lop.diaDanh) for (const g of nc.diaDanh) dat(`dd:${g.ma}`, g.kinhDo, g.viDo, vatLieuGhim(MAU_DD[g.loai] ?? '#e2e8f0', false, !g.hienThi));
    if (nc.lop.donVi) for (const g of nc.donVi) dat(`dv:${g.ma}`, g.kinhDo, g.viDo, vatLieuGhim('#60a5fa', true, !g.hienThi));
    // ST6: NPC (tọa độ cảnh) - ghim tím theo công tắc lớp Địa danh; mờ = chưa chạy trong trò chơi.
    if (nc.lop.diaDanh) for (const n of nc.npcWe.ds()) {
      const { x, z } = n.noiDung;
      if (x === null || z === null) continue;
      const p = new THREE.Vector3(x, nc.cao(x, z) + 4, z);
      const s = new THREE.Sprite(vatLieuGhim('#a855f7', false, !n.dangChay)); s.position.copy(p); s.scale.setScalar(0.024); s.renderOrder = 20; s.userData.khoa = `npc:${n.id}`;
      nc.nhomGhim.add(s); ghimViTri.set(`npc:${n.id}`, p);
    }
  };
  const napGhim = async () => {
    if (nc.quyen.coMay) {
      const [a, b] = await Promise.all([api<DiaDanhMay[]>('/api/studio/dia-danh'), api<DonViMay[]>('/api/studio/don-vi')]);
      nc.diaDanh = a.data ?? []; nc.donVi = b.data ?? [];
      const ld = await api<DuLieuLuocDo>('/api/studio/luoc-do'); nc.luocDo = ld.data ?? null;
      await nc.npcWe.nap().catch(() => undefined);
    } else {
      const c = await api<{ diaDanh: DiaDanhMay[]; donVi: DonViMay[] }>('/api/ban-do-3d/public?kem=don-vi');
      nc.diaDanh = (c.data?.diaDanh ?? []).map((x) => ({ ...x, hienThi: 1, thuTu: 0 })); nc.donVi = (c.data?.donVi ?? []).map((x) => ({ ...x, hienThi: 1, thuTu: 0 }));
    }
    veGhim();
    nc.datKhuonVien();
  };
  return { ghimViTri, ghimGom, nhomCum, gomGhim, veGhim, napGhim };
};
