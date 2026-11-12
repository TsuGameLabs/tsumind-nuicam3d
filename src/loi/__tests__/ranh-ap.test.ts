import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import proj4 from 'proj4';
import {
  apTai, canhGanNhat, DANH_MUC_AP, diemNhan, dichDinh, dienTichHinh, dinhGanNhat, docBanRanh, ganVung, kiemRanh, maAp,
  sangGeoJson, themDinh, thongKe, trongHinh, tuCat, xoaDinh, type BanRanhAp, type Diem,
} from '../ranh-ap';
import { PROJ4_VN2000_AN_GIANG, sangVn2000AnGiang } from '../vn2000';
import { chuanLop, docCauHinhUrl, docLenh, docLopLuu, vietLopLuu, khoangCachSangZoom, metMoiDiemAnhMercator, ngatTuNhien, zoomSangKhoangCach, noiSuyMau, toMauTheoAp, vietCauHinhUrl } from '../nhung';
import { sangLonLat } from '../toa-do';

const banThat = docBanRanh(JSON.parse(readFileSync('public/data/ranh-ap.json', 'utf8')))!;
const xa = JSON.parse(readFileSync('public/data/ranh-gioi.json', 'utf8')).vong[0] as Diem[];
const goc = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')).gocUtm as { e: number; n: number };

/** Hai ấp vuông 100 x 100 dùng chung cạnh x = 100, trong "xã" 200 x 100. */
const ban = (): BanRanhAp => ({
  phienBan: 1, trangThai: 'NHAP', ghiChu: '', nguon: 'thu', giayPhep: '', ngay: '2026-10-20',
  ap: [
    { ma: 'an-hoa', ten: 'An Hòa', hinh: [[[[0, 0], [100, 0], [100, 100], [0, 100]]]] },
    { ma: 'an-thanh', ten: 'An Thạnh', hinh: [[[[100, 0], [200, 0], [200, 100], [100, 100]]]] },
  ],
});
const xaThu: Diem[] = [[0, 0], [200, 0], [200, 100], [0, 100]];
const chiLoi = (b: BanRanhAp) => kiemRanh(b, xaThu).filter((v) => v.muc === 'loi' && v.loai !== 'thieu-ap');

describe('maAp - khớp cột ẤP của bảng tính bên ngoài', () => {
  it('nhận mọi cách viết', () => {
    expect(maAp('Ấp An Hòa')).toBe('an-hoa');
    expect(maAp('AN HOÀ')).toBe('an-hoa');
    expect(maAp('an hoa')).toBe('an-hoa');
    expect(maAp('  ấp   Vồ  Đầu ')).toBe('vo-dau');
    expect(maAp('thien-tue')).toBe('thien-tue');
    expect(maAp('Tân Định')).toBe('tan-dinh');
    expect(maAp(7)).toBe('tan-dinh');
    expect(maAp('3')).toBe('an-loi');
  });
  it('từ chối thứ không phải ấp', () => {
    for (const x of ['Toàn xã', '', 'Ấp Không Có', '8', null, undefined, {}, 0]) expect(maAp(x)).toBeNull();
  });
  it('danh mục 7 ấp đúng thứ tự `ap_so_lieu.thu_tu` của ubnd', () => {
    expect(DANH_MUC_AP.map((a) => `${a.so}:${a.ten}`)).toEqual(['1:An Hòa', '2:An Thạnh', '3:An Lợi', '4:Thiên Tuế', '5:Vồ Đầu', '6:Tân Thành', '7:Tân Định']);
  });
});

