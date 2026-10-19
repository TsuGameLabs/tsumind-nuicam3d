/**
 * MÔ HÌNH XE THẬT (.glb, `tools/blender/xe.py`; đợt 13/10/2026 Phase 4). Mỗi tệp có hai lưới: `son` (màu theo đỉnh TRẮNG - nhân
 * màu sơn riêng từng bản sao) và `khac` (lốp, yên, kính... màu cố định), cùng các MỐC không hình: `yen`, `tay-trai`, `tay-phai`,
 * `chan-trai`, `chan-phai`, `ban-dap`. Mọi bản sao dùng CHUNG hình học; chỉ vật liệu sơn là riêng (đệm theo màu).
 * Tọa độ mốc trả về ở hệ của XE trong bản đồ: đầu xe hướng -Z, bên trái là -X (tệp gốc: đầu xe +Z của glTF nên quay nửa vòng).
 */
import * as THREE from 'three';
import { hinhTheGioi, lay } from '../tai-nguyen/quan-ly';
import { CAC_LOAI_XE_TD, type LoaiXeTD } from '../loi/phuong-tien';

export const TEN_MOC = ['yen', 'tay-trai', 'tay-phai', 'chan-trai', 'chan-phai', 'ban-dap', 'vo-lang-tam', 'vo-lang-truc'] as const;
export type TenMoc = (typeof TEN_MOC)[number];
export type MocXe = Partial<Record<TenMoc, THREE.Vector3>>;

export interface MauXe {
  /** Một bản sao của xe, sơn màu `mau`. Gốc ở mặt đất, đầu xe hướng -Z. Bánh / vô lăng (nếu có) quay bằng `dongXe`. */
  tao: (mau: string) => THREE.Group;
  moc: MocXe;
  soTamGiac: number;
  /** Đợt 8 P3: độ cao MẶT TRONG của trần ngay trên ghế lái (hệ xe, m); null = xe không mui (hai bánh). */
  tranTrong: number | null;
}
export type BoXe = Partial<Record<LoaiXeTD, MauXe>>;

/**
 * BÁNH XE QUAY + VÔ LĂNG XOAY (đợt 3 ngày 14/10/2026, Phase 6). Tệp xe mới có lưới riêng `banh-truoc-N` / `banh-sau-N` và `vo-lang`.
 * `quang` = quãng đã lăn (m, âm = lùi) -> góc quay = quang / bán kính; `lai` = góc lái (rad, dương = trái): bánh trước bẻ theo,
 * vô lăng xoay gấp `TI_SO_LAI` lần. Gọi mỗi khung cho xe đang chạy. Xe dựng bằng hình khối (không có các lưới này) thì bỏ qua.
 */
export const TI_SO_LAI = 6;
interface BanhXe { m: THREE.Mesh; truoc: boolean; r: number }
export const dongXe = (nhom: THREE.Object3D, quang: number, lai: number): void => {
  const u = nhom.userData as { banh?: BanhXe[]; voLang?: { m: THREE.Mesh; truc: THREE.Vector3 } };
  if (u.banh) {
    for (const b of u.banh) {
      // Trục bánh là trục X của xe; mặt trước là -Z nên lăn tới = quay quanh X theo chiều âm.
      b.m.quaternion.setFromEuler(new THREE.Euler(-quang / b.r, b.truoc ? lai : 0, 0, 'YXZ'));
    }
  }
  if (u.voLang) u.voLang.m.quaternion.setFromAxisAngle(u.voLang.truc, lai * TI_SO_LAI);
};
/** Điểm `p` (hệ của xe) xoay quanh trục vô lăng theo góc lái - để hai bàn tay đi theo vành vô lăng khi bẻ lái. THUẦN theo đầu vào. */
export const xoayTheoVoLang = (p: THREE.Vector3, tam: THREE.Vector3, truc: THREE.Vector3, lai: number): THREE.Vector3 =>
  p.clone().sub(tam).applyAxisAngle(truc, lai * TI_SO_LAI).add(tam);

/**
 * Trần trong ngay trên ghế: đỉnh thấp nhất nằm trong ô 0,6 x 0,7 m quanh ghế và cao hơn mặt ghế 0,55 - 1,6 m (đầu người ngồi).
 * Không có đỉnh nào (xe máy, xe đạp) -> null.
 */
