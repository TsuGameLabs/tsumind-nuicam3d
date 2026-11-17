/**
 * ĐỒNG BỘ THỜI GIAN THỰC (phase MP1, 16/11/2026) - LÕI THUẦN dùng chung cho máy chủ phòng (`workers/phong`) và trình duyệt
 * (`src/giao-dien/nhieu-nguoi.ts`). Không three.js, không DOM, không `import.meta.env` (Worker nhập tệp này).
 *
 *  - GÓI NHỊ PHÂN CÓ PHIÊN BẢN (`GIAO_THUC` = 2): vị trí lượng tử 1 cm (int32), hướng 16 bit, vận tốc cm/s (int16) để ngoại suy, mốc
 *    giờ theo ĐỒNG HỒ CHUNG (giờ máy chủ). Trường ít đổi (trạng thái `tt`, phương tiện `pt`, đèn) chỉ gửi khi ĐỔI hoặc ở gói KHOÁ
 *    (mỗi `KHOANG_KHOA` ms) - delta theo khung; còi / phanh là bit cờ ở mọi gói. Máy khách cũ (JSON, `GIAO_THUC` 1) vẫn chạy MỘT bản:
 *    phòng đổi gói nhị phân sang tin JSON `vt` cho họ.
 *  - ĐỒNG HỒ CHUNG kiểu NTP: `ping` / `pong` mỗi `NHIP_PING` ms, chọn mẫu có vòng trễ NHỎ NHẤT trong `SO_MAU_DONG_HO` mẫu gần nhất.
 *    Vòng trễ đó cũng là số đo của chấm MẠNG trên HUD (U1).
 *  - BỘ ĐỆM NỘI SUY: vẽ người khác ở `TRE_NOI_SUY` ms trong quá khứ (giữa hai gói đã nhận), hết gói thì NGOẠI SUY theo vận tốc tối đa
 *    `NGOAI_SUY_TOI_DA` ms rồi đứng; gói mới làm lệch chỗ đang vẽ thì sai số được LÀM MƯỢT (tắt dần) thay vì nhảy.
 *  - LƯỚI QUAN TÂM `O_QUAN_TAM` m: phòng chỉ chuyển gói đủ nhịp cho người ở cùng / kề ô; người xa nhận tối đa 1 gói / giây (vẫn
 *    thấy nhau trong bảng "Người đang chơi" và ở xa).
 *  - NHỊP GỬI: 20 Hz khi di chuyển, 10 Hz khi đứng yên (vẫn là nhịp tim) - CHỈ khi có người ở gần; người cùng phòng ở xa thì
 *    2 Hz / 0,5 Hz; một mình trong phòng thì 15 giây một nhịp (`khoangGui`).
 *    Tiêu chí 0 đồng: Durable Objects gói free tính tin WebSocket đến (20 tin = 1 lượt) và giờ thức - người chơi một mình không
 *    đốt hạn mức cho không ai xem.
 */

export const GIAO_THUC = 2;
/** Mã loại gói (byte đầu). */
export const GOI = { vt: 1, vtPhat: 2, ping: 3, pong: 4 } as const;
/** Bit của byte cờ (`mask`). */
export const CO = { tt: 1, pt: 2, den: 4, coi: 8, phanh: 16 } as const;
export const DAU_VT = 26;
export const KHOANG_KHOA = 1000;
export const NHIP_PING = 2000;
export const SO_MAU_DONG_HO = 8;
export const TRE_NOI_SUY = 100;
export const NGOAI_SUY_TOI_DA = 250;
export const LAM_MUOT_SAI_SO = 0.15;
/** Lệch quá xa (dịch chuyển tức thời, lên cáp treo...): đặt thẳng, không làm mượt. */
export const NHAY_XA = 8;
export const O_QUAN_TAM = 64;
export const KHOANG_XA = 1000;
/** Tầm "có người ở gần" để máy khách lên nhịp cao (m) - rộng hơn hai ô quan tâm một chút. */
export const TAM_GAN = 160;
/** Hạn mức tin / giây / người của phòng: gói nhị phân (vị trí + ping) và tin JSON tách riêng. */
export const HAN_NHI_PHAN = 30;
export const HAN_JSON = 8;

