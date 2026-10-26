/**
 * TÔ SÁNG TÒA NHÀ (E2d, 26/10/2026): khi người chơi tới / dịch chuyển tới một đơn vị gắn tòa, quanh khung tòa hiện "màn sáng" hổ phách
 * mờ dần lên trên + viền chân / đỉnh. Hình dựng lại CHỈ khi đổi tòa; mỗi khung chỉ đổi độ mờ (không cấp phát). Nạp trễ.
 */
import * as THREE from 'three';
import { nhipToSang, noVong } from '../loi/gan-toa';

export interface ToSangToa {
  nhom: THREE.Group;
  /** Hiện quanh khung `vong` từ mặt đất `y0` cao `cao` m; `null` = tắt. */
  dat: (toa: { id: string; vong: ReadonlyArray<[number, number]>; cao: number } | null, y0?: number) => void;
  capNhat: (giay: number) => void;
}

export const dungToSangToa = (): ToSangToa => {
  const nhom = new THREE.Group();
  nhom.name = 'to-sang-toa';
  nhom.visible = false;
  const vlMan = new THREE.MeshBasicMaterial({ color: 0xffc24a, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const vlVien = new THREE.LineBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.9, depthWrite: false });
  const man = new THREE.Mesh(new THREE.BufferGeometry(), vlMan);
  const vien = new THREE.LineSegments(new THREE.BufferGeometry(), vlVien);
  man.renderOrder = 995; vien.renderOrder = 995;
  man.frustumCulled = false; vien.frustumCulled = false;
  nhom.add(man, vien);
  let dang = '';
  let batDau = 0;

  const dat: ToSangToa['dat'] = (toa, y0 = 0) => {
    if (!toa) { nhom.visible = false; dang = ''; return; }
    if (dang === toa.id && nhom.visible) return;
    dang = toa.id;
    const v = noVong(toa.vong, 0.6);
    const n = v.length;
    const day = y0 - 0.3; const dinh = y0 + toa.cao + 1.2;
    const p = new Float32Array(n * 6 * 3); const c = new Float32Array(n * 6 * 4);
    const l = new Float32Array(n * 6 * 3);
    for (let i = 0; i < n; i += 1) {
      const [ax, az] = v[i]; const [bx, bz] = v[(i + 1) % n];
      // Hai tam giác mỗi cạnh: chân đậm (alpha 1), đỉnh trong suốt.
      const q = [ax, day, az, bx, day, bz, bx, dinh, bz, ax, day, az, bx, dinh, bz, ax, dinh, az];
      p.set(q, i * 18);
      for (let k = 0; k < 6; k += 1) c.set([1, 1, 1, q[k * 3 + 1] === day ? 1 : 0], (i * 6 + k) * 4);
      l.set([ax, y0 + 0.15, az, bx, y0 + 0.15, bz, ax, dinh - 1, az, bx, dinh - 1, bz, ax, y0 + 0.15, az, ax, dinh - 1, az], i * 18);
    }
    man.geometry.dispose(); vien.geometry.dispose();
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.BufferAttribute(p, 3)); gm.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const gv = new THREE.BufferGeometry();
    gv.setAttribute('position', new THREE.BufferAttribute(l, 3));
    man.geometry = gm; vien.geometry = gv;
    batDau = -1;
    nhom.visible = true;
  };
  const capNhat = (giay: number) => {
    if (!nhom.visible) return;
    if (batDau < 0) batDau = giay;
    const s = nhipToSang(giay - batDau);
    vlMan.opacity = 0.55 * s; vlVien.opacity = 0.5 + 0.45 * s;
  };
  return { nhom, dat, capNhat };
};
