/**
 * ST5g (21/11/2026) - TRÒ CHƠI DỰNG KẾT CẤU CỦA STUDIO: lõi thuần `src/loi/ket-cau-goi.ts` + điểm nối của lớp three.js.
 * Kế hoạch 11/11 mục 5 dòng "ST4g / ST5g / ST6g / ST10g" + mục 6 dòng ST5 ("CHƯA (ST5g): dựng trong trò chơi + va chạm từ
 * `hop` / `soTgSan`, gió lắc cỏ, `camTai` theo vật lý").
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BAC_DI_DUOC, luoiCauThang, type CauThang } from '../cau-thang';
import { gopCoTheoO, taoCamTai, type CoRai } from '../co-rai';
import { dinhHop, type Hop } from '../khoi-hop';
import {
  NGAN_SACH_DO, TRAN_BUI_CO, TRAN_HOP, camTaiGop, conBuiCo, docTai, hopVatLy, locCauThang, locCoRai, locNenMong,
  vatCanCoGoi, type CauThangId, type CoRaiId, type NenMongId,
} from '../ket-cau-goi';
import { caoCoNenMong, luoiNenMong, type NenMong } from '../nen-mong';
import type { RanhGioi } from '../ranh-gioi';

const XA: RanhGioi = { trangThai: '', nguon: '', giayPhep: '', vong: [[[0, 0], [1000, 0], [1000, 1000], [0, 1000]]] };
/** Đất dốc đều 10 % theo trục x (mọi hàm của ST5 nhận một hàm cao độ). */
const dat = (x: number, _z: number) => 20 + x * 0.1;

const chuNhat = (x: number, z: number, r: number, d: number): Array<[number, number]> =>
  [[x - r / 2, z - d / 2], [x + r / 2, z - d / 2], [x + r / 2, z + d / 2], [x - r / 2, z + d / 2]];

const nm = (id: string, p: Partial<NenMong> = {}): NenMongId => ({ id, vong: chuNhat(500, 500, 12, 8), kieu: 'gach', san: 'be-tong', ...p });
const ct = (id: string, p: Partial<CauThang> = {}): CauThangId => ({
  id, diem: [[500, 520], [500, 532]], rong: 2, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }], ...p,
});
const co = (id: string, p: Partial<CoRai> = {}): CoRaiId => ({ id, diem: [[520, 500]], banKinh: 4, matDo: 1, ...p });

describe('ST5g - lọc kết cấu của gói thế giới', () => {
  it('nền móng: giữ cái đúng, bỏ thiếu đỉnh / tọa độ lạ / ngoài vùng chơi / mã trùng', () => {
    const ds = locNenMong([
      null, 'chuoi', 7, {}, { id: '', vong: chuNhat(500, 500, 4, 4) },
      nm('ok1'),
      { ...nm('it'), vong: [[500, 500], [510, 500]] as Array<[number, number]> },
      { ...nm('nan'), vong: [[500, Number.NaN], [510, 500], [510, 510]] as Array<[number, number]> },
      nm('ngoai', { vong: chuNhat(99999, 99999, 8, 8) }),
      nm('ok1'), nm('ok2'),
    ], XA);
    expect(ds.map((m) => m.id)).toEqual(['ok1', 'ok2']);
    expect(locNenMong(undefined, XA)).toEqual([]);
    expect(locNenMong([nm('a', { vong: chuNhat(99999, 99999, 8, 8) })], null)).toHaveLength(1); // không có ranh giới thì không lọc vùng
    expect(locNenMong(Array.from({ length: 500 }, (_, i) => nm(`n${i}`)), XA, 10)).toHaveLength(10);
  });
  it('cầu thang: cần >= 2 điểm, bề rộng dương, đoạn có bậc hợp lệ', () => {
    const ds = locCauThang([
      ct('ok'),
      { ...ct('mot'), diem: [[500, 500]] as Array<[number, number]> },
      { ...ct('rong0'), rong: 0 },
      { ...ct('khongDoan'), doan: [] },
      { ...ct('bacLa'), doan: [{ caoBac: Number.NaN, sauBac: 0.3, nghi: 0 }] },
      { ...ct('sau0'), doan: [{ caoBac: 0.15, sauBac: 0, nghi: 0 }] },
    ], XA);
    expect(ds.map((t) => t.id)).toEqual(['ok']);
  });
  it('cỏ rải: cần >= 1 điểm, bán kính + mật độ dương', () => {
    const ds = locCoRai([co('ok'), { ...co('bk0'), banKinh: 0 }, { ...co('md'), matDo: Number.POSITIVE_INFINITY }, { ...co('rong'), diem: [] }], XA);
    expect(ds.map((t) => t.id)).toEqual(['ok']);
  });
});

