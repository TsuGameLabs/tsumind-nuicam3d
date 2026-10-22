/**
 * BYTE QUA DÂY như Cloudflare Pages phục vụ (đo production 22/10/2026, kế hoạch O1): Brotli ~ mức 4 (tham-quan-*.js 92 149 B = q4) CHỈ cho
 * kiểu văn bản (js, css, html, json, svg, webmanifest, wasm); `.bin` (application/octet-stream), `.glb` (model/gltf-binary), `.md` và
 * ảnh đi THÔ - Cloudflare không nén các kiểu đó. Dùng chung `kpi.mjs` + `tools/thu/do-hieu-nang.mjs`.
 */
import { brotliCompressSync, constants } from 'node:zlib';

export const CF_NEN = /\.(js|mjs|css|html|json|svg|webmanifest|wasm|txt)$/;
/** `duong` = đường dẫn (đường "đẹp" không đuôi như /tham-quan là trang HTML). */
export const byteCloudflare = (duong, b) => {
  const vb = CF_NEN.test(duong) || !/\.[a-z0-9]+$/i.test(duong);
  return vb ? Math.min(b.length, brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length) : b.length;
};
