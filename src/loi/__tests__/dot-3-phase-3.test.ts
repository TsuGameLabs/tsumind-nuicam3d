/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 3: đường sá. Đo trên DỮ LIỆU THẬT của xã (97 km đường OSM, lưới độ cao 30 m).
 * Phần trên trình duyệt: `tools/thu/dot3-phase-3.mjs`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { CAO_BO_VIA, DOC_TA_LUY, MAU, NANG_MAT, dungHinhDuong, hangDuong, tuyenNganNhat, type DuongVao } from '../hinh-duong';
import { TEN_DUONG_LEN_NUI, chuanBiDuong, taoChiMucDuong, taoMatDi } from '../mat-duong';
import { taoVatLy } from '../vat-ly';
import { nguonGame } from './nguon-game';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const tho = (JSON.parse(readFileSync('public/data/duong.json', 'utf8')) as { duong: DuongVao[] }).duong;
const chua = (JSON.parse(readFileSync('public/data/poi.json', 'utf8')) as { diem: Array<{ ten: string; x: number; z: number }> }).diem.find((q) => q.ten === 'Chùa Vạn Linh')!;
const lenNui = tuyenNganNhat(tho, (q) => q.cap === 'secondary', chua);
const ds = chuanBiDuong(tho, new Set(lenNui));
const h = dungHinhDuong(ds, (x, z) => caoTai(d, x, z));
const la = (k: number, m: readonly number[]) => Math.abs(h.mat.mau[k] - m[0]) < 1e-6 && Math.abs(h.mat.mau[k + 1] - m[1]) < 1e-6 && Math.abs(h.mat.mau[k + 2] - m[2]) < 1e-6;

describe('độ cao địa hình khớp lưới hiển thị và vật lý', () => {
  it('caoTai = đúng tam giác mà Rapier dùng (không còn nội suy song tuyến lệch tới 0,4 m)', async () => {
    const vl = await taoVatLy(d, { x: 0, z: 0, cao: caoTai(d, 0, 0) });
    let lech = 0;
    for (let k = 0; k < 300; k += 1) {
      const x = -2500 + ((k * 37.7) % 5000);
      const z = -1500 + ((k * 53.3) % 3000);
      lech = Math.max(lech, Math.abs(vl.matDuoi(x, z, 2000) - caoTai(d, x, z)));
    }
    expect(lech).toBeLessThan(0.01);
  }, 60000);
});

describe('Đường lên Núi Cấm - Chùa Vạn Linh', () => {
  it('tìm được tuyến từ đường tỉnh lên chùa, rộng gấp đôi, mang tên tuyến, không vỉa hè', () => {
    expect(lenNui.length).toBeGreaterThanOrEqual(3);
    for (const i of lenNui) {
      expect(ds[i].rong).toBe(2 * (tho[i].cap === 'residential' ? 6 : tho[i].cap === 'unclassified' ? 6.5 : tho[i].rong));
      expect(ds[i].ten).toBe(TEN_DUONG_LEN_NUI);
      expect(ds[i].viaHe).toBe(0);
    }
  });
  it('mặt BÊ TÔNG (không nhựa, không vạch sơn) có khe co giãn mỗi 5 m; mặt nút giữa hai đoạn cũng bê tông', () => {
    const chiNui = dungHinhDuong(lenNui.map((i) => ds[i]), (x, z) => caoTai(d, x, z));
    let nhua = 0; let beTong = 0;
    for (let i = 0; i < chiNui.mat.mau.length; i += 9) { const m = chiNui.mat.mau; if (Math.abs(m[i] - MAU.nhua[0]) < 1e-6 && Math.abs(m[i + 1] - MAU.nhua[1]) < 1e-6) nhua += 1; if (Math.abs(m[i] - MAU.beTong[0]) < 1e-6 && Math.abs(m[i + 1] - MAU.beTong[1]) < 1e-6) beTong += 1; }
    expect(nhua).toBe(0);
    expect(beTong).toBeGreaterThan(100);
    expect(chiNui.soDo.kheDem).toBeGreaterThan(800);
    for (let i = 0; i < chiNui.vach.mau.length; i += 3) expect([...chiNui.vach.mau.slice(i, i + 3)]).toEqual([...MAU.khe]);
  });
  it('phía TRONG (sườn cao) là VÁCH ĐÁ DỰNG ĐỨNG cao >= 3,5 m, đứng sát mép đường; phía ngoài vẫn ta luy / kè', () => {
    expect(h.soDo.vachDaMet).toBeGreaterThan(1500);
    const v = h.mat.vt;
    let dem = 0;
    let caoNhat = 0;
    for (let i = 0; i < v.length; i += 9) {
      if (!la(i, MAU.daToi)) continue;
      dem += 1;
      // Ô chân vách gần THẲNG ĐỨNG: pháp tuyến gần nằm ngang (nghiêng quá 75 độ so với mặt bằng).
      const [ux, uy, uz, wx, wy, wz] = [v[i + 3] - v[i], v[i + 4] - v[i + 1], v[i + 5] - v[i + 2], v[i + 6] - v[i], v[i + 7] - v[i + 1], v[i + 8] - v[i + 2]];
      const [nx, ny, nz] = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      expect(Math.abs(ny) / Math.hypot(nx, ny, nz)).toBeLessThan(Math.cos((75 * Math.PI) / 180));
      caoNhat = Math.max(caoNhat, Math.max(v[i + 1], v[i + 4], v[i + 7]) - Math.min(v[i + 1], v[i + 4], v[i + 7]));
    }
    expect(dem).toBeGreaterThan(200);
    // Chân vách (sẫm) chiếm 45-60 % chiều cao: vách thấp nhất 3,5 m thì chân đã >= 1,5 m.
    expect(caoNhat).toBeGreaterThan(1.5);
    // Đường thường không có vách.
    const thuong = dungHinhDuong(ds.filter((_, i) => !lenNui.includes(i)), (x, z) => caoTai(d, x, z));
    expect(thuong.soDo.vachDaMet).toBe(0);
  });
});

