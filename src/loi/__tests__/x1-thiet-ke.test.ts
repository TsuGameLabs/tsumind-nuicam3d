import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { KHOA_CHU_DE, chonChuDe, docChuDe, doiChuDe, nhanNutChuDe } from '../chu-de';
import { NGUONG_KEO, conTroCanh, daKeo, lopConTro } from '../con-tro';
import { DOI_TOI_DA } from '../bam-de-di';
// @ts-expect-error - tệp .mjs của công cụ dựng tài nguyên, không có kiểu
import { dungConTro } from '../../../tools/tai-nguyen/con-tro.mjs';
import { nguonGame } from './nguon-game';

const tk = readFileSync('src/chung/thiet-ke.css', 'utf8');

/** Lấy các token `--tk-*` dạng hex của một khối CSS (khối mở bằng `bat`). */
const khoi = (bat: string): Record<string, string> => {
  const i = tk.indexOf(bat);
  expect(i, bat).toBeGreaterThanOrEqual(0);
  const than = tk.slice(i, tk.indexOf('}', i));
  return Object.fromEntries([...than.matchAll(/--(tk-[a-z0-9-]+):\s*(#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]]));
};
const kenh = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const doSang = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => kenh(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const tuongPhan = (a: string, b: string) => {
  const [x, y] = [doSang(a), doSang(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('X1 (a) token thiết kế - tương phản AA cả hai chủ đề', () => {
  const sang = khoi(':root, :root[data-chu-de="sang"]');
  const toiHe = khoi(':root:not([data-chu-de="sang"])');
  const toi = khoi(':root[data-chu-de="toi"]');

  it('khối tối theo hệ điều hành và khối `data-chu-de="toi"` giống hệt nhau', () => {
    expect(Object.keys(toi).length).toBeGreaterThan(20);
    expect(toiHe).toEqual(toi);
  });

  it.each([['sáng', sang], ['tối', toi]] as const)('%s: chữ / nền, chữ trên nút nhấn / cam >= 4,5:1', (_ten, m) => {
    const cap: Array<[string, string]> = [
      ['tk-chu', 'tk-nen'], ['tk-chu', 'tk-nen-2'], ['tk-chu', 'tk-nen-3'], ['tk-chu-phu', 'tk-nen'], ['tk-chu-phu', 'tk-nen-2'],
      ['tk-tren-nhan', 'tk-nhan'], ['tk-tren-cam', 'tk-cam'], ['tk-do', 'tk-nen-2'], ['tk-vang', 'tk-nen-2'], ['tk-xanh', 'tk-nen-2'],
      ['tk-lien-ket', 'tk-nen'], ['tk-chu', 'tk-nhan-nen'],
    ];
    for (const [a, b] of cap) expect(tuongPhan(m[a], m[b]), `${a} / ${b}`).toBeGreaterThanOrEqual(4.5);
    // Nền đậm (Backstage, nút chính trò chơi, thẻ Tệp) mang chữ TRẮNG ở cả hai chủ đề.
    for (const a of ['tk-nhan-dam', 'tk-cam-dam']) expect(tuongPhan('#ffffff', m[a]), a).toBeGreaterThanOrEqual(4.5);
    // Viền / màu nhấn làm thành phần giao diện (không phải chữ): >= 3:1 trên nền.
    expect(tuongPhan(m['tk-nhan'], m['tk-nen'])).toBeGreaterThanOrEqual(3);
  });

  it('sáng: cặp nhãn trạng thái (tin / tốt / lỗi) đạt AA', () => {
    for (const [c, n] of [['tk-tin-chu', 'tk-tin-nen'], ['tk-tot-chu', 'tk-tot-nen'], ['tk-loi-chu', 'tk-loi-nen']]) expect(tuongPhan(sang[c], sang[n]), c).toBeGreaterThanOrEqual(4.5);
  });

  it('các trang dùng token chung + bộ con trỏ; studio / quản trị không còn bảng màu tối cứng', () => {
    for (const f of ['src/tham-quan.css', 'src/gioi-thieu.css', 'src/studio/studio.css', 'src/studio/quan-tri.css']) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).toMatch(/@import '\.\.?\/chung\/thiet-ke\.css';\s*@import '\.\.?\/chung\/con-tro\.css';/);
    }
    for (const f of ['src/studio/studio.css', 'src/studio/quan-tri.css']) {
      const goc = /:root \{([^}]*)\}/.exec(readFileSync(f, 'utf8'))![1];
      expect(goc, f).not.toMatch(/#[0-9a-f]{3,6}\b|color-scheme/);
    }
    // Trò chơi: HUD trên cảnh 3D -> chủ đề tối cố định (chỉ đổi token, không đổi bố cục).
    expect(readFileSync('tham-quan.html', 'utf8')).toContain('<html lang="vi" data-chu-de="toi">');
    // G4 (21/11/2026): trang giới thiệu KHÔNG ghim chủ đề nữa - theo máy (`g4-gioi-thieu.test.ts`).
    expect(readFileSync('index.html', 'utf8')).toContain('<html lang="vi">');
  });
});

describe('X1 (a) chủ đề Sáng / Tối (studio)', () => {
  it('lần đầu theo hệ điều hành, đã chọn thì nhớ; giá trị lạ bỏ qua', () => {
    expect(chonChuDe(null, false)).toBe('sang');
    expect(chonChuDe(null, true)).toBe('toi');
    expect(chonChuDe('sang', true)).toBe('sang');
    expect(chonChuDe('toi', false)).toBe('toi');
    expect(chonChuDe('xanh', true)).toBe('toi');
    expect(docChuDe('')).toBeNull();
    expect(doiChuDe('sang')).toBe('toi');
    expect(doiChuDe('toi')).toBe('sang');
    expect(nhanNutChuDe('sang').chu).toBe('Tối');
    expect(nhanNutChuDe('toi').chu).toBe('Sáng');
    expect(KHOA_CHU_DE).toMatch(/^nc3d-/);
  });

  it('ba trang studio có nút #nut-chu-de và gọi apChuDeDaLuu', () => {
    for (const h of ['studio.html', 'quan-tri.html', 'ranh-gioi.html']) expect(readFileSync(h, 'utf8'), h).toContain('id="nut-chu-de"');
    for (const f of ['src/studio/main.ts', 'src/studio/quan-tri.ts', 'src/studio/ranh-gioi.ts']) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).toContain('apChuDeDaLuu();');
      expect(s, f).toContain('ganNutChuDe(nutChuDe)');
    }
  });
});

describe('X1 (b) bộ con trỏ SVG', () => {
  const { tep, css, ds } = dungConTro() as { tep: Map<string, string>; css: string; ds: Array<{ ten: string; x: number; y: number; duPhong: string; mot: string; hai: string }> };

  it('đủ bộ con trỏ theo kế hoạch, điểm nóng trong ô 32 px, dự phòng là từ khóa CSS', () => {
    const can = ['mac-dinh', 'chi', 'nam', 'nam-chat', 'di-toi', 'khong', 'chu', 've', 'di-chuyen', 'gian-ngang', 'gian-doc', 'gian-cheo-1', 'gian-cheo-2', 'xoay', 'nho-giot', 'co'];
    expect(ds.map((c) => c.ten).sort()).toEqual([...can].sort());
    const tuKhoa = new Set(['default', 'pointer', 'grab', 'grabbing', 'not-allowed', 'text', 'crosshair', 'move', 'ew-resize', 'ns-resize', 'nwse-resize', 'nesw-resize', 'copy']);
    for (const c of ds) {
      expect(c.x, c.ten).toBeGreaterThanOrEqual(0); expect(c.x, c.ten).toBeLessThan(32);
      expect(c.y, c.ten).toBeGreaterThanOrEqual(0); expect(c.y, c.ten).toBeLessThan(32);
      expect(tuKhoa.has(c.duPhong), c.ten).toBe(true);
      expect(tep.get(c.mot)).toContain('width="32" height="32"');
      expect(tep.get(c.hai)).toContain('width="64" height="64"');
      expect(tep.get(c.mot)!.length, c.ten).toBeLessThan(2048);
    }
  });

  it('tệp sinh KHỚP nguồn (chạy lại node tools/tai-nguyen/con-tro.mjs nếu lệch), không còn bản băm cũ', () => {
    expect(readFileSync('src/chung/con-tro.css', 'utf8')).toBe(css);
    const daCo = readdirSync('public/con-tro').sort();
    expect(daCo).toEqual([...tep.keys()].sort());
    for (const [t, nd] of tep) expect(readFileSync(`public/con-tro/${t}`, 'utf8'), t).toBe(nd);
  });

  it('CSS: image-set 2x, tôn trọng forced-colors, quy ước chỉ / chữ / không được, lớp .ct-*', () => {
    expect(css).toContain('image-set(url("/con-tro/');
    expect(css).toMatch(/@media \(forced-colors: active\) \{\s*:root \{\s*--ct-chi: pointer;/);
    expect(css).toContain('html { cursor: var(--ct-mac-dinh); }');
    expect(css).toMatch(/^:where\(a\[href\], button:not\(:disabled\), .*\) \{ cursor: var\(--ct-chi\); \}$/m);
    for (const c of ds) expect(css).toContain(`.ct-${c.ten} { cursor: var(--ct-${c.ten}); }`);
  });

  it('không còn từ khóa con trỏ hệ thống rời rạc ở CSS các trang (trừ copy / progress)', () => {
    for (const f of ['src/tham-quan.css', 'src/gioi-thieu.css', 'src/studio/studio.css', 'src/studio/quan-tri.css', 'src/studio/ranh-gioi.css']) {
      const sai = [...readFileSync(f, 'utf8').matchAll(/cursor:\s*([a-z-]+)/g)].map((m) => m[1]).filter((k) => !['var', 'copy', 'progress'].includes(k));
      expect(sai, f).toEqual([]);
    }
  });

  it('bộ đệm: /con-tro/* bất biến ở cả hai Pages', () => {
    for (const f of ['public/_headers', 'studio-pages/_headers']) expect(readFileSync(f, 'utf8'), f).toMatch(/\/con-tro\/\*\n {2}! Cache-Control\n {2}Cache-Control: public, max-age=31536000, immutable/);
    expect(existsSync('public/con-tro')).toBe(true);
  });
});

describe('X1 (b) con trỏ cảnh trò chơi: bảng trạng thái', () => {
  it.each([
    [false, false, 'nam'],
    [false, true, 'di-toi'],
    [true, false, 'nam-chat'],
    [true, true, 'nam-chat'],
  ] as const)('kéo=%s, bấm-để-đi=%s -> %s', (keo, di, ct) => {
    expect(conTroCanh(keo, di)).toBe(ct);
    expect(lopConTro(conTroCanh(keo, di))).toBe(`ct-${ct}`);
  });

  it('ngưỡng kéo = ngưỡng bấm / kéo của bấm-để-đi', () => {
    expect(NGUONG_KEO).toBe(DOI_TOI_DA);
    expect(daKeo(NGUONG_KEO, 0)).toBe(false);
    expect(daKeo(NGUONG_KEO, 1)).toBe(true);
  });

  it('trò chơi đổi lớp chỉ khi kết quả đổi; lúc kéo đặt nắm chặt lên #vung (pointer capture)', () => {
    const g = nguonGame();
    expect(g).toContain('if (ct === ctDang) return;');
    expect(g).toContain("vung.classList.toggle(lopConTro('nam-chat'), keo)");
    expect(g).not.toMatch(/style\.cursor\s*=/);
    expect(readFileSync('tham-quan.html', 'utf8')).toContain('<canvas id="canh" class="ct-nam"');
  });
});
