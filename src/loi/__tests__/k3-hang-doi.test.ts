/**
 * K3 (29/11/2026) - khóa tính NHẤT QUÁN của hàng đợi máy đọc <-> làn hợp lệ <-> kế hoạch của từng luồng.
 * Gốc lỗi muốn chặn: thêm phase / luồng mới vào `docs/LAM_VIEC_SONG_SONG.md` mà quên khai làn (hoặc khai làn mà
 * `agents.sh` không nhận) -> `./agents.sh tiep` in "làn ?" rồi `bat-dau` chết giữa phiên.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

const doc = readFileSync('docs/LAM_VIEC_SONG_SONG.md', 'utf8');
const agents = readFileSync('agents.sh', 'utf8');
const tiepLuong = readFileSync('tools/kiem-tra/tiep-luong.mjs', 'utf8');

const khoi = doc.split('<!-- HANG-DOI -->')[1]?.split('<!-- /HANG-DOI -->')[0] ?? '';
const dong = khoi.split('\n').map((d) => d.trim()).filter((d) => /^[A-Z]/.test(d));
const tachDs = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const hang: Record<string, string[]> = {};
const lan: Record<string, string[]> = {};
const can: Record<string, string[]> = {};
const keHoachCua: Record<string, string> = {};
for (const d of dong) {
  const [k, v = ''] = d.split(/:(.*)/s);
  if (k.startsWith('LUONG ')) hang[k.slice(6).trim()] = tachDs(v);
  else if (k.startsWith('KEHOACH ')) keHoachCua[k.slice(8).trim()] = v.trim();
  else if (k === 'SAU') hang.SAU = tachDs(v);
  else if (k === 'CAN') for (const c of tachDs(v)) { const [p, ds] = c.split('<'); can[p] = ds.split(','); }
  else if (k.startsWith('LAN ')) for (const p of tachDs(v)) lan[p] = k.slice(4).trim().split(',');
}
const moiPhase = Object.entries(hang).filter(([k]) => k !== 'SAU').flatMap(([, ds]) => ds);

describe('K3 - hàng đợi máy đọc nhất quán', () => {
  it('khối HANG-DOI đọc được và có đủ bốn luồng A / B / C / D', () => {
    expect(khoi).not.toBe('');
    expect(Object.keys(hang).filter((k) => k !== 'SAU').sort()).toEqual(['A', 'B', 'C', 'D']);
    expect(moiPhase.length).toBeGreaterThan(40);
  });

  it('MỌI phase trong hàng đợi đều có dòng LAN khai làn', () => {
    expect(moiPhase.filter((p) => !lan[p])).toEqual([]);
  });

  it('mọi làn dùng trong hàng đợi đều nằm trong LAN_HOP_LE của agents.sh', () => {
    const re = /LAN_HOP_LE='\^\(([^)]+)\)\$'/.exec(agents);
    expect(re).not.toBeNull();
    const hopLe = re![1].split('|');
    const dungDen = [...new Set(Object.values(lan).flat())];
    expect(dungDen.filter((l) => !hopLe.includes(l))).toEqual([]);
    expect(hopLe).toContain('native');
  });

  it('mọi phase bên phải dấu < của CAN đều là phase thật trong hàng đợi', () => {
    const biet = new Set(moiPhase);
    const thieu = Object.entries(can).flatMap(([p, ds]) => ds.filter((x) => !biet.has(x)).map((x) => `${p}<${x}`));
    expect(thieu).toEqual([]);
  });

  it('tiep-luong.mjs KHÔNG còn ghim A/B/C - nhận mọi luồng khai trong khối', () => {
    expect(tiepLuong).not.toContain("['A', 'B', 'C']");
    expect(tiepLuong).toContain('KEHOACH ');
  });
});

describe('K3 - luồng D (bộ cài native)', () => {
  const KH = 'docs/ke-hoach/KE_HOACH_NATIVE_29_11.md';

  it('luồng D chạy NT1-NT11 theo thứ tự, làn luôn có `native` và không bao giờ tranh làn của A / B / C', () => {
    expect(hang.D).toEqual(['NT1', 'NT2', 'NT3', 'NT4', 'NT5', 'NT6', 'NT7', 'NT8', 'NT9', 'NT10', 'NT11']);
    for (const p of hang.D) expect(lan[p]).toContain('native');
    // Làn độc quyền của luồng A / B / C: luồng D được thêm `api` / `tai-lieu` nhưng KHÔNG được giữ ba làn này.
    const camKyTranh = ['tro-choi', 'studio', 'phong', 'tai-nguyen'];
    for (const p of hang.D) expect(lan[p].filter((l) => camKyTranh.includes(l))).toEqual([]);
  });

  it('CAN của luồng D nối nhau nên chỉ một máy làm một phase native mỗi lúc', () => {
    for (const [p, truoc] of [['NT2', 'NT1'], ['NT3', 'NT2'], ['NT4', 'NT3'], ['NT5', 'NT4'], ['NT6', 'NT5'],
      ['NT7', 'NT6'], ['NT8', 'NT7'], ['NT9', 'NT8'], ['NT10', 'NT7'], ['NT11', 'NT9']]) {
      expect(can[p]).toContain(truoc);
    }
  });

  it('KEHOACH D trỏ tới tệp có thật, và tệp đó có dòng phase + dòng Tiến độ cho đủ NT1-NT11', () => {
    expect(keHoachCua.D).toBe(KH);
    expect(existsSync(KH)).toBe(true);
    const kh = readFileSync(KH, 'utf8');
    const viTri = [...kh.matchAll(/^## \d+\. Tiến độ\s*$/gm)].pop();
    expect(viTri).toBeTruthy();
    const tienDo = kh.slice(viTri!.index);
    for (const p of hang.D) {
      expect(kh).toContain(`| **${p}** |`);          // dòng nội dung phase (mục 7)
      expect(tienDo).toMatch(new RegExp(`^\\|\\s*${p}\\s*\\|`, 'm')); // dòng Tiến độ (mục 10)
    }
    expect(tienDo).toMatch(/^\|\s*K3\s*\|\s*XONG/m);
  });

  it('kế hoạch native giữ nguyên các rào đã có của repo (không nới CSP, không thêm cron, ngân sách web không tăng)', () => {
    const kh = readFileSync(KH, 'utf8');
    expect(kh).toContain('300 kB gzip');
    expect(kh).toContain('KHÔNG thêm cron');
    expect(kh).toContain('selfDefending');   // bẫy sinh Function() -> CSP chặn
    expect(kh).toContain('Play App Signing'); // bẫy BC-1 hai chữ ký trên cùng applicationId
  });
});
