/**
 * RANH GIỚI 7 ẤP (kế hoạch M, 20/10/2026) - THUẦN, dùng chung cho trang studio `/ranh-gioi`, trang nhúng `/nhung` và Worker
 * (`/api/studio/ranh-ap`, `/api/ban-do/v1/ap`).
 *
 * Mô hình: mỗi ấp là một MultiPolygon trong tọa độ CẢNH (mét, X = đông, Z = nam). Hai ấp kề nhau DÙNG CHUNG ĐỈNH (cùng tọa độ), và
 * mọi phép sửa giữ điều đó: kéo một đỉnh là kéo nó ở MỌI ấp có đỉnh ấy, thêm đỉnh giữa cạnh là thêm vào mọi vòng có cạnh ấy, "gán
 * vùng" cộng vào một ấp đồng thời trừ khỏi các ấp khác. Nhờ vậy ranh chung không bao giờ tách thành hai đường lệch nhau (hở / chồng).
 * `kiemRanh` là cổng cuối: hở, chồng, ra ngoài xã, tự cắt.
 *
 * Danh mục 7 ấp theo thứ tự hành chính công khai (`thu_tu` 1..7). `maAp` nhận mọi cách viết tên ấp trong Google Sheet ("Ấp An Hòa",
 * "AN HOÀ", "an hoa", "1") -> mã ổn định.
 */
import pc from 'polygon-clipping';

export type Diem = [number, number];
/** Vòng KHÔNG lặp đỉnh đầu ở cuối. */
export type Vong = Diem[];
/** [vòng ngoài, ...lỗ]. */
export type DaGiac = Vong[];

export const DANH_MUC_AP = [
  { ma: 'an-hoa', ten: 'An Hòa', so: 1, mau: '#e76f51' },
  { ma: 'an-thanh', ten: 'An Thạnh', so: 2, mau: '#f4a261' },
  { ma: 'an-loi', ten: 'An Lợi', so: 3, mau: '#e9c46a' },
  { ma: 'thien-tue', ten: 'Thiên Tuế', so: 4, mau: '#2a9d8f' },
  { ma: 'vo-dau', ten: 'Vồ Đầu', so: 5, mau: '#8ab17d' },
  { ma: 'tan-thanh', ten: 'Tân Thành', so: 6, mau: '#457b9d' },
  { ma: 'tan-dinh', ten: 'Tân Định', so: 7, mau: '#9b5de5' },
] as const;
export type MaAp = (typeof DANH_MUC_AP)[number]['ma'];
export const thongTinAp = (ma: MaAp) => DANH_MUC_AP.find((a) => a.ma === ma)!;

/** TAM: dựng máy móc / chưa ai duyệt · NHAP: đang sửa · CHO_DUYET · DA_DUYET (có căn cứ pháp lý). */
export type TrangThaiRanh = 'TAM' | 'NHAP' | 'CHO_DUYET' | 'DA_DUYET';
const TRANG_THAI: readonly TrangThaiRanh[] = ['TAM', 'NHAP', 'CHO_DUYET', 'DA_DUYET'];
export interface RanhMotAp { ma: MaAp; ten: string; hinh: DaGiac[] }
export interface BanRanhAp {
  phienBan: 1;
  trangThai: TrangThaiRanh;
  ghiChu: string;
  nguon: string;
  giayPhep: string;
  ngay: string;
  ap: RanhMotAp[];
}

export const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();

/** Tên / số / mã ấp bất kỳ -> mã chuẩn; không nhận ra -> null. "Toàn xã" -> null. */
export const maAp = (x: unknown): MaAp | null => {
  if (typeof x === 'number') return DANH_MUC_AP.find((a) => a.so === x)?.ma ?? null;
  if (typeof x !== 'string') return null;
  const s = boDau(x).replace(/^ap\s+/, '').replace(/[-_]/g, ' ').trim();
  if (/^\d+$/.test(s)) return DANH_MUC_AP.find((a) => a.so === Number(s))?.ma ?? null;
  return DANH_MUC_AP.find((a) => boDau(a.ten) === s)?.ma ?? null;
};