/** Đèn xe: 0 tắt, 1 cos, 2 pha (passing gửi là pha trong lúc nháy). */
export type MaDen = 0 | 1 | 2;
export interface GoiVt {
  seq: number;
  /** Mốc lấy mẫu theo đồng hồ chung (ms). */
  t: number;
  x: number; z: number; h: number; vx: number; vz: number;
  tt?: string; pt?: string; den?: MaDen;
  coi: boolean; phanh: boolean;
}

const HAI_PI = Math.PI * 2;
const CHUOI_OK = /^[a-z0-9-]{0,20}$/;
const kep = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
/** Góc -> 16 bit (0..65535). THUẦN. */
export const maGoc = (h: number): number => Math.round((((h % HAI_PI) + HAI_PI) % HAI_PI) / HAI_PI * 65536) & 0xffff;
export const giaiGoc = (m: number): number => { const g = (m / 65536) * HAI_PI; return g > Math.PI ? g - HAI_PI : g; };
/** Hiệu góc ngắn nhất b - a trong (-pi, pi]. THUẦN. */
export const hieuGoc = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const ghiChuoi = (dv: DataView, o: number, s: string): number => {
  dv.setUint8(o, s.length);
  for (let i = 0; i < s.length; i += 1) dv.setUint8(o + 1 + i, s.charCodeAt(i));
  return o + 1 + s.length;
};
const docChuoi = (dv: DataView, o: number): [string, number] | null => {
  if (o >= dv.byteLength) return null;
  const n = dv.getUint8(o);
  if (n > 20 || o + 1 + n > dv.byteLength) return null;
  let s = '';
  for (let i = 0; i < n; i += 1) s += String.fromCharCode(dv.getUint8(o + 1 + i));
  return CHUOI_OK.test(s) ? [s, o + 1 + n] : null;
};

/** Mã hóa gói vị trí máy khách -> phòng (`GOI.vt`). `tt` / `pt` / `den` có mặt = gửi kèm (delta). THUẦN. */
export const maVt = (g: GoiVt): ArrayBuffer => {
  const tt = g.tt !== undefined && CHUOI_OK.test(g.tt) ? g.tt : undefined;
  const pt = g.pt !== undefined && CHUOI_OK.test(g.pt) ? g.pt : undefined;
  const buf = new ArrayBuffer(DAU_VT + (tt !== undefined ? 1 + tt.length : 0) + (pt !== undefined ? 1 + pt.length : 0) + (g.den !== undefined ? 1 : 0));
  const dv = new DataView(buf);
  const mask = (tt !== undefined ? CO.tt : 0) | (pt !== undefined ? CO.pt : 0) | (g.den !== undefined ? CO.den : 0) | (g.coi ? CO.coi : 0) | (g.phanh ? CO.phanh : 0);
  dv.setUint8(0, GOI.vt);
  dv.setUint8(1, mask);
  dv.setUint16(2, g.seq & 0xffff, true);
  dv.setFloat64(4, g.t, true);
  dv.setInt32(12, Math.round(kep(g.x, -20000, 20000) * 100), true);
  dv.setInt32(16, Math.round(kep(g.z, -20000, 20000) * 100), true);
  dv.setUint16(20, maGoc(g.h), true);
  dv.setInt16(22, Math.round(kep(g.vx, -300, 300) * 100), true);
  dv.setInt16(24, Math.round(kep(g.vz, -300, 300) * 100), true);
  let o = DAU_VT;
  if (tt !== undefined) o = ghiChuoi(dv, o, tt);
  if (pt !== undefined) o = ghiChuoi(dv, o, pt);
  if (g.den !== undefined) dv.setUint8(o, g.den);
  return buf;
};

