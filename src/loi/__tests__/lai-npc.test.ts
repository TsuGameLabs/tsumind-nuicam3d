import { describe, expect, it } from 'vitest';
import { IDM, buocLechNgang, buocTocNpc, buocXeNpc, giaTocIdm, gocTruot, huongDayCung, nhinTruoc, taoXeNpc } from '../lai-npc';
import { khoangHo, taoTrangThaiNe } from '../ne-vat-can';
import { quyGoc } from '../chuyen-canh';
import type { VatCan } from '../giao-thong';

/**
 * Mô phỏng MỘT xe NPC chạy dọc trục -z (fx 0, fz -1) trên đường rộng 7 m, đúng cách `xe-co.ts` gọi `buocXeNpc`, trong `giay` giây
 * bước `dt`. Đo: xuyên (khoảng hở < -5 cm), khoảng hở nhỏ nhất, số lần gia tốc đổi dấu, số lần dừng <-> chạy, giật lớn nhất, tốc độ
 * quay hướng lớn nhất.
 */
const moPhong = (vatCan: VatCan[], giay: number, dt: number, o: { toc0?: number; rongDuong?: number; xeTruoc?: { z: number; toc: number } } = {}) => {
  const x = taoXeNpc(taoTrangThaiNe(), o.toc0 ?? 6);
  const rongDuong = o.rongDuong ?? 7;
  let quang = 0; let xuyen = false; let minHo = Infinity; let doiDau = 0; let aTruoc = 0; let dungChay = 0; let dungTruoc: boolean | null = null;
  let giatMax = 0; let wMax = 0; let coi = 0; let huongTruoc = Number.NaN;
  const pha = new Set<string>();
  const ds = [...vatCan];
  const truoc = o.xeTruoc ? { x: 1.75, z: o.xeTruoc.z, r: 4.5 * 0.42, la: 'xe' as const, vx: 0, vz: -o.xeTruoc.toc } : null;
  if (truoc) ds.push(truoc);
  for (let t = 0; t < giay; t += dt) {
    if (truoc) truoc.z += truoc.vz * dt;
    const ve = { x: 1.75 + x.ne.lech, z: -quang, fx: 0, fz: -1, rong: 1.8, dai: 4.5, toc: x.toc.v, ma: 1 };
    const a0 = x.toc.a;
    if (buocXeNpc(x, { ve, vatCan: ds, nua: rongDuong / 2 + 1.2, lech: 1.75 + x.ne.lech, tocDeu: 6, huongCung: huongDayCung(ve.x, ve.z, 1.75 + x.ne.lech, ve.z - nhinTruoc(x.toc.v)), dau: false }, dt)) coi += 1;
    pha.add(x.ne.pha);
    quang += x.toc.v * dt;
    giatMax = Math.max(giatMax, Math.abs(x.toc.a - a0) / dt);
    if (Math.abs(x.toc.a) > 0.4) { if (aTruoc && Math.sign(x.toc.a) !== Math.sign(aTruoc)) doiDau += 1; aTruoc = x.toc.a; }
    const dung = Math.abs(x.toc.v) < 0.3;
    if (dungTruoc !== null && dung !== dungTruoc) dungChay += 1;
    dungTruoc = dung;
    if (Number.isFinite(huongTruoc)) wMax = Math.max(wMax, Math.abs(quyGoc(x.huong.x - huongTruoc)) / dt);
    huongTruoc = x.huong.x;
    for (const v of ds) { const h = khoangHo(ve, v); minHo = Math.min(minHo, h); if (h < -0.05) xuyen = true; }
  }
  return { x, quang, xuyen, minHo, doiDau, dungChay, giatMax, wMax, coi, pha };
};

describe('IDM + giới hạn giật', () => {
  it('đường trống: tăng tốc tới tốc độ đều, không vượt', () => {
    const s = { v: 0, a: 0 };
    for (let i = 0; i < 600; i += 1) buocTocNpc(s, giaTocIdm(s.v, 8, null), 1 / 60, null);
    expect(s.v).toBeGreaterThan(7.5);
    expect(s.v).toBeLessThanOrEqual(8.01);
  });
  it('vật đứng yên phía trước: dừng êm cách khoảng S0, không chạm', () => {
    const s = { v: 8, a: 0 }; let z = 0; const vat = 60;
    for (let i = 0; i < 1200; i += 1) { const gap = vat - z; buocTocNpc(s, giaTocIdm(s.v, 8, gap), 1 / 60, gap); z += s.v / 60; }
    expect(s.v).toBeLessThan(0.05);
    expect(vat - z).toBeGreaterThan(IDM.s0 * 0.7);
    expect(vat - z).toBeLessThan(IDM.s0 * 2.5);
  });
  it('vật xuất hiện sát mũi xe: phanh khẩn cấp bỏ qua giới hạn giật', () => {
    const s = { v: 6, a: 0 };
    buocTocNpc(s, giaTocIdm(6, 8, 1.5), 1 / 60, 1.5);
    expect(s.a).toBeLessThanOrEqual(-IDM.phanhGap * 0.85);
  });
  it('xe đi trước cùng chiều: IDM bám theo, không dừng hẳn', () => {
    expect(giaTocIdm(5, 8, 12, 5)).toBeGreaterThan(giaTocIdm(5, 8, 12, 0));
  });
});

