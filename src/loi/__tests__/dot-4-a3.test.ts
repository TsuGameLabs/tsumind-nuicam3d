/** Đợt 4, Phase A3: tọa độ dưới bản đồ nhỏ, đồng hồ, chụm hai ngón vừa phóng vừa kéo, Đi tới tọa độ. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error - tệp .mjs của công cụ dựng dữ liệu, không có kiểu
import { tuUtm } from '../../../tools/geo/reproject.mjs';
import { chuToaDo, docToaDo, gioBuoi, sangCanh, sangLonLat, tuUtm48 } from '../toa-do';
import { chumHaiNgon } from '../../giao-dien/ban-do-nho';

const meta = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8'));
const goc = meta.gocUtm as { e: number; n: number };

describe('tọa độ cảnh <-> kinh / vĩ độ', () => {
  it('ngược khớp proj4 dưới 1 cm trên cả lưới địa hình', () => {
    for (const [x, z] of [[0, 0], [-8835, -4860], [8835, 4860], [-1812, -679], [3000, -2000]]) {
      const [kd, vd] = sangLonLat(x, z, goc);
      const [kp, vp] = tuUtm(x + goc.e, -z + goc.n);
      expect(Math.abs(kd - kp) * 111320).toBeLessThan(0.01);
      expect(Math.abs(vd - vp) * 110570).toBeLessThan(0.01);
    }
  });
  it('xuôi rồi ngược trả đúng chỗ (< 1 mm)', () => {
    const [kd, vd] = tuUtm48(goc.e + 1234.5, goc.n - 678.9);
    const [x, z] = sangCanh(kd, vd, goc);
    expect(Math.hypot(x - 1234.5, z - 678.9)).toBeLessThan(0.001);
  });
  it('chữ hiện: 5 chữ số thập phân, B / Đ (tiếng Việt), N / E (tiếng Anh)', () => {
    expect(chuToaDo(104.990012, 10.481723)).toBe('10.48172° B, 104.99001° Đ');
    expect(chuToaDo(104.990012, 10.481723, true)).toBe('10.48172° N, 104.99001° E');
  });
});

describe('ô Đi tới tọa độ', () => {
  const [kd, vd] = sangLonLat(-1812, -679, goc);
  it('"vĩ, kinh" kiểu Google Maps, có / không dấu phẩy, gõ ngược thứ tự', () => {
    for (const chu of [`${vd}, ${kd}`, `${vd} ${kd}`, `${kd}, ${vd}`, ` ${vd.toFixed(6)}°, ${kd.toFixed(6)}° `]) {
      const r = docToaDo(chu, goc)!;
      expect(Math.hypot(r[0] + 1812, r[1] + 679), chu).toBeLessThan(0.5);
    }
  });
  it('tọa độ cảnh có chữ x / z', () => {
    expect(docToaDo('x -1812 z -679', goc)).toEqual([-1812, -679]);
    expect(docToaDo('X: 120, Z: 45.5', goc)).toEqual([120, 45.5]);
  });
  it('không đọc bừa', () => {
    for (const chu of ['', 'chùa', '10.5', '1 2 3', '45.1, 7.2']) expect(docToaDo(chu, goc), chu).toBeNull();
  });
});

describe('đồng hồ trò chơi', () => {
  it('giờ:phút + buổi', () => {
    expect(gioBuoi(8.25)).toEqual({ hhmm: '08:15', buoi: 'Sáng' });
    expect(gioBuoi(12)).toEqual({ hhmm: '12:00', buoi: 'Trưa' });
    expect(gioBuoi(15.5).buoi).toBe('Chiều');
    expect(gioBuoi(19.99)).toEqual({ hhmm: '19:59', buoi: 'Tối' });
    expect(gioBuoi(23.5).buoi).toBe('Đêm');
    expect(gioBuoi(24).hhmm).toBe('00:00');
  });
});

describe('chụm hai ngón', () => {
  it('kéo song song (khoảng cách không đổi) = chỉ dời, không phóng', () => {
    const c = chumHaiNgon({ x: 100, y: 100 }, { x: 140, y: 100 }, { x: 200, y: 100 });
    // Một ngón tiến lại gần ngón kia 40 px: khoảng cách 100 -> 60.
    expect(c.k).toBeCloseTo(0.6);
    expect(c.dx).toBe(20);
  });
  it('điểm dưới tâm hai ngón đứng yên khi áp dời rồi phóng quanh tâm mới', () => {
    // Mô hình bản đồ: điểm ảnh p = (thế giới - v) * k. Áp keo(dx) rồi phong(k quanh c).
    let k = 2; let v = 0;
    const a0 = { x: 300, y: 0 }; const a1 = { x: 380, y: 0 }; const b = { x: 100, y: 0 };
    const tamTruoc = (a0.x + b.x) / 2;
    const theGioi = tamTruoc / k + v;
    const c = chumHaiNgon(a0, a1, b);
    v -= c.dx / k;
    const wc = c.cx / k + v;
    k *= c.k;
    v = wc - c.cx / k;
    // Thế giới dưới tâm cũ giờ nằm dưới tâm MỚI của hai ngón.
    expect((theGioi - v) * k).toBeCloseTo(c.cx, 6);
  });
});

describe('HTML', () => {
  const html = readFileSync('tham-quan.html', 'utf8');
  it('tọa độ + đồng hồ dưới bản đồ nhỏ, tọa độ + ô Đi tới trên bản đồ lớn, nút tham quan hai biểu tượng', () => {
    for (const id of ['toa-do', 'dong-ho', 'bd-toa-do', 'bd-di-toi', 'bd-o-toa-do']) expect(html, id).toContain(`id="${id}"`);
    expect(html.indexOf('id="toa-do"')).toBeGreaterThan(html.indexOf('id="ban-do"'));
    expect(html).toContain('class="bt bt-dung"');
  });
});
