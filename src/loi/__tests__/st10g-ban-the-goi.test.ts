import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as G from '../ban-the-goi';
import * as S from '../tai-nguyen-sinh';
import { apPatch, diTruPatch, type ThaoTac } from '../the-gioi-patch';
import { thongSoDenDuong, tamVungSang } from '../den-duong';
import { datThungRac } from '../duoi-nuoc';
import { bienThiCong } from '../bien-bao';
import { sinhCay, type DauVaoCay } from '../cay';
import { caoTai, taoDiaHinh, type DiaHinh } from '../dia-hinh';

const goc = resolve(__dirname, '../../..');
const docTep = (p: string) => readFileSync(resolve(goc, p), 'utf8');
const duongTho = JSON.parse(docTep('public/data/duong.json')) as { duong: Array<{ cap: string; rong: number; ten: string | null; diem: Array<[number, number]> }> };
const poi = JSON.parse(docTep('public/data/poi.json')) as { diem: Array<{ ten: string; x: number; z: number }> };

/** Gói từ danh sách thao tác - ĐÚNG đường trò chơi đi (`diTruPatch` -> `apPatch` -> `anSinh` / `suaSinh`). */
const goi = (ds: ThaoTac[]): G.BanTheGoi => {
  const p = diTruPatch(ds);
  const kq = apPatch(p!.patch, [], []);
  return { an: kq.anSinh, sua: kq.suaSinh };
};
const an = (id: string): ThaoTac => ({ loai: 'an', id });
const sua = (id: string, gt: S.SuaSinh, x = 0, z = 0): ThaoTac => ({ loai: 'sua-sinh', id, x, z, gt });

const DUONG = { rong: 8, viaHe: 2.5, diem: [[0, 0], [200, 0]] as Array<[number, number]> };

/** Địa hình nghiêng (cao độ khác nhau mọi chỗ) - dời cây là đổi cao độ, thấy ngay nếu quên tính lại. */
const diaHinhNghieng = (): DiaHinh => {
  const [cot, hang] = [24, 24];
  const tho = new Int16Array(cot * hang);
  for (let r = 0; r < hang; r += 1) for (let c = 0; c < cot; c += 1) tho[r * cot + c] = (c * 7 + r * 3) * 10;
  return taoDiaHinh({ x0: -300, z0: -300, buoc: 30, cot, hang, gocUtm: [0, 0] } as never, tho);
};
const vaoCay = (d: DiaHinh): DauVaoCay => ({ d, trongXa: () => true, trongNuoc: () => false, rung: () => 0.9 });

describe('ST10g - gói rỗng: thế giới mặc định không tốn gì', () => {
  it('mọi hàm trả về danh sách y hệt; cây trả THẲNG mảng gốc (71 nghìn cây không tính một mã nào)', () => {
    const vt = S.viTriVenDuong([DUONG]);
    for (const bt of [null, undefined, G.GOI_RONG, goi([])]) {
      const r = G.venDuongDaSua(vt, bt);
      expect(r.den).toEqual(vt.den); expect(r.cot).toEqual(vt.cot);
      expect(G.thungRacDaSua(datThungRac([DUONG]), bt)).toEqual(datThungRac([DUONG]));
      expect(G.bienThiCongDaSua(bienThiCong(DUONG.diem, DUONG.rong), bt)).toEqual(bienThiCong(DUONG.diem, DUONG.rong));
    }
    const d = diaHinhNghieng();
    const ds = sinhCay(vaoCay(d), 0, 0, d.cot - 1, d.hang - 1);
    expect(ds.length).toBeGreaterThan(50);
    expect(G.cayDaSua(ds, d, G.GOI_RONG)).toBe(ds);
    // Gói CÓ sửa nhưng không sửa cây (chỉ đèn) cũng không đụng mảng cây.
    expect(G.cayDaSua(ds, d, goi([an(S.maBanThe('den-duong', 1, 1))]))).toBe(ds);
    // Mã cây tro vào ô không có cây nào: vẫn trả mảng gốc.
    expect(G.cayDaSua(ds, d, goi([an(S.maCay(9999, 9999))]))).toBe(ds);
  });
  it('loaiCoSua: chỉ loại bản thể có trong gói, mã lạ bị bỏ', () => {
    expect([...G.loaiCoSua(null)]).toEqual([]);
    const bt = goi([an(S.maBanThe('thung-rac', 5, 5)), an('nha:12'), sua(S.maCay(2, 3), { xoay: 1 })]);
    expect([...G.loaiCoSua(bt)].sort()).toEqual(['cay', 'thung-rac']);
  });
});

