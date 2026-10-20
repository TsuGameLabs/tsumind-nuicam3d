/**
 * TỆP TẢI LÊN (đợt 9 Q8 = đợt 8 P7, Y8) - logo cơ quan cho biển cổng. Lưu ở R2 `ban-do-3d-tep` (gói miễn phí 10 GB).
 *
 *   POST /api/studio/tep  { loai, duLieu: base64 }  -> { khoa }   [quan-tri, bien-tap] (gọi từ `studio.ts`, đã qua Access + CSRF)
 *   GET  /api/tep/<khoa>                            -> ảnh, cache 1 năm (khóa chứa mã băm nội dung - không bao giờ đổi)
 *
 * Chỉ nhận PNG / JPEG / WebP nhận diện bằng BYTE ĐẦU (không tin `loai` người gửi khai), tối đa `CO_TOI_DA`. Không nhận SVG (có thể
 * chứa mã). Khóa = `logo/<sha256>.<đuôi>` - cùng ảnh tải hai lần ra một khóa.
 */
export interface KhoTep {
  put: (k: string, v: ArrayBuffer | Uint8Array, o?: { httpMetadata?: { contentType?: string; cacheControl?: string } }) => Promise<unknown>;
  get: (k: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
  /** Đợt 9 Q18 (sao lưu): R2 có, kho giả trong bài thử có thể không. */
  list?: (o: { prefix: string }) => Promise<{ objects: Array<{ key: string; size: number }> }>;
  delete?: (k: string) => Promise<unknown>;
}
export const CO_TOI_DA = 300 * 1024;
const KIEU: Array<{ loai: string; duoi: string; dau: (b: Uint8Array) => boolean }> = [
  { loai: 'image/png', duoi: 'png', dau: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { loai: 'image/jpeg', duoi: 'jpg', dau: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { loai: 'image/webp', duoi: 'webp', dau: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 },
];
/** Nhận diện ảnh theo byte đầu; không phải PNG / JPEG / WebP thì `null`. THUẦN. */
export const nhanDienAnh = (b: Uint8Array): { loai: string; duoi: string } | null => {
  if (b.length < 12) return null;
  const k = KIEU.find((x) => x.dau(b));
  return k ? { loai: k.loai, duoi: k.duoi } : null;
};
/** Khóa tệp hợp lệ (chỉ dạng do máy chủ tạo). THUẦN. */
export const khoaHopLe = (k: string): boolean => /^logo\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(k) || /^mo-hinh\/[0-9a-f]{64}\.glb$/.test(k) || /^anh\/[0-9a-f]{64}\.(png|webp)$/.test(k);

/** Đợt 9 Q12: mô hình GLB tối đa 8 MB (đã tối ưu Meshopt ở trình duyệt), ảnh xem trước tối đa 200 kB. */
export const CO_MO_HINH = 8 * 1024 * 1024;
export const CO_ANH_XEM = 200 * 1024;
/** GLB hợp lệ tối thiểu: 'glTF', phiên bản 2, độ dài khai ở đầu tệp khớp độ dài thật, khối đầu là JSON. THUẦN. */
export const laGlb = (b: Uint8Array): boolean => {
  if (b.length < 20) return false;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return v.getUint32(0, true) === 0x46546c67 && v.getUint32(4, true) === 2 && v.getUint32(8, true) === b.length && v.getUint32(16, true) === 0x4e4f534a;
};
const giai = (duLieu: unknown, toiDa: number, ten: string): Uint8Array => {
  if (typeof duLieu !== 'string' || duLieu.length > Math.ceil((toiDa * 4) / 3) + 8) throw new Error(`${ten} tối đa ${Math.round(toiDa / 1024)} kB.`);
  let b: Uint8Array;
  try { b = Uint8Array.from(atob(duLieu), (c) => c.charCodeAt(0)); } catch { throw new Error(`Dữ liệu ${ten.toLowerCase()} không hợp lệ.`); }
  if (b.length > toiDa) throw new Error(`${ten} tối đa ${Math.round(toiDa / 1024)} kB.`);
  return b;
};
/** Lưu mô hình GLB -> `mo-hinh/<sha256>.glb`. Trả khóa + cỡ. */
export const luuMoHinh = async (kho: KhoTep, duLieu: unknown): Promise<{ khoa: string; co: number }> => {
  const b = giai(duLieu, CO_MO_HINH, 'Mô hình');
  if (!laGlb(b)) throw new Error('Tệp không phải GLB (glTF 2.0 nhị phân) hợp lệ.');
  const khoa = `mo-hinh/${hex(await crypto.subtle.digest('SHA-256', b))}.glb`;
  await kho.put(khoa, b, { httpMetadata: { contentType: 'model/gltf-binary', cacheControl: 'public, max-age=31536000, immutable' } });
  return { khoa, co: b.length };
};
/** Lưu ảnh xem trước (PNG / WebP) -> `anh/<sha256>.<đuôi>`. */
export const luuAnhXem = async (kho: KhoTep, duLieu: unknown): Promise<string> => {
  const b = giai(duLieu, CO_ANH_XEM, 'Ảnh xem trước');
  const kieu = nhanDienAnh(b);
  if (!kieu || kieu.duoi === 'jpg') throw new Error('Ảnh xem trước phải là PNG hoặc WebP.');
  const khoa = `anh/${hex(await crypto.subtle.digest('SHA-256', b))}.${kieu.duoi}`;
  await kho.put(khoa, b, { httpMetadata: { contentType: kieu.loai, cacheControl: 'public, max-age=31536000, immutable' } });
  return khoa;
};

const hex = (a: ArrayBuffer) => [...new Uint8Array(a)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Giải base64, kiểm, lưu. Lỗi nhập thì ném `Error` có thông điệp tiếng Việt cho studio. */
export const luuLogo = async (kho: KhoTep, duLieu: unknown): Promise<string> => {
  if (typeof duLieu !== 'string' || duLieu.length > Math.ceil((CO_TOI_DA * 4) / 3) + 8) throw new Error(`Ảnh tối đa ${CO_TOI_DA / 1024} kB.`);
  let b: Uint8Array;
  try { b = Uint8Array.from(atob(duLieu), (c) => c.charCodeAt(0)); } catch { throw new Error('Dữ liệu ảnh không hợp lệ.'); }
  if (b.length > CO_TOI_DA) throw new Error(`Ảnh tối đa ${CO_TOI_DA / 1024} kB.`);
  const kieu = nhanDienAnh(b);
  if (!kieu) throw new Error('Chỉ nhận ảnh PNG, JPEG hoặc WebP.');
  const khoa = `logo/${hex(await crypto.subtle.digest('SHA-256', b))}.${kieu.duoi}`;
  await kho.put(khoa, b, { httpMetadata: { contentType: kieu.loai, cacheControl: 'public, max-age=31536000, immutable' } });
  return khoa;
};

/** GET /api/tep/<khoa> - công khai, chỉ đọc. */
export const phucVuTep = async (req: Request, kho: KhoTep | undefined): Promise<Response | null> => {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/tep/')) return null;
  const khoa = url.pathname.slice('/api/tep/'.length);
  if (req.method !== 'GET' || !khoaHopLe(khoa) || !kho) return new Response('khong co', { status: 404 });
  const o = await kho.get(khoa);
  if (!o) return new Response('khong co', { status: 404 });
  return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType ?? 'application/octet-stream', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
};
