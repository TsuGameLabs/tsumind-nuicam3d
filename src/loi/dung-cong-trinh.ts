/**
 * CÔNG TRÌNH THAM SỐ (đợt 9 Q13 = đợt 8 P10: Y12 đục lỗ sàn + cầu thang nối tầng; W4.3 biến thể nhà) - phần THUẦN (không three.js).
 *
 * Lược đồ phần tử THEO TẦNG trong hệ RIÊNG của công trình (x ngang, z sâu, mặt trước nhìn về -z, gốc ở tâm mặt bằng, y = 0 mặt nền):
 *   tang[]   chiều cao từng tầng; `vien` mặt bằng (đa giác, mọi tầng như nhau); `day` dày tường.
 *   lo[]     LỖ SÀN tham số (chữ nhật / tròn / đa giác) ở sàn của tầng `tang` (>= 1) - có lan can quanh lỗ nếu `lanCan`.
 *   cua[]    cửa đi / cửa sổ trên CẠNH `canh` của mặt bằng, tầng `tang`, cách đầu cạnh `u` m.
 *   cot[]    cột suốt chiều cao; lanCan[] lan can theo đường gấp khúc ở một tầng; cauThang[] cầu thang thẳng / L / U / xoắn / dốc.
 *   mai      bằng (có tường chắn mái) / dốc hai mái / dốc bốn mái; mau  màu tường / mái / sàn (#rrggbb).
 * Dựng bằng ĐÙN KHỐI CÓ LỖ - không thư viện boolean: mặt có lỗ tam giác hóa bằng CHIA DẢI DỌC (mỗi khoảng giữa hai hoành độ đỉnh
 * liên tiếp là các hình thang, tô chẵn-lẻ) - đúng cho mọi đa giác đơn có lỗ. Cầu thang tự tính bậc theo công thức bước chân
 * 2h + b = 600-630 mm và TỰ khoét lỗ thông tầng ở sàn tầng trên. Trả hình (màu theo đỉnh) + phần vật cản + cảnh báo cho bảng "Vấn đề".
 */
import { lonNhat, nhoNhat } from './mang';
export type Diem2 = [number, number];
export interface LoSan { tang: number; hinh: 'chu-nhat' | 'tron' | 'da-giac'; x: number; z: number; rong?: number; sau?: number; r?: number; diem?: Diem2[]; lanCan?: boolean }
export interface Cua { canh: number; tang: number; u: number; rong: number; cao: number; bauCua?: number; kieu: 'cua-di' | 'cua-so' }
export interface CauThang { kieu: 'thang' | 'L' | 'U' | 'xoan' | 'doc'; tuTang: number; x: number; z: number; huong: number; rong: number }
export interface CongTrinhTs {
  tang: Array<{ cao: number }>;
  vien: Diem2[];
  day?: number;
  lo?: LoSan[];
  cua?: Cua[];
  cot?: Array<{ x: number; z: number; r: number }>;
  lanCan?: Array<{ tang: number; diem: Diem2[]; cao: number }>;
  cauThang?: CauThang[];
  mai: { kieu: 'bang' | 'doc-2' | 'doc-4'; cao: number };
  mau?: { tuong?: string; mai?: string; san?: string };
}
export const KIEU_THANG: Record<CauThang['kieu'], string> = { thang: 'Thẳng một vế', L: 'Chữ L (chiếu nghỉ góc)', U: 'Chữ U (hai vế ngược)', xoan: 'Xoắn ốc', doc: 'Dốc (ram)' };
export const KIEU_MAI: Record<CongTrinhTs['mai']['kieu'], string> = { bang: 'Mái bằng (tường chắn mái)', 'doc-2': 'Mái dốc hai mái', 'doc-4': 'Mái dốc bốn mái' };

type D3 = [number, number, number];
type M3 = readonly number[];
export interface HinhCt { vt: number[]; mau: number[]; vc: number[]; canhBao: string[] }
const DAY_SAN = 0.15;
const NEN = 0.15;

const mauHex = (h: string | undefined, md: M3): M3 => (h && /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) : md);

/** Cao độ mặt sàn tầng i (tầng 0 = mặt nền + `NEN`). THUẦN. */
export const caoSan = (ct: Pick<CongTrinhTs, 'tang'>, i: number): number => NEN + ct.tang.slice(0, i).reduce((a, t) => a + t.cao, 0);

