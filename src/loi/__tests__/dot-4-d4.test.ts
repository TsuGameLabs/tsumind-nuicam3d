/** Đợt 4, Phase D4: lấy mẫu vùng tất định + cổng kiểm đề xuất của agent (dùng chung cho studio và tools/studio-cli). */
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diemDocVien, diemTrongVung, dienTich, kiemDeXuat, trongDaGiac } from '../vung-the-gioi';

const VUONG: Array<[number, number]> = [[0, 0], [100, 0], [100, 100], [0, 100]];

describe('lấy mẫu vùng', () => {
  it('tất định theo mã; mọi điểm nằm trong đa giác; tôn trọng trần', () => {
    const a = diemTrongVung(VUONG, 10, 'v1');
    expect(a).toEqual(diemTrongVung(VUONG, 10, 'v1'));
    expect(a).not.toEqual(diemTrongVung(VUONG, 10, 'v2'));
    expect(a.every(([x, z]) => trongDaGiac(x, z, VUONG))).toBe(true);
    expect(a.length).toBeGreaterThan(80);
    expect(diemTrongVung(VUONG, 1, 'v1', 0, 50)).toHaveLength(50);
  });
  it('điểm dọc viền đều bước; diện tích đúng', () => {
    expect(diemDocVien(VUONG, 10)).toHaveLength(40);
    expect(dienTich(VUONG)).toBe(10000);
  });
});

describe('kiểm đề xuất', () => {
  const ng = { moHinh: { xoai: 300, 'nha-cap-4': 1500 }, trenDuong: (x: number) => x > 900 && x < 910, nha: [{ loai: 'nha' as const, vong: [[500, 500], [520, 500], [520, 520], [500, 520]] as Array<[number, number]> }] };
  it('nhận cái đúng, từ chối có lý do: mô hình lạ, đè đường, đè nhà, trùng mã, vùng quá nhỏ', () => {
    const kq = kiemDeXuat({ thaoTac: [
      { loai: 'them', id: 'a1', mo: 'xoai', x: 0, z: 0, xoay: 0, co: 1 },
      { loai: 'them', id: 'a2', mo: 'la', x: 0, z: 0, xoay: 0, co: 1 },
      { loai: 'them', id: 'a3', mo: 'xoai', x: 905, z: 0, xoay: 0, co: 1 },
      { loai: 'them', id: 'a4', mo: 'xoai', x: 510, z: 510, xoay: 0, co: 1 },
      { loai: 'them', id: 'them-1', mo: 'xoai', x: 1, z: 1, xoay: 0, co: 1 },
      { loai: 'vung', id: 'v0', kieu: 'ruong-lua', vong: [[0, 0], [1, 0], [1, 1]] },
      { loai: 'vung', id: 'v1', kieu: 'ruong-lua', vong: VUONG },
    ] }, ng, [{ loai: 'them', id: 'them-1', mo: 'xoai', x: 9, z: 9, xoay: 0, co: 1 }]);
    expect(kq.nhan.map((t) => t.id)).toEqual(['a1', 'v1']);
    expect(kq.loi.join('|')).toMatch(/a2.*không có trong thư viện/);
    expect(kq.loi.join('|')).toMatch(/a3: đè lên đường/);
    expect(kq.loi.join('|')).toMatch(/a4: đè lên nhà/);
    expect(kq.loi.join('|')).toMatch(/them-1: trùng mã/);
    expect(kq.loi.join('|')).toMatch(/v0: vùng quá nhỏ/);
  });
  it('vượt ngân sách tam giác: từ chối CẢ đề xuất', () => {
    const kq = kiemDeXuat([...Array(5)].map((_, i) => ({ loai: 'them', id: `n${i}`, mo: 'nha-cap-4', x: i * 30, z: 0, xoay: 0, co: 1 })), { ...ng, tranTamGiac: 5000 });
    expect(kq.nhan).toEqual([]);
    expect(kq.loi.at(-1)).toMatch(/Vượt ngân sách/);
  });
  it('rác / phiên bản lạ: một lỗi rõ ràng', () => {
    expect(kiemDeXuat({ v: 9, o: {} }, ng).loi[0]).toMatch(/không đúng lược đồ/);
  });
});

describe('tools/studio-cli', () => {
  it('kiem: thoát 1 khi có lỗi, ghi bản nháp mới chỉ gồm phần được nhận', () => {
    const t = mkdtempSync(join(tmpdir(), 'cli-'));
    writeFileSync(join(t, 'dx.json'), JSON.stringify([{ loai: 'them', id: 'ok', mo: 'xoai', x: -1700, z: -1300, xoay: 0, co: 1 }, { loai: 'them', id: 'sai', mo: 'khong-co', x: 0, z: 0, xoay: 0, co: 1 }]));
    let ma = 0;
    try { execFileSync('npx', ['vite-node', 'tools/studio-cli/main.ts', '--', 'kiem', '--de-xuat', join(t, 'dx.json'), '--ra', join(t, 'ra.json')], { stdio: 'pipe' }); } catch (e) { ma = (e as { status: number }).status; }
    expect(ma).toBe(1);
    const ra = JSON.parse(readFileSync(join(t, 'ra.json'), 'utf8'));
    expect(Object.values(ra.o).flat().map((x) => (x as { id: string }).id)).toEqual(['ok']);
  }, 60000);
});