describe('ST5g - hộp va chạm từ `Hop` của ST5', () => {
  /** Quy ước Rapier (`loi/vat-ly.ts themHop` + `hopTuBao`): local x -> (cos huong, -sin huong). */
  const gocHop = (h: { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }, lx: number, ly: number, lz: number) => {
    const c = Math.cos(h.huong); const s = Math.sin(h.huong);
    return [h.x + lx * h.nuaX * c + lz * h.nuaZ * s, h.y + ly * h.nuaY, h.z - lx * h.nuaX * s + lz * h.nuaZ * c];
  };
  it('`huong = -goc`: tám đỉnh hộp Rapier TRÙNG `dinhHop` của lõi ST5 (hộp quay 45 độ)', () => {
    const h: Hop = { x: 12, y: 3, z: -7, hx: 1.4, hy: 0.5, hz: 0.9, goc: Math.PI / 4 };
    const [q] = hopVatLy([h]);
    expect(q.huong).toBeCloseTo(-h.goc, 12);
    const loi = dinhHop(h);
    // `dinhHop`: 4 đỉnh đáy rồi 4 đỉnh đỉnh, vòng [-1,-1], [1,-1], [1,1], [-1,1].
    const vong: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    let k = 0;
    for (const ly of [-1, 1]) for (const [a, b] of vong) {
      const p = gocHop(q, a, ly, b);
      expect(p[0]).toBeCloseTo(loi[k][0], 9);
      expect(p[1]).toBeCloseTo(loi[k][1], 9);
      expect(p[2]).toBeCloseTo(loi[k][2], 9);
      k += 1;
    }
  });
  it('bỏ hộp dẹt / tọa độ lạ, kẹp nửa kích thước, có trần', () => {
    const ok: Hop = { x: 0, y: 1, z: 0, hx: 1, hy: 0.2, hz: 1, goc: 0 };
    const ra = hopVatLy([ok, { ...ok, hy: 0 }, { ...ok, x: Number.NaN }, { ...ok, goc: Number.POSITIVE_INFINITY }, { ...ok, hx: 0.001 }]);
    expect(ra).toHaveLength(2);
    expect(ra[1].nuaX).toBeCloseTo(0.03, 9);
    expect(hopVatLy(Array.from({ length: TRAN_HOP + 50 }, () => ok))).toHaveLength(TRAN_HOP);
  });
  it('mỗi mặt bước + thanh lan can của lõi ST5 thành MỘT hộp; bậc không cao quá mức tự bước lên', () => {
    const t = ct('t', { diem: [[500, 500], [500, 540]], rong: 2.4, lanCan: true, doan: [{ caoBac: 0.15, sauBac: 0.32, nghi: 0, chenh: 3 }] });
    const l = luoiCauThang(t, dat);
    expect(l.hop.length).toBeGreaterThan(10);
    expect(hopVatLy(l.hop)).toHaveLength(l.hop.length);
    expect(hopVatLy(l.hopLanCan)).toHaveLength(l.hopLanCan.length);
    // Mặt trên hai bậc liền nhau chênh đúng `caoBac` <= BAC_DI_DUOC -> nhân vật tự bước lên.
    const dinh = l.hop.map((h) => h.y + h.hy).sort((a, b) => a - b);
    for (let i = 1; i < dinh.length; i += 1) expect(dinh[i] - dinh[i - 1]).toBeLessThanOrEqual(BAC_DI_DUOC + 1e-9);
  });
  it('cột chống của nền móng cũng ra hộp (xe không đi xuyên gầm sàn)', () => {
    const l = luoiNenMong(nm('cot', { kieu: 'cot', vlCot: 'be-tong', cachCot: 3, nang: 2 }), dat);
    expect(l.hop.length).toBeGreaterThan(0);
    expect(hopVatLy(l.hop)).toHaveLength(l.hop.length);
  });
});