/**
 * BẬC CẦU THANG cho chiều cao tầng `H`: số bậc n (cổ bậc h <= 0,19 m), mặt bậc b theo 2h + b = 615 mm, kẹp 0,22-0,32 m. `hop` = công
 * thức bước chân có nằm trong 600-630 mm không. THUẦN.
 */
export const tinhBac = (H: number): { n: number; h: number; b: number; hop: boolean } => {
  const n = Math.max(2, Math.ceil(H / 0.19 - 1e-9));
  const h = H / n;
  const b = Math.min(0.32, Math.max(0.22, 0.615 - 2 * h));
  const s = 2 * h + b;
  return { n, h, b, hop: s >= 0.6 - 1e-9 && s <= 0.63 + 1e-9 };
};

/**
 * TAM GIÁC HOÁ đa giác có lỗ bằng chia dải dọc: trả các tam giác (mỗi tam giác 3 điểm 2D), cùng chiều quay ngược kim đồng hồ trong mặt
 * phẳng (x, z) theo trục y = z x x... (người gọi tự quay mặt theo pháp tuyến cần). THUẦN.
 */
export const tamGiacHoa = (ngoai: readonly Diem2[], lo: ReadonlyArray<readonly Diem2[]> = []): Array<[Diem2, Diem2, Diem2]> => {
  const vong = [ngoai, ...lo].filter((v) => v.length >= 3);
  const canh: Array<[Diem2, Diem2]> = [];
  for (const v of vong) for (let i = 0; i < v.length; i += 1) { const a = v[i]; const b = v[(i + 1) % v.length]; if (a[0] !== b[0]) canh.push([a, b]); }
  const xs = [...new Set(vong.flat().map((p) => p[0]))].sort((a, b) => a - b);
  const ra: Array<[Diem2, Diem2, Diem2]> = [];
  for (let k = 0; k + 1 < xs.length; k += 1) {
    const [x0, x1] = [xs[k], xs[k + 1]];
    if (x1 - x0 < 1e-9) continue;
    const xm = (x0 + x1) / 2;
    const cat = canh.filter(([a, b]) => Math.min(a[0], b[0]) < xm && Math.max(a[0], b[0]) > xm).map(([a, b]) => {
      const zAt = (x: number) => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      return { z0: zAt(x0), z1: zAt(x1), zm: zAt(xm) };
    }).sort((p, q) => p.zm - q.zm);
    for (let i = 0; i + 1 < cat.length; i += 2) {
      const [d, t] = [cat[i], cat[i + 1]];
      const A: Diem2 = [x0, d.z0]; const B: Diem2 = [x1, d.z1]; const C: Diem2 = [x1, t.z1]; const D: Diem2 = [x0, t.z0];
      // Bỏ tam giác suy biến (dải sát mép lỗ có cạnh dưới trùng cạnh trên) - không vẽ, không làm vật cản rác.
      if (C[1] - B[1] > 1e-9) ra.push([A, C, B]);
      if (D[1] - A[1] > 1e-9) ra.push([A, D, C]);
    }
  }
  return ra;
};

/** Đa giác của một lỗ sàn (tròn: 20 cạnh). THUẦN. */
export const vienLo = (l: LoSan): Diem2[] => {
  if (l.hinh === 'tron') return Array.from({ length: 20 }, (_, i): Diem2 => [l.x + Math.cos((i / 20) * Math.PI * 2) * (l.r ?? 1), l.z + Math.sin((i / 20) * Math.PI * 2) * (l.r ?? 1)]);
  if (l.hinh === 'da-giac' && l.diem && l.diem.length >= 3) return l.diem.map(([x, z]): Diem2 => [x, z]);
  const [w, s] = [(l.rong ?? 2) / 2, (l.sau ?? 2) / 2];
  return [[l.x - w, l.z - s], [l.x + w, l.z - s], [l.x + w, l.z + s], [l.x - w, l.z + s]];
};

const trongDaGiac = (v: readonly Diem2[], x: number, z: number): boolean => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) t = !t;
  return t;
};

