/**
 * PIPELINE TÀI NGUYÊN (đợt 4, Phase R2 - theo tài liệu tài nguyên v2 mục 6). Chạy: `npm run tai-nguyen`.
 *
 *   tai-nguyen-goc/models/*.glb   (bản THÔ do Blender xuất - `npm run mo-hinh` ghi vào đây)
 *        │  dedup, prune, resample hoạt ảnh (bỏ khoá thừa / kênh đứng yên), quantize (KHR_mesh_quantization),
 *        │  nén hình học Meshopt (EXT_meshopt_compression), ảnh -> KTX2 (Basis: UASTC cho normal map, ETC1S cho màu, có mipmap)
 *        ▼
 *   public/models/<ten>.<hash8>.glb  +  public/models/manifest.json  (id -> đường dẫn có hash, cỡ, tam giác, phiên bản)
 *
 * Tên tệp có HASH nội dung => cache vĩnh viễn an toàn (`_headers`: immutable); manifest cache ngắn. Ảnh KTX2 cần `basisu` (Basis
 * Universal) - bản di động không cần sudo: `apt-get download gpu-basis-universal && dpkg -x *.deb ~/tools/basisu`, hoặc đặt biến
 * BASISU. Thiếu `basisu` thì GIỮ ảnh WebP gốc (vẫn nén hình học) và báo ra màn hình.
 * Kiểm: mỗi tệp đầu ra đọc lại được bằng chính glTF-Transform (giải nén Meshopt) và còn đủ tên lưới / tên hoạt ảnh của bản thô.
 */
import { readFile, writeFile, readdir, rm, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, basename } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, resample, quantize, meshopt, sparse } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const GOC = resolve(process.env.TN_GOC ?? 'tai-nguyen-goc/models');
const RA = resolve(process.env.TN_RA ?? 'public/models');
const PHIEN_BAN = 1;
// KTX2 TẮT MẶC ĐỊNH (16/10/2026, đo trên production): bộ giải mã Basis (Emscripten + embind) tạo hàm từ CHUỖI trong worker -> CSP
// `script-src 'self' 'wasm-unsafe-eval'` của trang chặn ('unsafe-eval' không được phép), trang treo ở màn tải. Máy dev không có CSP nên
// không thấy. Không nới CSP (làm yếu bảo mật - đợt G); giữ ảnh WebP trong tệp (EXT_texture_webp), Meshopt vẫn chạy (không cần eval).
// Bật lại bằng TN_KTX2=1 CHỈ khi đã có bộ giải mã không cần eval và đã thử trên bản phát hành có CSP.
const BASISU = process.env.TN_KTX2 === '1' ? process.env.BASISU ?? [join(process.env.HOME ?? '', 'tools/basisu/usr/bin/basisu'), '/usr/bin/basisu'].find((p) => existsSync(p)) : undefined;

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

/** Ảnh -> KTX2 bằng basisu. `uastc` cho normal map (ETC1S làm vỡ chi tiết pháp tuyến), ETC1S cho ảnh màu. */
const sangKtx2 = async (anh, uastc) => {
  const tam = join(tmpdir(), `tn-${process.pid}-${Math.random().toString(36).slice(2)}`);
  await mkdir(tam, { recursive: true });
  const png = join(tam, 'a.png');
  await sharp(Buffer.from(anh)).png().toFile(png);
  const ra = join(tam, 'a.ktx2');
  execFileSync(BASISU, ['-ktx2', '-mipmap', ...(uastc ? ['-uastc', '-uastc_level', '2'] : ['-q', '160']), '-file', png, '-output_file', ra], { stdio: 'ignore' });
  const kq = await readFile(ra);
  await rm(tam, { recursive: true, force: true });
  return new Uint8Array(kq);
};

const tenLuoi = (doc) => doc.getRoot().listMeshes().map((m) => m.getName()).sort();
/** Tên MỌI nút - mốc rỗng của xe (`yen`, `tay-trai`...) và xương nhân vật là HỢP ĐỒNG; `prune` mặc định XOÁ nút lá rỗng. */
const tenNut = (doc) => doc.getRoot().listNodes().map((n) => n.getName()).sort();
const tenHoatAnh = (doc) => doc.getRoot().listAnimations().map((a) => a.getName()).sort();

const tep = (await readdir(GOC)).filter((f) => f.endsWith('.glb')).sort();
if (!tep.length) throw new Error(`Không có tệp thô trong ${GOC} - chạy npm run mo-hinh trước.`);
if (!BASISU) console.warn('KTX2 tắt (TN_KTX2 != 1) hoặc thiếu basisu: giữ ảnh WebP, chỉ nén hình học.');

