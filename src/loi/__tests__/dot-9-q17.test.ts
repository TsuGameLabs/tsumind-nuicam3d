import { describe, expect, it } from 'vitest';
import { chuViCoLo, demVung, dienTichChong, dienTichCoLo, diemTuCat, phepVung, tachVung } from '../vung-hinh';
import { dinhDai, dinhDienTich, doDiem, tietDien } from '../do-dac';
import { gomCum, nhanKhongChong } from '../gom-cum';
import { raiDiem, TOI_DA_RAI } from '../rai';
import { apPatch, diTruPatch } from '../the-gioi-patch';
import { docDiaDanh, docLuocDo } from '../../../workers/api/src/studio';
import { tuMayChu } from '../dia-danh-may-chu';

type D = [number, number];
const vuong = (x0: number, z0: number, a: number): D[] => [[x0, z0], [x0 + a, z0], [x0 + a, z0 + a], [x0, z0 + a]];

describe('Đợt 9 Q17 - vùng (W4.2)', () => {
  it('diện tích / chu vi có lỗ; tự cắt', () => {
    const g = { vong: vuong(0, 0, 10), lo: [vuong(2, 2, 2)] };
    expect(dienTichCoLo(g)).toBeCloseTo(96);
    expect(chuViCoLo(g)).toBeCloseTo(48);
    expect(diemTuCat(vuong(0, 0, 10))).toEqual([]);
    expect(diemTuCat([[0, 0], [10, 10], [10, 0], [0, 10]])).toHaveLength(1);
  });
  it('hợp / giao / trừ / phần không chung; chồng lấn', () => {
    const a = { vong: vuong(0, 0, 10), lo: [] }; const b = { vong: vuong(5, 0, 10), lo: [] };
    expect(dienTichCoLo(phepVung('hop', a, b)[0])).toBeCloseTo(150);
    expect(dienTichCoLo(phepVung('cat', a, b)[0])).toBeCloseTo(50);
    expect(dienTichCoLo(phepVung('tru', a, b)[0])).toBeCloseTo(50);
    expect(phepVung('xor', a, b).reduce((s, g) => s + dienTichCoLo(g), 0)).toBeCloseTo(100);
    expect(dienTichChong(a, b)).toBeCloseTo(50);
    expect(dienTichChong(a, { vong: vuong(20, 0, 5), lo: [] })).toBe(0);
  });
  it('tách theo đường -> 2 mảnh; đệm nới / co', () => {
    const m = tachVung({ vong: vuong(0, 0, 10), lo: [] }, [[5, -2], [5, 12]]);
    expect(m).toHaveLength(2);
    expect(m.reduce((s, g) => s + dienTichCoLo(g), 0)).toBeCloseTo(99, 0);
    const ra = demVung({ vong: vuong(0, 0, 10), lo: [] }, 2)[0];
    expect(dienTichCoLo(ra)).toBeGreaterThan(190); expect(dienTichCoLo(ra)).toBeLessThan(200);
    expect(dienTichCoLo(demVung({ vong: vuong(0, 0, 10), lo: [] }, -2)[0])).toBeCloseTo(36, 0);
  });
});

describe('Đợt 9 Q17 - đo đạc, gom cụm', () => {
  it('khoảng cách, diện tích khép, góc, tiết diện, đơn vị', () => {
    const k = doDiem([[0, 0], [30, 0], [30, 40]], (x) => x / 10, true);
    expect(k.tong).toBeCloseTo(70); expect(k.dienTich).toBeCloseTo(600); expect(k.chuVi).toBeCloseTo(120);
    expect(k.goc[1]).toBeCloseTo(90); expect(k.chenh).toBeCloseTo(3);
    expect(tietDien([[0, 0], [100, 0]], (x) => x, 4).map(([s2, y]) => [s2, y])).toEqual([[0, 0], [25, 25], [50, 50], [75, 75], [100, 100]]);
    expect(dinhDai(1500)).toBe('1.50 km'); expect(dinhDienTich(25000)).toBe('2.50 ha');
  });
  it('gom cụm theo ô; nhãn không chồng (ưu tiên cao giữ)', () => {
    const c = gomCum([{ ma: 'a', x: 1, y: 1 }, { ma: 'b', x: 5, y: 5 }, { ma: 'c', x: 100, y: 100 }], 40);
    expect(c.map((g) => g.ma.length).sort()).toEqual([1, 2]);
    const h = nhanKhongChong([{ ma: 'a', x: 50, y: 50, uuTien: 1 }, { ma: 'b', x: 55, y: 52, uuTien: 2 }, { ma: 'c', x: 300, y: 50 }], () => 60);
    expect([...h].sort()).toEqual(['b', 'c']);
  });
});

