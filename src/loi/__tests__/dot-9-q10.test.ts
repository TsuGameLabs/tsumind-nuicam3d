import { describe, expect, it } from 'vitest';
import { HE_SO_TOC_MAT, LOAI_MAT, chuyenDuongDat, coVachSon, kheCoGian, matCua, mauHienThi, MAU_MAT } from '../loai-mat';
import { dungDaiPhanCach, laPhanCach, lechDai } from '../dai-phan-cach';
import { bienThiCong, kyHieuBien, laCotDoc, tuyenCotDoc } from '../bien-bao';
import { apPatch, diTruPatch, RONG_MAC_DINH } from '../the-gioi-patch';
import { gopHaiTuyen, noiHaiTuyen, themBienBao, xoaDoiTuong } from '../../studio/trinh-sua';
import type { ThaoTac } from '../the-gioi-patch';

describe('Đợt 9 Q10 - Z6 mặt đường mới', () => {
  it('studio đặt mặt -> trò chơi theo; không đặt -> như cũ theo bề rộng', () => {
    expect(matCua({ rong: 8 })).toBe('nhua');
    expect(matCua({ rong: 5 })).toBe('be-tong');
    expect(matCua({ rong: 3 })).toBe('dat-do');
    expect(matCua({ rong: 8, mat: 'cat' })).toBe('cat');
    expect(matCua({ rong: 8, mat: 'linh-tinh' })).toBe('nhua');
  });
  it('mọi loại có màu + hệ số tốc độ; chỉ mặt cứng có vạch sơn; lầy / cát chậm hơn nhựa', () => {
    for (const m of LOAI_MAT) { expect(MAU_MAT[m]).toHaveLength(3); expect(HE_SO_TOC_MAT[m]).toBeGreaterThan(0); }
    expect(coVachSon('nhua')).toBe(true);
    expect(coVachSon('dat-lay')).toBe(false);
    expect(HE_SO_TOC_MAT['dat-lay']).toBeLessThan(HE_SO_TOC_MAT.cat);
    expect(HE_SO_TOC_MAT.cat).toBeLessThan(HE_SO_TOC_MAT.nhua);
  });
  it('bê tông đúc có khe 10 m (khe dọc khi rộng); bê tông liền không khe; thi công tối hơn mặt nền', () => {
    expect(kheCoGian({ rong: 6, mat: 'be-tong-duc' })).toEqual({ cach: 10, doc: false });
    expect(kheCoGian({ rong: 12, mat: 'be-tong-duc' })).toEqual({ cach: 10, doc: true });
    expect(kheCoGian({ rong: 6, mat: 'be-tong' })).toBeNull();
    const m = mauHienThi({ rong: 6, mat: 'thi-cong', matNen: 'nhua' });
    expect(m[0]).toBeCloseTo(MAU_MAT.nhua[0] * 0.85);
  });
});

describe('Đợt 9 Q10 - Z7 cấp đường', () => {
  it('Cao tốc / Hương lộ có bề rộng mặc định; dữ liệu "Đường đất" cũ chuyển thành Đường xã + mặt đất cứng', () => {
    expect(RONG_MAC_DINH.motorway).toBe(22);
    expect(RONG_MAC_DINH['huong-lo']).toBe(7);
    const ds = [
      { loai: 'them-duong', id: 'd-1', cap: 'track', rong: 3 },
      { loai: 'them-duong', id: 'd-2', cap: 'track', rong: 3, mat: 'cat' },
      { loai: 'them-duong', id: 'd-3', cap: 'residential', rong: 5 },
    ];
    const r = chuyenDuongDat(ds);
    expect(r.doi).toEqual(['d-1', 'd-2']);
    expect(r.ds[0]).toMatchObject({ cap: 'tertiary', mat: 'dat-cung', rong: 3 });
    expect(r.ds[1]).toMatchObject({ cap: 'tertiary', mat: 'cat' });
    expect(r.ds[2]).toBe(ds[2]);
  });
});

