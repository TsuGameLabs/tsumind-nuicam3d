import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catTheoO, dienTichDaGiac, latMatLen, tamGiacHoa, type Diem } from '../tam-giac';
import { caoCoMatBang, hamCaoMat, luoiMatBang, NANG_MAC_DINH, VAT_LIEU_MB, type MatBang } from '../mat-bang';
import {
  catNetDut, cungBaDiem, gopVachTheoO, hinhVachKe, KIEU_VK, luoiVachKe, MUI_TEN_VK, NANG_VK, SO_DIEM_VK, soODo, trungHinhVk, type VachKeMat,
} from '../vach-ke-mat';
import { apPatch, diTruPatch, khoaO, type ThaoTac } from '../the-gioi-patch';

const doc = (x: number, z: number) => 10 + x * 0.1 + Math.sin(z * 0.2);
const dienTichTg = (tg: Diem[]) => { let s = 0; for (let i = 0; i < tg.length; i += 3) s += dienTichDaGiac([tg[i], tg[i + 1], tg[i + 2]]); return s; };
const tgCua = (vt: number[]): Diem[] => { const r: Diem[] = []; for (let i = 0; i < vt.length; i += 3) r.push([vt[i], vt[i + 2]]); return r; };
/** Thành phần y pháp tuyến của từng tam giác. */
const phapY = (vt: number[], tu = 0, den = vt.length / 9) => {
  const r: number[] = [];
  for (let t = tu; t < den; t += 1) { const i = t * 9; r.push((vt[i + 5] - vt[i + 2]) * (vt[i + 6] - vt[i]) - (vt[i + 3] - vt[i]) * (vt[i + 8] - vt[i + 2])); }
  return r;
};

describe('ST4 tam giác hóa + cắt ô', () => {
  it('vuông -> 2 tam giác; chữ L lõm -> n - 2 tam giác, tổng diện tích đúng, cả hai chiều đỉnh', () => {
    expect(tamGiacHoa([[0, 0], [1, 0], [1, 1], [0, 1]])).toHaveLength(6);
    const L: Diem[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]];
    for (const v of [L, [...L].reverse()]) {
      const t = tamGiacHoa(v);
      expect(t.length / 3).toBe(4);
      expect(dienTichTg(t.map((i) => v[i]))).toBeCloseTo(64, 6);
    }
  });
  it('cắt đa giác lõm theo ô giữ đúng phần diện tích trong ô; ngoài ô -> rỗng', () => {
    const L: Diem[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]];
    expect(dienTichDaGiac(catTheoO(L, 0, 0, 5, 5))).toBeCloseTo(5 * 4 + 4 * 1, 6);
    expect(catTheoO(L, 20, 20, 25, 25)).toEqual([]);
  });
  it('latMatLen đảo tam giác úp để mặt trước hướng lên', () => {
    const vt = [0, 0, 0, 1, 0, 0, 0, 0, 1];
    expect(phapY(vt)[0]).toBeLessThan(0);
    latMatLen(vt);
    expect(phapY(vt)[0]).toBeGreaterThan(0);
  });
});

const san: MatBang = { vong: [[0, 0], [30, 0], [30, 20], [10, 20], [10, 40], [0, 40]], vl: 'nhua' };

