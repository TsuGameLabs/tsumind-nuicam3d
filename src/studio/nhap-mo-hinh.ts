/**
 * NHẬP MÔ HÌNH vào thư viện tài nguyên (đợt 9 Q12 - W4.3 "kiểm -> chuẩn hóa -> tối ưu -> lưu"), chạy TRONG TRÌNH DUYỆT của studio
 * (0 đồng, không máy chủ chuyển đổi). Nạp TRỄ khi mở hộp Nhập - không vào gói trò chơi.
 *   1. ĐỌC: GLB / glTF (kèm .bin + ảnh), OBJ (+ MTL + ảnh), FBX, DAE (SketchUp xuất ra) bằng bộ nạp của three.js.
 *   2. CHUẨN HOÁ: đơn vị -> mét (tự đoán theo kích thước nếu không chọn), trục Z-lên -> Y-lên, gốc ở ĐÁY GIỮA, pháp tuyến tính lại khi
 *      thiếu, chỉ giữ position / normal / uv / color, vật liệu về MeshStandardMaterial, ảnh tối đa 1024 px.
 *   3. TỐI ƯU: gộp đỉnh, 3 mức chi tiết (LOD 100% / 40% / 12% tam giác - `MeshoptSimplifier`), dedup + nén `EXT_meshopt_compression`
 *      (gltf-transform + MeshoptEncoder), khối bao. Nút gốc có ba con `lod0`, `lod1`, `lod2` - trò chơi dựng `THREE.LOD`.
 *   4. BÁO CÁO: tam giác trước / sau từng mức, dung lượng trước / sau, cảnh báo; ảnh xem trước WebP 160 px.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune } from '@gltf-transform/functions';
import { canhBaoNhap, doanDonVi, DON_VI, TI_LE_LOD, type BaoCaoNhap } from '../loi/thu-vien';
import { hinhTheGioi } from '../tai-nguyen/quan-ly';
import { anhXemTruoc } from './anh-xem';
import { chuoiNhiPhan } from '../loi/mang';

export interface TuyChonNhap { donVi: keyof typeof DON_VI | 'tu-dong'; zLen: boolean }
export interface KetQuaNhap { glb: Uint8Array; anh: Uint8Array | null; baoCao: BaoCaoNhap; kich: [number, number, number]; donVi: keyof typeof DON_VI; tenGoc: string; tamGiac: number }

const DUOI = /\.(glb|gltf|obj|fbx|dae|3dm)$/i;

/** Đọc tệp chính + tệp phụ (bin, mtl, ảnh) - các đường dẫn bên trong tệp chính trỏ về tệp người dùng chọn cùng lúc (theo tên). */
const docTep = async (tep: File[]): Promise<THREE.Object3D> => {
  const url = new Map<string, string>();
  for (const f of tep) url.set(f.name.toLowerCase(), URL.createObjectURL(f));
  const ql = new THREE.LoadingManager();
  ql.setURLModifier((u) => url.get(decodeURIComponent(u.split(/[\\/]/).pop() ?? '').toLowerCase()) ?? u);
  const chinh = ['glb', 'gltf', 'fbx', 'dae', '3dm', 'obj'].map((d) => tep.find((f) => f.name.toLowerCase().endsWith(`.${d}`))).find(Boolean);
  if (!chinh) throw new Error('Chưa chọn tệp mô hình (.glb, .gltf, .obj, .fbx, .dae, .3dm).');
  const u = url.get(chinh.name.toLowerCase())!;
  const ten = chinh.name.toLowerCase();
  const xong = new Promise<void>((r) => { ql.onLoad = () => r(); });
  let goc: THREE.Object3D;
  if (/\.(glb|gltf)$/.test(ten)) {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]);
    goc = (await new GLTFLoader(ql).setMeshoptDecoder(MeshoptDecoder).loadAsync(u)).scene;
  } else if (ten.endsWith('.fbx')) {
    const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
    goc = await new FBXLoader(ql).loadAsync(u);
  } else if (ten.endsWith('.3dm')) {
    // Đợt 9 Q19: Rhino .3dm qua rhino3dm (MIT, WASM cùng nguồn). Lưới có sẵn + lưới hiển thị đã lưu của Brep / Extrusion; NURBS chưa
    // có lưới hiển thị trong tệp thì bỏ qua (mở Rhino, bật Shaded rồi lưu lại).
    const [{ default: rhino3dm }, { default: wasm }] = await Promise.all([import('rhino3dm/rhino3dm.module.js'), import('rhino3dm/rhino3dm.wasm?url')]);
    const rh = await rhino3dm({ locateFile: () => wasm });
    const tepRh = rh.File3dm.fromByteArray(new Uint8Array(await chinh.arrayBuffer()));
    if (!tepRh) throw new Error('Không đọc được tệp .3dm.');
    goc = new THREE.Group();
    const nap = new THREE.BufferGeometryLoader();
    const bang = tepRh.objects();
    for (let i = 0; i < bang.count; i += 1) {
      const g = bang.get(i).geometry();
      const luoi: unknown[] = [];
      if (g instanceof rh.Mesh) luoi.push(g);
      else if (g instanceof rh.Brep) { const f = g.faces(); for (let k = 0; k < f.count; k += 1) { const m = f.get(k).getMesh(rh.MeshType.Any); if (m) luoi.push(m); } }
      else if (g instanceof rh.Extrusion) { const m = g.getMesh(rh.MeshType.Any); if (m) luoi.push(m); }
      for (const m of luoi) { const geo = nap.parse((m as { toThreejsJSON: () => unknown }).toThreejsJSON() as never); (goc as THREE.Group).add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#c8c8c8' }))); }
    }
    if (!(goc as THREE.Group).children.length) throw new Error('Tệp .3dm không có lưới hiển thị (mở bằng Rhino, chế độ Shaded, lưu lại rồi nhập).');
  } else if (ten.endsWith('.dae')) {
    const { ColladaLoader } = await import('three/examples/jsm/loaders/ColladaLoader.js');
    const kq = await new ColladaLoader(ql).loadAsync(u);
    if (!kq) throw new Error('Không đọc được tệp DAE.');
    goc = kq.scene;
  } else {
    const [{ OBJLoader }, { MTLLoader }] = await Promise.all([import('three/examples/jsm/loaders/OBJLoader.js'), import('three/examples/jsm/loaders/MTLLoader.js')]);
    const nap = new OBJLoader(ql);
    const mtl = tep.find((f) => f.name.toLowerCase().endsWith('.mtl'));
    if (mtl) { const vl = await new MTLLoader(ql).loadAsync(url.get(mtl.name.toLowerCase())!); vl.preload(); nap.setMaterials(vl); }
    goc = await nap.loadAsync(u);
  }
  // Ảnh (texture) nạp không đồng bộ sau khi có cây vật thể - chờ quản lý nạp báo xong (tối đa 15 giây) rồi mới thu hồi URL tạm.
  await Promise.race([xong, new Promise((r) => setTimeout(r, 15000))]);
  setTimeout(() => { for (const x of url.values()) URL.revokeObjectURL(x); }, 1000);
  return goc;
};