describe('Đợt 9 Q10 - Z5 gộp hai tuyến', () => {
  it('nối theo đầu gần nhất, giữ chiều tuyến A, bỏ điểm trùng; xa quá -> null', () => {
    expect(noiHaiTuyen([[0, 0], [10, 0]], [[10.2, 0], [20, 0]])).toEqual([[0, 0], [10, 0], [20, 0]]);
    expect(noiHaiTuyen([[0, 0], [10, 0]], [[20, 0], [11, 0]])).toEqual([[0, 0], [10, 0], [11, 0], [20, 0]]);
    expect(noiHaiTuyen([[10, 0], [20, 0]], [[-5, 0], [9, 0]])).toEqual([[-5, 0], [9, 0], [10, 0], [20, 0]]);
    expect(noiHaiTuyen([[0, 0], [10, 0]], [[30, 0], [40, 0]])).toBeNull();
  });
  it('đường mới bị bỏ, đường sinh bị ẩn, tuyến gộp mang thuộc tính tuyến A', () => {
    const ds: ThaoTac[] = [{ loai: 'them-duong', id: 'd-1', cap: 'residential', rong: 5, ten: 'A', diem: [[0, 0], [10, 0]], mat: 'gach' }];
    const r = gopHaiTuyen(ds, { id: 'd-1', moi: true, cap: 'residential', rong: 5, ten: 'A', diem: [[0, 0], [10, 0]], thuocTinh: { mat: 'gach' } },
      { id: 'duong:service:abc', moi: false, diem: [[10, 0], [20, 5]] });
    expect(r).not.toBeNull();
    const moi = r!.ds.find((t) => t.id === r!.id) as Extract<ThaoTac, { loai: 'them-duong' }>;
    expect(moi.diem).toEqual([[0, 0], [10, 0], [20, 5]]);
    expect(moi.mat).toBe('gach');
    expect(r!.ds.some((t) => t.id === 'd-1')).toBe(false);
    expect(r!.ds.some((t) => t.loai === 'an' && t.id === 'duong:service:abc')).toBe(true);
  });
});

describe('Đợt 9 Q10 - Z4 / Y20 dải phân cách', () => {
  it('kiểm hợp lệ + độ lệch giữa / hai bên', () => {
    expect(laPhanCach({ kieu: 'bon-hoa', viTri: 'giua' })).toBe(true);
    expect(laPhanCach({ kieu: 'bon-hoa', viTri: 'tren' })).toBe(false);
    expect(laPhanCach({ kieu: 'rao-sat', viTri: 'giua', rong: 9 })).toBe(false);
    expect(lechDai({ kieu: 'bon-hoa', viTri: 'giua' }, 10)).toEqual([0]);
    expect(lechDai({ kieu: 'bon-hoa', viTri: 'hai-ben', rong: 1 }, 10)).toEqual([-5.5, 5.5]);
  });
  it('lưới chạy suốt tuyến, cao hơn mặt đất, màu theo đỉnh khớp số đỉnh; bỏ quãng nút giao', () => {
    const diem: Array<[number, number]> = [[0, 0], [20, 0]];
    const r = dungDaiPhanCach(diem, { kieu: 'bon-hoa', viTri: 'giua' }, 8, () => 1);
    expect(r.vt.length).toBeGreaterThan(0);
    expect(r.vt.length).toBe(r.mau.length);
    let maxY = -1e9; let maxX = -1e9;
    for (let i = 0; i < r.vt.length; i += 3) { maxY = Math.max(maxY, r.vt[i + 1]); maxX = Math.max(maxX, r.vt[i]); }
    expect(maxY).toBeGreaterThan(1.3);
    expect(maxX).toBeCloseTo(20);
    const bo = dungDaiPhanCach(diem, { kieu: 'bon-hoa', viTri: 'giua' }, 8, () => 1, (s) => s < 5);
    expect(bo.vt.length).toBeLessThan(r.vt.length);
  });
});

