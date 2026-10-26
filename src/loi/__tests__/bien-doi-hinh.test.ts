import { describe, expect, it } from 'vitest';
import type { ThaoTac } from '../the-gioi-patch';
import { dichOp, xoayOp } from '../chon-nhieu';
import {
  coGianHinh, coGianNhieu, coGianOp, diemNeo, dienTichCoDau, khungBao, latHinh, latNhieu, latOp, lyDoKhongBienDoi, phanXa, trucLat, tuCat, type D,
} from '../bien-doi-hinh';

// E2a (26/10/2026): lật / co giãn THUẦN cho World Editor.
const L: D[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]]; // chữ L, không tự cắt
const gan = (a: D[], b: D[]) => a.forEach((p, i) => { expect(p[0]).toBeCloseTo(b[i][0], 6); expect(p[1]).toBeCloseTo(b[i][1], 6); });
const truoc = (a: number): D => [Math.sin(a), Math.cos(a)];

describe('E2a - hình', () => {
  it('phản xạ qua đường: lật hai lần = bản gốc; điểm trên trục giữ nguyên', () => {
    const [a, b]: [D, D] = [[1, 2], [5, 7]];
    for (const p of L) gan([phanXa(phanXa(p, a, b), a, b)], [p]);
    gan([phanXa([3, 4.5], a, b)], [[3, 4.5]]);
    gan(latHinh(latHinh(L, a, b, true), a, b, true), L);
  });
  it('lật vòng kín giữ diện tích CÓ DẤU (chiều vòng) và không sinh tự cắt', () => {
    const s = dienTichCoDau(L);
    for (const [a, b] of [trucLat('dong-tay', [5, 5]), trucLat('bac-nam', [5, 5]), [[0, 0], [3, 1]] as [D, D]]) {
      const m = latHinh(L, a, b, true);
      expect(dienTichCoDau(m)).toBeCloseTo(s, 6);
      expect(tuCat(m)).toBe(false);
    }
    // Không đảo thứ tự thì chiều vòng đổi dấu (lý do phải đảo).
    expect(dienTichCoDau(latHinh(L, [5, 0], [5, 1]))).toBeCloseTo(-s, 6);
  });
  it('lật đông-tây đối xứng qua trục dọc', () => {
    gan(latHinh([[2, 3], [8, 1]], ...trucLat('dong-tay', [5, 0])), [[8, 3], [2, 1]]);
    gan(latHinh([[2, 3], [8, 1]], ...trucLat('bac-nam', [0, 2])), [[2, 1], [8, 3]]);
  });
  it('co giãn theo neo: diện tích nhân sx * sz, điểm neo đứng yên', () => {
    const m = coGianHinh(L, [0, 0], 2, 3);
    expect(Math.abs(dienTichCoDau(m))).toBeCloseTo(Math.abs(dienTichCoDau(L)) * 6, 6);
    gan([m[0]], [[0, 0]]);
    gan(coGianHinh([[4, 6]], [2, 2], 3), [[8, 14]]);
  });
  it('tự cắt: hình nơ bướm có, chữ L không, tuyến hở không tính cạnh khép', () => {
    expect(tuCat([[0, 0], [4, 4], [4, 0], [0, 4]])).toBe(true);
    expect(tuCat(L)).toBe(false);
    expect(tuCat([[0, 0], [4, 0], [4, 4], [0, 4]], false)).toBe(false);
    expect(tuCat([[0, 0], [4, 0], [4, 4], [2, -1]], false)).toBe(true);
  });
  it('khung bao + điểm neo (bắc = z nhỏ)', () => {
    const k: [number, number, number, number] = [0, 0, 10, 20];
    expect(diemNeo(k, 'tam')).toEqual([5, 10]);
    expect(diemNeo(k, 'tay-bac')).toEqual([0, 0]);
    expect(diemNeo(k, 'dong-nam')).toEqual([10, 20]);
  });
});

const nha: ThaoTac = { loai: 'them-nha', id: 'nha-moi-1', kieuNha: 'nha', cao: 4.5, vong: L };
const vung: ThaoTac = { loai: 'vung', id: 'vung-1', kieu: 'ruong-lua', vong: [[0, 0], [20, 0], [20, 20], [0, 20]], lo: [[[5, 5], [8, 5], [8, 8]]] };
const mo: ThaoTac = { loai: 'them', id: 'them-1', mo: 'cay', x: 3, z: 0, xoay: 0.4, co: 1 };
const bien: ThaoTac = { loai: 'bien-bao', id: 'bb-1', kieu: 'cam-dung', x: 1, z: 1, huong: 1.2 };