describe('ST4 mặt bằng', () => {
  it('bám địa hình: phủ ĐÚNG diện tích (lưới cắt ô), mọi đỉnh = địa hình + nâng mặc định, mặt hướng lên', () => {
    const l = luoiMatBang(san, doc);
    expect(l.soTgMat).toBe(l.vt.length / 9);
    expect(dienTichTg(tgCua(l.vt))).toBeCloseTo(30 * 20 + 10 * 20, 3);
    for (let i = 0; i < l.vt.length; i += 3) expect(l.vt[i + 1]).toBeCloseTo(doc(l.vt[i], l.vt[i + 2]) + NANG_MAC_DINH, 6);
    expect(Math.min(...phapY(l.vt))).toBeGreaterThan(0);
    expect(l.mau.length).toBe(l.vt.length);
  });
  it('mặt phẳng có độ dốc: tâm = mức đặt, thấp dần theo hướng nước chảy', () => {
    const mb: MatBang = { vong: [[0, 0], [20, 0], [20, 20], [0, 20]], vl: 'be-tong', muc: 50, doc: 2, huongDoc: 0 };
    const y = hamCaoMat(mb, doc);
    expect(y(10, 10)).toBeCloseTo(50, 6);
    expect(y(20, 10)).toBeCloseTo(50 - 0.2, 6); // 10 m * 2 %
    expect(y(0, 10)).toBeGreaterThan(y(20, 10));
    const l = luoiMatBang(mb, doc);
    expect(l.soTgMat).toBe(2); // phẳng -> không chia lưới
  });
  it('bó vỉa thêm hình sau tam giác mặt, đỉnh bó vỉa cao hơn mặt đúng chiều cao', () => {
    const co = luoiMatBang({ ...san, boVia: 0.15 }, doc);
    const khong = luoiMatBang(san, doc);
    expect(co.soTgMat).toBe(khong.soTgMat);
    expect(co.vt.length).toBeGreaterThan(khong.vt.length);
    let maxLech = 0;
    for (let i = co.soTgMat * 9; i < co.vt.length; i += 3) maxLech = Math.max(maxLech, co.vt[i + 1] - doc(co.vt[i], co.vt[i + 2]));
    expect(maxLech).toBeCloseTo(NANG_MAC_DINH + 0.15, 1);
  });
  it('caoCoMatBang: trong mặt bằng -> cao độ mặt (cái vẽ sau thắng); ngoài -> địa hình', () => {
    const a: MatBang = { vong: [[0, 0], [10, 0], [10, 10], [0, 10]], vl: 'cat', muc: 30 };
    const b: MatBang = { vong: [[5, 5], [15, 5], [15, 15], [5, 15]], vl: 'soi', muc: 31 };
    const f = caoCoMatBang([a, b], doc);
    expect(f(2, 2)).toBe(30);
    expect(f(7, 7)).toBe(31);
    expect(f(50, 50)).toBe(doc(50, 50));
  });
  it('mọi vật liệu dựng được', () => { for (const vl of VAT_LIEU_MB) expect(luoiMatBang({ ...san, vl }, doc).vt.length).toBeGreaterThan(0); });
});

const finite = (a: number[]) => a.every(Number.isFinite);

