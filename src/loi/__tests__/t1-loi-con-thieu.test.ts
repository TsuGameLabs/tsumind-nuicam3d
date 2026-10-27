/** Phase T1 (27/10/2026): phép thử cho 9 lõi thuần CHƯA có test nào import (báo cáo R1 mục 2.2). */
import { describe, expect, it } from 'vitest';
import { Bone, Vector3 } from 'three';
import { buocNguoi, cuChiGapNhau, dangCuChi, xuLyGapNhau, TOC_DI, type NguoiTuDong } from '../dam-dong';
import { caoGhep, daiVanh, docLanCan, doanRanh, hopLuoi, vanhKhopLoi, type MoTaVanh } from '../vanh-dai';
import { ikHaiXuong, viTriKhopGiua, xoayQuanhTruc } from '../ik';
import { dsVachTim, gachTai, laDoanGach, laKieuGach, laVachKe, VACH_MAC_DINH } from '../vach-gach';
import { daiTuyen, diemTrenTuyen, quangQuaLai } from '../tuyen-duong';
import { kcChuaTron, tronBao, zoomChuaTron } from '../tron-xa';
import { BUOC_CO, sinhBui, type DauVaoCo } from '../tham-co';
import { giaoTiaDiaHinh } from '../tia-dia-hinh';
import { docNhanSu, quyenCua, vietNhanSu } from '../studio-quyen';
import type { MoTaDiaHinh } from '../dia-hinh';

const nguoi = (o: Partial<NguoiTuDong> = {}): NguoiTuDong => ({ x: 0, z: 0, nhaX: 0, nhaZ: 0, huong: 0, trangThai: 'di', con: 5, nghi: 0, ...o });

describe('dam-dong', () => {
  it('cử chỉ gặp nhau theo số ngẫu nhiên, kẹp hai đầu', () => {
    expect(cuChiGapNhau(0)).toBe('vay-tay');
    expect(cuChiGapNhau(0.999)).toBe('nhin-quanh');
    expect(cuChiGapNhau(5)).toBe('nhin-quanh');
    expect(cuChiGapNhau(-1)).toBe('vay-tay');
    expect(dangCuChi('noi-chuyen')).toBe(true);
    expect(dangCuChi('di')).toBe(false);
  });
  it('xe lao tới gần thì giật mình rồi bước vội tránh ra', () => {
    const n = nguoi({ x: 2, z: 0 });
    const giat = buocNguoi(n, 0.1, () => 0.5, () => false, { x: 0, z: 0, laiXe: true, toc: 8 });
    expect(giat).toBe(true);
    expect(n.trangThai).toBe('giat-minh');
    n.con = 0;
    buocNguoi(n, 0.1, () => 0.5, () => false, { x: 0, z: 0, laiXe: true, toc: 0 });
    expect(n.trangThai).toBe('voi');
    // Quay lưng lại người chơi (đang ở phía -x) -> đi về phía +x.
    expect(n.x).toBeGreaterThan(2);
  });
  it('người chơi đi bộ lại gần thì vẫy tay; còn đang nghỉ thì không', () => {
    const n = nguoi({ x: 1 });
    buocNguoi(n, 0.1, () => 0.5, () => false, { x: 0, z: 0, laiXe: false, toc: 1 });
    expect(n.trangThai).toBe('vay-tay');
    const m = nguoi({ x: 1, nghi: 3 });
    buocNguoi(m, 0.1, () => 0.5, () => false, { x: 0, z: 0, laiXe: false, toc: 1 });
    expect(m.trangThai).toBe('di');
  });
  it('đi bộ theo hướng với tốc độ TOC_DI, quá xa nhà thì quay về', () => {
    const n = nguoi({ huong: Math.PI / 2 });
    buocNguoi(n, 1, () => 0.5, () => false, null);
    expect(n.x).toBeCloseTo(TOC_DI, 5);
    const xa = nguoi({ x: 100, huong: Math.PI / 2 });
    buocNguoi(xa, 1, () => 0.5, () => false, null);
    expect(xa.x).toBeLessThan(100);
  });
  it('gặp nhau: hai người cùng dừng làm cử chỉ, quay mặt vào nhau', () => {
    const a = nguoi({ x: 0 }); const b = nguoi({ x: 1 }); const c = nguoi({ x: 50 });
    expect(xuLyGapNhau([a, b, c], () => 0.3)).toBe(1);
    expect(a.trangThai).toBe('noi-chuyen');
    expect(b.trangThai).toBe('noi-chuyen');
    expect(a.huong).toBeCloseTo(Math.PI / 2);
    expect(b.huong).toBeCloseTo(-Math.PI / 2);
    expect(c.trangThai).toBe('di');
    expect(xuLyGapNhau([a, b], () => 0.3)).toBe(0);
  });
});