/** Giải phần thân gói vị trí bắt đầu ở `goc` (byte cờ). Sai dạng / ngoài khoảng -> null. THUẦN. */
const giaiThanVt = (dv: DataView, goc: number): GoiVt | null => {
  if (dv.byteLength < goc + DAU_VT - 1) return null;
  const mask = dv.getUint8(goc);
  const t = dv.getFloat64(goc + 3, true);
  if (!Number.isFinite(t)) return null;
  const g: GoiVt = {
    seq: dv.getUint16(goc + 1, true), t,
    x: dv.getInt32(goc + 11, true) / 100, z: dv.getInt32(goc + 15, true) / 100, h: giaiGoc(dv.getUint16(goc + 19, true)),
    vx: dv.getInt16(goc + 21, true) / 100, vz: dv.getInt16(goc + 23, true) / 100,
    coi: (mask & CO.coi) !== 0, phanh: (mask & CO.phanh) !== 0,
  };
  if (Math.abs(g.x) > 20000 || Math.abs(g.z) > 20000) return null;
  let o = goc + DAU_VT - 1;
  if (mask & CO.tt) { const r = docChuoi(dv, o); if (!r) return null; [g.tt, o] = r; }
  if (mask & CO.pt) { const r = docChuoi(dv, o); if (!r) return null; [g.pt, o] = r; }
  if (mask & CO.den) { if (o >= dv.byteLength) return null; const d = dv.getUint8(o); if (d > 2) return null; g.den = d as MaDen; o += 1; }
  return o === dv.byteLength ? g : null;
};

/** Giải gói máy khách gửi (`GOI.vt`). THUẦN. */
export const giaiVt = (b: ArrayBuffer): GoiVt | null => {
  if (b.byteLength < DAU_VT || b.byteLength > 80) return null;
  const dv = new DataView(b);
  return dv.getUint8(0) === GOI.vt ? giaiThanVt(dv, 1) : null;
};

/** Phòng chuyển tiếp: `GOI.vtPhat` + mã người gửi (uint32) + thân gói gốc (từ byte cờ). THUẦN. */
export const maVtPhat = (id: number, goc: ArrayBuffer): ArrayBuffer => {
  const ra = new Uint8Array(goc.byteLength + 4);
  ra[0] = GOI.vtPhat;
  new DataView(ra.buffer).setUint32(1, id >>> 0, true);
  ra.set(new Uint8Array(goc, 1), 5);
  return ra.buffer;
};
export const giaiVtPhat = (b: ArrayBuffer): { id: number; g: GoiVt } | null => {
  if (b.byteLength < DAU_VT + 4 || b.byteLength > 84) return null;
  const dv = new DataView(b);
  if (dv.getUint8(0) !== GOI.vtPhat) return null;
  const g = giaiThanVt(dv, 5);
  return g ? { id: dv.getUint32(1, true), g } : null;
};

/** Ping: máy khách gửi giờ máy mình; phòng trả kèm giờ máy chủ. THUẦN. */
export const maPing = (t0: number): ArrayBuffer => { const b = new ArrayBuffer(9); const dv = new DataView(b); dv.setUint8(0, GOI.ping); dv.setFloat64(1, t0, true); return b; };
export const giaiPing = (b: ArrayBuffer): number | null => {
  if (b.byteLength !== 9) return null;
  const dv = new DataView(b);
  const t = dv.getFloat64(1, true);
  return dv.getUint8(0) === GOI.ping && Number.isFinite(t) ? t : null;
};
export const maPong = (t0: number, mayChu: number): ArrayBuffer => {
  const b = new ArrayBuffer(17); const dv = new DataView(b);
  dv.setUint8(0, GOI.pong); dv.setFloat64(1, t0, true); dv.setFloat64(9, mayChu, true);
  return b;
};
export const giaiPong = (b: ArrayBuffer): { t0: number; mayChu: number } | null => {
  if (b.byteLength !== 17) return null;
  const dv = new DataView(b);
  if (dv.getUint8(0) !== GOI.pong) return null;
  const t0 = dv.getFloat64(1, true); const mayChu = dv.getFloat64(9, true);
  return Number.isFinite(t0) && Number.isFinite(mayChu) ? { t0, mayChu } : null;
};
export const loaiGoi = (b: ArrayBuffer): number => (b.byteLength ? new Uint8Array(b, 0, 1)[0] : 0);

// ---------------------------------------------------------------- ĐỒNG HỒ CHUNG
export interface MauDongHo { gui: number; nhan: number; mayChu: number }
/**
 * Thêm một mẫu ping / pong (giữ `SO_MAU_DONG_HO` mẫu gần nhất, đổi `mau` tại chỗ), trả { lệch, trễ }: lệch = giờ máy chủ - giờ máy
 * này (ms) từ mẫu có vòng trễ NHỎ NHẤT (ít bị hàng đợi làm sai nhất - cách lọc của NTP), trễ = vòng trễ của mẫu MỚI (chấm mạng). THUẦN.
 */
