#!/usr/bin/env node
/**
 * K2 (11/11/2026): tính PHASE KẾ của một luồng song song - gọi qua `./agents.sh tiep <luồng> [phase]`.
 * K3 (29/11/2026): luồng KHÔNG còn ghim A/B/C - nhận mọi chữ cái có dòng `LUONG <X>:` trong khối HANG-DOI, và mỗi luồng đọc
 * bảng Tiến độ của ĐÚNG kế hoạch của nó (dòng `KEHOACH <X>: <đường dẫn>`; thiếu thì dùng kế hoạch mặc định).
 * Đầu vào: khối HANG-DOI trong docs/LAM_VIEC_SONG_SONG.md mục 6, bảng Tiến độ của các kế hoạch trên origin/main, khoá làn trên
 * origin (stdin: mỗi dòng = thông điệp khoá "khoa <làn> | <phase> | <máy:thư mục> | <lúc>"), CHO = máy:thư mục của terminal này.
 * Ra: một khối chữ cho agent đọc + mã thoát (0 = có việc / tiếp tục dở, 3 = hết việc, 4 = phase chỉ định không làm được).
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const [luongArg = '', phaseArg = ''] = process.argv.slice(2);
const CHO = process.env.CHO ?? '';
const luong = luongArg.toUpperCase();

const docTep = readFileSync('docs/LAM_VIEC_SONG_SONG.md', 'utf8');
const khoi = docTep.split('<!-- HANG-DOI -->')[1]?.split('<!-- /HANG-DOI -->')[0];
if (!khoi) { console.error('Thiếu khối <!-- HANG-DOI --> trong docs/LAM_VIEC_SONG_SONG.md'); process.exit(2); }
const dong = khoi.split('\n').map((d) => d.trim()).filter((d) => /^[A-Z]/.test(d));
const tachDs = (s) => s.trim().split(/\s+/).filter(Boolean);
const hang = {}; const can = {}; const lan = {}; const keHoachCua = {};
for (const d of dong) {
  const [k, v = ''] = d.split(/:(.*)/s);
  if (k.startsWith('LUONG ')) hang[k.slice(6).trim()] = tachDs(v);
  else if (k.startsWith('KEHOACH ')) keHoachCua[k.slice(8).trim()] = v.trim();
  else if (k === 'SAU') hang.SAU = tachDs(v);
  else if (k === 'CAN') for (const c of tachDs(v)) { const [p, ds] = c.split('<'); can[p] = ds.split(','); }
  else if (k.startsWith('LAN ')) for (const p of tachDs(v)) lan[p] = k.slice(4).trim().split(',');
}
if (!hang[luong]) {
  console.error(`Cần: ./agents.sh tiep <${Object.keys(hang).filter((x) => x !== 'SAU').join('|')}> [phase]`);
  process.exit(2);
}

// Tiến độ: đọc các bản kế hoạch TRÊN origin/main (nhánh cục bộ có thể cũ); lỗi mạng thì dùng bản cục bộ.
const KH_MAC_DINH = 'docs/ke-hoach/KE_HOACH_NANG_CAP_11_11.md';
const KH = keHoachCua[luong] ?? KH_MAC_DINH;
const docKeHoach = (tep) => {
  try { return execFileSync('git', ['show', `origin/main:${tep}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch { try { return readFileSync(tep, 'utf8'); } catch { return ''; } }
};
// Phase của luồng khác có thể nằm ở kế hoạch khác (CAN đi chéo luồng) -> gộp Tiến độ của MỌI kế hoạch được khai.
const xong = new Set();
for (const tep of [...new Set([KH_MAC_DINH, ...Object.values(keHoachCua)])]) {
  const kh = docKeHoach(tep);
  const vt = [...kh.matchAll(/^## \d+\. Tiến độ\s*$/gm)].pop();
  if (!vt) continue;
  for (const m of kh.slice(vt.index).matchAll(/^\|\s*([A-Za-z0-9-]+)\s*\|\s*XONG/gm)) xong.add(m[1]);
}

const khoa = readFileSync(0, 'utf8').split('\n').map((d) => d.split('|').map((x) => x.trim())).filter((x) => x.length >= 3 && x[0].startsWith('khoa '))
  .map(([l, p, c, luc]) => ({ lan: l.slice(5), phase: p, cho: c, luc }));
const lanBan = (p) => (lan[p] ?? []).map((l) => khoa.find((k) => k.lan === l && k.cho !== CHO)).filter(Boolean);
const thieuCan = (p) => (can[p] ?? []).filter((x) => !xong.has(x));
const nhanh = (p) => `${p.toLowerCase()}-luong-${luong.toLowerCase()}`;
const lenhBatDau = (p, wt) => `./agents.sh bat-dau ${p} ${nhanh(p)} ${(lan[p] ?? ['?']).join(' ')}${wt ? ' --worktree' : ''}`;
const inPhase = (p, tieuDe, wt) => {
  console.log(`${tieuDe}: ${p}  (luồng ${luong}, làn ${(lan[p] ?? ['CHƯA KHAI - xem kế hoạch cũ']).join(' + ')})`);
  console.log(`  Đọc: ${KH} (mục đầu "cách làm việc" + chốt kỹ thuật) + dòng phase chứa **${p}** ở bảng các phase (dòng gộp như "ST4g / ST5g" cũng tính; + "đọc thêm" nếu dòng ghi).`);
  console.log(`  Bắt đầu: ${lenhBatDau(p, wt)}`);
};

// 1. Phase DỞ của chính chỗ này (phiên trước chết giữa chừng) -> làm tiếp, không bắt đầu phase mới.
const doCuaToi = [...new Set(khoa.filter((k) => k.cho === CHO && !k.lan.startsWith('deploy-')).map((k) => k.phase))];
const doCuaLuong = doCuaToi.filter((p) => (hang[luong] ?? []).includes(p));
if (doCuaLuong.length && !phaseArg) {
  const p = doCuaLuong[0];
  console.log(`TIẾP TỤC PHASE DỞ: ${p} (khoá làn còn mang tên chỗ này ${CHO}).`);
  console.log(`  Việc: git branch -a | grep -i ${p.toLowerCase()} -> git switch <nhánh>; đọc AGENTS_LOG.md + git log nhánh đó để biết đã làm tới đâu; KHÔNG chạy bat-dau lại.`);
  process.exit(0);
}
// Chỗ này đang giữ phase của LUỒNG KHÁC -> terminal này phải dùng worktree riêng.
const canWorktree = doCuaToi.length > 0;
if (canWorktree) console.log(`ℹ️  Thư mục này đang giữ phase ${doCuaToi.join(', ')} của luồng khác -> phase mới PHẢI dùng --worktree.`);

// 2. Phase chỉ định.
if (phaseArg) {
  const p = phaseArg;
  const loi = [];
  if (xong.has(p)) loi.push(`${p} ĐÃ XONG (mục 6 Tiến độ) - KHÔNG làm lại`);
  const kh = khoa.filter((k) => k.phase === p && k.cho !== CHO);
  if (kh.length) loi.push(`${p} đang được làm ở ${kh[0].cho} (từ ${kh[0].luc})`);
  const t = thieuCan(p); if (t.length) loi.push(`thiếu phase phải xong trước: ${t.join(', ')}`);
  const b = lanBan(p); if (b.length) loi.push(`làn bận: ${b.map((k) => `${k.lan} (${k.phase} @ ${k.cho})`).join(', ')}`);
  if (!(hang[luong] ?? []).includes(p)) console.log(`ℹ️  ${p} không thuộc hàng đợi luồng ${luong} (vẫn làm được nếu các kiểm dưới qua).`);
  if (loi.length) { console.log(`✗ KHÔNG bắt đầu ${p}:`); for (const l of loi) console.log(`  - ${l}`); process.exit(4); }
  inPhase(p, 'PHASE CHỈ ĐỊNH', canWorktree); process.exit(0);
}

// 3. Phase kế: phần tử đầu hàng đợi chưa XONG, không bị giữ, đủ CAN, làn rảnh.
const boQua = [];
const inBoQua = () => { for (const x of boQua.slice(0, 4)) console.log(`  · bỏ qua ${x}`); if (boQua.length > 4) console.log(`  · ... và ${boQua.length - 4} phase khác bị chờ / làn bận`); };
for (const p of hang[luong] ?? []) {
  if (xong.has(p)) continue;
  const kh = khoa.find((k) => k.phase === p && k.cho !== CHO);
  if (kh) { boQua.push(`${p}: đang làm ở ${kh.cho}`); continue; }
  const t = thieuCan(p); if (t.length) { boQua.push(`${p}: chờ ${t.join(', ')}`); continue; }
  const b = lanBan(p); if (b.length) { boQua.push(`${p}: làn bận ${b.map((k) => `${k.lan} (${k.phase})`).join(', ')}`); continue; }
  inBoQua();
  inPhase(p, 'PHASE KẾ', canWorktree); process.exit(0);
}
inBoQua();
const conLai = Object.entries(hang).filter(([k]) => k !== luong).map(([k, ds]) => [k, ds.filter((p) => !xong.has(p))]).filter(([, ds]) => ds.length);
console.log(`✓ Luồng ${luong} HẾT việc làm được lúc này. Còn: ${conLai.map(([k, ds]) => `${k}: ${ds.slice(0, 3).join(' ')}${ds.length > 3 ? '...' : ''}`).join(' | ') || 'không còn gì'}`);
console.log('  -> Báo người dùng; thử `./agents.sh tiep <luồng khác>` (chỉ nhận phase mà làn còn rảnh).');
process.exit(3);
