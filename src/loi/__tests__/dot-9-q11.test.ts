import { describe, expect, it } from 'vitest';
import { caoMatCau, catmullRom, diemCach, doDocTuyen, dungHaTang, KIEU_HT, mauDoc, songThanhHo } from '../ha-tang-tuyen';
import { doLomTai, luoiHuHong, MAC_DINH_HH, taoChiMucHuHong } from '../hu-hong';
import { laRuong, taoTrongVung } from '../ruong-lua';
import { apPatch, diTruPatch } from '../the-gioi-patch';
import { datMucHo, themHaTang, themHuHong, xoaDoiTuong } from '../../studio/trinh-sua';

const phang = () => 2;
/** Mọi tam giác của `vt` có pháp tuyến hướng lên (y > 0) hoặc đứng (|y| nhỏ). */
const huongLen = (vt: number[]) => {
  let len = 0; let xuong = 0;
  for (let i = 0; i + 8 < vt.length; i += 9) {
    const [ux, uy, uz] = [vt[i + 3] - vt[i], vt[i + 4] - vt[i + 1], vt[i + 5] - vt[i + 2]];
    const [wx, wy, wz] = [vt[i + 6] - vt[i], vt[i + 7] - vt[i + 1], vt[i + 8] - vt[i + 2]];
    const ny = uz * wx - ux * wz;
    void uy; void wy;
    if (ny > 1e-6) len += 1; else if (ny < -1e-6) xuong += 1;
  }
  return { len, xuong };
};

describe('Đợt 9 Q11 - Z1 hạ tầng theo tuyến', () => {
  it('mọi kiểu dựng ra hình (trừ sông = lớp nước), màu khớp số đỉnh', () => {
    for (const k of KIEU_HT) {
      const h = dungHaTang({ kieu: k, diem: [[0, 0], [30, 0]] }, phang);
      if (k === 'song') { expect(h.vt.length).toBe(0); continue; }
      expect(h.vt.length, k).toBeGreaterThan(0);
      expect(h.mau.length).toBe(h.vt.length);
    }
  });
  it('cầu: mặt cầu nối hai đầu, cao hơn lòng mương ở giữa, có vật cản (mặt đi + lan can + trụ)', () => {
    const lom = (x: number) => (x > 5 && x < 25 ? -2 : 1);
    const mau = mauDoc([[0, 0], [30, 0]], 2);
    const y = caoMatCau(mau, (x) => lom(x), 0.5);
    expect(y[0]).toBeCloseTo(1.1);
    expect(y[y.length - 1]).toBeCloseTo(1.1);
    expect(Math.min(...y.slice(2, -2))).toBeGreaterThanOrEqual(1.1 - 1e-9);
    const h = dungHaTang({ kieu: 'cau-be-tong', diem: [[0, 0], [30, 0]] }, (x) => lom(x));
    expect(h.vc.length).toBeGreaterThan(0);
    // Mặt cầu (vật cản) quay lên - nhân vật đứng được.
    const mat = huongLen(h.vc);
    expect(mat.len).toBeGreaterThan(0);
  });
  it('bờ đất / đường ruộng: mặt trên cao đúng `cao`, quay lên; mương: có mặt nước giữa hai bờ', () => {
    const b = dungHaTang({ kieu: 'bo-dat', diem: [[0, 0], [20, 0]], cao: 0.8 }, phang);
    const ys = b.vt.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(2.8);
    expect(huongLen(b.vc).xuong).toBe(0);
    const m = dungHaTang({ kieu: 'muong', diem: [[0, 0], [20, 0]], rong: 3 }, phang);
    expect(m.nuoc.length).toBeGreaterThan(0);
    const xn = m.nuoc.filter((_, i) => i % 3 === 2);
    expect(Math.max(...xn)).toBeCloseTo(1.5);
  });
  it('dây điện: cột mỗi ~35 m + dây võng thấp hơn đầu cột ở giữa nhịp', () => {
    expect(diemCach([[0, 0], [100, 0]], 35)).toEqual([[0, 0], [35, 0], [70, 0], [100, 0]]);
    const h = dungHaTang({ kieu: 'day-dien', diem: [[0, 0], [70, 0]] }, phang);
    expect(h.day.length).toBeGreaterThan(0);
    const ys = h.day.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeLessThan(Math.max(...ys) - 0.5);
  });
  it('sông thành các hồ ~60 m; hẹp -> mực nước trên bờ cao nhất, rộng -> dưới bờ thấp nhất; studio đặt mực thì theo', () => {
    const cao = (x: number) => x / 100;
    const hep = songThanhHo([[0, 0], [200, 0]], 10, cao);
    expect(hep.length).toBeGreaterThanOrEqual(3);
    expect(hep[0].vong.length).toBeGreaterThan(4);
    expect(hep[0].muc).toBeGreaterThan(0.6 - 1e-6);
    const rong = songThanhHo([[0, 0], [200, 0]], 40, cao);
    expect(rong[0].muc).toBeLessThan(0);
    expect(songThanhHo([[0, 0], [100, 0]], 10, cao, 5)[0].muc).toBe(5);
  });
  it('độ dốc từng đoạn + trung bình + chênh; spline đi qua các đỉnh', () => {
    const r = doDocTuyen([[0, 0], [100, 0], [200, 0]], (x) => (x <= 100 ? x * 0.1 : 10));
    expect(r.doan[0]).toBeCloseTo(10);
    expect(r.doan[1]).toBeCloseTo(0);
    expect(r.trungBinh).toBeCloseTo(5);
    expect(r.chenh).toBeCloseTo(10);
    const c = catmullRom([[0, 0], [10, 10], [20, 0]], 4);
    expect(c).toHaveLength(9);
    expect(c[4]).toEqual([10, 10]);
    expect(c[8]).toEqual([20, 0]);
  });
});