const tranTren = (hinh: THREE.BufferGeometry[], yen: THREE.Vector3): number | null => {
  let min = Infinity;
  for (const h of hinh) {
    const p = h.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i += 1) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (Math.abs(x - yen.x) < 0.3 && Math.abs(z - yen.z) < 0.35 && y > yen.y + 0.55 && y < yen.y + 1.6 && y < min) min = y;
    }
  }
  return Number.isFinite(min) ? min : null;
};

const docMau = (g: THREE.Group): MauXe | null => {
  let son: THREE.Mesh | null = null;
  let khac: THREE.Mesh | null = null;
  const banh: Array<{ m: THREE.Mesh; truoc: boolean }> = [];
  let voLang: THREE.Mesh | null = null;
  const moc: MocXe = {};
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      const ten = o.name || o.parent?.name || '';
      if (ten.startsWith('banh-')) banh.push({ m, truoc: ten.startsWith('banh-truoc') });
      else if (ten === 'vo-lang') voLang = m;
      else if (ten === 'son') son = m; else khac = m;
    } else if ((TEN_MOC as readonly string[]).includes(o.name)) {
      const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      moc[o.name as TenMoc] = new THREE.Vector3(-p.x, p.y, -p.z);
    }
  });
  if (!son || !khac) return null;
  const [hinhSon, hinhKhac] = [son as THREE.Mesh, khac as THREE.Mesh].map((m) => hinhTheGioi(m).rotateY(Math.PI));
  const vlKhac = new THREE.MeshLambertMaterial({ vertexColors: true });
  const vlSon = new Map<string, THREE.MeshLambertMaterial>();
  const dem = (h: THREE.BufferGeometry) => (h.index ? h.index.count : h.attributes.position.count) / 3;
  // Mỗi bánh: hình dời về TÂM bánh (tâm hộp bao) để xoay tại chỗ; bán kính = nửa chiều cao hộp bao.
  const hinhBanh = banh.map((b) => {
    const h = hinhTheGioi(b.m).rotateY(Math.PI);
    h.computeBoundingBox();
    const tam = h.boundingBox!.getCenter(new THREE.Vector3());
    h.translate(-tam.x, -tam.y, -tam.z);
    return { h, tam, r: Math.max(0.05, (h.boundingBox!.max.y - h.boundingBox!.min.y) / 2), truoc: b.truoc };
  });
  const vlBanh = new THREE.MeshLambertMaterial({ vertexColors: true });
  const tamVl = moc['vo-lang-tam'];
  const trucVl = tamVl && moc['vo-lang-truc'] ? moc['vo-lang-truc'].clone().sub(tamVl).normalize() : null;
  const hinhVl = voLang && tamVl ? hinhTheGioi(voLang as THREE.Mesh).rotateY(Math.PI).translate(-tamVl.x, -tamVl.y, -tamVl.z) : null;
  return {
    moc,
    tranTrong: moc.yen ? tranTren([hinhSon, hinhKhac], moc.yen) : null,
    soTamGiac: dem(hinhSon) + dem(hinhKhac) + hinhBanh.reduce((t, b) => t + dem(b.h), 0) + (hinhVl ? dem(hinhVl) : 0),
    tao(mau) {
      if (!vlSon.has(mau)) vlSon.set(mau, new THREE.MeshLambertMaterial({ vertexColors: true, color: mau }));
      const nhom = new THREE.Group();
      nhom.add(new THREE.Mesh(hinhSon, vlSon.get(mau)), new THREE.Mesh(hinhKhac, vlKhac));
      nhom.userData.banh = hinhBanh.map((b) => { const m = new THREE.Mesh(b.h, vlBanh); m.position.copy(b.tam); nhom.add(m); return { m, truoc: b.truoc, r: b.r }; });
      if (hinhVl && tamVl && trucVl) { const m = new THREE.Mesh(hinhVl, vlKhac); m.position.copy(tamVl); nhom.add(m); nhom.userData.voLang = { m, truc: trucVl }; }
      return nhom;
    },
  };
};

/** Nạp mọi loại xe. Tệp nào hỏng thì loại đó vắng trong kết quả - nơi gọi dùng lại hình khối tạm. */
export const napBoXe = async (): Promise<BoXe> => {
  const bo: BoXe = {};
  // Đợt 9 Q7: cả xe chỉ có ở giao thông tự động (xe tải, máy công trình) - tệp nhỏ (7-30 kB).
  await Promise.all(CAC_LOAI_XE_TD.map(async (loai) => {
    const g = await lay(loai, 3).catch(() => null);
    const mau = g ? docMau(g.scene) : null;
    if (mau) bo[loai] = mau;
  }));
  return bo;
};