describe('docBanRanh - dữ liệu không tin cậy', () => {
  it('nhận bản hợp lệ, bỏ đỉnh lặp cuối, sắp theo danh mục', () => {
    const b = docBanRanh({ trangThai: 'NHAP', ap: [{ ma: 'An Thạnh', hinh: [[[[0, 0], [1, 0], [1, 1], [0, 0]]]] }, { ma: 'an-hoa', hinh: [] }] })!;
    expect(b.ap.map((a) => a.ma)).toEqual(['an-hoa', 'an-thanh']);
    expect(b.ap[1].hinh[0][0]).toHaveLength(3);
  });
  it('từ chối ấp trùng, mã lạ, vòng < 3 đỉnh, số không hữu hạn, tọa độ quá xa', () => {
    expect(docBanRanh({ ap: [{ ma: 'an-hoa', hinh: [] }, { ma: 'an-hoa', hinh: [] }] })).toBeNull();
    expect(docBanRanh({ ap: [{ ma: 'x', hinh: [] }] })).toBeNull();
    expect(docBanRanh({ ap: [{ ma: 'an-hoa', hinh: [[[[0, 0], [1, 1]]]] }] })).toBeNull();
    expect(docBanRanh({ ap: [{ ma: 'an-hoa', hinh: [[[[0, 0], [1, NaN], [1, 1]]]] }] })).toBeNull();
    expect(docBanRanh({ ap: [{ ma: 'an-hoa', hinh: [[[[0, 0], [1e6, 0], [1, 1]]]] }] })).toBeNull();
    expect(docBanRanh(null)).toBeNull();
  });
  it('trạng thái lạ -> TAM', () => expect(docBanRanh({ trangThai: 'XYZ', ap: [] })!.trangThai).toBe('TAM'));
});

describe('sửa giữ ĐỈNH CHUNG - ranh chung không tách', () => {
  it('kéo đỉnh chung dời ở cả hai ấp, không hở / chồng', () => {
    const b = dichDinh(ban(), [100, 100], [130, 100]);
    expect(b.ap[0].hinh[0][0][2]).toEqual([130, 100]);
    expect(b.ap[1].hinh[0][0][3]).toEqual([130, 100]);
    expect(chiLoi(b)).toEqual([]);
    expect(dienTichHinh(b.ap[0].hinh) + dienTichHinh(b.ap[1].hinh)).toBeCloseTo(20000);
  });
  it('thêm đỉnh giữa cạnh chung chèn vào cả hai vòng (cả hai chiều)', () => {
    const b = themDinh(ban(), [100, 0], [100, 100], [100, 50]);
    expect(b.ap[0].hinh[0][0]).toHaveLength(5);
    expect(b.ap[1].hinh[0][0]).toHaveLength(5);
    const b2 = dichDinh(b, [100, 50], [80, 50]);
    expect(chiLoi(b2)).toEqual([]);
  });
  it('xóa đỉnh ở mọi vòng; vòng còn < 3 đỉnh thì từ chối', () => {
    const b = themDinh(ban(), [100, 0], [100, 100], [100, 50]);
    expect(xoaDinh(b, [100, 50])!.ap[1].hinh[0][0]).toHaveLength(4);
    const tamGiac: BanRanhAp = { ...ban(), ap: [{ ma: 'an-hoa', ten: 'An Hòa', hinh: [[[[0, 0], [1, 0], [0, 1]]]] }] };
    expect(xoaDinh(tamGiac, [1, 0])).toBeNull();
  });
  it('bản cũ không bị đổi (hoàn tác chỉ cần giữ tham chiếu)', () => {
    const b = ban();
    dichDinh(b, [100, 100], [130, 100]);
    expect(b.ap[0].hinh[0][0][2]).toEqual([100, 100]);
  });
  it('đỉnh / cạnh gần nhất', () => {
    expect(dinhGanNhat(ban(), 98, 97, 5)).toEqual([100, 100]);
    expect(dinhGanNhat(ban(), 50, 50, 5)).toBeNull();
    expect(canhGanNhat(ban(), 101, 40, 3)!.p).toEqual([100, 40]);
  });
});

