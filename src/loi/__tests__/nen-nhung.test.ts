import { describe, expect, it } from 'vitest';
import { apGoiLenNen, laMoHinhTinh, VUNG_TINH } from '../nen-nhung';
import { maDuong, type ThaoTac } from '../the-gioi-patch';
import { caoTai, taoDiaHinh } from '../dia-hinh';
import type { Duong, Nha } from '../../the-gioi/duong-nha';

// Lưới 11 x 11 ô 30 m quanh gốc, mặt phẳng 0 m.
const luoi = () => taoDiaHinh({ cot: 11, hang: 11, buoc: 30, donVi: 'decimet', x0: -150, z0: -150, gocUtm: { e: 0, n: 0 }, caoMin: 0, caoMax: 0, nguon: '' } as never, new Int16Array(121));
const duongGoc: Duong[] = [
  { cap: 'residential', rong: 5, ten: 'A', diem: [[-100, 0], [100, 0]] },
  { cap: 'residential', rong: 5, ten: 'B', diem: [[0, -100], [0, 100]] },
];
const nhaGoc: Nha[] = [{ cao: 4, loai: 'nha', vong: [[10, 10], [20, 10], [20, 20], [10, 20]] }];
const goi = (ds: ThaoTac[]) => ({ v: 1, o: { '0_0': ds } });

describe('gói thế giới -> nền bản đồ nhúng (sửa ở World Editor thì web nhúng thấy theo)', () => {
  it('ẩn đường sinh, vẽ đường / nhà mới, vùng, hạ tầng, mô hình; nâng địa hình', () => {
    const d = luoi();
    const kq = apGoiLenNen(goi([
      { loai: 'an', id: maDuong(duongGoc[1]) },
      { loai: 'them-duong', id: 'duong-moi', cap: 'residential', rong: 6, ten: 'Hẻm mới', diem: [[-50, 50], [50, 50]] } as ThaoTac,
      { loai: 'them-nha', id: 'nha-moi', kieuNha: 'nha', cao: 6, vong: [[-40, -40], [-30, -40], [-30, -30], [-40, -30]] },
      { loai: 'vung', id: 'v1', kieu: 'mat-nuoc', vong: [[60, 60], [90, 60], [90, 90]] },
      { loai: 'ha-tang', id: 'h1', kieu: 'muong', diem: [[-100, -100], [100, -100]] },
      { loai: 'them', id: 'm1', mo: 'xoai', x: 5, z: 7, xoay: 0, co: 1 },
      { loai: 'do-cao', id: 'c1', x: 0, z: 0, banKinh: 60, doi: 10 },
    ]), nhaGoc, duongGoc, d)!;
    expect(kq).not.toBeNull();
    expect(kq.duong.map((x) => x.diem[0])).toEqual([[-100, 0], [-50, 50]]);
    expect(kq.duong[1].rong).toBe(6);
    expect(kq.nha).toHaveLength(2);
    expect(kq.vung).toEqual([{ kieu: 'mat-nuoc', vong: [[60, 60], [90, 60], [90, 90]] }]);
    expect(kq.tuyen).toEqual([{ kieu: 'muong', diem: [[-100, -100], [100, -100]], rong: 3 }]);
    expect(kq.diem).toEqual([[5, 7]]);
    expect(kq.soSuaDat).toBeGreaterThan(0);
    expect(caoTai(d, 0, 0)).toBeGreaterThan(9);
    expect(caoTai(d, 140, 140)).toBeCloseTo(0);
  });
  it('gói rỗng / hỏng / phiên bản lạ -> null (bản đồ giữ dữ liệu sinh), lưới không đổi', () => {
    const d = luoi();
    for (const x of [null, undefined, 'rác', { v: 99, o: {} }, { v: 1 }]) expect(apGoiLenNen(x, nhaGoc, duongGoc, d)).toBeNull();
    expect(caoTai(d, 0, 0)).toBe(0);
  });
  it('thao tác trỏ vào đối tượng không còn -> bỏ qua, đếm vào boQua', () => {
    const kq = apGoiLenNen(goi([{ loai: 'an', id: 'duong:residential:khong-co' }]), nhaGoc, duongGoc, luoi())!;
    expect(kq.duong).toHaveLength(2);
    expect(kq.boQua).toBe(1);
  });
});

describe('3D nhúng: lớp thế giới tĩnh (kế hoạch N3) - nhà + công trình + cây, không xe / người', () => {
  it('bỏ phương tiện, người, mô hình chạy theo tuyến; giữ nhà, công trình, cây, tiện ích', () => {
    for (const mo of ['tru-so', 'truong-hoc', 'nha-cap-4', 'xoai', 'thot-not', 'hang-rao-tre', 'ghe-da']) expect(laMoHinhTinh({ mo }), mo).toBe(true);
    for (const mo of ['can-cau', 'may-cay', 'may-ui', 'may-xuc', 'xe-may', 'o-to', 'nhan-vat-nam']) expect(laMoHinhTinh({ mo }), mo).toBe(false);
    expect(laMoHinhTinh({ mo: 'tru-so', tuyen: [[0, 0], [1, 1]] })).toBe(false);
    // Mã thư viện tài nguyên: theo nhóm biên tập viên chọn khi nhập.
    const ngoai = new Map([['tn-abc123', 'phuong-tien'], ['tn-def456', 'nha'], ['tn-ghi789', 'nguoi']]);
    expect(laMoHinhTinh({ mo: 'tn-abc123' }, ngoai)).toBe(false);
    expect(laMoHinhTinh({ mo: 'tn-def456' }, ngoai)).toBe(true);
    expect(laMoHinhTinh({ mo: 'tn-ghi789' }, ngoai)).toBe(false);
  });
  it('vùng có vật thể đứng: khu dân cư, vườn cây, hàng rào', () => {
    expect([...VUNG_TINH].sort()).toEqual(['hang-rao', 'khu-dan-cu', 'vuon-cay']);
  });
});
