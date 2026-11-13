/**
 * ST4 (13/11/2026): VẠCH KẺ MẶT ĐƯỜNG / MẶT BẰNG đặt tự do (decal) - phần THUẦN. Khác `vach-gach.ts` (vạch TIM / mép theo cả tuyến
 * đường): ở đây mỗi thao tác `vach-ke` là MỘT hình vẽ tại chỗ - nét thẳng / gấp khúc, cung, tròn, chữ nhật, dãy ô đỗ xe (90 / 60 / 45
 * độ), ô xe lăn, làn / ô xe buýt, mũi tên, vạch người đi bộ, chữ STOP / BUS, vạch dừng, đảo giao thông sơn kẻ.
 *
 * Hình ra là TAM GIÁC 2D (x, z) + lớp (0 nền màu, 1 nét trên nền) + màu sRGB; `luoiVachKe` phủ lên mặt (địa hình / mặt bằng) và
 * `gopVachTheoO` gộp mọi vạch của một ô 256 m thành MỘT lưới (trò chơi ST4g: một draw call mỗi ô). Đoạn dài chia <= 2 m để bám mặt.
 *
 * Quy ước hướng: `diem[0]` -> `diem[1]` là hướng đi `u`; bên TRÁI người đi theo `u` là `trai` = (u.z, -u.x) (trục z thế giới hướng nam).
 */
import { latMatLen, tamGiacHoa, type Diem } from './tam-giac';
import { lonNhat, nhoNhat } from './mang';

export const KIEU_VK = ['net', 'cung', 'tron', 'chu-nhat', 'o-do', 'o-xe-lan', 'o-bus', 'mui-ten', 'nguoi-di-bo', 'chu', 'vach-dung', 'dao'] as const;
export type KieuVk = (typeof KIEU_VK)[number];
export const NHAN_VK: Record<KieuVk, string> = {
  net: 'Nét thẳng / gấp khúc', cung: 'Cung tròn', tron: 'Vòng tròn', 'chu-nhat': 'Chữ nhật', 'o-do': 'Dãy ô đỗ xe', 'o-xe-lan': 'Ô đỗ xe lăn',
  'o-bus': 'Làn / ô xe buýt', 'mui-ten': 'Mũi tên', 'nguoi-di-bo': 'Vạch người đi bộ', chu: 'Chữ trên mặt đường', 'vach-dung': 'Vạch dừng', dao: 'Đảo giao thông (sơn kẻ)',
};
/** Số điểm phải bấm (0 = tự do: nét >= 2, đảo >= 3, Enter để xong). */
export const SO_DIEM_VK: Record<KieuVk, number> = { net: 0, cung: 3, tron: 2, 'chu-nhat': 2, 'o-do': 2, 'o-xe-lan': 2, 'o-bus': 2, 'mui-ten': 2, 'nguoi-di-bo': 2, chu: 2, 'vach-dung': 2, dao: 0 };
export const GOI_Y_DIEM_VK: Record<KieuVk, string> = {
  net: 'bấm từng điểm, Enter / nhấp đúp để xong', cung: 'điểm đầu, một điểm trên cung, điểm cuối', tron: 'tâm rồi một điểm trên vòng',
  'chu-nhat': 'hai đầu một cạnh (bề rộng ở bảng thuộc tính)', 'o-do': 'hai đầu đường ranh lối vào (ô xếp bên TRÁI hướng bấm)',
  'o-xe-lan': 'hai đầu cạnh lối vào của ô', 'o-bus': 'đầu và cuối làn', 'mui-ten': 'đuôi mũi tên rồi hướng mũi tên', 'nguoi-di-bo': 'hai bên mép đường (hướng người đi)',
  chu: 'chân chữ rồi hướng xe chạy tới', 'vach-dung': 'hai đầu vạch', dao: 'từng đỉnh của đảo, Enter để khép',
};

