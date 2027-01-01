/**
 * QUẢN LÝ TÀI NGUYÊN (đợt 4, Phase R2-R3; tài liệu tài nguyên v2 mục 7): MỘT bộ nạp glTF cấu hình sẵn MeshoptDecoder + KTX2Loader
 * (bộ giải mã Basis CÙNG NGUỒN ở `/basis/` - không tải từ CDN ngoài), đọc manifest (đường dẫn có hash), hàng đợi tối đa 6 yêu cầu,
 * gộp yêu cầu trùng (cùng một Promise), thử lại có lùi dần, đếm tham chiếu (về 0 thì giải phóng hình học / vật liệu / texture).
 * Mô-đun này nạp ĐỘNG cùng `mo-hinh.ts` - không nằm trong gói tải ngay.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { docManifest, duongTaiNguyen, maTaiNguyen, taoDemThamChieu, taoHangDoi, thuLai, type Manifest } from '../loi/tai-nguyen';
import { NEN, layNenTang, type NguonTep } from '../nen-tang';
import { DUONG_BASIS, duocDungKtx2 } from '../nen-tang/do-hoa';

let boNap: GLTFLoader | null = null;
let manifest: Manifest | null = null;
/**
 * NT4 (30/11/2026): nguồn tài nguyên của NỀN đang chạy (`src/nen-tang/`). Web = URL công khai như trước; vỏ native = giao
 * thức `tg://` đọc khối đã mã hóa trong Rust (NT3). Chỗ NỐI duy nhất là `duongNen` bên dưới.
 */
let nguon: NguonTep | null = null;
/** CHỈ `models/` và `data/` nằm trong `tn.pak`. `/basis/` (bộ giải mã) và `/api/tep/` (mô hình người dùng nhập, ở R2) thì không. */
const TRONG_GOI = /^\/(models|data)\//;
const duongNen = (d: string): string => (nguon?.trongMay && TRONG_GOI.test(d) ? nguon.duong(d.replace(/^\/+/, '')) : d);
const hangDoi = taoHangDoi(6);
const daNap = new Map<string, Promise<GLTF | null>>();
/** Đợt 9 Q12: mô hình người dùng nhập (mã `tn-...`) -> đường dẫn tệp R2 qua `/api/tep/` (danh mục `/api/tai-nguyen`). */
const ngoai = new Map<string, { duong: string; tiLe: number }>();
export const datNgoai = (ds: ReadonlyArray<{ ma: string; tep: string; tiLe?: number }>): void => {
  for (const x of ds) if (/^tn-[a-z0-9]{6,20}$/.test(x.ma) && /^mo-hinh\/[0-9a-f]{64}\.glb$/.test(x.tep)) ngoai.set(x.ma, { duong: `/api/tep/${x.tep}`, tiLe: x.tiLe ?? 1 });
};
export const tiLeNgoai = (ma: string): number => ngoai.get(ma)?.tiLe ?? 1;
/**
 * Bản sao để đặt vào cảnh. Tệp nhập từ thư viện có ba con `lod0` / `lod1` / `lod2` (đợt 9 Q12) -> `THREE.LOD` đổi mức theo khoảng
 * cách (theo bán kính mô hình); hai mức phụ đánh dấu `khongVaCham` để lưới va chạm chỉ lấy mức chi tiết nhất.
 */
export const banSaoMau = (g: GLTF): THREE.Object3D => {
  const o = g.scene.clone(true);
  const muc = [0, 1, 2].map((i) => o.getObjectByName(`lod${i}`)).filter((x): x is THREE.Object3D => Boolean(x));
  if (muc.length < 2) return o;
  const r = new THREE.Box3().setFromObject(muc[0]).getSize(new THREE.Vector3()).length() / 2;
  const lod = new THREE.LOD();
  const kc = [0, Math.max(25, r * 12), Math.max(70, r * 35)];
  muc.forEach((m, i) => { m.removeFromParent(); if (i > 0) m.traverse((x) => { x.userData.khongVaCham = true; }); lod.addLevel(m, kc[i]); });
  o.add(lod);
  return o;
};

/**
 * Hình học của một lưới trong HỆ THẾ GIỚI, mọi thuộc tính ở dạng Float32. Tệp phát hành đã LƯỢNG TỬ HOÁ (KHR_mesh_quantization:
 * tọa độ là số nguyên 16 bit chuẩn hóa + phép co giãn ở nút): `applyMatrix4` thẳng lên mảng nguyên ghi số thực vào mảng số nguyên
 * -> tọa độ rác -> Rapier bẫy "unreachable" lúc dựng vật cản (lỗi đã gặp ở Phase R2-R3). Đổi về Float32 trước (getX giải chuẩn hóa).
 */
