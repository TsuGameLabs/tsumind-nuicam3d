import { describe, expect, it } from 'vitest';
import { baoLoi, boGan, choDungToa, ganCua, ganVaoCungToa, ganVaoToa, gonVong, gopTheoToa, khungChuNhat, kiemGan, lechKhung, maGan, tamVong, type KhungToa } from '../gan-toa';
import { apPatch, diTruPatch, khoaO, type ThaoTac } from '../the-gioi-patch';
import { trongKhuonVien } from '../cong-trinh';
import type { Poi } from '../poi';

const vuong = (x: number, z: number, n = 10): Array<[number, number]> => [[x - n / 2, z - n / 2], [x + n / 2, z - n / 2], [x + n / 2, z + n / 2], [x - n / 2, z + n / 2]];
const truSo: KhungToa = { toa: 'them-1', x: -1677.2, z: -1044, vong: vuong(-1677.2, -1044, 20), cao: 11.4 };

describe('gan-toa: hình học', () => {
  it('bao lồi bỏ điểm trong, giữ góc', () => {
    const h = baoLoi([[0, 0], [10, 0], [10, 10], [0, 10], [5, 5], [3, 7], [10, 5]]);
    expect(h).toHaveLength(4);
    expect(baoLoi([[0, 0], [1, 1]])).toEqual([]);
  });
  it('gọn vòng: quá 64 đỉnh -> bao lồi rồi lấy cách đều, làm tròn cm', () => {
    const tron = Array.from({ length: 300 }, (_, i) => [Math.cos(i / 300 * Math.PI * 2) * 10.123456, Math.sin(i / 300 * Math.PI * 2) * 10] as [number, number]);
    const g = gonVong(tron);
    expect(g.length).toBeLessThanOrEqual(64);
    expect(g.every(([x]) => Math.round(x * 100) === x * 100 || Math.abs(Math.round(x * 100) - x * 100) < 1e-6)).toBe(true);
  });
  it('trọng tâm diện tích, chữ nhật quay khớp khuôn viên', () => {
    const [x, z] = tamVong([[0, 0], [10, 0], [10, 10], [5, 10.0001], [0, 10]]);
    expect(x).toBeCloseTo(5, 3); expect(z).toBeCloseTo(5, 3);
    const k = khungChuNhat(100, 50, 40, 30, 0.7);
    const c = { ma: 'x', mau: 'tru-so' as const, x: 100, z: 50, huong: 0.7 };
    // Mọi đỉnh khung nằm trên mép khuôn viên trụ sở (40 x 30 là kích mẫu) - cùng quy ước hướng.
    for (const [px, pz] of k) { expect(trongKhuonVien(c, px, pz, 0.05)).toBe(true); expect(trongKhuonVien(c, px + (px - 100) * 0.1, pz + (pz - 50) * 0.1)).toBe(false); }
    expect(choDungToa(vuong(0, 0, 10))).toEqual({ x: 9, z: 0 });
  });
});

describe('gan-toa: thao tác', () => {
  it('gắn / gắn lại / bỏ gắn, nhiều đơn vị một tòa', () => {
    let ds: ThaoTac[] = ganVaoToa([], 'dv', 'dv-7', truSo);
    ds = ganVaoToa(ds, 'dv', 'dv-8', truSo);
    ds = ganVaoToa(ds, 'dv', 'dv-7', { ...truSo, toa: 'nha-moi-1' });
    expect(ds.filter((t) => t.loai === 'gan-toa')).toHaveLength(2);
    expect(ganCua(ds, 'dv', 'dv-7')?.toa).toBe('nha-moi-1');
    expect(ganVaoCungToa(ds, 'them-1').map((g) => g.ma)).toEqual(['dv-8']);
    expect(boGan(ds, 'dv', 'dv-8').some((t) => t.id === maGan('dv', 'dv-8'))).toBe(false);
  });
  it('đi qua diTruPatch (máy chủ kiểm) nguyên vẹn, vào ô của điểm neo; hỏng thì bị đếm', () => {
    const ds = ganVaoToa([], 'dv', 'dv-7', truSo);
    const kq = diTruPatch(ds)!;
    expect(kq.hong).toBe(0);
    expect(kq.patch.o[khoaO(truSo.x, truSo.z)]).toEqual(ds);
    const hong = diTruPatch([{ ...ds[0], kieu: 'xx' }, { ...ds[0], vong: [[0, 0]] }, { ...ds[0], ma: '<script>' }])!;
    expect(hong.hong).toBe(3);
    // Thẻ / nhóm không gắn vào liên kết (không phải đối tượng tạo).
    expect(diTruPatch([{ ...ds[0], nhom: 'x', the: ['a'] }])!.patch.o[khoaO(truSo.x, truSo.z)][0]).not.toHaveProperty('nhom');
  });
  it('apPatch: tòa bị ẩn thì bỏ liên kết', () => {
    const ds = ganVaoToa(ganVaoToa([], 'dv', 'dv-7', truSo), 'dv', 'dv-8', { ...truSo, toa: 'nha-moi-1' });
    const kq = apPatch(diTruPatch([...ds, { loai: 'an', id: 'them-1' }])!.patch, [], []);
    expect(kq.ganToa.map((g) => g.ma)).toEqual(['dv-8']);
  });
  it('lệch khung + kiểm: chưa gắn, mất tòa, tòa dời, liên kết thừa', () => {
    const ds = [...ganVaoToa([], 'dv', 'dv-7', truSo), ...ganVaoToa([], 'dv', 'dv-9', { ...truSo, toa: 'xoa' }), ...ganVaoToa([], 'dv', 'dv-99', truSo)];
    const g = ganCua(ds, 'dv', 'dv-7')!;
    expect(lechKhung(g, truSo)).toBeNull();
    expect(lechKhung(g, { ...truSo, x: truSo.x + 2 })).toBe('doi');
    expect(lechKhung(g, null)).toBe('mat');
    expect(lechKhung(g, { ...truSo, vong: [], cao: 0 })).toBeNull(); // mô hình chưa nạp: chỉ so điểm neo
    expect(kiemGan(ds, { donVi: [], diaDanh: [] }, () => undefined).filter((v) => v.ma !== 'gan-thua')).toEqual([]);
    const vd = kiemGan(ds, { donVi: [{ ma: 'dv-7', ten: 'Phòng Kinh tế', x: 0, z: 0 }, { ma: 'dv-8', ten: 'Phòng VH-XH', x: 1, z: 1 }, { ma: 'dv-9', ten: 'TT', x: 2, z: 2 }], diaDanh: [] },
      (toa) => (toa === 'them-1' ? { ...truSo, cao: 15 } : null));
    expect(vd.map((v) => `${v.ma}:${v.id}`).sort()).toEqual(['don-vi-chua-gan:dv:dv-8', 'gan-doi-toa:dv:dv-7', 'gan-mat-toa:dv:dv-9', `gan-thua:${maGan('dv', 'dv-99')}`].sort());
    expect(vd.find((v) => v.ma === 'gan-mat-toa')!.muc).toBe('loi');
  });
});