// Xoá bản có hash cũ (giữ tệp không phải mô hình nếu có).
for (const f of await readdir(RA)) if (/^.+\.[0-9a-f]{8}\.glb$/.test(f) || (f.endsWith('.glb') && tep.includes(f))) await rm(join(RA, f));

const manifest = { phienBan: PHIEN_BAN, tep: {} };
let tongTho = 0;
let tongRa = 0;
for (const f of tep) {
  const id = basename(f, '.glb');
  const tho = await readFile(join(GOC, f));
  const doc = await io.readBinary(new Uint8Array(tho));
  const [luoi0, hoat0, nut0] = [tenLuoi(doc), tenHoatAnh(doc), tenNut(doc)];
  await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), resample({ tolerance: 1e-4 }), prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }));
  // Ảnh -> KTX2.
  if (BASISU) {
    const phap = new Set(doc.getRoot().listMaterials().map((m) => m.getNormalTexture()).filter(Boolean));
    let coKtx = false;
    for (const t of doc.getRoot().listTextures()) {
      const anh = t.getImage();
      if (!anh || t.getMimeType() === 'image/ktx2') continue;
      t.setImage(await sangKtx2(anh, phap.has(t))).setMimeType('image/ktx2').setURI('');
      coKtx = true;
    }
    if (coKtx) {
      doc.createExtension(KHRTextureBasisu).setRequired(true);
      for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === 'EXT_texture_webp') e.dispose();
    }
  }
  // `sparse`: khoá hình khuôn mặt / biểu cảm (đợt 4 Phase B2) chỉ dời vùng đầu - lưu THƯA thay vì đủ mọi đỉnh của cả thân.
  // Meshopt mức `high` (đợt 4 Phase B5, đo 16/10): bật bộ lọc (pháp tuyến bát diện, quaternion, mũ) - bản nữ gzip 1.052 -> 847 kB,
  // cùng độ chính xác lượng tử. Bộ giải mã MeshoptDecoder của three.js hiểu đủ các bộ lọc này (không cần eval - CSP an toàn).
  await doc.transform(sparse({ ratio: 1 / 3 }), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  const ra = await io.writeBinary(doc);
  // Kiểm đọc lại + còn đủ tên (tên lưới / hoạt ảnh là HỢP ĐỒNG với src/loi/nhan-vat-that.ts, src/the-gioi/mo-hinh-xe.ts).
  const lai = await io.readBinary(ra);
  const [luoi1, hoat1] = [tenLuoi(lai), tenHoatAnh(lai)];
  if (JSON.stringify(luoi0) !== JSON.stringify(luoi1)) throw new Error(`${id}: mất / đổi tên lưới sau khi nén`);
  if (JSON.stringify(hoat0) !== JSON.stringify(hoat1)) throw new Error(`${id}: mất / đổi tên hoạt ảnh sau khi nén`);
  if (JSON.stringify(nut0) !== JSON.stringify(tenNut(lai))) throw new Error(`${id}: mất / đổi tên nút (mốc xe / xương) sau khi nén`);
  const hash = createHash('sha256').update(ra).digest('hex').slice(0, 8);
  const ten = `${id}.${hash}.glb`;
  await writeFile(join(RA, ten), ra);
  let tamGiac = 0;
  for (const m of lai.getRoot().listMeshes()) for (const p of m.listPrimitives()) tamGiac += Math.round((p.getIndices()?.getCount() ?? p.getAttribute('POSITION')?.getCount() ?? 0) / 3);
  manifest.tep[id] = { duong: `/models/${ten}`, co: ra.byteLength, coTho: tho.byteLength, tamGiac, hoatAnh: hoat1.length };
  tongTho += tho.byteLength;
  tongRa += ra.byteLength;
  console.log(`${id.padEnd(16)} ${(tho.byteLength / 1024).toFixed(0).padStart(6)} kB -> ${(ra.byteLength / 1024).toFixed(0).padStart(6)} kB  (${Math.round((1 - ra.byteLength / tho.byteLength) * 100)}%)`);
}
await writeFile(join(RA, 'manifest.json'), `${JSON.stringify(manifest, null, 1)}\n`);
console.log(`TỔNG ${(tongTho / 1048576).toFixed(2)} MB -> ${(tongRa / 1048576).toFixed(2)} MB (giảm ${Math.round((1 - tongRa / tongTho) * 100)}%)`);