export const themMauDongHo = (mau: MauDongHo[], moi: MauDongHo): { lech: number; tre: number } => {
  mau.push(moi);
  if (mau.length > SO_MAU_DONG_HO) mau.splice(0, mau.length - SO_MAU_DONG_HO);
  let tot = mau[0];
  for (const m of mau) if (m.nhan - m.gui < tot.nhan - tot.gui) tot = m;
  return { lech: tot.mayChu + (tot.nhan - tot.gui) / 2 - tot.nhan, tre: Math.max(0, moi.nhan - moi.gui) };
};

// ---------------------------------------------------------------- BỘ ĐỆM NỘI SUY
export interface MauVt { t: number; x: number; z: number; h: number; vx: number; vz: number }
export interface BoDemVt {
  /** Vòng `SO_O_DEM` ô cấp phát MỘT lần; `dau` = ô cũ nhất, `n` = số ô đang dùng (tăng dần theo t). */
  o: MauVt[]; dau: number; n: number;
  /** Sai số đang làm mượt (m, rad) - cộng vào chỗ vẽ rồi tắt dần. */
  lx: number; lz: number; lh: number;
  /** Mốc vẽ ở khung trước (đồng hồ chung, ms; NaN = chưa vẽ) - đo độ nhảy khi gói mới tới. */
  tVe: number;
}
export const SO_O_DEM = 16;
export const taoBoDem = (): BoDemVt => ({
  o: Array.from({ length: SO_O_DEM }, () => ({ t: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0 })), dau: 0, n: 0, lx: 0, lz: 0, lh: 0, tVe: NaN,
});
const oThu = (b: BoDemVt, i: number): MauVt => b.o[(b.dau + i) % SO_O_DEM];

/** MP2: vận tốc ở mẫu MỚI NHẤT của bộ đệm (m/s) - dùng khi nhận tay lái / nhảy khỏi xe đang chạy. THUẦN. */
export const vanTocCuoi = (b: BoDemVt): { vx: number; vz: number } => {
  if (!b.n) return { vx: 0, vz: 0 };
  const m = oThu(b, b.n - 1);
  return { vx: m.vx, vz: m.vz };
};

export interface DiemVe { x: number; z: number; h: number; /** 'noi' giữa hai gói, 'ngoai' ngoại suy, 'giu' đứng chờ, 'trong' chưa có gói. */ kieu: 'noi' | 'ngoai' | 'giu' | 'trong' }
/** Chỗ theo bộ đệm ở thời điểm `tVe` (đồng hồ chung, ms) - ghi vào `ra`, không cấp phát. THUẦN. */
export const mauTai = (b: BoDemVt, tVe: number, ra: DiemVe): DiemVe => {
  if (!b.n) { ra.kieu = 'trong'; return ra; }
  const dau = oThu(b, 0);
  if (tVe <= dau.t) { ra.x = dau.x; ra.z = dau.z; ra.h = dau.h; ra.kieu = 'giu'; return ra; }
  const cuoi = oThu(b, b.n - 1);
  if (tVe >= cuoi.t) {
    const dt = Math.min(tVe - cuoi.t, NGOAI_SUY_TOI_DA) / 1000;
    ra.x = cuoi.x + cuoi.vx * dt; ra.z = cuoi.z + cuoi.vz * dt; ra.h = cuoi.h;
    ra.kieu = tVe - cuoi.t > NGOAI_SUY_TOI_DA ? 'giu' : 'ngoai';
    return ra;
  }
  for (let i = b.n - 2; i >= 0; i -= 1) {
    const a = oThu(b, i);
    if (a.t > tVe) continue;
    const c = oThu(b, i + 1);
    const k = (tVe - a.t) / Math.max(1e-6, c.t - a.t);
    ra.x = a.x + (c.x - a.x) * k; ra.z = a.z + (c.z - a.z) * k; ra.h = a.h + hieuGoc(a.h, c.h) * k;
    ra.kieu = 'noi';
    return ra;
  }
  ra.x = dau.x; ra.z = dau.z; ra.h = dau.h; ra.kieu = 'giu';
  return ra;
};

