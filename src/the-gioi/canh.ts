/**
 * DỰNG CẢNH (three.js): lưới địa hình từ lưới độ cao, bầu trời, sương mù, ánh sáng, viền ranh giới.
 *
 * Giai đoạn 1: địa hình chia ô nhiều mức chi tiết, phủ ảnh vệ tinh Sentinel-2; mặt hồ; cột mốc địa danh.
 */
import { boQuaVatAn } from './ma-tran';
import * as THREE from 'three';
import { LOP_XE_MINH } from '../loi/anh-sang';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';
import type { RanhGioi } from '../loi/ranh-gioi';

/** Bảng màu theo độ cao (mét) - đồng ruộng, chân núi, rừng, đá. Màu TẠM cho tới khi có ảnh vệ tinh. */
const BAC_MAU: Array<[number, THREE.Color]> = [
  [0, new THREE.Color('#7fa35a')],
  [25, new THREE.Color('#8fae5e')],
  [120, new THREE.Color('#5f8f4a')],
  [350, new THREE.Color('#3f7340')],
  [600, new THREE.Color('#4f7a52')],
  [720, new THREE.Color('#8a8f7c')],
];

const mauTheoCao = (h: number, ra: THREE.Color): THREE.Color => {
  for (let i = 1; i < BAC_MAU.length; i += 1) {
    if (h <= BAC_MAU[i][0]) {
      const [h0, m0] = BAC_MAU[i - 1];
      const [h1, m1] = BAC_MAU[i];
      return ra.copy(m0).lerp(m1, (h - h0) / (h1 - h0));
    }
  }
  return ra.copy(BAC_MAU[BAC_MAU.length - 1][1]);
};

/** Cạnh một Ô địa hình tính bằng số ô lưới (64 ô x 30 m = 1.920 m). */
const CANH_O = 64;
/** Các mức chi tiết: [bước lấy mẫu, khoảng cách bắt đầu dùng (mét)]. Mức đầu là lưới gốc 30 m. */
const MUC: Array<[number, number]> = [[1, 0], [2, 2600], [4, 5200], [8, 9000]];
/** Váy rủ quanh mép ô (mét) - che khe hở giữa hai ô đang ở hai mức chi tiết khác nhau. */
const VAY = 40;

/**
 * Lưới của MỘT ô ở một bước lấy mẫu. Đỉnh lấy THẲNG từ lưới độ cao (không nội suy) nên mép hai ô kề nhau trùng khít ở cùng
 * mức; khác mức thì váy che. UV theo toàn xã (u: tây -> đông, v: 1 ở BẮC) để ảnh vệ tinh phủ liền mạch qua mọi ô.
 */