describe('lưới đường', () => {
  it('MẶT ĐI KHÔNG BAO GIỜ thấp hơn đất (tâm + đỉnh mọi tam giác, trừ ta luy / bó vỉa / kè)', () => {
    let chim = Infinity;
    for (let i = 0; i < h.mat.vt.length; i += 9) {
      if (la(i, MAU.taLuy) || la(i, MAU.boVia) || la(i, MAU.ke) || la(i, MAU.da) || la(i, MAU.daToi)) continue;
      const v = h.mat.vt;
      const tam = [(v[i] + v[i + 3] + v[i + 6]) / 3, (v[i + 1] + v[i + 4] + v[i + 7]) / 3, (v[i + 2] + v[i + 5] + v[i + 8]) / 3];
      for (const [x, y, z] of [tam, [v[i], v[i + 1], v[i + 2]], [v[i + 3], v[i + 4], v[i + 5]]]) chim = Math.min(chim, y - caoTai(d, x, z));
    }
    expect(chim).toBeGreaterThan(NANG_MAT - 0.05);
  });
  it('mặt cắt ngang PHẲNG: hai mép một mặt cắt đường nhựa cùng độ cao', () => {
    let lech = 0;
    // Mỗi ô là HAI tam giác liên tiếp (a, c, b) rồi (b, c, e): ở tam giác THỨ NHẤT, a và b là hai mép của cùng một mặt cắt. Mặt tròn
    // nút giao (tam giác lẻ, cuối mảng) không xét.
    const het = h.mat.vt.length - h.soDo.soNut * 20 * 9;
    let dem = 0;
    for (let i = 0; i < het; i += 18) {
      if (!la(i, MAU.nhua)) continue;
      // Thứ tự đỉnh có thể đã bị đảo để tam giác ngửa lên - lấy cặp đỉnh gần độ cao nhau nhất (hai mép cùng mặt cắt).
      const [y0, y1, y2] = [h.mat.vt[i + 1], h.mat.vt[i + 4], h.mat.vt[i + 7]];
      lech = Math.max(lech, Math.min(Math.abs(y0 - y1), Math.abs(y1 - y2), Math.abs(y0 - y2)));
      dem += 1;
    }
    expect(dem).toBeGreaterThan(1000);
    expect(lech).toBeLessThan(0.001);
  });
  it('vỉa hè cao hơn lòng đường đúng bó vỉa; có rãnh, miệng cống, ta luy, kè ở sườn dốc', () => {
    expect(CAO_BO_VIA).toBe(0.15);
    expect(h.soDo.congDem).toBeGreaterThan(500);
    expect(h.soDo.taLuyCaoNhat).toBeGreaterThan(1);
    expect(DOC_TA_LUY).toBeGreaterThanOrEqual(1.5);
    let coVia = false; let coRanh = false;
    for (let i = 0; i < h.mat.mau.length && !(coVia && coRanh); i += 9) { coVia ||= la(i, MAU.via); coRanh ||= la(i, MAU.ranh); }
    expect(coVia && coRanh).toBe(true);
  });
  it('vạch: tim VÀNG trên đường rộng; số nút giao đúng; ngân sách tam giác', () => {
    let vang = 0;
    for (let i = 0; i < h.vach.mau.length; i += 9) if (Math.abs(h.vach.mau[i] - MAU.vang[0]) < 1e-6) vang += 1;
    expect(vang).toBeGreaterThan(1000);
    expect(h.soDo.soNut).toBeGreaterThan(200);
    // Gộp mặt cắt: bỏ quá nửa số mặt cắt lấy mẫu.
    expect(h.soDo.soMatCat).toBeLessThan(h.soDo.soMatCatGoc * 0.5);
    expect((h.mat.vt.length + h.vach.vt.length + h.cong.vt.length) / 9).toBeLessThan(110000);
  });
  it('mặt đi tra từ lưới trùng độ cao tam giác', () => {
    const md = taoMatDi(h.mat.vt);
    for (const i of [0, 9000, 90000, 180000]) {
      if (la(i, MAU.boVia) || la(i, MAU.ke)) continue;
      const v = h.mat.vt;
      const [x, y, z] = [(v[i] + v[i + 3] + v[i + 6]) / 3, (v[i + 1] + v[i + 4] + v[i + 7]) / 3, (v[i + 2] + v[i + 5] + v[i + 8]) / 3];
      expect(md(x, z)).not.toBeNull();
      expect(md(x, z) as number).toBeGreaterThanOrEqual(y - 0.05);
    }
  });
  it('đường lớn nằm trên ở nút giao (hạng), chỉ mục tính cả vỉa hè', () => {
    expect(hangDuong({ cap: 'secondary', rong: 16 })).toBeGreaterThan(hangDuong({ cap: 'residential', rong: 6 }));
    const cm = taoChiMucDuong(ds);
    const d948 = ds.find((q) => q.ten === 'Đường tỉnh 948' && (q.viaHe ?? 0) > 0)!;
    const [a, b] = [d948.diem[0], d948.diem[1]];
    const dl = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, nz] = [-(b[1] - a[1]) / dl, (b[0] - a[0]) / dl];
    const giua = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // Đứng trên hè (ngoài lòng đường 16 m, trong 21 m): vẫn tính là "trên đường" (nhà, cây không mọc ở đây).
    expect(cm.tren(giua[0] + nx * 9.5, giua[1] + nz * 9.5)).toBe(true);
  });
});

