/**
 * DÙ (đợt 4, Phase A4 - thay tán vòm của đợt 3). Ba loại người chơi chọn được:
 *  - `luon`     dù lượn (ram-air): cánh cong hình cung 9 m, 24 ô (cell) có mặt trên / mặt dưới / vách ngăn, miệng hút gió ở mép
 *               trước; dây treo theo ba hàng A / B / C hội về hai dây đai (riser) trên vai; dây phanh từ mép sau xuống HAI TAY.
 *  - `dong-co`  dù lượn gắn động cơ (paramotor): cùng cánh + lồng bảo vệ và cánh quạt quay sau lưng.
 *  - `phan-luc` động cơ đeo lưng (jetpack): hai bình + hai luồng lửa, không có cánh.
 * Bung dù: cánh lớn dần từ túi sau lưng trong `BUNG_DU` giây (vải phồng theo ô). Người + dù nghiêng theo hướng lái.
 * Tọa độ: nhóm đặt ở BÀN CHÂN người treo, trục Y lên, mặt trước -Z (như nhân vật). Dây vẽ trong hệ THẾ GIỚI mỗi khung (đầu dây ở
 * tay / vai thật của nhân vật).
 */
import * as THREE from 'three';
import type { LoaiDu } from '../loi/camera';

export const BUNG_DU = 1.1;
const SO_O = 24;
const SAI = 9; // sải cánh (m)
const CAO_CANH = 7.2; // đỉnh cung cánh so với bàn chân
const BAN_KINH_CUNG = 6.2;
const DAY_CUNG = 2.5; // dây cung cánh ở giữa (m)

export interface DiemTreo { vaiTrai: THREE.Vector3; vaiPhai: THREE.Vector3; tayTrai: THREE.Vector3; tayPhai: THREE.Vector3 }

export interface Du3d {
  nhom: THREE.Group;
  day: THREE.LineSegments;
  /** `t` = giây kể từ lúc bung; `lai` = -1..1 (trái / phải); `quat` = đang ga (động cơ). `treo` = điểm tay / vai THẬT (thế giới). */
  /** `nghieng` (rad, âm = chúi về trước): thân người đang nghiêng - động cơ đeo lưng nghiêng THEO lưng (đợt 8 P4, Y17). */
  dat: (hien: boolean, loai: LoaiDu, t: number, lai: number, quat: boolean, treo: DiemTreo | null, tg: number, nghieng?: number) => void;
}

/** Một điểm trên cánh: `u` 0..1 theo sải (trái -> phải), `v` 0..1 theo dây cung (mép trước -> mép sau), `mat` +1 trên / -1 dưới. */
export const diemCanh = (u: number, v: number, mat: number, phong: number): [number, number, number] => {
  const goc = (u - 0.5) * (SAI / BAN_KINH_CUNG);
  const day = DAY_CUNG * Math.sqrt(1 - (2 * u - 1) ** 2 * 0.55);
  // Mặt cắt cánh dày ~16%: dày nhất ở khoảng 30% dây cung; mặt dưới phẳng hơn mặt trên.
  const doDay = 0.16 * day * 2.4 * (Math.sqrt(v) * (1 - v)) * phong;
  const lech = mat > 0 ? doDay * 0.75 : -doDay * 0.25;
  const r = BAN_KINH_CUNG + lech;
  return [Math.sin(goc) * r, CAO_CANH - BAN_KINH_CUNG + Math.cos(goc) * r, (v - 0.35) * day];
};

