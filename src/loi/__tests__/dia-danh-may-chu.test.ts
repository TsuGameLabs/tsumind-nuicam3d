/** Giai đoạn 2 - đổi toạ độ trong trình duyệt và danh sách địa danh từ máy chủ. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lienKetAnToan, tuMayChu } from '../dia-danh-may-chu';
import { sangCanh, sangUtm48 } from '../toa-do';
import type { RanhGioi } from '../ranh-gioi';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8'));
const goc = JSON.parse(readFileSync('data/boundary/nui-cam.geojson', 'utf8')).features[0].geometry.coordinates[0] as Array<[number, number]>;
const ranh = JSON.parse(readFileSync('public/data/ranh-gioi.json', 'utf8')) as RanhGioi;

describe('đổi toạ độ trong trình duyệt', () => {
  it('khớp đường proj4 của công cụ dựng dữ liệu trên MỌI đỉnh ranh giới (lệch dưới 6 cm do làm tròn 0,1 m)', () => {
    expect(goc.length).toBe(ranh.vong[0].length);
    let lechMax = 0;
    goc.forEach(([lon, lat], i) => {
      const [x, z] = sangCanh(lon, lat, mt.gocUtm);
      lechMax = Math.max(lechMax, Math.hypot(x - ranh.vong[0][i][0], z - ranh.vong[0][i][1]));
    });
    expect(lechMax).toBeLessThan(0.08);
  });

  it('kinh tuyến trục 105 độ cho E = 500.000; phía đông thì E lớn hơn, phía bắc thì N lớn hơn', () => {
    expect(sangUtm48(105, 10.5)[0]).toBeCloseTo(500000, 3);
    expect(sangUtm48(105.1, 10.5)[0]).toBeGreaterThan(500000);
    expect(sangUtm48(105, 10.6)[1]).toBeGreaterThan(sangUtm48(105, 10.5)[1]);
  });
});

describe('địa danh từ máy chủ', () => {
  const nc = { goc: mt.gocUtm, caoTai: () => 12.34, trongXa: (x: number) => x > -9000 && x < 9000 };
  const dong = { ma: 'osm-n1', ten: ' Tượng Phật Di Lặc ', loai: 'tham-quan', viDo: 10.4974, kinhDo: 104.9843, moTa: ' Tượng cao 33,6 m.\nNhìn ra hồ. ', lienKet: 'https://thongtin.xanuicam.vn/tin/a' };

  it('nhận cả mảng trần lẫn vỏ { data }; đổi toạ độ, lấy độ cao từ địa hình, giữ mô tả và liên kết', () => {
    for (const vao of [[dong], { data: [dong] }]) {
      const [p] = tuMayChu(vao, nc);
      expect(p).toMatchObject({ ma: 'osm-n1', ten: 'Tượng Phật Di Lặc', loai: 'tham-quan', cao: 12.3, moTa: 'Tượng cao 33,6 m.\nNhìn ra hồ.', lienKet: 'https://thongtin.xanuicam.vn/tin/a' });
      expect(p.x).toBeLessThan(0);
    }
  });

  it('bỏ dòng thiếu tên / toạ độ hỏng / ngoài xã; loại lạ về "tham-quan"; liên kết lạ bị bỏ', () => {
    expect(tuMayChu([{ ...dong, ten: '' }, { ...dong, viDo: 'x' }, { ...dong, kinhDo: 120 }], nc)).toHaveLength(0);
    expect(tuMayChu([{ ...dong, loai: 'bi-mat', lienKet: 'javascript:alert(1)' }], nc)[0]).toMatchObject({ loai: 'tham-quan', lienKet: null });
    expect(tuMayChu(null, nc)).toEqual([]);
    expect(tuMayChu({ message: 'lỗi' }, nc)).toEqual([]);
    expect(lienKetAnToan('http://a.vn/x')).toBe('http://a.vn/x');
    expect(lienKetAnToan('https://a.vn/"x')).toBeNull();
  });
});