describe('vanh-dai', () => {
  const loi: MoTaDiaHinh = { x0: 0, z0: 0, cot: 11, hang: 11, buoc: 10 } as MoTaDiaHinh;
  const vanh = { x0: -50, z0: -50, cot: 21, hang: 21, buoc: 10, loi: { c0: 5, r0: 5, cot: 11, hang: 11 } } as MoTaVanh;
  it('vanhKhopLoi: cùng mạng thì khớp, lệch gốc / bước thì không', () => {
    expect(vanhKhopLoi(vanh, loi)).toBe(true);
    expect(vanhKhopLoi({ ...vanh, x0: -49 }, loi)).toBe(false);
    expect(vanhKhopLoi({ ...vanh, buoc: 5 }, loi)).toBe(false);
  });
  it('daiVanh: bốn dải, mép trùng mép lõi', () => {
    expect(daiVanh(vanh)).toEqual([[0, 0, 20, 5], [0, 15, 20, 20], [0, 5, 5, 15], [15, 5, 20, 15]]);
  });
  it('hopLuoi + caoGhep chọn lõi trong hộp, vành ngoài hộp', () => {
    const h = hopLuoi(loi);
    expect(h).toEqual({ x0: 0, z0: 0, x1: 100, z1: 100 });
    const c = caoGhep(h, () => 1, () => 2);
    expect(c(50, 50)).toBe(1);
    expect(c(-1, 50)).toBe(2);
  });
  it('docLanCan bỏ mảnh sai dạng, hỏng hết thì null', () => {
    expect(docLanCan(null)).toBeNull();
    expect(docLanCan({ xa: [{ ten: '' }] })).toBeNull();
    const vong = [[0, 0], [1, 0], [1, 1], [0, 0]];
    const r = docLanCan({ nguon: 'osm', xa: [{ osm: 7, ten: '  Xã A ', nhan: [1, 2], vong: [[vong, [[0, 0]]]] }, { ten: 'B', nhan: 'x', vong: [] }] });
    expect(r?.xa).toHaveLength(1);
    expect(r?.xa[0]).toMatchObject({ osm: 7, ten: 'Xã A', nhan: [1, 2] });
    expect(r?.xa[0].vong[0]).toHaveLength(1);
    expect(r?.trangThai).toBe('TAM');
  });
  it('doanRanh chia đoạn theo bước, bỏ cạnh trên mép hộp và cạnh bị bỏ qua', () => {
    const hop = { x0: 0, z0: 0, x1: 100, z1: 100 };
    const ra = doanRanh([[0, 0], [0, 100], [50, 100], [50, 50]], hop, 10);
    // Cạnh x = 0 nằm trên mép hộp -> bỏ; z = 100 cũng mép; còn cạnh dọc x = 50 (50 m -> 5 đoạn).
    expect(ra.length).toBe(5 * 4);
    expect(doanRanh([[50, 100], [50, 50]], hop, 10, () => true)).toEqual([]);
  });
});

describe('ik', () => {
  it('viTriKhopGiua: hai đoạn đều chạm đích trong tầm, khuỷu lệch về phía cực', () => {
    const goc = new Vector3(0, 0, 0); const dich = new Vector3(1, 0, 0);
    const { khop, dau } = viTriKhopGiua(goc, dich, 1, 1, new Vector3(0, 1, 0));
    expect(khop.distanceTo(goc)).toBeCloseTo(1, 5);
    expect(khop.distanceTo(dau)).toBeCloseTo(1, 4);
    expect(dau.distanceTo(dich)).toBeLessThan(1e-3);
    expect(khop.y).toBeGreaterThan(0);
  });
  it('ngoài tầm với thì duỗi gần thẳng về phía đích', () => {
    const { dau } = viTriKhopGiua(new Vector3(), new Vector3(10, 0, 0), 1, 1, new Vector3(0, 1, 0));
    expect(dau.x).toBeCloseTo(2, 3);
  });
  it('ikHaiXuong đặt đầu chuỗi xương chạm đích', () => {
    const tren = new Bone(); const duoi = new Bone(); const dau = new Bone();
    duoi.position.set(0, -1, 0); dau.position.set(0, -1, 0);
    tren.add(duoi); duoi.add(dau); tren.updateWorldMatrix(true, true);
    const dich = new Vector3(1, -1, 0);
    ikHaiXuong(tren, duoi, dau, dich, new Vector3(0, 0, 1));
    tren.updateWorldMatrix(true, true);
    expect(dau.getWorldPosition(new Vector3()).distanceTo(dich)).toBeLessThan(1e-3);
  });
  it('xoayQuanhTruc quay xương quanh trục thế giới', () => {
    const b = new Bone(); const con = new Bone(); con.position.set(1, 0, 0); b.add(con); b.updateWorldMatrix(true, true);
    xoayQuanhTruc(b, new Vector3(0, 1, 0), Math.PI / 2);
    const p = con.getWorldPosition(new Vector3());
    expect(p.x).toBeCloseTo(0, 5); expect(p.z).toBeCloseTo(-1, 5);
  });
});

