import { describe, expect, it } from 'vitest';
import type { ThaoTac } from '../the-gioi-patch';
import * as TS from '../../studio/trinh-sua';

type Ht = Extract<ThaoTac, { loai: 'ha-tang' }>;
// Hàng pin mặt trời 5 nút, có thuộc tính riêng.
const PIN: Ht = { loai: 'ha-tang', id: 'ht-1', kieu: 'pin-mat-troi', diem: [[0, 0], [10, 0], [20, 0], [30, 0], [40, 0]], rong: 3, ten: 'Hàng pin A' };
const KHAC: ThaoTac = { loai: 'them', id: 'them-1', mo: 'xoai', x: 0, z: 0, xoay: 0, co: 1 };
const DS: ThaoTac[] = [PIN, KHAC];
const lay = (ds: ThaoTac[], id: string) => ds.find((t) => t.id === id) as Ht;

describe('E0 - tách tuyến hạ tầng', () => {
  it('tách tại đỉnh giữa -> hai tuyến chung đỉnh, giữ thuộc tính, tuyến đầu giữ mã + chỗ', () => {
    const r = TS.tachTuyen(DS, 'ht-1', 2)!;
    expect(r.ids).toEqual(['ht-1', 'ht-2']);
    expect(r.ds[0].id).toBe('ht-1');
    expect(lay(r.ds, 'ht-1').diem).toEqual([[0, 0], [10, 0], [20, 0]]);
    const b = lay(r.ds, 'ht-2');
    expect(b.diem).toEqual([[20, 0], [30, 0], [40, 0]]);
    expect([b.kieu, b.rong, b.ten]).toEqual(['pin-mat-troi', 3, 'Hàng pin A']);
    expect(r.ds).toContain(KHAC);
  });
  it('tách ở đầu / cuối / ngoài phạm vi / mã lạ -> null', () => {
    for (const i of [0, 4, -1, 9, 1.5]) expect(TS.tachTuyen(DS, 'ht-1', i)).toBeNull();
    expect(TS.tachTuyen(DS, 'them-1', 1)).toBeNull();
  });
  it('xóa ĐOẠN giữa -> hai tuyến rời (Hàng pin: xóa đoạn nút 2-3)', () => {
    const r = TS.xoaDoan(DS, 'ht-1', 1)!;
    expect(r.ids).toEqual(['ht-1', 'ht-2']);
    expect(lay(r.ds, 'ht-1').diem).toEqual([[0, 0], [10, 0]]);
    expect(lay(r.ds, 'ht-2').diem).toEqual([[20, 0], [30, 0], [40, 0]]);
  });
  it('xóa đoạn đầu / cuối -> một tuyến (phần 1 điểm bị bỏ)', () => {
    const a = TS.xoaDoan(DS, 'ht-1', 0)!;
    expect(a.ids).toEqual(['ht-1']);
    expect(lay(a.ds, 'ht-1').diem).toEqual([[10, 0], [20, 0], [30, 0], [40, 0]]);
    const b = TS.xoaDoan(DS, 'ht-1', 3)!;
    expect(lay(b.ds, 'ht-1').diem).toEqual([[0, 0], [10, 0], [20, 0], [30, 0]]);
    expect(TS.xoaDoan(DS, 'ht-1', 4)).toBeNull();
  });
  it('tuyến 2 điểm xóa đoạn -> bỏ hẳn tuyến', () => {
    const hai: Ht = { ...PIN, diem: [[0, 0], [5, 0]] };
    const r = TS.xoaDoan([hai, KHAC], 'ht-1', 0)!;
    expect(r.ids).toEqual([]);
    expect(r.ds).toEqual([KHAC]);
  });
  it('xóa đỉnh giữa giữ MỘT tuyến; còn 1 điểm -> bỏ', () => {
    const r = TS.xoaDinhTuyen(DS, 'ht-1', 2)!;
    expect(r.ids).toEqual(['ht-1']);
    expect(lay(r.ds, 'ht-1').diem).toEqual([[0, 0], [10, 0], [30, 0], [40, 0]]);
    const hai: Ht = { ...PIN, diem: [[0, 0], [5, 0]] };
    expect(TS.xoaDinhTuyen([hai], 'ht-1', 0)!.ds).toEqual([]);
  });
  it('dùng chung cho đường vẽ mới', () => {
    const d: ThaoTac = { loai: 'them-duong', id: 'duong-moi-3', cap: 'service', rong: 4, ten: 'Hẻm', diem: [[0, 0], [5, 0], [9, 3]], motChieu: true };
    const r = TS.tachTuyen([d], 'duong-moi-3', 1)!;
    expect(r.ids).toEqual(['duong-moi-3', 'duong-moi-4']);
    const b = r.ds[1] as Extract<ThaoTac, { loai: 'them-duong' }>;
    expect([b.cap, b.rong, b.ten, b.motChieu, b.diem]).toEqual(['service', 4, 'Hẻm', true, [[5, 0], [9, 3]]]);
  });
  it('bất biến: danh sách gốc không đổi', () => {
    const truoc = JSON.stringify(DS);
    TS.tachTuyen(DS, 'ht-1', 2); TS.xoaDoan(DS, 'ht-1', 1); TS.xoaDinhTuyen(DS, 'ht-1', 1);
    expect(JSON.stringify(DS)).toBe(truoc);
  });
});