// ---- Đọc dữ liệu không tin cậy (thân yêu cầu, tệp nhập, D1).
const TOI_DA_DINH = 60000;
const laDiem = (p: unknown): p is Diem => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0] as number) < 50000 && Math.abs(p[1] as number) < 50000;
export const docBanRanh = (x: unknown): BanRanhAp | null => {
  const o = x as Partial<BanRanhAp> | null;
  if (!o || typeof o !== 'object' || !Array.isArray(o.ap)) return null;
  const daCo = new Set<string>();
  let dem = 0;
  const ap: RanhMotAp[] = [];
  for (const a of o.ap as unknown[]) {
    const r = a as Partial<RanhMotAp>;
    const ma = maAp(r?.ma);
    if (!ma || daCo.has(ma) || !Array.isArray(r.hinh)) return null;
    daCo.add(ma);
    const hinh: DaGiac[] = [];
    for (const dg of r.hinh as unknown[]) {
      if (!Array.isArray(dg) || dg.length === 0) return null;
      const vong: Vong[] = [];
      for (const v of dg as unknown[]) {
        if (!Array.isArray(v) || !v.every(laDiem)) return null;
        let w = (v as Diem[]).map((p) => [p[0], p[1]] as Diem);
        if (w.length > 1 && trung(w[0], w[w.length - 1])) w = w.slice(0, -1);
        if (w.length < 3) return null;
        dem += w.length;
        vong.push(w);
      }
      hinh.push(vong);
    }
    ap.push({ ma, ten: thongTinAp(ma).ten, hinh });
  }
  if (dem > TOI_DA_DINH) return null;
  const chuoi = (v: unknown, toiDa: number) => (typeof v === 'string' ? v.slice(0, toiDa) : '');
  return {
    phienBan: 1,
    trangThai: TRANG_THAI.includes(o.trangThai as TrangThaiRanh) ? (o.trangThai as TrangThaiRanh) : 'TAM',
    ghiChu: chuoi(o.ghiChu, 500), nguon: chuoi(o.nguon, 500), giayPhep: chuoi(o.giayPhep, 200), ngay: chuoi(o.ngay, 10),
    ap: DANH_MUC_AP.map((d) => ap.find((a) => a.ma === d.ma)).filter((a): a is RanhMotAp => !!a),
  };
};

// ---- Hình học cơ bản.
const EPS = 0.05;
export const trung = (a: Diem, b: Diem): boolean => Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS;
export const dienTichVong = (v: readonly Diem[]): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += v[j][0] * v[i][1] - v[i][0] * v[j][1];
  return s / 2;
};
export const dienTichHinh = (h: readonly DaGiac[]): number => h.reduce((a, dg) => a + Math.abs(dienTichVong(dg[0])) - dg.slice(1).reduce((b, l) => b + Math.abs(dienTichVong(l)), 0), 0);
const trongVong = (v: readonly Diem[], x: number, z: number): boolean => {
  let t = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [xi, zi] = v[i]; const [xj, zj] = v[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) t = !t;
  }
  return t;
};
export const trongHinh = (h: readonly DaGiac[], x: number, z: number): boolean => h.some((dg) => trongVong(dg[0], x, z) && !dg.slice(1).some((l) => trongVong(l, x, z)));
export const apTai = (b: BanRanhAp, x: number, z: number): MaAp | null => b.ap.find((a) => trongHinh(a.hinh, x, z))?.ma ?? null;

export const hopBao = (h: readonly DaGiac[]): [number, number, number, number] => {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const dg of h) for (const [x, z] of dg[0]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return [x0, z0, x1, z1];
};

/** Điểm đặt NHÃN: trên mảnh lớn nhất, giữa đoạn cắt NGANG dài nhất qua các đường quét - luôn nằm trong ấp (kể cả hình chữ U). */
export const diemNhan = (h: readonly DaGiac[]): Diem => {
  const lon = [...h].sort((a, b) => Math.abs(dienTichVong(b[0])) - Math.abs(dienTichVong(a[0])))[0];
  if (!lon) return [0, 0];
  const [, z0, , z1] = hopBao([lon]);
  let tot: Diem = lon[0][0]; let dai = -1;
  for (let k = 1; k < 20; k += 1) {
    const z = z0 + ((z1 - z0) * k) / 20;
    const cat: number[] = [];
    for (const v of lon) for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
      const [xi, zi] = v[i]; const [xj, zj] = v[j];
      if ((zi > z) !== (zj > z)) cat.push(xi + ((z - zi) * (xj - xi)) / (zj - zi));
    }
    cat.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cat.length; i += 2) if (cat[i + 1] - cat[i] > dai) { dai = cat[i + 1] - cat[i]; tot = [(cat[i] + cat[i + 1]) / 2, z]; }
  }
  return tot;
};

// ---- Phép SỬA giữ đỉnh chung (trả bản MỚI, không đổi bản cũ - hoàn tác chỉ cần giữ bản cũ).
const moiVong = (b: BanRanhAp, f: (v: Vong) => Vong): BanRanhAp => ({ ...b, ap: b.ap.map((a) => ({ ...a, hinh: a.hinh.map((dg) => dg.map(f)) })) });