const dungCanh = (): { canh: THREE.Mesh; suon: THREE.LineSegments; capNhat: (phong: number) => void } => {
  const NV = 10;
  const cot = SO_O * 2 + 1; // hai cột mỗi ô để màu không nhòe giữa các ô
  const so = cot * (NV + 1) * 2;
  const vt = new Float32Array(so * 3);
  const mau = new Float32Array(so * 3);
  const chiSo: number[] = [];
  const C1 = new THREE.Color('#ea580c');
  const C2 = new THREE.Color('#f8fafc');
  const C3 = new THREE.Color('#0f766e');
  const idx = (m: number, i: number, j: number) => m * cot * (NV + 1) + i * (NV + 1) + j;
  for (let m = 0; m < 2; m += 1) {
    for (let i = 0; i < cot; i += 1) {
      const o = Math.min(SO_O - 1, Math.floor(i / 2));
      const c = o % 6 === 0 || o % 6 === 5 ? C3 : o % 2 ? C2 : C1;
      for (let j = 0; j <= NV; j += 1) { const k = idx(m, i, j) * 3; mau[k] = c.r; mau[k + 1] = c.g; mau[k + 2] = c.b; }
    }
    for (let i = 0; i < cot - 1; i += 1) {
      for (let j = 0; j < NV; j += 1) {
        const [a, b, c, d] = [idx(m, i, j), idx(m, i + 1, j), idx(m, i + 1, j + 1), idx(m, i, j + 1)];
        if (m === 0) chiSo.push(a, b, c, a, c, d); else chiSo.push(a, c, b, a, d, c);
      }
    }
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.BufferAttribute(vt, 3));
  hinh.setAttribute('color', new THREE.BufferAttribute(mau, 3));
  hinh.setIndex(chiSo);
  const canh = new THREE.Mesh(hinh, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 }));
  canh.castShadow = true;
  // Vách ngăn (sườn) giữa các ô: đường viền mặt cắt ở mỗi ranh ô.
  const suonVt = new Float32Array((SO_O + 1) * NV * 2 * 2 * 3);
  const suon = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(suonVt, 3)), new THREE.LineBasicMaterial({ color: '#7c2d12', transparent: true, opacity: 0.55 }));
  const capNhat = (phong: number) => {
    for (let m = 0; m < 2; m += 1) {
      for (let i = 0; i < cot; i += 1) {
        const u = Math.round(i / 2) / SO_O;
        // Giữa ô phồng hơn ở vách: mặt trên nhô lên một chút giữa hai vách (vải căng gió).
        const phongO = i % 2 ? 1.08 : 1;
        for (let j = 0; j <= NV; j += 1) {
          const v = j / NV;
          // Mặt dưới bắt đầu sau mép trước 4% dây cung: MIỆNG HÚT GIÓ hở ở mép trước như dù thật.
          const vv = m === 1 ? 0.04 + v * 0.96 : v;
          const [x, y, z] = diemCanh(u, vv, m === 0 ? 1 : -1, phong * (m === 0 ? phongO : 1));
          const k = idx(m, i, j) * 3;
          vt[k] = x; vt[k + 1] = y; vt[k + 2] = z;
        }
      }
    }
    let k = 0;
    for (let o = 0; o <= SO_O; o += 1) {
      const u = o / SO_O;
      for (let j = 0; j < NV; j += 1) {
        for (const mat of [1, -1]) {
          suonVt.set(diemCanh(u, j / NV, mat, phong), k);
          suonVt.set(diemCanh(u, (j + 1) / NV, mat, phong), k + 3);
          k += 6;
        }
      }
    }
    hinh.attributes.position.needsUpdate = true;
    hinh.computeVertexNormals();
    hinh.computeBoundingSphere();
    suon.geometry.attributes.position.needsUpdate = true;
    suon.geometry.computeBoundingSphere();
  };
  capNhat(1);
  return { canh, suon, capNhat };
};

/** Điểm buộc dây trên mặt dưới cánh: hàng A (mép trước), B, C ở mỗi ranh 3 ô; dây phanh (P) ở nửa ngoài mép sau. */
export const DIEM_BUOC: Array<{ u: number; v: number; hang: 'A' | 'B' | 'C' | 'P' }> = (() => {
  const ds: Array<{ u: number; v: number; hang: 'A' | 'B' | 'C' | 'P' }> = [];
  for (let o = 0; o <= SO_O; o += 3) {
    const u = o / SO_O;
    ds.push({ u, v: 0.12, hang: 'A' }, { u, v: 0.38, hang: 'B' }, { u, v: 0.66, hang: 'C' });
    if (Math.abs(u - 0.5) > 0.18) ds.push({ u, v: 0.98, hang: 'P' });
  }
  return ds;
})();

