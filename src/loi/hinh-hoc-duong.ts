/**
 * HÌNH HỌC ĐƯỜNG cho World Editor (đợt 7) - THUẦN. Tọa độ cảnh (x đông, z nam), mét. Pháp tuyến PHẢI của chiều đi = (-tz, tx) - cùng
 * quy ước với `hinh-duong.ts` (giao thông đi bên PHẢI: làn bên phải cùng chiều thứ tự điểm).
 */
export type Diem = [number, number];
const tron = (v: number) => Math.round(v * 100) / 100;
const tronD = (p: Diem): Diem => [tron(p[0]), tron(p[1])];

/** Quãng đường cộng dồn tại từng điểm. */
export const quangDuong = (ds: readonly Diem[]): number[] => {
  const s = [0];
  for (let i = 1; i < ds.length; i += 1) s.push(s[i - 1] + Math.hypot(ds[i][0] - ds[i - 1][0], ds[i][1] - ds[i - 1][1]));
  return s;
};

/** Điểm ở quãng `s` dọc đường (kẹp vào hai đầu). */
export const diemTai = (ds: readonly Diem[], s: number, sc = quangDuong(ds)): Diem => {
  if (s <= 0) return [ds[0][0], ds[0][1]];
  for (let i = 1; i < ds.length; i += 1) {
    if (s <= sc[i]) {
      const f = (s - sc[i - 1]) / ((sc[i] - sc[i - 1]) || 1);
      return [ds[i - 1][0] + (ds[i][0] - ds[i - 1][0]) * f, ds[i - 1][1] + (ds[i][1] - ds[i - 1][1]) * f];
    }
  }
  const c = ds[ds.length - 1];
  return [c[0], c[1]];
};

/**
 * Đường LỆCH sang phải `k` mét (âm = trái) - góc nối kiểu "miter" có giới hạn (góc gắt quá thì vát) để không mọc gai ở khúc cua.
 */
