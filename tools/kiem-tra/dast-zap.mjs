/**
 * DAST bằng OWASP ZAP (phase SEC5 - SPEC mục 3.7 INF-07, mục 9 tiêu chí 1 và 5). CHẠY TAY: `npm run dast [URL]`.
 *
 * MẶC ĐỊNH quét máy dev (`http://localhost:$CONG_DEV`, cần `npm run dev` đang chạy). Muốn quét bản thật thì quét BẢN XEM TRƯỚC
 * (`./agents.sh phat-hanh game --xem-truoc` -> `https://<id>.<du-an>.pages.dev`), ĐỪNG quét production: ZAP spider sinh hàng nghìn
 * lượt, chính hệ thống chặn thiết bị / tần suất của trò chơi (AN-A, SEC5) sẽ chặn máy chạy quét và đốt hạn mức Worker của gói free.
 * Chỉ dùng chế độ BASELINE (spider + luật THỤ ĐỘNG): không gửi payload tấn công vào máy chủ của mình.
 *
 * Chưa cài ZAP -> in cách cài + thoát 0. Mã thoát 1 khi có cảnh báo mức High.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';

const congCu = JSON.parse(readFileSync('tools/kiem-tra/cong-cu.json', 'utf8'));
const dich = process.argv[2] || `http://localhost:${process.env.CONG_DEV || 3010}/`;
const thuBaoCao = 'bao-cao-bao-mat';
console.log(`DAST - OWASP ZAP baseline: ${dich}`);
if (/nuicam3d\.(tsumind|tsudev)\.com/i.test(dich)) {
  console.log('  ❌ KHÔNG quét production - dùng bản xem trước Pages (`./agents.sh phat-hanh game --xem-truoc`) hoặc máy dev.');
  process.exit(1);
}
const co = spawnSync('command', ['-v', 'zap.sh'], { shell: true, encoding: 'utf8' }).status === 0;
if (!co) {
  console.log(`  ⚠ ZAP chưa cài - BỎ QUA. Cài: ${congCu.zap.tai} (>= ${congCu.zap.toiThieu}), thêm thư mục ZAP vào PATH, rồi chạy lại.`);
  process.exit(0);
}
if (!existsSync(thuBaoCao)) mkdirSync(thuBaoCao, { recursive: true });
const tep = `${thuBaoCao}/zap-${new Date().toISOString().slice(0, 10)}.json`;
const r = spawnSync('zap.sh', ['-cmd', '-quickurl', dich, '-quickprogress', '-quickout', `${process.cwd()}/${tep}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 20 * 60 * 1000 });
if (r.status !== 0 && !existsSync(tep)) { console.log(`  ❌ ZAP lỗi: ${(r.stderr || r.stdout || '').trim().split('\n').at(-1)}`); process.exit(1); }
let cao = 0;
let tong = 0;
try {
  const kq = JSON.parse(readFileSync(tep, 'utf8'));
  for (const trang of kq.site ?? []) {
    for (const a of trang.alerts ?? []) {
      tong += 1;
      const muc = String(a.riskdesc ?? a.riskcode ?? '');
      if (/^High|^3/.test(muc)) { cao += 1; console.log(`  ❌ [High] ${a.alert} - ${(a.instances ?? []).length} chỗ`); }
      else console.log(`  ⚠ [${muc.split(' ')[0]}] ${a.alert}`);
    }
  }
} catch (e) { console.log(`  ⚠ Không đọc được báo cáo ${tep}: ${e.message}`); }
console.log(`Báo cáo: ${tep}`);
console.log(cao ? `❌ DAST: ${cao} cảnh báo mức High (${tong} tổng)` : `✅ DAST ĐẠT - 0 High${tong ? ` (${tong} cảnh báo mức thấp hơn)` : ''}`);
process.exit(cao ? 1 : 0);
