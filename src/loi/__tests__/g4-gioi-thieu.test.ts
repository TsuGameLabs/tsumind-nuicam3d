/**
 * Kế hoạch G4 (21/11/2026) - TRANG GIỚI THIỆU LÀM LẠI BỐ CỤC. Soát phần TĨNH của trang (hành vi trong trình duyệt:
 * `tools/thu/dot-g4.mjs`): thứ tự khối theo `MUC_TRANG`, thư viện ảnh có đủ hai cỡ tệp, dữ liệu có cấu trúc Hỏi đáp trùng chữ
 * trên trang, chính sách quyền riêng tư đủ mục theo Nghị định 13/2023/NĐ-CP, CSS chỉ dùng token X1 (không bảng màu riêng).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { anhKe, KHO_ANH, mucDangXem, MUC_TRANG, THU_VIEN } from '../gioi-thieu-muc';
import { CHU_EN } from '../gioi-thieu-chu';

const html = readFileSync('index.html', 'utf8');
const than = html.slice(html.indexOf('<body>'));
const css = readFileSync('src/gioi-thieu.css', 'utf8');
const khoi = (ma: string): string => {
  const i = than.indexOf(`id="${ma}"`);
  expect(i, `thiếu khối #${ma}`).toBeGreaterThan(0);
  const dau = than.lastIndexOf('<', i);
  const the = /^<(\w+)/.exec(than.slice(dau))?.[1] ?? '';
  return than.slice(dau, than.indexOf(`</${the}>`, i));
};

describe('bố cục (MUC_TRANG là một nguồn)', () => {
  it('HTML có đủ khối, đúng thứ tự, mỗi khối có tiêu đề đúng khóa', () => {
    const trong = [...than.matchAll(/<(?:section|details)[^>]*id="([a-z-]+)"/g)].map((m) => m[1]);
    expect(trong).toEqual(MUC_TRANG.map((m) => m.ma));
    for (const m of MUC_TRANG) expect(khoi(m.ma), m.ma).toContain(`data-chu="${m.khoa}"`);
  });
  it('mọi khóa tiêu đề có bản tiếng Anh; mục lục chỉ bỏ ba khối pháp lý cuối', () => {
    for (const m of MUC_TRANG) expect(CHU_EN[m.khoa], m.khoa).toBeTruthy();
    expect(MUC_TRANG.filter((m) => !m.mucLuc).map((m) => m.ma)).toEqual(['dieu-khoan', 'rieng-tu', 'nguon']);
  });
  it('mục đang xem: vạch đọc ở 1/3 trên khung nhìn', () => {
    const moc = [{ ma: 'a', dinh: 0 }, { ma: 'b', dinh: 1000 }, { ma: 'c', dinh: 2000 }];
    expect(mucDangXem(moc, 0, 900)).toBe('a');
    expect(mucDangXem(moc, 600, 900)).toBe('a');
    expect(mucDangXem(moc, 800, 900)).toBe('b');
    expect(mucDangXem(moc, 1900, 900)).toBe('c');
    expect(mucDangXem([], 500, 900)).toBe('');
    // Mốc đầu nằm dưới vạch (đang ở ảnh bìa) -> chưa tô mục nào.
    expect(mucDangXem([{ ma: 'a', dinh: 900 }], 0, 900)).toBe('');
  });
  it('ảnh kế tiếp cuộn vòng hai chiều', () => {
    expect(anhKe(0, -1, 5)).toBe(4);
    expect(anhKe(4, 1, 5)).toBe(0);
    expect(anhKe(2, 0, 5)).toBe(2);
    expect(anhKe(0, 1, 0)).toBe(0);
  });
});

describe('ảnh bìa + thư viện', () => {
  const bia = khoi('noi-dung').length > 0;
  it('ảnh bìa: ưu tiên cao, không nạp trễ, có bản hẹp cho điện thoại', () => {
    expect(bia).toBe(true);
    expect(than).toMatch(/<img class="bia-anh"[^>]*fetchpriority="high"/);
    expect(than).not.toMatch(/<img class="bia-anh"[^>]*loading="lazy"/);
    expect(than).toMatch(/srcset="\/src\/anh\/gioi-thieu\/bia-800\.webp"/);
    for (const t of ['bia', 'bia-800']) expect(existsSync(`src/anh/gioi-thieu/${t}.webp`), t).toBe(true);
  });
  it('lưới ảnh đúng danh sách THU_VIEN, nạp trễ, khai sẵn khổ', () => {
    const l = khoi('thu-vien');
    const nguon = [...l.matchAll(/src="\/src\/anh\/gioi-thieu\/([a-z-]+)-640\.webp"/g)].map((m) => m[1]);
    expect(nguon).toEqual(THU_VIEN.map((a) => a.ten));
    expect([...l.matchAll(/data-anh="(\d)"/g)].map((m) => Number(m[1]))).toEqual(THU_VIEN.map((_, i) => i));
    for (const m of l.matchAll(/<img [^>]*>/g)) {
      expect(m[0]).toContain('loading="lazy"');
      expect(m[0]).toContain(`width="${KHO_ANH.rong}"`);
      expect(m[0]).toContain(`height="${KHO_ANH.cao}"`);
    }
    for (const a of THU_VIEN) {
      expect(l, a.khoa).toContain(`data-chu="${a.khoa}"`);
      expect(CHU_EN[a.khoa], a.khoa).toBeTruthy();
      for (const t of [a.ten, `${a.ten}-640`]) expect(existsSync(`src/anh/gioi-thieu/${t}.webp`), t).toBe(true);
    }
  });
  it('mỗi ảnh lưới dưới 90 kB, bản lớn dưới 200 kB (trang giới thiệu chạy trên mạng yếu)', () => {
    for (const a of THU_VIEN) {
      expect(statSync(`src/anh/gioi-thieu/${a.ten}-640.webp`).size, `${a.ten}-640`).toBeLessThan(90 * 1024);
      expect(statSync(`src/anh/gioi-thieu/${a.ten}.webp`).size, a.ten).toBeLessThan(200 * 1024);
    }
    expect(statSync('src/anh/gioi-thieu/bia-800.webp').size).toBeLessThan(90 * 1024);
    expect(statSync('src/anh/gioi-thieu/bia.webp').size).toBeLessThan(260 * 1024);
  });
});

describe('Hỏi đáp', () => {
  const ld = JSON.parse(/<script type="application\/ld\+json" id="ld-hoi-dap">([\s\S]*?)<\/script>/.exec(html)![1]) as {
    '@type': string; mainEntity: { name: string; acceptedAnswer: { text: string } }[];
  };
  const tren = [...khoi('hoi-dap').matchAll(/<h3 data-chu="hd\d-h">([\s\S]*?)<\/h3>[\s\S]*?<p data-chu="hd\d-d">([\s\S]*?)<\/p>/g)];
  it('dữ liệu có cấu trúc khớp ĐÚNG chữ hiện trên trang', () => {
    expect(ld['@type']).toBe('FAQPage');
    expect(tren.length).toBe(6);
    expect(ld.mainEntity.length).toBe(tren.length);
    for (const [i, m] of tren.entries()) {
      expect(ld.mainEntity[i].name, `câu ${i + 1}`).toBe(m[1]);
      expect(ld.mainEntity[i].acceptedAnswer.text, `đáp ${i + 1}`).toBe(m[2]);
    }
  });
  it('mỗi câu hỏi + trả lời có bản tiếng Anh', () => {
    for (let i = 1; i <= 6; i += 1) { expect(CHU_EN[`hd${i}-h`], `hd${i}-h`).toBeTruthy(); expect(CHU_EN[`hd${i}-d`], `hd${i}-d`).toBeTruthy(); }
  });
});

describe('chính sách quyền riêng tư (Nghị định 13/2023/NĐ-CP)', () => {
  const rt = khoi('rieng-tu');
  it('đủ mục: dữ liệu trên máy, nhật ký + thời hạn, mã thiết bị, email, bên giữ, quyền, trẻ em, ngày hiệu lực', () => {
    for (const k of ['rt-mo', 'rt-may', 'rt-nhat-ky', 'rt1', 'rt2', 'rt3', 'rt-email', 'rt-nguoi', 'rt-quyen', 'rt-tre', 'rt-ngay']) {
      expect(rt, k).toContain(`data-chu="${k}"`);
      expect(CHU_EN[k], k).toBeTruthy();
    }
    expect(rt).toContain('Nghị định 13/2023/NĐ-CP');
    expect(rt).toMatch(/90 ngày/);
    expect(rt).toMatch(/Cloudflare/);
    expect(rt).toMatch(/21\/11\/2026/);
  });
  it('vẫn nói rõ ảnh / video và dữ liệu chơi không rời máy người chơi', () => {
    expect(rt).toMatch(/không được tải lên máy chủ/);
  });
});

describe('Mới trong bản này', () => {
  it('có 4 mục, số hiệu bản do mã điền (không gõ tay vào HTML)', () => {
    const m = khoi('ban-moi');
    expect([...m.matchAll(/data-chu="moi\d"/g)].length).toBe(4);
    expect(m).toContain('<span id="moi-ban"');
    expect(m).not.toMatch(/v\d+\.\d+\.\d+/);
  });
});

describe('chủ đề + màu (token X1)', () => {
  it('trang KHÔNG ghim chủ đề nữa, có theme-color cho cả hai bản', () => {
    expect(html).toContain('<html lang="vi">');
    expect(html).not.toContain('data-chu-de="toi"');
    expect(html).toMatch(/theme-color" content="#f4f7f8" media="\(prefers-color-scheme: light\)"/);
    expect(html).toMatch(/theme-color" content="#0f172a" media="\(prefers-color-scheme: dark\)"/);
  });
  it('CSS không còn bảng màu riêng của trang - chỉ token (trừ chữ trên ảnh bìa + tông vàng bản sáng)', () => {
    const CHO_PHEP = new Set(['#f8fafc', '#e2e8f0', '#1c0a00', '#b7791f', '#8a5a12', '#6b4a14', '#10242a', '#ffffff']);
    const la = [...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase()).filter((c) => !CHO_PHEP.has(c));
    expect(la).toEqual([]);
    expect(css).toMatch(/--nen: var\(--tk-nen\)/);
  });
  it('bản sáng đổi đủ bốn token khung tối + tông vàng đậm (khung vàng vốn là nền đêm)', () => {
    const sang = /@media \(prefers-color-scheme: light\) \{\s*:root:not\(\[data-chu-de="toi"\]\) \{([\s\S]*?)\n  \}/.exec(css)?.[1] ?? '';
    for (const t of ['--vang:', '--vang-nhat:', '--nen-hop:', '--vien-hop:', '--bong-hop:', '--hoa-van:']) expect(sang, t).toContain(t);
  });
});

describe('tương phản bản sáng (WCAG AA)', () => {
  const kenh = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const doSang = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => kenh(parseInt(hex.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const tuongPhan = (a: string, b: string) => {
    const [x, y] = [doSang(a), doSang(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  it('tông vàng bản sáng đọc được trên nền khung sáng', () => {
    const sang = /@media \(prefers-color-scheme: light\) \{\s*:root:not\(\[data-chu-de="toi"\]\) \{([\s\S]*?)\n  \}/.exec(css)?.[1] ?? '';
    const vangNhat = /--vang-nhat: (#[0-9a-f]{6})/.exec(sang)![1];
    const tk = readFileSync('src/chung/thiet-ke.css', 'utf8');
    const goc = /:root, :root\[data-chu-de="sang"\] \{([\s\S]*?)\n\}/.exec(tk)![1];
    // Khung sáng chạy từ --tk-nen-2 (trên) xuống --tk-nen-3 (dưới): chữ tiêu đề phải đạt AA ở cả hai đầu.
    for (const t of ['tk-nen-2', 'tk-nen-3']) {
      const nen = new RegExp(`--${t}: (#[0-9a-f]{6})`).exec(goc)![1];
      expect(tuongPhan(vangNhat, nen), `${vangNhat} / ${nen}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