export const hinhTheGioi = (luoi: THREE.Mesh): THREE.BufferGeometry => {
  const g = luoi.geometry.clone();
  for (const [ten, a] of Object.entries(g.attributes)) {
    const tt = a as THREE.BufferAttribute;
    if (tt.array instanceof Float32Array && !tt.normalized && !(tt as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) continue;
    const ra = new Float32Array(tt.count * tt.itemSize);
    for (let i = 0; i < tt.count; i += 1) for (let k = 0; k < tt.itemSize; k += 1) ra[i * tt.itemSize + k] = tt.getComponent(i, k);
    g.setAttribute(ten, new THREE.BufferAttribute(ra, tt.itemSize));
  }
  return g.applyMatrix4(luoi.matrixWorld);
};

/** Giải phóng một cây vật thể: hình học, vật liệu, MỌI texture gắn trong vật liệu, skeleton (bone texture). */
export const huyDoiTuong = (goc: THREE.Object3D): void => {
  goc.traverse((o) => {
    const m = o as THREE.Mesh & THREE.SkinnedMesh;
    m.geometry?.dispose();
    if (m.isSkinnedMesh) m.skeleton?.dispose();
    for (const vl of [m.material].flat().filter(Boolean) as THREE.Material[]) {
      for (const k of Object.keys(vl)) { const v = (vl as unknown as Record<string, unknown>)[k] as THREE.Texture | undefined; if (v && (v as THREE.Texture).isTexture) v.dispose(); }
      vl.dispose();
    }
  });
};

const dem = taoDemThamChieu((ma) => {
  const p = daNap.get(ma);
  daNap.delete(ma);
  void p?.then((g) => { if (g) huyDoiTuong(g.scene); });
});

/** Gọi MỘT lần sau khi có renderer (KTX2 cần biết GPU hỗ trợ định dạng nén nào). */
let dangKhoiTao: Promise<void> | null = null;
export const khoiTao = (ve: THREE.WebGLRenderer): Promise<void> => (dangKhoiTao ??= khoiTaoMot(ve));
const khoiTaoMot = async (ve: THREE.WebGLRenderer): Promise<void> => {
  nguon = await layNenTang().then((n) => n.tep).catch(() => null);
  // NT4: KTX2 chỉ bật trong vỏ native (`duocDungKtx2`). Bản web giờ KHÔNG nạp bộ nạp KTX2 nữa - trước đây vẫn nạp (+ bộ giải
  // zstd, ~55 kB thô) dù ảnh KTX2 đang tắt ở `TN_KTX2`, tức là tải một bộ giải mã không bao giờ dùng tới. Hỏng thì vẫn nạp
  // được mô hình ảnh WebP như cũ.
  const coKtx2 = duocDungKtx2(NEN, ve.capabilities.isWebGL2 !== false);
  const [ktx2] = await Promise.all([
    coKtx2
      ? import('three/examples/jsm/loaders/KTX2Loader.js').then((m) => new m.KTX2Loader().setTranscoderPath(DUONG_BASIS).detectSupport(ve)).catch(() => null)
      : Promise.resolve(null),
    (async () => {
      try {
        // Giữ `cache: 'no-cache'` của bản web (manifest cache ngắn ở `_headers`); native thì `duongNen` đổi sang `tg://`.
        const tl = await fetch(duongNen('/models/manifest.json'), { cache: 'no-cache' });
        manifest = tl.ok ? docManifest(await tl.json()) : null;
      } catch { manifest = null; }
    })(),
  ]);
  const nap = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  boNap = ktx2 ? nap.setKTX2Loader(ktx2) : nap;
  // Móc cho bài thử `tools/thu/dot-nt4.mjs` (và gỡ lỗi): nền đang chạy, tài nguyên lấy ở đâu, KTX2 bật hay tắt.
  (globalThis as unknown as Record<string, unknown>).__taiNguyen = () => ({ ...soDo(), nen: NEN, trongMay: Boolean(nguon?.trongMay), ktx2: Boolean(ktx2) });
};

/**
 * Lấy một tài nguyên (mã 'xe-may' hoặc đường dẫn cũ '/models/xe-may.glb'). Tăng đếm tham chiếu; gọi `tra` khi thôi dùng.
 * Hỏng sau 3 lần thử thì `null` (nơi gọi dùng hình khối dự phòng như trước).
 */
export const lay = (vao: string, uuTien = 5): Promise<GLTF | null> => {
  const ma = maTaiNguyen(vao);
  dem.lay(ma);
  let p = daNap.get(ma);
  if (!p) {
    const nap = boNap ?? new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    p = hangDoi.them(() => thuLai(() => nap.loadAsync(ngoai.get(ma)?.duong ?? duongNen(duongTaiNguyen(manifest, ma)))), uuTien);
    daNap.set(ma, p);
  }
  return p;
};

export const tra = (vao: string): void => dem.tra(maTaiNguyen(vao));

/**
 * Biên dịch trước vật liệu của `vat` - không giật khung hình khi chúng hiện lần đầu. `dich` = cảnh sẽ chứa nó (đèn, sương mù quyết
 * định shader). Chờ tối đa `toiDa` ms: máy biên dịch chậm thì vào cảnh trước, phần còn lại xong sau.
 */
export const bienDichTruoc = async (ve: THREE.WebGLRenderer, vat: THREE.Object3D, may: THREE.Camera, dich: THREE.Scene | null = null, toiDa = 8000): Promise<void> => {
  let hen: ReturnType<typeof setTimeout> | undefined;
  const het = new Promise<void>((xong) => { hen = setTimeout(xong, toiDa); });
  try { await Promise.race([ve.compileAsync(vat, may, dich as THREE.Scene), het]); } catch { /* trình duyệt cũ: bỏ qua */ }
  clearTimeout(hen);
};

export const soDo = () => ({ dangChay: hangDoi.dangChay(), dangCho: hangDoi.dangCho(), daNap: daNap.size, coManifest: Boolean(manifest) });