describe('ST4 vạch kẻ', () => {
  const mau2: Diem[] = [[0, 0], [25, 0]];
  const mau3: Diem[] = [[0, 0], [10, 5], [20, 0]];
  const mauDao: Diem[] = [[0, 0], [12, 0], [6, 8]];
  const diemCho = (k: (typeof KIEU_VK)[number]): Diem[] => (k === 'dao' ? mauDao : SO_DIEM_VK[k] === 3 ? mau3 : k === 'net' ? [[0, 0], [10, 0], [10, 10]] : mau2);

  it('MỌI kiểu dựng ra tam giác hữu hạn; thiếu điểm -> rỗng', () => {
    for (const k of KIEU_VK) {
      const h = hinhVachKe({ kieu: k, diem: diemCho(k) });
      expect(h.dinh.length, k).toBeGreaterThan(0);
      expect(h.dinh.length % 9, k).toBe(0);
      expect(h.mau.length, k).toBe(h.dinh.length);
      expect(finite(h.dinh), k).toBe(true);
      expect(hinhVachKe({ kieu: k, diem: [[0, 0]] }).dinh, k).toEqual([]);
    }
    for (const m of MUI_TEN_VK) expect(hinhVachKe({ kieu: 'mui-ten', diem: mau2, muiTen: m }).dinh.length, m).toBeGreaterThan(0);
  });
  it('dãy ô đỗ: số ô theo góc; ô xếp bên TRÁI hướng bấm (trái của hướng +x là -z)', () => {
    expect(soODo(25, 90, 5, 2.5)).toBe(10);
    expect(soODo(25, 60, 5, 2.5)).toBe(7);
    expect(soODo(25, 45, 5, 2.5)).toBe(6);
    expect(soODo(1, 90, 5, 2.5)).toBe(1);
    const h = hinhVachKe({ kieu: 'o-do', diem: mau2 });
    let maxZ = -Infinity; let minZ = Infinity;
    for (let i = 0; i < h.dinh.length; i += 3) { maxZ = Math.max(maxZ, h.dinh[i + 1]); minZ = Math.min(minZ, h.dinh[i + 1]); }
    expect(maxZ).toBeLessThan(0.2);
    expect(minZ).toBeCloseTo(-5 - 0.075, 3); // vạch đáy ô (rộng 0,15 m) ở sâu 5 m
    // Ô 60 độ nhiều hình khác 90 độ
    expect(hinhVachKe({ kieu: 'o-do', diem: mau2, goc: 60 }).dinh).not.toEqual(h.dinh);
  });
  it('vạch người đi bộ: vạch 0,5 m cách 0,5 m dọc hướng người đi', () => {
    const h = hinhVachKe({ kieu: 'nguoi-di-bo', diem: [[0, 0], [8, 0]] });
    const xs = new Set<number>(); for (let i = 0; i < h.dinh.length; i += 3) xs.add(Math.round(h.dinh[i] * 100) / 100);
    expect([...xs].sort((a, b) => a - b)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5]); // 8 vạch
  });
  it('nét đứt 3 / 5 m; cung đi qua điểm giữa', () => {
    expect(catNetDut([[0, 0], [16, 0]], 3, 5).map(([a, b]) => [a[0], b[0]])).toEqual([[0, 3], [8, 11]]);
    expect(catNetDut([[0, 0], [2, 0], [2, 4]], 3, 5).length).toBe(2); // vạch đầu gãy qua góc thành 2 mẩu
    const c = cungBaDiem([0, 0], [10, 5], [20, 0]);
    expect(c[0]).toEqual([0, 0]);
    expect(Math.hypot(c[c.length - 1][0] - 20, c[c.length - 1][1])).toBeLessThan(1e-6);
    expect(Math.min(...c.map((p) => Math.hypot(p[0] - 10, p[1] - 5)))).toBeLessThan(0.6);
    expect(cungBaDiem([0, 0], [5, 0], [10, 0])).toEqual([[0, 0], [10, 0]]);
  });
  it('đoạn dài tách <= 2 m để bám mặt; lưới nằm trên mặt + nâng, hướng lên', () => {
    const l = luoiVachKe([{ kieu: 'vach-dung', diem: [[0, 0], [20, 0]] }], doc);
    for (let i = 0; i < l.vt.length; i += 9) expect(Math.abs(l.vt[i + 3] - l.vt[i]) + Math.abs(l.vt[i + 6] - l.vt[i])).toBeLessThan(4.6);
    for (let i = 0; i < l.vt.length; i += 3) expect(l.vt[i + 1]).toBeCloseTo(doc(l.vt[i], l.vt[i + 2]) + NANG_VK, 6);
    expect(Math.min(...phapY(l.vt))).toBeGreaterThan(0);
  });
  it('gộp theo ô 256 m: hai vạch cùng ô = một lưới, khác ô = hai', () => {
    const ds: VachKeMat[] = [{ kieu: 'vach-dung', diem: [[1, 1], [5, 1]] }, { kieu: 'chu', diem: [[10, 10], [10, 0]] }, { kieu: 'vach-dung', diem: [[300, 1], [305, 1]] }];
    const m = gopVachTheoO(ds, doc, khoaO);
    expect([...m.keys()].sort()).toEqual(['0_0', '1_0']);
  });
  it('trúng hình: bấm lên vạch dừng -> có, xa -> không', () => {
    const v: VachKeMat = { kieu: 'vach-dung', diem: [[0, 0], [6, 0]] };
    expect(trungHinhVk(v, 3, 0.1)).toBe(true);
    expect(trungHinhVk(v, 3, 3)).toBe(false);
  });
});

