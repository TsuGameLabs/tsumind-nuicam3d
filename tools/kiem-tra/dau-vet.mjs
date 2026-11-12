/**
 * CỔNG DẤU VẾT (phiếu 20261112-01 bước 5, 12/11/2026): chặn tên miền / tổ chức của hệ thống cũ quay lại repo. Mẫu: mục 8 của
 * `tsudev-game-kit/khung/tools/kiem-tra.mjs`. Chạy trong `npm run kiem-tra-phat-hanh`, hook pre-commit và CI.
 *
 * Luật:
 *  - Tên miền / tên Pages project / tài khoản cũ CHỈ được viết ở `src/loi/ten-mien.ts` (nguồn duy nhất) - nơi khác đọc từ đó.
 *  - Không nhắc tổ chức cũ như một hệ thống / repo / máy chủ liên quan ("repo ubnd", "máy chủ UBND"...).
 *  - ĐƯỢC: tên địa danh công khai "UBND xã ..." / "Ủy ban nhân dân xã ..." (trụ sở xã là một địa điểm trên bản đồ, dữ liệu OSM) -
 *    AGENTS.md B.4.
 *  - MIỄN: hồ sơ lịch sử (kế hoạch, nhật ký, quyết định, bẫy đã gặp...), migration D1 đã áp dụng (BẤT BIẾN), bản sao `.standards/`.
 */
import { execFileSync } from 'node:child_process';

const MIEN = [
  'src/loi/ten-mien.ts', 'tools/kiem-tra/dau-vet.mjs',
  'workers/api/migrations/', '.standards/', 'logs/handover/',
  'AGENTS_LOG.md', 'QUYET_DINH.md', 'docs/ke-hoach/', 'docs/dac-ta/', 'docs/BAY_DA_GAP.md', 'docs/KIEN_TRUC_DOT_9.md',
  'docs/BAO_CAO_HIEU_NANG.md', 'docs/BAO_CAO_RA_SOAT_26_10.md',
  // Hướng dẫn dựng studio lần đầu (17/10/2026) trên tên miền cũ - hồ sơ; cách làm cho tên miền tsudev: docs/CHUYEN_TEN_MIEN_TSUDEV.md.
  'docs/HUONG_DAN_STUDIO_C3.md',
];
/** Dòng được phép ngoài MIEN: tên Pages project đang phục vụ (wrangler.toml đòi chuỗi, không đọc được tệp TS). */
const DONG_DUOC = [
  { tep: /^(studio-pages\/)?wrangler\.toml$/, dong: /^name = "ubnd-3d(-studio)?"$/ },
];
const MAU = [
  { ten: 'tên miền cũ', re: /xanuicam/i },
  { ten: 'tên Pages project cũ', re: /ubnd-3d/i },
  { ten: 'nhắc hệ thống cũ', re: /\b(repo|kho|máy chủ|may chu|hệ thống|he thong|phiếu|phieu|codebase|bên|trang chủ|trang chu|agent|phiên|nhánh)\s+ubnd\b/i },
];

const ra = execFileSync('git', ['grep', '-nIiE', 'xanuicam|ubnd', '--', '.'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n').filter(Boolean);
const loi = [];
for (const d of ra) {
  const m = /^([^:]+):(\d+):(.*)$/.exec(d);
  if (!m) continue;
  const [, tep, so, noi] = m;
  if (MIEN.some((x) => (x.endsWith('/') ? tep.startsWith(x) : tep === x))) continue;
  if (DONG_DUOC.some((x) => x.tep.test(tep) && x.dong.test(noi.trim()))) continue;
  const trung = MAU.find((x) => x.re.test(noi));
  if (trung) loi.push(`${tep}:${so} [${trung.ten}] ${noi.trim().slice(0, 140)}`);
}
if (loi.length) {
  console.error(`❌ Dấu vết hệ thống cũ (${loi.length} dòng) - tên miền / nguồn chỉ viết ở src/loi/ten-mien.ts:`);
  for (const l of loi.slice(0, 60)) console.error(`  ${l}`);
  if (loi.length > 60) console.error(`  ... còn ${loi.length - 60} dòng`);
  process.exit(1);
}
console.log('✓ Không còn dấu vết hệ thống cũ ngoài src/loi/ten-mien.ts và hồ sơ lịch sử');
