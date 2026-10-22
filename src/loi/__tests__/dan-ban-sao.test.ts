import { describe, expect, it } from 'vitest';
import { viTriOp } from '../chon-nhieu';
import { mauNha } from '../dung-cong-trinh';
import { diTruPatch, type ThaoTac } from '../the-gioi-patch';
import * as TS from '../../studio/trinh-sua';

// Một mẫu cho MỖI loại thao tác tạo (LOAI_TAO) - mọi mẫu phải qua được bộ kiểm patch (bộ nhớ tạm đọc lại bằng nó).
const MAU: ThaoTac[] = [
  { loai: 'them', id: 'them-1', mo: 'xoai', x: 10, z: 20, y: 7, xoay: 0.5, co: 1.2 },
  { loai: 'them-duong', id: 'duong-moi-1', cap: 'residential', rong: 6, ten: 'Đường A', diem: [[0, 0], [10, 0], [20, 5]], motChieu: true },
  { loai: 'them-nha', id: 'nha-moi-1', kieuNha: 'chua', cao: 6, vong: [[0, 0], [8, 0], [8, 8], [0, 8]] },
  { loai: 'vung', id: 'vung-1', kieu: 'khu-cam', vong: [[0, 0], [30, 0], [30, 30], [0, 30]], lo: [[[10, 10], [20, 10], [20, 20]]] },
  { loai: 'do-cao', id: 'dc-1', x: 5, z: 5, banKinh: 20, doi: 3 },
  { loai: 'bien-bao', id: 'bb-1', kieu: 'toc-do', x: 3, z: 4, huong: 1, so: 40 },
  { loai: 'ha-tang', id: 'ht-1', kieu: 'pin-mat-troi', diem: [[0, 0], [10, 0], [20, 0], [30, 0]] },
  { loai: 'hu-hong', id: 'hh-1', kieu: 'o-ga', x: 1, z: 2, r: 0.5, sau: 0.1 },
  { loai: 'cong-trinh-ts', id: 'ctts-1', x: 40, z: 40, huong: 0, ts: mauNha({ rong: 6, sau: 10, soTang: 2, mai: 'doc-2' }) },
  { loai: 'net-co', id: 'co-1', kieu: 'nang', diem: [[0, 0], [5, 5]], banKinh: 10, cuong: 2, falloff: 'muot' },
  { loai: 'san-nen', id: 'sn-1', vong: [[0, 0], [10, 0], [10, 10]], le: 3 },
  { loai: 'luoi-cao', id: 'lc-1', x0: 0, z0: 0, buoc: 5, cot: 2, hang: 2, min: 0, max: 10, du: 'AAAAAAAAAAA=', cheDo: 'thay' },
  { loai: 'son-dat', id: 'sd-1', lop: 'cat', diem: [[0, 0], [4, 0]], banKinh: 5 },
  { loai: 'rai', id: 'rai-1', mau: ['xoai'], diem: [[0, 0], [10, 0]], banKinh: 8, matDo: 100, hat: 7, coMin: 0.8, coMax: 1.2, docToiDa: 30, cachToiThieu: 4, tranhDuong: true, tranhNha: true },
];
const tam = (t: ThaoTac) => viTriOp(t)!;

describe('E0 - dán bản sao mọi loại', () => {
  it('mẫu thử hợp lệ theo bộ kiểm patch', () => {
    expect(diTruPatch(MAU)!.hong).toBe(0);
  });

  it.each(MAU.map((t) => [t.loai, t] as const))('%s: dời đúng (dx, dz), mã mới, giữ thuộc tính', (_l, t) => {
    const r = TS.danBanSao([...MAU], t, 100, -50)!;
    expect(r).not.toBeNull();
    expect(r.ds).toHaveLength(MAU.length + 1);
    expect(MAU.some((x) => x.id === r.id)).toBe(false);
    const b = r.ds[r.ds.length - 1];
    expect(b.id).toBe(r.id);
    expect(b.loai).toBe(t.loai);
    const [a, c] = [tam(t), tam(b)];
    expect(c[0] - a[0]).toBeCloseTo(100, 1);
    expect(c[1] - a[1]).toBeCloseTo(-50, 1);
    // Bản sao vẫn hợp lệ (xuất bản được).
    expect(diTruPatch([b])!.hong).toBe(0);
  });

  it('giữ thuộc tính riêng: đường (tên, một chiều), chùa, lỗ vùng dời theo, mô hình bỏ y', () => {
    const d = TS.danBanSao(MAU, MAU[1], 1, 1)!.ds.at(-1) as Extract<ThaoTac, { loai: 'them-duong' }>;
    expect([d.ten, d.motChieu, d.rong]).toEqual(['Đường A', true, 6]);
    expect((TS.danBanSao(MAU, MAU[2], 1, 1)!.ds.at(-1) as Extract<ThaoTac, { loai: 'them-nha' }>).kieuNha).toBe('chua');
    expect((TS.danBanSao(MAU, MAU[3], 1, 2)!.ds.at(-1) as Extract<ThaoTac, { loai: 'vung' }>).lo).toEqual([[[11, 12], [21, 12], [21, 22]]]);
    const m = TS.danBanSao(MAU, MAU[0], 5, 0)!.ds.at(-1) as Extract<ThaoTac, { loai: 'them' }>;
    expect([m.y, m.xoay, m.co, m.mo]).toEqual([undefined, 0.5, 1.2, 'xoai']);
    // Bản gốc không bị đổi (bất biến).
    expect((MAU[0] as { y?: number }).y).toBe(7);
    expect((MAU[3] as Extract<ThaoTac, { loai: 'vung' }>).lo![0][0]).toEqual([10, 10]);
  });

  it('loại gắn với đối tượng sinh: không dán + có lý do', () => {
    const cd: ThaoTac = { loai: 'chen-dinh', id: 'cd-1', duong: 'duong:residential:abc', diem: [1, 1] };
    const ct: ThaoTac = { loai: 'cong-trinh', id: 'ct-1', ma: 'tru-so', phan: {} };
    for (const t of [cd, ct, { loai: 'an', id: 'x' } as ThaoTac]) {
      expect(TS.danBanSao([], t, 1, 1)).toBeNull();
      expect(TS.lyDoKhongChep(t)).toBeTruthy();
    }
    for (const t of MAU) expect(TS.lyDoKhongChep(t)).toBeNull();
  });
});

