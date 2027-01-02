/**
 * HÌNH HỌC ĐƯỜNG SÁ (đợt 3 ngày 14/10/2026, Phase 3) - phần THUẦN (không three.js, không DOM), thử được trong Node trên dữ liệu thật.
 *
 * Bản trước (`dungDuong` đợt 2) bám địa hình ở TỪNG đỉnh của mặt cắt ngang: mặt đường nghiêng theo sườn, gồ theo lưới 30 m, và -
 * do `caoTai` cũ nội suy song tuyến lệch khỏi lưới hiển thị - đất trồi xuyên mặt đường ở nhiều chỗ. Bản này làm như đường thật:
 *  1. MẶT CẮT NGANG PHẲNG. Độ cao một mặt cắt = độ cao CAO NHẤT của địa hình dưới cả bề rộng (đường + vỉa hè) -> không chỗ nào đất
 *     trồi qua; dọc tuyến làm MƯỢT (trung bình trượt rồi lại kẹp >= đỉnh địa hình) -> xe và người không nảy.
 *  2. TA LUY: mép ngoài cùng nối xuống mặt đất bằng một dải đất dốc 1:1 ("ụ đất đắp") - không còn khe hở giữa đường và đất.
 *  3. VỈA HÈ cho đường lớn trong khu dân cư: bó vỉa cao `CAO_BO_VIA`, mặt hè rộng `VIA_HE`, rãnh bê tông sát bó vỉa, miệng cống
 *     mỗi `CACH_CONG` mét.
 *  4. NÚT GIAO: các đường chung một nút được nâng về cùng độ cao trong bán kính nút, trải một mặt nhựa tròn chung; trong nút KHÔNG
 *     vẽ vạch (không còn vạch đè lên nhau); vạch dừng ở làn tới nút, vạch người đi bộ trên đường lớn.
 *  5. VẠCH SƠN: đường rộng (>= 10 m) - tim VÀNG nét đứt NGẮN (2 m sơn / 4 m nghỉ) + hai vạch mép trắng liền; đường vừa (6,5-10 m) -
 *     tim trắng nét đứt 3 m / 5 m.
 *  6. GỘP MẶT CẮT: lấy mẫu 4 m rồi bỏ những mặt cắt thẳng hàng (lệch dưới 4 cm cao, 15 cm ngang) - đường thẳng phẳng còn vài mặt cắt.
 * Hướng: X đông, Z nam, Y lên. Pháp tuyến n = (-tz, tx) chỉ sang PHẢI của chiều đi theo thứ tự điểm.
 */
import { coVachSon, kheCoGian, matCua, mauHienThi } from './loai-mat';
import { dsVachTim, gachTai, MAU_GACH, type DoanGach, type VachKe } from './vach-gach';
export interface DuongVao {
  cap: string; rong: number; ten: string | null; diem: Array<[number, number]>; viaHe?: number; nui?: boolean; ngoaiXa?: boolean;
  /** Đợt 7 (studio): bề ngang rãnh sát bó vỉa (m, mặc định 0,4), độ sâu rãnh (m, mặc định 1 cm), khoảng cách miệng cống (m, 0 = không). */
  ranh?: number; sauRanh?: number; cachCong?: number;
  /** Đợt 9 Q10 (Z6): mặt đường studio đặt (`loi/loai-mat.ts`) + mặt nền khi "Đang thi công". */
  mat?: string; matNen?: string;
  /** Đợt 9 Q10: dải phân cách GIỮA thì bỏ vạch tim đường. */
  phanCach?: { viTri: string } | null;
  /** Đợt 9 Q10 (P11): vạch kẻ tùy chỉnh + kiểu gạch vỉa hè (cả tuyến / từng đoạn) - `loi/vach-gach.ts`. */
  vachKe?: VachKe | null; gachHe?: string; gachHeDoan?: DoanGach[];
}

export const NANG_MAT = 0.15;
export const VIA_HE = 2.5;
export const CAO_BO_VIA = 0.15;
export const BUOC = 4;
export const CACH_CONG = 24;
/** Ta luy dài nhất (mét ngang): xa hơn thì dải đất cắm thẳng xuống (vực, bờ sông). */
const TA_LUY_MAX = 18;
/** Ta luy: ngang / cao. */
export const DOC_TA_LUY = 1.5;

/** `via` (đợt 4 Phase A8): gạch vỉa hè CAM phổ biến ở Việt Nam - màu này còn là KHOÁ để shader vẽ hoa văn gạch (`duong-nha.ts`). */
export const MAU = {
  nhua: [0.31, 0.32, 0.345], beTong: [0.54, 0.545, 0.53], dat: [0.6, 0.52, 0.4], via: [0.79, 0.43, 0.22], boVia: [0.79, 0.775, 0.74],
  ranh: [0.43, 0.425, 0.4], taLuy: [0.42, 0.43, 0.29], ke: [0.52, 0.5, 0.46], trang: [0.91, 0.9, 0.86], vang: [0.95, 0.75, 0.15], cong: [0.16, 0.17, 0.18],
  /** Vách đá dựng đứng phía trong đường lên núi: hai tông (chân sẫm, đỉnh sáng) + khe co giãn của mặt bê tông. */
  da: [0.47, 0.44, 0.4], daToi: [0.36, 0.34, 0.31], khe: [0.38, 0.385, 0.37],
} as const;
type Mau = readonly [number, number, number] | readonly number[];