describe('E2a - thao tác', () => {
  it('lật nhà / vùng: diện tích có dấu giữ nguyên ở viền + lỗ', () => {
    const [a, b] = trucLat('dong-tay', [5, 5]);
    const n2 = latOp(nha, a, b) as Extract<ThaoTac, { loai: 'them-nha' }>;
    expect(dienTichCoDau(n2.vong)).toBeCloseTo(dienTichCoDau(L), 6);
    const v2 = latOp(vung, a, b) as Extract<ThaoTac, { loai: 'vung' }>;
    expect(dienTichCoDau(v2.lo![0])).toBeCloseTo(dienTichCoDau((vung as Extract<ThaoTac, { loai: 'vung' }>).lo![0]), 6);
    expect(n2.cao).toBe(4.5);
  });
  it('lật mô hình / biển: mặt trước phản xạ qua trục lật', () => {
    for (const [a, b] of [trucLat('dong-tay', [0, 0]), trucLat('bac-nam', [0, 0]), [[0, 0], [1, 2]] as [D, D]]) {
      const m = latOp(mo, a, b) as Extract<ThaoTac, { loai: 'them' }>;
      const o: D = [0, 0];
      const [p0, p1] = [phanXa(o, a, b), phanXa(truoc(0.4), a, b)];
      const k = truoc(m.xoay);
      expect(k[0]).toBeCloseTo(p1[0] - p0[0], 2);
      expect(k[1]).toBeCloseTo(p1[1] - p0[1], 2);
      const bb = latOp(bien, a, b) as Extract<ThaoTac, { loai: 'bien-bao' }>;
      expect(Math.abs(bb.huong)).toBeLessThanOrEqual(Math.PI + 1e-6);
    }
  });
  it('co giãn đều mô hình đổi cỡ; co lệch giữ cỡ; tỉ lệ <= 0 bị từ chối', () => {
    expect((coGianOp(mo, [0, 0], 2) as Extract<ThaoTac, { loai: 'them' }>)).toMatchObject({ x: 6, co: 2 });
    expect((coGianOp(mo, [0, 0], 2, 1) as Extract<ThaoTac, { loai: 'them' }>).co).toBe(1);
    expect(coGianOp(mo, [0, 0], 0)).toBeNull();
  });
  it('lưới cao / đỉnh chèn / công trình sinh: bỏ qua có lý do', () => {
    const luoi = { loai: 'luoi-cao', id: 'dh-1', x0: 0, z0: 0, buoc: 2, cot: 2, hang: 2, min: 0, max: 1, du: '', cheDo: 'thay' } as ThaoTac;
    expect(lyDoKhongBienDoi(luoi)).toMatch(/lưới/);
    expect(latOp(luoi, [0, 0], [0, 1])).toBeNull();
    const r = latNhieu([nha, luoi], [nha.id, luoi.id], 'bac-nam');
    expect(r.doi).toEqual([nha.id]);
    expect(r.bo.map((x) => x.id)).toEqual([luoi.id]);
  });
  it('lật nhiều quanh tâm chung: giữ khung bao, lật hai lần = bản gốc', () => {
    const ds = [nha, mo, vung];
    const ids = ds.map((t) => t.id);
    const r1 = latNhieu(ds, ids, 'dong-tay');
    expect(khungBao(r1.ds)).toEqual(khungBao(ds));
    const r2 = latNhieu(r1.ds, ids, 'dong-tay');
    expect(JSON.parse(JSON.stringify(r2.ds))).toEqual(JSON.parse(JSON.stringify(ds)));
  });
  it('co giãn nhiều theo neo góc tây bắc: góc đó đứng yên', () => {
    const ds = [nha, vung];
    const r = coGianNhieu(ds, ds.map((t) => t.id), 0.5, 0.5, 'tay-bac');
    expect(khungBao(r.ds)).toEqual([0, 0, 10, 10]);
  });
  it('dời / xoay (bienDoiOp dùng chung) không đổi hành vi cũ', () => {
    expect(dichOp(mo, 1, 2)).toMatchObject({ x: 4, z: 2, xoay: 0.4 });
    expect(xoayOp(mo, 0, 0, 0)).toEqual(mo);
    expect((xoayOp(mo, 0, 0, 0.1) as Extract<ThaoTac, { loai: 'them' }>).xoay).toBe(0.5);
  });
});
