import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BAC_DI_DUOC, boTriThang, chuanHoaCauThang, khopSoDoan, luoiCauThang, soBacDoan, VL_THANG, type CauThang } from '../cau-thang';
import { caoCoNenMong, chuanHoaNenMong, KIEU_NM, luoiNenMong, mucSan, NANG_NM, SAN_NM, VL_COT, viTriCot, type NenMong } from '../nen-mong';
import { canhO, chuanHoaCoRai, gopCoTheoO, sinhCoRai, taoCamTai, TOI_DA_CO, type CoRai } from '../co-rai';
import { apPatch, diTruPatch, khoaO, type ThaoTac } from '../the-gioi-patch';
import { veHop } from '../khoi-hop';

const phang = () => 10;
const docX = (x: number) => 10 + x * 0.5; // dốc 50 % theo +x
const hopLe = (vt: number[]) => vt.length > 0 && vt.length % 9 === 0 && vt.every(Number.isFinite);

describe('ST5 khối hộp', () => {
  it('hộp 12 tam giác, mọi mặt quay ra ngoài tâm', () => {
    const vt: number[] = []; const mau: number[] = [];
    veHop(vt, mau, { x: 1, y: 2, z: 3, hx: 1, hy: 0.5, hz: 2, goc: 0.7 }, [1, 1, 1]);
    expect(vt.length / 9).toBe(12);
    for (let i = 0; i < vt.length; i += 9) {
      const a = vt.slice(i, i + 3); const b = vt.slice(i + 3, i + 6); const c = vt.slice(i + 6, i + 9);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const g = [(a[0] + b[0] + c[0]) / 3 - 1, (a[1] + b[1] + c[1]) / 3 - 2, (a[2] + b[2] + c[2]) / 3 - 3];
      expect(n[0] * g[0] + n[1] * g[1] + n[2] * g[2]).toBeGreaterThan(0);
    }
  });
});

