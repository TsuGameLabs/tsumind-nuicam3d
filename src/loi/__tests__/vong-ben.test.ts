/** LO-0130: vòng lặp sống sót qua lỗi, mở nhẹ một lần sau sự cố đồ họa, danh sách GPU yếu. */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { taoVongBen } from '../vong-ben';
import { KHOA_MO_NHE, datMoNhe, layMoNhe } from '../mo-nhe';
import { mucTheoGpu } from '../thiet-bi';

const gian = (motKhung: (t: number) => boolean, toiDa = 3) => {
  let ke: ((t: number) => void) | null = null;
  const khiLoi = vi.fn();
  const khiHong = vi.fn();
  const vong = taoVongBen({ motKhung, datLich: (v) => { ke = v; }, khiLoi, khiHong, toiDa });
  return { khiLoi, khiHong, chay: (n: number) => { vong(0); for (let i = 1; i < n; i += 1) { const v = ke; ke = null; v?.(i); } return ke !== null; } };
};

describe('vòng lặp bền', () => {
  it('một khung ném lỗi: vẫn đặt lịch khung kế, báo lỗi một lần, không mời mở lại', () => {
    let khung = 0;
    const g = gian(() => { khung += 1; if (khung === 2) throw new Error('hỏng'); return true; });
    expect(g.chay(6)).toBe(true);
    expect(khung).toBe(6);
    expect(g.khiLoi).toHaveBeenCalledTimes(1);
    expect(g.khiHong).not.toHaveBeenCalled();
  });
  it('lỗi liền tới ngưỡng: mời mở lại đúng một lần, vòng lặp vẫn sống', () => {
    const g = gian(() => { throw new Error('hỏng'); });
    expect(g.chay(10)).toBe(true);
    expect(g.khiHong).toHaveBeenCalledTimes(1);
  });
  it('khung bỏ qua (khóa 30 khung/giây) xen giữa không che mất lỗi liền', () => {
    let i = 0;
    const g = gian(() => { i += 1; if (i % 2) return false; throw new Error('hỏng'); });
    g.chay(8);
    expect(g.khiHong).toHaveBeenCalledTimes(1);
  });
  it('thân khung không tự đặt lịch (đặt lịch hai nơi là chạy đôi)', () => {
    expect(readFileSync('src/tro-choi/vong-lap.ts', 'utf8')).not.toContain('requestAnimationFrame(vong)');
  });
});

describe('mở nhẹ sau sự cố đồ họa', () => {
  const khoGia = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m }; };
  it('cờ chỉ dùng một lần', () => {
    const k = khoGia();
    expect(layMoNhe('', k)).toBe(false);
    datMoNhe(k);
    expect(k.m.get(KHOA_MO_NHE)).toBe('1');
    expect(layMoNhe('', k)).toBe(true);
    expect(layMoNhe('', k)).toBe(false);
  });
  it('vỏ app báo qua địa chỉ; kho hỏng thì bỏ qua', () => {
    expect(layMoNhe('?nhe=1', null)).toBe(true);
    expect(layMoNhe('?nhe=0', { getItem: () => { throw new Error('x'); }, setItem: () => {}, removeItem: () => {} })).toBe(false);
  });
});

describe('GPU điện thoại tầm thấp', () => {
  const may = { diDong: true, soLoi: 8, boNhoGb: 8 };
  it.each(['ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)', 'Mali-G68 MC4', 'Mali-G52', 'Adreno (TM) 610', 'Adreno (TM) 618', 'Adreno (TM) 619'])('%s bắt đầu ở Thấp', (gpu) => {
    expect(mucTheoGpu(gpu, 'vua', may)).toBe('thap');
  });
  it.each(['Adreno (TM) 740', 'Adreno (TM) 642L', 'Mali-G78', 'Mali-G610'])('%s không bị coi là yếu', (gpu) => {
    expect(mucTheoGpu(gpu, 'vua', may)).toBe('vua');
  });
});
