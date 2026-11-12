import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ThaoTac } from '../the-gioi-patch';
import * as S from '../dung-3d-studio';
import type { Ho } from '../nuoc';

const goc = resolve(__dirname, '../../..');
const docTep = (p: string) => readFileSync(resolve(goc, p), 'utf8');

describe('ST3 bảng bộ dựng 3D', () => {
  it('MỌI kiểu thao tác trong union `ThaoTac` (đọc từ nguồn) đều có dòng trong bảng', () => {
    const nguon = docTep('src/loi/the-gioi-patch.ts');
    const khoi = nguon.slice(nguon.indexOf('export type ThaoTac ='), nguon.indexOf('/** Đợt 9 Q14 (TER-06)'));
    const loai = [...new Set([...khoi.matchAll(/loai: '([a-z-]+)'/g)].map((m) => m[1]))];
    expect(loai.length).toBeGreaterThanOrEqual(21);
    for (const l of loai) expect(S.BANG_DUNG_3D, l).toHaveProperty(l);
    expect(Object.keys(S.BANG_DUNG_3D).sort()).toEqual([...loai].sort());
  });
  it('mỗi kiểu có bộ dựng 3D của trò chơi hoặc ghi rõ "chỉ dữ liệu"; hàm dựng còn tồn tại trong tệp ghi', () => {
    for (const [l, m] of Object.entries(S.BANG_DUNG_3D)) {
      expect(m.ghiChu.length, l).toBeGreaterThan(5);
      if (m.kieu === 'chi-du-lieu') { expect(m.boDung, l).toEqual([]); continue; }
      expect(m.boDung.length, l).toBeGreaterThan(0);
      for (const b of m.boDung) expect(docTep(b.tep), `${l} -> ${b.tep}#${b.ham}`).toMatch(new RegExp(`export (const|function) ${b.ham}\\b`));
    }
  });
  it('studio thật sự gọi các bộ dựng của trò chơi (không còn chỉ vẽ nét) cho sông, vùng, hư hỏng, biển báo, hạ tầng', () => {
    const lop = docTep('src/studio/dung-3d.ts') + docTep('src/studio/lop-phu.ts');
    for (const ham of ['dungVung', 'dungMatNuoc', 'luoiHuHong', 'dungBienBao', 'dungLopHaTang', 'dungDaiPhanCach']) expect(lop, ham).toContain(ham);
    for (const ham of ['hoNuocTuPatch', 'khoetLongHo']) expect(docTep('src/studio/vanh-dai-studio.ts'), ham).toContain(ham);
  });
});

const hoOsm: Ho[] = [{ osm: 7, ten: 'Hồ', dienTich: 50000, muc: 10, tam: [0, 0], vong: [[0, 0], [100, 0], [100, 100], [0, 100]] }];
const phang = () => 20;

