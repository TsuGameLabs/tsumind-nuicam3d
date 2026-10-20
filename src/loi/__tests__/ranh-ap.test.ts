import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import proj4 from 'proj4';
import {
  apTai, canhGanNhat, DANH_MUC_AP, diemNhan, dichDinh, dienTichHinh, dinhGanNhat, docBanRanh, ganVung, kiemRanh, maAp,
  sangGeoJson, themDinh, thongKe, trongHinh, tuCat, xoaDinh, type BanRanhAp, type Diem,
} from '../ranh-ap';
import { PROJ4_VN2000_AN_GIANG, sangVn2000AnGiang } from '../vn2000';
import { docCauHinhUrl, docLenh, noiSuyMau, toMauTheoAp, vietCauHinhUrl } from '../nhung';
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

describe('maAp - khớp cột ẤP của Google Sheet bên ubnd', () => {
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
    const k = toMauTheoAp({ 'an-hoa': 0, 'an-thanh': 10, 'an-loi': 5 }, { mau: ['#000000', '#ffffff'] });
    expect(k.mau).toEqual({ 'an-hoa': '#000000', 'an-thanh': '#ffffff', 'an-loi': '#808080' });
    expect(k.chuGiai).toHaveLength(5);
    expect(toMauTheoAp({ 'an-hoa': 3 }, { mau: ['#000000', '#ffffff'] }).mau['an-hoa']).toBe('#ffffff');
  });
  it('cấu hình URL đi - về', () => {
    const c = docCauHinhUrl(new URLSearchParams(vietCauHinhUrl({ cheDo: '2d', ap: 'vo-dau', nen: 'toi', nut: false, lop: { 'ranh-ap': true, 'nhan-ap': false, 'ranh-xa': true, duong: false, nha: false } })));
    expect(c).toMatchObject({ cheDo: '2d', ap: 'vo-dau', nen: 'toi', nut: false, cuChiHopTac: true, lop: { 'ranh-ap': true, 'nhan-ap': false, 'ranh-xa': true, duong: false } });
    expect(docCauHinhUrl(new URLSearchParams('')).lop).toMatchObject({ 'ranh-ap': true, duong: true, nha: false });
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
    expect(sdk.urlNhung()).toBe('https://3d.xanuicam.vn/nhung');
    expect(sdk.urlNhung({ cheDo: '2d', ap: 'Ấp An Lợi', lop: ['ranh-ap', 'nhan-ap'], nut: false })).toBe('https://3d.xanuicam.vn/nhung?che-do=2d&ap=an-loi&lop=ranh-ap%2Cnhan-ap&nut=0');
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