export const dichDinh = (b: BanRanhAp, cu: Diem, moi: Diem): BanRanhAp => moiVong(b, (v) => (v.some((p) => trung(p, cu)) ? v.map((p) => (trung(p, cu) ? ([moi[0], moi[1]] as Diem) : p)) : v));

/** Chèn `p` vào giữa cạnh (a, b) ở MỌI vòng có cạnh ấy (cả hai chiều). */
export const themDinh = (b: BanRanhAp, a: Diem, c: Diem, p: Diem): BanRanhAp => moiVong(b, (v) => {
  const ra: Vong = [];
  for (let i = 0; i < v.length; i += 1) {
    const q = v[i]; const r = v[(i + 1) % v.length];
    ra.push(q);
    if ((trung(q, a) && trung(r, c)) || (trung(q, c) && trung(r, a))) ra.push([p[0], p[1]]);
  }
  return ra;
});

/** Xóa đỉnh ở mọi vòng; vòng nào còn < 3 đỉnh -> từ chối (null). */
export const xoaDinh = (b: BanRanhAp, p: Diem): BanRanhAp | null => {
  let hong = false;
  const ra = moiVong(b, (v) => { const w = v.filter((q) => !trung(q, p)); if (w.length !== v.length && w.length < 3) hong = true; return w; });
  return hong ? null : ra;
};

export const dinhGanNhat = (b: BanRanhAp, x: number, z: number, banKinh: number): Diem | null => {
  let tot: Diem | null = null; let m = banKinh;
  for (const a of b.ap) for (const dg of a.hinh) for (const v of dg) for (const p of v) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; tot = p; } }
  return tot;
};

const chieu = (x: number, z: number, a: Diem, c: Diem): { p: Diem; d: number } => {
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  const l = dx * dx + dz * dz;
  const t = l > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0;
  const p: Diem = [a[0] + t * dx, a[1] + t * dz];
  return { p, d: Math.hypot(x - p[0], z - p[1]) };
};
export const canhGanNhat = (b: BanRanhAp, x: number, z: number, banKinh: number): { a: Diem; c: Diem; p: Diem } | null => {
  let tot: { a: Diem; c: Diem; p: Diem } | null = null; let m = banKinh;
  for (const ap of b.ap) for (const dg of ap.hinh) for (const v of dg) for (let i = 0; i < v.length; i += 1) {
    const a = v[i]; const c = v[(i + 1) % v.length];
    const r = chieu(x, z, a, c);
    if (r.d < m) { m = r.d; tot = { a, c, p: r.p }; }
  }
  return tot;
};
/** Bắt dính vào cạnh của một vòng bất kỳ (ranh xã) - cho công cụ vẽ. */
export const batDinhVong = (v: readonly Diem[], x: number, z: number, banKinh: number): Diem | null => {
  let tot: Diem | null = null; let m = banKinh;
  for (let i = 0; i < v.length; i += 1) { const r = chieu(x, z, v[i], v[(i + 1) % v.length]); if (r.d < m) { m = r.d; tot = r.p; } }
  return tot;
};

/**
 * Các cạnh của vòng `v` CHỨA điểm `p` (một cạnh; hai cạnh nếu `p` là đỉnh của vòng). Đỉnh ấp nằm trên ranh xã chỉ được trượt trên
 * các cạnh này - chiếu lên cạnh gần nhất của CẢ vòng thì đỉnh nhảy qua góc ranh xã, cắt mất một góc đất (hở / tràn ngoài xã).
 */
export const canhChua = (v: readonly Diem[], p: Diem, eps = 0.05): Array<[Diem, Diem]> => {
  const ra: Array<[Diem, Diem]> = [];
  for (let i = 0; i < v.length; i += 1) { const a = v[i]; const c = v[(i + 1) % v.length]; if (chieu(p[0], p[1], a, c).d < eps) ra.push([a, c]); }
  return ra;
};
/** Chiếu (x, z) lên đoạn gần nhất trong `ds` (kẹp trong đoạn - dừng ở góc, không vượt qua). */
export const chieuLenCanh = (ds: ReadonlyArray<[Diem, Diem]>, x: number, z: number): Diem | null => {
  let tot: Diem | null = null; let m = Infinity;
  for (const [a, c] of ds) { const r = chieu(x, z, a, c); if (r.d < m) { m = r.d; tot = r.p; } }
  return tot;
};

