/** Giai đoạn 2 - đổi tọa độ trong trình duyệt và danh sách địa danh từ máy chủ. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { donViTuMayChu, lienKetAnToan, sdtAnToan, thongTinDonVi, trungTen, tuMayChu } from '../dia-danh-may-chu';
import { timTruSo } from '../vi-tri';
import { sangCanh, sangUtm48 } from '../toa-do';
import type { RanhGioi } from '../ranh-gioi';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8'));
const goc = JSON.parse(readFileSync('data/boundary/nui-cam.geojson', 'utf8')).features[0].geometry.coordinates[0] as Array<[number, number]>;
const ranh = JSON.parse(readFileSync('public/data/ranh-gioi.json', 'utf8')) as RanhGioi;

describe('đổi tọa độ trong trình duyệt', () => {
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

  it('nhận cả mảng trần lẫn vỏ { data }; đổi tọa độ, lấy độ cao từ địa hình, giữ mô tả và liên kết', () => {
    for (const vao of [[dong], { data: [dong] }]) {
      const [p] = tuMayChu(vao, nc);
      expect(p).toMatchObject({ ma: 'osm-n1', ten: 'Tượng Phật Di Lặc', loai: 'tham-quan', cao: 12.3, moTa: 'Tượng cao 33,6 m.\nNhìn ra hồ.', lienKet: 'https://thongtin.xanuicam.vn/tin/a' });
      expect(p.x).toBeLessThan(0);
    }
  });

  it('bỏ dòng thiếu tên / tọa độ hỏng / ngoài xã; loại lạ về "tham-quan"; liên kết lạ bị bỏ', () => {
    expect(tuMayChu([{ ...dong, ten: '' }, { ...dong, viDo: 'x' }, { ...dong, kinhDo: 120 }], nc)).toHaveLength(0);
    expect(tuMayChu([{ ...dong, loai: 'bi-mat', lienKet: 'javascript:alert(1)' }], nc)[0]).toMatchObject({ loai: 'tham-quan', lienKet: null });
    expect(tuMayChu(null, nc)).toEqual([]);
    expect(tuMayChu({ message: 'lỗi' }, nc)).toEqual([]);
    expect(lienKetAnToan('http://a.vn/x')).toBe('http://a.vn/x');
    expect(lienKetAnToan('https://a.vn/"x')).toBeNull();
  });
});

describe('cơ quan, đơn vị từ /cms/ban-do (đợt 13/10, Phase 2)', () => {
  const nc = { goc: mt.gocUtm, caoTai: () => 20, trongXa: () => true };
  const dv = (o: Record<string, unknown> = {}) => ({
    ma: 'dv-2', ten: 'Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm', loai: 'Cơ quan hành chính', kieu: 'tru-so', diaChi: 'TL.948, ấp An Hòa',
    gioLamViec: 'T2-T6 7:00-11:00, 13:00-17:00', viDo: 10.48283, kinhDo: 105.02392, moTa: null, sdt: null, nhanSu: [], ...o,
  });
  const diaDanh = (ten: string, viDo: number, kinhDo: number) => ({ ma: `qt-${ten}`, ten, loai: 'tham-quan', viDo, kinhDo, moTa: null, lienKet: null });

  it('đọc vỏ mới { data: { diaDanh, donVi } }; vỏ cũ (mảng) vẫn chạy và không có đơn vị', () => {
    const moi = tuMayChu({ data: { diaDanh: [diaDanh('Chợ An Hảo', 10.482804, 105.022962)], donVi: [dv()] } }, nc);
    expect(moi.map((p) => p.ma)).toEqual(['qt-Chợ An Hảo', 'dv-2']);
    expect(moi[1]).toMatchObject({ loai: 'co-quan', kieu: 'tru-so', diaChi: 'TL.948, ấp An Hòa', cao: 20 });
    expect(tuMayChu([diaDanh('Chợ An Hảo', 10.482804, 105.022962)], nc)).toHaveLength(1);
    expect(tuMayChu({ diaDanh: [], donVi: [dv()] }, nc)).toHaveLength(1);
  });

  it('các đơn vị chung tòa nhà gộp MỘT điểm mang tên đơn vị đứng đầu; đơn vị ở xa là điểm riêng', () => {
    const ds = donViTuMayChu([
      dv(), dv({ ma: 'dv-3', ten: 'Ban Xây dựng Đảng', viDo: 10.48284, kinhDo: 105.02393 }),
      dv({ ma: 'dv-13', ten: 'Công an xã', kieu: 'cong-an', viDo: 10.48988, kinhDo: 105.01964 }),
      dv({ ma: 'dv-24', ten: 'Ban Pháp chế HĐND', viDo: null, kinhDo: null }),
    ], nc);
    expect(ds.map((p) => [p.ma, p.loai, p.donVi?.map((v) => v.ten)])).toEqual([
      ['dv-2', 'co-quan', ['Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm', 'Ban Xây dựng Đảng']],
      ['dv-13', 'cong-an', ['Công an xã']],
    ]);
  });

  it('địa danh nhập tay trùng với một đơn vị (cùng tên, gần nhau) nhường chỗ; trùng tên mà ở XA thì giữ', () => {
    const ds = tuMayChu({
      diaDanh: [
        diaDanh('UBND xã Núi Cấm', 10.482838, 105.024065), diaDanh('Công an xã', 10.489689, 105.019641),
        diaDanh('Ban Chỉ huy quân sự', 10.47603, 105.089229), diaDanh('Chợ An Hảo', 10.482804, 105.022962),
        diaDanh('Trạm Y tế', 10.60, 105.10),
      ],
      donVi: [
        dv(), dv({ ma: 'dv-13', ten: 'Công an xã', kieu: 'cong-an', viDo: 10.48988, kinhDo: 105.01964 }),
        dv({ ma: 'dv-12', ten: 'Ban Chỉ huy quân sự xã', viDo: 10.4762, kinhDo: 105.08898 }),
        dv({ ma: 'dv-11', ten: 'Trạm Y tế', kieu: 'y-te', viDo: 10.48497, kinhDo: 105.02336 }),
      ],
    }, nc);
    expect(ds.map((p) => p.ten)).toEqual(['Chợ An Hảo', 'Trạm Y tế', 'Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm', 'Công an xã', 'Ban Chỉ huy quân sự xã', 'Trạm Y tế']);
    // ⚠️ Điểm vào lần đầu tìm trụ sở theo TÊN: sau khi dòng nhập tay "UBND xã Núi Cấm" nhường chỗ, đơn vị từ /cms/ban-do phải khớp.
    expect(timTruSo(ds)?.ma).toBe('dv-2');
    expect(trungTen('Chợ An Hảo', 'Trường Tiểu học A')).toBe(false);
  });

  it('kiểu lạ về "khac" (cơ quan); chùa về cơ sở tín ngưỡng; ngoài xã bị bỏ', () => {
    expect(donViTuMayChu([dv({ kieu: 'doanh-trai' })], nc)[0]).toMatchObject({ loai: 'co-quan', kieu: 'khac' });
    expect(donViTuMayChu([dv({ kieu: 'chua-khmer' })], nc)[0]).toMatchObject({ loai: 'tin-nguong', kieu: 'chua-khmer' });
    expect(donViTuMayChu([dv()], { ...nc, trongXa: () => false })).toEqual([]);
  });

  it('số điện thoại chỉ nhận ký tự của số máy - giá trị đi vào href tel:', () => {
    expect(sdtAnToan(' 0296 376 0042 ')).toBe('0296 376 0042');
    expect(sdtAnToan('+84 (296) 3760.042')).toBe('+84 (296) 3760.042');
    expect(sdtAnToan('javascript:alert(1)')).toBeNull();
    expect(sdtAnToan('0296"onclick=')).toBeNull();
    expect(sdtAnToan('--')).toBeNull();
    expect(sdtAnToan(null)).toBeNull();
  });

  it('bảng thông tin: MẶC ĐỊNH chỉ địa chỉ + giờ làm việc; liên lạc chỉ có khi máy chủ gửi', () => {
    const t = (x: string) => x;
    const [kin] = donViTuMayChu([dv()], nc);
    expect(thongTinDonVi(kin, t)).toEqual([
      { kieu: 'nhan', chu: 'Địa chỉ: TL.948, ấp An Hòa' }, { kieu: 'nhan', chu: 'Giờ làm việc: T2-T6 7:00-11:00, 13:00-17:00' },
    ]);
    const [mo] = donViTuMayChu([
      dv({ sdt: '02963760042', nhanSu: [{ hoTen: 'Nguyễn Văn A', chucVu: 'Chủ tịch UBND', sdt: '0900000001' }, { hoTen: '', sdt: '1' }] }),
      dv({ ma: 'dv-3', ten: 'Ban Xây dựng Đảng', viDo: 10.48284, kinhDo: 105.02393 }),
    ], nc);
    expect(thongTinDonVi(mo, t).slice(2)).toEqual([
      { kieu: 'don-vi', chu: 'Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm', sdt: '02963760042' },
      { kieu: 'nguoi', chu: 'Nguyễn Văn A - Chủ tịch UBND', sdt: '0900000001' },
      { kieu: 'don-vi', chu: 'Ban Xây dựng Đảng', sdt: null },
    ]);
    const [mot] = donViTuMayChu([dv({ ten: 'Trạm Y tế', kieu: 'y-te', sdt: '0296 111 222' })], nc);
    expect(thongTinDonVi(mot, (x) => (x === 'Điện thoại:' ? 'Phone:' : x)).at(-1)).toEqual({ kieu: 'don-vi', chu: 'Phone:', sdt: '0296 111 222' });
  });
});