describe('ST5g - va chạm sàn + mặt đi', () => {
  it('tam giác SÀN liền đứng đầu `vt` (phần vào Rapier), không lấy tường / cột', () => {
    const l = luoiNenMong(nm('s'), dat);
    expect(l.soTgSan).toBeGreaterThan(0);
    expect(l.vt.length / 9).toBeGreaterThan(l.soTgSan);
    // Mọi đỉnh của phần sàn ở ĐÚNG cao độ mặt sàn (sàn phẳng).
    for (let i = 0; i < l.soTgSan * 9; i += 3) expect(l.vt[i + 1]).toBeCloseTo(l.muc, 6);
  });
  it('`caoCoNenMong` nâng mặt đi lên sàn trong đa giác, ngoài thì giữ nguyên', () => {
    const m = nm('s', { muc: 60 });
    const f = caoCoNenMong([m], dat);
    expect(f(500, 500)).toBeCloseTo(60, 6);
    expect(f(700, 500)).toBeCloseTo(dat(700, 500), 6);
  });
  it('cầu thang dựng trên `caoCoNenMong` thì chân thang đứng trên sàn nền', () => {
    const m = nm('s', { vong: chuNhat(500, 500, 20, 20), muc: 60 });
    const caoSan = caoCoNenMong([m], dat);
    const t = ct('t', { diem: [[500, 500], [500, 508]] });
    const l = luoiCauThang(t, caoSan);
    const dinh = l.hop.map((h) => h.y + h.hy);
    expect(Math.min(...dinh)).toBeGreaterThan(59);
  });
});