describe('Đợt 9 Q11 - Z2 hư hỏng mặt đường', () => {
  it('ổ gà: đáy phẳng 60%, thành dốc; sụt lún lõm mượt; ngoài mép = 0', () => {
    const o = { kieu: 'o-ga' as const, x: 0, z: 0, r: 1, sau: 0.1 };
    expect(doLomTai(o, 0.3, 0)).toBeCloseTo(0.1);
    expect(doLomTai(o, 0.8, 0)).toBeCloseTo(0.05);
    expect(doLomTai(o, 1.2, 0)).toBe(0);
    const s = { kieu: 'sut-lun' as const, x: 0, z: 0, r: 4, sau: 0.2 };
    expect(doLomTai(s, 0, 0)).toBeCloseTo(0.2);
    expect(doLomTai(s, 2, 0)).toBeGreaterThan(0);
    expect(doLomTai(s, 2, 0)).toBeLessThan(0.2);
  });
  it('chỉ mục: lõm sâu nhất + hệ số tốc độ nhỏ nhất; ngoài mọi ổ = 0 / 1', () => {
    const cm = taoChiMucHuHong([{ kieu: 'o-ga', x: 0, z: 0, r: 0.5, sau: 0.08 }, { kieu: 'o-voi', x: 40, z: 40, r: 1.2, sau: 0.2 }]);
    expect(cm.lom(0, 0)).toBeCloseTo(0.08);
    expect(cm.heSo(0, 0)).toBe(MAC_DINH_HH['o-ga'].heSo);
    expect(cm.heSo(40.5, 40)).toBe(MAC_DINH_HH['o-voi'].heSo);
    expect(cm.lom(10, 10)).toBe(0);
    expect(cm.heSo(100, 100)).toBe(1);
  });
  it('lưới miếng lõm: nổi trên mặt, tối dần vào tâm', () => {
    const l = luoiHuHong({ kieu: 'o-voi', x: 0, z: 0, r: 1, sau: 0.2 }, () => 5, [0.31, 0.32, 0.345]);
    expect(l.vt.length).toBe(l.mau.length);
    expect(Math.min(...l.vt.filter((_, i) => i % 3 === 1))).toBeCloseTo(5.02);
    expect(Math.min(...l.mau)).toBeLessThan(0.2);
  });
});

describe('Đợt 9 Q11 - Z10 ruộng lúa + gói thế giới', () => {
  it('trong vùng ruộng studio: luôn cấy (kể cả chỗ dốc / cao), vẫn chừa bờ + chỗ cấm', () => {
    const trong = taoTrongVung([[[0, 0], [100, 0], [100, 100], [0, 100]]]);
    expect(trong(50, 50)).toBe(true);
    expect(trong(150, 50)).toBe(false);
    const v = { caoTai: () => 500, docTai: () => 30, cam: (x: number) => x > 90, vung: trong };
    expect(laRuong(50.5, 50.5, v)).toBe(true);
    expect(laRuong(95, 50.5, v)).toBe(false);
    expect(laRuong(64.2, 50.5, v)).toBe(false);
    expect(laRuong(150.5, 50.5, v)).toBe(false);
  });
  it('thao tác mới qua kiểm gói + áp: hạ tầng, hư hỏng, mực hồ, vùng mặt nước + nước ruộng; hỏng bị loại', () => {
    let ds = themHaTang([], 'cau-sat', [[0, 0], [12.34, 0]]).ds;
    ds = themHuHong(ds, 'o-ga', 5, 5, 0.45, 0.08).ds;
    ds = datMucHo(ds, 'ho:934549621', 512.25);
    ds = datMucHo(ds, 'ho:934549621', 512.5);
    expect(ds.filter((t) => t.loai === 'sua-ho')).toHaveLength(1);
    const tho = { v: 1, o: { '0_0': [...ds,
      { loai: 'vung', id: 'vung-1', kieu: 'ruong-lua', vong: [[0, 0], [10, 0], [10, 10]], mucNuoc: 0.1 },
      { loai: 'vung', id: 'vung-2', kieu: 'mat-nuoc', vong: [[0, 0], [10, 0], [10, 10]], muc: 3 },
      { loai: 'ha-tang', id: 'ht-9', kieu: 'cau-go', diem: [[0, 0], [1, 1]] },
      { loai: 'hu-hong', id: 'hh-9', kieu: 'o-ga', x: 'a', z: 0 },
      { loai: 'sua-ho', id: 'ho:abc', muc: 1 },
    ] } };
    const r = diTruPatch(tho)!;
    expect(r.hong).toBe(3);
    const kq = apPatch(r.patch, [], []);
    expect(kq.haTang).toHaveLength(1);
    expect(kq.haTang[0]).toMatchObject({ kieu: 'cau-sat', diem: [[0, 0], [12.3, 0]] });
    expect(kq.huHong[0]).toMatchObject({ kieu: 'o-ga', r: 0.45, sau: 0.08 });
    expect(kq.suaHo.get('ho:934549621')).toBe(512.5);
    expect(kq.vung.find((v) => v.id === 'vung-1')?.mucNuoc).toBe(0.1);
    expect(kq.vung.find((v) => v.id === 'vung-2')?.muc).toBe(3);
    expect(xoaDoiTuong(ds, 'ht-1').some((t) => t.id === 'ht-1')).toBe(false);
  });
});