/** Đường lên Núi Cấm - Chùa Vạn Linh (`nui`) là đường BÊ TÔNG dù rộng (đợt 3 ngày 15/10/2026, người dùng xác nhận). */
export const laNhua = (d: Pick<DuongVao, 'rong' | 'nui'>): boolean => d.rong >= 6.5 && !d.nui;
/** Vách đá phía trong đường lên núi: thấp nhất / cao nhất so với mặt đường (m), và độ chênh hai bên đường (m) mới coi là sườn núi. */
export const VACH_DA = { thap: 3.5, cao: 16, chenh: 1.2 } as const;
/** Hạng để xếp chồng ở nút giao: đường lớn hơn nằm trên (cao hơn vài cm) - không z-fighting giữa hai mặt đường. */
const HANG: Record<string, number> = { motorway: 6, 'huong-lo': 3, trunk: 5, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, service: 1, track: 0, path: 0, footway: 0, steps: 0 };
export const hangDuong = (d: Pick<DuongVao, 'cap' | 'rong'>): number => Math.max(HANG[d.cap] ?? 1, d.rong >= 10 ? 4 : 0);
/** Mỗi hạng cao hơn ngần này (m). Nhỏ thôi: chênh ở mép mặt nút là một BẬC xe phải leo (đo 14/10: 1,2 cm / hạng + 2 cm = bậc 7 cm, xe giật). */
export const CAO_MOI_HANG = 0.004;

export interface KhoHinh { vt: number[]; mau: number[] }
export interface HinhDuong {
  /** Mặt đi được + bó vỉa + ta luy (một lưới, màu theo đỉnh). Cũng là nguồn của `taoMatDi`. */
  mat: KhoHinh;
  /** Vạch sơn (trắng / vàng). */
  vach: KhoHinh;
  /** Miệng cống. */
  cong: KhoHinh;
  /** Số đo để thử / báo cáo. */
  soDo: { soMatCat: number; soMatCatGoc: number; soNut: number; taLuyCaoNhat: number; /** Kè đá đứng cao nhất (sườn dốc hơn 45 độ). */ keCaoNhat: number; congDem: number; /** Đường lên núi: mét dài có vách đá phía trong + số khe co giãn. */ vachDaMet: number; kheDem: number };
}

const khoaDiem = (p: readonly [number, number]) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;

interface Mc { x: number; z: number; nx: number; nz: number; s: number; hMax: number; h: number; nut: number }

/** Lấy mẫu dọc tuyến mỗi `BUOC` mét, GIỮ các đỉnh gốc (nút giao nằm trên đỉnh gốc). */
const layMau = (diem: Array<[number, number]>): Array<{ x: number; z: number; goc: string | null }> => {
  const ra: Array<{ x: number; z: number; goc: string | null }> = [];
  for (let i = 0; i < diem.length - 1; i += 1) {
    const [x0, z0] = diem[i];
    const [x1, z1] = diem[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / BUOC));
    for (let k = 0; k < n; k += 1) ra.push({ x: x0 + ((x1 - x0) * k) / n, z: z0 + ((z1 - z0) * k) / n, goc: k === 0 ? khoaDiem(diem[i]) : null });
  }
  const cuoi = diem[diem.length - 1];
  ra.push({ x: cuoi[0], z: cuoi[1], goc: khoaDiem(cuoi) });
  return ra;
};

const truotTb = (a: number[], r: number): number[] => a.map((_, i) => {
  let t = 0;
  let n = 0;
  for (let k = Math.max(0, i - r); k <= Math.min(a.length - 1, i + r); k += 1) { t += a[k]; n += 1; }
  return t / n;
});

/** Đổi thứ tự đỉnh của các tam giác úp (pháp tuyến y < 0) cho ngửa lên. THUẦN, sửa tại chỗ. */
export const datHuongLen = (vt: number[]): void => {
  for (let i = 0; i + 8 < vt.length; i += 9) {
    const [ux, uz, wx, wz] = [vt[i + 3] - vt[i], vt[i + 5] - vt[i + 2], vt[i + 6] - vt[i], vt[i + 8] - vt[i + 2]];
    // Thành phần y của (u x w) = uz * wx - ux * wz.
    if (uz * wx - ux * wz < 0) for (let k = 0; k < 3; k += 1) { const t = vt[i + 3 + k]; vt[i + 3 + k] = vt[i + 6 + k]; vt[i + 6 + k] = t; }
  }
};