/** Hình chiếu bằng (chữ nhật bao, hệ riêng) của một cầu thang + các khối bậc. THUẦN. */
export const dungCauThang = (c: CauThang, H: number): { khoi: Array<{ x: number; z: number; rx: number; rz: number; y0: number; y1: number; huong: number }>; doc: Array<[D3, D3, D3, D3]>; hop: Diem2[]; bac: ReturnType<typeof tinhBac> } => {
  const bac = tinhBac(H);
  const { n, h, b } = bac;
  const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
  const [rx, rz] = [-fz, fx];
  const w = c.rong;
  const khoi: Array<{ x: number; z: number; rx: number; rz: number; y0: number; y1: number; huong: number }> = [];
  const doc: Array<[D3, D3, D3, D3]> = [];
  const P = (s: number, o: number): Diem2 => [c.x + fx * s + rx * o, c.z + fz * s + rz * o];
  const vet: Diem2[] = [];
  const them = (s: number, o: number, y1: number, dai: number, rong: number, huong = c.huong) => {
    const [x, z] = P(s, o);
    khoi.push({ x, z, rx: rong / 2, rz: dai / 2, y0: 0, y1, huong });
    const [ux, uz] = [-Math.sin(huong), -Math.cos(huong)]; const [vx, vz] = [-uz, ux];
    for (const [a, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) vet.push([x + ux * (dai / 2) * a + vx * (rong / 2) * q, z + uz * (dai / 2) * a + vz * (rong / 2) * q]);
  };
  if (c.kieu === 'thang') {
    for (let i = 0; i < n; i += 1) them((i + 0.5) * b, 0, (i + 1) * h, b, w);
  } else if (c.kieu === 'L' || c.kieu === 'U') {
    const n1 = Math.floor(n / 2);
    for (let i = 0; i < n1; i += 1) them((i + 0.5) * b, 0, (i + 1) * h, b, w);
    const s1 = n1 * b;
    if (c.kieu === 'L') {
      // Chiếu nghỉ vuông w x w, vế hai rẽ PHẢI 90 độ.
      them(s1 + w / 2, 0, n1 * h, w, w);
      for (let i = n1; i < n; i += 1) them(s1 + w / 2, w / 2 + (i - n1 + 0.5) * b, (i + 1) * h, w, b, c.huong);
    } else {
      // Chiếu nghỉ rộng 2w + 0,1 m, vế hai chạy NGƯỢC lại ở bên phải.
      them(s1 + w / 2, w / 2 + 0.05, n1 * h, w, 2 * w + 0.1);
      for (let i = n1; i < n; i += 1) them(s1 - (i - n1 + 0.5) * b, w + 0.1, (i + 1) * h, b, w);
    }
  } else if (c.kieu === 'xoan') {
    // Mỗi bậc một nan quạt quanh trụ giữa, cả cầu thang quay 300 độ; khối bao gần đúng bằng hình hộp xoay theo bậc.
    const goc = (300 / n) * (Math.PI / 180);
    for (let i = 0; i < n; i += 1) {
      const a = c.huong + (i + 0.5) * goc;
      const [x, z] = [c.x + Math.sin(a) * w * 0.55, c.z + Math.cos(a) * w * 0.55];
      khoi.push({ x, z, rx: Math.max(0.1, w * 0.45), rz: Math.max(0.12, w * goc * 0.35), y0: 0, y1: (i + 1) * h, huong: a + Math.PI / 2 });
    }
    for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; vet.push([c.x + Math.cos(a) * w, c.z + Math.sin(a) * w]); }
    khoi.push({ x: c.x, z: c.z, rx: 0.1, rz: 0.1, y0: 0, y1: H + 1, huong: 0 });
  } else {
    // Dốc 1:8 (12,5%) liền một mặt nghiêng - lăn xe / đẩy xe lên được.
    const L = H * 8;
    const [a0, a1, b0, b1] = [P(0, -w / 2), P(0, w / 2), P(L, -w / 2), P(L, w / 2)];
    doc.push([[a0[0], 0, a0[1]], [a1[0], 0, a1[1]], [b1[0], H, b1[1]], [b0[0], H, b0[1]]]);
    vet.push(a0, a1, b1, b0);
  }
  const xs = vet.map((p) => p[0]); const zs = vet.map((p) => p[1]);
  const hop: Diem2[] = [[nhoNhat(xs), nhoNhat(zs)], [lonNhat(xs), nhoNhat(zs)], [lonNhat(xs), lonNhat(zs)], [nhoNhat(xs), lonNhat(zs)]];
  return { khoi, doc, hop, bac };
};