// ---- polygon-clipping (vòng KHÉP KÍN ở đầu ra; đầu vào khép hay không đều được).
type Mp = pc.MultiPolygon;
const sangMp = (h: readonly DaGiac[]): Mp => h.map((dg) => dg.map((v) => v.map((p) => [p[0], p[1]] as [number, number])));
/**
 * Làm tròn 0,1 mm - KHÔNG phải 0,1 m: điểm cắt mới nằm trên cạnh dài (ranh xã, ranh chung) mà bị đẩy lệch vài cm thì sinh dải mỏng
 * hàng chục m² (cạnh 1 km x 0,05 m), kiểm báo hở / ra ngoài xã, có khi còn tự cắt. Dò 40 tam giác ngẫu nhiên trên dữ liệu thật:
 * làm tròn 0,1 m hỏng 14 ca, 0,1 mm không hỏng ca nào (`ranh-ap.test.ts`).
 */
const tron = (n: number) => Math.round(n * 1e4) / 1e4;
const tuMp = (m: Mp): DaGiac[] => m.map((dg) => dg.map((v) => v.slice(0, -1).map((p) => [tron(p[0]), tron(p[1])] as Diem)).filter((v) => v.length >= 3)).filter((dg) => dg.length > 0 && Math.abs(dienTichVong(dg[0])) > 0.5);

/**
 * GÁN VÙNG: phần của đa giác `vung` nằm trong xã thuộc về ấp `ma`, đồng thời bị trừ khỏi mọi ấp khác. Dùng để dời một đoạn ranh lớn
 * (vẽ vùng bao phần đất cần chuyển) hoặc vẽ ấp từ đầu.
 */
export const ganVung = (b: BanRanhAp, ma: MaAp, vung: readonly Diem[], vongXa: readonly Diem[]): BanRanhAp => {
  if (vung.length < 3) return b;
  const p = pc.intersection([[vung.map((q) => [q[0], q[1]] as [number, number])]], [[vongXa.map((q) => [q[0], q[1]] as [number, number])]]);
  if (!p.length) return b;
  const ap = b.ap.map((a) => ({ ...a, hinh: a.ma === ma ? tuMp(pc.union(sangMp(a.hinh), p)) : tuMp(pc.difference(sangMp(a.hinh), p)) }));
  if (!ap.some((a) => a.ma === ma)) ap.push({ ma, ten: thongTinAp(ma).ten, hinh: tuMp(p) });
  ap.sort((x, y) => thongTinAp(x.ma).so - thongTinAp(y.ma).so);
  return { ...b, ap };
};

// ---- KIỂM (cổng trước khi gửi duyệt; Worker chạy lại khi nhận).
export interface VanDeRanh { muc: 'loi' | 'canh-bao'; loai: string; ap?: MaAp; diem?: Diem; chu: string }
const tamMp = (m: Mp): Diem => {
  const v = m[0]?.[0] ?? [[0, 0]];
  return [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length];
};
const dtMp = (m: Mp): number => dienTichHinh(m.map((dg) => dg.map((v) => v as Diem[])));