describe('ST10g - đèn đường + cột điện', () => {
  const vt = S.viTriVenDuong([DUONG]);
  it('ẩn: đúng một cột mất, các cột khác y nguyên; mã không khớp chỉ là no-op', () => {
    const bo = vt.den[2];
    const r = G.venDuongDaSua(vt, goi([an(S.maBanThe('den-duong', bo.x, bo.z))]));
    expect(r.den.length).toBe(vt.den.length - 1);
    expect(r.den.some((q) => q.x === bo.x && q.z === bo.z)).toBe(false);
    expect(r.cot).toEqual(vt.cot);
    expect(G.venDuongDaSua(vt, goi([an(S.maBanThe('den-duong', 12345, 6789))])).den.length).toBe(vt.den.length);
  });
  it('dời: TÂM VÙNG SÁNG tính lại theo chỗ mới (dời cột mà vùng sáng ở lại là lỗi thấy ngay ban đêm)', () => {
    const q0 = vt.den[1];
    const r = G.venDuongDaSua(vt, goi([sua(S.maBanThe('den-duong', q0.x, q0.z), { dx: 3, dz: -2 })]));
    const q = r.den.find((x) => Math.abs(x.x - (q0.x + 3)) < 1e-9)!;
    expect(q.z).toBeCloseTo(q0.z - 2, 9);
    expect(q.tam).toEqual(tamVungSang(q0.x + 3, q0.z - 2, q0.huong, q0.ts.can));
    expect(q.tam.x).not.toBeCloseTo(q0.tam.x, 6);
  });
  it('xoay + co: cột / cần / vùng sáng / cường độ to theo, hướng cộng thêm', () => {
    const q0 = vt.den[0];
    const r = G.venDuongDaSua(vt, goi([sua(S.maBanThe('den-duong', q0.x, q0.z), { xoay: 0.5, co: 2 })]));
    const q = r.den[0];
    expect(q.huong).toBeCloseTo(q0.huong + 0.5, 9);
    expect(q.ts.cao).toBeCloseTo(q0.ts.cao * 2, 9);
    expect(q.ts.ti).toBeCloseTo(q0.ts.ti * 2, 9);
    expect(q.ts.can).toBeCloseTo(q0.ts.can * 2, 9);
    expect(q.ts.banKinh).toBeCloseTo(q0.ts.banKinh * 2, 9);
    // Cường độ theo bình phương tỉ lệ - giữ độ rọi ở tâm vùng sáng như cỡ cột thật của `thongSoDenDuong`.
    expect(q.ts.cuongDo).toBeCloseTo(q0.ts.cuongDo * 4, 9);
    expect(q.tam).toEqual(tamVungSang(q.x, q.z, q.huong, q.ts.can));
    // co = 1 (chỉ dời / xoay) thì KHÔNG dựng thông số mới.
    const ts0 = thongSoDenDuong(8);
    expect(G.nhanThongSoDen(ts0, 1)).toBe(ts0);
  });
  it('cột điện: ẩn / dời riêng, không đụng đèn', () => {
    const c0 = vt.cot[1];
    const bt = goi([an(S.maBanThe('cot-dien', vt.cot[0].x, vt.cot[0].z)), sua(S.maBanThe('cot-dien', c0.x, c0.z), { dz: 4 })]);
    const r = G.venDuongDaSua(vt, bt);
    expect(r.den).toEqual(vt.den);
    expect(r.cot.length).toBe(vt.cot.length - 1);
    expect(r.cot.some((c) => Math.abs(c.z - (c0.z + 4)) < 1e-9 && c.x === c0.x)).toBe(true);
  });
  it('tất định: chạy lại ra y hệt', () => {
    const bt = goi([sua(S.maBanThe('den-duong', vt.den[3].x, vt.den[3].z), { dx: 1, co: 1.5 })]);
    expect(G.venDuongDaSua(vt, bt)).toEqual(G.venDuongDaSua(vt, bt));
  });
});