describe('vach-gach', () => {
  it('laVachKe kiểm khoảng số', () => {
    expect(laVachKe(VACH_MAC_DINH)).toBe(true);
    expect(laVachKe({ ...VACH_MAC_DINH, son: 0 })).toBe(false);
    expect(laVachKe({ ...VACH_MAC_DINH, tim: 'x' })).toBe(false);
    expect(laVachKe(null)).toBe(false);
  });
  it('dsVachTim: nét đứt theo sơn / nghỉ, đôi liền hai dải, bỏ trong nút giao', () => {
    expect(dsVachTim({ ...VACH_MAC_DINH, tim: 'khong' }, 100, () => false)).toEqual([]);
    const dut = dsVachTim(VACH_MAC_DINH, 16, () => false);
    expect(dut.map((d) => d[0])).toEqual([0, 8]);
    expect(dsVachTim({ ...VACH_MAC_DINH, tim: 'doi' }, 4, () => false)).toHaveLength(2);
    expect(dsVachTim(VACH_MAC_DINH, 16, (s) => s < 4)).toHaveLength(1);
  });
  it('gachTai: đoạn áp sau cùng thắng, rồi kiểu cả tuyến, rồi mặc định', () => {
    const d = { gachHe: 'terrazzo', gachHeDoan: [{ tu: 0, den: 10, kieu: 'xam-vuong' as const }, { tu: 5, den: 8, kieu: 'do-the' as const }] };
    expect(gachTai(d, 6)).toBe('do-the');
    expect(gachTai(d, 2)).toBe('xam-vuong');
    expect(gachTai(d, 20)).toBe('terrazzo');
    expect(gachTai({}, 0)).toBe('cam-hoa');
    expect(laKieuGach('be-tong')).toBe(true);
    expect(laDoanGach({ tu: 5, den: 5, kieu: 'be-tong' })).toBe(false);
  });
});

describe('tuyen-duong', () => {
  const t: Array<[number, number]> = [[0, 0], [0, -10], [10, -10]];
  it('chiều dài + điểm tại quãng, hướng đầu xe -Z theo chiều đi', () => {
    expect(daiTuyen(t)).toBe(20);
    const a = diemTrenTuyen(t, 5);
    expect([a.x, a.z]).toEqual([0, -5]);
    expect(a.huong).toBeCloseTo(0);
    const b = diemTrenTuyen(t, 15);
    expect(b.x).toBeCloseTo(5); expect(b.huong).toBeCloseTo(-Math.PI / 2);
    expect(diemTrenTuyen(t, 99).x).toBeCloseTo(10);
  });
  it('ghi vào đối tượng có sẵn (không cấp phát)', () => {
    const ra = { x: 0, z: 0, huong: 0 };
    expect(diemTrenTuyen(t, 1, ra)).toBe(ra);
  });
  it('quangQuaLai: xuôi rồi ngược, tuyến rỗng = 0', () => {
    expect(quangQuaLai(5, 20)).toEqual({ s: 5, chieu: 1 });
    expect(quangQuaLai(25, 20)).toEqual({ s: 15, chieu: -1 });
    expect(quangQuaLai(-5, 20)).toEqual({ s: 5, chieu: -1 });
    expect(quangQuaLai(3, 0)).toEqual({ s: 0, chieu: 1 });
  });
});

describe('tron-xa', () => {
  it('tronBao: tâm hộp bao, bán kính đỉnh xa nhất', () => {
    expect(tronBao([])).toBeNull();
    const r = tronBao([[0, 0], [10, 0], [10, 10], [0, 10]]);
    expect(r).toMatchObject({ x: 5, z: 5 });
    expect(r?.r).toBeCloseTo(Math.hypot(5, 5));
  });
  it('zoomChuaTron: bán kính gấp đôi -> nhỏ đi đúng một mức', () => {
    const a = zoomChuaTron(1000, 10.5, 800, 600); const b = zoomChuaTron(2000, 10.5, 800, 600);
    expect(a - b).toBeCloseTo(1, 6);
  });
  it('kcChuaTron tỉ lệ thuận bán kính', () => {
    const ts = { fovDoc: Math.PI / 4, tiLe: 1.5 } as Parameters<typeof kcChuaTron>[1];
    const a = kcChuaTron(100, ts, 0.5); const b = kcChuaTron(200, ts, 0.5);
    expect(a).toBeGreaterThan(0);
    expect(b / a).toBeCloseTo(2, 6);
  });
});

