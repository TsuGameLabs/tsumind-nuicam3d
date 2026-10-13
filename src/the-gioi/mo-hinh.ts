/**
 * MÔ HÌNH THẬT (.glb) dựng bằng Blender chạy ngầm (`tools/blender/*.py`, `npm run mo-hinh`): cây, nhà mẫu, nhân vật có khung
 * xương từ MPFB2. Mô-đun này nạp ĐỘNG (bộ nạp .glb ~47 kB); nạp hỏng tệp nào thì bản đồ dùng lại hình khối của thứ đó.
 *
 * NHÂN VẬT: mỗi giới tính một tệp chứa sẵn mọi lựa chọn của màn tạo nhân vật (4 kiểu tóc, áo ngắn tay, áo dài tay, tà áo dài,
 * quần, xà rông, khăn krama). Đổi lựa chọn = bật / tắt lưới và nhân màu - không tải thêm gì. Hoạt ảnh: dung, di, chay, boi, ngoi,
 * voi và năm cử chỉ (`CU_CHI`).
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as nhanBan } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MAU_AO, MAU_DA, MAU_TOC, type CauHinhNhanVat, type GioiTinh } from '../loi/nhan-vat';
import { MAU_AO_KHMER, luoiHien, mauQuan, mauXaRong, type TrangThaiNv } from '../loi/nhan-vat-that';

const nap = (duong: string): Promise<GLTF | null> => new GLTFLoader().loadAsync(duong).catch(() => null);

/** Lưới đầu tiên của tệp, đã áp phép biến đổi của nút vào hình (để dùng cho InstancedMesh). */
export const napHinh = async (duong: string): Promise<THREE.BufferGeometry | null> => {
  const g = await nap(duong);
  let ra: THREE.BufferGeometry | null = null;
  g?.scene.updateMatrixWorld(true);
  g?.scene.traverse((o) => {
    if (!ra && (o as THREE.Mesh).isMesh) ra = (o as THREE.Mesh).geometry.clone().applyMatrix4(o.matrixWorld);
  });
  return ra;
};

export interface NhanVatThat {
  nhom: THREE.Group;
  capNhat: (dt: number, trangThai: TrangThaiNv) => void;
  huy: () => void;
}
export interface BoNhanVat {
  /** Dựng một nhân vật theo cấu hình. `null` nếu tệp của giới tính đó chưa nạp được (nơi gọi dùng hình khối). */
  tao: (c: CauHinhNhanVat) => NhanVatThat | null;
  /** Nạp (một lần) tệp của một giới tính. */
  nap: (g: GioiTinh) => Promise<boolean>;
}

/** Màu da gốc của ảnh chất liệu ứng với tông thứ hai của bảng; các tông khác nhân theo tỉ lệ. */
const heSoDa = (i: number): THREE.Color => {
  const goc = new THREE.Color(MAU_DA[1]);
  const c = new THREE.Color(MAU_DA[i] ?? MAU_DA[1]);
  return new THREE.Color(Math.min(1.25, c.r / goc.r), Math.min(1.25, c.g / goc.g), Math.min(1.25, c.b / goc.b));
};

export const napBoNhanVat = (): BoNhanVat => {
  const tep = new Map<GioiTinh, GLTF>();
  const dangNap = new Map<GioiTinh, Promise<boolean>>();
  return {
    nap(g) {
      if (!dangNap.has(g)) dangNap.set(g, nap(`/models/nhan-vat-${g}.glb`).then((x) => { if (x) tep.set(g, x); return Boolean(x); }));
      return dangNap.get(g)!;
    },
    tao(c) {
      const g = tep.get(c.gioiTinh);
      if (!g) return null;
      const canh = nhanBan(g.scene);
      // Blender: mặt trước hướng -Y -> glTF +Z; nhân vật của bản đồ nhìn về -Z nên quay nửa vòng.
      canh.rotation.y = Math.PI;
      const nhom = new THREE.Group();
      nhom.name = 'nhan-vat-that';
      nhom.add(canh);
      const hien = luoiHien(c);
      const rieng: THREE.Material[] = [];
      canh.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (!m.isMesh) return;
        // Tên lưới sau khi xuất có thể mang hậu tố "_1"... của bộ xuất: so theo phần đầu.
        const ten = [...hien.tatCa].find((t) => m.name === t || m.name.startsWith(`${t}_`) || m.parent?.name === t) ?? m.name;
        m.visible = hien.bat.has(ten) || !hien.tatCa.has(ten);
        // Hộp bao của lưới có xương tính ở tư thế nghỉ -> bị loại nhầm khi nhân vật ở rìa khung hình.
        m.frustumCulled = false;
        if (!m.visible) return;
        const vl = (m.material as THREE.MeshStandardMaterial).clone();
        rieng.push(vl);
        m.material = vl;
        if (vl.transparent) { vl.transparent = false; vl.alphaTest = 0.4; vl.depthWrite = true; }
        vl.side = THREE.DoubleSide;
        if (ten === 'than') vl.color.copy(heSoDa(c.da));
        else if (ten.startsWith('toc-')) vl.color.set(MAU_TOC[c.mauToc] ?? MAU_TOC[0]).multiplyScalar(2.4);
        else if (ten === 'quan') vl.color.set(mauQuan(c.trangPhuc));
        else if (ten === 'xa-rong') vl.color.set(mauXaRong(MAU_AO[c.mauAo] ?? MAU_AO[0]));
        else if (ten === 'ao-ngan-tay' || ten === 'ao-dai-tay' || ten === 'ta-ao-dai') vl.color.set(c.trangPhuc === 'khmer' ? MAU_AO_KHMER : MAU_AO[c.mauAo] ?? MAU_AO[0]);
        // Khăn krama giữ nguyên ảnh ca-rô của tệp (không nhân màu).
      });
      // Co giãn: chiều cao theo lựa chọn; dáng gầy / đậm đổi bề ngang.
      const caoGoc = new THREE.Box3().setFromObject(canh).getSize(new THREE.Vector3()).y || 1.6;
      const k = c.cao / caoGoc;
      const ngang = c.dang === 'gay' ? 0.92 : c.dang === 'dam' ? 1.13 : 1;
      nhom.scale.set(k * ngang, k, k * ngang);
      const tron = new THREE.AnimationMixer(canh);
      const hd = new Map(g.animations.map((a) => [a.name, tron.clipAction(a)]));
      let dang: string | null = null;
      return {
        nhom,
        capNhat(dt, trangThai) {
          if (trangThai !== dang && hd.has(trangThai)) {
            hd.get(trangThai)!.reset().fadeIn(0.2).play();
            if (dang) hd.get(dang)?.fadeOut(0.2);
            dang = trangThai;
          }
          tron.update(dt);
        },
        huy() { tron.stopAllAction(); for (const v of rieng) v.dispose(); },
      };
    },
  };
};