const truoc: DiemVe = { x: 0, z: 0, h: 0, kieu: 'trong' };
const sau: DiemVe = { x: 0, z: 0, h: 0, kieu: 'trong' };
/**
 * Thêm mẫu (bỏ mẫu cũ hơn / trùng mẫu mới nhất - TCP đã giữ thứ tự, chỉ phòng hờ). Nếu khung trước đang vẽ ở đoạn NGOẠI SUY (sau
 * gói cuối) thì gói mới có thể dời chỗ ở CÙNG mốc vẽ: phần dời đó thành sai số làm mượt (tắt dần) thay vì nhảy; dời quá `NHAY_XA` m
 * = dịch chuyển thật -> đặt thẳng. Không cấp phát. THUẦN (đổi `b`).
 */
export const themMauVt = (b: BoDemVt, t: number, x: number, z: number, h: number, vx: number, vz: number): boolean => {
  if (b.n && t <= oThu(b, b.n - 1).t) return false;
  const doLech = b.n > 0 && Number.isFinite(b.tVe) && b.tVe > oThu(b, b.n - 1).t;
  if (doLech) mauTai(b, b.tVe, truoc);
  if (b.n === SO_O_DEM) { b.dau = (b.dau + 1) % SO_O_DEM; b.n -= 1; }
  const m = oThu(b, b.n);
  m.t = t; m.x = x; m.z = z; m.h = h; m.vx = vx; m.vz = vz;
  b.n += 1;
  if (doLech) {
    mauTai(b, b.tVe, sau);
    const nx = b.lx + truoc.x - sau.x; const nz = b.lz + truoc.z - sau.z;
    if (Math.hypot(nx, nz) > NHAY_XA) { b.lx = 0; b.lz = 0; b.lh = 0; } else { b.lx = nx; b.lz = nz; b.lh += hieuGoc(sau.h, truoc.h); }
  }
  return true;
};

/**
 * MỘT KHUNG VẼ của một người khác: chỗ theo bộ đệm ở `bayGio - TRE_NOI_SUY` + sai số đang làm mượt (tắt dần theo
 * `LAM_MUOT_SAI_SO` giây). Ghi vào `ra`. THUẦN (đổi `b`).
 */
export const veKhung = (b: BoDemVt, bayGio: number, dt: number, ra: DiemVe): DiemVe => {
  const tVe = bayGio - TRE_NOI_SUY;
  mauTai(b, tVe, ra);
  if (ra.kieu === 'trong') return ra;
  b.tVe = tVe;
  const tat = Math.exp(-Math.max(0, dt) / LAM_MUOT_SAI_SO);
  b.lx *= tat; b.lz *= tat; b.lh *= tat;
  if (Math.abs(b.lx) < 1e-4) b.lx = 0;
  if (Math.abs(b.lz) < 1e-4) b.lz = 0;
  if (Math.abs(b.lh) < 1e-4) b.lh = 0;
  ra.x += b.lx; ra.z += b.lz; ra.h += b.lh;
  return ra;
};

// ---------------------------------------------------------------- NHỊP GỬI + LƯỚI QUAN TÂM
/**
 * Mức "có ai xem": `gan` = có người trong `TAM_GAN` m; `xa` = phòng có người nhưng ở xa; `mot-minh` = phòng chỉ có mình (gửi nhịp
 * tim thưa để phòng lưu chỗ cho người mới vào và Durable Object được NGỦ ĐÔNG giữa hai nhịp). THUẦN.
 */
export type MucXem = 'gan' | 'xa' | 'mot-minh';
/** Khoảng giữa hai gói vị trí (ms): gần 20 Hz đi / 10 Hz đứng; xa 2 Hz / 0,5 Hz; một mình 15 giây. THUẦN. */
export const khoangGui = (dangDi: boolean, muc: MucXem): number => (muc === 'gan' ? (dangDi ? 50 : 100) : muc === 'xa' ? (dangDi ? 500 : 2000) : 15000);
/** Khoảng giữa hai ping đồng hồ (ms): một mình thì thưa (chấm mạng vẫn có số). THUẦN. */
export const khoangPing = (muc: MucXem): number => (muc === 'mot-minh' ? 15000 : NHIP_PING);
/** Mức xem từ vị trí người khác đã biết (vị trí hữu hạn mới tính khoảng cách). THUẦN, không cấp phát. */
export const mucXem = (toi: { x: number; z: number }, khac: Iterable<{ x: number; z: number }>): MucXem => {
  let co = false;
  for (const k of khac) {
    co = true;
    if (Number.isFinite(k.x) && Math.hypot(k.x - toi.x, k.z - toi.z) < TAM_GAN) return 'gan';
  }
  return co ? 'xa' : 'mot-minh';
};

