// LO-0130: mặt đường chia ô, dựng dần quanh người chơi - phải cho cùng kết quả với cách dựng cả xã một lượt.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { dungHinhDuong, type DuongVao } from '../hinh-duong';
import { chuanBiDuong } from '../mat-duong';
import { chiaMatDi } from '../o-mat-di';
import { taoVatLy } from '../vat-ly';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const duong = chuanBiDuong((JSON.parse(readFileSync('public/data/duong.json', 'utf8')) as { duong: DuongVao[] }).duong, new Set());
const v = dungHinhDuong(duong, (x, z) => caoTai(d, x, z)).mat.vt;
const cap = async (x: number, z: number) => {
  const mot = async () => taoVatLy(d, { x, z, cao: caoTai(d, x, z) });
  const [a, b] = [await mot(), await mot()];
  a.themLuoi(new Float32Array(v), Uint32Array.from({ length: v.length / 3 }, (_, i) => i), null, true);
  b.themMatDi(v);
  return { goc: a, o: b };
};
/** Điểm giữa các đoạn đường thật. */
const diem = duong.flatMap((x) => x.diem.slice(1).map((q, i) => { const p = x.diem[i]; return { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, dx: q[0] - p[0], dz: q[1] - p[1] }; }))
  .filter((p) => Math.hypot(p.dx, p.dz) > 1);

describe('LO-0130 - mặt đi chia ô', () => {
  it('đủ mọi tam giác, mỗi mảnh dựng đúng một lần; tam giác thò sang ô bên vẫn có', () => {
    const o = chiaMatDi(v);
    let so = 0;
    const them = (m: Float32Array) => { so += m.length; };
    expect(o.dungTrong(-1e6, -1e6, 1e6, 1e6, them, 1)).toBe(1);
    o.dungTrong(-1e6, -1e6, 1e6, 1e6, them);
    expect(so).toBe(v.length);
    expect(o.soCho()).toBe(0);
    expect(o.dungTrong(-1e6, -1e6, 1e6, 1e6, them)).toBe(0);
    // Hai ô 10 m; tam giác dài có tâm ở ô đầu nhưng chạm ô thứ ba.
    const dai = chiaMatDi([0, 0, 0, 0, 0, 1, 25, 0, 0, 29, 0, 0, 29, 0, 1, 28, 0, 0], 10);
    let cham = 0;
    dai.dungTrong(21, 0, 24, 1, (m) => { cham += m.length / 9; });
    expect(cham).toBe(2);
    expect(chiaMatDi([]).dungTrong(0, 0, 1, 1, () => undefined)).toBe(0);
  });
  it('mặt trên cùng và tia tường bằng cách dựng một lượt ở 400 điểm đường, mà chỉ dựng phần cần', async () => {
    const { goc, o } = await cap(diem[0].x, diem[0].z);
    goc.buoc(1 / 60, { x: 0, z: 0 }, false, false); o.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(o.soMatDi().dung).toBeLessThan(o.soMatDi().tong / 4);
    for (let k = 0; k < 400; k += 1) {
      const p = diem[(k * 7919) % diem.length];
      const y = caoTai(d, p.x, p.z) + 20;
      expect(o.matDuoi(p.x, p.z, y)).toBeCloseTo(goc.matDuoi(p.x, p.z, y), 3);
      const L = Math.hypot(p.dx, p.dz);
      const [tu, huong] = [{ x: p.x, y: y - 19.9, z: p.z }, { x: -p.dz / L, y: 0, z: p.dx / L }];
      const [ta, tb] = [goc.tiaTuongTinh(tu, huong, 12), o.tiaTuongTinh(tu, huong, 12)];
      if (ta === null) expect(tb).toBeNull(); else expect(tb).toBeCloseTo(ta, 3);
    }
  }, 120000);
  it('chạy xe dọc đường thật qua nhiều ranh ô: cùng quỹ đạo, không nảy', async () => {
    const dai = [...duong].sort((a, b) => b.diem.length - a.diem.length)[0].diem;
    const { goc, o } = await cap(dai[0][0], dai[0][1]);
    // Một bước trước để bộ dò của bản gốc thấy mặt đường (không thì bị đặt kẹt dưới mặt).
    for (const w of [goc, o]) { w.buoc(1 / 60, { x: 0, z: 0 }, false, false); w.dichChuyen(dai[0][0], caoTai(d, dai[0][0], dai[0][1]), dai[0][1]); }
    let [i, troi, cao, nay, nayGoc] = [1, 0, 0, 0, 0];
    let [dau, cu, cuGoc] = [NaN, NaN, NaN];
    for (let k = 0; k < 3600 && i < dai.length; k += 1) {
      const p = goc.viTri();
      const [dx, dz] = [dai[i][0] - p.x, dai[i][1] - p.z];
      const L = Math.hypot(dx, dz);
      if (L < 1.5) { i += 1; continue; }
      for (const w of [goc, o]) w.buocVanToc(1 / 60, (dx / L) * 14, (dz / L) * 14);
      const [q, g] = [o.viTri(), goc.viTri()];
      const ngang = Math.hypot(q.x - g.x, q.z - g.z);
      // Một giây đầu hai bản rơi xuống mặt đường lệch nhịp nhau (bản gốc khựng một bước): lấy làm mốc, chỉ xét độ TRÔI về sau.
      if (k === 60) dau = ngang;
      if (k > 60) {
        troi = Math.max(troi, Math.abs(ngang - dau));
        cao = Math.max(cao, Math.abs(q.y - g.y));
        nay = Math.max(nay, Math.abs(o.chan() - cu));
        nayGoc = Math.max(nayGoc, Math.abs(goc.chan() - cuGoc));
      }
      cu = o.chan(); cuGoc = goc.chan();
    }
    expect(o.soMatDi().dung).toBeGreaterThan(8);
    expect(troi).toBeLessThan(0.05);
    expect(cao).toBeLessThan(0.12);
    expect(nay).toBeLessThan(nayGoc + 0.02);
  }, 120000);
});