/** Ảnh texture về tối đa 1024 px (vẽ lại lên canvas). Ảnh có kênh trong suốt giữ PNG, còn lại JPEG (nhỏ hơn nhiều). */
const thuAnh = (t: THREE.Texture | null | undefined, trongSuot: boolean): THREE.Texture | null => {
  const img = t?.image as (HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined);
  if (!t || !img || !('width' in img) || !img.width) return t ?? null;
  const k = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  c.getContext('2d')!.drawImage(img as CanvasImageSource, 0, 0, c.width, c.height);
  const ra = new THREE.CanvasTexture(c);
  ra.flipY = t.flipY; ra.wrapS = t.wrapS; ra.wrapT = t.wrapT; ra.colorSpace = t.colorSpace;
  ra.userData.mimeType = trongSuot ? 'image/png' : 'image/jpeg';
  return ra;
};
const chuanVatLieu = (m: THREE.Material | undefined): THREE.MeshStandardMaterial => {
  const g = (m ?? {}) as THREE.MeshStandardMaterial & THREE.MeshPhongMaterial;
  const trongSuot = Boolean(g.transparent || (g.opacity ?? 1) < 1 || g.alphaTest);
  return new THREE.MeshStandardMaterial({
    name: g.name, color: g.color ? g.color.clone() : new THREE.Color('#cccccc'), map: thuAnh(g.map, trongSuot),
    transparent: trongSuot, opacity: g.opacity ?? 1, alphaTest: g.alphaTest ?? 0, side: g.side ?? THREE.FrontSide,
    roughness: g.roughness ?? 0.8, metalness: g.metalness ?? 0, vertexColors: Boolean(g.vertexColors),
    // ST11: giữ phát sáng (LED, đèn) + bản đồ nhám (mài mòn của trình dựng).
    emissive: g.emissive ? g.emissive.clone() : new THREE.Color(0), emissiveIntensity: g.emissiveIntensity ?? 1,
    roughnessMap: g.roughnessMap ? thuAnh(g.roughnessMap, false) : null,
  });
};

