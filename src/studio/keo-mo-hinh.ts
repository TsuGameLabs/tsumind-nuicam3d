/**
 * ST1 (c) MÔ HÌNH CHỌN: VIỀN PHÁT SÁNG + KÉO-THẢ BÁM CON TRỎ.
 *   - Viền: cách rẻ hơn OutlinePass (không thêm lượt hậu kỳ cả màn) - mỗi lưới của mô hình chọn có một "vỏ" mặt sau đẩy ra theo pháp
 *     tuyến trong không gian nhìn, độ dày tỉ lệ khoảng cách camera (dày gần như cố định theo pixel). Vỏ là CON của lưới nên đi theo
 *     tay cầm / khi kéo; dùng chung hình học (không chép đỉnh), một vật liệu chung, không nhận tia chọn.
 *   - Kéo: nhấn trái lên một mô hình (công cụ Chọn) rồi rê quá 4 px = kéo, vật bám điểm dưới con trỏ (giữ độ lệch lúc nhấn) trên mặt
 *     đất hoặc mái / sàn / mặt cầu (bám mặt như tay cầm W4.3), bắt lưới 1 m khi bật; nhiều mô hình chọn đi cùng nhau. Thả = MỘT bước
 *     hòan tác (Ctrl+Z). Esc giữa chừng = trả về chỗ cũ. Bấm không rê = chọn như cũ (luồng pointerup sẵn có).
 */
import * as THREE from 'three';
import { quaNguongKeo, viTriKeo } from '../loi/giao-dien-studio';
import { type ThaoTac } from '../loi/the-gioi-patch';
import { tiLeNgoai } from '../tai-nguyen/quan-ly';
import * as TS from './trinh-sua';
import type { NguCanh } from './ngu-canh';

const VL_VIEN = new THREE.ShaderMaterial({
  uniforms: { mau: { value: new THREE.Color('#38bdf8') }, doDay: { value: 0.0045 } },
  vertexShader: 'uniform float doDay; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * doDay * max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 mau; void main() { gl_FragColor = vec4(mau, 1.0); }',
  side: THREE.BackSide,
});
const khongTia = () => undefined;

