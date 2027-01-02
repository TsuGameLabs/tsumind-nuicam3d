/**
 * HẠ TẦNG THEO TUYẾN (đợt 9 Q11 - Z1, TER-09, W4.2 loại tuyến) - phần THUẦN. Thao tác studio `ha-tang`: một đường gấp khúc + kiểu:
 *   cầu bê tông / cầu sắt (mặt cầu bám hai đầu, trụ xuống đất, lan can) · cống (ống bê tông nằm ngang + tường đầu cống) · bờ đất ·
 *   đường ruộng (bờ thấp, lối lên xuống ruộng) · rãnh (máng bê tông chữ U) · mương (hai bờ đất + mặt nước) · sông (thành MẶT NƯỚC
 *   như hồ - bơi được, mực nước chỉnh được) · đường dây điện (cột + dây võng) · ranh giới (cột mốc).
 * Lưới địa hình 30 m / ô không khoét được rãnh 1-3 m, nên mọi thứ dựng NỔI trên mặt đất (bờ đắp hai bên + mặt nước giữa) - đúng
 * dáng mương ở đồng bằng. Hình trả về là tam giác liền (x, y, z) + màu sRGB theo đỉnh; `vc` = phần đi được / vật cản.
 */
import { lonNhat, nhoNhat } from './mang';
export const KIEU_HT = ['cau-be-tong', 'cau-sat', 'cong', 'bo-dat', 'duong-ruong', 'ranh', 'muong', 'song', 'day-dien', 'ranh-gioi', 'pin-mat-troi'] as const;
export type KieuHt = (typeof KIEU_HT)[number];
export const NHAN_HT: Record<KieuHt, string> = {
  'cau-be-tong': 'Cầu bê tông', 'cau-sat': 'Cầu sắt', cong: 'Cống (ống ngang)', 'bo-dat': 'Bờ đất', 'duong-ruong': 'Đường ruộng / lối xuống ruộng',
  ranh: 'Rãnh bê tông', muong: 'Mương', song: 'Sông / kênh (mặt nước)', 'day-dien': 'Đường dây điện', 'ranh-gioi': 'Ranh giới (cột mốc)', 'pin-mat-troi': 'Hàng pin mặt trời',
};
/** Bề rộng mặc định (m) - cầu / bờ: mặt trên; mương / rãnh / sông: lòng nước; cống: đường kính. `cao`: bờ, lan can; `sau`: rãnh. */
export const THONG_SO_HT: Record<KieuHt, { rong: number; cao: number }> = {
  'cau-be-tong': { rong: 5, cao: 0.9 }, 'cau-sat': { rong: 3, cao: 1.1 }, cong: { rong: 1, cao: 0 }, 'bo-dat': { rong: 1.5, cao: 0.8 },
  'duong-ruong': { rong: 1.2, cao: 0.35 }, ranh: { rong: 0.6, cao: 0.3 }, muong: { rong: 3, cao: 0.5 }, song: { rong: 20, cao: 0 },
  'day-dien': { rong: 0, cao: 9 }, 'ranh-gioi': { rong: 0, cao: 0.8 }, 'pin-mat-troi': { rong: 2, cao: 0.8 },
};
export const laKieuHt = (v: unknown): v is KieuHt => typeof v === 'string' && (KIEU_HT as readonly string[]).includes(v);

const MAU = {
  beTong: [0.62, 0.62, 0.6], beTongToi: [0.45, 0.45, 0.44], sat: [0.32, 0.36, 0.4], satDo: [0.55, 0.22, 0.16], dat: [0.5, 0.4, 0.28],
  co: [0.36, 0.48, 0.22], nuoc: [0.2, 0.33, 0.32], dayRanh: [0.25, 0.24, 0.22], moc: [0.85, 0.85, 0.82], mocDo: [0.8, 0.15, 0.12],
} as const;
type M3 = readonly number[];
type D3 = [number, number, number];
export interface HinhHt { vt: number[]; mau: number[]; vc: number[]; nuoc: number[]; day: number[] }
const moi = (): HinhHt => ({ vt: [], mau: [], vc: [], nuoc: [], day: [] });