describe('ST5 cầu thang', () => {
  it('số bậc = đủ lên hết chênh, không quá số bậc vừa đoạn; bậc trải đều phần không phải chiếu nghỉ', () => {
    expect(soBacDoan(10, { caoBac: 0.15, sauBac: 0.3, nghi: 0 }, 3)).toMatchObject({ soBac: 20, sauThuc: 0.5 }); // dốc thoải: bậc dài thưa
    expect(soBacDoan(3, { caoBac: 0.15, sauBac: 0.3, nghi: 0 }, 6).soBac).toBe(10); // quá dốc: hết chỗ
    expect(soBacDoan(10, { caoBac: 0.15, sauBac: 0.3, nghi: 2 }, 3).sauThuc).toBeCloseTo(0.4, 6);
    expect(soBacDoan(10, { caoBac: 0.15, sauBac: 0.3, nghi: 0 }, -1.5).caoThuc).toBeCloseTo(-1.5, 6);
  });
  it('theo địa hình dốc: cuối thang khớp đất (lệch < một bậc), mỗi bậc tăng đúng cao bậc', () => {
    const ct: CauThang = { diem: [[0, 0], [10, 0]], rong: 2, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] };
    const bt = boTriThang(ct, docX);
    expect(Math.abs(bt.lech)).toBeLessThan(0.15);
    const bac = bt.mat.filter((m) => m.loai === 'bac');
    expect(bac.length).toBe(bt.tongBac);
    for (let i = 1; i < bac.length; i += 1) expect(bac[i].y - bac[i - 1].y).toBeCloseTo(0.15, 6);
  });
  it('quá dốc -> báo lệch; chênh cao đặt tay thay địa hình; nhiều đoạn có ô đệm ở góc + chiếu nghỉ', () => {
    expect(boTriThang({ diem: [[0, 0], [2, 0]], rong: 1, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] }, docX).lech).toBeLessThan(-0.05);
    const tay = boTriThang({ diem: [[0, 0], [10, 0]], rong: 1, doan: [{ caoBac: 0.2, sauBac: 0.3, nghi: 0, chenh: 2 }] }, phang);
    expect(tay.tongBac).toBe(10);
    const nhieu = boTriThang({ diem: [[0, 0], [5, 0], [5, 5]], rong: 1.5, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 1 }, { caoBac: 0.15, sauBac: 0.3, nghi: 0 }] }, (x, z) => 10 + (x + z) * 0.2);
    expect(nhieu.mat.filter((m) => m.loai === 'dem')).toHaveLength(1);
    expect(nhieu.mat.filter((m) => m.loai === 'nghi').length).toBeGreaterThanOrEqual(1);
  });
  it('lưới hữu hạn mọi vật liệu; hộp va chạm mỗi mặt bước, mặt trên = cao độ bậc; lan can thêm hộp chắn', () => {
    const ct: CauThang = { diem: [[0, 0], [6, 0], [6, 6]], rong: 2, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 1 }, { caoBac: 0.18, sauBac: 0.4, nghi: 0 }] };
    for (const vl of VL_THANG) expect(hopLe(luoiCauThang({ ...ct, vl }, docX).vt)).toBe(true);
    const l = luoiCauThang({ ...ct, lanCan: true }, docX);
    const bt = boTriThang(ct, docX);
    expect(l.hop).toHaveLength(bt.mat.length);
    l.hop.forEach((h, i) => expect(h.y + h.hy).toBeCloseTo(bt.mat[i].y, 6));
    expect(l.hopLanCan.length).toBeGreaterThan(4);
    expect(luoiCauThang(ct, docX).hopLanCan).toHaveLength(0);
    expect(l.mau.length).toBe(l.vt.length);
  });
  it('chuẩn hóa: kẹp số, đoạn thiếu chép đoạn cuối, thừa cắt; thiếu bề rộng / 1 điểm -> hỏng; khopSoDoan', () => {
    const c = chuanHoaCauThang({ rong: 50, doan: [{ caoBac: 1, sauBac: 0.01, nghi: -3, chenh: 99 }], vl: 'go', lanCan: true, la: 1 }, [[0, 0], [5, 0], [5, 5]])!;
    expect(c.rong).toBe(10);
    expect(c.doan).toHaveLength(2);
    expect(c.doan[0]).toEqual({ caoBac: 0.3, sauBac: 0.2, nghi: 0, chenh: 30 });
    expect(c.doan[1]).toEqual(c.doan[0]);
    expect(c.vl).toBe('go');
    expect(chuanHoaCauThang({ doan: [] }, [[0, 0], [1, 0]])).toBeNull();
    expect(chuanHoaCauThang({ rong: 2 }, [[0, 0]])).toBeNull();
    expect(khopSoDoan([{ caoBac: 0.2, sauBac: 0.3, nghi: 0 }], 4)).toHaveLength(3);
    expect(BAC_DI_DUOC).toBeGreaterThanOrEqual(0.3);
  });
});

const vuong: NenMong = { vong: [[0, 0], [12, 0], [12, 8], [0, 8]], kieu: 'gach', san: 'gach-men' };

