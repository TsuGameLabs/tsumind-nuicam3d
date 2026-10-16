/** Đợt 4, Phase D6: bộ phát hiện vi phạm - kịch bản tổng hợp trên đường THẬT của xã; nghiệm thu báo nhầm < 2%. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { chuanBiDuong, taoChiMucDuong, type DuongRong } from '../mat-duong';
import { TOC_DO_MAC_DINH, taoBoPhatHien, type MauVao } from '../vi-pham';

const THO: DuongRong[] = JSON.parse(readFileSync('public/data/duong.json', 'utf8')).duong;
const DUONG = chuanBiDuong(THO, new Set());
const CM = taoChiMucDuong(DUONG);

/** Chạy dọc polyline (đi theo thứ tự điểm), lệch ngang `lech` m (dương = bên phải theo chiều đi), tốc độ v m/s, 10 Hz, tối đa `dai` m. */
const docDuong = (d: DuongRong, lech: number, v: number, dai = 300, nguoc = false): MauVao[] => {
  const p = nguoc ? [...d.diem].reverse() : d.diem;
  const ra: MauVao[] = []; let t = 0; let s = 0;
  for (let i = 0; i + 1 < p.length && s < dai; i += 1) {
    const [ax, az] = p[i]; const [bx, bz] = p[i + 1];
    const l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue;
    const fx = (bx - ax) / l; const fz = (bz - az) / l;
    // bên phải theo chiều đi (Z = nam, X = đông): (fx, fz) quay -90 độ trên mặt đất = (-fz, fx)
    for (let k = 0; k < l && s < dai; k += v / 10, s += v / 10, t += 0.1) ra.push({ t, x: ax + fx * k - fz * lech, z: az + fz * k + fx * lech, toc: v, fx, fz, laiXe: true });
  }
  return ra;
};
const chay = (mau: MauVao[]) => { const b = taoBoPhatHien(CM); return mau.flatMap((m) => b.buoc(m)); };
const gioiHan = (d: DuongRong) => d.tocDo ?? TOC_DO_MAC_DINH[d.cap] ?? 40;
const DAI = DUONG.filter((d) => !d.ngoaiXa && d.diem.length >= 2 && ['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service'].includes(d.cap));
const CO_HE = DAI.filter((d) => (d.viaHe ?? 0) > 0);

describe('báo nhầm (nghiệm thu < 2%)', () => {
  it('lái đúng luật dọc mọi đường trong xã, làn phải, 80% tốc độ tối đa', () => {
    let nham = 0; const chiTiet: string[] = [];
    for (const d of DAI) {
      const v = (gioiHan(d) * 0.8) / 3.6;
      const vp = chay(docDuong(d, d.rong / 4, v));
      if (vp.length) { nham += 1; chiTiet.push(`${d.ten ?? d.cap}: ${vp.map((x) => x.loai).join(',')}`); }
    }
    const tiLe = nham / DAI.length;
    expect(DAI.length).toBeGreaterThan(50);
    expect(tiLe, chiTiet.slice(0, 8).join(' | ')).toBeLessThan(0.02);
  });
  it('rẽ vào nhà / cắt ngang qua đường (vuông góc qua vỉa hè), xe đỗ trên hè (đứng yên): không nhắc', () => {
    let nham = 0; let so = 0;
    for (const d of CO_HE) {
      const [ax, az] = d.diem[0]; const [bx, bz] = d.diem[1]; const l = Math.hypot(bx - ax, bz - az) || 1;
      const fx = (bx - ax) / l; const fz = (bz - az) / l; const mx = (ax + bx) / 2; const mz = (az + bz) / 2;
      // Kịch bản "rẽ vào nhà" phải đi ra chỗ KHÔNG có đường khác: điểm cắt nằm trong 25 m của một đường khác (giao lộ) thì quãng
      // 15 m vuông góc có thể chạy dọc hè của đường kia - đó là leo hè THẬT, không phải báo nhầm (đo 16/10: ĐT 945 x đường nhánh).
      if (taoChiMucDuong(DUONG.filter((x) => x !== d)).gan(mx - fz * 8, mz + fx * 8, 25)) continue;
      so += 1;
      const ngang: MauVao[] = []; // từ tim ra ngoài 15 m theo pháp tuyến, 3 m/s
      for (let k = 0, t = 0; k < 15; k += 0.3, t += 0.1) ngang.push({ t, x: mx - fz * k, z: mz + fx * k, toc: 3, fx: -fz, fz: fx, laiXe: true });
      const he = d.rong / 2 + (d.viaHe ?? 0) / 2;
      const do_: MauVao[] = [...Array(80)].map((_, i) => ({ t: i * 0.1, x: mx - fz * he, z: mz + fx * he, toc: 0, fx, fz, laiXe: true }));
      if (chay(ngang).length || chay(do_).length) nham += 1;
    }
    expect(so).toBeGreaterThan(5);
    expect(nham / so).toBeLessThan(0.02);
  });
  it('đi bộ trên vỉa hè: không bao giờ nhắc', () => {
    const d = CO_HE[0];
    expect(chay(docDuong(d, d.rong / 2 + (d.viaHe ?? 0) / 2, 1.4).map((m) => ({ ...m, laiXe: false })))).toEqual([]);
  });
});

describe('bắt đúng', () => {
  it('chạy dọc trên vỉa hè 6 m/s: nhắc leo vỉa hè ở >= 90% đoạn có hè', () => {
    const ds = CO_HE.filter((d) => d.diem.length >= 2).slice(0, 80);
    const trung = ds.filter((d) => chay(docDuong(d, d.rong / 2 + (d.viaHe ?? 0) / 2, 6, 120)).some((v) => v.loai === 'leo-via-he')).length;
    expect(trung / ds.length).toBeGreaterThanOrEqual(0.9);
  });
  it('quá tốc độ (giới hạn + 20 km/h): nhắc, kèm tốc độ + giới hạn', () => {
    const d = DAI.find((x) => x.cap === 'secondary')!;
    const vp = chay(docDuong(d, d.rong / 4, (gioiHan(d) + 20) / 3.6)).filter((v) => v.loai === 'qua-toc-do');
    expect(vp.length).toBeGreaterThan(0);
    expect(vp[0]).toMatchObject({ gioiHan: gioiHan(d) });
    expect(vp.length).toBeLessThanOrEqual(Math.ceil(300 / ((gioiHan(d) + 20) / 3.6) / 20) + 1); // nghỉ 20 s giữa hai lần nhắc
  });
  it('đường một chiều (từ gói thế giới): đi đúng chiều không nhắc, ngược chiều thì nhắc; tốc độ theo gói', () => {
    const goc = DAI.find((x) => x.cap === 'residential' && x.diem.length >= 3)!;
    const d1 = { ...goc, motChieu: true, tocDo: 20 };
    const cm = taoChiMucDuong([d1]);
    const b = (mau: MauVao[]) => { const x = taoBoPhatHien(cm); return mau.flatMap((m) => x.buoc(m)); };
    expect(b(docDuong(d1, 0, 4)).map((v) => v.loai)).toEqual([]);
    expect(b(docDuong(d1, 0, 4, 300, true)).some((v) => v.loai === 'nguoc-chieu')).toBe(true);
    expect(b(docDuong(d1, 0, 9)).some((v) => v.loai === 'qua-toc-do' && v.gioiHan === 20)).toBe(true);
  });
});