describe('ST5g - ô cấm của cỏ', () => {
  const vc = vatCanCoGoi({
    duong: [{ diem: [[0, 100], [1000, 100]], rong: 6 }],
    nha: [chuNhat(300, 300, 10, 10)],
    matBang: [chuNhat(500, 500, 20, 10)],
    nenMong: [chuNhat(600, 600, 8, 8)],
    cauThang: [{ diem: [[700, 700], [700, 740]], rong: 2 }],
    haTang: [{ diem: [[0, 900], [1000, 900]] }],
    chan: [{ x: 800, z: 800, r: 1.2 }],
  });
  const cam = taoCamTai(vc);
  it('cấm đúng chỗ có vật, cho mọc chỗ trống', () => {
    expect(cam(500, 500)).toBe(true); // trong mặt bằng
    expect(cam(600, 600)).toBe(true); // trong nền móng
    expect(cam(300, 300)).toBe(true); // trong nhà
    expect(cam(500, 100)).toBe(true); // lòng đường
    expect(cam(700, 720)).toBe(true); // trên thang
    expect(cam(500, 900)).toBe(true); // tuyến hạ tầng
    expect(cam(800, 800)).toBe(true); // chân mô hình
    expect(cam(50, 400)).toBe(false);
    expect(cam(900, 300)).toBe(false);
  });
  it('nới thêm quanh đường / thang (cỏ không dính mép)', () => {
    // Đường rộng 6 m + NOI_DUONG 0,6 -> nửa 3,3 m; thang rộng 2 m + NOI_THANG 0,4 -> nửa 1,2 m.
    expect(cam(500, 100 + 3.25)).toBe(true);
    expect(cam(500, 100 + 3.45)).toBe(false);
    expect(cam(700 + 1.15, 720)).toBe(true);
    expect(cam(700 + 1.3, 720)).toBe(false);
  });
  it('bỏ hình sai (ít đỉnh, bán kính lạ) mà không hỏng cả danh sách', () => {
    const v = vatCanCoGoi({
      duong: [{ diem: [[0, 0]] }], nha: [[[0, 0], [1, 1]]], matBang: [chuNhat(100, 100, 4, 4)],
      chan: [{ x: Number.NaN, z: 0, r: 2 }, { x: 10, z: 10, r: 0 }],
    });
    expect(v.tuyen).toHaveLength(0);
    expect(v.daGiac).toHaveLength(1);
    expect(v.tron).toHaveLength(0);
    expect(taoCamTai(v)(100, 100)).toBe(true);
  });
  it('`camTaiGop`: hình chặn trước (không tốn ngân sách), vật lý chỉ hỏi cho điểm còn sót, hết ngân sách thì thôi', () => {
    let soVl = 0;
    const g = camTaiGop((x) => x < 0, (x) => { soVl += 1; return x > 100; }, 3);
    expect(g.cam(-5, 0)).toBe(true);
    expect(g.cam(-9, 0)).toBe(true);
    expect(soVl).toBe(0); // hình đã chặn -> chưa dò vật lý lần nào
    expect(g.cam(200, 0)).toBe(true);
    expect(g.cam(5, 0)).toBe(false);
    expect(g.cam(200, 0)).toBe(true);
    expect(g.dam()).toEqual({ do: 3, conNganSach: false });
    expect(g.cam(200, 0)).toBe(false); // hết ngân sách: chỉ còn lọc theo hình
    expect(soVl).toBe(3);
    // Không có hàm vật lý (`?va=0` / bản đồ) thì chỉ lọc theo hình.
    const h = camTaiGop((x) => x < 0, null);
    expect(h.cam(5, 0)).toBe(false);
    expect(h.dam().do).toBe(0);
    expect(NGAN_SACH_DO).toBeGreaterThan(1000);
  });
  it('cỏ KHÔNG sinh trong mặt bằng / nền móng (gộp theo ô của ST5 dùng chính hàm này)', () => {
    const net: CoRaiId = { id: 'co-1', diem: [[500, 500], [510, 500]], banKinh: 8, matDo: 2 };
    const trong = taoCamTai(vatCanCoGoi({ matBang: [chuNhat(505, 500, 10, 6)] }));
    const bui = [...gopCoTheoO([net], trong, () => 'o').values()].flat();
    expect(bui.length).toBeGreaterThan(20);
    for (const b of bui) expect(Math.abs(b.x - 505) < 5 && Math.abs(b.z - 500) < 3).toBe(false);
    // Cùng nét, không vật cản thì nhiều bụi hơn.
    const het = [...gopCoTheoO([net], () => false, () => 'o').values()].flat();
    expect(het.length).toBeGreaterThan(bui.length);
  });
  it('`docTai`: đất phẳng 0 độ, dốc 100 % là 45 độ; cỏ bỏ vách dốc hơn 45 độ', () => {
    expect(docTai(() => 10, 5, 5)).toBeCloseTo(0, 9);
    expect(docTai((x) => x, 5, 5)).toBeCloseTo(45, 6);
    expect(docTai((x) => x * 2, 5, 5)).toBeGreaterThan(45);
    const net: CoRai = { diem: [[500, 500]], banKinh: 6, matDo: 2 };
    const doc = (x: number) => (x > 500 ? 70 : 5);
    const bui = [...gopCoTheoO([net], () => false, () => 'o', (x) => doc(x)).values()].flat();
    expect(bui.length).toBeGreaterThan(5);
    for (const b of bui) expect(b.x).toBeLessThanOrEqual(500);
  });
  it('`conBuiCo`: trần tổng số bụi của cả gói', () => {
    expect(conBuiCo(0)).toBe(TRAN_BUI_CO);
    expect(conBuiCo(TRAN_BUI_CO - 5)).toBe(5);
    expect(conBuiCo(TRAN_BUI_CO + 100)).toBe(0);
  });
});