export const khoiKeoMoHinh = (nc: NguCanh) => {
  // ---------------------------------------------------------------- viền
  const vo: THREE.Mesh[] = [];
  const idChon = (): string[] => [nc.chon, ...nc.chonThem].filter((c) => c?.kieu === 'tao').map((c) => c!.id);
  const veVien = () => {
    for (const m of vo) m.removeFromParent();
    vo.length = 0;
    for (const id of idChon()) {
      const o = nc.vatThe.get(id);
      if (!o) continue;
      const luoi: THREE.Mesh[] = [];
      o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.vienChon && m.geometry.getAttribute('normal')) luoi.push(m); });
      for (const m of luoi) {
        const v = new THREE.Mesh(m.geometry, VL_VIEN);
        v.userData.vienChon = true; v.userData.khongVaCham = true;
        v.raycast = khongTia;
        v.renderOrder = 5;
        m.add(v); vo.push(v);
      }
    }
  };

  // ---------------------------------------------------------------- kéo
  let keo: { pid: number; id: string; x0: number; y0: number; lech: [number, number]; batDau: boolean; goc: Map<string, THREE.Vector3> } | null = null;
  const tro = new THREE.Vector3();
  const xuong = new THREE.Vector3(0, -1, 0);
  const tren = new THREE.Vector3();
  /** Bám mặt cao nhất dưới (x, z) - đất, mái, sàn công trình tham số, mặt cầu - như thả tay cầm (mo-hinh-dat.ts). */
  const yBam = (x: number, z: number): number | undefined => {
    if (!nc.bamMat) return undefined;
    nc.tia.set(tren.set(x, nc.cao(x, z) + 300, z), xuong);
    const t = nc.tia.intersectObjects([nc.nhomCtts, nc.nhomHt, ...(nc.nhaLuoi ? [nc.nhaLuoi] : [])], true)[0];
    return t && t.point.y > nc.cao(x, z) + 0.05 ? Math.round(t.point.y * 100) / 100 : undefined;
  };
  const diemDuoiTro = (cx: number, cy: number): THREE.Vector3 | null => {
    nc.tia.setFromCamera(nc.ndc(cx, cy), nc.may);
    const ds: THREE.Object3D[] = [nc.diaHinh, nc.nhomCtts, nc.nhomHt];
    if (nc.vanhStudio) ds.push(nc.vanhStudio.diaHinh);
    if (nc.nhaLuoi?.visible) ds.push(nc.nhaLuoi);
    const t = nc.tia.intersectObjects(ds, true)[0];
    return t ? tro.copy(t.point) : null;
  };
  const boCo = (goc: Map<string, THREE.Vector3>) => { for (const id2 of goc.keys()) { const o = nc.vatThe.get(id2); if (o) delete o.userData.dangKeo; } };
  const tha = (pid: number) => {
    nc.dk.enabled = true; nc.khung.classList.remove('keo');
    try { nc.ve.domElement.releasePointerCapture(pid); } catch { /* đã nhả */ }
  };

  nc.ve.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || nc.kn.cheDo() === 'mat-dat') return;
    if (!(nc.cc === 'chon' || (nc.cc === 'mo-hinh' && !nc.moDangChon)) || nc.datDan || nc.layDiem || nc.ganCho || nc.diChuyen || nc.kv?.dangSua()) return;
    // `axis` của TransformControls giữ giá trị cũ sau khi gỡ vật (chỉ cập nhật khi có vật) - chỉ tin khi gizmo đang gắn vật.
    const g = nc.gizmo as unknown as { axis: string | null; object?: THREE.Object3D };
    if ((g.object && g.axis) || nc.trungDinh(e.clientX, e.clientY) || nc.trungGhim(e.clientX, e.clientY) || !nc.lop.moHinh) return;
    nc.tia.setFromCamera(nc.ndc(e.clientX, e.clientY), nc.may);
    const t = nc.tia.intersectObjects(nc.nhomThem.children, true)[0];
    const id = t?.object.userData.idsInst ? undefined : (t?.object.userData.idThem as string | undefined);
    if (!id || nc.opCua(id)?.loai !== 'them' || nc.khoaDT.has(id)) return;
    const o = nc.vatThe.get(id);
    const p = diemDuoiTro(e.clientX, e.clientY);
    if (!o || !p) return;
    // Chặn MapControls (đăng ký sau, bắt pha capture trước) để rê không dời bản đồ.
    nc.dk.enabled = false;
    nc.ve.domElement.setPointerCapture(e.pointerId);
    keo = { pid: e.pointerId, id, x0: e.clientX, y0: e.clientY, lech: [p.x - o.position.x, p.z - o.position.z], batDau: false, goc: new Map() };
  }, { capture: true });

  nc.ve.domElement.addEventListener('pointermove', (e) => {
    if (!keo || e.pointerId !== keo.pid) return;
    if (!keo.batDau) {
      if (!quaNguongKeo(e.clientX - keo.x0, e.clientY - keo.y0)) return;
      keo.batDau = true;
      const chon = idChon();
      if (!chon.includes(keo.id)) { nc.chonThem = []; nc.datChon({ kieu: 'tao', id: keo.id }); }
      const ids = idChon().includes(keo.id) ? idChon().filter((x) => nc.opCua(x)?.loai === 'them' && nc.vatThe.has(x)) : [keo.id];
      for (const x of ids) keo.goc.set(x, nc.vatThe.get(x)!.position.clone());
      if (!keo.goc.has(keo.id)) keo.goc.set(keo.id, nc.vatThe.get(keo.id)!.position.clone());
      for (const x of keo.goc.keys()) nc.vatThe.get(x)!.userData.dangKeo = true;
      nc.khung.classList.add('keo');
    }
    const p = diemDuoiTro(e.clientX, e.clientY);
    if (!p) return;
    const g0 = keo.goc.get(keo.id)!;
    const [x, z] = viTriKeo([p.x, p.z], keo.lech, nc.batLuoi);
    const dx = x - g0.x; const dz = z - g0.z;
    for (const [id2, g] of keo.goc) {
      const o = nc.vatThe.get(id2);
      if (!o) continue;
      const nx = g.x + dx; const nz = g.z + dz;
      o.position.set(nx, yBam(nx, nz) ?? nc.cao(nx, nz), nz);
    }
  });

  const ketThuc = (e: PointerEvent) => {
    if (!keo || e.pointerId !== keo.pid) return;
    const k = keo; keo = null;
    tha(e.pointerId);
    boCo(k.goc);
    if (!k.batDau) return; // bấm không rê: luồng chọn của pointerup sẵn có xử lý
    let ds2: ThaoTac[] = [...nc.ds];
    for (const id2 of k.goc.keys()) {
      const o = nc.vatThe.get(id2);
      const t = nc.opCua(id2);
      if (!o || t?.loai !== 'them') continue;
      const y = yBam(o.position.x, o.position.z);
      ds2 = TS.doiMoHinh(ds2, id2, { x: o.position.x, z: o.position.z, xoay: o.rotation.y, co: o.scale.x / tiLeNgoai(t.mo), ...(y !== undefined ? { y } : {}) });
      if (y === undefined) ds2 = ds2.map((q) => (q.id === id2 && q.loai === 'them' && q.y !== undefined ? (({ y: _b, ...r }) => r as ThaoTac)(q) : q));
    }
    nc.apLenh(ds2);
    nc.bao(k.goc.size > 1 ? `Đã dời ${k.goc.size} mô hình (Ctrl+Z hòan tác).` : 'Đã dời mô hình (Ctrl+Z hòan tác).');
  };
  nc.ve.domElement.addEventListener('pointerup', ketThuc);
  nc.ve.domElement.addEventListener('pointercancel', (e) => { if (keo && e.pointerId === keo.pid) huy(); });

  /** Esc giữa chừng: trả mọi vật về chỗ cũ. Trả `true` khi đang có cú kéo để hủy. */
  const huy = (): boolean => {
    if (!keo) return false;
    for (const [id2, g] of keo.goc) nc.vatThe.get(id2)?.position.copy(g);
    tha(keo.pid);
    boCo(keo.goc);
    keo = null;
    void nc.veThem();
    return true;
  };
  return { veVien, huy, dangKeo: () => Boolean(keo?.batDau) };
};
