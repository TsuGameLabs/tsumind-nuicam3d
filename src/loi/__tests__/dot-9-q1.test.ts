import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { BONG_MAC_DINH, docGiayBong, giaiGiayBong, giaiMaBong, maBong, thoiGianBong } from '../bong-bong';
import { THAM_SO, tamNhanTrenKhong } from '../chat-luong';
import { benConMo, docCan, mucFps, NGUONG_KHOA } from '../bo-cuc';
import { KHOA_CHAY_MAC_DINH, KC_KHOA_MAX, KC_KHOA_MIN, KHOA_KHOA_CHAY, docKhoaChay, keoKhoaChay, kepKhoaChay } from '../bo-tri-nut';
import { nenDau, nenKe } from '../../giao-dien/man-tai';
import { kiemTin } from '../../../workers/phong/src/loc';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const main = nguonGame();
const kho = (o: Record<string, string>) => ({ getItem: (k: string) => o[k] ?? null });

describe('Đợt 9 Q1 - Z22 thời gian câu chào', () => {
  it('H1 26/10: mặc định 10 giây, chọn 10-30 giây thì đúng số đó, giá trị cũ (0 / 5-9) nâng lên 10', () => {
    expect(thoiGianBong('Chào')).toBe(10);
    expect(thoiGianBong('x'.repeat(200))).toBe(10);
    expect(thoiGianBong('Chào', 25)).toBe(25);
    expect(thoiGianBong('Chào', 3)).toBe(10);
    expect(thoiGianBong('Chào', 99)).toBe(30);
  });
  it('mã phòng mang số giây (10-30), kiểu / màu vẫn giải đúng; mã cũ (<= 1099) giải thành 10 giây', () => {
    const b = { kieu: 'may' as const, mau: 4 };
    expect(maBong(b, 27)).toBe(2734);
    expect(giaiMaBong(2734)).toEqual(b);
    expect(giaiGiayBong(2734)).toBe(27);
    expect(giaiGiayBong(734)).toBe(10);
    expect(giaiGiayBong(34)).toBe(10);
    expect(giaiMaBong(3200)).toEqual(BONG_MAC_DINH);
    expect(docGiayBong('9')).toBe(10);
    expect(docGiayBong('31')).toBe(30);
    expect(docGiayBong(null)).toBe(10);
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 1, b: 3099 }))).toEqual({ t: 'cau', i: 1, b: 3099 });
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 1, b: 3100 }))).toEqual({ t: 'cau', i: 1 });
  });
  it('thẻ Câu chào có thanh kéo 10-30 giây, main gửi kèm số giây', () => {
    expect(html).toMatch(/<input type="range" id="nv-bong-giay" min="10" max="30"/);
    expect(main).toContain('maBong(dangBong, giayBong)');
  });
});

describe('Đợt 9 Q1 - Z18 tên địa danh trên không', () => {
  it('công tắc tắt -> ẩn; đồ hoạ Thấp luôn ẩn; bật -> tầm theo mức', () => {
    expect(tamNhanTrenKhong(false, 'cao')).toBe(0);
    expect(tamNhanTrenKhong(true, 'thap')).toBe(0);
    expect(tamNhanTrenKhong(true, 'vua')).toBe(THAM_SO.vua.tamNhan);
    expect(html).toContain('id="ten-tren-khong" checked');
  });
});

describe('Đợt 9 Q1 - Z16 HUD, biểu tượng, dấu khoá chạy', () => {
  it('HUD hai ô (FPS có đèn màu, độ cao) - không còn chuỗi "tam giác" trên màn', () => {
    expect(html).toContain('class="hud-o hud-fps"');
    expect(html).toContain('class="hud-o hud-cao"');
    expect(main).not.toContain("hud.textContent = `${fps}");
    expect([mucFps(60), mucFps(30), mucFps(10)]).toEqual(['tot', 'vua', 'kem']);
  });
  it('mọi nút hành động có biểu tượng + hoạt ảnh theo việc', () => {
    expect(main).toContain('datNutBieuTuong(el, viec,');
    for (const v of ['chay', 'nhay', 'den', 'tang-toc', 'tha-du', 'dap-dat']) expect(css).toContain(`[data-viec="${v}"].an`);
    expect(css).toContain('[data-lai="ga"].dang-giu .ban-dap');
    expect(css).toContain('[data-viec="den"][data-den="pha"] .tia-pha');
  });
  it('dấu khoá chạy: khoảng cách / cỡ kẹp trong khoảng, kéo lên là xa hơn, ngưỡng cần đọc theo cấu hình', () => {
    expect(docKhoaChay(null)).toEqual(KHOA_CHAY_MAC_DINH);
    expect(docKhoaChay(kho({ [KHOA_KHOA_CHAY]: '{"kc":9,"co":0}' }))).toEqual({ kc: KC_KHOA_MAX, co: 0.7 });
    expect(docKhoaChay(kho({ [KHOA_KHOA_CHAY]: '{hỏng' }))).toEqual(KHOA_CHAY_MAC_DINH);
    expect(keoKhoaChay(KHOA_CHAY_MAC_DINH, -60, 60).kc).toBeCloseTo(3.3);
    expect(keoKhoaChay(KHOA_CHAY_MAC_DINH, 600, 60).kc).toBe(KC_KHOA_MIN);
    expect(kepKhoaChay({ kc: 2 }).co).toBe(1);
    expect(docCan(0, -2.0).khoa).toBe(false);
    expect(docCan(0, -2.0, 1.8).khoa).toBe(true);
    expect(docCan(0, -(NGUONG_KHOA + 0.1)).khoa).toBe(true);
    expect(docCan(1.2, -3, 2.3, 1.6).khoa).toBe(true);
    expect(css).toContain('top: calc(3.75rem - var(--khoa-kc) * 3.75rem - 1.05rem * var(--khoa-co))');
  });
});

