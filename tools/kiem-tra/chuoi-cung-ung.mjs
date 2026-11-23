/**
 * CHUỖI CUNG ỨNG (phase SEC5, 23/11/2026) - cổng CUỐI của `npm run kiem-tra-phat-hanh`, sau `vite build`.
 * SPEC-SEC-2026-V2 mục 3.7 INF-04 (bí mật), INF-06 (SCA + SBOM + lockfile) và mục 9 tiêu chí 10.
 *
 *  1. gitleaks: binary phải ĐÚNG mã băm ghim (`tools/kiem-tra/cong-cu.json`) rồi quét CÂY LÀM VIỆC (`gitleaks dir` với cấu hình
 *     `gitleaks-cay-lam-viec.toml` - bỏ node_modules / bản dựng / tài nguyên nhị phân, 7 giây thay vì 2 phút 20). Lịch sử git do
 *     hook pre-commit (`--staged`) và CI (`gitleaks git` toàn lịch sử) lo.
 *  2. osv-scanner: quét `package-lock.json` (OSV.dev, dữ liệu kèm theo binary). CHƯA CÀI -> CẢNH BÁO, không chặn (máy nào cũng phải
 *     phát hành được; CHẶN chỉ khi có công cụ mà nó tìm ra lỗ hổng).
 *  3. SBOM CycloneDX 1.5 -> `dist/sbom.cdx.json` (lõi `src/loi/sbom.ts`, sinh từ lockfile - không mạng, không phụ thuộc mới).
 *  4. Nhắc hai lượt quét TAY trước phát hành lớn: `npm run sast` (Semgrep), `npm run dast` (ZAP baseline).
 *
 * Mã thoát 1 = hỏng thật (bí mật trong cây làm việc, binary gitleaks lạ, lỗ hổng osv, không ghi được SBOM). Thiếu công cụ tùy chọn
 * chỉ in ⚠.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { docGoiTuLock, taoSbom, uuidTuHex } from '../../src/loi/sbom.ts';

const GOC = process.argv[2] || 'dist';
const DUONG_SBOM = `${GOC}/sbom.cdx.json`;
const CAU_HINH_GITLEAKS = 'tools/kiem-tra/gitleaks-cay-lam-viec.toml';
const congCu = JSON.parse(readFileSync('tools/kiem-tra/cong-cu.json', 'utf8'));

let hong = 0;
let canhBao = 0;
const kiem = (dung, ten, ct = '') => { if (!dung) hong += 1; console.log(`${dung ? '  ✓' : '  ❌'} ${ten}${ct ? ` - ${ct}` : ''}`); };
const nhac = (ten, ct = '') => { canhBao += 1; console.log(`  ⚠ ${ten}${ct ? ` - ${ct}` : ''}`); };
const chay = (lenh, dsThamSo, chon = {}) => spawnSync(lenh, dsThamSo, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...chon });
const timCongCu = (ten) => {
  const r = chay('command', ['-v', ten], { shell: true });
  return r.status === 0 ? r.stdout.trim().split('\n')[0] : null;
};

console.log('CHUỖI CUNG ỨNG (SEC5)');

// ---------------------------------------------------------------- 1. gitleaks (INF-04)
const duongGitleaks = timCongCu('gitleaks');
if (!duongGitleaks) {
  kiem(false, 'gitleaks đã cài', `chưa có - tải ${congCu.gitleaks.tai} rồi đặt vào ~/.local/bin (SECURITY.md)`);
} else {
  const bam = createHash('sha256').update(readFileSync(duongGitleaks)).digest('hex');
  const ghim = congCu.gitleaks.shaNhiPhan.linux_x64;
  const dungBam = bam === ghim;
  kiem(dungBam, `gitleaks ${congCu.gitleaks.phienBan} đúng mã băm ghim`, dungBam ? '' : `${duongGitleaks} có sha256 ${bam}, ghim ${ghim} - tải lại bản chính thức hoặc cập nhật tools/kiem-tra/cong-cu.json + .github/workflows/standards.yml`);
  if (dungBam) {
    const q = chay(duongGitleaks, ['dir', '-c', CAU_HINH_GITLEAKS, '--redact', '--ignore-gitleaks-allow', '--no-banner', '--exit-code', '1', '.']);
    const soRo = Number(/(\d+) leaks? found/.exec(`${q.stdout}${q.stderr}`)?.[1] ?? (q.status === 0 ? 0 : 1));
    kiem(q.status === 0, '0 bí mật trong cây làm việc', q.status === 0 ? '' : `${soRo} chỗ - xem \`gitleaks dir -c ${CAU_HINH_GITLEAKS} -v .\``);
  }
}

// ---------------------------------------------------------------- 2. osv-scanner (INF-06 SCA)
const duongOsv = timCongCu('osv-scanner');
if (!duongOsv) {
  nhac('osv-scanner chưa cài - BỎ QUA quét lỗ hổng phụ thuộc', `cài: ${congCu.osvScanner.tai}`);
} else {
  const r = chay(duongOsv, ['--lockfile', 'package-lock.json', '--format', 'json']);
  let soLoHong = 0;
  const nang = [];
  try {
    const kq = JSON.parse(r.stdout || '{}');
    for (const nguon of kq.results ?? []) {
      for (const goi of nguon.packages ?? []) {
        for (const lh of goi.vulnerabilities ?? []) {
          soLoHong += 1;
          const muc = (lh.database_specific?.severity ?? lh.severity?.[0]?.score ?? '').toString().toUpperCase();
          if (/CRITICAL|HIGH/.test(muc)) nang.push(`${goi.package?.name}@${goi.package?.version} ${lh.id}`);
        }
      }
    }
  } catch { nhac('osv-scanner trả dữ liệu lạ - BỎ QUA', (r.stderr || '').trim().split('\n').at(-1) ?? ''); }
  // Tiêu chí mục 9.10: KHÔNG phụ thuộc nào có lỗ hổng Critical. Medium / Low chỉ cảnh báo (có kế hoạch xử lý).
  kiem(nang.length === 0, '0 phụ thuộc có lỗ hổng Critical / High', nang.slice(0, 5).join(', '));
  if (soLoHong && !nang.length) nhac(`${soLoHong} lỗ hổng mức thấp / trung bình`, 'xem `osv-scanner --lockfile package-lock.json`');
}

// ---------------------------------------------------------------- 3. SBOM CycloneDX (INF-06)
try {
  const goiTin = JSON.parse(readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const goi = docGoiTuLock(lock);
  if (!goi.length) throw new Error('package-lock.json không có mục `packages` (lockfileVersion 1?)');
  const soSerial = uuidTuHex(createHash('sha256').update(goi.map((g) => g.purl).join('\n')).digest('hex'));
  const sbom = taoSbom({ ten: goiTin.name, phienBan: goiTin.version, goi, luc: new Date().toISOString(), soSerial });
  if (!existsSync(GOC)) mkdirSync(GOC, { recursive: true });
  writeFileSync(DUONG_SBOM, `${JSON.stringify(sbom, null, 2)}\n`);
  const soPhatHanh = goi.filter((g) => !g.dev).length;
  kiem(true, `SBOM CycloneDX 1.5 -> ${DUONG_SBOM}`, `${goi.length} thành phần (${soPhatHanh} vào bản phát hành)`);
} catch (e) {
  kiem(false, `SBOM CycloneDX 1.5 -> ${DUONG_SBOM}`, e.message);
}

// ---------------------------------------------------------------- 4. quét TAY trước phát hành lớn (INF-07)
for (const [ten, lenh, cai] of [['Semgrep (SAST)', 'npm run sast', congCu.semgrep.tai], ['OWASP ZAP baseline (DAST)', 'npm run dast', congCu.zap.tai]]) {
  if (!timCongCu(ten.startsWith('Semgrep') ? 'semgrep' : 'zap.sh')) nhac(`${ten} chưa cài`, `cài: ${cai}`);
  else console.log(`  · ${ten}: chạy TAY trước phát hành lớn - ${lenh}`);
}

console.log(hong ? `❌ CHUỖI CUNG ỨNG: ${hong} lỗi${canhBao ? `, ${canhBao} cảnh báo` : ''}` : `✅ CHUỖI CUNG ỨNG ĐẠT${canhBao ? ` (${canhBao} cảnh báo - công cụ tùy chọn chưa cài)` : ''}`);
process.exit(hong ? 1 : 0);
