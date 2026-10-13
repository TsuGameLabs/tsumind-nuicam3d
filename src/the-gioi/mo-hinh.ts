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
import { ikHaiXuong, xoayQuanhTruc } from '../loi/ik';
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

/**
 * Tư thế NGỒI XE (Phase 4): toạ độ THẾ GIỚI của yên (đặt xương chậu vào đó), hai tay nắm và hai chỗ để chân; `truoc` / `trai` là
 * hướng đầu xe và bên trái xe (đơn vị) để chọn phía khuỷu tay, đầu gối chĩa ra. Thiếu `tay` / `chan` thì giữ tư thế của hoạt ảnh.
 */
export interface TuTheNgoi {
  yen: THREE.Vector3;
  tay?: { trai: THREE.Vector3; phai: THREE.Vector3 };
  chan?: { trai: THREE.Vector3; phai: THREE.Vector3 };
  truoc: THREE.Vector3;
  trai: THREE.Vector3;
}

export interface NhanVatThat {
  nhom: THREE.Group;
  /** `ngoi`: đang ngồi xe có mốc - sau hoạt ảnh `ngoi`, dời cả người cho xương chậu vào yên rồi đặt tay, chân bằng IK. */
  capNhat: (dt: number, trangThai: TrangThaiNv, ngoi?: TuTheNgoi | null) => void;
  /** Vị trí THẾ GIỚI của vài khớp - cho phép thử trình duyệt đo tay có trên tay lái, xương chậu có trên yên không. */
  soDo: () => Record<'vai' | 'dau' | 'chau' | 'tayTrai' | 'tayPhai' | 'chanTrai' | 'chanPhai', THREE.Vector3 | null>;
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
      const xuong = new Map<string, THREE.Object3D>();
      canh.traverse((o) => { if ((o as THREE.Bone).isBone) xuong.set(o.name, o); });
      const chuoi = (a: string, b: string, c: string) => [xuong.get(a), xuong.get(b), xuong.get(c)] as const;
      const TAY = { trai: chuoi('upperarm_l', 'lowerarm_l', 'hand_l'), phai: chuoi('upperarm_r', 'lowerarm_r', 'hand_r') };
      const CHAN = { trai: chuoi('thigh_l', 'calf_l', 'foot_l'), phai: chuoi('thigh_r', 'calf_r', 'foot_r') };
      const chau = xuong.get('pelvis');
      const [lung, co] = [xuong.get('spine_01'), xuong.get('neck_01')];
      const [vVai, vVai2, vDich] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      const [vChau, cuc] = [new THREE.Vector3(), new THREE.Vector3()];
      const LEN = new THREE.Vector3(0, 1, 0);
      return {
        nhom,
        capNhat(dt, trangThai, ngoi) {
          if (trangThai !== dang && hd.has(trangThai)) {
            hd.get(trangThai)!.reset().fadeIn(0.2).play();
            if (dang) hd.get(dang)?.fadeOut(0.2);
            dang = trangThai;
          }
          tron.update(dt);
          if (!ngoi || !chau) return;
          // Xương chậu vào yên: dời CẢ nhóm (vị trí nhóm được nơi gọi đặt lại mỗi khung hình nên không cộng dồn).
          // ⚠️ Đo vị trí xương chậu TRƯỚC rồi mới dời: viết gộp `position.add(yen).sub(chau.getWorldPosition())` thì vế đo chạy SAU
          // khi vị trí đã cộng `yen` (getWorldPosition tự cập nhật ma trận) - nhân vật văng về gốc toạ độ của cảnh.
          chau.getWorldPosition(vChau);
          nhom.position.add(ngoi.yen).sub(vChau);
          nhom.updateMatrixWorld(true);
          // Tay lái ngoài tầm với (xe đạp, xe máy: ghi-đông ở xa hơn một cánh tay) thì NGẢ LƯNG về trước từng nấc tới khi với tới -
          // đúng tư thế người đi xe hai bánh; cổ ngửa lại nửa góc đó để mắt vẫn nhìn đường. Tối đa ~34 độ.
          const [vaiT, khuyuT, banT] = TAY.trai;
          const vaiP = TAY.phai[0];
          if (ngoi.tay && lung && vaiT && vaiP && khuyuT && banT) {
            const tamVoi = (vaiT.getWorldPosition(vVai).distanceTo(khuyuT.getWorldPosition(vVai2)) + vVai2.distanceTo(banT.getWorldPosition(vDich))) * 0.95;
            vDich.addVectors(ngoi.tay.trai, ngoi.tay.phai).multiplyScalar(0.5);
            for (let i = 0; i < 6; i += 1) {
              vVai.addVectors(vaiT.getWorldPosition(vVai), vaiP.getWorldPosition(vVai2)).multiplyScalar(0.5);
              // So theo mặt phẳng dọc thân xe: hai tay nắm cách nhau theo bề ngang, khoảng đó không rút ngắn được bằng cách ngả.
              vVai.sub(vDich);
              if (Math.hypot(vVai.y, vVai.dot(ngoi.truoc)) <= tamVoi * 0.93) break;
              xoayQuanhTruc(lung, ngoi.trai, 0.1);
              if (co) xoayQuanhTruc(co, ngoi.trai, -0.05);
            }
          }
          for (const ben of ['trai', 'phai'] as const) {
            const dau = ben === 'trai' ? 1 : -1;
            const [t1, t2, t3] = TAY[ben];
            // Khuỷu tay chĩa xuống - ra ngoài - hơi lùi sau; đầu gối chĩa lên - ra trước - hơi mở.
            if (ngoi.tay && t1 && t2 && t3) ikHaiXuong(t1, t2, t3, ngoi.tay[ben], cuc.copy(LEN).multiplyScalar(-1).addScaledVector(ngoi.trai, dau * 0.45).addScaledVector(ngoi.truoc, -0.25));
            const [c1, c2, c3] = CHAN[ben];
            if (ngoi.chan && c1 && c2 && c3) ikHaiXuong(c1, c2, c3, ngoi.chan[ben], cuc.copy(LEN).multiplyScalar(0.7).addScaledVector(ngoi.truoc, 1).addScaledVector(ngoi.trai, dau * 0.3));
          }
        },
        soDo() {
          nhom.updateMatrixWorld(true);
          const o = (ten: string) => xuong.get(ten)?.getWorldPosition(new THREE.Vector3()) ?? null;
          return { vai: o('upperarm_l'), dau: o('head'), chau: o('pelvis'), tayTrai: o('hand_l'), tayPhai: o('hand_r'), chanTrai: o('foot_l'), chanPhai: o('foot_r') };
        },
        huy() { tron.stopAllAction(); for (const v of rieng) v.dispose(); },
      };
    },
  };
};
