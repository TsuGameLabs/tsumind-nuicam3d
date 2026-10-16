/** Đợt 4, Phase D3: thuộc tính đường, bút địa hình, vùng cấm (lược đồ + studio + hàm áp của trò chơi). */
import { describe, expect, it } from 'vitest';
import { apDoCao, apPatch, diTruPatch, maDuong, tuongVung, type LuoiCao } from '../the-gioi-patch';
import { duongGanNhat, suaDuong, themDoCao, themVung, xuatPatch } from '../../studio/trinh-sua';

const luoi = (): LuoiCao => ({ cot: 11, hang: 11, buoc: 30, x0: -150, z0: -150, cao: new Float32Array(121) });

describe('bút địa hình', () => {
  it('nâng đúng tâm, giảm mượt về 0 ở bán kính, không chạm ngoài bán kính', () => {
    const d = luoi();
    const n = apDoCao(d, [{ loai: 'do-cao', id: 'dc-1', x: 0, z: 0, banKinh: 61, doi: 6 }]);
    expect(d.cao[5 * 11 + 5]).toBeCloseTo(6);
    expect(d.cao[5 * 11 + 6]).toBeGreaterThan(0);
    expect(d.cao[5 * 11 + 6]).toBeLessThan(6);
    expect(d.cao[5 * 11 + 8]).toBe(0);
    expect(n).toBeGreaterThan(1);
  });
  it('bán kính nhỏ hơn một ô vẫn chạm đỉnh lưới gần nhất; nét âm hạ', () => {
    const d = luoi();
    apDoCao(d, [{ loai: 'do-cao', id: 'dc-1', x: 2, z: -3, banKinh: 5, doi: -4 }]);
    expect(d.cao[5 * 11 + 5]).toBeLessThan(0);
  });
});

describe('vùng cấm', () => {
  it('mỗi cạnh một tường, trục x của hộp chạy dọc cạnh (quy ước quay quanh trục đứng)', () => {
    const t = tuongVung([[0, 0], [10, 0], [10, 10]]);
    expect(t).toHaveLength(3);
    expect(t[0]).toMatchObject({ x: 5, z: 0, nuaZ: 0.15 });
    expect(t[0].huong).toBeCloseTo(0);
    // cạnh (10,0)->(10,10): đi theo +z => trục x cục bộ quay thành (0,0,1) => huong = -PI/2
    expect(t[1].huong).toBeCloseTo(-Math.PI / 2);
    const [cx, , cz] = [Math.cos(t[1].huong), 0, -Math.sin(t[1].huong)];
    expect(cx).toBeCloseTo(0); expect(cz).toBeCloseTo(1);
  });
});

describe('studio: đường / địa hình / vùng', () => {
  const D = [{ cap: 'tertiary', rong: 5, ten: 'A', diem: [[0, 0], [100, 0]] as Array<[number, number]> }, { cap: 'residential', rong: 4, ten: null, diem: [[0, 50], [100, 50]] as Array<[number, number]> }];
  it('chọn đường gần nhất trong 25 m; xa quá thì -1', () => {
    expect(duongGanNhat(D, 50, 10)).toBe(0);
    expect(duongGanNhat(D, 50, 42)).toBe(1);
    expect(duongGanNhat(D, 50, 25)).toBe(-1);
    expect(duongGanNhat(D, 50, -30)).toBe(-1);
  });
  it('sửa đường GỘP vào một thao tác / đường; trò chơi đọc được tocDo + tên', () => {
    const id = maDuong(D[0]);
    let ds = suaDuong([], id, { ten: 'Đường Mới' });
    ds = suaDuong(ds, id, { tocDo: 40 });
    expect(ds).toHaveLength(1);
    const kq = apPatch(xuatPatch(ds).patch, [], D);
    expect(kq.duong[0]).toMatchObject({ ten: 'Đường Mới', tocDo: 40 });
  });
  it('nét địa hình + vùng có mã riêng, qua được bộ kiểm; vùng < 3 đỉnh bị bỏ', () => {
    let ds = themDoCao([], 10.4, 20.6, 60, 5);
    ds = themDoCao(ds, 0, 0, 40, -3);
    ds = themVung(ds, 'khu-cam', [[0, 0], [10, 0], [10, 10]]);
    expect(themVung(ds, 'khu-cam', [[0, 0], [1, 1]])).toHaveLength(3);
    expect(ds.map((t) => t.id)).toEqual(['dc-1', 'dc-2', 'vung-1']);
    const r = diTruPatch(xuatPatch(ds).patch)!;
    expect(r.hong).toBe(0);
    expect(Object.values(r.patch.o).flat()).toHaveLength(3);
  });
});
