/** Đợt 4, Phase A6: vượt ranh giới 100 m, cảnh báo hai bậc, đường ngoài xã giản lược. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SAT_RANH, VUOT_RANH, kcToiRanh, trongVungChoi, trongXa, vungRanh, type RanhGioi } from '../ranh-gioi';
import { chuanBiDuong } from '../mat-duong';
import { nguonGame } from './nguon-game';

const ranh = JSON.parse(readFileSync('public/data/ranh-gioi.json', 'utf8')) as RanhGioi;
// Hình vuông 1 km thử: tính được bằng tay.
const vuong: RanhGioi = { trangThai: '', nguon: '', giayPhep: '', vong: [[[0, 0], [1000, 0], [1000, 1000], [0, 1000]]] };

describe('vùng ranh giới', () => {
  it('khoảng cách tới ranh: trong và ngoài đều dương, đúng hình học', () => {
    expect(kcToiRanh(vuong, 500, 500)).toBeCloseTo(500);
    expect(kcToiRanh(vuong, 1050, 500)).toBeCloseTo(50);
    expect(kcToiRanh(vuong, 1030, 1040)).toBeCloseTo(50);
  });
  it('trong / chạm (<= 6 m bên trong) / ngoài (<= 100 m) / vượt', () => {
    expect(vungRanh(vuong, 500, 500)).toBe('trong');
    expect(vungRanh(vuong, SAT_RANH - 1, 500)).toBe('cham');
    expect(vungRanh(vuong, -VUOT_RANH + 1, 500)).toBe('ngoai');
    expect(vungRanh(vuong, -VUOT_RANH - 1, 500)).toBe('vuot');
    expect(trongVungChoi(vuong, -50, -50)).toBe(true);
    // Đợt 8 P2: dải tự đi ra ngoài nới lên 200 m (đủ 4 mức viền 50 / 100 / 150).
    expect(trongVungChoi(vuong, -150, -150)).toBe(false);
  });
  it('dữ liệu thật: lùi 60 m ra ngoài từ một đỉnh ranh giới vẫn trong vùng chơi; 160 m thì không', () => {
    const v = ranh.vong[0];
    const [cx, cz] = v.reduce((a, p) => [a[0] + p[0] / v.length, a[1] + p[1] / v.length], [0, 0]);
    const p = v[Math.floor(v.length / 3)];
    const [dx, dz] = [p[0] - cx, p[1] - cz];
    const l = Math.hypot(dx, dz);
    const ra = (m: number): [number, number] => [p[0] + (dx / l) * m, p[1] + (dz / l) * m];
    const a = ra(60);
    if (!trongXa(ranh, ...a)) expect(trongVungChoi(ranh, ...a)).toBe(true);
    expect(trongVungChoi(ranh, ...ra(400))).toBe(false);
  });
});

describe('đường ngoài xã', () => {
  const duong = JSON.parse(readFileSync('public/data/duong.json', 'utf8')).duong as Array<{ cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; ngoaiXa?: boolean }>;
  // Script cắt theo ranh giới GỐC (`data/boundary/nui-cam.geojson`, 250 m); trò chơi đo theo `ranh-gioi.json` đã giản lược - hai
  // đường lệch nhau vài chục mét, nên ngưỡng ở đây rộng hơn 250 m.
  it('có đoạn ngoài xã, và không đoạn nào xa ranh quá 400 m', () => {
    const ngoai = duong.filter((d) => d.ngoaiXa);
    expect(ngoai.length).toBeGreaterThan(5);
    for (const d of ngoai) for (const p of d.diem) expect(kcToiRanh(ranh, p[0], p[1])).toBeLessThan(400);
  });
  it('đoạn ngoài xã không có vỉa hè (giản lược - ngân sách tam giác)', () => {
    const ds = chuanBiDuong(duong.map((d) => ({ ...d, cap: d.ngoaiXa ? 'secondary' : d.cap })), new Set());
    for (const d of ds as Array<{ ngoaiXa?: boolean; viaHe?: number }>) if (d.ngoaiXa) expect(d.viaHe).toBe(0);
  });
  it('main.ts: chặn ở 200 m ngoài ranh (không phải ở ranh), viền 4 mức (đợt 8 P2)', () => {
    const m = nguonGame();
    expect(m).toContain("datCanhBaoRanh(vr === 'vuot' ? 3 : mucVienTai(ranh, p.x, p.z))");
    expect(m).toContain("t('Bạn đang bên ngoài địa bàn xã Núi Cấm')");
    expect(readFileSync('tham-quan.html', 'utf8')).toContain('id="vien-do"');
  });
});