describe('ganVung - chuyển đất giữa hai ấp', () => {
  it('cộng vào ấp đích, trừ khỏi ấp kia, tổng không đổi, không hở', () => {
    const b = ganVung(ban(), 'an-thanh', [[50, -10], [150, -10], [150, 110], [50, 110]], xaThu);
    expect(dienTichHinh(b.ap[0].hinh)).toBeCloseTo(5000, 0);
    expect(dienTichHinh(b.ap[1].hinh)).toBeCloseTo(15000, 0);
    expect(chiLoi(b)).toEqual([]);
  });
  it('phần ngoài xã bị cắt bỏ', () => {
    const b = ganVung(ban(), 'an-hoa', [[-50, -50], [20, -50], [20, 150], [-50, 150]], xaThu);
    expect(dienTichHinh(b.ap[0].hinh)).toBeCloseTo(10000, 0);
  });
  it('tạo ấp chưa có', () => {
    const b = ganVung(ban(), 'an-loi', [[10, 10], [40, 10], [40, 40], [10, 40]], xaThu);
    expect(b.ap.map((a) => a.ma)).toEqual(['an-hoa', 'an-thanh', 'an-loi']);
    expect(dienTichHinh(b.ap[0].hinh)).toBeCloseTo(9100, 0);
  });
});

describe('đỉnh trên ranh xã: giữa cạnh trượt trên cạnh, trùng góc thì khóa (trang Ranh giới)', async () => {
  const { canhChua, chieuLenCanh } = await import('../ranh-ap');
  it('giữa cạnh: một cạnh; tại góc: hai cạnh; chiếu dừng ở góc, không vượt qua', () => {
    expect(canhChua(xaThu, [50, 0])).toHaveLength(1);
    expect(canhChua(xaThu, [200, 0])).toHaveLength(2);
    expect(chieuLenCanh(canhChua(xaThu, [50, 0]), 260, 40)).toEqual([200, 0]);
    expect(chieuLenCanh(canhChua(xaThu, [50, 0]), 80, -30)).toEqual([80, 0]);
  });
  it('trên dữ liệu thật: mọi đỉnh ấp trên ranh xã đều là GÓC (khóa); đỉnh thêm vào giữa cạnh ranh xã trượt được, vẫn 0 lỗi', () => {
    let goc = 0; let n = 0;
    for (const a of banThat.ap) {
      const v = a.hinh[0][0];
      for (let i = 0; i < v.length; i += 1) {
        const c = canhChua(xa, v[i]);
        if (c.length === 2) goc += 1;
        const q = v[(i + 1) % v.length];
        // Cạnh của ấp nằm TRÊN ranh xã: hai đầu cùng là góc xã và trung điểm nằm trên ranh xã.
        const giua: Diem = [Math.round(((v[i][0] + q[0]) / 2) * 1e4) / 1e4, Math.round(((v[i][1] + q[1]) / 2) * 1e4) / 1e4];
        if (n >= 12 || canhChua(xa, giua, 0.01).length !== 1) continue;
        n += 1;
        const b = themDinh(banThat, v[i], q, giua);
        const den = chieuLenCanh(canhChua(xa, giua, 0.01), giua[0] + 400, giua[1] - 300)!;
        const b2 = dichDinh(b, giua, [Math.round(den[0] * 1e4) / 1e4, Math.round(den[1] * 1e4) / 1e4]);
        expect(kiemRanh(b2, xa).filter((x) => x.muc === 'loi'), `cạnh ${v[i]} - ${q}`).toEqual([]);
      }
    }
    expect(goc).toBeGreaterThan(50);
    expect(n).toBeGreaterThan(5);
  });
});

describe('kiemRanh', () => {
  it('phát hiện chồng', () => {
    const b = dichDinh(ban(), [100, 0], [100, 0]);
    b.ap[1].hinh = [[[[90, 0], [200, 0], [200, 100], [90, 100]]]];
    expect(chiLoi(b).map((v) => v.loai)).toEqual(['chong']);
  });
  it('phát hiện hở', () => {
    const b = ban();
    b.ap[1].hinh = [[[[110, 0], [200, 0], [200, 100], [110, 100]]]];
    expect(chiLoi(b).map((v) => v.loai)).toEqual(['ho']);
  });
  it('phát hiện ra ngoài xã và tự cắt', () => {
    const b = ban();
    b.ap[1].hinh = [[[[100, 0], [250, 0], [250, 100], [100, 100]]]];
    expect(chiLoi(b).map((v) => v.loai)).toEqual(['ngoai-xa']);
    expect(tuCat([[0, 0], [10, 10], [10, 0], [0, 10]])).not.toBeNull();
    expect(tuCat([[0, 0], [10, 0], [10, 10], [0, 10]])).toBeNull();
  });
  it('báo thiếu ấp', () => expect(kiemRanh(ban(), xaThu).filter((v) => v.loai === 'thieu-ap')).toHaveLength(5));
});

