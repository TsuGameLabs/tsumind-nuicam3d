/**
 * Giai đoạn 0 - phép thử trên DỮ LIỆU THẬT của xã (public/data): lưới độ cao, ranh giới, và điều quan trọng nhất của bản
 * thử kỹ thuật - nhân vật thả xuống ĐỨNG ĐÚNG mặt đất và ĐI ĐƯỢC trên địa hình (heightfield Rapier khớp lưới hiển thị).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoTai, docTai, maTranRapier, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { tamXa, trongXa, type RanhGioi } from '../ranh-gioi';
import { taoVatLy } from '../vat-ly';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const ranh = JSON.parse(readFileSync('public/data/ranh-gioi.json', 'utf8')) as RanhGioi;

describe('lưới độ cao', () => {
  it('khớp núi Cấm thật: đỉnh khoảng 700 m, đồng bằng gần mực biển, không có ô trống', () => {
    expect(d.caoMax).toBeGreaterThan(650);
    expect(d.caoMax).toBeLessThan(760);
    expect(d.caoMin).toBeGreaterThan(-10);
    // Đường nối hai mảnh DEM (kinh tuyến 105) từng là một rãnh 0 m dài suốt lưới - xem `dung-dia-hinh.mjs`.
    let cotToan0 = 0;
    for (let c = 0; c < d.cot; c += 1) {
      let tat = true;
      for (let r = 0; r < d.hang; r += 1) if (d.cao[r * d.cot + c] !== 0) { tat = false; break; }
      if (tat) cotToan0 += 1;
    }
    expect(cotToan0).toBe(0);
  });

  it('caoTai nội suy đúng tại nút lưới và kẹp ngoài mép', () => {
    expect(caoTai(d, d.x0, d.z0)).toBeCloseTo(d.cao[0], 3);
    expect(caoTai(d, d.x0 + 3 * d.buoc, d.z0 + 2 * d.buoc)).toBeCloseTo(d.cao[2 * d.cot + 3], 3);
    expect(caoTai(d, d.x0 - 9999, d.z0 - 9999)).toBeCloseTo(d.cao[0], 3);
    expect(docTai(d, 0, 0)).toBeGreaterThanOrEqual(0);
  });

  it('ma trận Rapier là chuyển vị theo cột của lưới', () => {
    const m = maTranRapier(d);
    expect(m[5 + 7 * d.hang]).toBe(d.cao[5 * d.cot + 7]);
  });
});

describe('ranh giới', () => {
  it('tâm xã nằm trong, góc lưới nằm ngoài; trạng thái ghi rõ CHƯA DUYỆT', () => {
    const [x, z] = tamXa(ranh);
    expect(trongXa(ranh, x, z)).toBe(true);
    expect(trongXa(ranh, d.x0, d.z0)).toBe(false);
    expect(ranh.trangThai).toMatch(/CHUA_DUYET/);
    // Ranh giới nằm gọn trong lưới độ cao (có lề).
    for (const [px, pz] of ranh.vong[0]) {
      expect(px).toBeGreaterThan(d.x0);
      expect(px).toBeLessThan(d.x0 + d.rong);
      expect(pz).toBeGreaterThan(d.z0);
      expect(pz).toBeLessThan(d.z0 + d.dai);
    }
  });
});

describe('vật lý - nhân vật trên địa hình thật', () => {
  it('thả xuống thì đứng ĐÚNG mặt đất; đi 5 giây về phía đông thì dịch chuyển và vẫn bám đất', async () => {
    const [x, z] = tamXa(ranh);
    const vl = await taoVatLy(d, { x, z, cao: caoTai(d, x, z) });
    for (let i = 0; i < 120; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.dangDungDat()).toBe(true);
    expect(Math.abs(vl.chan() - caoTai(d, vl.viTri().x, vl.viTri().z))).toBeLessThan(0.6);

    const truoc = vl.viTri().x;
    for (let i = 0; i < 300; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false);
    const p = vl.viTri();
    expect(p.x - truoc).toBeGreaterThan(5);
    expect(Math.abs(vl.chan() - caoTai(d, p.x, p.z))).toBeLessThan(1.5);
  });

  it('nhảy: rời đất rồi rơi lại', async () => {
    const [x, z] = tamXa(ranh);
    const vl = await taoVatLy(d, { x, z, cao: caoTai(d, x, z) });
    for (let i = 0; i < 120; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    const dat = vl.chan();
    vl.buoc(1 / 60, { x: 0, z: 0 }, false, true);
    for (let i = 0; i < 10; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.chan()).toBeGreaterThan(dat + 0.3);
    for (let i = 0; i < 180; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.dangDungDat()).toBe(true);
  });

  it('bước thời gian ÂM / NaN không đẩy nhân vật xuyên đất (lỗi thật 13/10/2026: khung hình đầu có dt = -290 ms)', async () => {
    const [x, z] = tamXa(ranh);
    const vl = await taoVatLy(d, { x, z, cao: caoTai(d, x, z) });
    vl.buoc(-0.29, { x: 0, z: 0 }, false, false);
    vl.buoc(Number.NaN, { x: 0, z: 0 }, false, false);
    for (let i = 0; i < 120; i += 1) vl.buoc(0.1, { x: 0, z: 0 }, false, false);
    expect(vl.dangDungDat()).toBe(true);
    expect(Math.abs(vl.chan() - caoTai(d, x, z))).toBeLessThan(0.6);
  });

  it('lưới an toàn: bị đặt xuống dưới mặt đất thì được đưa trở lại lên trên', async () => {
    const [x, z] = tamXa(ranh);
    const vl = await taoVatLy(d, { x, z, cao: caoTai(d, x, z) });
    vl.dichChuyen(x, caoTai(d, x, z) - 20, z);
    for (let i = 0; i < 120; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.chan()).toBeGreaterThan(caoTai(d, x, z) - 0.6);
    expect(vl.dangDungDat()).toBe(true);
  });
});
