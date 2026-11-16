import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CON_QT, DUONG_DAN_THE, duongCua, khopDuong, NHOM_QT, THE_QT, tieuDeQt, timThe, tuHashCu } from '../dinh-tuyen-studio';
import { soSanhO, xepTrang } from '../bang-quan-tri';

describe('X2 - định tuyến trang quản trị studio', () => {
  it('trang gốc + thẻ + thẻ con; đường lạ -> null (404)', () => {
    for (const d of ['/', '/index.html', '/quan-tri', '/quan-tri.html']) expect(khopDuong(d)).toEqual({ ma: '', con: '' });
    expect(khopDuong('/an-ninh')).toEqual({ ma: 'an-ninh', con: '' });
    expect(khopDuong('/an-ninh/')).toEqual({ ma: 'an-ninh', con: '' });
    expect(khopDuong('/an-ninh/chan-ip')).toEqual({ ma: 'an-ninh', con: 'chan-ip' });
    expect(khopDuong('/nguoi-choi')).toEqual({ ma: 'nguoi-choi', con: '' });
    for (const d of ['/an-ninh/la', '/an-ninh/chan-ip/x', '/khong-co', '/studio', '/ranh-gioi', '/dia-danh/su-kien', '//', '/An-Ninh', '/an-ninh//'])
      expect(khopDuong(d), d).toBeNull();
  });
  it('mọi thẻ thuộc đúng một nhóm; đường dẫn đi -> về khớp', () => {
    expect(NHOM_QT.flatMap((n) => n.the).sort()).toEqual([...THE_QT].sort());
    for (const d of DUONG_DAN_THE) {
      const t = khopDuong(d)!;
      expect(duongCua(t.ma, t.con)).toBe(d);
    }
    expect(DUONG_DAN_THE).toContain('/an-ninh/su-kien');
    expect(Object.keys(CON_QT['an-ninh']!)).toEqual(['su-kien', 'nguong', 'chan-ip', 'chan-thiet-bi', 'lien-ket', 'csp', 'kiem-toan', 'san-sang']); // AN1: + kiểm toán; AN-A: + chặn thiết bị; AN-B: + liên kết ký; SEC1: + báo cáo CSP; SEC4: + sẵn sàng
  });
  it('/#<the> cũ -> đường dẫn mới; hash lạ bỏ qua', () => {
    expect(tuHashCu('#the-gioi')).toBe('/the-gioi');
    expect(tuHashCu('#xyz')).toBeNull();
    expect(tuHashCu('')).toBeNull();
  });
  it('tiêu đề theo khu vực; tìm không dấu', () => {
    expect(tieuDeQt('An ninh', 'Chặn IP')).toBe('Chặn IP - An ninh - Studio Núi Cấm 3D');
    expect(tieuDeQt('Địa danh')).toBe('Địa danh - Studio Núi Cấm 3D');
    const ds = [{ nhan: 'Địa danh' }, { nhan: 'An ninh' }, { nhan: 'Nhật ký' }];
    expect(timThe(ds, 'dia')?.nhan).toBe('Địa danh');
    expect(timThe(ds, 'NHAT KY')?.nhan).toBe('Nhật ký');
    expect(timThe(ds, '  ')).toBeNull();
  });
  it('_routes.json studio có ĐỦ đường dẫn thẻ (CSP NONCE) + 404.html được chép', () => {
    const r = JSON.parse(readFileSync('studio-pages/_routes.json', 'utf8')) as { include: string[] };
    for (const d of DUONG_DAN_THE) expect(r.include, d).toContain(d);
    expect(r.include.length).toBeLessThanOrEqual(100);
    expect(readFileSync('vite.studio.config.ts', 'utf8')).toContain("'studio-pages/404.html'");
    expect(readFileSync('studio-pages/functions/_middleware.js', 'utf8')).toContain('khopDuong');
  });
});

describe('X2 - bảng chuẩn', () => {
  const chu = [['Chùa', '12'], ['ấp Bà Đội', '3'], ['Bến xe', ''], ['an ninh', '100']];
  it('so sánh: số theo số, chữ theo tiếng Việt, ô rỗng cuối', () => {
    expect(soSanhO('3', '12')).toBeLessThan(0);
    expect(soSanhO('', '1')).toBeGreaterThan(0);
    expect(soSanhO('b', 'A')).toBeGreaterThan(0);
  });
  it('tìm không dấu + sắp xếp + phân trang (kẹp trang)', () => {
    expect(xepTrang(chu, { q: 'ba doi', cot: -1, tang: true, trang: 1, co: 10 }).chiSo).toEqual([1]);
    expect(xepTrang(chu, { q: '', cot: 1, tang: true, trang: 1, co: 10 }).chiSo).toEqual([1, 0, 3, 2]);
    expect(xepTrang(chu, { q: '', cot: 1, tang: false, trang: 1, co: 10 }).chiSo).toEqual([2, 3, 0, 1]);
    const k = xepTrang(chu, { q: '', cot: -1, tang: true, trang: 9, co: 3 });
    expect(k).toEqual({ chiSo: [3], tong: 4, soTrang: 2, trang: 2 });
    expect(xepTrang([], { q: 'x', cot: 0, tang: true, trang: 1, co: 25 })).toEqual({ chiSo: [], tong: 0, soTrang: 1, trang: 1 });
  });
});