/** Gom mọi lưới về hình học hệ thế giới (Float32), mỗi nhóm vật liệu một lưới, chỉ giữ thuộc tính cần. */
const phang = (goc: THREE.Object3D): THREE.Mesh[] => {
  goc.updateMatrixWorld(true);
  const ra: THREE.Mesh[] = [];
  goc.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.getAttribute('position')) return;
    const g0 = hinhTheGioi(m);
    for (const k of Object.keys(g0.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g0.deleteAttribute(k);
    const vls = [m.material].flat();
    const nhom = g0.groups.length > 1 && vls.length > 1 ? g0.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
    for (const n of nhom) {
      let g = g0;
      if (nhom.length > 1) {
        // Tách theo nhóm vật liệu: lấy đúng đoạn chỉ số (hoặc đỉnh) của nhóm.
        const ix = g0.index ? Array.from(g0.index.array).slice(n.start, n.start + n.count) : Array.from({ length: Math.min(n.count, g0.attributes.position.count - n.start) }, (_, i) => n.start + i);
        g = g0.clone(); g.setIndex(ix); g.clearGroups();
      }
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      ra.push(new THREE.Mesh(g, chuanVatLieu(vls[n.materialIndex ?? 0])));
    }
  });
  return ra;
};

const soTamGiac = (ds: THREE.Mesh[]) => ds.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);

/**
 * Một mức chi tiết: mỗi lưới rút còn `tiLe` số tam giác, dùng CHUNG đỉnh với mức 0. Rút trên chỉ số đã GỘP THEO VỊ TRÍ (đỉnh tách vì
 * pháp tuyến / UV khác nhau coi là một) - không thì mọi đường may thành "biên" và mô hình ít đa giác nhiều mảnh không rút được; mức xa
 * chấp nhận sai lệch nhỏ ở đường may UV.
 */