const dungDongCo = (): { nhom: THREE.Group; quat: THREE.Group } => {
  const nhom = new THREE.Group();
  const kim = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.35 });
  const toi = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6 });
  const long = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.018, 6, 40), kim);
  const may = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.32, 12), toi);
  may.rotation.x = Math.PI / 2;
  nhom.add(long, may);
  for (let i = 0; i < 6; i += 1) {
    const g = (i / 6) * Math.PI * 2;
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), kim);
    n.position.set(Math.cos(g) * 0.31, Math.sin(g) * 0.31, -0.02);
    n.rotation.z = g + Math.PI / 2;
    nhom.add(n);
  }
  const quat = new THREE.Group();
  for (const g of [0, Math.PI]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.012), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.5 }));
    l.position.x = Math.cos(g) * 0.29;
    l.rotation.z = g;
    quat.add(l);
  }
  quat.position.z = 0.16;
  nhom.add(quat);
  return { nhom, quat };
};

const dungPhanLuc = (): { nhom: THREE.Group; lua: THREE.Mesh[] } => {
  const nhom = new THREE.Group();
  const binh = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 });
  const vatMui = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
  const vatLua = new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const lua: THREE.Mesh[] = [];
  for (const x of [-0.11, 0.11]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.48, 14), binh);
    b.position.set(x, 0, 0);
    const mui = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 12), vatMui);
    mui.position.set(x, -0.29, 0);
    mui.rotation.x = Math.PI;
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 12, 1, true), vatLua);
    l.position.set(x, -0.62, 0);
    l.rotation.x = Math.PI;
    lua.push(l);
    nhom.add(b, mui, l);
  }
  return { nhom, lua };
};

export const dungDu = (): Du3d => {
  const nhom = new THREE.Group();
  nhom.name = 'du';
  const canh = dungCanh();
  const vom = new THREE.Group();
  vom.add(canh.canh, canh.suon);
  const dongCo = dungDongCo();
  const phanLuc = dungPhanLuc();
  nhom.add(vom, dongCo.nhom, phanLuc.nhom);
  nhom.visible = false;
  // Dây: mỗi điểm buộc -> điểm hội (cascade) -> riser trên vai; dây phanh -> tay. Vẽ trong hệ THẾ GIỚI.
  const soDoan = DIEM_BUOC.length * 2 + 2;
  const dayVt = new Float32Array(soDoan * 2 * 3);
  const day = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dayVt, 3)), new THREE.LineBasicMaterial({ color: '#111827', transparent: true, opacity: 0.8 }));
  day.frustumCulled = false;
  day.visible = false;
  const [tmp, hoiT, hoiP, rT, rP, diem] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let phongCu = -1;
  return {
    nhom,
    day,
    dat(hien, loai, t, lai, quat, treo, tg, nghieng = 0) {
      const coCanh = loai !== 'phan-luc';
      nhom.visible = hien;
      day.visible = hien && coCanh && treo !== null;
      if (!hien) return;
      vom.visible = coCanh;
      dongCo.nhom.visible = loai === 'dong-co';
      phanLuc.nhom.visible = loai === 'phan-luc';
      // Bung: cánh lớn dần từ túi sau lưng, phồng ô sau cùng.
      const k = Math.min(1, t / BUNG_DU);
      const e = 1 - (1 - k) ** 3;
      const phong = Math.max(0.15, Math.min(1, (t - BUNG_DU * 0.5) / (BUNG_DU * 0.6)));
      if (coCanh && Math.abs(phong - phongCu) > 0.02) { canh.capNhat(phong); phongCu = phong; }
      vom.scale.set(0.08 + 0.92 * e, 0.12 + 0.88 * e, 0.3 + 0.7 * e);
      vom.position.set(0, 1.35 * (1 - e), 0.25 * (1 - e));
      // Nghiêng theo hướng lái (người + dù cùng nghiêng), lắc nhẹ theo gió.
      nhom.rotation.z = -lai * 0.32 + Math.sin(tg * 1.3) * 0.03;
      nhom.rotation.order = 'YXZ';
      nhom.rotation.x = Math.sin(tg * 0.9) * 0.025 + (loai === 'phan-luc' ? nghieng : 0);
      vom.rotation.z = lai * 0.06;
      if (loai === 'dong-co') {
        dongCo.nhom.position.set(0, 1.05, 0.34);
        dongCo.quat.rotation.z += quat ? 1 : 0.4;
      }
      if (loai === 'phan-luc') {
        // SAU LƯNG (mặt trước nhân vật là -Z): áp sát lưng, ngang bả vai.
        phanLuc.nhom.position.set(0, 1.2, 0.27);
        for (const l of phanLuc.lua) l.scale.y = (quat ? 1.3 : 0.7) + Math.sin(tg * 40 + l.position.x * 9) * 0.15;
      }
      if (!day.visible || !treo) return;
      nhom.updateMatrixWorld(true);
      // Riser: 0,9 m trên mỗi vai; điểm hội của dây: 2,2 m trên riser.
      rT.copy(treo.vaiTrai).add(tmp.set(0, 0.9, 0));
      rP.copy(treo.vaiPhai).add(tmp.set(0, 0.9, 0));
      hoiT.copy(rT).add(tmp.set(-0.25, 2.2 * e, 0));
      hoiP.copy(rP).add(tmp.set(0.25, 2.2 * e, 0));
      let o = 0;
      const ghi = (a: THREE.Vector3, b: THREE.Vector3) => { a.toArray(dayVt, o); b.toArray(dayVt, o + 3); o += 6; };
      for (const d of DIEM_BUOC) {
        const [x, y, z] = diemCanh(d.u, d.v, -1, phong);
        diem.set(x, y, z).applyMatrix4(vom.matrixWorld);
        const trai = d.u < 0.5;
        if (d.hang === 'P') { ghi(diem, trai ? treo.tayTrai : treo.tayPhai); continue; }
        const hoi = trai ? hoiT : hoiP;
        ghi(diem, hoi);
        ghi(hoi, trai ? rT : rP);
      }
      ghi(rT, treo.vaiTrai);
      ghi(rP, treo.vaiPhai);
      for (; o < dayVt.length; o += 1) dayVt[o] = dayVt[o - 6];
      day.geometry.attributes.position.needsUpdate = true;
    },
  };
};

