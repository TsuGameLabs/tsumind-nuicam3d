import { describe, expect, it } from 'vitest';
import { caoSan, docCongTrinhTs, dungCauThang, dungCongTrinhTs, loTuCauThang, mauNha, raTheGioi, tamGiacHoa, tinhBac, type CongTrinhTs } from '../dung-cong-trinh';

const dienTich = (ds: ReturnType<typeof tamGiacHoa>) => ds.reduce((a, [p, q, r]) => a + Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2, 0);

describe('Đợt 9 Q13 - hình học thuần công trình tham số', () => {
  it('tam giác hóa đa giác có lỗ (chia dải dọc): diện tích = ngoài - lỗ; đa giác lõm chữ L đúng', () => {
    const vuong: Array<[number, number]> = [[0, 0], [10, 0], [10, 10], [0, 10]];
    expect(dienTich(tamGiacHoa(vuong))).toBeCloseTo(100);
    expect(dienTich(tamGiacHoa(vuong, [[[2, 2], [4, 2], [4, 5], [2, 5]], [[6, 6], [8, 6], [8, 8], [6, 8]]]))).toBeCloseTo(100 - 6 - 4);
    expect(dienTich(tamGiacHoa([[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]]))).toBeCloseTo(64);
  });
  it('bậc cầu thang theo 2h + b = 600-630 mm, cổ bậc <= 19 cm', () => {
    for (const H of [2.8, 3.2, 3.4, 3.6, 4.2]) {
      const b = tinhBac(H);
      expect(b.h).toBeLessThanOrEqual(0.19 + 1e-9);
      expect(b.n * b.h).toBeCloseTo(H);
      expect(b.hop).toBe(true);
    }
    expect(tinhBac(3.4).n).toBe(18);
  });
  it('cầu thang thẳng / L / U / xoắn / dốc: bậc cao dần tới đúng chiều cao tầng; lỗ thông tầng tự khoét ở sàn trên', () => {
    for (const k of ['thang', 'L', 'U', 'xoan'] as const) {
      const t = dungCauThang({ kieu: k, tuTang: 0, x: 0, z: 0, huong: 0, rong: 1.2 }, 3.4);
      const cao = Math.max(...t.khoi.filter((x) => x.rx > 0.1 || k !== 'xoan').map((x) => x.y1));
      expect(cao, k).toBeCloseTo(3.4);
      expect(t.hop).toHaveLength(4);
    }
    const doc = dungCauThang({ kieu: 'doc', tuTang: 0, x: 0, z: 0, huong: 0, rong: 1.5 }, 1);
    expect(doc.doc).toHaveLength(1);
    expect(doc.doc[0][2][1]).toBe(1);
    const nha = mauNha({ rong: 5, sau: 16, soTang: 3, mai: 'doc-2' });
    expect(nha.cauThang).toHaveLength(2);
    const lo = loTuCauThang(nha);
    expect(lo.map((l) => l.tang)).toEqual([1, 2]);
  });
  it('dựng nhà 3 tầng: có hình + vật cản, KHÔNG cảnh báo; sàn tầng 2 có lỗ cầu thang (ít diện tích hơn sàn trệt)', () => {
    const nha = mauNha({ rong: 5, sau: 16, soTang: 3, mai: 'doc-4', thang: 'U' });
    const h = dungCongTrinhTs(nha);
    expect(h.vt.length).toBeGreaterThan(1000);
    expect(h.mau.length).toBe(h.vt.length);
    expect(h.vc.length).toBeGreaterThan(0);
    expect(h.canhBao).toEqual([]);
    const tren = (y: number) => { let a = 0; for (let i = 0; i < h.vt.length; i += 9) if ([1, 4, 7].every((k) => Math.abs(h.vt[i + k] - y) < 1e-6)) a += Math.abs((h.vt[i + 3] - h.vt[i]) * (h.vt[i + 8] - h.vt[i + 2]) - (h.vt[i + 6] - h.vt[i]) * (h.vt[i + 5] - h.vt[i + 2])) / 2; return a; };
    expect(tren(caoSan(nha, 0))).toBeGreaterThan(tren(caoSan(nha, 1)) + 1);
    // Mái dốc: cao nhất = đỉnh tường + chiều cao mái.
    const ys = h.vt.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(caoSan(nha, 3) - 0.15 + nha.mai.cao);
  });
  it('tường có cửa: mặt ngoài quay RA NGOÀI (pháp tuyến hướng xa tâm nhà)', () => {
    const ct: CongTrinhTs = { tang: [{ cao: 3 }], vien: [[-3, -3], [3, -3], [3, 3], [-3, 3]], cua: [{ canh: 0, tang: 0, u: 2, rong: 1, cao: 2, kieu: 'cua-di' }], mai: { kieu: 'bang', cao: 0.5 } };
    const h = dungCongTrinhTs(ct);
    let ra = 0; let vao = 0;
    for (let i = 0; i < h.vt.length; i += 9) {
      const p = [0, 1, 2].map((k) => h.vt[i + k]); const q = [3, 4, 5].map((k) => h.vt[i + k]); const r = [6, 7, 8].map((k) => h.vt[i + k]);
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const tam = [(p[0] + q[0] + r[0]) / 3, (p[2] + q[2] + r[2]) / 3];
      // Chỉ xét mặt đứng nằm đúng trên mặt ngoài tường trước (z = -3.1).
      if (Math.abs(n[1]) > 1e-6 || Math.abs(tam[1] + 3.1) > 1e-6) continue;
      if (n[2] < 0) ra += 1; else vao += 1;
    }
    expect(ra).toBeGreaterThan(0);
    expect(vao).toBe(0);
    expect(h.canhBao).toEqual([]);
  });
  it('cảnh báo: cửa không vừa, cầu thang lòi ra ngoài, lỗ vượt mặt bằng, thiếu tầng trên', () => {
    const ct: CongTrinhTs = {
      tang: [{ cao: 3 }, { cao: 3 }], vien: [[-3, -3], [3, -3], [3, 3], [-3, 3]], mai: { kieu: 'bang', cao: 0.5 },
      cua: [{ canh: 0, tang: 0, u: 5.95, rong: 1, cao: 2, kieu: 'cua-di' }],
      cauThang: [{ kieu: 'thang', tuTang: 0, x: 2.5, z: 0, huong: -Math.PI / 2, rong: 1 }, { kieu: 'thang', tuTang: 1, x: 0, z: 0, huong: 0, rong: 1 }],
      lo: [{ tang: 1, hinh: 'chu-nhat', x: 2.8, z: 0, rong: 2, sau: 1 }],
    };
    const cb = dungCongTrinhTs(ct).canhBao.join(' | ');
    expect(cb).toMatch(/Cửa ở cạnh 1/);
    expect(cb).toMatch(/lòi ra ngoài/);
    expect(cb).toMatch(/Lỗ sàn tầng 2/);
    expect(cb).toMatch(/không có tầng trên/);
  });
  it('hệ riêng -> thế giới: mặt trước (-z) quay theo hướng (-sin h, -cos h); kiểm lược đồ từ mạng', () => {
    const [x, , z] = raTheGioi([0, 0, -10], 100, 0, 200, Math.PI / 2);
    expect(x).toBeCloseTo(100 - 10); expect(z).toBeCloseTo(200);
    const nha = mauNha({ rong: 6, sau: 12, soTang: 2, mai: 'bang', mau: { tuong: '#ffcc00' } });
    expect(docCongTrinhTs(JSON.parse(JSON.stringify(nha)))).toEqual(nha);
    expect(docCongTrinhTs({ ...nha, tang: [] })).toBeNull();
    expect(docCongTrinhTs({ ...nha, cua: [{ canh: 99, tang: 0, u: 0, rong: 1, cao: 1, kieu: 'cua-di' }] })?.cua).toEqual([]);
  });
});

