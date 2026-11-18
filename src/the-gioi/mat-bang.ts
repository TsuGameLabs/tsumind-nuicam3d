/**
 * LỚP MẶT BẰNG + VẠCH KẺ của TRÒ CHƠI (ST4g, 18/11/2026) - NẠP TRỄ, chỉ khi gói thế giới có thao tác `mat-bang` / `vach-ke`.
 *
 * Hình học dùng ĐÚNG lõi thuần của ST4 (`loi/mat-bang.ts`, `loi/vach-ke-mat.ts`) - cùng một nguồn với bản xem trước của studio, nên
 * studio thấy sao thì trò chơi ra vậy. Trò chơi thêm ba thứ studio không có (`loi/van-mat-bang.ts`):
 *   - ảnh vân lặp liền theo vật liệu (nhựa có vá + mép vá sờn, mạch gạch / đá, hạt cát / sỏi, sợi cỏ nhân tạo) làm `map`,
 *   - ảnh nhám cùng vân làm `roughnessMap` (vệt bánh miết BÓNG hơn nền, mép vá NHÁM hơn),
 *   - uv quay theo cạnh dài nhất của đa giác nên vệt bánh chạy đúng chiều xe vào, và mép mòn pha bụi đất ở viền.
 *
 * Va chạm: CHỈ phần MẶT (`soTgMat` tam giác đầu của `luoiMatBang`) - người / xe đứng đúng trên mặt bằng. Bó vỉa KHÔNG vào vật lý
 * (vành 0,15-0,4 m quanh cả bãi sẽ khóa xe trong bãi); người chơi bước lên bó vỉa bằng độ cao `caoCoMatBang` của `caoMat`.
 * Vạch kẻ là decal, không có va chạm.
 */
import * as THREE from 'three';
import { caoCoMatBang, luoiMatBang, NHAM_VL_MB, type MatBang, type VatLieuMb } from '../loi/mat-bang';
import { gopVachTheoO, type VachKeMat } from '../loi/vach-ke-mat';
import { khoaO } from '../loi/the-gioi-patch';
import { BU_VAN, MET_VAN, huongVanMb, monMepMb, monSonVach, uvMatBang, vanMatBang } from '../loi/van-mat-bang';

export { caoCoMatBang };

type Mb = MatBang & { id: string };
type Vk = VachKeMat & { id: string };

/** Màu sRGB của lõi -> tuyến tính của three.js, kẹp <= 1 sau khi bù mức nền ảnh vân. */
const doiMau = (mau: number[], bu: number): Float32Array => {
  const ra = new Float32Array(mau.length);
  const cl = new THREE.Color();
  for (let i = 0; i < mau.length; i += 3) {
    cl.setRGB(Math.min(1, mau[i] * bu), Math.min(1, mau[i + 1] * bu), Math.min(1, mau[i + 2] * bu), THREE.SRGBColorSpace);
    ra[i] = cl.r; ra[i + 1] = cl.g; ra[i + 2] = cl.b;
  }
  return ra;
};

const anhLap = (du: Uint8Array, co: number, mau: boolean): THREE.DataTexture => {
  const t = new THREE.DataTexture(du, co, co, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = mau ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};

/** `roughnessMap` của three.js đọc kênh G - trải một byte nhám thành RGBA. */
const raRgba = (mot: Uint8Array): Uint8Array => {
  const ra = new Uint8Array(mot.length * 4);
  for (let i = 0; i < mot.length; i += 1) { ra[i * 4] = mot[i]; ra[i * 4 + 1] = mot[i]; ra[i * 4 + 2] = mot[i]; ra[i * 4 + 3] = 255; }
  return ra;
};

export interface LopMatBang {
  nhom: THREE.Group;
  /** Lưới tam giác MẶT (tọa độ thế giới) cho Rapier - `null` khi không có mặt bằng nào. */
  vc: THREE.BufferGeometry | null;
  /** Vật liệu PBR đã dựng (trò chơi đưa vào danh sách "ướt khi mưa"). */
  vatLieu: THREE.MeshStandardMaterial[];
  so: { matBang: number; vachKeO: number; tgMat: number; tgVach: number; dinhMon: number };
}

/**
 * Dựng mặt bằng + vạch kẻ. `cao` = mặt đi SẴN CÓ (địa hình + mặt đường), KHÔNG gồm mặt bằng - vạch kẻ tự nâng lên mặt bằng qua
 * `caoCoMatBang`. Vạch gộp theo ô 256 m của gói thế giới (`khoaO`): một lưới mỗi ô = một lượt vẽ.
 */
export const dungLopMatBang = (
  dsMb: readonly Mb[],
  dsVk: readonly Vk[],
  cao: (x: number, z: number) => number,
): LopMatBang => {
  const nhom = new THREE.Group();
  nhom.name = 'mat-bang';
  const vatLieu: THREE.MeshStandardMaterial[] = [];
  const theoVl = new Map<VatLieuMb, THREE.MeshStandardMaterial>();
  const vlCua = (vl: VatLieuMb): THREE.MeshStandardMaterial => {
    let m = theoVl.get(vl);
    if (m) return m;
    const a = vanMatBang(vl);
    m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      map: anhLap(a.mau, a.co, true),
      roughnessMap: anhLap(raRgba(a.nham), a.co, false),
      roughness: NHAM_VL_MB[vl],
      metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    });
    m.name = `mat-bang:${vl}`;
    theoVl.set(vl, m);
    vatLieu.push(m);
    return m;
  };

  const vcVt: number[] = [];
  let tgMat = 0; let dinhMon = 0;
  for (const mb of dsMb) {
    const l = luoiMatBang(mb, cao);
    if (!l.vt.length) continue;
    dinhMon += monMepMb(l.vt, l.mau, l.soTgMat, mb);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.vt, 3));
    g.setAttribute('color', new THREE.BufferAttribute(doiMau(l.mau, BU_VAN), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvMatBang(l.vt, huongVanMb(mb.vong), MET_VAN[mb.vl]), 2));
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, vlCua(mb.vl));
    o.name = `mat-bang:${mb.id}`;
    o.receiveShadow = true;
    o.userData.idMb = mb.id;
    nhom.add(o);
    // Va chạm: tam giác MẶT (đứng trước bó vỉa trong `vt`).
    for (let i = 0; i < l.soTgMat * 9; i += 1) vcVt.push(l.vt[i]);
    tgMat += l.soTgMat;
  }

  let tgVach = 0; let vachKeO = 0;
  if (dsVk.length) {
    const vlVk = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.74, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -24,
    });
    vlVk.name = 'vach-ke';
    vatLieu.push(vlVk);
    const caoVk = caoCoMatBang(dsMb, cao);
    for (const [o, l] of gopVachTheoO(dsVk, caoVk, khoaO)) {
      if (!l.vt.length) continue;
      monSonVach(l.vt, l.mau);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(l.vt, 3));
      g.setAttribute('color', new THREE.BufferAttribute(doiMau(l.mau, 1), 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, vlVk);
      m.name = `vach-ke:${o}`;
      m.receiveShadow = true;
      nhom.add(m);
      vachKeO += 1;
      tgVach += l.vt.length / 9;
    }
  }

  let vc: THREE.BufferGeometry | null = null;
  if (vcVt.length) {
    vc = new THREE.BufferGeometry();
    vc.setAttribute('position', new THREE.Float32BufferAttribute(vcVt, 3));
  }
  return { nhom, vc, vatLieu, so: { matBang: nhom.children.length - vachKeO, vachKeO, tgMat, tgVach, dinhMon } };
};