const rutGon = (ds: THREE.Mesh[], tiLe: number, cheo: number): THREE.Mesh[] => ds.flatMap((m) => {
  const g = m.geometry;
  if (tiLe >= 1 || !g.index) return [new THREE.Mesh(g, m.material)];
  // Mức xa bỏ hẳn chi tiết nhỏ hơn 1% / 5% cỡ mô hình (đinh, tay nắm, viền cửa) - mắt không thấy, tiết kiệm nhiều lượt vẽ.
  g.computeBoundingBox();
  if (g.boundingBox!.getSize(new THREE.Vector3()).length() < cheo * (tiLe > 0.3 ? 0.01 : 0.05)) return [];
  const ix = new Uint32Array(g.index.array);
  const vt = g.attributes.position.array as Float32Array;
  const dich = Math.max(3, Math.floor((ix.length * tiLe) / 3) * 3);
  const goc = new Map<string, number>();
  const chuan = new Uint32Array(g.attributes.position.count);
  for (let i = 0; i < chuan.length; i += 1) {
    const k = `${Math.round(vt[i * 3] * 1e4)},${Math.round(vt[i * 3 + 1] * 1e4)},${Math.round(vt[i * 3 + 2] * 1e4)}`;
    const c = goc.get(k);
    if (c === undefined) { goc.set(k, i); chuan[i] = i; } else chuan[i] = c;
  }
  // Sai số TUYỆT ĐỐI theo cỡ cả mô hình (1% / 4% đường chéo): mảnh nhỏ được rút mạnh, mảnh lớn giữ dáng.
  // Bỏ THÀNH PHẦN LIÊN THÔNG nhỏ (mô hình kiến trúc là các khối hộp kín - meshopt không rút được hộp, nên mức xa bỏ hẳn hộp nhỏ:
  // đồ nội thất, khung cửa, bậc nhỏ). Nối tam giác qua đỉnh chung (đã gộp theo vị trí), hộp bao từng thành phần.
  const cha = Uint32Array.from(chuan, (_, i) => i);
  const tim = (i: number): number => { while (cha[i] !== i) { cha[i] = cha[cha[i]]; i = cha[i]; } return i; };
  for (let t = 0; t < ix.length; t += 3) { const a = tim(chuan[ix[t]]); for (const k of [1, 2]) { const b = tim(chuan[ix[t + k]]); if (a !== b) cha[b] = a; } }
  const hop = new Map<number, number[]>();
  for (let i = 0; i < chuan.length; i += 1) {
    const r = tim(chuan[i]); const h = hop.get(r) ?? [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 3; k += 1) { h[k] = Math.min(h[k], vt[i * 3 + k]); h[k + 3] = Math.max(h[k + 3], vt[i * 3 + k]); }
    hop.set(r, h);
  }
  const nguong = cheo * (tiLe > 0.3 ? 0.03 : 0.1);
  const giu: number[] = [];
  for (let t = 0; t < ix.length; t += 3) { const h = hop.get(tim(chuan[ix[t]]))!; if (Math.hypot(h[3] - h[0], h[4] - h[1], h[5] - h[2]) >= nguong) giu.push(chuan[ix[t]], chuan[ix[t + 1]], chuan[ix[t + 2]]); }
  if (!giu.length) return [];
  const [moi] = giu.length <= dich ? [Uint32Array.from(giu)] : MeshoptSimplifier.simplify(Uint32Array.from(giu), vt, 3, dich, cheo * (tiLe > 0.3 ? 0.01 : 0.04), ['ErrorAbsolute']);
  // Rút không được bao nhiêu (khối hộp ít mặt - mọi bước gộp đều vượt sai số): dùng lại chỉ số mức trên, tệp không phình.
  if (moi.length > ix.length * 0.9) return [new THREE.Mesh(g, m.material)];
  const g2 = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) g2.setAttribute(k, a);
  g2.setIndex(new THREE.BufferAttribute(moi, 1));
  return [new THREE.Mesh(g2, m.material)];
});

export const nhapMoHinh = async (tep: File[], tc: TuyChonNhap): Promise<KetQuaNhap> => {
  if (!tep.some((f) => DUOI.test(f.name))) throw new Error('Chưa chọn tệp mô hình (.glb, .gltf, .obj, .fbx, .dae).');
  const goc = await docTep(tep);
  return toiUuDoiTuong(goc, { ...tc, tenGoc: (tep.find((f) => DUOI.test(f.name))?.name ?? 'mo-hinh').slice(0, 200), coTruoc: tep.reduce((a, f) => a + f.size, 0) });
};

