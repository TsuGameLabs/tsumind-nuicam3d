import { describe, expect, it } from 'vitest';
import { chuThuGon, docNhoKhoi, khoiDangMo, laKhoiThuGon, maKhoi, quaNguongKeo, tabThuVien, viecEsc, viTriKeo } from '../giao-dien-studio';

// ST1 (11/11/2026): giao diện studio - phần thuần. Trình duyệt: `tools/thu/dot-st1.mjs`.
describe('khối thu gọn theo ngữ cảnh', () => {
  it('bốn khối công cụ của tuyến đường thu gọn mặc định, khối khác không', () => {
    for (const t of ['Cột dọc tuyến', 'Vạch kẻ + gạch vỉa hè', 'Biển báo', 'Đường song song (làn xe máy, đường gom, lối đi)']) expect(laKhoiThuGon(t), t).toBe(true);
    for (const t of ['Mặt cắt ngang', 'Công cụ', 'Tốc độ', '']) expect(laKhoiThuGon(t), t).toBe(false);
  });
  it('mã khối ASCII ổn định, tiêu đề dài khớp khối gốc', () => {
    expect(maKhoi('Cột dọc tuyến')).toBe('khoi-cot-doc-tuyen');
    expect(maKhoi('Vạch kẻ + gạch vỉa hè')).toBe('khoi-vach-ke-gach-via-he');
    expect(maKhoi('Đường song song (làn xe máy, đường gom, lối đi)')).toBe('khoi-duong-song-song');
  });
  it('mặc định đóng, nhớ trạng thái người dùng bấm', () => {
    expect(khoiDangMo('Biển báo', {})).toBe(false);
    expect(khoiDangMo('Biển báo', { 'khoi-bien-bao': true })).toBe(true);
    expect(khoiDangMo('Biển báo', { 'khoi-bien-bao': false })).toBe(false);
  });
  it('đọc bộ nhớ: hỏng / sai kiểu -> bỏ', () => {
    expect(docNhoKhoi(null)).toEqual({});
    expect(docNhoKhoi('{')).toEqual({});
    expect(docNhoKhoi('[1]')).toEqual({});
    expect(docNhoKhoi('{"khoi-bien-bao":true,"khoi-x":"co","__proto__":true,"la":false}')).toEqual({ 'khoi-bien-bao': true });
  });
});

describe('nút Thu gọn / Mở rộng', () => {
  it('chữ theo trạng thái + nhãn kèm tên bảng', () => {
    expect(chuThuGon(false, 'bảng thuộc tính')).toEqual({ chu: 'Thu gọn', nhan: 'Thu gọn bảng thuộc tính' });
    expect(chuThuGon(true, 'bảng phụ')).toEqual({ chu: 'Mở rộng', nhan: 'Mở rộng bảng phụ' });
  });
});

describe('kéo mô hình bám con trỏ', () => {
  it('ngưỡng 4 px', () => {
    expect(quaNguongKeo(2, 2)).toBe(false);
    expect(quaNguongKeo(3, 3)).toBe(true);
  });
  it('giữ độ lệch lúc nhấn, bắt lưới 1 m', () => {
    expect(viTriKeo([10, 20], [1.5, -0.5], false)).toEqual([8.5, 20.5]);
    expect(viTriKeo([10.2, 20.7], [0.4, 0.1], true)).toEqual([10, 21]);
  });
});

describe('Esc', () => {
  it('việc đang dở trước, rồi bỏ chọn, đóng bảng, về Chọn', () => {
    expect(viecEsc({ dangKeo: true, coChon: true, bangPhai: true })).toBe('huy-keo');
    expect(viecEsc({ hopMo: true, dangKeo: true })).toBe('dong-hop');
    expect(viecEsc({ datMau: true, coChon: false, congCuKhacChon: true })).toBe('bo-mau');
    expect(viecEsc({ dangVe: true, coChon: true })).toBe('huy-ve');
    expect(viecEsc({ coChon: true, bangPhai: true })).toBe('bo-chon');
    expect(viecEsc({ bangPhai: true, congCuKhacChon: true })).toBe('dong-bang');
    expect(viecEsc({ congCuKhacChon: true })).toBe('ve-chon');
    expect(viecEsc({})).toBeNull();
  });
});

describe('tab modal Đặt mô hình 3D', () => {
  it('Tất cả + nhóm có mẫu theo thứ tự, kèm số', () => {
    expect(tabThuVien(['thuc-vat', 'nha', 'thuc-vat', 'phuong-tien'], ['nha', 'cong-trinh', 'thuc-vat', 'phuong-tien'])).toEqual([
      { ma: 'tat-ca', so: 4 }, { ma: 'nha', so: 1 }, { ma: 'thuc-vat', so: 2 }, { ma: 'phuong-tien', so: 1 },
    ]);
    expect(tabThuVien([], ['nha'])).toEqual([{ ma: 'tat-ca', so: 0 }]);
  });
});
