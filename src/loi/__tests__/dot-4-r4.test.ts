/** Đợt 4, Phase R4: quản lý ô (tải / hủy có trễ, ưu tiên hướng đi, giới hạn mỗi khung, hủy yêu cầu đang chờ). */
import { describe, expect, it } from 'vitest';
import { TRE, hienCoTre, maO, oCua, taoQuanLyO } from '../quan-ly-o';

const doi = () => new Promise((r) => setTimeout(r, 0));

describe('hiện có trễ', () => {
  it('bật khi vào trong r, chỉ tắt khi ra quá r x (1 + TRE)', () => {
    expect(hienCoTre(false, 99, 100)).toBe(true);
    expect(hienCoTre(false, 101, 100)).toBe(false);
    expect(hienCoTre(true, 100 * (1 + TRE) - 1, 100)).toBe(true);
    expect(hienCoTre(true, 100 * (1 + TRE) + 1, 100)).toBe(false);
  });
});

describe('quản lý ô', () => {
  const tao = (moiKhung = 50) => {
    const huy: string[] = [];
    const ql = taoQuanLyO<string>({ canh: 100, rTai: 150, rHuy: 300, moiKhung, tai: async (o) => maO(o.i, o.j), huy: (o) => huy.push(maO(o.i, o.j)) });
    return { ql, huy };
  };
  it('tải các ô trong rTai, không tải ô ngoài', async () => {
    const { ql } = tao();
    ql.nhip(50, 50);
    await doi();
    expect(ql.co(0, 0)).toBe(true);
    expect(ql.co(1, 0)).toBe(true);
    expect(ql.co(3, 0)).toBe(false);
  });
  it('trễ: đi ra 200 m chưa hủy (rHuy 300), ra 600 m mới hủy', async () => {
    const { ql, huy } = tao();
    ql.nhip(50, 50); await doi();
    ql.nhip(250, 50); await doi();
    expect(huy).not.toContain('0_0');
    ql.nhip(650, 50); await doi();
    expect(huy).toContain('0_0');
  });
  it('giới hạn mỗi khung + ô PHÍA TRƯỚC (theo hướng đi) được tải trước', () => {
    const da: string[] = [];
    const ql = taoQuanLyO<string>({ canh: 100, rTai: 250, rHuy: 400, moiKhung: 3, tai: async (o) => { da.push(maO(o.i, o.j)); return ''; }, huy: () => undefined });
    expect(ql.nhip(50, 50, 1, 0)).toBe(3);
    expect(da[0]).toBe('0_0');
    expect(da.slice(1).every((k) => Number(k.split('_')[0]) >= 0)).toBe(true);
  });
  it('ô ra khỏi vùng khi đang tải: yêu cầu bị hủy (AbortSignal), dữ liệu về muộn được giải phóng, không lọt vào danh sách', async () => {
    let tinHieu: AbortSignal | null = null;
    let xong: (v: string) => void = () => undefined;
    const huy: string[] = [];
    const ql = taoQuanLyO<string>({ canh: 100, rTai: 60, rHuy: 120, moiKhung: 1, tai: (_o, s) => { tinHieu = s; return new Promise((r) => { xong = r; }); }, huy: (o) => huy.push(maO(o.i, o.j)) });
    ql.nhip(50, 50);
    ql.nhip(5000, 5000);
    expect(tinHieu!.aborted).toBe(true);
    xong('du');
    await doi();
    expect(ql.co(0, 0)).toBe(false);
    expect(huy).toContain('0_0');
  });
  it('rHuy <= rTai bị từ chối; xoaHet giải phóng mọi ô', async () => {
    expect(() => taoQuanLyO({ canh: 1, rTai: 10, rHuy: 10, tai: async () => 0, huy: () => undefined })).toThrow();
    const { ql, huy } = tao();
    ql.nhip(50, 50); await doi();
    const n = ql.soDaTai();
    ql.xoaHet();
    expect(huy.length).toBe(n);
    expect(ql.soDaTai()).toBe(0);
  });
  it('oCua theo cạnh ô', () => expect(oCua(-1, 250, 100)).toEqual({ i: -1, j: 2 }));
});
