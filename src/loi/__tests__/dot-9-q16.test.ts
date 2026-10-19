import { describe, expect, it } from 'vitest';
import * as CN from '../chon-nhieu';
import { batDiem } from '../hinh-hoc-duong';
import { diTruPatch, type ThaoTac } from '../the-gioi-patch';

const them = (id: string, x: number, z: number, xoay = 0): ThaoTac => ({ loai: 'them', id, mo: 'xoai', x, z, xoay, co: 1 });
const duong: ThaoTac = { loai: 'them-duong', id: 'duong-moi-1', cap: 'residential', rong: 5, ten: null, diem: [[0, 0], [10, 0]] };

describe('Đợt 9 Q16 - thao tác nhiều đối tượng', () => {
  it('vị trí, dời, xoay quanh tâm (quy ước rotation.y) cho mô hình + đường', () => {
    expect(CN.viTriOp(duong)).toEqual([5, 0]);
    expect((CN.dichOp(duong, 1, 2) as { diem: number[][] }).diem).toEqual([[1, 2], [11, 2]]);
    const r = CN.xoayOp(them('them-1', 10, 0), 0, 0, Math.PI / 2) as Extract<ThaoTac, { loai: 'them' }>;
    expect(r.x).toBeCloseTo(0); expect(r.z).toBeCloseTo(-10); expect(r.xoay).toBeCloseTo(Math.PI / 2, 2);
  });
  it('nhân bản: mã mới cùng tiền tố, không trùng; mảng thẳng / vòng', () => {
    const ds = [them('them-1', 0, 0), them('them-7', 5, 5)];
    const r = CN.nhanBan(ds, ['them-1']);
    expect(r.moi).toEqual(['them-8']);
    expect(r.ds.find((t) => t.id === 'them-8')).toMatchObject({ x: 5, z: 5 });
    const m = CN.mangThang(ds, 'them-1', 4, 10, 0);
    expect(m.filter((t) => t.loai === 'them').map((t) => (t as { x: number }).x)).toEqual([0, 5, 10, 20, 30]);
    const v = CN.mangVong([them('them-1', 0, -10)], 'them-1', 4, 0, 0);
    expect(v).toHaveLength(4);
    expect((v[2] as { z: number }).z).toBeCloseTo(10);
  });
  it('căn + phân bố đều theo tâm', () => {
    const ds = [them('them-1', 0, 0), them('them-2', 3, 5), them('them-3', 10, 9)];
    const c = CN.canChinh(ds, ['them-1', 'them-2', 'them-3'], 'trai');
    expect(c.map((t) => (t as { x: number }).x)).toEqual([0, 0, 0]);
    const p = CN.phanBoDeu(ds, ['them-1', 'them-2', 'them-3'], 'x');
    expect((p[1] as { x: number }).x).toBeCloseTo(5);
  });
  it('chọn khung theo hình chiếu màn hình; nhóm / rã nhóm', () => {
    const ds = [them('them-1', 0, 0), them('them-2', 50, 50), duong];
    expect(CN.chonKhung(ds, (x, z) => [x, z], [-1, -1, 12, 3])).toEqual(['them-1', 'duong-moi-1']);
    const g = CN.datNhom(ds, ['them-1'], 'Cây cổng');
    expect((g[0] as { nhom?: string }).nhom).toBe('Cây cổng');
    expect((CN.datNhom(g, ['them-1'], null)[0] as { nhom?: string }).nhom).toBeUndefined();
    expect(CN.laOpTao({ loai: 'an', id: 'x' })).toBe(false);
  });
  it('gói thế giới giữ nhóm / thẻ / tên chung của thao tác tạo', () => {
    const r = diTruPatch({ v: 1, o: { '0_0': [{ ...them('them-1', 0, 0), nhom: 'Sân', the: ['Cây', 'cây', 'x'.repeat(40)], ten: 'Xoài cổng' }] } })!;
    expect(r.patch.o['0_0'][0]).toMatchObject({ nhom: 'Sân', the: ['cây'], ten: 'Xoài cổng' });
  });
});

describe('Đợt 9 Q16 - bắt điểm mở rộng (W4.2)', () => {
  const ds = [{ id: 'a', diem: [[0, 0], [20, 0]] as Array<[number, number]> }, { id: 'b', diem: [[10, -10], [10, 10]] as Array<[number, number]> }];
  it('giữa đoạn, giao điểm, vuông góc khi bật; mặc định như cũ', () => {
    expect(batDiem([4.6, 0.3], ds, 2)?.kieu).toBe('canh');
    expect(batDiem([9.2, 0.3], [ds[0]], 2, { loai: { giua: true } })).toMatchObject({ kieu: 'giua', diem: [10, 0] });
    expect(batDiem([10.4, 0.5], ds, 2, { loai: { giao: true } })).toMatchObject({ kieu: 'giao', diem: [10, 0] });
    expect(batDiem([4.5, 0.6], [ds[0]], 2, { truoc: [5, 30], loai: { vuong: true, canh: false } })).toMatchObject({ kieu: 'vuong', diem: [5, 0] });
  });
  it('trục X / Z từ điểm trước, lưới, tắt từng loại', () => {
    expect(batDiem([50, 51], [], 2, { truoc: [0, 50], loai: { truc: true } })).toMatchObject({ kieu: 'truc', diem: [50, 50] });
    expect(batDiem([12.4, 7.6], [], 2, { loai: { luoi: 5 } })).toMatchObject({ kieu: 'luoi', diem: [10, 10] });
    expect(batDiem([0.2, 0.2], [ds[0]], 2, { loai: { dau: false, canh: false } })).toBeNull();
  });
});