describe('bản TẠM từ OSM (public/data/ranh-ap.json)', () => {
  it('đủ 7 ấp, phủ kín xã, không lỗi', () => {
    expect(banThat.ap).toHaveLength(7);
    expect(banThat.trangThai).toBe('TAM');
    expect(kiemRanh(banThat, xa).filter((v) => v.muc === 'loi')).toEqual([]);
  });
  it('tổng diện tích = diện tích xã (sai < 0,1 %)', () => {
    const tong = thongKe(banThat).reduce((a, t) => a + t.dienTichHa, 0);
    expect(Math.abs(tong - 8418.7) / 8418.7).toBeLessThan(0.001);
  });
  it('điểm nhãn nằm trong chính ấp đó', () => {
    for (const a of banThat.ap) { const [x, z] = diemNhan(a.hinh); expect(trongHinh(a.hinh, x, z)).toBe(true); expect(apTai(banThat, x, z)).toBe(a.ma); }
  });
  it('GeoJSON RFC 7946: vòng khép, vòng ngoài ngược chiều kim đồng hồ, tọa độ trong An Giang', () => {
    const fc = sangGeoJson(banThat, (x, z) => sangLonLat(x, z, goc), 7) as { features: Array<{ properties: { ma: string }; geometry: { type: string; coordinates: number[][][] } }> };
    expect(fc.features).toHaveLength(7);
    for (const f of fc.features) {
      const v = f.geometry.coordinates[0];
      expect(v[0]).toEqual(v[v.length - 1]);
      let s = 0; for (let i = 1; i < v.length; i += 1) s += v[i - 1][0] * v[i][1] - v[i][0] * v[i - 1][1];
      expect(s).toBeGreaterThan(0);
      expect(v[0][0]).toBeGreaterThan(104.9); expect(v[0][0]).toBeLessThan(105.2);
      expect(v[0][1]).toBeGreaterThan(10.4); expect(v[0][1]).toBeLessThan(10.6);
    }
  });
});

describe('VN-2000 An Giang', () => {
  it('khớp proj4 dưới 1 cm', () => {
    for (const [lon, lat] of [[105.0397, 10.4739], [104.96, 10.51], [105.09, 10.44]]) {
      const [e, n] = sangVn2000AnGiang(lon, lat);
      const [e2, n2] = proj4('EPSG:4326', PROJ4_VN2000_AN_GIANG, [lon, lat]);
      expect(Math.abs(e - e2)).toBeLessThan(0.01);
      expect(Math.abs(n - n2)).toBeLessThan(0.01);
    }
  });
});