/** Lỗ thông tầng tự động của mỗi cầu thang: hình bao cầu thang trên sàn tầng trên (`tuTang` + 1). THUẦN. */
export const loTuCauThang = (ct: CongTrinhTs): LoSan[] => (ct.cauThang ?? []).filter((c) => c.tuTang + 1 < ct.tang.length + 1 && c.tuTang + 1 <= ct.tang.length - 1).map((c) => {
  const { hop } = dungCauThang(c, ct.tang[c.tuTang].cao);
  return { tang: c.tuTang + 1, hinh: 'da-giac', x: 0, z: 0, diem: hop, lanCan: false };
});

/** `denTang` (studio "xem tầng"): chỉ dựng tới tầng đó (0 = trệt), bỏ mái - nhìn được bên trong. */
export const dungCongTrinhTs = (ct0: CongTrinhTs, denTang?: number): HinhCt => {
  const cat = denTang !== undefined && denTang < ct0.tang.length - 1;
  const ct: CongTrinhTs = cat ? { ...ct0, tang: ct0.tang.slice(0, denTang + 1), cauThang: (ct0.cauThang ?? []).filter((c) => c.tuTang < denTang!) } : ct0;
  const h: HinhCt = { vt: [], mau: [], vc: [], canhBao: [] };
  const mT = mauHex(ct.mau?.tuong, [0.86, 0.84, 0.78]); const mM = mauHex(ct.mau?.mai, [0.62, 0.27, 0.2]); const mS = mauHex(ct.mau?.san, [0.72, 0.7, 0.66]);
  const mToi: M3 = [0.35, 0.36, 0.38]; const mKinh: M3 = [0.45, 0.6, 0.7];
  const tg = (a: D3, b: D3, c: D3, m: M3, vc = true) => { h.vt.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i += 1) h.mau.push(m[0], m[1], m[2]); if (vc) h.vc.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
  /** Tam giác quay pháp tuyến về `huongY` (+1 lên, -1 xuống) nếu là mặt ngang. */
  const tgNgang = (a: D3, b: D3, c: D3, huongY: number, m: M3) => {
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (ny * huongY >= 0) tg(a, b, c, m); else tg(a, c, b, m);
  };
  const tu = (a: D3, b: D3, c: D3, d: D3, m: M3, vc = true) => { tg(a, b, c, m, vc); tg(a, c, d, m, vc); };
  const hopKhoi = (x: number, z: number, rx: number, rz: number, y0: number, y1: number, huong: number, m: M3) => {
    const [ux, uz] = [-Math.sin(huong), -Math.cos(huong)]; const [vx, vz] = [-uz, ux];
    const g: Diem2[] = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, q]): Diem2 => [x + vx * rx * a + ux * rz * q, z + vz * rx * a + uz * rz * q]);
    // Chiều quay của 4 góc: đảm bảo ngược kim đồng hồ nhìn từ trên (mặt bên quay ra ngoài).
    const dt = (g[1][0] - g[0][0]) * (g[2][1] - g[0][1]) - (g[2][0] - g[0][0]) * (g[1][1] - g[0][1]);
    if (dt > 0) g.reverse();
    for (let i = 0; i < 4; i += 1) { const [p, q] = [g[i], g[(i + 1) % 4]]; tu([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], m); }
    tgNgang([g[0][0], y1, g[0][1]], [g[1][0], y1, g[1][1]], [g[2][0], y1, g[2][1]], 1, m); tgNgang([g[0][0], y1, g[0][1]], [g[2][0], y1, g[2][1]], [g[3][0], y1, g[3][1]], 1, m);
  };
  const vien = ct.vien;
  if (vien.length < 3 || !ct.tang.length) { h.canhBao.push('Công trình cần mặt bằng >= 3 đỉnh và ít nhất một tầng.'); return h; }
  const day = ct.day ?? 0.2;
  const soTang = ct.tang.length;
  const loTatCa = [...(ct.lo ?? []), ...loTuCauThang(ct)];

  // ---- MÓNG: chân quanh mặt bằng từ -3 m tới mặt nền (đất dốc: công trình đặt theo góc CAO nhất, phía thấp không hở chân).
  {
    const ccw0 = (() => { let s0 = 0; for (let i = 0; i < vien.length; i += 1) { const [a, b] = [vien[i], vien[(i + 1) % vien.length]]; s0 += a[0] * b[1] - b[0] * a[1]; } return s0 > 0; })();
    for (let i = 0; i < vien.length; i += 1) {
      const [p, q] = ccw0 ? [vien[i], vien[(i + 1) % vien.length]] : [vien[(i + 1) % vien.length], vien[i]];
      tu([p[0], -3, p[1]], [p[0], NEN, p[1]], [q[0], NEN, q[1]], [q[0], -3, q[1]], mToi);
    }
  }
  // ---- SÀN mỗi tầng (tầng 0 = nền; tầng >= 1 có lỗ) + mặt dưới + mép lỗ.
  for (let i = 0; i < soTang; i += 1) {
    const y = caoSan(ct, i);
    const loCua = loTatCa.filter((l) => l.tang === i && i >= 1).map(vienLo);
    for (const l of loCua) if (l.some(([x, z]) => !trongDaGiac(vien, x, z))) h.canhBao.push(`Lỗ sàn tầng ${i + 1} chạm / vượt ra ngoài mặt bằng.`);
    for (const [a, b, c] of tamGiacHoa(vien, loCua)) {
      tgNgang([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], 1, mS);
      tgNgang([a[0], y - (i ? DAY_SAN : NEN), a[1]], [b[0], y - (i ? DAY_SAN : NEN), b[1]], [c[0], y - (i ? DAY_SAN : NEN), c[1]], -1, mToi);
    }
    for (const l of loCua) for (let k = 0; k < l.length; k += 1) { const [p, q] = [l[k], l[(k + 1) % l.length]]; tu([p[0], y - DAY_SAN, p[1]], [q[0], y - DAY_SAN, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], mToi); tu([q[0], y - DAY_SAN, q[1]], [p[0], y - DAY_SAN, p[1]], [p[0], y, p[1]], [q[0], y, q[1]], mToi); }
    // Lan can quanh lỗ sàn tự đặt (cao 1 m) nếu bật.
    for (const l of (ct.lo ?? []).filter((x) => x.tang === i && x.lanCan)) { const v = vienLo(l); lanCan([...v, v[0]], y, 1); }
  }
  // ---- TƯỜNG theo từng cạnh mặt bằng, mỗi tầng, có lỗ cửa (mặt trong + ngoài + mép cửa).
  function lanCan(diem: readonly Diem2[], y: number, cao: number) {
    for (let k = 0; k + 1 < diem.length; k += 1) {
      const [p, q] = [diem[k], diem[k + 1]];
      tu([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + cao, q[1]], [p[0], y + cao, p[1]], mToi);
      tu([q[0], y, q[1]], [p[0], y, p[1]], [p[0], y + cao, p[1]], [q[0], y + cao, q[1]], mToi);
    }
  }
  const ccw = (() => { let s = 0; for (let i = 0; i < vien.length; i += 1) { const [a, b] = [vien[i], vien[(i + 1) % vien.length]]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0; })();
  for (let i = 0; i < soTang; i += 1) {
    const y0 = caoSan(ct, i); const H = ct.tang[i].cao - (i + 1 < soTang ? DAY_SAN : 0);
    for (let e = 0; e < vien.length; e += 1) {
      const [a, b] = [vien[e], vien[(e + 1) % vien.length]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-6) continue;
      const [tx, tz] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      // Pháp tuyến RA NGOÀI theo chiều quay của mặt bằng.
      const [nx, nz] = ccw ? [tz, -tx] : [-tz, tx];
      const cuaCanh = (ct.cua ?? []).filter((c) => c.canh === e && c.tang === i);
      const lo2: Diem2[][] = [];
      for (const c of cuaCanh) {
        const v0 = c.kieu === 'cua-di' ? 0 : c.bauCua ?? 0.9;
        const v1 = Math.min(H - 0.1, v0 + c.cao);
        const u0 = Math.max(0.1, c.u); const u1 = Math.min(L - 0.1, c.u + c.rong);
        if (u1 - u0 < 0.2 || v1 - v0 < 0.2) { h.canhBao.push(`Cửa ở cạnh ${e + 1} tầng ${i + 1} không vừa tường (dài ${L.toFixed(1)} m, cao ${H.toFixed(1)} m).`); continue; }
        lo2.push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
      }
      const W = (u: number, v: number, o: number): D3 => [a[0] + tx * u + nx * o, y0 + v, a[1] + tz * u + nz * o];
      for (const [p, q, r] of tamGiacHoa([[-day / 2, 0], [L + day / 2, 0], [L + day / 2, H], [-day / 2, H]], lo2)) {
        // Mặt ngoài quay ra ngoài, mặt trong quay vào trong (tam giác 2D (u, v) của `tamGiacHoa` đi theo chiều kim đồng hồ).
        tg(W(p[0], p[1], day / 2), W(q[0], q[1], day / 2), W(r[0], r[1], day / 2), mT);
        tg(W(p[0], p[1], -day / 2), W(r[0], r[1], -day / 2), W(q[0], q[1], -day / 2), mT);
      }
      for (const l of lo2) {
        for (let k = 0; k < 4; k += 1) { const [p, q] = [l[k], l[(k + 1) % 4]]; tu(W(p[0], p[1], day / 2), W(q[0], q[1], day / 2), W(q[0], q[1], -day / 2), W(p[0], p[1], -day / 2), mT); }
        // Kính cửa sổ (không vật cản - không chặn người nhìn qua; tường quanh vẫn chặn).
        if (l[0][1] > 0.05) tu(W(l[0][0], l[0][1], 0), W(l[1][0], l[1][1], 0), W(l[2][0], l[2][1], 0), W(l[3][0], l[3][1], 0), mKinh, false);
      }
      tu(W(-day / 2, H, day / 2), W(L + day / 2, H, day / 2), W(L + day / 2, H, -day / 2), W(-day / 2, H, -day / 2), mT);
    }
  }
  // ---- CỘT, LAN CAN, CẦU THANG.
  const yDinh = caoSan(ct, soTang);
  for (const c of ct.cot ?? []) hopKhoi(c.x, c.z, c.r, c.r, 0, yDinh, 0, mT);
  for (const l of ct.lanCan ?? []) if (l.tang < soTang && l.diem.length >= 2) lanCan(l.diem, caoSan(ct, l.tang), l.cao);
  for (const c of ct.cauThang ?? []) {
    if (c.tuTang >= soTang - 1) { h.canhBao.push(`Cầu thang ở tầng ${c.tuTang + 1}: không có tầng trên để nối tới.`); continue; }
    const H = ct.tang[c.tuTang].cao;
    const y0 = caoSan(ct, c.tuTang);
    const t = dungCauThang(c, H);
    if (!t.bac.hop) h.canhBao.push(`Cầu thang tầng ${c.tuTang + 1}: bậc ${Math.round(t.bac.h * 1000)} / ${Math.round(t.bac.b * 1000)} mm - 2h + b = ${Math.round((2 * t.bac.h + t.bac.b) * 1000)} mm ngoài 600-630 mm.`);
    if (t.hop.some(([x, z]) => !trongDaGiac(vien, x, z))) h.canhBao.push(`Cầu thang tầng ${c.tuTang + 1} lòi ra ngoài mặt bằng - dời vào trong.`);
    for (const k of t.khoi) hopKhoi(k.x, k.z, k.rx, k.rz, y0 + k.y0, y0 + k.y1, k.huong, mS);
    for (const [a, b, cc, d] of t.doc) {
      const Y = (p: D3): D3 => [p[0], p[1] + y0, p[2]];
      tgNgang(Y(a), Y(b), Y(cc), 1, mS); tgNgang(Y(a), Y(cc), Y(d), 1, mS);
    }
  }
  // ---- MÁI (xem cắt tầng thì không có).
  if (cat) return h;
  const xs = vien.map((p) => p[0]); const zs = vien.map((p) => p[1]);
  const [x0, x1, z0, z1] = [nhoNhat(xs) - 0.4, lonNhat(xs) + 0.4, nhoNhat(zs) - 0.4, lonNhat(zs) + 0.4];
  const yM = yDinh - DAY_SAN;
  if (ct.mai.kieu === 'bang') {
    for (const [a, b, c] of tamGiacHoa(vien)) tgNgang([a[0], yM + DAY_SAN, a[1]], [b[0], yM + DAY_SAN, b[1]], [c[0], yM + DAY_SAN, c[1]], 1, mS);
    lanCan([...vien, vien[0]], yM + DAY_SAN, Math.max(0.3, ct.mai.cao));
  } else {
    const H = Math.max(0.5, ct.mai.cao);
    const doc = x1 - x0 >= z1 - z0;
    const [xm, zm] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const hip = ct.mai.kieu === 'doc-4' ? Math.min(x1 - x0, z1 - z0) / 2 : 0;
    // Đỉnh nóc chạy theo cạnh dài; bốn mái thì nóc ngắn lại mỗi đầu `hip`.
    const [n0, n1]: [D3, D3] = doc ? [[x0 + hip, yM + H, zm], [x1 - hip, yM + H, zm]] : [[xm, yM + H, z0 + hip], [xm, yM + H, z1 - hip]];
    const g: D3[] = [[x0, yM, z0], [x1, yM, z0], [x1, yM, z1], [x0, yM, z1]];
    const mat = (a: D3, b: D3, c: D3) => tgNgang(a, b, c, 1, mM);
    if (doc) {
      mat(g[0], g[1], n1); mat(g[0], n1, n0); mat(g[2], g[3], n0); mat(g[2], n0, n1);
      mat(g[3], g[0], n0); mat(g[1], g[2], n1);
    } else {
      mat(g[1], g[2], n1); mat(g[1], n1, n0); mat(g[3], g[0], n0); mat(g[3], n0, n1);
      mat(g[0], g[1], n0); mat(g[2], g[3], n1);
    }
    for (const [a, b, c] of tamGiacHoa(vien)) tgNgang([a[0], yM, a[1]], [b[0], yM, b[1]], [c[0], yM, c[1]], -1, mToi);
  }
  return h;
};