describe('Đợt 9 Q1 - bố cục', () => {
  it('Z14: hội thoại CSKV / NPC và nhãn địa danh không còn viền trái', () => {
    expect(css).not.toMatch(/border-left: 4px/);
    expect(css).not.toContain('#hoi-thoai::before');
    expect(readFileSync('src/the-gioi/dia-danh.ts', 'utf8')).not.toContain('fillRect(x0, y0, 12, cao)');
  });
  it('Z15: tên địa danh viền tối + quầng, mở từ tâm (có hẹn giờ gỡ lớp)', () => {
    expect(css).toContain('@keyframes ten-mo-tam { from { clip-path: inset(-40% 46%');
    expect(css).toContain('#dia-danh h2::before');
    expect(main).toContain("henMoTen = window.setTimeout(() => bang.classList.remove('mo-ten'), 900)");
  });
  it('Z17: Thoát nằm trong Cài đặt, cùng hàng với Đóng, không còn trên thanh nút', () => {
    expect(html).toMatch(/<p class="cd-chan">\s*<button[^>]*id="dong-cai-dat">Đóng<\/button>\s*<a id="ve"[^>]*href="\/"/);
    expect(html.slice(html.indexOf('id="thanh-tren"'), html.indexOf('id="hang-thong-tin"'))).not.toContain('id="ve"');
  });
  it('Z33 / Z34 / Z35: nút Dừng tham quan luôn hiện, nhãn bản thử giữa dưới, ≡ hai bên loại trừ nhau, bản đồ nhỏ sát góc', () => {
    expect(css).toContain('#vung.lam-gon.dang-tour:not(.mo-trai) #thanh-duoi > .o-tour:not(#gon-trai) { display: flex !important; }');
    // G1 (22/10/2026): nhãn bản thử về lại góc dưới phải (hai dòng + số phiên bản) - xem so-phien-ban.test.ts.
    expect(css).toMatch(/\n#nhan-thu \{ position: absolute; right: calc/);
    expect(benConMo('trai', { trai: false, phai: true })).toEqual({ trai: true, phai: false });
    expect(benConMo('phai', { trai: true, phai: true })).toEqual({ trai: false, phai: false });
    expect(css).toContain('#vung.lam-gon #hang-nut { padding-right: calc(var(--rong-bd) + 0.4rem); }');
    expect(css).toMatch(/#vung\.lam-gon #cot-phai \{ position: absolute;[^}]*top:[^}]*right:/);
  });
  it('Z32: màn tải xoay vòng ảnh nền từ trò chơi + ánh sáng quét', () => {
    expect(nenDau(4, 9)).toBe(1);
    expect(nenDau(0, 9)).toBe(-1);
    expect(nenKe(3, 4)).toBe(0);
    expect(css).toContain('@keyframes quet-sang');
    expect(readFileSync('src/giao-dien/man-tai.ts', 'utf8')).toContain("import.meta.glob<string>('../anh/nen-tai/*.webp'");
  });
});

describe('Đợt 9 Q1 - Z31 chính tả', () => {
  it('không còn kiểu bỏ dấu cũ "uỷ / oà / oá..." ở cuối tiếng trong mã, HTML, dữ liệu', () => {
    const tep = execSync('git ls-files src tham-quan.html index.html studio.html quan-tri.html public/data workers', { encoding: 'utf8' })
      .split('\n').filter((f) => /\.(ts|html|css|json|js)$/.test(f) && !f.includes('migrations') && !f.endsWith('dot-9-q1.test.ts'));
    const cu = /(?<![qQ])(uỷ|Uỷ|uý|uỳ|oà|oá|oả|oã|oạ|oè|oé|oẻ)(?![a-zA-ZÀ-ỹđĐ])/u;
    const sai = tep.filter((f) => cu.test(readFileSync(f, 'utf8')));
    expect(tep.length).toBeGreaterThan(100);
    expect(sai).toEqual([]);
  });
});