export const dungHinhDuong = (ds: readonly DuongVao[], caoTai: (x: number, z: number) => number): HinhDuong => {
  // ---- 1. Nút giao: đỉnh gốc dùng chung bởi >= 2 đường (hoặc hai lần trong một đường vòng).
  const demNut = new Map<string, number>();
  for (const d of ds) for (const p of new Set(d.diem.map(khoaDiem))) demNut.set(p, (demNut.get(p) ?? 0) + 1);
  const nut = new Map<string, { id: number; x: number; z: number; r: number; h: number; hang: number; nhua: boolean; mau: Mau | null; hangMat: number }>();
  for (const d of ds) {
    for (const p of d.diem) {
      const k = khoaDiem(p);
      if ((demNut.get(k) ?? 0) < 2) continue;
      const cu = nut.get(k) ?? { id: nut.size, x: p[0], z: p[1], r: 0, h: -Infinity, hang: 0, nhua: false, mau: null, hangMat: -1 };
      cu.r = Math.max(cu.r, d.rong / 2 + 0.6);
      cu.hang = Math.max(cu.hang, hangDuong(d));
      cu.nhua = cu.nhua || (d.mat === undefined ? laNhua(d) : coVachSon(matCua(d)));
      // Đợt 9 Q10 (P11): mặt chung của nút = mặt của đường HẠNG CAO NHẤT tới nút (bằng hạng: nhựa > mặt cứng khác > đất) - ngã ba ba
      // loại mặt liền một miếng, không chồng ba màu.
      const hm = hangDuong(d) * 3 + (matCua(d) === 'nhua' ? 2 : coVachSon(matCua(d)) ? 1 : 0);
      if (hm > cu.hangMat) { cu.hangMat = hm; cu.mau = mauHienThi(d) as Mau; }
      nut.set(k, cu);
    }
  }
  const dsNut = [...nut.values()];

  // ---- 2. Mặt cắt + độ cao thô (đỉnh địa hình dưới cả bề rộng).
  const tuyen = ds.map((d) => {
    const via = d.viaHe ?? 0;
    const b = d.rong / 2 + via;
    const mau = layMau(d.diem);
    const so = Math.max(3, Math.ceil((2 * b) / 1.25) + 1);
    const mc: Mc[] = mau.map((q, i) => {
      const a = mau[Math.max(0, i - 1)];
      const c = mau[Math.min(mau.length - 1, i + 1)];
      const [tx, tz] = [c.x - a.x, c.z - a.z];
      const dl = Math.hypot(tx, tz) || 1;
      const [nx, nz] = [-tz / dl, tx / dl];
      let hMax = -Infinity;
      for (let k = 0; k < so; k += 1) { const o = -b + (2 * b * k) / (so - 1); hMax = Math.max(hMax, caoTai(q.x + nx * o, q.z + nz * o)); }
      return { x: q.x, z: q.z, nx, nz, s: 0, hMax, h: hMax, nut: q.goc && nut.has(q.goc) ? (nut.get(q.goc) as { id: number }).id : -1 };
    });
    for (let i = 1; i < mc.length; i += 1) mc[i].s = mc[i - 1].s + Math.hypot(mc[i].x - mc[i - 1].x, mc[i].z - mc[i - 1].z);
    // Làm mượt dọc tuyến: trung bình trượt +-12 m rồi kẹp >= đỉnh địa hình, hai lượt.
    // Mỗi ô mặt đường trải từ mặt cắt i tới i + 1: đất giữa hai mặt cắt có thể cao hơn cả hai - kẹp theo đỉnh của CẢ hai mặt cắt kề.
    const san = mc.map((m, i) => Math.max(m.hMax, mc[Math.max(0, i - 1)].hMax, mc[Math.min(mc.length - 1, i + 1)].hMax));
    mc.forEach((m, i) => { m.hMax = san[i]; });
    let h = mc.map((m) => m.hMax);
    for (let l = 0; l < 2; l += 1) h = truotTb(h, l === 0 ? 3 : 1).map((v, i) => Math.max(v, mc[i].hMax));
    mc.forEach((m, i) => { m.h = h[i]; });
    return { d, via, mc };
  });

  // ---- 3. Nút giao chung một độ cao: lấy cao nhất của các đường tới nút; mỗi đường dốc lên nút tối đa 10%.
  for (const t of tuyen) for (const m of t.mc) if (m.nut >= 0) dsNut[m.nut].h = Math.max(dsNut[m.nut].h, m.h);
  // Mặt tròn của nút phủ cả góc giữa các nhánh (chỗ không đường nào lấy mẫu) - kẹp thêm theo đỉnh địa hình dưới cả mặt tròn.
  for (const n of dsNut) {
    if (n.h === -Infinity) continue;
    for (let k = 0; k < 16; k += 1) for (const f of [0.5, 1]) n.h = Math.max(n.h, caoTai(n.x + Math.cos((k / 16) * Math.PI * 2) * n.r * f, n.z + Math.sin((k / 16) * Math.PI * 2) * n.r * f));
  }
  for (const t of tuyen) {
    const moc = t.mc.filter((m) => m.nut >= 0);
    if (!moc.length) continue;
    for (const m of t.mc) {
      for (const n of moc) {
        const kc = Math.abs(m.s - n.s);
        if (kc < 40) m.h = Math.max(m.h, dsNut[n.nut].h - Math.max(0, kc - dsNut[n.nut].r) * 0.1);
      }
    }
  }

  const mat: KhoHinh = { vt: [], mau: [] };
  const vach: KhoHinh = { vt: [], mau: [] };
  const cong: KhoHinh = { vt: [], mau: [] };
  type D3 = [number, number, number];
  const tg = (k: KhoHinh, a: D3, b: D3, c: D3, m: Mau) => { k.vt.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i += 1) k.mau.push(m[0], m[1], m[2]); };
  const tu = (k: KhoHinh, a: D3, b: D3, c: D3, e: D3, m: Mau) => { tg(k, a, c, b, m); tg(k, b, c, e, m); };
  let soMatCat = 0;
  let soMatCatGoc = 0;
  let taLuyCaoNhat = 0;
  let keCaoNhat = 0;
  let congDem = 0;
  let vachDaMet = 0;
  let kheDem = 0;
  /** Nhiễu tất định theo quãng đường dọc tuyến: mặt cắt chung của hai ô kề nhau lấy cùng một giá trị - vách liền, không hở. */
  const nhieu = (s: number, k: number) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

  for (const { d, via, mc } of tuyen) {
    soMatCatGoc += mc.length;
    const a = d.rong / 2;
    const b = a + via;
    const tren = hangDuong(d) * CAO_MOI_HANG;
    // Đợt 9 Q10 (Z6): mặt studio đặt (không đặt: như cũ - nhựa / bê tông / đất theo bề rộng).
    const mauMat = mauHienThi(d) as Mau;
    const loaiMat = matCua(d);
    const Y = (m: Mc) => m.h + NANG_MAT + tren;
    // Khoảng cách tới nút gần nhất dọc tuyến + bán kính nút đó.
    const moc = mc.filter((m) => m.nut >= 0);
    const trongNut = (m: Mc, them = 0) => moc.some((n) => Math.abs(m.s - n.s) < dsNut[n.nut].r + them);
    // Chân ta luy hai bên.
    // Chân ta luy hai bên. Sườn dốc hơn 45 độ (ta luy 1:1 dài tới TA_LUY_MAX vẫn chưa chạm đất) thì dựng KÈ ĐÁ đứng ngay mép.
    const chan = (m: Mc, ben: number): { t: number; y: number; ke: boolean } => {
      const y = Y(m) + (via ? CAO_BO_VIA : 0);
      const [ex, ez] = [m.x + m.nx * b * ben, m.z + m.nz * b * ben];
      // Dốc 1:1,5 (34 độ) - dưới góc leo tối đa 45 độ của bộ điều khiển nhân vật, người và xe đi lên / xuống ta luy được.
      let t = Math.max(0.3, (y - caoTai(ex, ez)) * DOC_TA_LUY);
      for (let k = 0; k < 6; k += 1) t = Math.min(TA_LUY_MAX, Math.max(0.3, (y - caoTai(ex + m.nx * ben * t, ez + m.nz * ben * t)) * DOC_TA_LUY));
      const day = caoTai(ex + m.nx * ben * t, ez + m.nz * ben * t);
      if (y - t / DOC_TA_LUY - day > 0.5) return { t: 0.05, y: caoTai(ex, ez) - 0.3, ke: true };
      return { t, y: day - 0.3, ke: false };
    };
    // ---- Gộp mặt cắt thẳng hàng.
    const giu: number[] = [0];
    for (let i = 1; i < mc.length; i += 1) {
      const k = giu[giu.length - 1];
      if (i === mc.length - 1 || mc[i].nut >= 0 || mc[i + 1].nut >= 0 || trongNut(mc[i], 6) !== trongNut(mc[k], 6)) { giu.push(i); continue; }
      // Thử nối k -> i + 1: mọi mặt cắt ở giữa phải nằm trên dây cung trong sai số.
      const j = i + 1;
      let duoc = true;
      for (let m = k + 1; m < j && duoc; m += 1) {
        const f = (mc[m].s - mc[k].s) / (mc[j].s - mc[k].s || 1);
        const [lx, lz, lh] = [mc[k].x + (mc[j].x - mc[k].x) * f, mc[k].z + (mc[j].z - mc[k].z) * f, mc[k].h + (mc[j].h - mc[k].h) * f];
        if (Math.abs(lh - mc[m].h) > 0.04 || Math.hypot(lx - mc[m].x, lz - mc[m].z) > 0.15 || mc[j].s - mc[k].s > 60) duoc = false;
      }
      if (!duoc) giu.push(i);
    }
    soMatCat += giu.length;
    const chanTruoc = new Map<number, { t: number; y: number; ke: boolean }[]>();
    const layChan = (i: number) => chanTruoc.get(i) ?? chanTruoc.set(i, [chan(mc[i], -1), chan(mc[i], 1)]).get(i)!;
    const diemO = (m: Mc, o: number, y: number): D3 => [m.x + m.nx * o, y, m.z + m.nz * o];
    // Đường lên núi: bên nào đất CAO hơn (đo cách mép 12 m, làm mượt +-5 mặt cắt cho khỏi đổi bên lắt nhắt) là phía TRONG - dựng vách
    // đá dựng đứng thay ta luy. Đất hai bên chênh dưới `VACH_DA.chenh` (đoạn bằng) thì giữ ta luy như mọi đường.
    const benTrong = d.nui
      ? truotTb(mc.map((m) => caoTai(m.x + m.nx * (a + 12), m.z + m.nz * (a + 12)) - caoTai(m.x - m.nx * (a + 12), m.z - m.nz * (a + 12))), 5)
        .map((c) => (Math.abs(c) < VACH_DA.chenh ? 0 : Math.sign(c)))
      : null;
    /** Vách tại một mặt cắt: chân, lưng chừng, đỉnh, gờ đá trên đỉnh; rồi điểm lưng vách (cỏ) cắm vào sườn. */
    const vachTai = (m: Mc, ben: number, y: number): D3[] => {
      const dinh = Math.min(y + VACH_DA.cao, Math.max(y + VACH_DA.thap, caoTai(m.x + m.nx * ben * (a + 10), m.z + m.nz * ben * (a + 10)) + 1.5));
      const giua = y + (dinh - y) * (0.45 + 0.15 * nhieu(m.s, 1));
      const lung = a + 6.6;
      return [
        diemO(m, (a + 0.02) * ben, y - 0.05),
        diemO(m, (a + 0.1 + 0.35 * nhieu(m.s, 2)) * ben, giua),
        diemO(m, (a + 0.25 + 0.4 * nhieu(m.s, 3)) * ben, dinh),
        diemO(m, (a + 1.4) * ben, dinh - 0.25),
        diemO(m, lung * ben, Math.max(dinh - 1.5, caoTai(m.x + m.nx * ben * lung, m.z + m.nz * ben * lung) - 0.5)),
      ];
    };
    for (let q = 0; q < giu.length - 1; q += 1) {
      const [m0, m1] = [mc[giu[q]], mc[giu[q + 1]]];
      const [y0, y1] = [Y(m0), Y(m1)];
      const coVia = via > 0 && !trongNut(m0) && !trongNut(m1);
      const ranh = via > 0 ? Math.min(d.ranh ?? 0.4, a * 0.4) : 0;
      const sauRanh = d.sauRanh ?? 0.01;
      // Mặt đường (giữa hai rãnh).
      tu(mat, diemO(m0, -a + ranh, y0), diemO(m0, a - ranh, y0), diemO(m1, -a + ranh, y1), diemO(m1, a - ranh, y1), mauMat);
      if (via > 0) {
        for (const ben of [-1, 1]) {
          // Rãnh bê tông sát bó vỉa.
          const [p0, p1] = ben < 0 ? [-a, -a + ranh] : [a - ranh, a];
          tu(mat, diemO(m0, p0, y0 - sauRanh), diemO(m0, p1, y0 - sauRanh), diemO(m1, p0, y1 - sauRanh), diemO(m1, p1, y1 - sauRanh), MAU.ranh);
          // Đợt 7: rãnh SÂU (studio đặt) - vách phía lòng đường để không thấy khe hở giữa mặt nhựa và đáy rãnh.
          if (sauRanh > 0.03) { const pt = ben < 0 ? p1 : p0; tu(mat, diemO(m0, pt, y0 - sauRanh), diemO(m0, pt, y0), diemO(m1, pt, y1 - sauRanh), diemO(m1, pt, y1), MAU.ke); }
          if (!coVia) continue;
          // Bó vỉa (mặt đứng) + mặt hè.
          const [vi, vo] = ben < 0 ? [-a, -b] : [a, b];
          // Đợt 9 Q3 (Z13): mặt đứng bó vỉa quay RA LÒNG ĐƯỜNG ở CẢ HAI bên (trước đây một bên ngược - `FIX_INTERNAL_EDGES` coi lưới có
          // hướng nên bước từ lòng đường lên hè bên đó chạm mặt sau, viên nang vướng mép như ở bậc cổng).
          if (ben < 0) tu(mat, diemO(m0, vi, y0), diemO(m0, vi, y0 + CAO_BO_VIA), diemO(m1, vi, y1), diemO(m1, vi, y1 + CAO_BO_VIA), MAU.boVia);
          else tu(mat, diemO(m0, vi, y0 + CAO_BO_VIA), diemO(m0, vi, y0), diemO(m1, vi, y1 + CAO_BO_VIA), diemO(m1, vi, y1), MAU.boVia);
          tu(mat, diemO(m0, vi, y0 + CAO_BO_VIA), diemO(m0, vo, y0 + CAO_BO_VIA), diemO(m1, vi, y1 + CAO_BO_VIA), diemO(m1, vo, y1 + CAO_BO_VIA), MAU_GACH[gachTai(d, m0.s)]);
        }
      }
      // Ta luy hai bên: từ mép ngoài cùng (mặt hè nếu có, không thì mép đường) xuống chân. Trong vùng nút giao KHÔNG có ta luy - dải đất
      // của nhánh này sẽ chồi lên mặt nhánh kia (vệt chéo đo được ở ảnh 14/10).
      const [c0, c1] = [layChan(giu[q]), layChan(giu[q + 1])];
      const quaNut = trongNut(m0, 4) || trongNut(m1, 4);
      const trong = benTrong && benTrong[giu[q]] !== 0 && benTrong[giu[q]] === benTrong[giu[q + 1]] ? benTrong[giu[q]] : 0;
      if (trong && !quaNut) {
        const [v0, v1] = [vachTai(m0, trong, y0), vachTai(m1, trong, y1)];
        for (let k = 0; k < 4; k += 1) {
          // Chân sẫm, thân + gờ đỉnh màu đá, lưng vách màu cỏ như ta luy - không thành một dải xám rộng trông như làn đường thứ hai.
          const mauV = k === 0 ? MAU.daToi : k === 3 ? MAU.taLuy : MAU.da;
          if (trong < 0) tu(mat, v0[k + 1], v0[k], v1[k + 1], v1[k], mauV); else tu(mat, v0[k], v0[k + 1], v1[k], v1[k + 1], mauV);
        }
        vachDaMet += m1.s - m0.s;
      }
      for (const [ben, k] of quaNut ? [] : [[-1, 0], [1, 1]] as const) {
        if (ben === trong) continue;
        const ngoai = coVia ? b : a;
        const yT0 = y0 + (coVia ? CAO_BO_VIA : 0) - (via && !coVia ? 0.01 : 0);
        const yT1 = y1 + (coVia ? CAO_BO_VIA : 0) - (via && !coVia ? 0.01 : 0);
        const e0 = diemO(m0, ngoai * ben, yT0);
        const e1 = diemO(m1, ngoai * ben, yT1);
        const f0 = diemO(m0, (ngoai + c0[k].t) * ben, c0[k].y);
        const f1 = diemO(m1, (ngoai + c1[k].t) * ben, c1[k].y);
        taLuyCaoNhat = Math.max(taLuyCaoNhat, c0[k].ke ? 0 : yT0 - c0[k].y - 0.3);
        keCaoNhat = Math.max(keCaoNhat, c0[k].ke ? yT0 - c0[k].y - 0.3 : 0);
        const mauTl = c0[k].ke || c1[k].ke ? MAU.ke : MAU.taLuy;
        if (ben < 0) tu(mat, f0, e0, f1, e1, mauTl); else tu(mat, e0, f0, e1, f1, mauTl);
      }
    }

    // ---- Vạch sơn + miệng cống: chạy trên MẪU MỊN (khoảng cách thật), nâng 4,5 cm cho khỏi chìm vào mặt đã gộp.
    const NANG_VACH = 0.045;
    const dai = mc[mc.length - 1].s;
    const viTri = (s: number): { m: Mc; y: number } => {
      // Đoạn đầu tiên có mút cuối >= s. Tìm nhị phân (`s` tăng dần): dò từ đầu tuyến cho từng vạch sơn là phần nặng nhất khi dựng đường (LO-0130).
      let i = 0;
      let cuoi = Math.max(0, mc.length - 2);
      while (i < cuoi) { const g = (i + cuoi) >> 1; if (mc[g + 1].s < s) i = g + 1; else cuoi = g; }
      const u = mc[i]; const v = mc[i + 1] ?? u;
      const f = Math.max(0, Math.min(1, (s - u.s) / ((v.s - u.s) || 1)));
      const m: Mc = { x: u.x + (v.x - u.x) * f, z: u.z + (v.z - u.z) * f, nx: u.nx, nz: u.nz, s: u.s, hMax: u.hMax, h: u.h + (v.h - u.h) * f, nut: u.nut };
      return { m, y: Y(m) + NANG_VACH };
    };
    const dai2 = (s0: number, s1: number, o0: number, o1: number, mauV: Mau, kho = vach) => {
      const [p, q] = [viTri(s0), viTri(Math.min(dai, s1))];
      if (q.m.s - p.m.s < 0.05 && s1 - s0 > 0.05) return;
      tu(kho, diemO(p.m, o0, p.y), diemO(p.m, o1, p.y), diemO(q.m, o0, q.y), diemO(q.m, o1, q.y), mauV);
    };
    const tronNut = (s: number, them = 0) => moc.some((n) => Math.abs(s - n.s) < dsNut[n.nut].r + them);
    // KHE CO GIÃN cắt ngang mặt bê tông đổ từng tấm: đường lên núi mỗi 5 m; "Bê tông đúc" (studio, Z6) mỗi 10 m + khe dọc giữa khi
    // rộng >= 10 m. "Bê tông" (liền) không khe.
    const khe = kheCoGian(d);
    if (khe) {
      for (let s = khe.cach / 2; s < dai; s += khe.cach) if (!tronNut(s, 1)) { dai2(s, s + 0.06, -a + 0.05, a - 0.05, MAU.khe); kheDem += 1; }
      if (khe.doc) for (let s = 0; s < dai; s += 4) if (!tronNut(s, 1) && !tronNut(s + 4, 1)) dai2(s, s + 4, -0.03, 0.03, MAU.khe);
    }
    const vk = d.vachKe ?? null;
    if (vk ? coVachSon(loaiMat) : d.mat === undefined ? laNhua(d) : coVachSon(loaiMat) && d.rong >= 5 && !d.nui) {
      const rong = d.rong >= 10;
      const [son, nghi, mauTim] = rong ? [2, 4, MAU.vang] : [3, 5, MAU.trang];
      // Vạch tim: studio đặt (`vachKe`) thì theo đó; không thì như cũ theo bề rộng.
      if (d.phanCach?.viTri !== 'giua') {
        if (vk) for (const [s0, s1, o0, o1] of dsVachTim(vk, dai, (s) => tronNut(s, rong ? 5 : 1))) dai2(s0, s1, o0, o1, vk.mau === 'vang' ? MAU.vang : MAU.trang);
        else for (let s = 0; s < dai; s += son + nghi) if (!tronNut(s, rong ? 5 : 1) && !tronNut(s + son, rong ? 5 : 1)) dai2(s, s + son, -0.075, 0.075, mauTim);
      }
      if (vk ? vk.mep : rong) {
        for (const ben of [-1, 1]) {
          const o = (a - (via ? 0.55 : 0.3)) * ben;
          for (let s = 0; s < dai; s += 6) {
            const s1 = Math.min(dai, s + 6);
            if (!tronNut(s, 1) && !tronNut(s1, 1)) dai2(s, s1, o - 0.06, o + 0.06, MAU.trang);
          }
        }
      }
      // Vạch dừng (làn tới nút) + vạch người đi bộ (đường rộng) ở MỖI đầu tới một nút giao có đường nhựa khác.
      for (const n of moc) {
        const nn = dsNut[n.nut];
        if (!nn.nhua) continue;
        for (const chieu of [-1, 1]) {
          // chieu -1: xe đi theo chiều tăng thứ tự điểm tới nút (đến từ phía s nhỏ) - làn bên PHẢI là o > 0. Thứ tự gặp khi tới nút:
          // vạch dừng -> vạch người đi bộ (đường rộng) -> lòng nút.
          const dDung = nn.r + (rong ? 4.6 : 1.2);
          const sDung = n.s + chieu * dDung;
          if (sDung < 0.5 || sDung > dai - 0.5) continue;
          const mepD = vk?.dungToiVia ? 0.02 : 0.3;
          const [o0, o1] = chieu < 0 ? [0.1, a - mepD] : [-a + mepD, -0.1];
          dai2(Math.min(sDung, sDung - 0.4 * chieu), Math.max(sDung, sDung - 0.4 * chieu), o0, o1, MAU.trang);
          if (!rong) continue;
          const [z0, z1] = [n.s + chieu * (nn.r + 0.8), n.s + chieu * (nn.r + 3.8)].sort((x, y) => x - y);
          if (z0 < 0 || z1 > dai) continue;
          for (let o = -a + 0.8; o < a - 0.6; o += 1) dai2(z0, z1, o, o + 0.5, MAU.trang);
        }
      }
      // Miệng cống sát bó vỉa mỗi CACH_CONG mét (đợt 7: studio đặt khoảng cách + bề ngang theo rãnh; 0 = không cống).
      const cachCong = d.cachCong ?? CACH_CONG;
      const rongCong = Math.max(0.3, Math.min(d.ranh ?? 0.4, a * 0.4));
      if (via > 0 && cachCong > 0) {
        for (let s = cachCong / 2; s < dai; s += cachCong) {
          if (tronNut(s, 2)) continue;
          for (const ben of [-1, 1]) {
            const [o0, o1] = ben < 0 ? [-a + 0.02, -a + 0.02 + rongCong] : [a - 0.02 - rongCong, a - 0.02];
            const [p, q] = [viTri(s), viTri(s + 0.9)];
            tu(cong, diemO(p.m, o0, p.y - 0.035), diemO(p.m, o1, p.y - 0.035), diemO(q.m, o0, q.y - 0.035), diemO(q.m, o1, q.y - 0.035), MAU.cong);
            congDem += 1;
          }
        }
      }
    }
  }

  // ---- Mặt nhựa chung của nút giao: đa giác 20 cạnh, cao hơn mọi nhánh tới nút một chút.
  for (const n of dsNut) {
    if (n.h === -Infinity) continue;
    const y = n.h + NANG_MAT + n.hang * CAO_MOI_HANG + 0.006;
    const mauN = n.mau ?? (n.nhua ? MAU.nhua : MAU.beTong);
    const so = 20;
    for (let k = 0; k < so; k += 1) {
      const [g0, g1] = [(k / so) * Math.PI * 2, ((k + 1) / so) * Math.PI * 2];
      tg(mat, [n.x, y, n.z], [n.x + Math.cos(g1) * n.r, y, n.z + Math.sin(g1) * n.r], [n.x + Math.cos(g0) * n.r, y, n.z + Math.sin(g0) * n.r], mauN);
    }
  }
  // MỌI tam giác của mặt đi quay pháp tuyến LÊN (mặt đứng: ra ngoài tùy ý). Vật lý bật FIX_INTERNAL_EDGES - cờ đó coi lưới là CÓ
  // HƯỚNG; tam giác úp ngược bị coi như trần nhà và bộ điều khiển nhân vật không bao giờ báo "đứng đất" (đo 15/10/2026).
  datHuongLen(mat.vt);
  return { mat, vach, cong, soDo: { soMatCat, soMatCatGoc, soNut: dsNut.length, taLuyCaoNhat, keCaoNhat, congDem, vachDaMet, kheDem } };
};

