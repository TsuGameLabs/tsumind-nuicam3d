/** MÔ HÌNH ĐẶT THÊM + GIZMO (TransformControls). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { type ThaoTac } from '../loi/the-gioi-patch';
import { banSaoMau, lay, tiLeNgoai } from '../tai-nguyen/quan-ly';
import * as TS from './trinh-sua';
import { hopTheGioi, yXepChong, type Hop } from '../loi/dung-3d-studio';
import { kho } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiMoHinhDat = (nc: NguCanh) => {
  // ---- Mô hình đặt thêm + gizmo.
  const vatThe = new Map<string, THREE.Object3D>();
  let daHuy = false;
  const gizmo = new TransformControls(nc.may, nc.ve.domElement);
  nc.canh.add(gizmo.getHelper());
  gizmo.addEventListener('dragging-changed', (e) => {
    const dangKeo = (e as unknown as { value: boolean }).value;
    nc.dk.enabled = !dangKeo;
    // ST1 (d): Esc giữa cú kéo tay cầm (`huyTayCam`) - thả không ghi, vật về chỗ theo bản nháp, gắn lại tay cầm.
    if (!dangKeo && daHuy) { daHuy = false; void veThem().then(() => nc.veChon()); return; }
    if (!dangKeo && nc.chon && vatThe.has(nc.chon.id)) {
      const o = vatThe.get(nc.chon.id)!;
      const mo = (nc.opCua(nc.chon.id) as { mo?: string } | undefined)?.mo ?? '';
      // Đợt 9 Q16 (W4.3): BÁM MẶT - thả xuống mặt cao nhất bên dưới (đất, mái, sàn công trình tham số, mặt cầu...), không chỉ mặt đất.
      let y: number | undefined;
      if (nc.bamMat) {
        nc.tia.set(new THREE.Vector3(o.position.x, o.position.y + 300, o.position.z), new THREE.Vector3(0, -1, 0));
        const trung = nc.tia.intersectObjects([nc.nhomCtts, nc.nhomHt, ...(nc.nhaLuoi ? [nc.nhaLuoi] : [])], true)[0];
        if (trung && trung.point.y > nc.cao(o.position.x, o.position.z) + 0.05) y = Math.round(trung.point.y * 100) / 100;
      }
      o.position.y = y ?? nc.cao(o.position.x, o.position.z);
      // Cỡ lưu KHÔNG gồm tỉ lệ thư viện của mẫu (vật thể vẽ = co x tỉ lệ thư viện).
      const id0 = nc.chon.id;
      const ds1 = TS.doiMoHinh(nc.ds, id0, { x: o.position.x, z: o.position.z, xoay: o.rotation.y, co: o.scale.x / tiLeNgoai(mo), ...(y !== undefined ? { y } : {}) });
      nc.apLenh(y !== undefined ? ds1 : ds1.map((t) => (t.id === id0 && t.loai === 'them' && t.y !== undefined ? (({ y: _b, ...r }) => r as ThaoTac)(t) : t)));
    }
  });
  gizmo.addEventListener('objectChange', () => {
    const o = gizmo.object;
    if (!o) return;
    if (gizmo.getMode() === 'scale') { const s = o.scale.x; o.scale.set(s, s, s); }
    if (gizmo.getMode() === 'rotate') { o.rotation.x = 0; o.rotation.z = 0; }
  });
  const datGizmo = (m: 'translate' | 'rotate' | 'scale') => { gizmo.setMode(m); gizmo.showY = m === 'rotate'; gizmo.showX = m !== 'rotate'; gizmo.showZ = m !== 'rotate'; };
  const apBatLuoi = () => { gizmo.setTranslationSnap(nc.batLuoi ? 1 : null); gizmo.setRotationSnap(nc.batLuoi ? Math.PI / 12 : null); gizmo.setScaleSnap(nc.batLuoi ? 0.1 : null); };
  apBatLuoi();
  const doiBatLuoi = () => { nc.batLuoi = !nc.batLuoi; apBatLuoi(); try { kho?.setItem('ban-do-3d.studio-bat-luoi', nc.batLuoi ? '1' : '0'); } catch { /* riêng tư */ } };
  datGizmo('translate');
  // Đợt 9 Q15 (W6 hiệu năng): mẫu có >= 40 bản đặt -> InstancedMesh (một lượt vẽ mỗi lưới của mẫu); bản đang CHỌN vẫn là vật thể
  // thật (tay cầm kéo được), bản đó bị bỏ khỏi instancing.
  const NGUONG_INST = 40;
  const instTheo = new Map<string, { khoa: string; luoi: THREE.InstancedMesh[] }>();
  const veThem = async () => {
    const con = new Set<string>();
    const theoMo = new Map<string, Array<Extract<ThaoTac, { loai: 'them' }>>>();
    for (const t of nc.ds) if (t.loai === 'them') (theoMo.get(t.mo) ?? theoMo.set(t.mo, []).get(t.mo)!).push(t);
    const inst = new Set<string>();
    for (const [mo, ts] of theoMo) {
      if (ts.length < NGUONG_INST) continue;
      const dung = ts.filter((t) => t.id !== nc.chon?.id);
      for (const t of dung) inst.add(t.id);
      const khoa = JSON.stringify(dung.map((t) => [t.id, t.x, t.z, t.y, t.xoay, t.co]));
      if (instTheo.get(mo)?.khoa === khoa) continue;
      for (const m of instTheo.get(mo)?.luoi ?? []) { nc.nhomThem.remove(m); m.dispose(); }
      const g = await lay(mo);
      const luoi: THREE.InstancedMesh[] = [];
      if (g) {
        const goc = banSaoMau(g); const g0 = goc.getObjectByName('lod0') ?? goc;
        goc.updateMatrixWorld(true);
        const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const Y = new THREE.Vector3(0, 1, 0); const P = new THREE.Vector3(); const S = new THREE.Vector3();
        g0.traverse((o) => {
          const m = o as THREE.Mesh; if (!m.isMesh || m.userData.khongVaCham) return;
          const im = new THREE.InstancedMesh(m.geometry, m.material, dung.length);
          dung.forEach((t, i) => { const k = t.co * tiLeNgoai(mo); im.setMatrixAt(i, M.compose(P.set(t.x, t.y ?? nc.cao(t.x, t.z), t.z), Q.setFromAxisAngle(Y, t.xoay), S.set(k, k, k)).multiply(m.matrixWorld)); });
          im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
          im.userData.idsInst = dung.map((t) => t.id);
          nc.nhomThem.add(im); luoi.push(im);
        });
      }
      instTheo.set(mo, { khoa, luoi });
    }
    for (const [mo, x] of instTheo) if ((theoMo.get(mo)?.length ?? 0) < NGUONG_INST) { for (const m of x.luoi) { nc.nhomThem.remove(m); m.dispose(); } instTheo.delete(mo); }
    for (const t of nc.ds) {
      if (t.loai !== 'them' || inst.has(t.id)) continue;
      con.add(t.id);
      let o = vatThe.get(t.id);
      // Đợt 9 Q12: "Đổi mẫu" -> dựng lại vật thể của bản đặt đó.
      if (o && o.userData.mo !== t.mo) { if (gizmo.object === o) gizmo.detach(); nc.nhomThem.remove(o); vatThe.delete(t.id); o = undefined; }
      if (!o) {
        const g = await lay(t.mo);
        o = g ? banSaoMau(g) : new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: '#f59e0b' }));
        o.userData.mo = t.mo;
        o.userData.idThem = t.id;
        o.traverse((x) => { x.userData.idThem = t.id; });
        vatThe.set(t.id, o);
        nc.nhomThem.add(o);
      }
      if (gizmo.object !== o || !gizmo.dragging) { o.position.set(t.x, t.y ?? nc.cao(t.x, t.z), t.z); o.rotation.set(0, t.xoay, 0); o.scale.setScalar(t.co * tiLeNgoai(t.mo)); }
    }
    for (const [id, o] of vatThe) if (!con.has(id)) { nc.nhomThem.remove(o); vatThe.delete(id); }
    nc.nhomThem.visible = nc.lop.moHinh;
  };
  /** ST1 (d): Esc khi đang kéo tay cầm: bỏ cú kéo (vật về chỗ cũ ngay, lúc thả không ghi). Trả `true` khi có cú kéo để hủy. */
  const huyTayCam = (): boolean => {
    if (!gizmo.dragging) return false;
    daHuy = true;
    gizmo.detach();
    void veThem();
    return true;
  };
  // ST3 (b): ĐẶT CHỒNG - hộp bao CỤC BỘ của từng mẫu (cỡ 1, đã gồm tỉ lệ thư viện ở `k`), đo một lần mỗi mẫu.
  const hopMau = new Map<string, Hop | null>();
  const hb = new THREE.Box3();
  const napHop = async (mo: string): Promise<Hop | null> => {
    if (hopMau.has(mo)) return hopMau.get(mo)!;
    const g = await lay(mo);
    let h: Hop | null = null;
    if (g) {
      const o = banSaoMau(g); const o0 = o.getObjectByName('lod0') ?? o;
      o.updateMatrixWorld(true); hb.setFromObject(o0);
      if (!hb.isEmpty()) h = [hb.min.x, hb.min.y, hb.min.z, hb.max.x, hb.max.y, hb.max.z];
    }
    hopMau.set(mo, h);
    return h;
  };
  const xuongTia = new THREE.Vector3(0, -1, 0); const goc = new THREE.Vector3();
  /**
   * Độ cao đặt mô hình MỚI `mo` tại (x, z): "Xếp chồng" = tia thẳng đứng trúng đỉnh bao mô hình đã đặt bên dưới (bấm nhiều lần cùng
   * chỗ -> chồng lên nhau); khi "Bám mặt" (thanh thuộc tính) đang bật thì cũng tính mặt cao nhất của mái / sàn / cầu như lúc thả tay
   * cầm. "Bám mặt đất" -> `undefined` (không lưu `y`, bám đất như trò chơi).
   */
  const yDatMoi = async (mo: string, x: number, z: number): Promise<number | undefined> => {
    if (nc.cheDoDat === 'bam-dat') return undefined;
    const dat = nc.cao(x, z);
    const moi = await napHop(mo);
    const k0 = tiLeNgoai(mo);
    const duoi: Hop[] = [];
    for (const t of nc.ds) {
      if (t.loai !== 'them' || t.tuyen || Math.abs(t.x - x) > 60 || Math.abs(t.z - z) > 60) continue;
      const h = await napHop(t.mo);
      if (h) duoi.push(hopTheGioi(h, t.x, t.y ?? nc.cao(t.x, t.z), t.z, t.xoay, t.co * tiLeNgoai(t.mo)));
    }
    let y = yXepChong(x, z, dat, duoi, moi ? ((moi[3] - moi[0]) / 2) * k0 : 0, moi ? ((moi[5] - moi[2]) / 2) * k0 : 0);
    if (nc.bamMat) {
      nc.tia.set(goc.set(x, dat + 300, z), xuongTia);
      const trung = nc.tia.intersectObjects([nc.nhomCtts, nc.nhomHt, ...(nc.nhaLuoi ? [nc.nhaLuoi] : [])], true)[0];
      if (trung && trung.point.y > Math.max(dat, y ?? dat) + 0.05) y = Math.round(trung.point.y * 100) / 100;
    }
    return y;
  };
  return { vatThe, gizmo, datGizmo, doiBatLuoi, instTheo, veThem, huyTayCam, yDatMoi };
};