/** Áp vị trí + hướng của công trình lên mảng tọa độ (x, y, z liền) - hệ riêng -> thế giới (mặt trước -z nhìn về (-sin h, -cos h)). THUẦN. */
export const raTheGioi = (vt: readonly number[], x: number, y: number, z: number, huong: number): number[] => {
  const [c, s] = [Math.cos(huong), Math.sin(huong)];
  const ra = new Array<number>(vt.length);
  for (let i = 0; i < vt.length; i += 3) { const [u, v, w] = [vt[i], vt[i + 1], vt[i + 2]]; ra[i] = x + u * c + w * s; ra[i + 1] = y + v; ra[i + 2] = z - u * s + w * c; }
  return ra;
};

/**
 * MẪU NHÀ THAM SỐ (W4.3 "nhà có biến thể: số tầng, kiểu mái, màu"): nhà phố / nhà ống chữ nhật rộng x sâu, cửa chính + cửa sổ mỗi
 * tầng mặt trước, cửa sổ hông, cầu thang (kiểu chọn) ở góc sau nối mọi tầng (lỗ thông tầng tự khoét). THUẦN.
 */
export const mauNha = (o: { rong: number; sau: number; soTang: number; caoTang?: number; mai: CongTrinhTs['mai']['kieu']; thang?: CauThang['kieu']; mau?: CongTrinhTs['mau'] }): CongTrinhTs => {
  const [w, s] = [o.rong / 2, o.sau / 2];
  const caoT = o.caoTang ?? 3.4;
  const vien: Diem2[] = [[-w, -s], [w, -s], [w, s], [-w, s]];
  const cua: Cua[] = [];
  for (let t = 0; t < o.soTang; t += 1) {
    if (t === 0) cua.push({ canh: 0, tang: 0, u: Math.max(0.3, o.rong / 2 - 1.2), rong: 2.4, cao: 2.6, kieu: 'cua-di' });
    else cua.push({ canh: 0, tang: t, u: Math.max(0.3, o.rong / 2 - 1.5), rong: 3, cao: 2.4, kieu: 'cua-di' });
    for (const canh of [1, 3]) if (o.sau > 6) cua.push({ canh, tang: t, u: o.sau / 2 - 0.7, rong: 1.4, cao: 1.4, bauCua: 1, kieu: 'cua-so' });
  }
  const rongThang = Math.min(1.2, o.rong / 3);
  const cauThang: CauThang[] = [];
  for (let t = 0; t + 1 < o.soTang; t += 1) cauThang.push({ kieu: o.thang ?? 'U', tuTang: t, x: -w + 0.3 + rongThang / 2, z: s - 0.4, huong: 0, rong: rongThang });
  return {
    tang: Array.from({ length: o.soTang }, () => ({ cao: caoT })), vien, day: 0.2, cua, cauThang,
    mai: { kieu: o.mai, cao: o.mai === 'bang' ? 0.8 : Math.min(3, o.rong * 0.35) },
    mau: o.mau,
  };
};

