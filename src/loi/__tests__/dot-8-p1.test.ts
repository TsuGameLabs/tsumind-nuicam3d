import { describe, expect, it } from 'vitest';
import { nguonStudio } from './nguon-studio';
import { readFileSync } from 'node:fs';
import { BONG_MAC_DINH, KIEU_BONG, MAU_BONG, docBong, giaiMaBong, hinhBong, maBong, thoiGianBong } from '../bong-bong';
import { KICH_CONG_TRINH, trongKhuonVien, viTriBangCong } from '../cong-trinh';
import { THE_NV } from '../nhan-vat-modal';
import { chonTruc } from '../../giao-dien/cuon-xoay';
import { kiemTin } from '../../../workers/phong/src/loc';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');

describe('Đợt 8 P1 - bong bóng câu chào', () => {
  it('đọc kiểu đã lưu, sai thì về mặc định', () => {
    expect(docBong(JSON.stringify({ kieu: 'hoa-sen', mau: 3 }))).toEqual({ kieu: 'hoa-sen', mau: 3 });
    expect(docBong('{hỏng')).toEqual(BONG_MAC_DINH);
    expect(docBong({ kieu: 'la', mau: 99 })).toEqual(BONG_MAC_DINH);
    expect(docBong(null)).toEqual(BONG_MAC_DINH);
  });
  it('mã kiểu qua phòng giải ngược đúng mọi kiểu x màu', () => {
    for (const kieu of KIEU_BONG) for (let mau = 0; mau < MAU_BONG.length; mau++) expect(giaiMaBong(maBong({ kieu, mau }))).toEqual({ kieu, mau });
    expect(giaiMaBong(undefined)).toEqual(BONG_MAC_DINH);
    expect(giaiMaBong(1000)).toEqual(BONG_MAC_DINH);
  });
  it('bật lên ngay (khung đầu đã thấy), giữ, tan ở cuối', () => {
    const song = thoiGianBong('Đẹp quá!');
    expect(song).toBe(10); // H1 26/10: mặc định 10 giây
    expect(hinhBong(0.01, song)[0]).toBeGreaterThan(0);
    expect(hinhBong(1, song)).toEqual([1, 1]);
    expect(hinhBong(song - 0.1, song)[0]).toBeLessThan(1);
    expect(hinhBong(song + 0.1, song)[0]).toBe(0);
  });
  it('phòng chơi nhận mã kiểu `b`, máy cũ không gửi vẫn hợp lệ, mã sai bị bỏ', () => {
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 2, b: 13 }))).toEqual({ t: 'cau', i: 2, b: 13 });
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 2 }))).toEqual({ t: 'cau', i: 2 });
    // Đợt 9 Q1 (Z22) -> H1: mã có số giây hiện (500 = 5 giây, kiểu / màu mặc định) hợp lệ; quá 3099 (30 giây) bị bỏ.
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 2, b: 500 }))).toEqual({ t: 'cau', i: 2, b: 500 });
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 2, b: 3100 }))).toEqual({ t: 'cau', i: 2 });
  });
  it('modal Nhân vật có thẻ "Câu chào"; dòng chú thích bộ toàn thân đã bỏ', () => {
    expect(THE_NV).toContain('cau-chao');
    expect(html).toContain('data-the="cau-chao"');
    expect(html).not.toContain('Bộ toàn thân (áo dài, Khmer) khóa ô áo và quần');
  });
  it('chọn câu chào hiện bong bóng của chính mình ngay (không chờ phòng)', () => {
    const m = nguonGame();
    expect(m).toContain('nhieuNguoi.noiCau(Number(ma), maBong(dangBong, giayBong));');
    expect(m).toContain('const s = veBongBong(chu, dangBong);');
  });
});