describe('ST5g - trò chơi thực sự dựng, cho va chạm và lắc theo gió', () => {
  const lop = readFileSync('src/the-gioi/ket-cau.ts', 'utf8');
  const dtg = readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8');
  const nn = readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8');
  it('lớp trò chơi dùng ĐÚNG lõi ST5 (một nguồn với bản xem trước của studio)', () => {
    expect(lop).toContain('luoiNenMong(m, cao)');
    expect(lop).toContain('luoiCauThang(t, caoSan)');
    expect(lop).toContain('caoCoNenMong(dsNm, cao)');
    expect(lop).toContain('gopCoTheoO(dsCo, gop.cam, khoaO, doc)');
    expect(lop).toContain('locNenMong(goi.nenMong, ranh)');
    expect(lop).toContain('locCauThang(goi.cauThang, ranh)');
    expect(lop).toContain('locCoRai(goi.coRai, ranh)');
    // Va chạm: tam giác SÀN đứng đầu `vt` + hộp bậc / lan can / cột.
    expect(lop).toContain('for (let i = 0; i < l.soTgSan * 9; i += 1) vcVt.push(l.vt[i]);');
    expect(lop).toContain('for (const h of hopVatLy(l.hopLanCan))');
    // Gió lắc ngọn cỏ (cùng bộ chèn shader với lúa / tán cây).
    expect(lop).toContain('ganGio(new THREE.MeshLambertMaterial({ color: 0xffffff }), 1, DEO[k])');
    expect(lop).toMatch(/'co-cao': 1\.9/);
  });
  it('dựng ĐỒNG BỘ trong `dungTheGioi`, nâng `caoMat` lên sàn, và nạp TRỄ (không vào gói khởi động)', () => {
    expect(dtg).toContain("await import('./ket-cau')");
    expect(dtg).toContain('kcLop.dungLopKetCau(tg, ranh, caoTruocKc, datMat)');
    expect(dtg).toContain('caoCoKc = lopKc.caoSan;');
    expect(dtg).toContain('caoCoKc ? caoCoKc(x, z) : caoCoMb ? caoCoMb(x, z) : matDi(x, z) ?? caoTai(d, x, z)');
    expect(dtg).toContain('__st5g');
    expect(dtg).not.toMatch(/^import .*from '\.\.\/loi\/(cau-thang|nen-mong|co-rai|ket-cau-goi)'/m);
    expect(readFileSync('src/main.ts', 'utf8')).not.toMatch(/^import .*from '\.\/loi\/(cau-thang|nen-mong|co-rai)'/m);
    expect(readFileSync('src/the-gioi/ket-cau.ts', 'utf8')).toContain("import { ganGio } from './gio-nuoc'");
  });
  it('sàn vào Rapier như mặt đường, bậc / lan can / cột vào bằng hộp tĩnh', () => {
    expect(nn).toContain('if (hinhKcVl) vl.themLuoi(...luoiCua(hinhKcVl), null, true);');
    expect(nn).toContain('for (const h of hopKc) vl.themHop(h);');
    expect(readFileSync('src/main.ts', 'utf8')).toContain('get hinhKcVl() { return hinhKcVl; },');
    expect(readFileSync('src/main.ts', 'utf8')).toContain('get hopKc() { return hopKc; },');
  });
  it('cỏ dựng SAU khi có vật lý, ô cấm hỏi thêm `vl.camTai`; bản đồ thì chỉ lọc theo hình', () => {
    expect(nn).toContain('dungCoKc(coVaCham ? (x, z) => vl.camTai(x, z, caoMat(x, z)) : null);');
    expect(dtg).toContain('const dungCoKc = (camDat: ((x: number, z: number) => boolean) | null): void => { lopKc?.dungCo(camCoRe, camDat); };');
    expect(dtg).toContain('luoiVatCan.cham(x, z, 0.4)');
    expect(readFileSync('src/ban-do/the-gioi-tinh.ts', 'utf8')).toContain('W.dungCoKc(null);');
  });
});