const catNhau = (a: Diem, b: Diem, c: Diem, d: Diem): boolean => {
  const o = (p: Diem, q: Diem, r: Diem) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(c, d, a); const d2 = o(c, d, b); const d3 = o(a, b, c); const d4 = o(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
};
/** Điểm tự cắt đầu tiên của vòng (cạnh không kề nhau cắt nhau), hoặc null. */
export const tuCat = (v: readonly Diem[]): Diem | null => {
  const n = v.length;
  for (let i = 0; i < n; i += 1) {
    const a = v[i]; const b = v[(i + 1) % n];
    const [ax0, ax1] = a[0] < b[0] ? [a[0], b[0]] : [b[0], a[0]]; const [az0, az1] = a[1] < b[1] ? [a[1], b[1]] : [b[1], a[1]];
    for (let j = i + 2; j < n; j += 1) {
      if (i === 0 && j === n - 1) continue;
      const c = v[j]; const d = v[(j + 1) % n];
      if (Math.max(c[0], d[0]) < ax0 || Math.min(c[0], d[0]) > ax1 || Math.max(c[1], d[1]) < az0 || Math.min(c[1], d[1]) > az1) continue;
      if (catNhau(a, b, c, d)) return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
  }
  return null;
};

/** Ngưỡng diện tích (m²) coi là hở / chồng thật - nhỏ hơn là sai số làm tròn 0,1 m. */
export const NGUONG_M2 = 1;

export const kiemRanh = (b: BanRanhAp, vongXa: readonly Diem[]): VanDeRanh[] => {
  const ra: VanDeRanh[] = [];
  for (const d of DANH_MUC_AP) if (!b.ap.some((a) => a.ma === d.ma && a.hinh.length > 0)) ra.push({ muc: 'loi', loai: 'thieu-ap', ap: d.ma, chu: `Chưa có ranh ấp ${d.ten}.` });
  const hop: Array<{ ma: MaAp; m: Mp }> = [];
  for (const a of b.ap) {
    if (!a.hinh.length) continue;
    let tc = false;
    for (const dg of a.hinh) for (const v of dg) { const p = tuCat(v); if (p && !tc) { tc = true; ra.push({ muc: 'loi', loai: 'tu-cat', ap: a.ma, diem: p, chu: `Ranh ấp ${a.ten} tự cắt chính nó.` }); } }
    if (a.hinh.length > 1) ra.push({ muc: 'canh-bao', loai: 'nhieu-manh', ap: a.ma, diem: diemNhan(a.hinh.slice(1)), chu: `Ấp ${a.ten} gồm ${a.hinh.length} mảnh rời.` });
    // Hình tự cắt làm polygon-clipping sai -> không đo hở / chồng cho ấp đó.
    if (!tc) hop.push({ ma: a.ma, m: sangMp(a.hinh) });
  }
  for (let i = 0; i < hop.length; i += 1) for (let j = i + 1; j < hop.length; j += 1) {
    const g = pc.intersection(hop[i].m, hop[j].m);
    const s = dtMp(g);
    if (s > NGUONG_M2) ra.push({ muc: 'loi', loai: 'chong', ap: hop[i].ma, diem: tamMp(g), chu: `Ấp ${thongTinAp(hop[i].ma).ten} chồng lên ấp ${thongTinAp(hop[j].ma).ten} ${s.toFixed(0)} m².` });
  }
  if (hop.length && vongXa.length >= 3) {
    const xa: Mp = [[vongXa.map((p) => [p[0], p[1]] as [number, number])]];
    const hopTat = pc.union(hop[0].m, ...hop.slice(1).map((h) => h.m));
    for (const manh of pc.difference(xa, hopTat)) { const s = dtMp([manh]); if (s > NGUONG_M2) ra.push({ muc: 'loi', loai: 'ho', diem: tamMp([manh]), chu: `Đất trong xã chưa thuộc ấp nào: ${s.toFixed(0)} m².` }); }
    for (const manh of pc.difference(hopTat, xa)) { const s = dtMp([manh]); if (s > NGUONG_M2) ra.push({ muc: 'loi', loai: 'ngoai-xa', diem: tamMp([manh]), chu: `Ranh ấp vượt ra ngoài ranh xã ${s.toFixed(0)} m².` }); }
  }
  return ra;
};

// ---- Ra ngoài: GeoJSON (RFC 7946 - vòng ngoài ngược chiều kim đồng hồ, vòng khép kín).
export interface ThongKeAp { ma: MaAp; ten: string; so: number; dienTichHa: number; soDinh: number }
export const thongKe = (b: BanRanhAp): ThongKeAp[] => b.ap.map((a) => ({
  ma: a.ma, ten: a.ten, so: thongTinAp(a.ma).so, dienTichHa: Math.round(dienTichHinh(a.hinh) / 100) / 100,
  soDinh: a.hinh.reduce((s, dg) => s + dg.reduce((t, v) => t + v.length, 0), 0),
}));

export const sangGeoJson = (b: BanRanhAp, doi: (x: number, z: number) => Diem, chuSo: number): object => {
  const k = 10 ** chuSo;
  const vong = (v: Vong, ngoai: boolean): Diem[] => {
    let w = v.map((p) => { const [u, t] = doi(p[0], p[1]); return [Math.round(u * k) / k, Math.round(t * k) / k] as Diem; });
    if ((dienTichVong(w) > 0) !== ngoai) w = w.reverse();
    return [...w, w[0]];
  };
  const tk = thongKe(b);
  return {
    type: 'FeatureCollection',
    properties: { trangThai: b.trangThai, ghiChu: b.ghiChu, nguon: b.nguon, giayPhep: b.giayPhep, ngay: b.ngay },
    features: b.ap.map((a) => {
      const poly = a.hinh.map((dg) => dg.map((v, i) => vong(v, i === 0)));
      const t = tk.find((x) => x.ma === a.ma)!;
      return {
        type: 'Feature', id: a.ma,
        properties: { ma: a.ma, ten: a.ten, tenDayDu: `Ấp ${a.ten}`, so: t.so, dienTichHa: t.dienTichHa, trangThai: b.trangThai },
        geometry: poly.length === 1 ? { type: 'Polygon', coordinates: poly[0] } : { type: 'MultiPolygon', coordinates: poly },
      };
    }),
  };
};