/** Kiểm lược đồ từ mạng (gói thế giới): số trong khoảng, mảng có trần; hỏng -> null. THUẦN. */
export const docCongTrinhTs = (x: unknown): CongTrinhTs | null => {
  const o = x as CongTrinhTs | null;
  if (!o || typeof o !== 'object') return null;
  const so = (v: unknown, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
  const diem = (v: unknown, min: number, max: number) => Array.isArray(v) && v.length >= min && v.length <= max && v.every((p) => Array.isArray(p) && so(p[0], -300, 300) && so(p[1], -300, 300));
  if (!Array.isArray(o.tang) || !o.tang.length || o.tang.length > 30 || !o.tang.every((t) => so(t?.cao, 2, 12))) return null;
  if (!diem(o.vien, 3, 64)) return null;
  if (!o.mai || !['bang', 'doc-2', 'doc-4'].includes(o.mai.kieu) || !so(o.mai.cao, 0, 20)) return null;
  const ra: CongTrinhTs = { tang: o.tang.map((t) => ({ cao: t.cao })), vien: o.vien.map(([a, b]) => [a, b]), mai: { kieu: o.mai.kieu, cao: o.mai.cao } };
  if (so(o.day, 0.08, 1)) ra.day = o.day;
  const nT = ra.tang.length;
  if (Array.isArray(o.lo)) ra.lo = o.lo.slice(0, 40).filter((l) => l && ['chu-nhat', 'tron', 'da-giac'].includes(l.hinh) && Number.isInteger(l.tang) && l.tang >= 1 && l.tang < nT && so(l.x, -300, 300) && so(l.z, -300, 300)
    && (l.rong === undefined || so(l.rong, 0.2, 100)) && (l.sau === undefined || so(l.sau, 0.2, 100)) && (l.r === undefined || so(l.r, 0.1, 50)) && (l.diem === undefined || diem(l.diem, 3, 64)))
    .map((l) => ({ tang: l.tang, hinh: l.hinh, x: l.x, z: l.z, ...(l.rong !== undefined ? { rong: l.rong } : {}), ...(l.sau !== undefined ? { sau: l.sau } : {}), ...(l.r !== undefined ? { r: l.r } : {}), ...(l.diem ? { diem: l.diem.map(([a, b]) => [a, b] as Diem2) } : {}), ...(l.lanCan ? { lanCan: true } : {}) }));
  if (Array.isArray(o.cua)) ra.cua = o.cua.slice(0, 200).filter((c) => c && Number.isInteger(c.canh) && c.canh >= 0 && c.canh < ra.vien.length && Number.isInteger(c.tang) && c.tang >= 0 && c.tang < nT && so(c.u, 0, 300) && so(c.rong, 0.2, 30) && so(c.cao, 0.2, 10) && ['cua-di', 'cua-so'].includes(c.kieu) && (c.bauCua === undefined || so(c.bauCua, 0, 5)))
    .map((c) => ({ canh: c.canh, tang: c.tang, u: c.u, rong: c.rong, cao: c.cao, kieu: c.kieu, ...(c.bauCua !== undefined ? { bauCua: c.bauCua } : {}) }));
  if (Array.isArray(o.cot)) ra.cot = o.cot.slice(0, 100).filter((c) => c && so(c.x, -300, 300) && so(c.z, -300, 300) && so(c.r, 0.05, 3)).map((c) => ({ x: c.x, z: c.z, r: c.r }));
  if (Array.isArray(o.lanCan)) ra.lanCan = o.lanCan.slice(0, 40).filter((l) => l && Number.isInteger(l.tang) && l.tang >= 0 && l.tang < nT && diem(l.diem, 2, 64) && so(l.cao, 0.3, 3)).map((l) => ({ tang: l.tang, diem: l.diem.map(([a, b]) => [a, b] as Diem2), cao: l.cao }));
  if (Array.isArray(o.cauThang)) ra.cauThang = o.cauThang.slice(0, 30).filter((c) => c && Object.keys(KIEU_THANG).includes(c.kieu) && Number.isInteger(c.tuTang) && c.tuTang >= 0 && c.tuTang < nT && so(c.x, -300, 300) && so(c.z, -300, 300) && so(c.huong, -10, 10) && so(c.rong, 0.6, 5))
    .map((c) => ({ kieu: c.kieu, tuTang: c.tuTang, x: c.x, z: c.z, huong: c.huong, rong: c.rong }));
  if (o.mau && typeof o.mau === 'object') {
    const m: NonNullable<CongTrinhTs['mau']> = {};
    for (const k of ['tuong', 'mai', 'san'] as const) if (typeof o.mau[k] === 'string' && /^#[0-9a-f]{6}$/i.test(o.mau[k]!)) m[k] = o.mau[k];
    if (Object.keys(m).length) ra.mau = m;
  }
  return ra;
};