describe('ST5 nền móng', () => {
  it('mặt sàn = điểm đất CAO NHẤT + nâng (móng cao lên phía đất thấp); `muc` ghi đè', () => {
    expect(mucSan(vuong, docX)).toBeCloseTo(docX(12) + NANG_MAC, 6);
    expect(mucSan({ ...vuong, muc: 33 }, docX)).toBe(33);
  });
  it('mọi kiểu móng x vật liệu cột x sàn dựng ra lưới hữu hạn; sàn liền đứng đầu, mặt trên ở đúng cao độ', () => {
    for (const kieu of KIEU_NM) for (const san of SAN_NM) for (const vlCot of kieu === 'cot' ? VL_COT : (['be-tong'] as const)) {
      const l = luoiNenMong({ ...vuong, kieu, san, vlCot }, docX);
      expect(hopLe(l.vt), `${kieu}/${san}/${vlCot}`).toBe(true);
      expect(l.soTgSan).toBeGreaterThan(0);
      const y = san === 'go-van' ? l.muc - 0.02 : l.muc;
      for (let i = 0; i < l.soTgSan * 9; i += 3) expect(l.vt[i + 1]).toBeCloseTo(y, 6);
    }
  });
  it('tường bao chạy xuống dưới đất ở phía thấp', () => {
    const l = luoiNenMong(vuong, docX);
    let thap = Infinity; for (let i = 1; i < l.vt.length; i += 3) thap = Math.min(thap, l.vt[i]);
    expect(thap).toBeLessThanOrEqual(docX(0) - 0.3 + 1e-6);
  });
  it('cột: số cột nhập -> gần đúng số đó; độ thưa lớn -> ít cột; cột nằm trong đa giác; hộp va chạm mỗi cột', () => {
    const cot: NenMong = { ...vuong, kieu: 'cot', vlCot: 'go' };
    const it3 = viTriCot({ ...cot, cachCot: 3 }).length; const it8 = viTriCot({ ...cot, cachCot: 8 }).length;
    expect(it8).toBeLessThan(it3);
    const n = viTriCot({ ...cot, soCot: 12 }).length;
    expect(Math.abs(n - 12)).toBeLessThanOrEqual(3);
    for (const [x, z] of viTriCot(cot)) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(12); expect(z).toBeGreaterThan(0); expect(z).toBeLessThan(8); }
    expect(luoiNenMong(cot, docX).hop).toHaveLength(viTriCot(cot).length);
  });
  it('gỗ ván: khe rộng hơn -> ít ván hơn (ít tam giác hơn)', () => {
    const a = luoiNenMong({ ...vuong, san: 'go-van', khe: 0 }, phang).vt.length;
    const b = luoiNenMong({ ...vuong, san: 'go-van', khe: 0.05 }, phang).vt.length;
    expect(b).toBeLessThan(a);
  });
  it('chuẩn hóa: trường cột chỉ giữ với kiểu cột, khe chỉ với gỗ ván; kiểu lạ -> hỏng; caoCoNenMong', () => {
    expect(chuanHoaNenMong({ kieu: 'gach', san: 'dat', vlCot: 'go', soCot: 5, khe: 0.01 }, vuong.vong)).toEqual({ vong: vuong.vong, kieu: 'gach', san: 'dat' });
    expect(chuanHoaNenMong({ kieu: 'cot', san: 'go-van', vlCot: 'thep', soCot: 9999, khe: 1 }, vuong.vong)).toMatchObject({ vlCot: 'thep', soCot: 400, khe: 0.05 });
    expect(chuanHoaNenMong({ kieu: 'xx', san: 'dat' }, vuong.vong)).toBeNull();
    const f = caoCoNenMong([{ ...vuong, muc: 50 }], docX);
    expect(f(5, 5)).toBe(50);
    expect(f(30, 5)).toBe(docX(30));
  });
});
const NANG_MAC = NANG_NM;

describe('ST5 rải thảm cỏ', () => {
  const net: CoRai = { diem: [[0, 0], [20, 0]], banKinh: 4, matDo: 2 };
  const khong = () => false;
  it('tất định; mật độ ~ diện tích x mật độ; mọi bụi trong bán kính nét', () => {
    const a = sinhCoRai(net, khong); const b = sinhCoRai(net, khong);
    expect(a).toEqual(b);
    const dt = 20 * 8 + Math.PI * 16;
    expect(a.length).toBeGreaterThan(dt * 2 * 0.7);
    expect(a.length).toBeLessThan(dt * 2 * 1.1);
    for (const p of a) expect(Math.min(Math.hypot(p.x - Math.max(0, Math.min(20, p.x)), p.z))).toBeLessThanOrEqual(4.01);
  });
  it('NÉ đường / nhà / chân mô hình qua camTai (cùng hợp đồng tim-duong)', () => {
    const cam = taoCamTai({ tuyen: [{ diem: [[10, -10], [10, 10]], rong: 4 }], daGiac: [[[0, -1], [3, -1], [3, 1], [0, 1]]], tron: [{ x: 18, z: 0, r: 1.5 }] });
    const ds = sinhCoRai(net, cam);
    expect(ds.length).toBeGreaterThan(0);
    for (const p of ds) {
      expect(Math.abs(p.x - 10)).toBeGreaterThan(2 - 1e-6);
      expect(p.x >= 0 && p.x <= 3 && Math.abs(p.z) <= 1).toBe(false);
      expect(Math.hypot(p.x - 18, p.z)).toBeGreaterThan(1.5);
    }
  });
  it('tô chồng cùng mật độ không dày thêm; gộp theo ô 256 m', () => {
    const mot = gopCoTheoO([net], khong, khoaO);
    const hai = gopCoTheoO([net, { ...net, diem: [[5, 0], [15, 0]] }], khong, khoaO);
    const dem = (m: Map<string, unknown[]>) => [...m.values()].reduce((n, v) => n + v.length, 0);
    expect(dem(hai)).toBe(dem(mot));
    const giua: CoRai = { ...net, diem: [[100, 100], [120, 100]] };
    const xa = gopCoTheoO([giua, { ...giua, diem: [[400, 100]] }], khong, khoaO);
    expect(xa.size).toBe(2);
    expect([...xa.keys()][0]).toMatch(/^-?\d+_-?\d+\|co$/);
  });
  it('trần số bụi; chuẩn hóa kẹp số, bỏ dạng mặc định; dạng hoa có bụi hoa', () => {
    expect(sinhCoRai({ diem: [[0, 0], [400, 0]], banKinh: 30, matDo: 6 }, khong).length).toBe(TOI_DA_CO);
    expect(chuanHoaCoRai({ banKinh: 99, matDo: 0, kieu: 'co' }, [[0, 0]])).toEqual({ diem: [[0, 0]], banKinh: 30, matDo: 0.1 });
    expect(chuanHoaCoRai({ banKinh: 2 }, [[0, 0]])).toBeNull();
    expect(sinhCoRai({ ...net, kieu: 'co-hoa' }, khong).some((b) => b.hoa > 0)).toBe(true);
    expect(canhO(4)).toBeCloseTo(0.5, 6);
  });
});

