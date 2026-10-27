/**
 * BỘ CON TRỎ (kế hoạch 26/10, phase X1). Nguồn `tools/tai-nguyen/con-tro/<ten>.svg` (viewBox 32 x 32, `data-nong="x y"` = điểm nóng,
 * `data-du-phong` = từ khóa CSS khi ảnh không dùng được) -> `public/con-tro/<ten>.<băm>.svg` (32 px) + `<ten>-2x.<băm>.svg` (64 px,
 * `image-set` 2x - SVG con trỏ bị raster ở cỡ gốc, không có bản 64 px là mờ trên màn HiDPI) + `src/chung/con-tro.css` (TỆP SINH).
 *   node tools/tai-nguyen/con-tro.mjs            ghi lại (xóa bản băm cũ)
 *   node tools/tai-nguyen/con-tro.mjs --check    chỉ so khớp (thoát 1 nếu lệch) - vitest `x1-con-tro` gọi `dungConTro` trực tiếp
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NGUON = resolve(GOC, 'tools/tai-nguyen/con-tro');
const RA = resolve(GOC, 'public/con-tro');
const CSS = resolve(GOC, 'src/chung/con-tro.css');

/** Phần tử nào là "bấm được" / "gõ chữ" (con trỏ chỉ / chữ) - quy ước chung cho mọi trang. */
const CHI = 'a[href], button:not(:disabled), summary, select, label:has(> input[type="checkbox"], > input[type="radio"]), input[type="checkbox"], input[type="radio"], input[type="color"], input[type="range"], input[type="file"], input[type="button"], input[type="submit"], [role="button"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"]';
const CHU = 'input:not([type]), input[type="text"], input[type="search"], input[type="number"], input[type="email"], input[type="url"], input[type="password"], input[type="tel"], textarea, [contenteditable="true"]';
const KHONG = 'button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"]';

const gon = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\s*\n\s*/g, '').replace(/\s+data-[a-z-]+="[^"]*"/g, '').trim();
const coDo = (svg, px) => svg.replace('<svg ', `<svg width="${px}" height="${px}" `);

/** Dựng toàn bộ (không ghi đĩa): { tep: Map<tên tệp, nội dung>, css, ds: [{ ten, x, y, duPhong, mot, hai }] }. */
export const dungConTro = (thuMuc = NGUON) => {
  const tep = new Map();
  const ds = [];
  for (const f of readdirSync(thuMuc).filter((t) => t.endsWith('.svg')).sort()) {
    const tho = readFileSync(resolve(thuMuc, f), 'utf8');
    const ten = f.slice(0, -4);
    const nong = /data-nong="(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(tho);
    const du = /data-du-phong="([a-z-]+)"/.exec(tho);
    if (!nong || !du) throw new Error(`${f}: thiếu data-nong / data-du-phong`);
    const svg = gon(tho);
    const bam = createHash('sha256').update(svg).digest('hex').slice(0, 8);
    const mot = `${ten}.${bam}.svg`;
    const hai = `${ten}-2x.${bam}.svg`;
    tep.set(mot, coDo(svg, 32));
    tep.set(hai, coDo(svg, 64));
    ds.push({ ten, x: Math.round(+nong[1]), y: Math.round(+nong[2]), duPhong: du[1], mot, hai });
  }
  const bien = (f) => ds.map((c) => `  --ct-${c.ten}: ${f(c)};`).join('\n');
  const css = `/* TỆP SINH bởi tools/tai-nguyen/con-tro.mjs - ĐỪNG SỬA TAY (sửa tools/tai-nguyen/con-tro/*.svg rồi chạy lại). Phase X1.
   Mỗi con trỏ là một biến \`--ct-<tên>\` (ảnh + điểm nóng + từ khóa dự phòng); trang dùng \`cursor: var(--ct-chi)\` hoặc lớp \`.ct-<tên>\`.
   Chế độ tương phản cao (forced-colors) -> từ khóa hệ thống (tôn trọng con trỏ to / màu của hệ điều hành). */
:root {
${bien((c) => `url("/con-tro/${c.mot}") ${c.x} ${c.y}, ${c.duPhong}`)}
}
@supports (cursor: image-set(url("/con-tro/a.svg") 1x) 0 0, auto) {
  :root {
${bien((c) => `image-set(url("/con-tro/${c.mot}") 1x, url("/con-tro/${c.hai}") 2x) ${c.x} ${c.y}, ${c.duPhong}`).replace(/^/gm, '  ')}
  }
}
@media (forced-colors: active) {
  :root {
${bien((c) => c.duPhong).replace(/^/gm, '  ')}
  }
}
html { cursor: var(--ct-mac-dinh); }
:where(${CHI}) { cursor: var(--ct-chi); }
:where(${CHU}) { cursor: var(--ct-chu); }
:where(${KHONG}) { cursor: var(--ct-khong); }
${ds.map((c) => `.ct-${c.ten} { cursor: var(--ct-${c.ten}); }`).join('\n')}
`;
  return { tep, css, ds };
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { tep, css } = dungConTro();
  const kiem = process.argv.includes('--check');
  const cu = existsSync(RA) ? readdirSync(RA) : [];
  const lech = [...tep.keys()].filter((t) => !cu.includes(t)).concat(cu.filter((t) => !tep.has(t)));
  const cssCu = existsSync(CSS) ? readFileSync(CSS, 'utf8') : '';
  if (kiem) {
    if (lech.length || cssCu !== css) { console.error(`con-tro: lệch (${lech.join(', ') || 'con-tro.css'}) - chạy node tools/tai-nguyen/con-tro.mjs`); process.exit(1); }
    console.log(`con-tro: khớp ${tep.size / 2} con trỏ`);
  } else {
    mkdirSync(RA, { recursive: true });
    for (const t of cu) if (!tep.has(t)) rmSync(resolve(RA, t));
    for (const [t, nd] of tep) writeFileSync(resolve(RA, t), nd);
    writeFileSync(CSS, css);
    console.log(`con-tro: ${tep.size / 2} con trỏ -> public/con-tro/ + src/chung/con-tro.css`);
  }
}