export const NET_VK = ['lien', 'dut', 'doi', 'doi-dut'] as const;
export type NetVk = (typeof NET_VK)[number];
export const NHAN_NET_VK: Record<NetVk, string> = { lien: 'Liền', dut: 'Đứt', doi: 'Đôi liền', 'doi-dut': 'Một liền một đứt' };
export const MAU_VK = ['trang', 'vang'] as const;
export type MauVk = (typeof MAU_VK)[number];
export const NHAN_MAU_VK: Record<MauVk, string> = { trang: 'Trắng', vang: 'Vàng' };
export const MUI_TEN_VK = ['thang', 'trai', 'phai', 'quay-dau', 'thang-trai', 'thang-phai', 'trai-phai'] as const;
export type MuiTenVk = (typeof MUI_TEN_VK)[number];
export const NHAN_MUI_TEN_VK: Record<MuiTenVk, string> = { thang: 'Đi thẳng', trai: 'Rẽ trái', phai: 'Rẽ phải', 'quay-dau': 'Quay đầu', 'thang-trai': 'Thẳng + rẽ trái', 'thang-phai': 'Thẳng + rẽ phải', 'trai-phai': 'Rẽ trái + rẽ phải' };
export const CHU_VK = ['STOP', 'BUS'] as const;
export type ChuVk = (typeof CHU_VK)[number];
export const GOC_O_DO = [90, 60, 45] as const;
export type GocODo = (typeof GOC_O_DO)[number];

export interface VachKeMat {
  kieu: KieuVk;
  diem: Diem[];
  mau?: MauVk;
  net?: NetVk;
  /** Bề rộng nét (m). */
  rong?: number;
  goc?: GocODo;
  /** Chiều dài ô đỗ / mũi tên / chữ (m). */
  dai?: number;
  /** Bề rộng ô đỗ / chữ nhật / làn buýt / vạch người đi bộ (m). */
  ngang?: number;
  muiTen?: MuiTenVk;
  chu?: ChuVk;
}

export const MAC_DINH_VK = { rong: 0.15, rongDung: 0.4, dai: { 'o-do': 5, 'o-xe-lan': 5, 'mui-ten': 5, chu: 2.5 }, ngang: { 'o-do': 2.5, 'o-xe-lan': 3.6, 'o-bus': 3.2, 'chu-nhat': 3, 'nguoi-di-bo': 4 }, son: 3, nghi: 5 } as const;
const MAU_SRGB = { trang: [0.93, 0.93, 0.9], vang: [0.96, 0.76, 0.16], xanh: [0.12, 0.36, 0.74] } as const;
type Mau3 = readonly [number, number, number];
/** Tách đoạn dài để bám mặt (m). */
export const DOAN_TOI_DA = 2;
/** Nâng vạch khỏi mặt (m) + mỗi lớp thêm một chút (nét trên nền xanh của ô xe lăn). */
export const NANG_VK = 0.035;
const NANG_LOP = 0.004;

/** Hình 2D: mỗi đỉnh (x, z, lớp) + màu sRGB. */
export interface HinhVk { dinh: number[]; mau: number[] }

const len = (a: Diem, b: Diem) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const taoBo = () => {
  const h: HinhVk = { dinh: [], mau: [] };
  const tg = (a: Diem, b: Diem, c: Diem, m: Mau3, lop = 0) => {
    for (const p of [a, b, c]) { h.dinh.push(p[0], p[1], lop); h.mau.push(m[0], m[1], m[2]); }
  };
  /** Dải chữ nhật dọc đoạn a -> b, rộng w (tách <= 2 m), kéo dài mỗi đầu `ke` để nối gấp khúc kín. */
  const dai = (a: Diem, b: Diem, w: number, m: Mau3, ke = 0, lop = 0) => {
    const l = len(a, b);
    if (l < 1e-4) return;
    const ux = (b[0] - a[0]) / l; const uz = (b[1] - a[1]) / l;
    const nx = uz * (w / 2); const nz = -ux * (w / 2);
    const a2: Diem = [a[0] - ux * ke, a[1] - uz * ke]; const L = l + ke * 2;
    const n = Math.max(1, Math.ceil(L / DOAN_TOI_DA));
    for (let k = 0; k < n; k += 1) {
      const t0 = (L * k) / n; const t1 = (L * (k + 1)) / n;
      const p0: Diem = [a2[0] + ux * t0, a2[1] + uz * t0]; const p1: Diem = [a2[0] + ux * t1, a2[1] + uz * t1];
      const q0: Diem = [p0[0] + nx, p0[1] + nz]; const q1: Diem = [p1[0] + nx, p1[1] + nz];
      const r0: Diem = [p0[0] - nx, p0[1] - nz]; const r1: Diem = [p1[0] - nx, p1[1] - nz];
      tg(q0, r0, r1, m, lop); tg(q0, r1, q1, m, lop);
    }
  };
  /** Đa giác đặc nhỏ (mũi tên, đầu ô). */
  const dac = (v: Diem[], m: Mau3, lop = 0) => { const t = tamGiacHoa(v); for (let i = 0; i < t.length; i += 3) tg(v[t[i]], v[t[i + 1]], v[t[i + 2]], m, lop); };
  /** Nét gấp khúc theo kiểu liền / đứt / đôi. */
  const net = (ds: Diem[], w: number, kieu: NetVk, m: Mau3, khep = false) => {
    const pts = khep && ds.length > 2 ? [...ds, ds[0]] : ds;
    const lech = (d: number): Diem[] => (d === 0 ? pts : lechGapKhuc(pts, d));
    const lien = (p: Diem[]) => { for (let i = 1; i < p.length; i += 1) dai(p[i - 1], p[i], w, m, w / 2); };
    const dut = (p: Diem[]) => { for (const [a, b] of catNetDut(p, MAC_DINH_VK.son, MAC_DINH_VK.nghi)) dai(a, b, w, m); };
    const k = w / 2 + 0.1;
    if (kieu === 'lien') lien(pts);
    else if (kieu === 'dut') dut(pts);
    else if (kieu === 'doi') { lien(lech(k)); lien(lech(-k)); }
    else { lien(lech(k)); dut(lech(-k)); }
  };
  return { h, tg, dai, dac, net };
};