/** Đang di chuyển: vận tốc > 0,2 m/s hoặc đang quay. THUẦN. */
export const dangDiChuyen = (vx: number, vz: number, quay: number): boolean => Math.hypot(vx, vz) > 0.2 || Math.abs(quay) > 0.3;

/** Ô lưới quan tâm. THUẦN. */
export const oQuanTam = (x: number, z: number): [number, number] => [Math.floor(x / O_QUAN_TAM), Math.floor(z / O_QUAN_TAM)];
/** Hai vị trí cùng / kề ô quan tâm (lưới 3x3). Chưa biết vị trí người nhận -> coi là gần (gửi đủ). THUẦN. */
export const ganNhau = (a: { x: number; z: number } | undefined, b: { x: number; z: number } | undefined): boolean => {
  if (!a || !b) return true;
  return Math.abs(Math.floor(a.x / O_QUAN_TAM) - Math.floor(b.x / O_QUAN_TAM)) <= 1 && Math.abs(Math.floor(a.z / O_QUAN_TAM) - Math.floor(b.z / O_QUAN_TAM)) <= 1;
};

/** Trạng thái người gửi lưu trên phòng (đính kèm WebSocket) - cho người mới vào + máy khách JSON cũ. */
export interface TrangThaiVt { x: number; z: number; h: number; tt: string; pt: string; den: MaDen }
/** Gộp gói (delta) vào trạng thái đã biết. Không có trạng thái cũ thì mặc định đứng / đi bộ / đèn tắt. THUẦN. */
export const gopVt = (cu: TrangThaiVt | undefined, g: GoiVt): TrangThaiVt => ({
  x: g.x, z: g.z, h: g.h, tt: g.tt ?? cu?.tt ?? 'dung', pt: g.pt ?? cu?.pt ?? 'di-bo', den: g.den ?? cu?.den ?? 0,
});

/**
 * Trạng thái ít đổi (tt / pt / đèn) có ĐỔI THẬT so với chỗ phòng đang lưu không. Gói khóa mỗi giây mang lại cùng giá trị - không
 * tính là đổi (nếu tính thì người ở xa nhận 2 gói / giây thay vì 1). Chưa có trạng thái = đổi. THUẦN.
 */
export const doiThat = (cu: TrangThaiVt | undefined, g: GoiVt): boolean =>
  !cu || (g.tt !== undefined && g.tt !== cu.tt) || (g.pt !== undefined && g.pt !== cu.pt) || (g.den !== undefined && g.den !== cu.den);
/**
 * Gói ĐẦY ĐỦ (kèm tt / pt / đèn từ trạng thái phòng lưu) cho người ở xa: họ chỉ nhận ~1 gói / giây nên gói khóa của người gửi gần như
 * không bao giờ tới họ - thiếu bước này thì người xa thấy người lái xe như đang đi bộ. THUẦN (cấp phát - chỉ gọi <= 1 lần / giây / người).
 */
export const goiDu = (g: GoiVt, v: TrangThaiVt): GoiVt => ({ ...g, tt: v.tt, pt: v.pt, den: v.den });
/**
 * Phòng quyết định gửi gói của người A tới người B: gần (lưới 3x3) thì luôn gửi; xa thì chỉ khi trạng thái ĐỔI THẬT (`doiThat`)
 * hoặc đã quá `KHOANG_XA` ms kể từ gói gần nhất gửi tới người xa. THUẦN.
 */
export const nenChuyen = (gan: boolean, doi: boolean, bay: number, lanXaCuoi: number): boolean => gan || doi || bay - lanXaCuoi >= KHOANG_XA;