export const lechDuong = (ds: readonly Diem[], k: number, tranMiter = 3): Diem[] => {
  const n = ds.length;
  const phap = (a: Diem, b: Diem): Diem => { const dx = b[0] - a[0]; const dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  return ds.map((p, i) => {
    const p0 = i > 0 ? phap(ds[i - 1], p) : null;
    const p1 = i < n - 1 ? phap(p, ds[i + 1]) : null;
    if (!p0 || !p1) { const q = (p0 ?? p1)!; return tronD([p[0] + q[0] * k, p[1] + q[1] * k]); }
    let mx = p0[0] + p1[0]; let mz = p0[1] + p1[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const cosNua = mx * p1[0] + mz * p1[1];
    const dai = Math.min(tranMiter, 1 / Math.max(1e-3, cosNua));
    return tronD([p[0] + mx * k * dai, p[1] + mz * k * dai]);
  });
};

export interface TuyChonSongSong {
  ben: 'phai' | 'trai';
  /** Khoảng hở từ mép NGOÀI của đường gốc (sau vỉa hè) tới mép làn mới (m) - dải phân cách. */
  ho: number;
  /** Bề rộng đường mới (m). */
  rong: number;
  /** Nối hai đầu vào đường gốc bằng đoạn vát dài `vat` mét (0 = không nối, chạy song song suốt). */
  vat: number;
}

/**
 * ĐƯỜNG SONG SONG với đường gốc (làn xe máy, đường gom, lối đi): cách tim gốc `rong/2 + viaHe + ho + rongMoi/2`. Có `vat` thì hai đầu
 * VÁT về đúng ĐỈNH ĐẦU / CUỐI của đường gốc (đỉnh chung = nút giao thật trong trò chơi). Bên trái đảo thứ tự điểm để chiều đi đúng
 * luật đi bên phải (làn trái chạy ngược chiều đường gốc).
 */
export const duongSongSong = (goc: { diem: readonly Diem[]; rong: number; viaHe?: number }, o: TuyChonSongSong): Diem[] | null => {
  if (goc.diem.length < 2) return null;
  const k = (goc.rong / 2 + (goc.viaHe ?? 0) + o.ho + o.rong / 2) * (o.ben === 'phai' ? 1 : -1);
  const lech = lechDuong(goc.diem, k);
  const sc = quangDuong(goc.diem);
  const dai = sc[sc.length - 1];
  let ra: Diem[];
  if (o.vat > 0) {
    const vat = Math.min(o.vat, dai / 3);
    // Điểm lệch tương ứng quãng `s` trên đường gốc (cùng chỉ số đoạn -> nội suy giữa hai điểm lệch).
    const lechTai = (s: number): Diem => {
      for (let i = 1; i < sc.length; i += 1) if (s <= sc[i]) { const f = (s - sc[i - 1]) / ((sc[i] - sc[i - 1]) || 1); return tronD([lech[i - 1][0] + (lech[i][0] - lech[i - 1][0]) * f, lech[i - 1][1] + (lech[i][1] - lech[i - 1][1]) * f]); }
      return lech[lech.length - 1];
    };
    ra = [tronD([goc.diem[0][0], goc.diem[0][1]]), lechTai(vat)];
    for (let i = 1; i < sc.length - 1; i += 1) if (sc[i] > vat && sc[i] < dai - vat) ra.push(lech[i]);
    ra.push(lechTai(dai - vat), tronD([goc.diem[goc.diem.length - 1][0], goc.diem[goc.diem.length - 1][1]]));
  } else ra = lech;
  return o.ben === 'trai' ? ra.reverse() : ra;
};

/** Làm MƯỢT (Chaikin, giữ hai đầu): mỗi lần cắt góc 1/4 - khúc cua gãy thành cung. */
export const lamMuot = (ds: readonly Diem[], lan = 2): Diem[] => {
  let v: Diem[] = ds.map((p) => [p[0], p[1]]);
  for (let l = 0; l < lan && v.length >= 3; l += 1) {
    const ra: Diem[] = [v[0]];
    for (let i = 0; i < v.length - 1; i += 1) {
      const [a, b] = [v[i], v[i + 1]];
      if (i > 0) ra.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      if (i < v.length - 2) ra.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    ra.push(v[v.length - 1]);
    v = ra;
  }
  return v.map(tronD);
};

/** GIẢN LƯỢC (Douglas-Peucker): bỏ đỉnh lệch dưới `sai` mét khỏi đường nối hai đỉnh giữ lại. */
export const donGian = (ds: readonly Diem[], sai = 0.5): Diem[] => {
  if (ds.length < 3) return ds.map((p) => [p[0], p[1]]);
  const giu = new Array(ds.length).fill(false);
  giu[0] = giu[ds.length - 1] = true;
  const de = (a: number, b: number) => {
    let max = 0; let k = -1;
    const [ax, az] = ds[a]; const [bx, bz] = ds[b];
    const l = Math.hypot(bx - ax, bz - az) || 1;
    for (let i = a + 1; i < b; i += 1) { const h = Math.abs((bx - ax) * (az - ds[i][1]) - (ax - ds[i][0]) * (bz - az)) / l; if (h > max) { max = h; k = i; } }
    if (k > 0 && max > sai) { giu[k] = true; de(a, k); de(k, b); }
  };
  de(0, ds.length - 1);
  return ds.filter((_, i) => giu[i]).map((p) => [p[0], p[1]]);
};

/** TÁCH đường tại đỉnh `i` (không phải đầu / cuối) thành hai đường chung đỉnh đó. */
export const tachDuong = (ds: readonly Diem[], i: number): [Diem[], Diem[]] | null =>
  i <= 0 || i >= ds.length - 1 ? null : [ds.slice(0, i + 1).map((p) => [p[0], p[1]]), ds.slice(i).map((p) => [p[0], p[1]])];

/** NỐI hai đường có chung một đầu (<= `sai` m), tự đảo chiều đường thứ hai nếu cần. Không chung đầu -> null. */
export const noiDuong = (a: readonly Diem[], b: readonly Diem[], sai = 0.1): Diem[] | null => {
  const g = (p: Diem, q: Diem) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= sai;
  const [a0, a1, b0, b1] = [a[0], a[a.length - 1], b[0], b[b.length - 1]];
  if (g(a1, b0)) return [...a, ...b.slice(1)].map((p) => [p[0], p[1]]);
  if (g(a1, b1)) return [...a, ...[...b].reverse().slice(1)].map((p) => [p[0], p[1]]);
  if (g(a0, b1)) return [...b, ...a.slice(1)].map((p) => [p[0], p[1]]);
  if (g(a0, b0)) return [...[...b].reverse(), ...a.slice(1)].map((p) => [p[0], p[1]]);
  return null;
};

export const dichHinh = (ds: readonly Diem[], dx: number, dz: number): Diem[] => ds.map(([x, z]) => tronD([x + dx, z + dz]));
export const xoayHinh = (ds: readonly Diem[], goc: number, tam: Diem): Diem[] => {
  const c = Math.cos(goc); const s = Math.sin(goc);
  return ds.map(([x, z]) => tronD([tam[0] + (x - tam[0]) * c - (z - tam[1]) * s, tam[1] + (x - tam[0]) * s + (z - tam[1]) * c]));
};

export interface KetQuaBam { diem: Diem; kieu: 'dau' | 'dinh' | 'canh' | 'goc' | 'giua' | 'giao' | 'vuong' | 'truc' | 'luoi'; id?: string; ten?: string | null; i?: number }
/** Đợt 9 Q16 (W4.2): loại bắt điểm bật / tắt từng cái (mặc định đầu / đỉnh / cạnh bật, còn lại tắt - như trước). */
export interface LoaiBam { dau?: boolean; dinh?: boolean; canh?: boolean; giua?: boolean; giao?: boolean; vuong?: boolean; truc?: boolean; luoi?: number }
/**
 * BẮT ĐIỂM của công cụ vẽ (đợt 7, thay `bamDiem`): ưu tiên ĐẦU đường > ĐỈNH > TRÊN CẠNH (điểm chiếu, kèm chỉ số đoạn để chèn đỉnh vào
 * đường gốc = nút giao thật) > GÓC (Shift: hướng từ điểm trước làm tròn 15 độ). `bo` = mã đường không bắt vào (chính đường đang sửa).
 */
export const batDiem = (
  p: Diem, duong: ReadonlyArray<{ id: string; ten?: string | null; diem: readonly Diem[] }>, banKinh: number,
  o: { truoc?: Diem; goc?: boolean; bo?: string; loai?: LoaiBam } = {},
): KetQuaBam | null => {
  const L: LoaiBam = { dau: true, dinh: true, canh: true, ...o.loai };
  let tot: (KetQuaBam & { kc: number; hang: number }) | null = null;
  const xet = (k: KetQuaBam, kc: number, hang: number) => { if (kc <= banKinh && (!tot || hang < tot.hang || (hang === tot.hang && kc < tot.kc))) tot = { ...k, kc, hang }; };
  for (const d of duong) {
    if (d.id === o.bo) continue;
    d.diem.forEach((q, i) => {
      const dau = i === 0 || i === d.diem.length - 1;
      if (dau ? !L.dau : !L.dinh) return;
      const kc = Math.hypot(p[0] - q[0], p[1] - q[1]);
      xet({ diem: [q[0], q[1]], kieu: dau ? 'dau' : 'dinh', id: d.id, ten: d.ten, i }, kc, dau ? 0 : 1);
    });
    for (let i = 1; i < d.diem.length; i += 1) {
      const [a, b] = [d.diem[i - 1], d.diem[i]];
      const vx = b[0] - a[0]; const vz = b[1] - a[1]; const l2 = vx * vx + vz * vz || 1;
      if (L.giua) { const m: Diem = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; xet({ diem: tronD(m), kieu: 'giua', id: d.id, ten: d.ten, i }, Math.hypot(p[0] - m[0], p[1] - m[1]), 1.5); }
      // Chân đường vuông góc từ điểm trước xuống đoạn (vẽ đường vuông góc với đường có sẵn).
      if (L.vuong && o.truoc) {
        const tv = ((o.truoc[0] - a[0]) * vx + (o.truoc[1] - a[1]) * vz) / l2;
        if (tv > 0 && tv < 1) { const f: Diem = [a[0] + vx * tv, a[1] + vz * tv]; xet({ diem: tronD(f), kieu: 'vuong', id: d.id, ten: d.ten, i }, Math.hypot(p[0] - f[0], p[1] - f[1]), 1.6); }
      }
      if (!L.canh) continue;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / l2));
      const c: Diem = [a[0] + vx * t, a[1] + vz * t];
      xet({ diem: tronD(c), kieu: 'canh', id: d.id, ten: d.ten, i }, Math.hypot(p[0] - c[0], p[1] - c[1]), 2);
    }
  }
  // GIAO ĐIỂM của hai đoạn bất kỳ gần con trỏ (chỉ xét đoạn cách con trỏ < 4 lần bán kính bắt).
  if (L.giao) {
    const gan: Array<[Diem, Diem, string, string | null | undefined]> = [];
    for (const d of duong) { if (d.id === o.bo) continue; for (let i = 1; i < d.diem.length; i += 1) { const [a, b] = [d.diem[i - 1], d.diem[i]]; const vx = b[0] - a[0]; const vz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz || 1))); if (Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t) < banKinh * 4) gan.push([a, b, d.id, d.ten]); } }
    for (let i = 0; i < gan.length; i += 1) for (let j = i + 1; j < gan.length; j += 1) {
      const [a, b] = gan[i]; const [c, e] = gan[j];
      const den = (b[0] - a[0]) * (e[1] - c[1]) - (b[1] - a[1]) * (e[0] - c[0]);
      if (Math.abs(den) < 1e-9) continue;
      const t = ((c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0])) / den;
      const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const g: Diem = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      xet({ diem: tronD(g), kieu: 'giao', id: gan[i][2], ten: gan[i][3] }, Math.hypot(p[0] - g[0], p[1] - g[1]), 0.5);
    }
  }
  if (tot) { const { kc: _k, hang: _h, ...ra } = tot as KetQuaBam & { kc: number; hang: number }; return ra; }
  // Khóa trục X / Z từ điểm trước khi lệch dưới 5 độ; lưới: làm tròn theo bước.
  if (L.truc && o.truoc) {
    const dx = p[0] - o.truoc[0]; const dz = p[1] - o.truoc[1];
    if (Math.abs(dz) < Math.abs(dx) * Math.tan(Math.PI / 36)) return { diem: tronD([p[0], o.truoc[1]]), kieu: 'truc' };
    if (Math.abs(dx) < Math.abs(dz) * Math.tan(Math.PI / 36)) return { diem: tronD([o.truoc[0], p[1]]), kieu: 'truc' };
  }
  if (L.luoi && L.luoi > 0 && !o.goc) return { diem: [Math.round(p[0] / L.luoi) * L.luoi, Math.round(p[1] / L.luoi) * L.luoi], kieu: 'luoi' };
  if (o.goc && o.truoc) {
    const dx = p[0] - o.truoc[0]; const dz = p[1] - o.truoc[1]; const l = Math.hypot(dx, dz);
    const g = Math.round(Math.atan2(dz, dx) / (Math.PI / 12)) * (Math.PI / 12);
    return { diem: tronD([o.truoc[0] + Math.cos(g) * l, o.truoc[1] + Math.sin(g) * l]), kieu: 'goc' };
  }
  return null;
};

/** Gốc phương vị của đoạn (độ, 0 = Bắc, theo chiều kim đồng hồ) - hiện khi vẽ. */
export const huongDo = (a: Diem, b: Diem): number => ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI + 360) % 360;
