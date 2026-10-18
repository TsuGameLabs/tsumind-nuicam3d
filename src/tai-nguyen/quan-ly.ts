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

let boNap: GLTFLoader | null = null;
let manifest: Manifest | null = null;
const hangDoi = taoHangDoi(6);
const daNap = new Map<string, Promise<GLTF | null>>();

/**
 * Hình học của một lưới trong HỆ THẾ GIỚI, mọi thuộc tính ở dạng Float32. Tệp phát hành đã LƯỢNG TỬ HOÁ (KHR_mesh_quantization:
 * toạ độ là số nguyên 16 bit chuẩn hoá + phép co giãn ở nút): `applyMatrix4` thẳng lên mảng nguyên ghi số thực vào mảng số nguyên
 * -> toạ độ rác -> Rapier bẫy "unreachable" lúc dựng vật cản (lỗi đã gặp ở Phase R2-R3). Đổi về Float32 trước (getX giải chuẩn hoá).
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
  // Đợt 8 P3: bộ nạp KTX2 (+ bộ giải zstd, ~55 kB thô) nạp TRỄ song song với manifest - trước đây nằm trong gói khởi động dù ảnh
  // KTX2 đang tắt (`TN_KTX2`). Hỏng thì vẫn nạp được mô hình ảnh WebP.
  const [ktx2] = await Promise.all([
    import('three/examples/jsm/loaders/KTX2Loader.js').then((m) => new m.KTX2Loader().setTranscoderPath('/basis/').detectSupport(ve)).catch(() => null),
    (async () => {
      try {
        const tl = await fetch('/models/manifest.json', { cache: 'no-cache' });
        manifest = tl.ok ? docManifest(await tl.json()) : null;
      } catch { manifest = null; }
    })(),
  ]);
  const nap = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  boNap = ktx2 ? nap.setKTX2Loader(ktx2) : nap;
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
    p = hangDoi.them(() => thuLai(() => nap.loadAsync(duongTaiNguyen(manifest, ma))), uuTien);
    daNap.set(ma, p);
  }
  return p;
};

export const tra = (vao: string): void => dem.tra(maTaiNguyen(vao));

/** Biên dịch trước vật liệu của các cảnh vừa nạp - không giật khung hình khi chúng hiện lần đầu. */
export const bienDichTruoc = async (ve: THREE.WebGLRenderer, canh: THREE.Scene, may: THREE.Camera): Promise<void> => {
  try { await ve.compileAsync(canh, may); } catch { /* trình duyệt cũ: bỏ qua */ }
};

export const soDo = () => ({ dangChay: hangDoi.dangChay(), dangCho: hangDoi.dangCho(), daNap: daNap.size, coManifest: Boolean(manifest) });