describe('ST10g - thùng rác, biển thi công', () => {
  it('thùng rác: ẩn + dời + xoay', () => {
    const ds = datThungRac([DUONG]);
    expect(ds.length).toBeGreaterThanOrEqual(3);
    const bt = goi([an(S.maBanThe('thung-rac', ds[0].x, ds[0].z)), sua(S.maBanThe('thung-rac', ds[1].x, ds[1].z), { dx: 1.5, xoay: 0.3 })]);
    const r = G.thungRacDaSua(ds, bt);
    expect(r.length).toBe(ds.length - 1);
    expect(r.some((t) => t.x === ds[0].x && t.z === ds[0].z)).toBe(false);
    const t1 = r.find((t) => Math.abs(t.x - (ds[1].x + 1.5)) < 1e-9)!;
    expect(t1.huong).toBeCloseTo(ds[1].huong + 0.3, 9);
  });
  it('biển "đang thi công": ẩn một đầu tuyến', () => {
    const ds = bienThiCong(DUONG.diem, DUONG.rong);
    expect(ds.length).toBe(2);
    const r = G.bienThiCongDaSua(ds, goi([an(S.maBanThe('bien-thi-cong', ds[0].x, ds[0].z))]));
    expect(r.length).toBe(1);
    expect(r[0].x).toBeCloseTo(ds[1].x, 9);
  });
});

describe('ST10g - cây rừng', () => {
  const d = diaHinhNghieng();
  const ds = sinhCay(vaoCay(d), 0, 0, d.cot - 1, d.hang - 1);
  const oCua = (c: { x: number; z: number }) => [Math.floor((c.x - d.x0) / d.buoc), Math.floor((c.z - d.z0) / d.buoc)] as const;
  it('ẩn: đúng ô đó mất, cây khác GIỮ NGUYÊN THAM CHIẾU (không cấp phát lại cả rừng)', () => {
    const [cot, hang] = oCua(ds[5]);
    const r = G.cayDaSua(ds, d, goi([an(S.maCay(cot, hang))]));
    expect(r.length).toBe(ds.length - 1);
    expect(r.includes(ds[5])).toBe(false);
    expect(r[0]).toBe(ds[0]);
  });
  it('dời: lấy lại CAO ĐỘ ĐẤT ở chỗ mới (cây giữ y cũ sẽ lơ lửng / chìm nửa thân)', () => {
    const c0 = ds[3];
    const [cot, hang] = oCua(c0);
    const r = G.cayDaSua(ds, d, goi([sua(S.maCay(cot, hang), { dx: 12, dz: 9 })]));
    const c = r.find((x) => Math.abs(x.x - (c0.x + 12)) < 1e-9)!;
    expect(c.z).toBeCloseTo(c0.z + 9, 9);
    expect(c.y).toBeCloseTo(caoTai(d, c0.x + 12, c0.z + 9), 9);
    expect(c.y).not.toBeCloseTo(c0.y, 3);
    expect(c.loai).toBe(c0.loai);
  });
  it('xoay + co: tỉ lệ cây nhân thêm, cao độ giữ nguyên (không dời)', () => {
    const c0 = ds[7];
    const [cot, hang] = oCua(c0);
    const c = G.cayDaSua(ds, d, goi([sua(S.maCay(cot, hang), { xoay: 1.2, co: 1.5 })])).find((x) => x.x === c0.x && x.z === c0.z)!;
    expect(c.xoay).toBeCloseTo(c0.xoay + 1.2, 9);
    expect(c.tiLe).toBeCloseTo(c0.tiLe * 1.5, 9);
    expect(c.y).toBe(c0.y);
  });
  it('mã cây của studio (`banTheCay`) khớp ĐÚNG cây trò chơi dựng - một nguồn', () => {
    const bt = S.banTheCay(vaoCay(d));
    const theoMa = new Map(bt.map((b) => [b.id, b]));
    for (const c of ds) {
      const [cot, hang] = oCua(c);
      const b = theoMa.get(S.maCay(cot, hang));
      expect(b, `${cot}_${hang}`).toBeTruthy();
      expect([b!.x, b!.z, b!.co, b!.phu]).toEqual([c.x, c.z, c.tiLe, c.loai]);
    }
    // Studio liệt kê XẤP XỈ NHIỀU hơn (viền lưới `d.cot` / `d.hang`, chưa trừ cây sát nhà mẫu ven đường - ST10 đã ghi): mã studio
    // đưa ra mà trò chơi không có cây nào chỉ là no-op, không áp nhầm sang cây khác.
    expect(bt.length).toBeGreaterThanOrEqual(ds.length);
  });
});

