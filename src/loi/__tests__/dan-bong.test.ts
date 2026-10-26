import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { viTriOp } from '../chon-nhieu';
import type { ThaoTac } from '../the-gioi-patch';
import * as DB from '../dan-bong';
import * as TS from '../../studio/trinh-sua';

// E2c (26/10/2026): DÁN CHUẨN HOÁ - điểm gốc, bóng mờ, xoay 90 độ. Bấm thật ở `tools/thu/dot-e2.mjs c`.
const NHA: ThaoTac = { loai: 'them-nha', id: 'nha-moi-1', kieuNha: 'nha', cao: 6, vong: [[0, 0], [10, 0], [10, 8], [0, 8]] };
const DUONG: ThaoTac = { loai: 'them-duong', id: 'duong-moi-1', cap: 'residential', rong: 8, ten: null, diem: [[30, 0], [60, 0]] };
const MO: ThaoTac = { loai: 'them', id: 'them-1', mo: 'xoai', x: 100, z: 100, y: 7, xoay: 0, co: 1 };
const NHOM = [NHA, DUONG, MO];

describe('E2c - dán chuẩn hoá', () => {
  it('trenOp: trong / sát vòng kín, trong nửa bề rộng tuyến, gần vật điểm', () => {
    expect(DB.trenOp(NHA, [5, 4])).toBe(true);
    expect(DB.trenOp(NHA, [12, 4])).toBe(true); // sát mép 2 m
    expect(DB.trenOp(NHA, [20, 4])).toBe(false);
    expect(DB.trenOp(DUONG, [45, 3.9])).toBe(true);
    expect(DB.trenOp(DUONG, [45, 6])).toBe(false);
    expect(DB.trenOp(MO, [104, 100])).toBe(true);
    expect(DB.trenOp(MO, [110, 100])).toBe(false);
  });

  it('gocBanSao: con trỏ TRÊN phần chọn -> chính nó; ngoài phần chọn / không có -> tâm nhóm', () => {
    expect(DB.gocBanSao(NHOM, [2, 2])).toEqual([2, 2]);
    const tam = DB.tamNhom(NHOM)!;
    expect(DB.gocBanSao(NHOM, [200, -200])).toEqual(tam);
    expect(DB.gocBanSao(NHOM, null)).toEqual(tam);
  });

  it('danNhieu với gốc: điểm gốc rơi ĐÚNG vào chỗ bấm (gốc lệch cũ: luôn neo tâm nhóm)', () => {
    const goc = DB.gocBanSao(NHOM, [0, 0])!; // góc nhà
    const r = TS.danNhieu([...NHOM], NHOM, [500, 500], goc);
    const nha = r.ds.find((t) => t.id === r.moi[0]) as Extract<ThaoTac, { loai: 'them-nha' }>;
    expect(nha.vong[0]).toEqual([500, 500]);
    const mo = r.ds.find((t) => t.id === r.moi[2])!;
    expect(viTriOp(mo)).toEqual([600, 600]);
    expect('y' in mo).toBe(false); // chỗ mới bám đất lại
  });

  it('xoay 90 độ quanh điểm đặt: giữ khoảng cách, 4 lần = về chỗ cũ, mô hình đổi góc', () => {
    const goc: [number, number] = [0, 0];
    const r1 = TS.danNhieu([...NHOM], NHOM, [0, 0], goc, 1);
    const mo = r1.ds.find((t) => t.id === r1.moi[2]) as Extract<ThaoTac, { loai: 'them' }>;
    // rotation.y +90 độ: (100, 100) -> (100, -100)
    expect(mo.x).toBeCloseTo(100, 5); expect(mo.z).toBeCloseTo(-100, 5);
    expect(mo.xoay).toBeCloseTo(Math.PI / 2, 3);
    const nha4 = TS.danNhieu([...NHOM], NHOM, [0, 0], goc, 4).ds.find((t) => t.loai === 'them-nha' && t.id !== NHA.id) as Extract<ThaoTac, { loai: 'them-nha' }>;
    nha4.vong.forEach((p, i) => { expect(p[0]).toBeCloseTo(NHA.vong[i][0], 5); expect(p[1]).toBeCloseTo(NHA.vong[i][1], 5); });
    expect(DB.gocQuay(-1)).toBeCloseTo((3 * Math.PI) / 2);
  });

  it('bóng mờ trùng KHÍT bản dán thật (cùng phép datOp) - mọi quay', () => {
    const goc = DB.gocBanSao(NHOM, [5, 4])!;
    for (const quay of [0, 1, 2, 3]) {
      const bong = DB.hinhBong(NHOM, goc, [321, -77], quay);
      expect(bong).toHaveLength(3);
      const r = TS.danNhieu([...NHOM], NHOM, [321, -77], goc, quay);
      const nha = r.ds.find((t) => t.id === r.moi[0]) as Extract<ThaoTac, { loai: 'them-nha' }>;
      expect(bong[0]).toEqual({ diem: nha.vong, khep: true });
      const duong = r.ds.find((t) => t.id === r.moi[1]) as Extract<ThaoTac, { loai: 'them-duong' }>;
      expect(bong[1]).toEqual({ diem: duong.diem, khep: false });
      // Vật điểm = ô vuông 6 m quanh vị trí mới.
      const c = viTriOp(r.ds.find((t) => t.id === r.moi[2])!)!;
      const tamO = bong[2].diem.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
      expect(tamO[0]).toBeCloseTo(c[0], 1); expect(tamO[1]).toBeCloseTo(c[1], 1);
      expect(Math.hypot(bong[2].diem[0][0] - bong[2].diem[1][0], bong[2].diem[0][1] - bong[2].diem[1][1])).toBeCloseTo(DB.CANH_BONG_DIEM, 1);
    }
  });

  it('studio: Ctrl + phím KHÔNG qua bảng đổi phím; ribbon Dán vào chế độ đặt; bấm bản đồ khi đang đặt = đặt', () => {
    const main = readFileSync('src/studio/main.ts', 'utf8');
    expect(main).toContain('const k = ctrl ? k0 :');
    expect(main).toContain("key: h.ctrl ? h.phim :");
    expect(main).toContain("h.lenh === 'dan') vaoDatDan()");
    expect(main).toMatch(/const bamBanDo = [^\n]+\n[^\n]+\n\s+if \(datDan\)/);
  });
});
