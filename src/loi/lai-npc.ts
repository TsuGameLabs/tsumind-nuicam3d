/**
 * LÁI XE NPC MƯỢT (kế hoạch U4, 23/10/2026) - LÕI THUẦN. Đo trước bằng `tools/thu/dot-u4.mjs`: xe tự động gặp người chơi đứng chắn
 * nhảy khung, giật, quay góc cạnh vì (a) hướng xe = tiếp tuyến đoạn đường TỨC THỜI + bẻ cố định ±0,22 rad khi bắt đầu / thôi lách,
 * (b) `vatChan` không có vùng trễ (đứng sát mép vùng phanh -> dừng / chạy từng khung), (c) tốc độ đích nhảy 0 / 0,8 / 2,6 / tự do.
 *  1. HƯỚNG: lò xo góc tới hướng ĐÍCH = dây cung tới điểm NHÌN TRƯỚC trên đường (pure pursuit) + góc trượt ngang LIÊN TỤC theo vận
 *     tốc dạt ngang (`gocTruot`), thay ±0,22 cố định.
 *  2. TỐC ĐỘ: gia tốc kiểu IDM theo khoảng trống tới vật cản (giảm tốc êm, dừng cách `S0`), giới hạn GIẬT (jerk); KHẨN CẤP (không
 *     đủ quãng phanh êm) bỏ giới hạn giật, phanh gấp - luật "KHÔNG BAO GIỜ xuyên" (đợt 8 P3) đứng trên độ êm.
 * Không cấp phát: các hàm trả số hoặc ghi vào đối tượng trạng thái truyền vào.
 */
import { quyGoc, type LoXo } from './chuyen-canh';
import { quangPhanh, vatChan, type VatCan, type XeDangChay } from './giao-thong';
import { xoayMuot } from './huong-than';
import { buocNe, lanTrong, sauDuoiTrong, timLechTrong, type DauVaoNe, type TrangThaiNe } from './ne-vat-can';

export const IDM = {
  /** Tăng tốc êm (m/giây^2). */ a: 2.2,
  /** Giảm tốc dễ chịu (m/giây^2). */ b: 3,
  /** Phanh gấp tối đa (m/giây^2) - như `tocKe` cũ. */ phanhGap: 6,
  /** Khoảng dừng tối thiểu tới vật cản (m, mũi xe -> mép vật). */ s0: 2,
  /** Thời gian giãn cách (giây). */ T: 1.1,
  /** Giới hạn giật (m/giây^3). */ giat: 6,
} as const;

/**
 * Gia tốc IDM. `gap` = khoảng trống mũi xe -> mép vật cản phía trước (null = đường trống); `vVat` = tốc độ của vật đó dọc hướng chạy
 * của xe này (xe đi trước cùng chiều; người / vật đứng yên = 0).
 */
export const giaTocIdm = (v: number, v0: number, gap: number | null, vVat = 0): number => {
  const vv = Math.max(0, v);
  if (v0 <= 0.01) return -Math.min(IDM.b, vv * 2);
  const tuDo = IDM.a * (1 - (vv / v0) ** 4);
  if (gap === null) return tuDo;
  const sSao = Math.max(IDM.s0, IDM.s0 + vv * IDM.T + (vv * (vv - Math.max(0, vVat))) / (2 * Math.sqrt(IDM.a * IDM.b)));
  return tuDo - IDM.a * (sSao / Math.max(0.1, gap)) ** 2;
};

/** Cần phanh GẤP: quãng phanh êm (`b`) dài hơn khoảng trống còn lại trừ `S0`/2. */
export const khanCap = (v: number, gap: number | null): boolean => gap !== null && v > 0.05 && (v * v) / (2 * IDM.b) > gap - IDM.s0 / 2;

export interface TocNpc { v: number; a: number }

/**
 * Một bước tốc độ: gia tốc đích `aDich` (kẹp [-phanhGap, a]), giới hạn giật `IDM.giat` trừ khi `gap` khẩn cấp; không đổi chiều qua 0
 * trừ khi `choLui` (pha lùi của `buocNe`). Ghi vào `s`.
 */
