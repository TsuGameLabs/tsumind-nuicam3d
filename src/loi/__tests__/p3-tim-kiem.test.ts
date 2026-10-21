import { describe, expect, it } from 'vitest';
import { boDau, diemKhop, docToaDo, taoChiMuc, vn2000SangWgs84, type MucTim } from '../tim-kiem-ban-do';
import { sangVn2000AnGiang } from '../vn2000';
import { sangLonLat } from '../toa-do';

const GOC = { e: 504348, n: 1157813 };
const DS: MucTim[] = [
  { ma: 'ubnd', ten: 'UBND xã Núi Cấm', loai: 'tru-so', x: 10, z: 10 },
  { ma: 'chua', ten: 'Chùa Vạn Linh', loai: 'dia-danh', x: 20, z: 20 },
  { ma: 'an-hoa', ten: 'Ấp An Hòa', loai: 'ap', x: 30, z: 30 },
  { ma: 'd1', ten: 'Đường tỉnh 948', loai: 'duong', x: 40, z: 40 },
  { ma: 'd2', ten: 'Đường tỉnh 948', loai: 'duong', x: 45, z: 45 },
  { ma: 'ct', ten: 'Nhà văn hóa ấp An Hòa', loai: 'cong-trinh', x: 50, z: 50 },
  { ma: 'rong', ten: '   ', loai: 'duong', x: 0, z: 0 },
];

describe('P3 - tìm kiếm bản đồ (thuần)', () => {
  it('bỏ dấu tiếng Việt', () => {
    expect(boDau('Ấp  An Hòa')).toBe('ap an hoa');
    expect(boDau('Đường tỉnh ĐT.948')).toBe('duong tinh dt.948');
  });
  it('điểm khớp: trùng > đầu chuỗi > đầu từ > đủ từ > chuỗi con > mờ', () => {
    const t = (q: string, ten: string) => diemKhop(boDau(q), boDau(ten), boDau(ten).split(' '));
    expect(t('chua van linh', 'Chùa Vạn Linh')).toBe(100);
    expect(t('chua', 'Chùa Vạn Linh')).toBeGreaterThan(t('van', 'Chùa Vạn Linh'));
    expect(t('van linh', 'Chùa Vạn Linh')).toBeGreaterThan(0);
    expect(t('cvlinh', 'chua van linh')).toBeGreaterThan(0); // mờ
    expect(t('xyz', 'Chùa Vạn Linh')).toBe(0);
  });
  it('tìm "ubnd", "an hoa", "948" - xếp đúng, bỏ trùng, bỏ tên rỗng', () => {
    const cm = taoChiMuc(DS, GOC);
    expect(cm.so).toBe(6);
    expect(cm.tim('ubnd')[0].ma).toBe('ubnd');
    const a = cm.tim('an hoa');
    expect(a[0].ma).toBe('an-hoa'); expect(a.map((m) => m.ma)).toContain('ct');
    const d = cm.tim('948');
    expect(d.filter((m) => m.loai === 'duong').length).toBe(1);
    expect(cm.tim('')).toEqual([]);
  });
  it('tọa độ vĩ / kinh độ (hai thứ tự, dấu phẩy thập phân) -> kết quả đặt đúng điểm', () => {
    expect(docToaDo('10.47, 105.03')).toMatchObject({ viDo: 10.47, kinhDo: 105.03, kieu: 'wgs84' });
    expect(docToaDo('105.03 10.47')).toMatchObject({ viDo: 10.47, kinhDo: 105.03 });
    expect(docToaDo('10,47 105,03')).toMatchObject({ viDo: 10.47, kinhDo: 105.03 });
    expect(docToaDo('ubnd 948')).toBeNull();
    const r = taoChiMuc(DS, GOC).tim('10.47, 105.03')[0];
    expect(r.loai).toBe('toa-do');
    const [lon, lat] = sangLonLat(r.x, r.z, GOC);
    expect(lon).toBeCloseTo(105.03, 6); expect(lat).toBeCloseTo(10.47, 6);
  });
  it('VN-2000 An Giang: đổi ngược khớp hàm xuôi < 1 mm; nhận cả hai thứ tự X Y', () => {
    const [e, n] = sangVn2000AnGiang(105.0312, 10.4567);
    const [lon, lat] = vn2000SangWgs84(e, n);
    expect(lon).toBeCloseTo(105.0312, 8); expect(lat).toBeCloseTo(10.4567, 8);
    const a = docToaDo(`${n.toFixed(3)} ${e.toFixed(3)}`)!;
    expect(a.kieu).toBe('vn2000'); expect(a.kinhDo).toBeCloseTo(105.0312, 6); expect(a.viDo).toBeCloseTo(10.4567, 6);
    expect(docToaDo(`${e.toFixed(3)}, ${n.toFixed(3)}`)!.viDo).toBeCloseTo(10.4567, 6);
  });
});
