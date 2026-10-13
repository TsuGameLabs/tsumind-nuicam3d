/**
 * MÔ HÌNH XE THẬT (.glb, `tools/blender/xe.py`; đợt 13/10/2026 Phase 4). Mỗi tệp có hai lưới: `son` (màu theo đỉnh TRẮNG - nhân
 * màu sơn riêng từng bản sao) và `khac` (lốp, yên, kính... màu cố định), cùng các MỐC không hình: `yen`, `tay-trai`, `tay-phai`,
 * `chan-trai`, `chan-phai`, `ban-dap`. Mọi bản sao dùng CHUNG hình học; chỉ vật liệu sơn là riêng (đệm theo màu).
 * Toạ độ mốc trả về ở hệ của XE trong bản đồ: đầu xe hướng -Z, bên trái là -X (tệp gốc: đầu xe +Z của glTF nên quay nửa vòng).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAC_LOAI_XE, type LoaiXe } from '../loi/phuong-tien';

export const TEN_MOC = ['yen', 'tay-trai', 'tay-phai', 'chan-trai', 'chan-phai', 'ban-dap'] as const;
export type TenMoc = (typeof TEN_MOC)[number];
export type MocXe = Partial<Record<TenMoc, THREE.Vector3>>;

export interface MauXe {
  /** Một bản sao của xe, sơn màu `mau`. Gốc ở mặt đất, đầu xe hướng -Z. */
  tao: (mau: string) => THREE.Group;
  moc: MocXe;
  soTamGiac: number;
}
export type BoXe = Partial<Record<LoaiXe, MauXe>>;

const docMau = (g: THREE.Group): MauXe | null => {
  let son: THREE.Mesh | null = null;
  let khac: THREE.Mesh | null = null;
  const moc: MocXe = {};
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      if (o.name === 'son' || o.parent?.name === 'son') son = m; else khac = m;
    } else if ((TEN_MOC as readonly string[]).includes(o.name)) {
      const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      moc[o.name as TenMoc] = new THREE.Vector3(-p.x, p.y, -p.z);
    }
  });
  if (!son || !khac) return null;
  const [hinhSon, hinhKhac] = [son as THREE.Mesh, khac as THREE.Mesh].map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld).rotateY(Math.PI));
  const vlKhac = new THREE.MeshLambertMaterial({ vertexColors: true });
  const vlSon = new Map<string, THREE.MeshLambertMaterial>();
  const dem = (h: THREE.BufferGeometry) => (h.index ? h.index.count : h.attributes.position.count) / 3;
  return {
    moc,
    soTamGiac: dem(hinhSon) + dem(hinhKhac),
    tao(mau) {
      if (!vlSon.has(mau)) vlSon.set(mau, new THREE.MeshLambertMaterial({ vertexColors: true, color: mau }));
      const nhom = new THREE.Group();
      nhom.add(new THREE.Mesh(hinhSon, vlSon.get(mau)), new THREE.Mesh(hinhKhac, vlKhac));
      return nhom;
    },
  };
};

/** Nạp mọi loại xe. Tệp nào hỏng thì loại đó vắng trong kết quả - nơi gọi dùng lại hình khối tạm. */
export const napBoXe = async (): Promise<BoXe> => {
  const bo: BoXe = {};
  await Promise.all(CAC_LOAI_XE.map(async (loai) => {
    const g = await new GLTFLoader().loadAsync(`/models/${loai}.glb`).catch(() => null);
    const mau = g ? docMau(g.scene) : null;
    if (mau) bo[loai] = mau;
  }));
  return bo;
};