/** Lấy mẫu dọc tuyến mỗi `buoc` m: điểm + pháp tuyến phải (-tz, tx) + quãng s. */
export const mauDoc = (diem: ReadonlyArray<[number, number]>, buoc: number): Array<{ x: number; z: number; nx: number; nz: number; s: number }> => {
  const ra: Array<{ x: number; z: number; nx: number; nz: number; s: number }> = [];
  let s = 0;
  for (let i = 0; i + 1 < diem.length; i += 1) {
    const [ax, az] = diem[i]; const [bx, bz] = diem[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-6) continue;
    const [tx, tz] = [(bx - ax) / L, (bz - az) / L];
    const n = Math.max(1, Math.ceil(L / buoc));
    for (let k = 0; k < n; k += 1) ra.push({ x: ax + (tx * L * k) / n, z: az + (tz * L * k) / n, nx: -tz, nz: tx, s: s + (L * k) / n });
    s += L;
    if (i + 2 === diem.length) ra.push({ x: bx, z: bz, nx: -tz, nz: tx, s });
  }
  return ra;
};

const tg = (vt: number[], mau: number[] | null, a: D3, b: D3, c: D3, m: M3) => { vt.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); if (mau) for (let k = 0; k < 3; k += 1) mau.push(m[0], m[1], m[2]); };
/**
 * Tứ giác a-b-c-d thành hai tam giác (a, b, c) + (a, c, d); dải dọc tuyến a, b = lệch nhỏ -> lớn ở mặt cắt i, c, d ở i + 1 thì pháp
 * tuyến quay LÊN. Ghi cả vật cản khi `vc`.
 */
const tu = (h: HinhHt, a: D3, b: D3, c: D3, d: D3, m: M3, vc = false) => {
  tg(h.vt, h.mau, a, b, c, m); tg(h.vt, h.mau, a, c, d, m);
  if (vc) { tg(h.vc, null, a, b, c, m); tg(h.vc, null, a, c, d, m); }
};
/** Hộp đứng (trụ, cột) tâm (x, z), đáy y0, đỉnh y1, nửa cạnh r. */
const hop = (h: HinhHt, x: number, z: number, y0: number, y1: number, r: number, m: M3, vc = false) => {
  const g: D3[] = [[x - r, 0, z - r], [x + r, 0, z - r], [x + r, 0, z + r], [x - r, 0, z + r]];
  for (let i = 0; i < 4; i += 1) {
    const [p, q] = [g[i], g[(i + 1) % 4]];
    // Mặt bên quay RA NGOÀI (vật cản có hướng - `FIX_INTERNAL_EDGES`).
    tu(h, [q[0], y0, q[2]], [p[0], y0, p[2]], [p[0], y1, p[2]], [q[0], y1, q[2]], m, vc);
  }
  tu(h, [g[0][0], y1, g[0][2]], [g[3][0], y1, g[3][2]], [g[2][0], y1, g[2][2]], [g[1][0], y1, g[1][2]], m, vc);
};

/** Một dải dọc tuyến từ lệch o0 tới o1 (m, phải là dương), cao y(m, o). Mặt quay LÊN. */
const dai = (h: HinhHt, mau: ReturnType<typeof mauDoc>, o0: number, o1: number, y: (i: number, o: number) => number, m: M3, vc = false, kho: 'vt' | 'nuoc' = 'vt') => {
  for (let i = 0; i + 1 < mau.length; i += 1) {
    const [p, q] = [mau[i], mau[i + 1]];
    const A: D3 = [p.x + p.nx * o0, y(i, o0), p.z + p.nz * o0]; const B: D3 = [p.x + p.nx * o1, y(i, o1), p.z + p.nz * o1];
    const C: D3 = [q.x + q.nx * o1, y(i + 1, o1), q.z + q.nz * o1]; const D: D3 = [q.x + q.nx * o0, y(i + 1, o0), q.z + q.nz * o0];
    if (kho === 'nuoc') { tg(h.nuoc, null, A, C, B, m); tg(h.nuoc, null, A, D, C, m); } else tu(h, A, B, C, D, m, vc);
  }
};