/** Gấp khúc lệch ngang d m về bên TRÁI (d < 0: phải) - lệch từng đoạn, nối ở giao điểm trung bình hai pháp tuyến. */
export const lechGapKhuc = (p: readonly Diem[], d: number): Diem[] => {
  const n = p.length;
  const ph = (i: number): Diem => { const a = p[i]; const b = p[i + 1]; const l = len(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  return p.map((q, i) => {
    const a = i > 0 ? ph(i - 1) : ph(0); const b = i < n - 1 ? ph(i) : ph(n - 2);
    let mx = a[0] + b[0]; let mz = a[1] + b[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const cos = Math.max(0.3, mx * a[0] + mz * a[1]);
    return [q[0] + (mx * d) / cos, q[1] + (mz * d) / cos];
  });
};

/** Các đoạn sơn của nét đứt (sơn `son` m, nghỉ `nghi` m) dọc gấp khúc. */
export const catNetDut = (p: readonly Diem[], son: number, nghi: number): Array<[Diem, Diem]> => {
  const ra: Array<[Diem, Diem]> = [];
  let s = 0; // vị trí trong chu kỳ
  for (let i = 1; i < p.length; i += 1) {
    const a = p[i - 1]; const b = p[i]; const l = len(a, b);
    if (l < 1e-6) continue;
    let t = 0;
    while (t < l) {
      const chuKy = son + nghi;
      const trongSon = s < son;
      const conLai = trongSon ? son - s : chuKy - s;
      const buoc = Math.min(conLai, l - t);
      if (trongSon) ra.push([[a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l], [a[0] + ((b[0] - a[0]) * (t + buoc)) / l, a[1] + ((b[1] - a[1]) * (t + buoc)) / l]]);
      t += buoc; s = (s + buoc) % chuKy;
    }
  }
  return ra;
};

/** Cung qua ba điểm (đầu, giữa, cuối) -> gấp khúc <= 1 m mỗi đoạn. Ba điểm thẳng hàng -> đoạn thẳng. */
export const cungBaDiem = (a: Diem, b: Diem, c: Diem): Diem[] => {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-6) return [a, c];
  const s = (p: Diem) => p[0] * p[0] + p[1] * p[1];
  const ox = (s(a) * (b[1] - c[1]) + s(b) * (c[1] - a[1]) + s(c) * (a[1] - b[1])) / d;
  const oz = (s(a) * (c[0] - b[0]) + s(b) * (a[0] - c[0]) + s(c) * (b[0] - a[0])) / d;
  const r = Math.hypot(a[0] - ox, a[1] - oz);
  const g = (p: Diem) => Math.atan2(p[1] - oz, p[0] - ox);
  const ga = g(a); let gb = g(b); let gc = g(c);
  const chuan = (x: number) => { let y = x - ga; while (y < 0) y += Math.PI * 2; while (y >= Math.PI * 2) y -= Math.PI * 2; return y; };
  gb = chuan(gb); gc = chuan(gc);
  const quet = gb <= gc ? gc : gc - Math.PI * 2; // đi qua b
  const n = Math.max(4, Math.ceil(Math.abs(quet) * r));
  return Array.from({ length: n + 1 }, (_, i): Diem => [ox + Math.cos(ga + (quet * i) / n) * r, oz + Math.sin(ga + (quet * i) / n) * r]);
};

/** Nét chữ khối (ô 1 x 1, gốc dưới trái) cho STOP / BUS. */
const NET_CHU: Record<string, Diem[][]> = {
  S: [[[1, 1], [0, 1], [0, 0.5], [1, 0.5], [1, 0], [0, 0]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  O: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],
  P: [[[0, 0], [0, 1], [1, 1], [1, 0.5], [0, 0.5]]],
  B: [[[0, 0], [0, 1], [0.8, 1], [0.8, 0.5], [0, 0.5]], [[0, 0.5], [1, 0.5], [1, 0], [0, 0]]],
  U: [[[0, 1], [0, 0], [1, 0], [1, 1]]],
};

/** Đường tâm (tọa độ cục bộ: f dọc hướng, l sang TRÁI) của từng nhánh mũi tên dài L; mũi nhọn ở cuối mỗi nhánh. */
const nhanhMuiTen = (k: MuiTenVk, L: number): Diem[][] => {
  const g = L * 0.55;
  const thang: Diem[] = [[0, 0], [L - 1.2, 0]];
  const trai: Diem[] = [[0, 0], [g, 0], [g + 1.1, 1.1]];
  const phai: Diem[] = [[0, 0], [g, 0], [g + 1.1, -1.1]];
  const quay: Diem[] = [[0, 0], [g, 0], ...Array.from({ length: 7 }, (_, i): Diem => [g + Math.sin((Math.PI * (i + 1)) / 8) * 0.8, 0.8 - Math.cos((Math.PI * (i + 1)) / 8) * 0.8]), [g - 0.8, 1.6]];
  const m: Record<MuiTenVk, Diem[][]> = { thang: [thang], trai: [trai], phai: [phai], 'quay-dau': [quay], 'thang-trai': [thang, trai], 'thang-phai': [thang, phai], 'trai-phai': [trai, phai] };
  return m[k];
};

/** Số ô của dãy ô đỗ trên cạnh lối vào dài `L` m (ô rộng `ngang`, dài `dai`, nghiêng `goc` độ so với cạnh) - tối thiểu 1. */
export const soODo = (L: number, goc: number, dai: number, ngang: number): number => {
  const g = (goc * Math.PI) / 180;
  return Math.max(1, Math.floor((L - dai * Math.cos(g) + 1e-6) / (ngang / Math.sin(g))));
};

/** Hình 2D của một vạch kẻ. Thiếu điểm -> rỗng. */
export const hinhVachKe = (v: VachKeMat): HinhVk => {
  const b = taoBo();
  const m: Mau3 = MAU_SRGB[v.mau ?? (v.kieu === 'o-bus' ? 'vang' : 'trang')];
  const w = v.rong ?? (v.kieu === 'vach-dung' ? MAC_DINH_VK.rongDung : MAC_DINH_VK.rong);
  const p = v.diem;
  const can = SO_DIEM_VK[v.kieu] || (v.kieu === 'dao' ? 3 : 2);
  if (p.length < can) return b.h;
  const a = p[0]; const c = p[1];
  const L0 = len(a, c) || 1;
  const u: Diem = [(c[0] - a[0]) / L0, (c[1] - a[1]) / L0];
  const tr: Diem = [u[1], -u[0]];
  /** Cục bộ (f dọc u, l sang trái) -> thế giới, gốc `o`. */
  const W = (o: Diem, f: number, l: number, uu: Diem = u, tt: Diem = tr): Diem => [o[0] + uu[0] * f + tt[0] * l, o[1] + uu[1] * f + tt[1] * l];
  const kieuNet = v.net ?? 'lien';
  switch (v.kieu) {
    case 'net': b.net(p, w, kieuNet, m); break;
    case 'vach-dung': b.dai(a, c, w, m); break;
    case 'cung': b.net(cungBaDiem(p[0], p[1], p[2]), w, kieuNet, m); break;
    case 'tron': {
      const r = L0; const n = Math.max(24, Math.ceil(Math.PI * 2 * r));
      b.net(Array.from({ length: n }, (_, i): Diem => [a[0] + Math.cos((i / n) * Math.PI * 2) * r, a[1] + Math.sin((i / n) * Math.PI * 2) * r]), w, kieuNet, m, true);
      break;
    }
    case 'chu-nhat': {
      const n = v.ngang ?? MAC_DINH_VK.ngang['chu-nhat'];
      b.net([a, c, W(c, 0, n), W(a, 0, n)], w, kieuNet, m, true);
      break;
    }
    case 'o-do': {
      const g = ((v.goc ?? 90) * Math.PI) / 180;
      const d = v.dai ?? MAC_DINH_VK.dai['o-do']; const n = v.ngang ?? MAC_DINH_VK.ngang['o-do'];
      const buoc = n / Math.sin(g);
      const huong: Diem = [u[0] * Math.cos(g) + tr[0] * Math.sin(g), u[1] * Math.cos(g) + tr[1] * Math.sin(g)];
      const so = soODo(L0, v.goc ?? 90, d, n);
      for (let k = 0; k <= so; k += 1) { const q = W(a, k * buoc, 0); b.dai(q, [q[0] + huong[0] * d, q[1] + huong[1] * d], w, m); }
      const s0 = W(a, 0, 0); const s1 = W(a, so * buoc, 0);
      b.dai([s0[0] + huong[0] * d, s0[1] + huong[1] * d], [s1[0] + huong[0] * d, s1[1] + huong[1] * d], w, m, w / 2);
      break;
    }
    case 'o-xe-lan': {
      const n = v.ngang ?? MAC_DINH_VK.ngang['o-xe-lan']; const d = v.dai ?? MAC_DINH_VK.dai['o-xe-lan'];
      // Cạnh lối vào a -> c (bề rộng ô theo hướng bấm, tối thiểu `n`); ô xếp bên trái.
      const r = Math.max(n, L0);
      b.net([a, W(a, 0, d), W(a, r, d), W(a, r, 0)], w, 'lien', m);
      // Nền xanh 1,6 m + biểu tượng xe lăn (nét trắng) giữa ô; "lên" của biểu tượng = vào sâu trong ô.
      const o = W(a, r / 2, d / 2); const s = 0.8;
      b.dac([W(o, -s, -s), W(o, s, -s), W(o, s, s), W(o, -s, s)], MAU_SRGB.xanh);
      const L = (f: number, l: number) => W(o, l, f); // f: lên (vào ô), l: ngang
      const vong = Array.from({ length: 16 }, (_, i): Diem => L(-0.25 + Math.sin((i / 16) * Math.PI * 2) * 0.38, -0.05 + Math.cos((i / 16) * Math.PI * 2) * 0.38));
      for (let i = 0; i < 16; i += 1) b.dai(vong[i], vong[(i + 1) % 16], 0.09, MAU_SRGB.trang, 0.02, 1);
      b.dac(Array.from({ length: 10 }, (_, i): Diem => L(0.58 + Math.sin((i / 10) * Math.PI * 2) * 0.12, -0.12 + Math.cos((i / 10) * Math.PI * 2) * 0.12)), MAU_SRGB.trang, 1);
      b.dai(L(0.4, -0.12), L(-0.12, -0.12), 0.11, MAU_SRGB.trang, 0, 1);
      b.dai(L(-0.12, -0.12), L(-0.12, 0.3), 0.11, MAU_SRGB.trang, 0, 1);
      b.dai(L(-0.12, 0.3), L(-0.55, 0.45), 0.11, MAU_SRGB.trang, 0, 1);
      break;
    }
    case 'o-bus': {
      const n = v.ngang ?? MAC_DINH_VK.ngang['o-bus'];
      const tam = W(a, 0, n / 2);
      b.net([W(tam, 0, -n / 2), W(tam, L0, -n / 2), W(tam, L0, n / 2), W(tam, 0, n / 2)], Math.max(w, 0.2), 'lien', m, true);
      // Vạch chéo hai đầu ô (zigzag báo hiệu ô dừng) + chữ BUS giữa ô.
      for (const f of [0, L0 - Math.min(3, L0 / 3)]) { const f1 = f + Math.min(3, L0 / 3); b.dai(W(tam, f, -n / 2), W(tam, f1, n / 2), 0.15, m); b.dai(W(tam, f, n / 2), W(tam, f1, -n / 2), 0.15, m); }
      veChu(b, 'BUS', W(tam, L0 / 2 - 1.25, 0), u, tr, Math.min(2.5, L0 * 0.4), m);
      break;
    }
    case 'mui-ten': {
      const L = v.dai ?? MAC_DINH_VK.dai['mui-ten'];
      for (const nh of nhanhMuiTen(v.muiTen ?? 'thang', L)) {
        const tg = nh.map(([f, l]) => W(a, f, l));
        for (let i = 1; i < tg.length; i += 1) b.dai(tg[i - 1], tg[i], 0.3, m, 0.15);
        const e = tg[tg.length - 1]; const e0 = tg[tg.length - 2]; const le = len(e0, e) || 1;
        const du: Diem = [(e[0] - e0[0]) / le, (e[1] - e0[1]) / le]; const dt: Diem = [du[1], -du[0]];
        b.dac([W(e, 0, -0.55, du, dt), W(e, 1.2, 0, du, dt), W(e, 0, 0.55, du, dt)], m);
      }
      break;
    }
    case 'nguoi-di-bo': {
      const n = v.ngang ?? MAC_DINH_VK.ngang['nguoi-di-bo'];
      // Vạch song song hướng XE (vuông góc hướng người đi a -> c), rộng 0,5 m, cách 0,5 m.
      for (let f = 0.25; f + 0.25 <= L0 + 1e-6; f += 1) b.dai(W(a, f, -n / 2), W(a, f, n / 2), 0.5, m);
      break;
    }
    case 'chu': {
      const cao = v.dai ?? MAC_DINH_VK.dai.chu;
      veChu(b, v.chu ?? 'STOP', a, u, tr, cao, m);
      break;
    }
    case 'dao': {
      b.net(p, Math.max(w, 0.2), 'lien', m, true);
      // Gạch chéo 45 độ cách 1,5 m, cắt theo đa giác (chẵn lẻ).
      const d: Diem = [Math.SQRT1_2, Math.SQRT1_2]; const nd: Diem = [d[1], -d[0]];
      const chieu = p.map(([x, z]) => x * nd[0] + z * nd[1]);
      const lo = nhoNhat(chieu); const hi = lonNhat(chieu);
      for (let s = lo + 0.75; s < hi; s += 1.5) {
        const cat: number[] = [];
        for (let i = 0; i < p.length; i += 1) {
          const q0 = p[i]; const q1 = p[(i + 1) % p.length]; const c0 = chieu[i] - s; const c1 = chieu[(i + 1) % p.length] - s;
          if ((c0 < 0) !== (c1 < 0)) { const t = c0 / (c0 - c1); cat.push((q0[0] + (q1[0] - q0[0]) * t) * d[0] + (q0[1] + (q1[1] - q0[1]) * t) * d[1]); }
        }
        cat.sort((x, y) => x - y);
        for (let i = 0; i + 1 < cat.length; i += 2) b.dai([d[0] * cat[i] + nd[0] * s, d[1] * cat[i] + nd[1] * s], [d[0] * cat[i + 1] + nd[0] * s, d[1] * cat[i + 1] + nd[1] * s], 0.3, m);
      }
      break;
    }
    default: break;
  }
  return b.h;
};

/** Chữ khối: chân chữ giữa tại `o`, đọc từ trái sang phải với người đi theo `u` (chữ kéo dài dọc `u`, cao `cao` m). */
const veChu = (b: ReturnType<typeof taoBo>, chu: string, o: Diem, u: Diem, tr: Diem, cao: number, m: Mau3) => {
  const rongChu = Math.min(0.7, cao * 0.35); const cach = rongChu * 0.4; const net = Math.max(0.1, rongChu * 0.2);
  const tong = chu.length * rongChu + (chu.length - 1) * cach;
  // Bên phải người đi = -tr.
  const P = (x: number, y: number): Diem => [o[0] - tr[0] * (x - tong / 2) + u[0] * y, o[1] - tr[1] * (x - tong / 2) + u[1] * y];
  [...chu].forEach((ch, i) => {
    const x0 = i * (rongChu + cach);
    for (const nt of NET_CHU[ch] ?? []) for (let k = 1; k < nt.length; k += 1) b.dai(P(x0 + nt[k - 1][0] * rongChu, nt[k - 1][1] * cao), P(x0 + nt[k][0] * rongChu, nt[k][1] * cao), net, m, net / 2);
  });
};

export interface LuoiVk { vt: number[]; mau: number[] }

/** Phủ một / nhiều vạch lên mặt `cao` (địa hình hoặc `caoCoMatBang`). */
export const luoiVachKe = (ds: readonly VachKeMat[], cao: (x: number, z: number) => number, ra: LuoiVk = { vt: [], mau: [] }): LuoiVk => {
  const tu = ra.vt.length / 9;
  for (const v of ds) {
    const h = hinhVachKe(v);
    for (let i = 0; i < h.dinh.length; i += 3) {
      const x = h.dinh[i]; const z = h.dinh[i + 1];
      ra.vt.push(x, cao(x, z) + NANG_VK + h.dinh[i + 2] * NANG_LOP, z);
    }
    for (let i = 0; i < h.mau.length; i += 1) ra.mau.push(h.mau[i]);
  }
  latMatLen(ra.vt, ra.mau, tu);
  return ra;
};

/** Gộp vạch theo ô (`khoa` = khóa ô 256 m của điểm đầu) - mỗi ô MỘT lưới. */
export const gopVachTheoO = (ds: readonly VachKeMat[], cao: (x: number, z: number) => number, khoa: (x: number, z: number) => string): Map<string, LuoiVk> => {
  const ra = new Map<string, LuoiVk>();
  for (const v of ds) {
    if (!v.diem.length) continue;
    const k = khoa(v.diem[0][0], v.diem[0][1]);
    let l = ra.get(k);
    if (!l) { l = { vt: [], mau: [] }; ra.set(k, l); }
    luoiVachKe([v], cao, l);
  }
  return ra;
};

const so = (x: unknown, a: number, b: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : undefined);
const trong = <T extends string>(ds: readonly T[], x: unknown): x is T => typeof x === 'string' && (ds as readonly string[]).includes(x);
export const laKieuVk = (x: unknown): x is KieuVk => trong(KIEU_VK, x);

/** Chuẩn hóa phần riêng của thao tác `vach-ke`. Sai kiểu / thiếu điểm -> null; trường tùy chọn sai -> bỏ. */
export const chuanHoaVachKe = (t: Record<string, unknown>, diem: Diem[] | null): VachKeMat | null => {
  if (!laKieuVk(t.kieu) || !diem) return null;
  const can = SO_DIEM_VK[t.kieu];
  if (can ? diem.length !== can : diem.length < (t.kieu === 'dao' ? 3 : 2) || diem.length > 400) return null;
  const ra: VachKeMat = { kieu: t.kieu, diem };
  if (trong(MAU_VK, t.mau)) ra.mau = t.mau;
  if (trong(NET_VK, t.net)) ra.net = t.net;
  const rong = so(t.rong, 0.05, 1); if (rong !== undefined) ra.rong = Math.round(rong * 100) / 100;
  if (t.goc === 90 || t.goc === 60 || t.goc === 45) ra.goc = t.goc;
  const dai = so(t.dai, 1, 20); if (dai !== undefined) ra.dai = Math.round(dai * 10) / 10;
  const ngang = so(t.ngang, 0.5, 20); if (ngang !== undefined) ra.ngang = Math.round(ngang * 10) / 10;
  if (trong(MUI_TEN_VK, t.muiTen)) ra.muiTen = t.muiTen;
  if (trong(CHU_VK, t.chu)) ra.chu = t.chu;
  return ra;
};

/**
 * Điểm (x, z) trúng hình vạch: trong hộp bao (nới `le` m) của một tam giác - tam giác vạch nhỏ (đoạn <= 2 m, nét 0,1-0,5 m) nên hộp
 * bao đủ sát; nới để bấm trúng nét mảnh. Studio chọn vạch bằng cú bấm.
 */
export const trungHinhVk = (v: VachKeMat, x: number, z: number, le = 0.3): boolean => {
  const d = hinhVachKe(v).dinh;
  for (let i = 0; i < d.length; i += 9) {
    const ax = d[i]; const az = d[i + 1]; const bx = d[i + 3]; const bz = d[i + 4]; const cx = d[i + 6]; const cz = d[i + 7];
    if (x >= Math.min(ax, bx, cx) - le && x <= Math.max(ax, bx, cx) + le && z >= Math.min(az, bz, cz) - le && z <= Math.max(az, bz, cz) + le) return true;
  }
  return false;
};