describe('E0 - dán nhiều', () => {
  it('tâm nhóm đặt tại điểm dán, giữ vị trí tương đối, mã không trùng, báo mục bỏ qua', () => {
    const a = MAU[0]; const b = MAU[4];
    const cd: ThaoTac = { loai: 'chen-dinh', id: 'cd-1', duong: 'd', diem: [0, 0] };
    const r = TS.danNhieu(MAU, [a, b, cd], [500, 500]);
    expect(r.moi).toHaveLength(2);
    expect(new Set(r.ds.map((t) => t.id)).size).toBe(r.ds.length);
    const [pa, pb] = r.moi.map((id) => tam(r.ds.find((t) => t.id === id)!));
    expect([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2]).toEqual([500, 500]);
    expect([pb[0] - pa[0], pb[1] - pa[1]]).toEqual([tam(b)[0] - tam(a)[0], tam(b)[1] - tam(a)[1]]);
    expect(r.boQua).toHaveLength(1);
    expect(r.boQua[0]).toContain('Điểm nối');
  });

  it('dán hai lần cùng loại: mã tăng dần', () => {
    const r1 = TS.danNhieu(MAU, [MAU[6], MAU[6]], [0, 0]);
    expect(r1.moi).toEqual(['ht-2', 'ht-3']);
    const r2 = TS.danNhieu(r1.ds, [MAU[6]], [0, 0]);
    expect(r2.moi).toEqual(['ht-4']);
  });

  it('không có gì dán được -> danh sách giữ nguyên', () => {
    const r = TS.danNhieu(MAU, [{ loai: 'an', id: 'x' }], [0, 0]);
    expect(r.moi).toEqual([]);
    expect(r.ds).toEqual(MAU);
  });

  it('mẫu từ đường / nhà sinh OSM dán thành them-duong / them-nha mã mới', () => {
    const d = TS.mauDuongSinh({ cap: 'lạ', rong: 4, ten: 'Tỉnh lộ', diem: [[0, 0], [3.333, 4]], tocDo: 50 });
    const n = TS.mauNhaSinh({ cao: 5, loai: 'yes', vong: [[0, 0], [5, 0], [5, 5]] });
    const r = TS.danNhieu([MAU[1], MAU[2]], [d, n], [100, 100]);
    expect(r.moi).toEqual(['duong-moi-2', 'nha-moi-2']);
    const d2 = r.ds.find((t) => t.id === 'duong-moi-2') as Extract<ThaoTac, { loai: 'them-duong' }>;
    expect([d2.cap, d2.ten, d2.tocDo, d2.rong]).toEqual(['residential', 'Tỉnh lộ', 50, 4]);
    expect((r.ds.find((t) => t.id === 'nha-moi-2') as Extract<ThaoTac, { loai: 'them-nha' }>).kieuNha).toBe('nha');
  });
});

describe('E0 - bộ nhớ tạm sessionStorage', () => {
  const kho = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };
  it('ghi rồi đọc lại đủ mọi loại', () => {
    const k = kho();
    expect(TS.luuBanSao(k, MAU)).toBe(true);
    const doc = TS.docBanSao(k);
    expect(doc.map((t) => t.id).sort()).toEqual(MAU.map((t) => t.id).sort());
  });
  it('sai lược đồ / hỏng / trống / đầy -> an toàn', () => {
    const k = kho();
    k.m.set(TS.KHOA_BAN_SAO, JSON.stringify({ v: 99, ds: MAU }));
    expect(TS.docBanSao(k)).toEqual([]);
    k.m.set(TS.KHOA_BAN_SAO, '{hỏng');
    expect(TS.docBanSao(k)).toEqual([]);
    k.m.set(TS.KHOA_BAN_SAO, JSON.stringify({ v: 1, ds: [{ loai: 'them', id: 'x' }, MAU[0]] }));
    expect(TS.docBanSao(k).map((t) => t.id)).toEqual(['them-1']);
    expect(TS.docBanSao(null)).toEqual([]);
    expect(TS.luuBanSao({ setItem: () => { throw new Error('đầy'); } }, MAU)).toBe(false);
    expect(TS.luuBanSao(null, MAU)).toBe(false);
  });
});