describe('ST5 patch', () => {
  it('diTruPatch kiểm + kẹp ba kiểu mới, khóa ô theo hình', () => {
    const b = diTruPatch({ v: 1, o: { x: [
      { loai: 'cau-thang', id: 'thang-1', diem: [[300, 0], [310, 0]], rong: 2, doan: [] },
      { loai: 'nen-mong', id: 'nm-1', vong: [[0, 0], [5, 0], [5, 5]], kieu: 'cot', san: 'go-van' },
      { loai: 'co-rai', id: 'co-1', diem: [[0, 0]], banKinh: 3, matDo: 1 },
      { loai: 'cau-thang', id: 'thang-2', diem: [[0, 0]], rong: 2 },
    ] } })!;
    expect(b.hong).toBe(1);
    expect(b.patch.o['1_0'][0]).toMatchObject({ loai: 'cau-thang', doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] });
    expect(b.patch.o['0_0'].map((t) => t.loai)).toEqual(['nen-mong', 'co-rai']);
  });
  it('apPatch gom vào cauThang / nenMong / coRai - KHÔNG rơi vào vung; ẩn thì bỏ', () => {
    const ds: ThaoTac[] = [
      { loai: 'cau-thang', id: 'thang-1', diem: [[0, 0], [5, 0]], rong: 2, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] },
      { loai: 'nen-mong', id: 'nm-1', vong: [[0, 0], [5, 0], [5, 5]], kieu: 'gach', san: 'dat' },
      { loai: 'co-rai', id: 'co-1', diem: [[0, 0]], banKinh: 3, matDo: 1 },
      { loai: 'co-rai', id: 'co-2', diem: [[0, 0]], banKinh: 3, matDo: 1 },
      { loai: 'an', id: 'co-2' },
    ];
    const kq = apPatch({ v: 1, o: { '0_0': ds } }, [], []);
    expect(kq.vung).toEqual([]);
    expect(kq.cauThang.map((t) => t.id)).toEqual(['thang-1']);
    expect(kq.nenMong.map((t) => t.id)).toEqual(['nm-1']);
    expect(kq.coRai.map((t) => t.id)).toEqual(['co-1']);
  });
  it('studio dựng bằng đúng hàm thuần (ST5g dùng lại)', () => {
    const st = readFileSync(resolve(__dirname, '../../..', 'src/studio/dung-3d.ts'), 'utf8');
    for (const h of ['luoiCauThang', 'luoiNenMong', 'caoCoNenMong', 'gopCoTheoO', 'taoCamTai']) expect(st).toContain(h);
  });
});