const hinhO = (d: DiaHinh, c0: number, r0: number, c1: number, r1: number, buoc: number, coMau: boolean): THREE.BufferGeometry => {
  const cs: number[] = [];
  for (let c = c0; c < c1; c += buoc) cs.push(c);
  cs.push(c1);
  const rs: number[] = [];
  for (let r = r0; r < r1; r += buoc) rs.push(r);
  rs.push(r1);
  const nc = cs.length;
  const nr = rs.length;
  const vt: number[] = [];
  const uv: number[] = [];
  const mau: number[] = [];
  const chiSo: number[] = [];
  const m = new THREE.Color();
  const day = (c: number, r: number, ha: number) => {
    const h = d.cao[r * d.cot + c];
    vt.push(d.x0 + c * d.buoc, h - ha, d.z0 + r * d.buoc);
    uv.push(c / (d.cot - 1), 1 - r / (d.hang - 1));
    if (coMau) { mauTheoCao(h, m); mau.push(m.r, m.g, m.b); }
  };
  for (let j = 0; j < nr; j += 1) for (let i = 0; i < nc; i += 1) day(cs[i], rs[j], 0);
  for (let j = 0; j < nr - 1; j += 1) {
    for (let i = 0; i < nc - 1; i += 1) {
      const a = j * nc + i;
      chiSo.push(a, a + nc, a + 1, a + 1, a + nc, a + nc + 1);
    }
  }
  // Váy: lặp lại vòng đỉnh mép, hạ xuống VAY mét, nối với mép bằng một dải tam giác.
  const mep: Array<[number, number, number]> = [];
  for (let i = 0; i < nc; i += 1) mep.push([cs[i], rs[0], i]);
  for (let j = 1; j < nr; j += 1) mep.push([cs[nc - 1], rs[j], j * nc + nc - 1]);
  for (let i = nc - 2; i >= 0; i -= 1) mep.push([cs[i], rs[nr - 1], (nr - 1) * nc + i]);
  for (let j = nr - 2; j >= 1; j -= 1) mep.push([cs[0], rs[j], j * nc]);
  const goc = vt.length / 3;
  for (const [c, r] of mep) day(c, r, VAY);
  for (let k = 0; k < mep.length; k += 1) {
    const k2 = (k + 1) % mep.length;
    const a = mep[k][2];
    const b2 = mep[k2][2];
    chiSo.push(a, goc + k, b2, b2, goc + k, goc + k2);
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  hinh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (coMau) hinh.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  hinh.setIndex(chiSo);
  hinh.computeVertexNormals();
  return hinh;
};

/**
 * ĐỊA HÌNH CHIA Ô + NHIỀU MỨC CHI TIẾT (Giai đoạn 1 - báo cáo Giai đoạn 0 chỉ ra một lưới 383 nghìn tam giác là quá nặng).
 * Mỗi ô là một `THREE.LOD`: gần dùng lưới gốc, xa dần thưa đi 2/4/8 lần; three.js tự loại ô ngoài tầm nhìn.
 * `anh` = ảnh vệ tinh; chưa có (đang tải / tải hỏng) thì tô màu theo độ cao như Giai đoạn 0.
 */
/** Đổi hệ số khoảng cách của MỌI ô địa hình (mức đồ họa) - khoảng cách gốc giữ ở `userData`. */
export const datHeSoLod = (nhom: THREE.Group, heSo: number): void => {
  for (const con of nhom.children) {
    if (!(con instanceof THREE.LOD)) continue;
    con.levels.forEach((m, i) => { m.distance = MUC[i][1] * heSo; });
  }
};

export interface TuyChonDiaHinh {
  /** Chỉ dựng các vùng [c0, r0, c1, r1] (chỉ số đỉnh) - lớp vành đai khoét lõi (kế hoạch R3). Không nêu = cả lưới. */
  vung?: Array<[number, number, number, number]>;
  /** Bước lấy mẫu nhỏ nhất (máy yếu: 2 = lưới thưa gấp đôi). */
  buocMin?: number;
  /** Tên nhóm (mặc định `dia-hinh`). */
  ten?: string;
}
export const dungDiaHinh = (d: DiaHinh, anh: THREE.Texture | null, tc: TuyChonDiaHinh = {}): THREE.Group => {
  const nhom = new THREE.Group();
  nhom.name = tc.ten ?? 'dia-hinh';
  const muc = MUC.filter(([b]) => b >= (tc.buocMin ?? 1));
  const vl = anh
    ? new THREE.MeshLambertMaterial({ map: anh })
    : new THREE.MeshLambertMaterial({ vertexColors: true });
  if (anh) themChiTietGan(vl);
  // Váy nhìn từ dưới lên phải thấy được.
  vl.side = THREE.DoubleSide;
  for (const [vc0, vr0, vc1, vr1] of tc.vung ?? [[0, 0, d.cot - 1, d.hang - 1]]) for (let r0 = vr0; r0 < vr1; r0 += CANH_O) {
    for (let c0 = vc0; c0 < vc1; c0 += CANH_O) {
      const c1 = Math.min(vc1, c0 + CANH_O);
      const r1 = Math.min(vr1, r0 + CANH_O);
      const lod = new THREE.LOD();
      for (const [buoc, xa] of muc) lod.addLevel(new THREE.Mesh(hinhO(d, c0, r0, c1, r1, buoc, !anh), vl), xa);
      // LOD đo khoảng cách tới GỐC của nó: đặt gốc ở tâm ô, đẩy ngược các lưới con về tọa độ cảnh.
      const tx = d.x0 + ((c0 + c1) / 2) * d.buoc;
      const tz = d.z0 + ((r0 + r1) / 2) * d.buoc;
      const ty = d.cao[Math.round((r0 + r1) / 2) * d.cot + Math.round((c0 + c1) / 2)];
      lod.position.set(tx, ty, tz);
      for (const con of lod.children) con.position.set(-tx, -ty, -tz);
      nhom.add(lod);
    }
  }
  return nhom;
};

/**
 * CHI TIẾT MẶT ĐẤT KHI NHÌN GẦN (Giai đoạn 2, mục 8.1): ảnh vệ tinh 10 m/điểm ảnh nhòe thành mảng màu phẳng khi đứng sát.
 * Nhân màu ảnh với một họa tiết nhiễu lát lặp theo tọa độ thế giới - đậm ở gần, tắt dần ngoài 260 m - để mặt đất có "hạt"
 * mà không tốn thêm ảnh nào. Chất liệu thật theo từng loại đất (mục 6.4) thay vào sau.
 */
const themChiTietGan = (vl: THREE.MeshLambertMaterial): void => {
  const co = 128;
  const o = document.createElement('canvas');
  o.width = co;
  o.height = co;
  const b = o.getContext('2d') as CanvasRenderingContext2D;
  const anh = b.createImageData(co, co);
  for (let i = 0; i < co * co; i += 1) {
    const v = 90 + Math.random() * 165;
    anh.data.set([v, v, v, 255], i * 4);
  }
  b.putImageData(anh, 0, 0);
  // Làm mềm một lượt để hạt không gắt như nhiễu tivi.
  b.filter = 'blur(0.6px)';
  b.drawImage(o, 0, 0);
  const nhieu = new THREE.CanvasTexture(o);
  nhieu.wrapS = THREE.RepeatWrapping;
  nhieu.wrapT = THREE.RepeatWrapping;
  vl.onBeforeCompile = (sh) => {
    sh.uniforms.chiTiet = { value: nhieu };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTheGioi;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTheGioi = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D chiTiet;\nvarying vec3 vTheGioi;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float kcGan = distance(vTheGioi, cameraPosition);
        float gan = 1.0 - smoothstep(60.0, 260.0, kcGan);
        // Mái tôn / sân bê tông trên ảnh vệ tinh là điểm ảnh gần TRẮNG; phóng to thành mặt đất dưới chân thì cả khoảnh sân trắng
        // bệch (đo 13/10/2026 tại trụ sở xã: 192, 208, 225). Ở gần, điểm ảnh sáng mà ít màu được kéo về màu nền sân.
        float sangDat = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float lonNhat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float itMau = 1.0 - smoothstep(0.35, 0.55, (lonNhat - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(lonNhat, 0.001));
        float trangBech = smoothstep(0.26, 0.46, sangDat) * itMau * (1.0 - smoothstep(180.0, 700.0, kcGan));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.30, 0.25), trangBech * 0.9);
        float hatMin = texture2D(chiTiet, vTheGioi.xz * 0.11).r;
        float hatTo = texture2D(chiTiet, vTheGioi.xz * 0.013).r;
        // Hai hệ số có TRUNG BÌNH = 1 (hạt nhiễu trung bình 0,68): lớp chi tiết chỉ thêm hạt, không làm mặt đất sáng lên.
        diffuseColor.rgb *= mix(1.0, 0.62 + 0.56 * hatMin, gan) * (0.865 + 0.2 * hatTo);`);
  };
};

/**
 * Bộ lấy mẫu màu ảnh vệ tinh theo tọa độ cảnh (cho luật sinh cây). Trả `null` nếu trình duyệt không cho đọc điểm ảnh.
 * Ảnh phủ đúng khung lưới độ cao: u = tây -> đông, hàng 0 của ảnh = BẮC.
 */
export const taoBoLayMau = (anh: THREE.Texture, d: DiaHinh): ((x: number, z: number) => [number, number, number]) | null => {
  try {
    const hinh = anh.image as HTMLImageElement;
    const o = document.createElement('canvas');
    o.width = hinh.width;
    o.height = hinh.height;
    const b = o.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    b.drawImage(hinh, 0, 0);
    const dl = b.getImageData(0, 0, o.width, o.height).data;
    return (x, z) => {
      const px = Math.min(o.width - 1, Math.max(0, Math.floor(((x - d.x0) / d.rong) * o.width)));
      const py = Math.min(o.height - 1, Math.max(0, Math.floor(((z - d.z0) / d.dai) * o.height)));
      const i = (py * o.width + px) * 4;
      return [dl[i], dl[i + 1], dl[i + 2]];
    };
  } catch {
    return null;
  }
};

/** Nạp ảnh vệ tinh; hỏng (mạng, định dạng) thì trả `null` để cảnh lùi về tô màu theo độ cao - không treo trang. */
export const napAnhVeTinh = (duong: string): Promise<THREE.Texture | null> =>
  new Promise((xong) => {
    new THREE.TextureLoader().load(duong, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      // Đợt 9 Q14-Q17 (TER-10): lọc dị hướng tối đa (three.js tự kẹp theo GPU) + mipmap - ảnh vệ tinh hết nhòe ở tầm trung khi nhìn xiên.
      t.anisotropy = 16;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      xong(t);
    }, undefined, () => xong(null));
  });

/** Mặt hồ: đa giác phẳng ở đúng mực nước, trong mờ. Nhô 5 cm trên bờ để không nhấp nháy với mặt đất. */
export const dungMatNuoc = (ho: Array<{ muc: number; vong: Array<[number, number]> }>): THREE.Group => {
  const nhom = new THREE.Group();
  nhom.name = 'mat-nuoc';
  const vl = new THREE.MeshLambertMaterial({ color: 0x2f7fb8, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  for (const h of ho) {
    if (h.vong.length < 3) continue;
    // Shape nằm trên mặt phẳng XY; đặt (x, -z) rồi xoay -90 độ quanh X để về đúng (x, y, z) của cảnh.
    const hinh = new THREE.ShapeGeometry(new THREE.Shape(h.vong.map(([x, z]) => new THREE.Vector2(x, -z))));
    hinh.rotateX(-Math.PI / 2);
    const luoi = new THREE.Mesh(hinh, vl);
    luoi.position.y = h.muc + 0.05;
    luoi.renderOrder = 1;
    nhom.add(luoi);
  }
  return nhom;
};

/** Viền ranh giới: nét đứt đỏ bám địa hình, nâng 6 m để không chìm vào sườn núi (mục 3.1). */
export const dungRanhGioi = (r: RanhGioi, d: DiaHinh): THREE.Group => {
  const nhom = new THREE.Group();
  nhom.name = 'ranh-gioi';
  for (const v of r.vong) {
    const diem: THREE.Vector3[] = [];
    for (let i = 0; i < v.length; i += 1) {
      const [x0, z0] = v[i];
      const [x1, z1] = v[(i + 1) % v.length];
      // Chia nhỏ từng cạnh ~40 m để đường bám theo địa hình thay vì xuyên qua đồi.
      const doan = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 40));
      for (let k = 0; k < doan; k += 1) {
        const x = x0 + ((x1 - x0) * k) / doan;
        const z = z0 + ((z1 - z0) * k) / doan;
        diem.push(new THREE.Vector3(x, caoTai(d, x, z) + 6, z));
      }
    }
    if (diem.length) diem.push(diem[0].clone());
    const duong = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(diem),
      new THREE.LineDashedMaterial({ color: 0xff2a2a, dashSize: 30, gapSize: 18, fog: false })
    );
    duong.computeLineDistances();
    nhom.add(duong);
  }
  return nhom;
};

export const dungCanh = (): { canh: THREE.Scene; matTroi: THREE.DirectionalLight; moiTruong: THREE.HemisphereLight } => {
  const canh = new THREE.Scene();
  boQuaVatAn(canh);
  const troi = new THREE.Color('#9fc7e8');
  canh.background = troi.clone();
  canh.fog = new THREE.Fog(troi.clone(), 900, 9000);
  const moiTruong = new THREE.HemisphereLight(0xdfeeff, 0x566b3f, 1.1);
  // AS1 (c): thân xe người chơi nằm ở lớp riêng (`LOP_XE_MINH`) để đèn pha của chính nó không soi vào mình - mọi nguồn sáng
  // CHUNG phải bật thêm lớp đó, không thì xe tối om.
  moiTruong.layers.enable(LOP_XE_MINH);
  canh.add(moiTruong);
  const matTroi = new THREE.DirectionalLight(0xfff2d6, 1.6);
  matTroi.layers.enable(LOP_XE_MINH);
  matTroi.position.set(-3000, 4000, 2000);
  canh.add(matTroi);
  canh.add(matTroi.target);
  return { canh, matTroi, moiTruong };
};
