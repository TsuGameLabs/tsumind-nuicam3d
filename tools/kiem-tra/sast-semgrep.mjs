/**
 * SAST bằng Semgrep (phase SEC5 - SPEC-SEC-2026-V2 mục 3.7 INF-07, mục 9 tiêu chí 1). CHẠY TAY trước phát hành lớn: `npm run sast`.
 * KHÔNG nằm trong `kiem-tra-phat-hanh` (Semgrep mất 1-3 phút và chưa cài trên mọi máy); cổng chỉ NHẮC.
 *
 * Luật: `tools/kiem-tra/semgrep-nuicam3d.yml` (luật riêng của repo, chạy được không mạng). Có mạng thì thêm bộ của registry:
 *   SEMGREP_THEM="p/typescript p/javascript p/secrets" npm run sast
 * Chưa cài Semgrep -> in cách cài + thoát 0 (không chặn phát hành; cài: `pipx install semgrep`).
 * Mã thoát 1 khi có phát hiện mức ERROR.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const congCu = JSON.parse(readFileSync('tools/kiem-tra/cong-cu.json', 'utf8'));
const co = spawnSync('command', ['-v', 'semgrep'], { shell: true, encoding: 'utf8' }).status === 0;
console.log('SAST - Semgrep');
if (!co) {
  console.log(`  ⚠ Semgrep chưa cài - BỎ QUA. Cài: ${congCu.semgrep.tai} (>= ${congCu.semgrep.toiThieu}), rồi chạy lại \`npm run sast\`.`);
  process.exit(0);
}
const them = (process.env.SEMGREP_THEM ?? '').split(/\s+/).filter(Boolean);
const thamSo = ['--config', 'tools/kiem-tra/semgrep-nuicam3d.yml', ...them.flatMap((c) => ['--config', c]),
  '--metrics', 'off', '--error', '--json', '--exclude', 'node_modules', '--exclude', 'dist', '--exclude', 'dist-studio',
  '--exclude', 'public/data', '--exclude', 'public/models', '--exclude', 'tai-nguyen-goc', '.'];
const r = spawnSync('semgrep', thamSo, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
let kq;
try { kq = JSON.parse(r.stdout || '{}'); } catch { console.log(`  ❌ Semgrep trả dữ liệu lạ: ${(r.stderr || '').trim().split('\n').at(-1)}`); process.exit(1); }
const ds = kq.results ?? [];
const nang = ds.filter((x) => (x.extra?.severity ?? '') === 'ERROR');
for (const x of ds.slice(0, 40)) {
  console.log(`  ${x.extra?.severity === 'ERROR' ? '❌' : '⚠'} ${x.path}:${x.start?.line} [${x.check_id}] ${(x.extra?.message ?? '').split('\n')[0]}`);
}
for (const l of kq.errors ?? []) console.log(`  ⚠ Semgrep: ${l.message ?? l.type}`);
console.log(nang.length ? `❌ SAST: ${nang.length} phát hiện mức ERROR (${ds.length} tổng)` : `✅ SAST ĐẠT - 0 ERROR${ds.length ? ` (${ds.length} cảnh báo)` : ''}`);
process.exit(nang.length ? 1 : 0);