/**
 * Bước 2-4 của đường ống cho MỘT đối tượng three.js đã có (tệp nhập, hoặc mô hình của trình dựng ST11): chuẩn hóa -> LOD -> GLB meshopt
 * -> ảnh xem trước. `extras` gắn vào nút gốc `mau` (userData -> extras glTF; ST11 lưu tài liệu dựng để "Đổi kiểu dáng" mở lại).
 */
export const toiUuDoiTuong = async (goc: THREE.Object3D, tc: TuyChonNhap & { tenGoc: string; coTruoc: number; extras?: Record<string, unknown> }): Promise<KetQuaNhap> => {
  const coTruoc = tc.coTruoc;
  const ds = phang(goc);
  if (!ds.length) throw new Error('Tệp không có lưới tam giác nào.');
  const tamGiacTruoc = soTamGiac(ds);
  if (tamGiacTruoc > 1_500_000) throw new Error(`Mô hình ${Math.round(tamGiacTruoc).toLocaleString('vi-VN')} tam giác - quá lớn để nhập (tối đa 1,5 triệu).`);
  // Chuẩn hóa: trục, đơn vị, gốc ở đáy giữa.
  const xoay = new THREE.Matrix4().makeRotationX(tc.zLen ? -Math.PI / 2 : 0);
  for (const m of ds) m.geometry.applyMatrix4(xoay);
  const hop0 = new THREE.Box3(); for (const m of ds) { m.geometry.computeBoundingBox(); hop0.union(m.geometry.boundingBox!); }
  const s0 = hop0.getSize(new THREE.Vector3());
  const donVi = tc.donVi === 'tu-dong' ? doanDonVi(Math.max(s0.x, s0.y, s0.z)) : tc.donVi;
  const k = DON_VI[donVi];
  const dich = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-(hop0.min.x + hop0.max.x) / 2, -hop0.min.y, -(hop0.min.z + hop0.max.z) / 2));
  for (const m of ds) { m.geometry.applyMatrix4(dich); m.geometry = mergeVertices(m.geometry, 1e-5); }
  const kich: [number, number, number] = [s0.x * k, s0.y * k, s0.z * k];
  // LOD + xuất GLB.
  await MeshoptSimplifier.ready;
  const goc2 = new THREE.Group(); goc2.name = 'mau';
  if (tc.extras) goc2.userData = { ...tc.extras };
  const muc = TI_LE_LOD.map((tl, i) => { const g = new THREE.Group(); g.name = `lod${i}`; for (const m of rutGon(ds, tl, Math.hypot(kich[0], kich[1], kich[2]))) g.add(m); goc2.add(g); return g; });
  const tamGiacSau = muc.map((g) => Math.round(soTamGiac(g.children as THREE.Mesh[])));
  const tho = await new GLTFExporter().parseAsync(goc2, { binary: true, onlyVisible: false }) as ArrayBuffer;
  await MeshoptEncoder.ready;
  const io = new WebIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.readBinary(new Uint8Array(tho));
  await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const glb = await io.writeBinary(doc);
  const anhB = await anhXemTruoc(muc[0]).catch(() => null);
  const baoCao0 = { tamGiacTruoc: Math.round(tamGiacTruoc), tamGiacSau, coTruoc: coTruoc || glb.length, coSau: glb.length };
  return {
    glb, anh: anhB ? new Uint8Array(await anhB.arrayBuffer()) : null, kich, donVi, tamGiac: tamGiacSau[0],
    tenGoc: tc.tenGoc,
    baoCao: { ...baoCao0, canhBao: canhBaoNhap(baoCao0, kich) },
  };
};

/** Base64 của mảng byte (gửi qua JSON tới Worker), từng khúc 32 kB cho khỏi tràn ngăn xếp. */
export const sangBase64 = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += chuoiNhiPhan(b.subarray(i, i + 0x8000));
  return btoa(s);
};