/**
 * TUYẾN NGẮN NHẤT trên mạng đường (Dijkstra trên các đỉnh gốc dùng chung) từ đường gần điểm `den` nhất tới đường thỏa `tu`.
 * Dùng để tìm "Đường lên Núi Cấm - Chùa Vạn Linh": OpenStreetMap không đặt tên tuyến này - nó là chuỗi đường không tên nối Đường
 * tỉnh 948 lên chùa (đo 14/10: 6 đoạn, 5,5 km). Trả chỉ số các đường thuộc tuyến.
 */
export const tuyenNganNhat = (ds: readonly DuongVao[], tu: (d: DuongVao) => boolean, den: { x: number; z: number }): number[] => {
  const ke = new Map<string, Array<{ k: string; w: number; i: number }>>();
  const toaDo = new Map<string, [number, number]>();
  ds.forEach((d, i) => {
    for (let j = 0; j < d.diem.length - 1; j += 1) {
      const [a, b] = [khoaDiem(d.diem[j]), khoaDiem(d.diem[j + 1])];
      const w = Math.hypot(d.diem[j + 1][0] - d.diem[j][0], d.diem[j + 1][1] - d.diem[j][1]);
      (ke.get(a) ?? ke.set(a, []).get(a)!).push({ k: b, w, i });
      (ke.get(b) ?? ke.set(b, []).get(b)!).push({ k: a, w, i });
      toaDo.set(a, d.diem[j]); toaDo.set(b, d.diem[j + 1]);
    }
  });
  let batDau = '';
  let gan = Infinity;
  for (const [k, [x, z]] of toaDo) { const c = Math.hypot(x - den.x, z - den.z); if (c < gan) { gan = c; batDau = k; } }
  const dich = new Set<string>();
  ds.forEach((d) => { if (tu(d)) for (const p of d.diem) dich.add(khoaDiem(p)); });
  const kc = new Map<string, number>([[batDau, 0]]);
  const truoc = new Map<string, { k: string; i: number }>();
  const xong = new Set<string>();
  // Hàng đợi ưu tiên đơn giản (mạng vài nghìn đỉnh - đủ nhanh, chỉ chạy một lần lúc nạp).
  const doi: Array<[number, string]> = [[0, batDau]];
  let toi = '';
  while (doi.length) {
    let im = 0;
    for (let j = 1; j < doi.length; j += 1) if (doi[j][0] < doi[im][0]) im = j;
    const [dd, u] = doi.splice(im, 1)[0];
    if (xong.has(u)) continue;
    xong.add(u);
    if (dich.has(u)) { toi = u; break; }
    for (const e of ke.get(u) ?? []) {
      if (dd + e.w < (kc.get(e.k) ?? Infinity)) { kc.set(e.k, dd + e.w); truoc.set(e.k, { k: u, i: e.i }); doi.push([dd + e.w, e.k]); }
    }
  }
  const ra: number[] = [];
  for (let u = toi; truoc.has(u); u = (truoc.get(u) as { k: string }).k) {
    const i = (truoc.get(u) as { i: number }).i;
    if (!ra.includes(i)) ra.push(i);
  }
  return ra;
};