describe('tham-co', () => {
  const v: DauVaoCo = { trongXa: () => true, trongNuoc: () => false, doc: () => 0, rung: () => 0 };
  it('tất định theo ô, nằm trong vòng, tôn trọng trần', () => {
    const a = sinhBui(v, 0, 0, 30, 1000); const b = sinhBui(v, 0, 0, 30, 1000);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    for (const x of a) expect(Math.hypot(x.x, x.z)).toBeLessThanOrEqual(30);
    expect(sinhBui(v, 0, 0, 30, 3)).toHaveLength(3);
    // Dời tâm nửa ô: bụi chung vẫn đúng chỗ cũ.
    const c = sinhBui(v, BUOC_CO / 2, 0, 30, 1000);
    expect(c.some((x) => a.some((y) => y.x === x.x && y.z === x.z))).toBe(true);
  });
  it('không cỏ ở nước, dốc quá 38 độ, ngoài xã; rừng ra cây bụi', () => {
    expect(sinhBui({ ...v, trongNuoc: () => true }, 0, 0, 30, 1000)).toEqual([]);
    expect(sinhBui({ ...v, doc: () => 40 }, 0, 0, 30, 1000)).toEqual([]);
    expect(sinhBui({ ...v, trongXa: () => false }, 0, 0, 30, 1000)).toEqual([]);
    expect(sinhBui(v, 0, 0, 30, 1000).every((x) => x.loai === 'co')).toBe(true);
    expect(sinhBui({ ...v, rung: () => 1 }, 0, 0, 30, 1000).some((x) => x.loai === 'bui')).toBe(true);
  });
});

describe('tia-dia-hinh', () => {
  it('tia xiên chạm mặt phẳng đúng điểm', () => {
    const ra = { x: 0, y: 0, z: 0 };
    expect(giaoTiaDiaHinh(0, 100, 0, 1, -1, 0, () => 0, ra)).toBe(true);
    expect(ra.x).toBeCloseTo(100, 3); expect(ra.y).toBeCloseTo(0, 3);
  });
  it('tia hướng lên / gốc dưới đất / quá tầm -> false', () => {
    const ra = { x: 0, y: 0, z: 0 };
    expect(giaoTiaDiaHinh(0, 100, 0, 0, 1, 0, () => 0, ra)).toBe(false);
    expect(giaoTiaDiaHinh(0, -1, 0, 0, -1, 0, () => 0, ra)).toBe(false);
    expect(giaoTiaDiaHinh(0, 100, 0, 1, -0.001, 0, () => 0, ra, 500)).toBe(false);
  });
  it('bám sườn dốc (không trượt qua)', () => {
    const ra = { x: 0, y: 0, z: 0 };
    const cao = (x: number) => (x > 50 ? (x - 50) * 2 : 0);
    expect(giaoTiaDiaHinh(0, 60, 0, 1, 0, 0, cao, ra)).toBe(true);
    expect(ra.x).toBeCloseTo(80, 2);
  });
});

describe('studio-quyen', () => {
  it('quyenCua theo vai trò', () => {
    expect(quyenCua(['quan-tri'])).toEqual({ sua: true, xuatBan: true, giamSat: true, quanTri: true, anNinhXem: true, anNinhChan: true, anNinhNguong: true });
    expect(quyenCua(['bien-tap'])).toEqual({ sua: true, xuatBan: false, giamSat: false, quanTri: false, anNinhXem: false, anNinhChan: false, anNinhNguong: false });
    expect(quyenCua(['xuat-ban', 'giam-sat'])).toEqual({ sua: false, xuatBan: true, giamSat: true, quanTri: false, anNinhXem: true, anNinhChan: false, anNinhNguong: false });
    expect(quyenCua(['nguoi-xem', 'agent'])).toEqual({ sua: false, xuatBan: false, giamSat: false, quanTri: false, anNinhXem: false, anNinhChan: false, anNinhNguong: false });
  });
  it('nhân sự: đọc / viết khứ hồi, bỏ dòng không tên, cột trống = null', () => {
    const ds = docNhanSu('Nguyễn A | Chủ tịch | 0123\n | x\nTrần B\nLê C | | 09');
    expect(ds).toEqual([
      { hoTen: 'Nguyễn A', chucVu: 'Chủ tịch', sdt: '0123' }, { hoTen: 'Trần B', chucVu: null, sdt: null }, { hoTen: 'Lê C', chucVu: null, sdt: '09' },
    ]);
    expect(vietNhanSu(ds)).toBe('Nguyễn A | Chủ tịch | 0123\nTrần B\nLê C |  | 09');
    expect(docNhanSu(vietNhanSu(ds))).toEqual(ds);
  });
});