describe('Đợt 9 Q17 - rải (W4.3 scatter)', () => {
  const ng = { docTai: () => 5, trenDuong: (x: number) => x > 90, ganNha: () => false };
  const t = { mau: ['xoai', 'dua'], vong: vuong(0, 0, 100), matDo: 100, hat: 7, coMin: 0.8, coMax: 1.2, docToiDa: 30, cachToiThieu: 3, tranhDuong: true, tranhNha: true };
  it('tất định theo hạt, đúng mật độ, đủ cách, tránh đường, đổi hạt đổi vị trí', () => {
    const a = raiDiem(t, ng); const b = raiDiem(t, ng);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(80); expect(a.length).toBeLessThanOrEqual(100);
    expect(a.every((p) => p.x <= 90)).toBe(true);
    for (let i = 0; i < 30; i += 1) for (let j = i + 1; j < 30; j += 1) expect(Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z)).toBeGreaterThanOrEqual(3);
    expect(new Set(a.map((p) => p.mau))).toEqual(new Set([0, 1]));
    expect(raiDiem({ ...t, hat: 8 }, ng)[0]).not.toEqual(a[0]);
  });
  it('dốc vượt ngưỡng không rải; nét cọ; trần số bản', () => {
    expect(raiDiem(t, { ...ng, docTai: () => 45 })).toEqual([]);
    const n = raiDiem({ ...t, vong: undefined, diem: [[0, 0], [100, 0]], banKinh: 10 }, ng);
    expect(n.every((p) => Math.abs(p.z) <= 10)).toBe(true);
    expect(raiDiem({ ...t, matDo: 2000, vong: vuong(0, 0, 1000), cachToiThieu: 0 }, { docTai: () => 0 }).length).toBeLessThanOrEqual(TOI_DA_RAI);
  });
  it('gói thế giới: rai + vùng có lỗ qua kiểm; hỏng bị loại', () => {
    const r = diTruPatch({ v: 1, o: { '0_0': [
      { loai: 'rai', id: 'rai-1', ...t },
      { loai: 'rai', id: 'rai-2', mau: [], vong: vuong(0, 0, 5), matDo: 5, hat: 1 },
      { loai: 'vung', id: 'vung-1', kieu: 'vuon-cay', vong: vuong(0, 0, 50), lo: [vuong(10, 10, 5), [[0, 0]]] },
    ] } })!;
    expect(r.hong).toBe(1);
    const kq = apPatch(r.patch, [], []);
    expect(kq.rai).toHaveLength(1);
    expect(kq.vung[0].lo).toHaveLength(1);
  });
});

describe('Đợt 9 Q17 - điểm: loại mới, ảnh, nhãn, thuộc tính tùy biến', () => {
  it('Worker kiểm ảnh (khóa R2), nhãn, thuộc tính; lược đồ', () => {
    const d = docDiaDanh({ ten: 'Mốc 1', loai: 'moc', viDo: 10.48, kinhDo: 105.02, anh: `logo/${'a'.repeat(64)}.png`, nhan: ['A', 'a', 'A'], thuocTinh: { 'so-hieu': 'M01', 'xau key': 'x' } });
    expect(d.loai).toBe('moc'); expect(d.anh).toMatch(/^logo\//); expect(d.nhan).toEqual(['A', 'a']); expect(d.thuocTinh).toEqual({ 'so-hieu': 'M01' });
    expect(() => docDiaDanh({ ten: 'x', loai: 'moc', viDo: 10.48, kinhDo: 105.02, anh: 'javascript:1' })).toThrow();
    expect(docLuocDo([{ khoa: 'so-hieu', nhan: 'Số hiệu', kieu: 'chu' }])).toEqual([{ khoa: 'so-hieu', nhan: 'Số hiệu', kieu: 'chu' }]);
    expect(() => docLuocDo([{ khoa: 'Sai Khoa', nhan: 'x' }])).toThrow();
  });
  it('trò chơi nhận loại Mốc / Trạm kiểm soát + ảnh / nhãn hợp lệ', () => {
    const ds = tuMayChu({ data: { diaDanh: [{ ma: 'm1', ten: 'Trạm A', loai: 'tram-kiem-soat', viDo: 10.48, kinhDo: 105.02, anh: `anh/${'b'.repeat(64)}.webp`, nhan: ['x'] }, { ma: 'm2', ten: 'B', loai: 'moc', viDo: 10.48, kinhDo: 105.02, anh: 'http://x' }], donVi: [] } }, { goc: { e: 500000, n: 1158000 }, caoTai: () => 0, trongXa: () => true });
    const a = (ds as unknown as { diaDanh?: Array<Record<string, unknown>> }).diaDanh ?? (ds as unknown as Array<Record<string, unknown>>);
    const tram = (Array.isArray(a) ? a : []).find((x) => x.ma === 'm1');
    expect(tram?.loai).toBe('tram-kiem-soat'); expect(tram?.anh).toMatch(/^anh\//); expect(tram?.nhan).toEqual(['x']);
    expect((Array.isArray(a) ? a : []).find((x) => x.ma === 'm2')?.anh).toBeUndefined();
  });
});