export const buocTocNpc = (s: TocNpc, aDich: number, dt: number, gap: number | null, choLui = false): void => {
  if (dt <= 0) return;
  const kep = Math.max(-IDM.phanhGap, Math.min(IDM.a, aDich));
  const gap0 = khanCap(s.v, gap);
  s.a = gap0 ? Math.min(kep, -IDM.phanhGap * 0.85) : s.a + Math.max(-IDM.giat * dt, Math.min(IDM.giat * dt, kep - s.a));
  const v = s.v + s.a * dt;
  if (!choLui && s.v >= 0 && v < 0) { s.v = 0; s.a = 0; return; }
  if (choLui && s.v <= 0 && v > 0 && aDich < 0) { s.v = 0; s.a = 0; return; }
  s.v = v;
};

/**
 * Gia tốc đích theo kết quả `buocNe`: null = tự do (IDM tới `tocDeu`), > 0 = trần tốc độ (lách / về làn), 0 = dừng (êm theo IDM nếu
 * biết khoảng trống, luôn giảm tốc khi còn chạy), < 0 = lùi về tốc độ đó.
 */
export const giaTocDich = (v: number, tocNe: number | null, tocDeu: number, gap: number | null, vVat = 0): number => {
  if (tocNe !== null && tocNe < 0) return Math.max(-IDM.b, Math.min(IDM.a, (tocNe - v) * 2));
  if (tocNe === null) return giaTocIdm(v, tocDeu, gap, vVat);
  if (tocNe > 0) return giaTocIdm(v, tocNe, gap, vVat);
  const dung = -Math.min(IDM.b, Math.max(0, v) * 1.5);
  return gap === null ? dung : Math.min(giaTocIdm(v, tocDeu, gap, vVat), dung);
};

/** Quãng nhìn trước (m) cho hướng xe: `max(3, 0,8 * tốc độ)`. */
export const nhinTruoc = (toc: number): number => Math.max(3, 0.8 * Math.abs(toc));
/** Tầm dò vật cản cho IDM (m từ mũi xe): đủ phanh êm từ tốc độ hiện tại + khoảng dừng. */
export const tamDoIdm = (v: number): number => IDM.s0 + Math.max(0, v) * IDM.T + (v * v) / (2 * IDM.b) + 1;

/** Góc trượt ngang (rad): dạt ngang `vNgang` (m/giây, dương = sang phải) khi chạy dọc `vDoc`; xe lùi thì ngược dấu; trần 0,35. */
export const gocTruot = (vNgang: number, vDoc: number): number => {
  const g = Math.atan2(vNgang, Math.max(Math.abs(vDoc), 0.8)) * (vDoc < -0.05 ? -1 : 1);
  return Math.max(-0.35, Math.min(0.35, g));
};

/** Hướng (góc quay y, quy ước `diemTrenTuyen`: đầu -Z chĩa theo chiều đi) của dây cung từ (x, z) tới (tx, tz). */
export const huongDayCung = (x: number, z: number, tx: number, tz: number): number => Math.atan2(-(tx - x), -(tz - z));

/** Hướng đích của THÂN xe: dây cung nhìn trước, trừ góc trượt (dạt sang phải = mũi chếch phải = góc y giảm). */
export const huongXeDich = (huongCung: number, vNgang: number, vDoc: number): number => quyGoc(huongCung - gocTruot(vNgang, vDoc));

/** Lò xo lệch ngang sống ở `ne-vat-can.ts` (`buocNe` dùng) - xuất lại cho tiện. */
export { buocLechNgang, OMEGA_NGANG } from './ne-vat-can';

// ---------------------------------------------------------------- một bước của MỘT xe NPC (dùng chung `the-gioi/xe-co.ts` + vitest)
export interface XeNpc { ne: TrangThaiNe; toc: TocNpc; /** Hướng thân (góc quay y) - lò xo góc; NaN = chưa đặt. */ huong: LoXo }
export const taoXeNpc = (ne: TrangThaiNe, toc = 0): XeNpc => ({ ne, toc: { v: toc, a: 0 }, huong: { x: Number.NaN, v: 0 } });
export const OMEGA_HUONG_XE = 5;