describe('Đợt 8 P1 - giao diện trò chơi', () => {
  it('nhãn BẢN THỬ KỸ THUẬT: xám mờ, không nền / viền (đợt 9 Q1 dời xuống GIỮA DƯỚI - xem dot-9-q1.test.ts)', () => {
    expect(html).not.toContain('(đang phát triển)');
    expect(css).toMatch(/\n#nhan-thu \{[^}]*background: none !important;[^}]*border: 0;[^}]*color: rgb\(226 232 240\); opacity: 0\.45;/);
    expect(TU_DIEN_EN['BẢN THỬ KỸ THUẬT']).toBe('TECHNICAL PREVIEW');
  });
  it('tên địa danh giữa phía trên, nút "Xem chi tiết" mở hộp nổi có nút Đóng', () => {
    expect(html).toMatch(/<section id="dia-danh"[^>]*>\s*<h2 id="dia-danh-ten"><\/h2>\s*<button type="button" id="dd-xem"/);
    expect(html).toMatch(/<dialog id="dd-chi-tiet"[\s\S]*id="dia-danh-than"[\s\S]*id="dong-dd-chi-tiet">Đóng<\/button>/);
    expect(css).toMatch(/#cot-giua > #dia-danh, #dia-danh \{[^}]*border: 0;[^}]*background: none;[^}]*box-shadow: none;/);
  });
  it('modal Nhân vật: thẻ xuống dòng (không còn cuộn ngang bị kẹt) + rộng hơn trên máy tính', () => {
    expect(css).toMatch(/\.nv-the \{ flex-wrap: wrap; overflow-x: visible;/);
    expect(css).toContain('#tao-nhan-vat[open] { grid-template-columns: minmax(0, 1fr) min(42rem, 54%); }');
  });
  it('Cài đặt trên điện thoại hiện đủ chữ trên thẻ', () => {
    const q = css.slice(css.lastIndexOf('@container (max-width: 34rem) or (max-height: 32rem)'));
    expect(q).toMatch(/\.cd-the \[role="tab"\] \.nhan \{ position: static;[^}]*clip: auto;/);
  });
  it('thanh cuộn theo chủ đề + Giảm hiệu ứng', () => {
    const tc = readFileSync('src/giao-dien/thanh-cuon.css', 'utf8');
    expect(css).toContain("@import './giao-dien/thanh-cuon.css';");
    expect(tc).toContain('scrollbar-color: rgb(242 184 75 / 0.6)');
    expect(tc).toContain('::-webkit-scrollbar-thumb');
    expect(html).toContain('id="giam-hieu-ung"');
    expect(css).toContain('html.giam-hu *');
  });
  it('studio: nhãn mặt đường lấy từ bảng chung (đợt 9 Q10 Z6 thay P1: Đất đỏ và Đường đất cứng là hai mặt riêng)', () => {
    const st = nguonStudio();
    expect(st).toContain('NHAN_MAT_DUONG');
    const lm = readFileSync('src/loi/loai-mat.ts', 'utf8');
    expect(lm).toContain("'dat-cung': 'Đường đất cứng'");
  });
  it('mọi chuỗi mới có bản dịch', () => {
    for (const k of ['Câu chào', 'Kiểu khung', 'Màu nền', 'Xem chi tiết', 'Hoa sen', 'Lam biển']) expect(TU_DIEN_EN[k]).toBeTruthy();
  });
});

describe('Đợt 8 P1 - cuộn khi vùng chơi quay: chọn trục theo cú vuốt đầu', () => {
  it('chưa đủ 6 px thì chưa quyết', () => expect(chonTruc(3, 2, true, true)).toBeNull());
  it('vuốt ngang trong dải thẻ cuộn ngang -> trục x; dọc -> y', () => {
    expect(chonTruc(20, 4, true, true)).toBe('x');
    expect(chonTruc(4, 20, true, true)).toBe('y');
  });
  it('chỉ có một trục cuộn được thì dùng trục đó', () => {
    expect(chonTruc(4, 20, true, false)).toBe('x');
    expect(chonTruc(20, 4, false, true)).toBe('y');
  });
});

describe('Đợt 8 P1 - bảng tên cơ quan, đơn vị cắm NGOÀI cổng (trước đây chìm trong nhà)', () => {
  it('bảng nằm ngoài khuôn viên, phía trước, lệch khỏi cổng, mặt nhìn ra trước', () => {
    for (const huong of [0, Math.PI / 2, Math.PI, -0.7]) {
      const c = { ma: 'a', mau: 'tru-so' as const, x: 100, z: -50, huong };
      const b = viTriBangCong(c);
      expect(trongKhuonVien(c, b.x, b.z)).toBe(false);
      expect(trongKhuonVien(c, b.x, b.z, 2)).toBe(true);
      // Phía trước: hướng "trước" của công trình là (-sin, -cos).
      const truoc = -(b.x - c.x) * Math.sin(huong) - (b.z - c.z) * Math.cos(huong);
      expect(truoc).toBeCloseTo(KICH_CONG_TRINH['tru-so'].sau / 2 + 1.6, 5);
      const ngang = (b.x - c.x) * Math.cos(huong) - (b.z - c.z) * Math.sin(huong);
      expect(Math.abs(ngang)).toBeGreaterThan(4);
      expect(Math.sin(b.huong)).toBeCloseTo(-Math.sin(huong), 5);
      expect(Math.cos(b.huong)).toBeCloseTo(-Math.cos(huong), 5);
    }
  });
});