describe('Đợt 9 Q10 - Z11 biển báo + cột dọc tuyến', () => {
  it('cột dọc: phải giữ chiều, trái đảo chiều, hai bên so le, không có -> rỗng; kiểm khoảng cách', () => {
    const d: Array<[number, number]> = [[0, 0], [50, 0]];
    expect(tuyenCotDoc(d, { kieu: 'den', cach: 30, ben: 'phai' })).toEqual([{ diem: d, soLe: false }]);
    expect(tuyenCotDoc(d, { kieu: 'den', cach: 30, ben: 'trai' })[0].diem).toEqual([[50, 0], [0, 0]]);
    expect(tuyenCotDoc(d, { kieu: 'cot-dien', cach: 30, ben: 'hai-ben' })[0].soLe).toBe(true);
    expect(tuyenCotDoc(d, { kieu: 'khong', cach: 30, ben: 'phai' })).toEqual([]);
    expect(laCotDoc({ kieu: 'den', cach: 4, ben: 'phai' })).toBe(false);
    expect(laCotDoc({ kieu: 'den', cach: 30, ben: 'phai' })).toBe(true);
  });
  it('biển thi công ở hai đầu, lề phải chiều đi vào, mặt quay về xe tới', () => {
    const b = bienThiCong([[0, 0], [100, 0]], 6);
    expect(b).toHaveLength(2);
    // Đi vào theo +x: lề phải = (-tz, tx) = (0, +1) -> z dương; mặt nhìn về -x.
    expect(b[0].x).toBeCloseTo(3); expect(b[0].z).toBeCloseTo(3.8);
    expect(Math.sin(b[0].huong)).toBeCloseTo(-1);
    expect(b[1].x).toBeCloseTo(97); expect(b[1].z).toBeCloseTo(-3.8);
    expect(Math.sin(b[1].huong)).toBeCloseTo(1);
  });
  it('ký hiệu biển tốc độ theo số', () => {
    expect(kyHieuBien('toc-do', 60)).toBe('60');
    expect(kyHieuBien('toc-min')).toBe('30');
  });
  it('thao tác bien-bao: thêm (mã bb-N), qua kiểm gói, áp vào thế giới, xóa = bỏ thao tác; kiểu lạ bị loại', () => {
    let ds: ThaoTac[] = themBienBao([], 'toc-do', 10.04, 20, 1.2345, 50);
    ds = themBienBao(ds, 'cam-do', 0, 0, 0);
    expect(ds.map((t) => t.id)).toEqual(['bb-1', 'bb-2']);
    const tho = { v: 1, o: { '0_0': [...ds, { loai: 'bien-bao', id: 'bb-9', kieu: 'la', x: 0, z: 0, huong: 0 }] } };
    const r = diTruPatch(tho);
    expect(r!.hong).toBe(1);
    const kq = apPatch(r!.patch, [], []);
    expect(kq.bienBao.map((b) => b.id).sort()).toEqual(['bb-1', 'bb-2']);
    expect(kq.bienBao.find((b) => b.id === 'bb-1')).toMatchObject({ kieu: 'toc-do', so: 50, x: 10, huong: 1.235 });
    expect(xoaDoiTuong(ds, 'bb-1').map((t) => t.id)).toEqual(['bb-2']);
  });
  it('đường mới giữ mặt / mặt nền / dải phân cách / cột dọc hợp lệ qua kiểm gói, trường hỏng bị bỏ', () => {
    const tho = { v: 1, o: { '0_0': [{ loai: 'them-duong', id: 'd-1', cap: 'motorway', rong: 22, ten: null, diem: [[0, 0], [100, 0]], mat: 'thi-cong', matNen: 'nhua',
      phanCach: { kieu: 'bon-hoa', viTri: 'giua' }, cotDoc: { kieu: 'den', cach: 40, ben: 'hai-ben' }, tocMin: 60 },
    { loai: 'them-duong', id: 'd-2', cap: 'huong-lo', rong: 7, ten: null, diem: [[0, 10], [100, 10]], mat: 'xi-mang', phanCach: { kieu: 'x' }, cotDoc: { kieu: 'den', cach: 1 } }] } };
    const r = diTruPatch(tho)!;
    const [a, b] = r.patch.o['0_0'] as Array<Record<string, unknown>>;
    expect(a).toMatchObject({ cap: 'motorway', mat: 'thi-cong', matNen: 'nhua', phanCach: { kieu: 'bon-hoa', viTri: 'giua' }, cotDoc: { kieu: 'den', cach: 40, ben: 'hai-ben' }, tocMin: 60 });
    expect(b.cap).toBe('huong-lo');
    expect(b.mat).toBeUndefined(); expect(b.phanCach).toBeUndefined(); expect(b.cotDoc).toBeUndefined();
  });
});