export interface DauVaoXeNpc {
  /** Xe ở vị trí hiện tại (đã cộng lệch làn + lệch né), `toc` = tốc độ hiện tại. */
  ve: XeDangChay;
  vatCan: readonly VatCan[];
  /** Nửa bề rộng đi được (mặt đường + lề) tính từ tim đường. */
  nua: number;
  /** Lệch làn gốc + lệch né hiện tại (m sang phải tim đường). */
  lech: number;
  tocDeu: number;
  /** Hướng dây cung tới điểm nhìn trước (`huongDayCung`). */
  huongCung: number;
  /** Đậu lề (ghé quán / xem lốp): dừng êm, không né. */
  dau: boolean;
}

// Đối tượng dùng lại mỗi khung (không cấp phát trong vòng lặp): `buocNe` gọi các hàm này đồng bộ trong cùng một bước.
let dvHienTai: DauVaoXeNpc | null = null;
let xeHienTai: XeNpc | null = null;
const DAU_VAO_NE: DauVaoNe = {
  chan: null, chanNoi: null, sauTrong: false,
  timLech: () => {
    const o = dvHienTai!; const r = o.ve.rong / 2;
    const l = timLechTrong(o.ve, o.vatCan, -o.nua + r - o.lech, o.nua - r - o.lech);
    return l === null ? null : xeHienTai!.ne.lech + l;
  },
  lanGocTrong: () => lanTrong(dvHienTai!.ve, -xeHienTai!.ne.lech, dvHienTai!.vatCan),
};

/** Khoảng trống mũi xe -> mép vật cản `v` (m). */
export const khoangTruoc = (xe: XeDangChay, v: VatCan): number => (v.x - xe.x) * xe.fx + (v.z - xe.z) * xe.fz - xe.dai / 2 - v.r;

/** Một bước: né (`buocNe` + vùng trễ), tốc độ IDM có giới hạn giật, hướng lò xo. Ghi vào `x`; trả `true` khi vừa bấm còi. */
export const buocXeNpc = (x: XeNpc, o: DauVaoXeNpc, dt: number): boolean => {
  const ve = o.ve;
  let coi = false;
  let tocNe: number | null = 0;
  if (!o.dau) {
    dvHienTai = o; xeHienTai = x;
    DAU_VAO_NE.chan = vatChan(ve, o.vatCan);
    // Vùng trễ: thôi chặn chỉ khi vùng phanh NỚI thêm 1,5 m trống liên tục 0,4 giây (`buocNe`).
    DAU_VAO_NE.chanNoi = vatChan(ve, o.vatCan, undefined, 1.5);
    DAU_VAO_NE.sauTrong = sauDuoiTrong(ve, o.vatCan);
    const kq = buocNe(x.ne, DAU_VAO_NE, dt);
    tocNe = kq.toc; coi = kq.coi;
    dvHienTai = null; xeHienTai = null;
  }
  // Vật cản xa hơn vùng phanh nhưng trong tầm phanh êm: IDM giảm tốc sớm thay vì phanh gấp khi tới vùng phanh.
  const v = x.toc.v;
  const truoc = vatChan(ve, o.vatCan, undefined, Math.max(0, tamDoIdm(v) - quangPhanh(v)));
  const gap = truoc ? khoangTruoc(ve, truoc) : null;
  const vVat = truoc && truoc.vx !== undefined ? (truoc.vx * ve.fx + (truoc.vz ?? 0) * ve.fz) : 0;
  buocTocNpc(x.toc, giaTocDich(v, tocNe, o.tocDeu, gap, vVat), dt, gap, tocNe !== null && tocNe < 0);
  const dich = huongXeDich(o.huongCung, x.ne.vLech, x.toc.v);
  x.huong = Number.isFinite(x.huong.x) ? xoayMuot(x.huong, dich, OMEGA_HUONG_XE, dt) : { x: dich, v: 0 };
  return coi;
};
