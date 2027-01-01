import { GOC_STUDIO } from '../ten-mien';
/** Website ngoài bất kỳ - từ 12/11/2026 không khách nhúng ngoài nào được phép (`NGUON_NHUNG_NGOAI` rỗng). */
const KHACH_NGOAI = 'https://khach-ngoai.example';
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { bangThuGon, tenNgan, tenTraVe, tenTruongNguCanh, thuGonNc } from '../thu-gon-nc';
import { cho3dTheoNguon, nguonHopLe } from '../nhung';

const DIR = 'src/tro-choi';
const modul = readdirSync(DIR).filter((t) => t.endsWith('.ts') && t !== 'ngu-canh.ts').sort();
const doc = (t: string) => readFileSync(t, 'utf8');
const nguCanh = doc(`${DIR}/ngu-canh.ts`);
const bang = bangThuGon([...tenTruongNguCanh(nguCanh), ...modul.flatMap((t) => tenTraVe(doc(`${DIR}/${t}`)))]);

describe('T2 - tách src/main.ts theo miền (src/tro-choi/)', () => {
  it('đủ module theo kế hoạch; main gọn (đối tượng getter nc + nền), không module nào phình như main cũ', () => {
    for (const t of ['dieu-khien-phim', 'bay', 'phuong-tien', 'vi-pham-npc', 'chup-quay', 'nhieu-nguoi', 'tai-khoan-offline', 'vong-lap']) expect(modul).toContain(`${t}.ts`);
    expect(doc('src/main.ts').split('\n').length).toBeLessThan(1500);
    for (const t of modul) expect(doc(`${DIR}/${t}`).split('\n').length, t).toBeLessThan(1400);
  });

  it('mỗi module khoiX(nc) được main gọi đúng một lần; tên main gỡ ra đều do module trả về', () => {
    const main = doc('src/main.ts');
    for (const t of modul) {
      const ma = doc(`${DIR}/${t}`);
      const ham = /export const (khoi[A-Z][\w$]*) = /.exec(ma)?.[1];
      expect(ham, t).toBeTruthy();
      expect(main.match(new RegExp(`\\b${ham}\\(nc\\)`, 'g'))?.length, t).toBe(1);
      const go = new RegExp(`const \\{ ([^}]*) \\} = (?:await )?${ham}\\(nc\\);`).exec(main)?.[1].split(', ') ?? [];
      const tra = tenTraVe(ma);
      for (const g of go) expect(tra, `${t}: ${g}`).toContain(g);
    }
  });

  it('hai hàm KHAI BÁO được nâng (huyLap, nhinMat) giữ ở main - phía trên gọi tới trước khi khối sau chạy', () => {
    const main = doc('src/main.ts');
    expect(main).toContain('function huyLap(): void {');
    expect(main).toContain('function nhinMat(kc = 0.75): void {');
    for (const t of modul) expect(doc(`${DIR}/${t}`), t).not.toMatch(/^ {2}function /m);
  });

  it('vòng lặp khung đọc nv / nvThat / cauHinhNv MỘT lần mỗi khung (getter là lời gọi hàm)', () => {
    const v = doc(`${DIR}/vong-lap.ts`);
    const than = v.slice(v.indexOf('const vong = (bayGio: number): boolean => {'));
    expect(than).toContain('const nv = nc.nv, nvThat = nc.nvThat, cauHinhNv = nc.cauHinhNv;');
    expect(than.replace('const nv = nc.nv, nvThat = nc.nvThat, cauHinhNv = nc.cauHinhNv;', '')).not.toMatch(/\bnc\.(nv|nvThat|cauHinhNv)\b/);
  });

  it('móc phép thử + chơi nhúng nạp TRỄ (không vào gói khởi động)', () => {
    const main = doc('src/main.ts');
    expect(main).toContain("import('./tro-choi/moc-thu')");
    expect(main).toContain("if (nhungChoi) void import('./tro-choi/choi-nhung')");
    expect(main).not.toMatch(/^import .* from '\.\/tro-choi\/(moc-thu|choi-nhung)';$/m);
  });
});