describe('Đợt 9 Q13 - thao tác cong-trinh-ts trong gói thế giới', async () => {
  const { diTruPatch, apPatch } = await import('../the-gioi-patch');
  const { themCongTrinhTs, xoaDoiTuong } = await import('../../studio/trinh-sua');
  it('thêm (ctts-N) -> kiểm gói -> áp; lược đồ hỏng bị loại; xóa = bỏ thao tác', () => {
    const r = themCongTrinhTs([], 10, 20, 0, mauNha({ rong: 5, sau: 12, soTang: 2, mai: 'bang' }), { rong: 5, sau: 12, soTang: 2 });
    expect(r.id).toBe('ctts-1');
    const p = diTruPatch({ v: 1, o: { '0_0': [...r.ds, { loai: 'cong-trinh-ts', id: 'ctts-9', x: 0, z: 0, huong: 0, ts: { tang: [], vien: [], mai: { kieu: 'bang', cao: 1 } } }] } })!;
    expect(p.hong).toBe(1);
    const kq = apPatch(p.patch, [], []);
    expect(kq.congTrinhTs).toHaveLength(1);
    expect(kq.congTrinhTs[0]).toMatchObject({ x: 10, z: 20, mau: { rong: 5, sau: 12, soTang: 2 } });
    expect(xoaDoiTuong(r.ds, 'ctts-1')).toEqual([]);
  });
});