describe('giao thức nhúng v1', () => {
  const tin = (o: object) => ({ kenh: 'ban-do-xa', v: 1, ...o });
  it('nhận lệnh hợp lệ, chuẩn hóa tên ấp', () => {
    expect(docLenh(tin({ lenh: 'bayToiAp', ma: 'Ấp An Lợi', id: 3 }))).toEqual({ lenh: 'bayToiAp', ma: 'an-loi', id: 3 });
    expect(docLenh(tin({ lenh: 'chonAp', ma: null }))).toEqual({ lenh: 'chonAp', ma: null });
    expect(docLenh(tin({ lenh: 'datCheDo', cheDo: '2d' }))).toEqual({ lenh: 'datCheDo', cheDo: '2d' });
    const m = docLenh(tin({ lenh: 'toMau', giaTri: { 'Ấp An Hòa': 10, 'Toàn xã': 99, 'an-loi': 'x', 'tan-dinh': 4 }, thang: { mau: ['#ffffff', '#000000', 'red'], tieuDe: 'Đã làm sạch' } }));
    expect(m).toMatchObject({ lenh: 'toMau', giaTri: { 'an-hoa': 10, 'tan-dinh': 4 }, thang: { mau: ['#ffffff', '#000000'], tieuDe: 'Đã làm sạch' } });
  });
  it('bỏ tin sai kênh / phiên bản / lệnh / tham số', () => {
    expect(docLenh({ lenh: 'xemToanXa' })).toBeNull();
    expect(docLenh({ kenh: 'ban-do-xa', v: 2, lenh: 'xemToanXa' })).toBeNull();
    expect(docLenh(tin({ lenh: 'xoaHet' }))).toBeNull();
    expect(docLenh(tin({ lenh: 'bayToiAp', ma: 'khong-co' }))).toBeNull();
    expect(docLenh(tin({ lenh: 'datCheDo', cheDo: 'mat-dat' }))).toBeNull();
    expect(docLenh('chuoi')).toBeNull();
  });
  it('thang màu nội suy và chú giải', () => {
    expect(noiSuyMau(['#000000', '#ffffff'], 0.5)).toBe('#808080');
    const k = toMauTheoAp({ 'an-hoa': 0, 'an-thanh': 10, 'an-loi': 5 }, { mau: ['#000000', '#ffffff'], kieu: 'lien-tuc' });
    expect(k.mau).toEqual({ 'an-hoa': '#000000', 'an-thanh': '#ffffff', 'an-loi': '#808080' });
    expect(k.chuGiai).toHaveLength(5);
    expect(k.lop).toBeNull();
    expect(toMauTheoAp({ 'an-hoa': 3 }, { mau: ['#000000', '#ffffff'], kieu: 'lien-tuc' }).mau['an-hoa']).toBe('#ffffff');
  });
  it('ngắt tự nhiên (Jenks) tách đúng cụm, không quá số giá trị khác nhau', () => {
    expect(ngatTuNhien([1, 2, 3, 50, 51, 52, 100], 3)).toEqual([3, 52, 100]);
    expect(ngatTuNhien([5, 5, 5])).toEqual([5]);
    expect(ngatTuNhien([4, 1, 9])).toEqual([1, 4, 9]);
    expect(ngatTuNhien([])).toEqual([]);
    const m = ngatTuNhien([10, 12, 30, 31, 70, 72, 200], 5);
    expect(m).toHaveLength(5);
    expect(m[m.length - 1]).toBe(200);
    expect([...m].sort((a, b) => a - b)).toEqual(m);
    // Giá trị bằng nhau không bị cắt sang hai lớp.
    expect(ngatTuNhien([1, 1, 1, 2, 9, 9, 9], 2)).toEqual([2, 9]);
  });
  it('tô màu chia lớp (mặc định): 5 lớp rời, mỗi ấp đúng màu lớp của nó', () => {
    const g = { 'an-hoa': 120, 'an-thanh': 80, 'an-loi': 30, 'thien-tue': 31, 'vo-dau': 5, 'tan-thanh': 79, 'tan-dinh': 200 } as const;
    const k = toMauTheoAp(g, { mau: ['#000000', '#ffffff'] });
    expect(k.lop).toHaveLength(5);
    expect(k.lop![0]).toMatchObject({ mau: '#000000', tu: 5 });
    expect(k.lop![4]).toMatchObject({ mau: '#ffffff', den: 200 });
    for (let i = 1; i < 5; i += 1) expect(k.lop![i].tu).toBe(k.lop![i - 1].den);
    expect(k.mau['tan-dinh']).toBe('#ffffff');
    expect(k.mau['vo-dau']).toBe('#000000');
    expect(k.mau['an-loi']).toBe(k.mau['thien-tue']);
    expect(k.mau['an-thanh']).toBe(k.mau['tan-thanh']);
    // tu / den tường minh -> khoảng đều.
    const d = toMauTheoAp({ 'an-hoa': 0, 'an-thanh': 100 }, { mau: ['#000000', '#ffffff'], tu: 0, den: 100 });
    expect(d.lop!.map((l) => l.den)).toEqual([20, 40, 60, 80, 100]);
    expect(d.mau['an-hoa']).toBe('#000000');
    expect(toMauTheoAp({}, { mau: ['#000000', '#ffffff'] }).lop).toEqual([]);
    expect(docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'toMau', giaTri: {}, thang: { kieu: 'lien-tuc' } })).toMatchObject({ thang: { kieu: 'lien-tuc' } });
    expect((docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'toMau', giaTri: {}, thang: { kieu: 'la' } }) as { thang: object }).thang).not.toHaveProperty('kieu');
  });
  it('quy đổi tầm nhìn 2D (zoom) <-> 3D (khoảng cách camera) đi - về', () => {
    expect(metMoiDiemAnhMercator(0, 0)).toBeCloseTo(78271.5, 0);
    for (const z of [3, 12, 15.5, 19]) expect(khoangCachSangZoom(zoomSangKhoangCach(z, 10.47, 600), 10.47, 600)).toBeCloseTo(z, 6);
    // Phóng thêm một mức = khoảng cách chia đôi.
    expect(zoomSangKhoangCach(14, 10.47, 600) / zoomSangKhoangCach(15, 10.47, 600)).toBeCloseTo(2, 6);
  });
  it('cấu hình URL đi - về', () => {
    expect(docCauHinhUrl(new URLSearchParams('')).cheDo).toBe('2d');
    expect(docCauHinhUrl(new URLSearchParams('che-do=3d')).cheDo).toBe('3d');
    expect(vietCauHinhUrl({ cheDo: '2d' })).toBe('');
    const c = docCauHinhUrl(new URLSearchParams(vietCauHinhUrl({ cheDo: '3d', ap: 'vo-dau', nen: 'toi', nut: false, cuChi: 'hop-tac', lop: { 'ranh-ap': true, 'vien-ap': true, 'nen-ap': true, 'nhan-ap': false, 'ranh-xa': true, duong: false, nha: false, 'lan-can': true } })));
    expect(c).toMatchObject({ cheDo: '3d', ap: 'vo-dau', nen: 'toi', nut: false, cuChi: 'hop-tac', lop: { 'ranh-ap': true, 'vien-ap': true, 'nen-ap': true, 'nhan-ap': false, 'ranh-xa': true, duong: false } });
    expect(docCauHinhUrl(new URLSearchParams('')).lop).toMatchObject({ 'ranh-ap': true, 'vien-ap': true, 'nen-ap': true, duong: true, nha: true });
  });
  it('P1.0: mặc định cử chỉ nhúng (lăn không cần Ctrl); hop-tac=1 / cuon=tu-do vẫn nhận', () => {
    expect(docCauHinhUrl(new URLSearchParams('')).cuChi).toBe('nhung');
    expect(docCauHinhUrl(new URLSearchParams('hop-tac=1')).cuChi).toBe('hop-tac');
    expect(docCauHinhUrl(new URLSearchParams('cuon=tu-do')).cuChi).toBe('tu-do');
    expect(vietCauHinhUrl({ cuChi: 'nhung' })).toBe('');
    for (const c of ['nhung', 'hop-tac', 'tu-do'] as const) expect(docCauHinhUrl(new URLSearchParams(vietCauHinhUrl({ cuChi: c }))).cuChi).toBe(c);
  });
  it('P1.2: viền / nền ấp tách, ranh-ap cũ = cả hai', () => {
    expect(docCauHinhUrl(new URLSearchParams('lop=ranh-ap,nhan-ap')).lop).toMatchObject({ 'vien-ap': true, 'nen-ap': true, 'ranh-ap': true, 'nhan-ap': true, duong: false });
    expect(docCauHinhUrl(new URLSearchParams('lop=nhan-ap')).lop).toMatchObject({ 'vien-ap': false, 'nen-ap': false, 'ranh-ap': false });
    expect(docCauHinhUrl(new URLSearchParams('nen-ap=0')).lop).toMatchObject({ 'vien-ap': true, 'nen-ap': false, 'ranh-ap': true });
    expect(docCauHinhUrl(new URLSearchParams('vien-ap=0&nen-ap=0')).lop['ranh-ap']).toBe(false);
    // Đi - về: viền bật / nền tắt ghi riêng, cả hai bật ghi `ranh-ap` (khung cũ hiểu).
    const l = { ...docCauHinhUrl(new URLSearchParams('')).lop, 'nen-ap': false };
    expect(vietCauHinhUrl({ lop: l })).toContain('vien-ap');
    expect(docCauHinhUrl(new URLSearchParams(vietCauHinhUrl({ lop: l }))).lop).toMatchObject({ 'vien-ap': true, 'nen-ap': false });
    expect(vietCauHinhUrl({ lop: docCauHinhUrl(new URLSearchParams('')).lop })).toBe('?lop=ranh-ap%2Cnhan-ap%2Cranh-xa%2Cduong%2Cnha');
    expect(chuanLop({ 'ranh-ap': false })).toEqual({ 'vien-ap': false, 'nen-ap': false });
    expect(chuanLop({ 'ranh-ap': true, 'nen-ap': false }, {})).toEqual({ 'vien-ap': true, 'nen-ap': false, 'ranh-ap': true });
    // Chuẩn hóa hai lần (đọc lệnh rồi áp vào trạng thái) không đổi nghĩa.
    expect(chuanLop(chuanLop({ 'vien-ap': false }), { 'vien-ap': true, 'nen-ap': true })).toEqual({ 'vien-ap': false, 'ranh-ap': true });
    expect(chuanLop({ 'nen-ap': false }, { 'vien-ap': false })).toEqual({ 'nen-ap': false, 'ranh-ap': false });
    expect(chuanLop({ duong: true })).toEqual({ duong: true });
  });
  it('P1.2: lệnh datLop nhận lop (v1) và vienAp / nenAp; lưu lựa chọn trên máy', () => {
    expect(docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'datLop', vienAp: false })).toEqual({ lenh: 'datLop', lop: { 'vien-ap': false } });
    expect(docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'datLop', lop: { 'ranh-ap': true }, nenAp: false, id: 3 })).toEqual({ lenh: 'datLop', id: 3, lop: { 'vien-ap': true, 'nen-ap': false } });
    expect(docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'datLop', lop: { 'nhan-ap': false, la: 1 } })).toEqual({ lenh: 'datLop', lop: { 'nhan-ap': false } });
    expect(docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'datLop' })).toBeNull();
    expect(docLenh({ kenh: 'ban-do-xa', v: 1, lenh: 'datLop', vienAp: 'co' })).toBeNull();
    expect(docLopLuu(vietLopLuu({ 'vien-ap': false, 'nen-ap': true }))).toEqual({ 'vien-ap': false, 'nen-ap': true, 'lan-can': true }); // R3: kèm lan-can
    for (const x of [null, '', '{', 'null', '[1]', '{"vienAp":1}']) expect(docLopLuu(x)).toEqual({});
  });
});