/**
 * Cao độ mặt cầu dọc tuyến: nội suy tuyến tính giữa hai đầu (đặt trên mặt đất / mặt đường + 0,1 m), cầu bê tông vồng thêm theo
 * sin; luôn cao hơn mặt đất bên dưới ít nhất `thong` (0,6 m) ngoài hai đầu 2 m. THUẦN.
 */
export const caoMatCau = (mau: ReturnType<typeof mauDoc>, caoTai: (x: number, z: number) => number, vong: number): number[] => {
  const n = mau.length; const L = mau[n - 1].s || 1;
  const [y0, y1] = [caoTai(mau[0].x, mau[0].z) + 0.1, caoTai(mau[n - 1].x, mau[n - 1].z) + 0.1];
  return mau.map((m) => {
    const t = m.s / L;
    const y = y0 + (y1 - y0) * t + vong * Math.sin(Math.PI * t);
    return m.s > 2 && L - m.s > 2 ? Math.max(y, caoTai(m.x, m.z) + 0.6) : y;
  });
};

export const dungHaTang = (t: { kieu: KieuHt; diem: ReadonlyArray<[number, number]>; rong?: number; cao?: number }, caoTai: (x: number, z: number) => number): HinhHt => {
  const h = moi();
  const ts = THONG_SO_HT[t.kieu];
  const rong = t.rong ?? ts.rong; const cao = t.cao ?? ts.cao; const w = rong / 2;
  if (t.diem.length < 2) return h;
  if (t.kieu === 'cau-be-tong' || t.kieu === 'cau-sat') {
    const sat = t.kieu === 'cau-sat';
    const mau = mauDoc(t.diem, 2);
    const y = caoMatCau(mau, caoTai, sat ? 0.15 : 0.5);
    const day = sat ? 0.25 : 0.5;
    dai(h, mau, -w, w, (i) => y[i], sat ? MAU.sat : MAU.beTong, true);
    // Mặt dưới + hai mép dày `day`.
    dai(h, mau, w, -w, (i) => y[i] - day, MAU.beTongToi);
    for (const b of [-1, 1]) for (let i = 0; i + 1 < mau.length; i += 1) {
      const [p, q] = [mau[i], mau[i + 1]];
      const A: D3 = [p.x + p.nx * w * b, y[i] - day, p.z + p.nz * w * b]; const B: D3 = [q.x + q.nx * w * b, y[i + 1] - day, q.z + q.nz * w * b];
      const C: D3 = [B[0], y[i + 1], B[2]]; const D: D3 = [A[0], y[i], A[2]];
      if (b > 0) tu(h, A, B, C, D, MAU.beTongToi); else tu(h, B, A, D, C, MAU.beTongToi);
      // Lan can: bê tông = tường thấp liền (vật cản); sắt = hai thanh ngang + cột mỗi 2 m.
      const lc = w - 0.1;
      const P = (m: typeof p, yy: number): D3 => [m.x + m.nx * lc * b, yy, m.z + m.nz * lc * b];
      if (!sat) {
        tu(h, P(p, y[i]), P(q, y[i + 1]), P(q, y[i + 1] + cao), P(p, y[i] + cao), MAU.beTong, true);
        tu(h, P(q, y[i + 1]), P(p, y[i]), P(p, y[i] + cao), P(q, y[i + 1] + cao), MAU.beTong, true);
      } else {
        for (const yy of [cao * 0.5, cao]) {
          tu(h, P(p, y[i] + yy - 0.06), P(q, y[i + 1] + yy - 0.06), P(q, y[i + 1] + yy), P(p, y[i] + yy), MAU.satDo, true);
          tu(h, P(q, y[i + 1] + yy - 0.06), P(p, y[i] + yy - 0.06), P(p, y[i] + yy), P(q, y[i + 1] + yy), MAU.satDo);
        }
        hop(h, p.x + p.nx * lc * b, p.z + p.nz * lc * b, y[i], y[i] + cao, 0.04, MAU.satDo);
      }
    }
    // Trụ cầu mỗi ~8 m (bỏ hai đầu), từ mặt dưới xuống quá mặt đất 1 m.
    const L = mau[mau.length - 1].s;
    for (let i = 1; i + 1 < mau.length; i += 1) if (Math.floor(mau[i].s / 8) !== Math.floor(mau[i - 1].s / 8) && mau[i].s > 3 && L - mau[i].s > 3) {
      for (const b of [-1, 1]) hop(h, mau[i].x + mau[i].nx * (w - 0.5) * b, mau[i].z + mau[i].nz * (w - 0.5) * b, caoTai(mau[i].x, mau[i].z) - 1, y[i] - day, sat ? 0.15 : 0.3, MAU.beTongToi, true);
    }
    return h;
  }
  if (t.kieu === 'bo-dat' || t.kieu === 'duong-ruong') {
    // Hình thang: mặt trên rộng `rong`, mái dốc 1:1,5 xuống quá mặt đất 0,2 m (không hở chân).
    const mau = mauDoc(t.diem, 2);
    const nen = mau.map((m) => caoTai(m.x, m.z));
    const ngoai = w + cao * 1.5;
    const tren = t.kieu === 'bo-dat' ? MAU.co : MAU.dat;
    dai(h, mau, -w, w, (i) => nen[i] + cao, tren, true);
    dai(h, mau, w, ngoai, (i, o) => (o === w ? nen[i] + cao : nen[i] - 0.2), MAU.dat, true);
    dai(h, mau, -ngoai, -w, (i, o) => (o === -w ? nen[i] + cao : nen[i] - 0.2), MAU.dat, true);
    return h;
  }
  if (t.kieu === 'muong' || t.kieu === 'ranh') {
    const mau = mauDoc(t.diem, 2);
    const nen = mau.map((m) => caoTai(m.x, m.z));
    if (t.kieu === 'ranh') {
      // Máng chữ U: đáy tối, hai thành bê tông dày 0,12 m cao `cao` (vật cản thấp).
      dai(h, mau, -w, w, (i) => nen[i] + 0.04, MAU.dayRanh);
      for (const b of [-1, 1]) {
        const [o0, o1] = b < 0 ? [-w - 0.12, -w] : [w, w + 0.12];
        dai(h, mau, o0, o1, (i) => nen[i] + cao, MAU.beTong, true);
        dai(h, mau, b < 0 ? o1 : o0, b < 0 ? o1 : o0, (i) => nen[i] + cao, MAU.beTong);
        for (const o of [o0, o1]) for (let i = 0; i + 1 < mau.length; i += 1) {
          const [p, q] = [mau[i], mau[i + 1]];
          const A: D3 = [p.x + p.nx * o, nen[i] - 0.05, p.z + p.nz * o]; const B: D3 = [q.x + q.nx * o, nen[i + 1] - 0.05, q.z + q.nz * o];
          const C: D3 = [B[0], nen[i + 1] + cao, B[2]]; const D: D3 = [A[0], nen[i] + cao, A[2]];
          // Thành mỏng đi được từ cả hai phía: dựng mặt hai chiều (vật cản có hướng).
          tu(h, B, A, D, C, MAU.beTong, true); tu(h, A, B, C, D, MAU.beTong, true);
        }
      }
      return h;
    }
    // Mương: mặt nước giữa (nổi 6 cm trên đất) + hai bờ đất đắp cao `cao`, mặt trên 0,8 m.
    const muc = (i: number) => nen[i] + 0.06;
    dai(h, mau, -w, w, (i) => muc(i), MAU.nuoc, false, 'nuoc');
    for (const b of [-1, 1]) {
      const [a0, a1, a2, a3] = b > 0 ? [w, w + cao * 1.2, w + cao * 1.2 + 0.8, w + cao * 2.4 + 0.8] : [-(w + cao * 2.4 + 0.8), -(w + cao * 1.2 + 0.8), -(w + cao * 1.2), -w];
      const yb = (i: number, o: number) => (Math.abs(o) === w || Math.abs(o) === w + cao * 2.4 + 0.8 ? nen[i] - 0.15 : nen[i] + cao);
      dai(h, mau, a0, a1, yb, MAU.dat, true); dai(h, mau, a1, a2, yb, MAU.co, true); dai(h, mau, a2, a3, yb, MAU.dat, true);
    }
    return h;
  }
  if (t.kieu === 'cong') {
    // Ống bê tông đường kính `rong` nằm theo tuyến, tâm ngang mặt đất (nửa dưới chìm) + tường đầu cống ở hai đầu.
    const mau = mauDoc(t.diem, 1.5);
    const r = w; const SO = 10;
    for (let i = 0; i + 1 < mau.length; i += 1) {
      const [p, q] = [mau[i], mau[i + 1]];
      const [yp, yq] = [caoTai(p.x, p.z), caoTai(q.x, q.z)];
      for (let k = 0; k < SO; k += 1) {
        const [g0, g1] = [(k / SO) * Math.PI, ((k + 1) / SO) * Math.PI];
        const V = (m: typeof p, y0: number, g: number, rr: number): D3 => [m.x + m.nx * Math.cos(g) * rr, y0 + Math.sin(g) * rr - r * 0.3, m.z + m.nz * Math.cos(g) * rr];
        tu(h, V(p, yp, g0, r), V(q, yq, g0, r), V(q, yq, g1, r), V(p, yp, g1, r), MAU.beTong);
        tu(h, V(q, yq, g0, r * 0.82), V(p, yp, g0, r * 0.82), V(p, yp, g1, r * 0.82), V(q, yq, g1, r * 0.82), MAU.beTongToi);
      }
    }
    for (const m of [mau[0], mau[mau.length - 1]]) hop(h, m.x, m.z, caoTai(m.x, m.z) - 0.3, caoTai(m.x, m.z) + r * 0.9, 0.12, MAU.beTong);
    return h;
  }
  if (t.kieu === 'pin-mat-troi') {
    // Cùng một nguồn hình với trò chơi (`khuonPin` + `viTriPin`), trải ra thành tam giác liền.
    const k = khuonPin(rong, cao);
    for (const q of viTriPin(t.diem, caoTai)) {
      const [c, sn] = [Math.cos(q.goc), Math.sin(q.goc)];
      for (const g of [k.tam, k.chan]) for (let i = 0; i < g.vt.length; i += 3) {
        h.vt.push(q.x + g.vt[i] * c + g.vt[i + 2] * sn, q.y + g.vt[i + 1], q.z - g.vt[i] * sn + g.vt[i + 2] * c);
        h.mau.push(g.mau[i], g.mau[i + 1], g.mau[i + 2]);
      }
    }
    return h;
  }
  if (t.kieu === 'day-dien' || t.kieu === 'ranh-gioi') {
    const cach = t.kieu === 'day-dien' ? 35 : 50;
    const ds = diemCach(t.diem, cach);
    const caoCot = t.kieu === 'day-dien' ? cao : 0.8;
    for (const [x, z] of ds) {
      const y0 = caoTai(x, z);
      if (t.kieu === 'day-dien') { hop(h, x, z, y0 - 0.5, y0 + caoCot, 0.13, MAU.beTong, true); hop(h, x, z, y0 + caoCot - 0.6, y0 + caoCot - 0.5, 0.9, MAU.sat); }
      else { hop(h, x, z, y0 - 0.3, y0 + caoCot - 0.15, 0.1, MAU.moc, true); hop(h, x, z, y0 + caoCot - 0.15, y0 + caoCot, 0.1, MAU.mocDo); }
    }
    // Dây: ba sợi võng giữa hai cột (parabol, võng 4% nhịp) - đoạn thẳng liền (x, y, z, x, y, z).
    if (t.kieu === 'day-dien') for (let i = 0; i + 1 < ds.length; i += 1) {
      const [a, b] = [ds[i], ds[i + 1]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, nz] = [-(b[1] - a[1]) / (L || 1), (b[0] - a[0]) / (L || 1)];
      const [ya, yb] = [caoTai(a[0], a[1]) + caoCot - 0.55, caoTai(b[0], b[1]) + caoCot - 0.55];
      for (const o of [-0.8, 0, 0.8]) for (let k = 0; k < 8; k += 1) {
        const P = (u: number): D3 => [a[0] + (b[0] - a[0]) * u + nx * o, ya + (yb - ya) * u - 4 * 0.04 * L * u * (1 - u), a[1] + (b[1] - a[1]) * u + nz * o];
        const p0 = P(k / 8); const p1 = P((k + 1) / 8);
        h.day.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
      }
    }
    return h;
  }
  return h;
};