describe('ST3 lớp nước từ patch', () => {
  it('sửa mực hồ OSM theo mã ho:<osm>, không đổi mảng gốc', () => {
    const ra = S.hoNuocTuPatch(hoOsm, [{ loai: 'sua-ho', id: 'ho:7', muc: 12.5 }], phang);
    expect(ra[0].muc).toBe(12.5);
    expect(hoOsm[0].muc).toBe(10);
  });
  it('vùng mặt nước: nhỏ -> bờ cao nhất + 5 cm; >= 2 ha -> bờ thấp nhất - 0,2; mực studio đặt thắng', () => {
    const cao = (x: number) => 20 + x / 100;
    const nho: ThaoTac = { loai: 'vung', id: 'v1', kieu: 'mat-nuoc', vong: [[0, 0], [10, 0], [10, 10], [0, 10]] };
    const lon: ThaoTac = { loai: 'vung', id: 'v2', kieu: 'mat-nuoc', vong: [[0, 0], [200, 0], [200, 200], [0, 200]] };
    const ra = S.hoNuocTuPatch([], [nho, lon, { ...nho, id: 'v3', muc: 3 } as ThaoTac], cao);
    expect(ra.map((h) => Math.round(h.muc * 1000) / 1000)).toEqual([20.15, 19.8, 3]);
    expect(ra[1].dienTich).toBe(40000);
  });
  it('sông / kênh chia đoạn thành hồ; hạ tầng khác và vùng khác không vào lớp nước', () => {
    const ds: ThaoTac[] = [
      { loai: 'ha-tang', id: 'ht-1', kieu: 'song', diem: [[0, 0], [300, 0]], rong: 20 },
      { loai: 'ha-tang', id: 'ht-2', kieu: 'muong', diem: [[0, 0], [300, 0]] },
      { loai: 'vung', id: 'v', kieu: 'ruong-lua', vong: [[0, 0], [10, 0], [10, 10]] },
    ];
    const ra = S.hoNuocTuPatch([], ds, phang);
    expect(ra.length).toBeGreaterThanOrEqual(4);
    expect(ra.every((h) => h.ten?.startsWith('ht-1#'))).toBe(true);
  });
  it('khóa nước chỉ đổi theo thao tác ảnh hưởng nước', () => {
    const a: ThaoTac[] = [{ loai: 'them', id: 'them-1', mo: 'x', x: 0, z: 0, xoay: 0, co: 1 }];
    expect(S.khoaNuoc(a)).toBe(S.khoaNuoc([]));
    expect(S.khoaNuoc([{ loai: 'sua-ho', id: 'ho:1', muc: 2 }])).not.toBe(S.khoaNuoc([]));
  });
});

describe('ST3 đặt chồng', () => {
  const hop1: S.Hop = [-0.5, 0, -0.5, 0.5, 1, 0.5];
  it('hộp thế giới: co, dời, xoay 90 độ đổi trục x / z', () => {
    expect(S.hopTheGioi(hop1, 10, 2, 5, 0, 2)).toEqual([9, 2, 4, 11, 4, 6]);
    const h = S.hopTheGioi([-1, 0, -0.25, 1, 1, 0.25], 0, 0, 0, Math.PI / 2, 1);
    expect(h[0]).toBeCloseTo(-0.25); expect(h[3]).toBeCloseTo(0.25); expect(h[2]).toBeCloseTo(-1); expect(h[5]).toBeCloseTo(1);
  });
  it('bấm nhiều lần cùng chỗ -> mỗi mô hình mới nằm trên đỉnh mô hình trước', () => {
    const duoi: S.Hop[] = [];
    let y: number | undefined;
    for (let i = 0; i < 3; i += 1) {
      y = S.yXepChong(0, 0, 0, duoi, 0.5, 0.5);
      duoi.push(S.hopTheGioi(hop1, 0, y ?? 0, 0, 0, 1));
    }
    expect(y).toBe(2);
    expect(duoi.map((h) => h[4])).toEqual([1, 2, 3]);
  });
  it('ngoài chân mô hình / chỉ chạm mép / hộp chôn dưới đất -> bám mặt đất (undefined)', () => {
    const b = S.hopTheGioi(hop1, 0, 0, 0, 0, 1);
    expect(S.yXepChong(3, 0, 0, [b], 0.5, 0.5)).toBeUndefined();
    expect(S.yXepChong(1, 0, 0, [b], 0.5, 0.5)).toBeUndefined();
    expect(S.yXepChong(0.9, 0, 0, [b], 0.5, 0.5)).toBe(1);
    expect(S.yXepChong(0, 0, 5, [b], 0.5, 0.5)).toBeUndefined();
  });
  it('chọn đỉnh CAO nhất khi chồng lên nhiều hộp', () => {
    expect(S.yXepChong(0, 0, 0, [[-1, 0, -1, 1, 0.8, 1], [-0.2, 0, -0.2, 0.2, 2.345, 0.2]])).toBe(2.35);
  });
  it('chế độ đặt hợp lệ', () => {
    expect(S.laCheDoDat('xep-chong')).toBe(true);
    expect(S.laCheDoDat('khac')).toBe(false);
    expect(Object.keys(S.NHAN_CHE_DO_DAT)).toEqual(['xep-chong', 'bam-dat']);
  });
});
