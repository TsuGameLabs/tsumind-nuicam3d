/**
 * LƯỚI CHIA Ô (LO-0130): dựng một lưới tam giác lớn thành nhiều ô DÙNG CHUNG bộ đệm đỉnh (không tốn thêm bộ nhớ GPU). Mỗi ô có hình
 * cầu bao riêng nên three.js tự bỏ ô ngoài khung nhìn; `capNhat` ẩn ô quá xa và bỏ chi tiết nhỏ ở tầm trung.
 */
import * as THREE from 'three';
import { chiaTamGiac, xepTheo } from '../loi/chia-o';
import { hienCoTre } from '../loi/quan-ly-o';

/** Lớp tự ẩn / hiện theo khoảng cách. `tamCay`: tầm vẽ cây của mức đồ họa hiện tại (m) - thước chung cho mọi lớp. */
export interface LopTheoTam { capNhat: (may: { x: number; z: number }, tamCay: number) => void }

/** Nhóm KHÔNG BAO GIỜ di chuyển: tính ma trận một lần rồi thôi - three.js mặc định tính lại cho mọi vật ở mỗi khung, kể cả vật ẩn. */
export const dungYen = (o: THREE.Object3D): void => { o.traverse((x) => { x.updateMatrix(); x.matrixAutoUpdate = false; }); o.updateMatrixWorld(true); };

export interface ThamSoLuoiO {
  ten: string; vl: THREE.Material; canh: number;
  /** Tam giác nhỏ hơn mức này (m2) chỉ vẽ trong `gan` x tầm cây. Bỏ trống = luôn vẽ đủ. */
  nho?: number; gan?: number;
  /** Ẩn ô cách quá `xa` x tầm cây. Bỏ trống = chỉ cắt theo khung nhìn. */
  xa?: number;
}

/** `vt`, `mau`: tam giác liền, màu TUYẾN TÍNH. Trước lần `capNhat` đầu tiên mọi ô vẽ đủ (studio không gọi `capNhat`). */
export const dungLuoiO = (vt: ArrayLike<number>, mau: ArrayLike<number>, t: ThamSoLuoiO): LopTheoTam & { luoi: THREE.Mesh[] } => {
  const { thuTu, o } = chiaTamGiac(vt, t.canh, t.nho ?? 0);
  const chung = new THREE.BufferGeometry();
  chung.setAttribute('position', new THREE.BufferAttribute(xepTheo(vt, thuTu), 3));
  chung.computeVertexNormals();
  // Pháp tuyến nén còn 4 byte mỗi đỉnh (thay vì 12): mặt phẳng lớn, sai số dưới 0,5 độ.
  const n = chung.attributes.normal.array;
  const nen = new Int8Array((n.length / 3) * 4);
  for (let i = 0, k = 0; i < n.length; i += 3, k += 4) { nen[k] = Math.round(n[i] * 127); nen[k + 1] = Math.round(n[i + 1] * 127); nen[k + 2] = Math.round(n[i + 2] * 127); }
  const [vTri, phap, sac] = [chung.attributes.position, new THREE.BufferAttribute(nen, 4, true), new THREE.BufferAttribute(xepTheo(mau, thuTu), 3)];
  const luoi = o.map((q) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', vTri); g.setAttribute('normal', phap); g.setAttribute('color', sac);
    g.setDrawRange(q.dau * 3, q.so * 3);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(q.x, q.y, q.z), q.r);
    const m = new THREE.Mesh(g, t.vl);
    m.name = t.ten;
    m.matrixAutoUpdate = false;
    return m;
  });
  return {
    luoi,
    capNhat(may, tamCay) {
      for (let i = 0; i < o.length; i += 1) {
        const q = o[i]; const m = luoi[i];
        const kc = Math.hypot(q.x - may.x, q.z - may.z) - q.r;
        if (t.xa) m.visible = hienCoTre(m.visible, kc, t.xa * tamCay);
        if (t.gan && q.soTo < q.so) m.geometry.setDrawRange(q.dau * 3, (hienCoTre(m.geometry.drawRange.count === q.so * 3, kc, t.gan * tamCay) ? q.so : q.soTo) * 3);
      }
    },
  };
};