/** Chỗ đặt một tấm pin: gốc ở MẶT ĐẤT giữa tấm, `goc` quay quanh trục đứng (rad) để +z của khuôn quay về phía nam. */
export interface ChoPin { x: number; y: number; z: number; goc: number }

/** Mỗi 1,1 m dọc tuyến một tấm pin. THUẦN. */
export const viTriPin = (diem: ReadonlyArray<[number, number]>, caoTai: (x: number, z: number) => number): ChoPin[] => {
  if (diem.length < 2) return [];
  const ds = diemCach(diem, 1.1);
  const ra: ChoPin[] = [];
  for (let i = 0; i + 1 < ds.length; i += 1) {
    const [a, b] = [ds[i], ds[i + 1]];
    // Khuôn đối xứng theo chiều dọc tuyến nên tuyến vẽ ngược chiều chỉ cần đảo hướng cho mép thấp vẫn về nam (+z).
    const s = b[0] - a[0] < 0 ? -1 : 1;
    const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ra.push({ x, y: caoTai(x, z), z, goc: Math.atan2(-(b[1] - a[1]) * s, (b[0] - a[0]) * s) });
  }
  return ra;
};

/**
 * KHUÔN một tấm pin: 0,96 x `rong` m nghiêng 15 độ, mép THẤP về +z (nam - đúng hướng nắng ở bắc bán cầu), tâm cao `cao`; hai chân cột.
 * Trò chơi vẽ hàng chục nghìn tấm từ một khuôn (LO-0130) nên phần `tam` và `chan` tách riêng: ở xa chỉ vẽ mặt tấm. THUẦN.
 */