describe('ST10g - khớp với mã studio liệt kê trên dữ liệu THẬT', () => {
  const chuan = S.duongNhuTroChoi(duongTho.duong, poi.diem);
  it('ẩn mã studio đưa ra thì đèn / cột / thùng đó mất khỏi trò chơi (mã làm tròn 0,1 m khớp cả hai bên)', () => {
    const bt0 = S.banTheVenDuong(chuan);
    const mot = (l: S.LoaiBanThe) => bt0.find((b) => b.loai === l)!;
    const bt = goi([an(mot('den-duong').id), an(mot('cot-dien').id), an(mot('thung-rac').id)]);
    const vt = S.viTriVenDuong(chuan);
    const r = G.venDuongDaSua(vt, bt);
    expect(r.den.length).toBe(vt.den.length - 1);
    expect(r.cot.length).toBe(vt.cot.length - 1);
    const th = datThungRac(chuan);
    expect(G.thungRacDaSua(th, bt).length).toBe(th.length - 1);
  });
});

describe('ST10g - điểm nối trong trò chơi', () => {
  it('`apBanThe` của ST10 GIỮ mọi trường phụ - lớp mỏng này dựa vào đó (thông số đèn, loài cây)', () => {
    const b = { id: S.maBanThe('den-duong', 1, 2), loai: 'den-duong' as const, x: 1, z: 2, huong: 0, ts: thongSoDenDuong(8), rieng: 'giu' };
    const [ra] = S.apBanThe([b], new Set(), new Map([[b.id, { dx: 1 }]]));
    expect((ra as unknown as typeof b).rieng).toBe('giu');
    expect((ra as unknown as typeof b).ts).toBe(b.ts);
  });
  it('bộ dựng gọi đúng lớp mỏng: dungVenDuong, dungCay, thùng rác, biển thi công', () => {
    expect(docTep('src/the-gioi/ha-tang.ts')).toMatch(/venDuongDaSua\(viTriVenDuong\(ds, hopLe\), bt\)/);
    expect(docTep('src/the-gioi/cay.ts')).toMatch(/cayDaSua\(sinhCay\(v, c0, r0, c1, r1\), d, bt\)/);
    const dtg = docTep('src/the-gioi/dung-the-gioi.ts');
    expect(dtg).toMatch(/const btSinh: BanTheGoi = tg \? \{ an: tg\.anSinh, sua: tg\.suaSinh \} : GOI_RONG;/);
    expect(dtg).toMatch(/thungRacDaSua\(datThungRac\(dlDuong\.duong\), btSinh\)/);
    expect(dtg).toMatch(/hinhCay, btSinh\)/);
    expect(dtg).toMatch(/denHopLe, btSinh\)/);
    expect(dtg).toMatch(/bienThiCongDaSua\(/);
  });
  it('bảng VẬT CẢN dựng TỪ danh sách đã áp bản sửa (ẩn cột thì xe không còn tông vào chỗ trống)', () => {
    const dtg = docTep('src/the-gioi/dung-the-gioi.ts');
    const i = dtg.indexOf('const thungRac = thungRacDaSua(');
    const j = dtg.indexOf('const luoiVatCan = taoLuoiVatCan(');
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(i);
    expect(dtg.slice(j, j + 200)).toMatch(/venDuong\.vatCan\(\)[\s\S]*thungRac\.map/);
  });
});