describe('SDK bên nhúng (sdk/ban-do-xa.ts) khớp lõi', async () => {
  const sdk = await import('../../../sdk/ban-do-xa');
  const { maAp: maLoi, DANH_MUC_AP: dmLoi } = await import('../ranh-ap');
  const { giaoTiaDiaHinh } = await import('../tia-dia-hinh');
  it('cùng danh mục, cùng luật chuẩn hóa tên ấp', () => {
    expect(sdk.DANH_MUC_AP.map((a) => [a.ma, a.ten, a.so])).toEqual(dmLoi.map((a) => [a.ma, a.ten, a.so]));
    for (const x of ['Ấp An Hòa', 'AN HOÀ', 'Ấp Vồ Đầu', 'tan-dinh', '7', 3, 'Toàn xã', '', 'xyz', null]) expect(sdk.maAp(x)).toBe(maLoi(x));
  });
  it('urlNhung', () => {
    expect(sdk.urlNhung()).toBe('https://ban-do-3d.tsudev.com/nhung');
    expect(sdk.urlNhung({ cheDo: '2d' })).toBe('https://ban-do-3d.tsudev.com/nhung');
    expect(sdk.urlNhung({ cheDo: '3d', ap: 'Ấp An Lợi', lop: ['ranh-ap', 'nhan-ap'], nut: false })).toBe('https://ban-do-3d.tsudev.com/nhung?che-do=3d&ap=an-loi&lop=ranh-ap%2Cnhan-ap&nut=0');
    // Cùng luật với khung: URL SDK dựng ra khung đọc lại đúng chế độ.
    for (const c of ['2d', '3d'] as const) expect(docCauHinhUrl(new URL(sdk.urlNhung({ cheDo: c })).searchParams).cheDo).toBe(c);
    const k = docCauHinhUrl(new URL(sdk.urlNhung({ hopTac: true, nenAp: false })).searchParams);
    expect(k).toMatchObject({ cuChi: 'hop-tac', lop: { 'vien-ap': true, 'nen-ap': false } });
    expect(docCauHinhUrl(new URL(sdk.urlNhung({ cuonTuDo: true, vienAp: false })).searchParams)).toMatchObject({ cuChi: 'tu-do', lop: { 'vien-ap': false, 'nen-ap': true } });
  });
  it('tia chạm địa hình: mặt phẳng + đồi', () => {
    const ra = { x: 0, y: 0, z: 0 };
    expect(giaoTiaDiaHinh(0, 100, 0, 1, -1, 0, () => 0, ra)).toBe(true);
    expect(ra.x).toBeCloseTo(100, 1); expect(ra.y).toBeCloseTo(0, 1);
    const doi = (x: number) => (x > 50 ? 80 : 0);
    expect(giaoTiaDiaHinh(0, 100, 0, 1, -0.2, 0, doi, ra)).toBe(true);
    expect(ra.x).toBeGreaterThan(49); expect(ra.x).toBeLessThan(101);
    expect(giaoTiaDiaHinh(0, 100, 0, 0, 1, 0, () => 0, ra)).toBe(false);
  });
});

