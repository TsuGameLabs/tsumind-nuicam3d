import { describe, expect, it } from 'vitest';
import type { ThaoTac } from '../the-gioi-patch';
import { mauNha } from '../dung-cong-trinh';
import * as BD from '../bien-doi-hinh';

// E2c (26/10/2026): MẶT - đẩy mặt bằng / mặt đứng, lật theo đường tự vẽ, xoay quanh điểm bấm. Bấm thật ở `tools/thu/dot-e2.mjs c`.
type D = [number, number];
const VUONG: D[] = [[0, 0], [10, 0], [10, 8], [0, 8]]; // diện tích có dấu > 0
const NGUOC: D[] = [...VUONG].reverse();
const NHA: ThaoTac = { loai: 'them-nha', id: 'nha-moi-1', kieuNha: 'nha', cao: 6, vong: VUONG };
const MO: ThaoTac = { loai: 'them', id: 'them-1', mo: 'xoai', x: 20, z: 0, xoay: 0, co: 1 };

describe('E2c - mặt', () => {
  it('pháp tuyến NGOÀI không phụ thuộc chiều vòng', () => {
    expect(BD.phapTuyenNgoai(VUONG, 0)).toEqual([0, -1]); // cạnh z = 0 nhìn ra z âm (bắc)
    expect(BD.phapTuyenNgoai(VUONG, 1)).toEqual([1, -0]);
    const i = NGUOC.findIndex((p, k) => p[1] === 0 && NGUOC[(k + 1) % 4][1] === 0);
    expect(BD.phapTuyenNgoai(NGUOC, i)![1]).toBe(-1);
    expect(BD.huongMat(VUONG, 0)).toBe('bắc');
    expect(BD.huongMat(VUONG, 1)).toBe('đông');
    expect(BD.huongMat(VUONG, 2)).toBe('nam');
    // Công trình quay 90 độ (rotation.y): mặt đông (+x) -> bắc (-z).
    expect(BD.huongMat(VUONG, 1, Math.PI / 2)).toBe('bắc');
  });

  it('dayCanh: đẩy ra / lùi vào đúng một phía, giữ vuông góc, chặn lộn ngược và tuyến hở', () => {
    const r = BD.dayCanh(VUONG, 1, 3);
    expect(r.hinh).toEqual([[0, 0], [13, 0], [13, 8], [0, 8]]);
    expect(Math.abs(BD.dienTichCoDau(r.hinh!))).toBeCloseTo(13 * 8);
    expect(BD.dayCanh(VUONG, 0, -2).hinh).toEqual([[0, 2], [10, 2], [10, 8], [0, 8]]);
    expect(BD.dayCanh(NGUOC, 0, 2).hinh!.length).toBe(4);
    expect(Math.abs(BD.dienTichCoDau(BD.dayCanh(NGUOC, 0, 2).hinh!))).toBeCloseTo(10 * 10);
    expect(BD.dayCanh(VUONG, 1, -10).loi).toBeTruthy(); // lùi quá
    expect(BD.dayCanh(VUONG, 1, 0).loi).toBeTruthy();
    expect(BD.dayCanh(VUONG, 1, 2, false).loi).toBeTruthy();
    expect(BD.dayCanh(VUONG, 9, 2).loi).toBeTruthy();
  });

  it('dayMatBang: đổi cao nhà mới, kẹp min / max; loại khác -> null', () => {
    expect((BD.dayMatBang(NHA, 2.25) as { cao: number }).cao).toBe(8.3);
    expect((BD.dayMatBang(NHA, -100) as { cao: number }).cao).toBe(BD.CAO_NHA.min);
    expect(BD.dayMatBang(MO, 2)).toBeNull();
  });

  it('dayMatCt: đẩy viền công trình tham số, giữ phần còn lại', () => {
    const ct: ThaoTac = { loai: 'cong-trinh-ts', id: 'ctts-1', x: 0, z: 0, huong: 0, ts: mauNha({ rong: 6, sau: 10, soTang: 2, mai: 'doc-2' }) };
    const r = BD.dayMatCt(ct, 0, 2);
    expect(r.op).toBeTruthy();
    const ts = (r.op as Extract<ThaoTac, { loai: 'cong-trinh-ts' }>).ts;
    expect(Math.abs(BD.dienTichCoDau(ts.vien))).toBeGreaterThan(Math.abs(BD.dienTichCoDau((ct as { ts: { vien: D[] } }).ts.vien)));
    expect(ts.tang).toEqual((ct as { ts: { tang: unknown } }).ts.tang);
    expect(BD.dayMatCt(NHA, 0, 2).loi).toBeTruthy();
  });

  it('latNhieuTruc: lật qua đường tự vẽ (chéo), giữ diện tích, đảo chiều vòng; trục suy biến -> bỏ', () => {
    const r = BD.latNhieuTruc([NHA, MO], [NHA.id, MO.id], [0, 0], [1, 1]); // trục x = z: (x, z) -> (z, x)
    expect(r.doi).toEqual([NHA.id, MO.id]);
    const nha = r.ds[0] as Extract<ThaoTac, { loai: 'them-nha' }>;
    expect(new Set(nha.vong.map((p) => p.join()))).toEqual(new Set(VUONG.map(([x, z]) => [z, x].join())));
    expect(BD.dienTichCoDau(nha.vong)).toBeCloseTo(BD.dienTichCoDau(VUONG));
    expect([(r.ds[1] as { x: number }).x, (r.ds[1] as { z: number }).z]).toEqual([0, 20]);
    expect(BD.latNhieuTruc([NHA], [NHA.id], [3, 3], [3, 3]).doi).toEqual([]);
  });

  it('xoayNhieuQuanh: cùng chiều xoayDinh (+x -> +z), mô hình đổi góc; 4 x 90 độ về chỗ cũ', () => {
    const r = BD.xoayNhieuQuanh([MO], [MO.id], [10, 0], Math.PI / 2);
    const m = r.ds[0] as Extract<ThaoTac, { loai: 'them' }>;
    expect(m.x).toBeCloseTo(10); expect(m.z).toBeCloseTo(10);
    const tp = BD.xoayDinh([[20, 0]], [0], Math.PI / 2, false, [10, 0]).hinh![0];
    expect(tp[0]).toBeCloseTo(m.x); expect(tp[1]).toBeCloseTo(m.z);
    let ds: ThaoTac[] = [NHA];
    for (let k = 0; k < 4; k++) ds = BD.xoayNhieuQuanh(ds, [NHA.id], [3, -4], Math.PI / 2).ds;
    (ds[0] as { vong: D[] }).vong.forEach((p, i) => { expect(p[0]).toBeCloseTo(VUONG[i][0], 1); expect(p[1]).toBeCloseTo(VUONG[i][1], 1); });
  });

  it('latDinhTruc: lật cả vòng đảo thứ tự (không tự cắt); một phần đỉnh; trục suy biến -> lỗi', () => {
    const r = BD.latDinhTruc(VUONG, [0, 1, 2, 3], [0, 0], [1, 1], true);
    expect(BD.dienTichCoDau(r.hinh!)).toBeCloseTo(BD.dienTichCoDau(VUONG));
    expect(BD.latDinhTruc(VUONG, [1], [0, 0], [0, 0], true).loi).toBeTruthy();
  });
});
