import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHI_TRONG_XA, kiemVungSua } from '../vung-sua';
import type { ThaoTac } from '../the-gioi-patch';

const xa = JSON.parse(readFileSync(new URL('../../../public/data/ranh-gioi.json', import.meta.url), 'utf8')).vong[0] as Array<[number, number]>;
const vanh = JSON.parse(readFileSync(new URL('../../../public/data/vanh-dai.json', import.meta.url), 'utf8'));
const HOP = { x0: vanh.x0, z0: vanh.z0, x1: vanh.x0 + (vanh.cot - 1) * vanh.buoc, z1: vanh.z0 + (vanh.hang - 1) * vanh.buoc };
// Một điểm chắc chắn trong xã (gần trụ sở) và một điểm ngoài xã nhưng trong vành (phía đông ngoài hộp lõi).
const TRONG: [number, number] = [-1900, -1500];
const NGOAI: [number, number] = [11000, 1000];
const op = (o: object) => o as unknown as ThaoTac;

describe('R4 - vùng được sửa (ngoài xã chỉ sửa nhẹ)', () => {
  it('trong xã: mọi loại hợp lệ', () => {
    expect(kiemVungSua([op({ loai: 'them', id: 'a', mo: 'tru-so', x: TRONG[0], z: TRONG[1], xoay: 0, co: 1 }), op({ loai: 'do-cao', id: 'b', x: TRONG[0], z: TRONG[1], banKinh: 50, doi: 5 })], xa, HOP)).toEqual([]);
  });
  it('ngoài xã trong vành: độ cao / vùng / rải / sơn đất được; nhà / đường / mô hình / công trình bị chặn', () => {
    const duoc = [
      op({ loai: 'do-cao', id: 'h', x: NGOAI[0], z: NGOAI[1], banKinh: 80, doi: -3 }),
      op({ loai: 'vung', id: 'v', kieu: 'ruong-lua', vong: [[NGOAI[0], NGOAI[1]], [NGOAI[0] + 50, NGOAI[1]], [NGOAI[0] + 50, NGOAI[1] + 50]] }),
      op({ loai: 'rai', id: 'r', mau: ['xoai'], vong: [[NGOAI[0], NGOAI[1]], [NGOAI[0] + 40, NGOAI[1]], [NGOAI[0], NGOAI[1] + 40]], matDo: 10 }),
    ];
    expect(kiemVungSua(duoc, xa, HOP)).toEqual([]);
    const cam = kiemVungSua([
      op({ loai: 'them', id: 'm', mo: 'tru-so', x: NGOAI[0], z: NGOAI[1], xoay: 0, co: 1 }),
      op({ loai: 'them-duong', id: 'd', cap: 'residential', rong: 5, ten: null, diem: [TRONG, NGOAI] }),
      op({ loai: 'them-nha', id: 'n', vong: [[NGOAI[0], NGOAI[1]], [NGOAI[0] + 9, NGOAI[1]], [NGOAI[0] + 9, NGOAI[1] + 9]] }),
    ], xa, HOP);
    expect(cam.map((x) => x.id)).toEqual(['m', 'n']); // đường 'd' có đầu trong xã -> được (nối ra ngoài)
    expect(kiemVungSua([op({ loai: 'them-duong', id: 'd2', cap: 'residential', rong: 5, ten: null, diem: [NGOAI, [NGOAI[0] + 100, NGOAI[1]]] })], xa, HOP)[0]?.id).toBe('d2');
    expect(cam.every((x) => x.ly === 'ngoai-xa')).toBe(true);
    expect(CHI_TRONG_XA.has('vung')).toBe(false);
  });
  it('ngoài hộp vành: chặn mọi loại', () => {
    const r = kiemVungSua([op({ loai: 'do-cao', id: 'x', x: HOP.x1 + 100, z: 0, banKinh: 10, doi: 1 })], xa, HOP);
    expect(r).toMatchObject([{ id: 'x', ly: 'ngoai-vanh' }]);
  });
  it('điểm sát ranh xã (dung sai 2 m) vẫn tính trong xã', () => {
    const [a, b] = [xa[0], xa[1]];
    const giua: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    expect(kiemVungSua([op({ loai: 'them', id: 'g', mo: 'cay-rung', x: giua[0], z: giua[1], xoay: 0, co: 1 })], xa, HOP)).toEqual([]);
  });
});