export const khuonPin = (rong: number, cao: number): { tam: HinhHt; chan: HinhHt } => {
  const [tam, chan] = [moi(), moi()];
  const w = rong / 2; const doc = w * Math.sin((15 * Math.PI) / 180);
  const P = (u: number, o: number): D3 => [u, cao + (o < 0 ? doc : -doc), o];
  const [A, B, C, D] = [P(-0.48, w), P(0.48, w), P(0.48, -w), P(-0.48, -w)];
  tu(tam, A, B, C, D, [0.1, 0.16, 0.32]);
  tu(tam, B, A, D, C, [0.55, 0.57, 0.6]);
  for (const o of [w * 0.6, -w * 0.6]) hop(chan, 0, o, -0.2, cao + (o < 0 ? doc * 0.6 : -doc * 0.6), 0.04, [0.55, 0.57, 0.6]);
  return { tam, chan };
};

/** Các điểm cách đều `cach` m dọc tuyến (gồm hai đầu). THUẦN. */
export const diemCach = (diem: ReadonlyArray<[number, number]>, cach: number): Array<[number, number]> => {
  const ra: Array<[number, number]> = [[diem[0][0], diem[0][1]]];
  let du = cach;
  for (let i = 0; i + 1 < diem.length; i += 1) {
    const [ax, az] = diem[i]; const [bx, bz] = diem[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    let s = du;
    while (s <= L) { ra.push([ax + ((bx - ax) * s) / L, az + ((bz - az) * s) / L]); s += cach; }
    du = s - L;
  }
  const cuoi = diem[diem.length - 1];
  const tr = ra[ra.length - 1];
  if (Math.hypot(cuoi[0] - tr[0], cuoi[1] - tr[1]) > cach * 0.4) ra.push([cuoi[0], cuoi[1]]);
  return ra;
};

/**
 * SÔNG / KÊNH thành các "hồ" (đa giác + mực nước) mỗi đoạn ~60 m - dùng lại toàn bộ lớp nước của trò chơi (mặt nước, bơi, dưới
 * nước, khoét lòng khi đủ rộng). Mực nước: `muc` nếu studio đặt; không thì sông rộng >= 30 m lấy đất THẤP nhất của đoạn - 0,3 m
 * (lòng được khoét), sông hẹp lấy đất CAO nhất + 4 cm (mặt nước nổi như dải - lưới đất 30 m không hạ được lòng hẹp). THUẦN.
 */
export const songThanhHo = (diem: ReadonlyArray<[number, number]>, rong: number, caoTai: (x: number, z: number) => number, muc?: number, ma = 'song') => {
  const mau = mauDoc(diem, 4);
  const ra: Array<{ osm: number; ten: string | null; dienTich: number; muc: number; tam: [number, number]; vong: Array<[number, number]> }> = [];
  const w = rong / 2;
  let i0 = 0;
  let so = 0;
  while (i0 + 1 < mau.length) {
    let i1 = i0 + 1;
    while (i1 + 1 < mau.length && mau[i1].s - mau[i0].s < 60) i1 += 1;
    const doan = mau.slice(i0, i1 + 1);
    const trai = doan.map((m): [number, number] => [m.x - m.nx * w, m.z - m.nz * w]);
    const phai = doan.map((m): [number, number] => [m.x + m.nx * w, m.z + m.nz * w]);
    const vong = [...phai, ...trai.reverse()];
    const cao = doan.flatMap((m) => [caoTai(m.x, m.z), caoTai(m.x - m.nx * w, m.z - m.nz * w), caoTai(m.x + m.nx * w, m.z + m.nz * w)]);
    const L = doan[doan.length - 1].s - doan[0].s;
    const giua = doan[Math.floor(doan.length / 2)];
    ra.push({ osm: -1, ten: `${ma}#${so}`, dienTich: L * rong, muc: muc ?? (rong >= 30 ? nhoNhat(cao) - 0.3 : lonNhat(cao) + 0.04), tam: [giua.x, giua.z], vong });
    so += 1;
    i0 = i1;
  }
  return ra;
};

/** Độ dốc từng đoạn (%) + trung bình + chênh cao (W4.2): `caoTai` đo ở hai đầu mỗi đoạn. THUẦN. */
export const doDocTuyen = (diem: ReadonlyArray<[number, number]>, caoTai: (x: number, z: number) => number): { doan: number[]; trungBinh: number; lonNhat: number; chenh: number } => {
  const doan: number[] = [];
  let tongL = 0; let tongLen = 0;
  for (let i = 0; i + 1 < diem.length; i += 1) {
    const L = Math.hypot(diem[i + 1][0] - diem[i][0], diem[i + 1][1] - diem[i][1]);
    const dh = caoTai(diem[i + 1][0], diem[i + 1][1]) - caoTai(diem[i][0], diem[i][1]);
    doan.push(L > 0 ? (Math.abs(dh) / L) * 100 : 0);
    tongL += L; tongLen += Math.abs(dh);
  }
  const ys = diem.map(([x, z]) => caoTai(x, z));
  return { doan, trungBinh: tongL > 0 ? (tongLen / tongL) * 100 : 0, lonNhat: Math.max(0, lonNhat(doan)), chenh: lonNhat(ys) - nhoNhat(ys) };
};

/** Uốn cong tuyến bằng spline Catmull-Rom qua các đỉnh (W4.2 "đường cong spline"): `moi` điểm chèn giữa hai đỉnh. THUẦN. */
export const catmullRom = (diem: ReadonlyArray<[number, number]>, moi = 4): Array<[number, number]> => {
  if (diem.length < 3) return diem.map(([x, z]) => [x, z]);
  const ra: Array<[number, number]> = [];
  const P = (i: number) => diem[Math.max(0, Math.min(diem.length - 1, i))];
  for (let i = 0; i + 1 < diem.length; i += 1) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < moi; k += 1) {
      const t = k / moi; const t2 = t * t; const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      ra.push([Math.round(f(p0[0], p1[0], p2[0], p3[0]) * 10) / 10, Math.round(f(p0[1], p1[1], p2[1], p3[1]) * 10) / 10]);
    }
  }
  const c = diem[diem.length - 1];
  ra.push([c[0], c[1]]);
  return ra;
};