/**
 * CHONG CHÓNG TRE trên đầu khi bay tự do: mũ nhỏ + trục + hai cánh quay. Gốc ở đỉnh đầu, trục Y = hướng đỉnh đầu.
 * U5 (23/10/2026): CÁNH là mảnh rời được (`datCanh` dời cánh khỏi trục - hoạt cảnh lắp: mũ + trục ở tay trái, cánh ở tay phải);
 * `quay(dt, toc)` theo tốc độ (rad/giây) - đĩa mờ chỉ hiện khi quay nhanh.
 */
export interface ChongChong {
  nhom: THREE.Group;
  quay: (dt: number, toc?: number) => void;
  /** Vị trí cánh trong hệ của `nhom` (null = lắp đúng trên trục) + góc xoay quanh trục. */
  datCanh: (viTri: THREE.Vector3 | null, goc?: number) => void;
}
export const dungChongChong = (): ChongChong => {
  // Đợt 5 P3: chong chóng tre TO hơn (sải 0,7 m), đế + trục chắc, và ĐĨA MỜ khi quay nhanh (mắt người thấy cánh nhòe thành đĩa) -
  // nhìn rõ là chong chóng đang kéo người lên.
  const nhom = new THREE.Group();
  nhom.name = 'chong-chong';
  const mu = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 }));
  const truc = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.3, roughness: 0.4 }));
  truc.position.y = 0.14;
  const canhQ = new THREE.Group();
  canhQ.position.y = 0.22;
  for (const [g, c] of [[0, '#ef4444'], [Math.PI, '#3b82f6']] as const) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.01, 0.07), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
    l.position.x = Math.cos(g) * 0.18;
    l.rotation.x = g === 0 ? 0.28 : -0.28;
    canhQ.add(l);
  }
  const dia = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  dia.position.y = 0.22;
  nhom.add(mu, truc, canhQ, dia);
  nhom.visible = false;
  const TREN_TRUC = canhQ.position.clone();
  return {
    nhom,
    quay: (dt, toc = 34) => { canhQ.rotation.y += dt * toc; dia.visible = toc > 20; dia.position.copy(canhQ.position); },
    datCanh: (viTri, goc) => { canhQ.position.copy(viTri ?? TREN_TRUC); if (goc !== undefined) canhQ.rotation.y = goc; },
  };
};