describe('T2 - thu gọn tên trường nc lúc dựng (src/loi/thu-gon-nc.ts)', () => {
  it('tên ngắn: chỉ chữ cái, không trùng, lặp lại được', () => {
    const ds = Array.from({ length: 3000 }, (_, i) => tenNgan(i));
    expect(new Set(ds).size).toBe(3000);
    for (const s of ds) expect(s).toMatch(/^[a-zA-Z]+$/);
    expect(tenNgan(0)).toBe('a');
    expect(tenNgan(52)).toBe('aa');
    expect([...bangThuGon(['b', 'a', 'b'])]).toEqual([['a', 'a'], ['b', 'b']]);
  });

  it('đổi đúng ba dạng + cặp trả về; tên lạ thì ném lỗi', () => {
    const b = new Map([['nvThat', 'a'], ['vl', 'b'], ['hop', 'c']]);
    const main = "  const nc: NguCanh = {\n    get nvThat() { return nvThat; }, set nvThat(v) { nvThat = v; },\n    get vl() { return vl; },\n    // @nc-ket-thuc\n  };\n  const { hop } = khoiX(nc);\n";
    expect(thuGonNc(main, b)).toBe("  const nc: NguCanh = {\n    get a() { return nvThat; }, set a(v) { nvThat = v; },\n    get b() { return vl; },\n    // @nc-ket-thuc\n  };\n  const { c: hop } = khoiX(nc);\n");
    const mod = 'export const khoiX = (nc: NguCanh) => {\n  const { vl } = nc;\n  nc.nvThat?.x(vl, foo.nc.vl);\n  return { hop };\n};\n';
    expect(thuGonNc(mod, b)).toBe('export const khoiX = (nc: NguCanh) => {\n  const { b: vl } = nc;\n  nc.a?.x(vl, foo.nc.vl);\n  return { c: hop };\n};\n');
    expect(() => thuGonNc('nc.khongCo', b)).toThrow(/khongCo/);
  });

  it('mã thật: mọi tệp đổi được (không lệch ngu-canh.ts), không còn tên dài sau nc.', () => {
    for (const t of ['src/main.ts', ...modul.map((m) => `${DIR}/${m}`)]) {
      const ra = thuGonNc(doc(t), bang);
      expect(ra, t).not.toMatch(/(?<![\w$.])nc\.[A-Za-z_$][\w$]{2,}/);
    }
    const ra = thuGonNc(doc('src/main.ts'), bang);
    const than = ra.slice(ra.indexOf('const nc: NguCanh = {'), ra.indexOf('// @nc-ket-thuc'));
    expect(than).not.toMatch(/\b(get|set) [A-Za-z_$][\w$]{2,}\(/);
  });
});

describe('T2 - OWASP A04: localhost chỉ ở máy dev', () => {
  it('bản phát hành (choLocalhost = false) không nhận tin / không cho 3D từ localhost; máy dev vẫn được', () => {
    expect(nguonHopLe('http://localhost:3010', false)).toBe(false);
    expect(cho3dTheoNguon(true, 'http://localhost:3010', false)).toBe(false);
    expect(nguonHopLe(KHACH_NGOAI, false)).toBe(false);
    expect(nguonHopLe(GOC_STUDIO, false)).toBe(true);
    expect(cho3dTheoNguon(true, 'https://studio-nuicam3d.tsumind.com', false)).toBe(true);
    expect(nguonHopLe('http://localhost:3010', true)).toBe(true);
    expect(cho3dTheoNguon(true, 'http://localhost:3010', true)).toBe(true);
  });

  it('_headers: frame-ancestors của /nhung và /nhung-choi không còn localhost', () => {
    expect(doc('public/_headers')).not.toContain('localhost');
  });
});
