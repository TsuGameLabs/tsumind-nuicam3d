/**
 * Vẽ MŨI TÊN ĐỊNH VỊ (đợt 8 P2, Y14): mũi nhọn chỉ xuống + thân, màu vàng có viền tối, vẽ ĐÈ lên cảnh (không bị nhà / cây che).
 * Hình dựng một lần; mỗi khung chỉ đổi vị trí / tỉ lệ / độ mờ (không cấp phát). Trạng thái: `loi/mui-ten-dinh-vi.ts`.
 */
import * as THREE from 'three';

export interface MuiTenDinhVi { nhom: THREE.Group; dat: (x: number, y: number, z: number, mo: number, tiLe: number) => void }

export const dungMuiTenDinhVi = (): MuiTenDinhVi => {
  const nhom = new THREE.Group();
  nhom.name = 'mui-ten-dinh-vi';
  const vang = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, depthTest: false, depthWrite: false });
  const vien = new THREE.MeshBasicMaterial({ color: 0x1c1917, transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide });
  const dau = new THREE.ConeGeometry(0.5, 0.8, 4);
  dau.rotateX(Math.PI);
  dau.translate(0, 0.4, 0);
  const than = new THREE.BoxGeometry(0.32, 0.6, 0.32);
  than.translate(0, 1.1, 0);
  for (const [g, m, s, ro] of [[dau, vien, 1.22, 998], [than, vien, 1.3, 998], [dau, vang, 1, 999], [than, vang, 1, 999]] as const) {
    const me = new THREE.Mesh(g, m);
    me.scale.setScalar(s);
    me.renderOrder = ro;
    me.frustumCulled = false;
    nhom.add(me);
  }
  nhom.visible = false;
  let goc = 0;
  return {
    nhom,
    dat(x, y, z, mo, tiLe) {
      nhom.visible = mo > 0.01;
      if (!nhom.visible) return;
      vang.opacity = mo;
      vien.opacity = mo * 0.85;
      goc += 0.03;
      nhom.position.set(x, y, z);
      nhom.scale.setScalar(tiLe);
      nhom.rotation.y = goc;
    },
  };
};