describe('gan-toa: gộp điểm theo tòa (trò chơi)', () => {
  const dv = (ma: string, ten: string) => ({ ma, ten, gioLamViec: null, moTa: null, sdt: null, nhanSu: [] });
  const poi: Poi[] = [
    { ma: 'dv-2', ten: 'UBND', loai: 'co-quan', kieu: 'tru-so', x: -1700, z: -1050, cao: 5, doCao: null, donVi: [dv('dv-2', 'UBND'), dv('dv-7', 'Phòng Kinh tế'), dv('dv-8', 'Phòng VH-XH')], cong: { ten: null, logo: null } },
    { ma: 'qt-1', ten: 'Chùa', loai: 'tin-nguong', x: 500, z: 500, cao: 50, doCao: null },
    { ma: 'dv-13', ten: 'Công an xã', loai: 'cong-an', kieu: 'cong-an', x: 900, z: 900, cao: 9, doCao: null, donVi: [dv('dv-13', 'Công an xã')] },
  ];
  it('không liên kết -> nguyên danh sách', () => { expect(gopTheoToa(poi, [], () => 0)).toEqual(poi); });
  it('hai phòng gắn trụ sở -> tách khỏi điểm UBND, gộp MỘT điểm ở trọng tâm tòa, mang khung', () => {
    const gan = [...ganVaoToa([], 'dv', 'dv-7', truSo), ...ganVaoToa([], 'dv', 'dv-8', truSo)].filter((t): t is Extract<ThaoTac, { loai: 'gan-toa' }> => t.loai === 'gan-toa');
    const ra = gopTheoToa(poi, gan, () => 7);
    expect(ra).toHaveLength(4);
    const ubnd = ra.find((p) => p.ma === 'dv-2')!;
    expect(ubnd.donVi!.map((v) => v.ma)).toEqual(['dv-2']);
    expect(ubnd.toa).toBeUndefined();
    const kt = ra.find((p) => p.ma === 'dv-7')!;
    expect(kt.ten).toBe('Phòng Kinh tế');
    expect(kt.donVi!.map((v) => v.ten)).toEqual(['Phòng Kinh tế', 'Phòng VH-XH']);
    expect([kt.x, kt.z, kt.cao]).toEqual([-1677.2, -1044, 7]);
    expect(kt.toa).toEqual({ id: 'them-1', vong: gan[0].vong, cao: 11.4 });
    expect(poi[0].donVi).toHaveLength(3); // không đổi mảng vào
  });
  it('gắn cả đơn vị đầu -> điểm cũ lấy tên đơn vị còn lại; địa danh gắn dời về tòa', () => {
    const gan = [...ganVaoToa([], 'dv', 'dv-2', truSo), ...ganVaoToa([], 'dd', 'qt-1', { ...truSo, toa: 'nha:x', vong: vuong(510, 510) })].filter((t): t is Extract<ThaoTac, { loai: 'gan-toa' }> => t.loai === 'gan-toa');
    const ra = gopTheoToa(poi, gan, () => 0);
    const cu = ra.find((p) => p.ma === 'dv-2')!;
    expect(cu.ten).toBe('Phòng Kinh tế'); expect(ra.find((p) => p.ma === 'dv-2-toa')?.toa?.id).toBe('them-1'); expect(cu.x).toBe(-1700); expect(cu.donVi).toHaveLength(2);
    const chua = ra.find((p) => p.ma === 'qt-1')!;
    expect([chua.x, chua.z, chua.toa?.id]).toEqual([510, 510, 'nha:x']);
  });
});