describe('lệch ngang lò xo bậc hai + góc trượt', () => {
  it('êm đầu / cuối: vận tốc bắt đầu 0, tới đích không vượt, có trần', () => {
    const s = { lech: 0, vLech: 0 }; let vMax = 0; let vDau = Number.NaN;
    for (let i = 0; i < 400; i += 1) { buocLechNgang(s, -2.4, 1.7, 1 / 60); if (i === 0) vDau = Math.abs(s.vLech); vMax = Math.max(vMax, Math.abs(s.vLech)); expect(s.lech).toBeGreaterThanOrEqual(-2.4 - 1e-9); }
    expect(vDau).toBeLessThan(0.3); // bước tuyến tính cũ: 1,3 m/giây ngay khung đầu
    expect(vMax).toBeLessThanOrEqual(1.7 + 1e-9);
    expect(s.lech).toBe(-2.4);
  });
  it('góc trượt liên tục theo vận tốc dạt, đổi dấu khi lùi, trần 0,35', () => {
    expect(gocTruot(0, 6)).toBe(0);
    expect(gocTruot(0.5, 6)).toBeGreaterThan(0);
    expect(gocTruot(0.5, -2)).toBeLessThan(0);
    expect(Math.abs(gocTruot(5, 0))).toBeLessThanOrEqual(0.35);
  });
});

describe('buocXeNpc - mô phỏng 20 giây (60 khung/giây và 3 khung/giây máy yếu)', () => {
  for (const dt of [1 / 60, 1 / 3]) {
    const ten = dt < 0.1 ? '60 kh/g' : '3 kh/g';
    it(`${ten}: người chơi đứng chắn giữa làn - không xuyên, dừng êm, lách qua, về làn`, () => {
      const r = moPhong([{ x: 1.75, z: -30, r: 0.4, la: 'nguoi-choi' }], 40, dt);
      expect(r.xuyen).toBe(false);
      expect([...r.pha]).toEqual(expect.arrayContaining(['cho', 'lach']));
      expect(r.quang).toBeGreaterThan(40);
      expect(r.doiDau).toBeLessThanOrEqual(8);
      // Bản cũ bẻ cố định 0,22 rad trong MỘT khung khi bắt đầu / thôi lách (~13 rad/giây ở 60 khung/giây).
      expect(r.wMax).toBeLessThan(1.6);
    });
    it(`${ten}: người chơi đứng SÁT MÉP vùng phanh - không dừng / chạy liên tục`, () => {
      // Biên hành lang của `vatChan`: rong / 2 + r + 0,35 = 1,65 m - đứng 1,6 m lệch ngang.
      const r = moPhong([{ x: 1.75 + 1.6, z: -30, r: 0.4, la: 'nguoi-choi' }], 20, dt);
      expect(r.xuyen).toBe(false);
      expect(r.dungChay).toBeLessThanOrEqual(4);
    });
    it(`${ten}: nối đuôi xe đang dừng - dừng êm cách xe trước, không chạm`, () => {
      const r = moPhong([], 20, dt, { xeTruoc: { z: -40, toc: 0 } });
      expect(r.xuyen).toBe(false);
      expect(r.minHo).toBeGreaterThan(0.3);
    });
    it(`${ten}: theo xe chạy chậm phía trước - bám theo, không dừng hẳn, không chạm`, () => {
      const r = moPhong([], 20, dt, { xeTruoc: { z: -25, toc: 3 } });
      expect(r.xuyen).toBe(false);
      expect(r.x.toc.v).toBeGreaterThan(1.5);
    });
  }
  it('60 kh/g: giảm tốc khi gặp vật cản không giật quá giới hạn (trừ phanh khẩn cấp)', () => {
    const r = moPhong([{ x: 1.75, z: -60, r: 0.4, la: 'nguoi-choi' }], 12, 1 / 60);
    expect(r.giatMax).toBeLessThanOrEqual(IDM.giat + 1e-6);
  });
});