describe('Đợt 9 Q10 - P11 vạch kẻ tùy chỉnh + gạch vỉa hè + mặt nút giao', async () => {
  const { dsVachTim, gachTai, laVachKe, MAU_GACH, KIEU_GACH, VACH_MAC_DINH } = await import('../vach-gach');
  const { dungHinhDuong } = await import('../hinh-duong');
  it('vạch tim: nét đứt theo dài nét / nghỉ, đôi liền hai dải, không vạch -> rỗng; bỏ trong nút', () => {
    const dut = dsVachTim({ ...VACH_MAC_DINH, son: 2, nghi: 2 }, 20, () => false);
    expect(dut).toHaveLength(5);
    expect(dut[1][0]).toBe(4);
    const doi = dsVachTim({ ...VACH_MAC_DINH, tim: 'doi' }, 20, () => false);
    expect(doi).toHaveLength(10);
    expect(dsVachTim({ ...VACH_MAC_DINH, tim: 'khong' }, 20, () => false)).toEqual([]);
    expect(dsVachTim({ ...VACH_MAC_DINH, tim: 'lien' }, 20, (s) => s < 8).length).toBeLessThan(5);
    expect(laVachKe({ ...VACH_MAC_DINH, son: 0 })).toBe(false);
    expect(laVachKe(VACH_MAC_DINH)).toBe(true);
  });
  it('gạch: đoạn áp sau cùng thắng, ngoài đoạn = kiểu cả tuyến; màu khóa các kiểu cách nhau xa', () => {
    const d = { gachHe: 'terrazzo', gachHeDoan: [{ tu: 0, den: 50, kieu: 'xam-vuong' as const }, { tu: 10, den: 20, kieu: 'do-the' as const }] };
    expect(gachTai(d, 5)).toBe('xam-vuong');
    expect(gachTai(d, 15)).toBe('do-the');
    expect(gachTai(d, 60)).toBe('terrazzo');
    expect(gachTai({}, 0)).toBe('cam-hoa');
    for (const a of KIEU_GACH) for (const b of KIEU_GACH) if (a < b) expect(Math.hypot(...MAU_GACH[a].map((v, i) => v - MAU_GACH[b][i]))).toBeGreaterThan(0.08);
  });
  it('lưới đường: vạch đôi màu vàng + vạch mép; vỉa hè mang màu khóa kiểu gạch; nút giao lấy mặt đường hạng cao nhất', () => {
    const vk = { tim: 'doi' as const, mau: 'vang' as const, son: 3, nghi: 5, mep: true, dungToiVia: false };
    const h = dungHinhDuong([{ cap: 'secondary', rong: 8, ten: null, diem: [[0, 0], [60, 0]], viaHe: 2, vachKe: vk, gachHe: 'do-the' }], () => 0);
    const coMau = (k: { mau: number[] }, m: readonly number[]) => { for (let i = 0; i < k.mau.length; i += 3) if (Math.abs(k.mau[i] - m[0]) < 1e-6 && Math.abs(k.mau[i + 1] - m[1]) < 1e-6 && Math.abs(k.mau[i + 2] - m[2]) < 1e-6) return true; return false; };
    expect(coMau(h.vach, [0.95, 0.75, 0.15])).toBe(true);
    expect(coMau(h.mat, MAU_GACH['do-the'])).toBe(true);
    expect(coMau(h.mat, MAU_GACH['cam-hoa'])).toBe(false);
    const nga3 = dungHinhDuong([
      { cap: 'residential', rong: 5, ten: null, diem: [[0, 0], [30, 0]], mat: 'dat-do' },
      { cap: 'secondary', rong: 8, ten: null, diem: [[30, 0], [60, 0]], mat: 'gach' },
      { cap: 'service', rong: 4, ten: null, diem: [[30, 0], [30, 30]], mat: 'cat' },
    ], () => 0);
    expect(nga3.soDo.soNut).toBe(1);
    expect(coMau(nga3.mat, [0.68, 0.4, 0.3])).toBe(true);
    expect(coMau(nga3.mat, [0.54, 0.545, 0.53])).toBe(false);
  });
  it('kiểm gói giữ vạch kẻ / gạch hợp lệ, bỏ đoạn hỏng', () => {
    const r = diTruPatch({ v: 1, o: { '0_0': [{ loai: 'sua-duong', id: 'duong:x:1', gt: { vachKe: VACH_MAC_DINH, gachHe: 'terrazzo', gachHeDoan: [{ tu: 0, den: 10, kieu: 'do-the' }, { tu: 5, den: 2, kieu: 'do-the' }, { tu: 0, den: 5, kieu: 'la' }] } }] } })!;
    const gt = (r.patch.o['0_0'][0] as unknown as { gt: Record<string, unknown> }).gt;
    expect(gt.vachKe).toEqual(VACH_MAC_DINH);
    expect(gt.gachHe).toBe('terrazzo');
    expect(gt.gachHeDoan).toEqual([{ tu: 0, den: 10, kieu: 'do-the' }]);
  });
});