describe('dò ngẫu nhiên trên dữ liệu thật - sửa không sinh hở / chồng / tự cắt', async () => {
  const { canhGanNhat: canhGan } = await import('../ranh-ap');
  // Bộ sinh tất định: lỗi tái hiện được. Trước sửa (làm tròn 0,1 m) ca 0, 3, 6... hỏng.
  let r = 12345; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  it('gán vùng 40 tam giác ngẫu nhiên', () => {
    for (let k = 0; k < 40; k += 1) {
      const cx = -8000 + rnd() * 16000; const cz = -4000 + rnd() * 8000; const s = 100 + rnd() * 800;
      const ma = DANH_MUC_AP[Math.floor(rnd() * 7)].ma;
      const b = ganVung(banThat, ma, [[cx - s, cz - s], [cx + s, cz - s * 0.5], [cx, cz + s]], xa);
      expect(kiemRanh(b, xa).filter((v) => v.muc === 'loi'), `ca ${k}`).toEqual([]);
    }
  });
  it('thêm đỉnh ngay trên cạnh (kể cả cạnh ranh xã) 40 lần', () => {
    let b = banThat;
    for (let k = 0; k < 40; k += 1) {
      const c = canhGan(b, -8000 + rnd() * 16000, -4000 + rnd() * 8000, 3000);
      if (!c) continue;
      b = themDinh(b, c.a, c.c, [Math.round(c.p[0] * 1e4) / 1e4, Math.round(c.p[1] * 1e4) / 1e4]);
    }
    expect(kiemRanh(b, xa).filter((v) => v.muc === 'loi')).toEqual([]);
  });
});