describe('ST4 patch mat-bang / vach-ke', () => {
  const op = (t: Record<string, unknown>) => diTruPatch([t])!;
  it('chuẩn hóa: giữ trường hợp lệ, kẹp số, bỏ trường sai; kiểu lạ / thiếu điểm -> hỏng', () => {
    const a = op({ loai: 'mat-bang', id: 'mb-1', vong: [[0, 0], [10, 0], [10, 10]], vl: 'gach', boVia: 9, doc: 3, huongDoc: 1.2, rac: 1 });
    expect(a.hong).toBe(0);
    const t = Object.values(a.patch.o)[0][0];
    expect(t).toEqual({ loai: 'mat-bang', id: 'mb-1', vong: [[0, 0], [10, 0], [10, 10]], vl: 'gach', boVia: 0.4, doc: 3, huongDoc: 1.2 });
    expect(op({ loai: 'mat-bang', id: 'mb-2', vong: [[0, 0], [1, 0]], vl: 'gach' }).hong).toBe(1);
    expect(op({ loai: 'mat-bang', id: 'mb-3', vong: [[0, 0], [1, 0], [1, 1]], vl: 'kim-cuong' }).hong).toBe(1);
    expect(op({ loai: 'vach-ke', id: 'vk-1', kieu: 'o-do', diem: [[0, 0], [1, 0], [2, 0]] }).hong).toBe(1); // ô đỗ đúng 2 điểm
    expect(op({ loai: 'vach-ke', id: 'vk-2', kieu: 'la', diem: [[0, 0], [1, 0]] }).hong).toBe(1);
    const b = op({ loai: 'vach-ke', id: 'vk-3', kieu: 'o-do', diem: [[300, 0], [320, 0]], goc: 60, mau: 'tim', net: 'dut', dai: 99 });
    expect(Object.keys(b.patch.o)).toEqual(['1_0']);
    expect(Object.values(b.patch.o)[0][0]).toEqual({ loai: 'vach-ke', id: 'vk-3', kieu: 'o-do', diem: [[300, 0], [320, 0]], goc: 60, net: 'dut', dai: 20 });
  });
  it('apPatch gom vào matBang / vachKe - KHÔNG rơi vào vung (bộ dựng vùng của trò chơi không nhận kiểu lạ); ẩn thì bỏ', () => {
    const ds: ThaoTac[] = [
      { loai: 'mat-bang', id: 'mb-1', vong: [[0, 0], [10, 0], [10, 10]], vl: 'nhua' },
      { loai: 'vach-ke', id: 'vk-1', kieu: 'vach-dung', diem: [[0, 0], [5, 0]] },
      { loai: 'vach-ke', id: 'vk-2', kieu: 'chu', diem: [[0, 0], [0, 5]], chu: 'BUS' },
      { loai: 'an', id: 'vk-2' },
    ];
    const kq = apPatch({ v: 1, o: { '0_0': ds } }, [], []);
    expect(kq.vung).toEqual([]);
    expect(kq.matBang.map((t) => t.id)).toEqual(['mb-1']);
    expect(kq.vachKe.map((t) => t.id)).toEqual(['vk-1']);
  });
  it('trò chơi chưa dựng (ST4g): dung-the-gioi chưa đọc matBang / vachKe; studio dựng bằng đúng hàm thuần', () => {
    const goc = resolve(__dirname, '../../..');
    const st = readFileSync(resolve(goc, 'src/studio/dung-3d.ts'), 'utf8');
    for (const h of ['luoiMatBang', 'gopVachTheoO', 'caoCoMatBang']) expect(st).toContain(h);
  });
});