describe('xe', () => {
  it('mã nguồn: xe chặn cả khi LÙI; dò tường ở mũi / đuôi; nghiêng theo dốc', () => {
    const ma = nguonGame();
    expect(ma).toContain('const [hx, hz] = lui ? [-fx, -fz] : [fx, fz];');
    expect(ma).toContain('vl.tiaTuong(vGoc, vTam, can, true)');
    expect(ma).toContain('x.nhom.rotation.set(xePitch, huongNv, nghieng + xeRoll);');
    expect(readFileSync('src/the-gioi/xe-co.ts', 'utf8')).toContain('x.hinh.rotation.set(Math.atan2(hT - hS, 2 * L)');
    expect(ma).toContain('if (hinhDuongVl) vl.themLuoi(...luoiCua(hinhDuongVl), null, true);');
    expect(readFileSync('src/loi/vat-ly.ts', 'utf8')).toContain('RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES');
  });
});

describe('vật lý: cạnh trong và hướng tam giác (15/10)', () => {
  it('mọi tam giác nằm ngang của mặt đi ngửa lên (FIX_INTERNAL_EDGES coi lưới là có hướng)', () => {
    let up = 0; let down = 0;
    for (let i = 0; i < h.mat.vt.length; i += 9) {
      const v = h.mat.vt;
      const ny = (v[i + 5] - v[i + 2]) * (v[i + 6] - v[i]) - (v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]);
      if (ny > 1e-6) up += 1; else if (ny < -1e-6) down += 1;
    }
    expect(down).toBe(0);
    expect(up).toBeGreaterThan(10000);
  });
  it('mã nguồn: heightfield và lưới đường bật FIX_INTERNAL_EDGES', () => {
    const vl = readFileSync('src/loi/vat-ly.ts', 'utf8');
    expect(vl).toContain('RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES');
    expect(vl).toContain('RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES');
  });
});
