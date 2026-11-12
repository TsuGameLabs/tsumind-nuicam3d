/**
 * GIAO THỨC NHÚNG v1 (kế hoạch M, 20/10/2026) - THUẦN. Trang `/nhung` của trò chơi chạy trong iframe của studio (từ 12/11/2026
 * không khách nhúng ngoài - `NGUON_NHUNG_NGOAI` rỗng, `src/loi/ten-mien.ts`); hai bên nói chuyện bằng `postMessage` với phong bì `{ kenh: 'ban-do-xa', v: 1 }`.
 * Bản SDK cho bên nhúng: `sdk/ban-do-xa.ts` (cùng kiểu dữ liệu, không phụ thuộc gì).
 *
 * Bên nhúng -> bản đồ: `Lenh`. Bản đồ -> bên nhúng: `SuKien`. Mọi tin đến đều qua `docLenh` (dữ liệu KHÔNG tin cậy: sai dạng là
 * bỏ, không ném lỗi), và chỉ nhận từ nguồn trong `NGUON_NHUNG` (kiểm `event.origin` ở trang nhúng).
 *
 * Nguyên tắc một chiều: số liệu bên nhúng gửi sang (tô màu) chỉ để VẼ - không lưu, không gửi về máy chủ của ban-do-3d.
 */
import { lonNhat, nhoNhat } from './mang';
import { DANH_MUC_AP, maAp, type MaAp } from './ranh-ap';
import { NGUON_NHUNG_NGOAI, NGUON_STUDIO } from './ten-mien';

export const KENH = 'ban-do-xa';
export const PHIEN_BAN_GIAO_THUC = 1;
/** Nguồn được nhúng = khách ngoài + studio (`src/loi/ten-mien.ts`); `frame-ancestors` của `/nhung` sinh từ cùng danh sách lúc build. */
export const NGUON_NHUNG: readonly string[] = [...NGUON_NHUNG_NGOAI, ...NGUON_STUDIO];
/**
 * OWASP A04 (rà soát R1, sửa ở phase T2 27/10/2026): `http://localhost:*` CHỈ được tin ở MÁY DEV (`import.meta.env.DEV`) - bản phát
 * hành không nhận tin / không cho 3D từ localhost (trước đây ai chạy trang trên localhost cũng nhúng được bản production). Tham số
 * `choLocalhost` để phép thử chạy cả hai chế độ.
 */
// `?.`: tệp này cũng vào Worker api (qua `workers/api/src/ranh-ap.ts`) - ở đó KHÔNG có `import.meta.env` (Worker chết lúc khởi động, 27/10).
const CHO_LOCALHOST = import.meta.env?.DEV === true;
const laLocalhost = (o: string): boolean => /^http:\/\/localhost:\d+$/.test(o);
export const nguonHopLe = (o: string, choLocalhost = CHO_LOCALHOST): boolean => NGUON_NHUNG.includes(o) || (choLocalhost && laLocalhost(o));
/**
 * Kế hoạch V1 (22/10/2026, phiếu HG3D-1022-204449 của khách nhúng): bản đồ 3D KHÔNG còn chia sẻ cho bên nhúng. Khung bị nhúng chỉ có 3D khi nguồn cha
 * XÁC ĐỊNH được là studio / localhost (localhost: chỉ máy dev) (`location.ancestorOrigins`, Chrome / Safari); không xác định (khách đặt `referrerpolicy=no-referrer`
 * -> "null", Firefox không có) = CHỈ 2D (đóng khi lỗi). Mở trực tiếp (không khung - studio "Xem như bản đồ nhúng") vẫn có 3D.
 */
const NGUON_3D: readonly string[] = NGUON_STUDIO;
export const cho3dTheoNguon = (biNhung: boolean, nguonCha: string | undefined, choLocalhost = CHO_LOCALHOST): boolean =>
  !biNhung || (nguonCha !== undefined && (NGUON_3D.includes(nguonCha) || (choLocalhost && laLocalhost(nguonCha))));

export type CheDo = '2d' | '3d';
/**
 * Kế hoạch P1.2 (21/10/2026): `ranh-ap` tách thành `vien-ap` (viền ranh giới giữa các ấp) + `nen-ap` (màu nền từng ấp). `ranh-ap` cũ
 * vẫn nhận = cả hai (v1 giữ). Ranh xã (`ranh-xa`) LUÔN hiện - không còn trong công tắc người dùng, lệnh cũ vẫn nhận.
 */
export type LopNhung = 'ranh-ap' | 'vien-ap' | 'nen-ap' | 'nhan-ap' | 'ranh-xa' | 'duong' | 'nha' | 'lan-can';
/**
 * Kế hoạch R3 (21/10/2026): `lan-can` = tên + ranh 7 xã giáp ranh (+ vành đai địa hình 5 km ở 3D luôn hiện). Mặc định BẬT kể cả khi URL
 * cũ có `lop=...` không nêu nó (khung cũ / SDK cũ không biết lớp này); tắt bằng `lan-can=0` hoặc `datLop { lanCan: false }`.
 */
export const MOI_LOP: readonly LopNhung[] = ['ranh-ap', 'vien-ap', 'nen-ap', 'nhan-ap', 'ranh-xa', 'duong', 'nha', 'lan-can'];
/**
 * Cờ lớp sau khi chuẩn hóa: `ranh-ap` (nếu có) đổ vào `vien-ap` / `nen-ap` chưa nêu rồi bị bỏ. Có `cu` (trạng thái hiện tại) thì ghi
 * lại `ranh-ap` = viền HOẶC nền; không có `cu` (đọc lệnh) thì KHÔNG suy ra - kẻo lần chuẩn hóa sau coi nó là bí danh "cả hai".
 */
export const chuanLop = (h: Partial<Record<LopNhung, boolean>>, cu?: Partial<Record<LopNhung, boolean>>): Partial<Record<LopNhung, boolean>> => {
  const r = { ...h };
  if (r['ranh-ap'] !== undefined) { r['vien-ap'] ??= r['ranh-ap']; r['nen-ap'] ??= r['ranh-ap']; }
  delete r['ranh-ap'];
  if (cu && (r['vien-ap'] !== undefined || r['nen-ap'] !== undefined)) r['ranh-ap'] = !!(r['vien-ap'] ?? cu?.['vien-ap']) || !!(r['nen-ap'] ?? cu?.['nen-ap']);
  return r;
};
/** Lựa chọn viền / nền ấp người dùng đã bật / tắt ở nút Lớp (lưu `localStorage` dạng JSON) - chuỗi hỏng -> {}. */
export const docLopLuu = (s: string | null): { 'vien-ap'?: boolean; 'nen-ap'?: boolean; 'lan-can'?: boolean } => {
  try {
    const o = JSON.parse(s ?? '') as Record<string, unknown>;
    if (!o || typeof o !== 'object') return {};
    return { ...(typeof o.vienAp === 'boolean' && { 'vien-ap': o.vienAp }), ...(typeof o.nenAp === 'boolean' && { 'nen-ap': o.nenAp }), ...(typeof o.lanCan === 'boolean' && { 'lan-can': o.lanCan }) };
  } catch { return {}; }
};
export const vietLopLuu = (l: Partial<Record<LopNhung, boolean>>): string => JSON.stringify({ vienAp: l['vien-ap'] !== false, nenAp: l['nen-ap'] !== false, lanCan: l['lan-can'] !== false });
/**
 * Cử chỉ chuột / chạm (kế hoạch P1.0, người dùng chốt 21/10/2026):
 * - `nhung` (MẶC ĐỊNH): con lăn LUÔN phóng bản đồ (không cần Ctrl; Ctrl + lăn / chụm bàn di chuột cũng phóng BẢN ĐỒ, không phóng
 *   trình duyệt), hai ngón phóng / dời ngay; MỘT ngón chưa chạm kích hoạt thì nhường cuộn trang chủ.
 * - `hop-tac` (`?hop-tac=1`, kiểu cũ): con lăn chỉ phóng khi giữ Ctrl / ⌘ hoặc sau khi bấm vào bản đồ.
 * - `tu-do` (`?cuon=tu-do`): bản đồ nhận mọi cử chỉ, trang chủ không cuộn qua bản đồ.
 */
export type CuChi = 'nhung' | 'hop-tac' | 'tu-do';

/**
 * `kieu` (kế hoạch N2, 21/10/2026 - THÊM trường, không phá v1): `lop` (mặc định) = chia 5 lớp màu rời như bản đồ chuyên đề (chú giải
 * từng khoảng giá trị); `lien-tuc` = nội suy liên tục như bản v1 cũ (chú giải dải màu).
 */
export interface ThangMau { mau: string[]; tu?: number; den?: number; donVi?: string; tieuDe?: string; kieu?: 'lop' | 'lien-tuc' }
export type Lenh =
  | { lenh: 'datCheDo'; cheDo: CheDo }
  | { lenh: 'bayToiAp'; ma: MaAp | null }
  | { lenh: 'chonAp'; ma: MaAp | null }
  | { lenh: 'toMau'; giaTri: Partial<Record<MaAp, number>>; thang: ThangMau }
  | { lenh: 'xoaMau' }
  /** `lop` (v1) và / hoặc `vienAp` / `nenAp` (P1.2) - đọc ra luôn ở dạng `lop` đã chuẩn hóa (`chuanLop`). */
  | { lenh: 'datLop'; lop: Partial<Record<LopNhung, boolean>> }
  | { lenh: 'xemToanXa' }
  | { lenh: 'chupAnh' }
  /** Bên nhúng hỏi lại trạng thái (SDK nạp SAU khi khung đã sẵn sàng) -> trả `sanSang`. */
  | { lenh: 'chao' }
  /** P3 (22/10/2026, chỉ THÊM): tìm địa danh / trụ sở / ấp / công trình / đường / tọa độ, bay tới kết quả đầu; `traLoi.duLieu` = JSON kết quả. */
  | { lenh: 'timKiem'; q: string }
  /** P4 (chỉ THÊM): thả nhân vật tại kinh / vĩ độ (vào chế độ chơi trong khung) / thoát chơi về bản đồ. */
  | { lenh: 'thaNhanVat'; kinhDo: number; viDo: number }
  | { lenh: 'veBanDo' };
export type TinLenh = Lenh & { id?: number };

export type SuKien =
  | { su: 'sanSang'; phienBanGiaoThuc: number; trangThaiRanh: string; ngayRanh: string; dsAp: Array<{ ma: MaAp; ten: string; so: number; dienTichHa: number }>; lop?: { vienAp: boolean; nenAp: boolean; lanCan?: boolean } }
  | { su: 'chonAp'; ma: MaAp | null; ten: string | null }
  | { su: 'reChuot'; ma: MaAp | null }
  | { su: 'cheDo'; cheDo: CheDo }
  /** Người dùng bật / tắt viền / nền ấp ở nút Lớp (P1.2). */
  | { su: 'lop'; vienAp: boolean; nenAp: boolean; lanCan?: boolean }
  | { su: 'traLoi'; id: number; ok: boolean; duLieu?: string; loi?: string }
  /** P3: người dùng bấm nhãn địa danh / trụ sở (mở thẻ thông tin trong khung). */
  | { su: 'chonDiaDanh'; ma: string; ten: string; loai: string }
  /** P4: khung bắt đầu / thôi chế độ chơi (trang chủ có thể tạm ẩn chú giải). */
  | { su: 'choi'; dang: boolean }
  | { su: 'loi'; ma: string; chu: string };

const MAU = /^#[0-9a-f]{6}$/i;
const laSo = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const chuoiNgan = (x: unknown, n: number): string | undefined => (typeof x === 'string' ? x.slice(0, n) : undefined);
/** `maAp` hoặc null tường minh; giá trị khác -> undefined (tin bị bỏ). */
const maHoacNull = (x: unknown): MaAp | null | undefined => (x === null ? null : maAp(x) ?? undefined);

/** Tin thô từ `postMessage` -> lệnh hợp lệ hoặc null. */
export const docLenh = (x: unknown): TinLenh | null => {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || o.kenh !== KENH || o.v !== PHIEN_BAN_GIAO_THUC) return null;
  const id = laSo(o.id) && Number.isInteger(o.id) ? { id: o.id } : {};
  switch (o.lenh) {
    case 'datCheDo': return o.cheDo === '2d' || o.cheDo === '3d' ? { lenh: 'datCheDo', cheDo: o.cheDo, ...id } : null;
    case 'bayToiAp': case 'chonAp': { const ma = maHoacNull(o.ma); return ma === undefined ? null : { lenh: o.lenh, ma, ...id }; }
    case 'toMau': {
      if (!o.giaTri || typeof o.giaTri !== 'object') return null;
      const giaTri: Partial<Record<MaAp, number>> = {};
      for (const [k, v] of Object.entries(o.giaTri as Record<string, unknown>)) { const ma = maAp(k); if (ma && laSo(v)) giaTri[ma] = v; }
      const t = (o.thang ?? {}) as Record<string, unknown>;
      const mau = Array.isArray(t.mau) ? t.mau.filter((m): m is string => typeof m === 'string' && MAU.test(m)).slice(0, 9) : [];
      return {
        lenh: 'toMau', giaTri, ...id,
        thang: { mau: mau.length >= 2 ? mau : ['#fde7e1', '#b9381c'], tu: laSo(t.tu) ? t.tu : undefined, den: laSo(t.den) ? t.den : undefined, donVi: chuoiNgan(t.donVi, 20), tieuDe: chuoiNgan(t.tieuDe, 80), ...(t.kieu === 'lop' || t.kieu === 'lien-tuc' ? { kieu: t.kieu } : {}) },
      };
    }
    case 'datLop': {
      const coLop = !!o.lop && typeof o.lop === 'object';
      if (!coLop && typeof o.vienAp !== 'boolean' && typeof o.nenAp !== 'boolean' && typeof o.lanCan !== 'boolean') return null;
      const lop: Partial<Record<LopNhung, boolean>> = {};
      if (coLop) for (const k of MOI_LOP) { const v = (o.lop as Record<string, unknown>)[k]; if (typeof v === 'boolean') lop[k] = v; }
      if (typeof o.vienAp === 'boolean') lop['vien-ap'] = o.vienAp;
      if (typeof o.nenAp === 'boolean') lop['nen-ap'] = o.nenAp;
      if (typeof o.lanCan === 'boolean') lop['lan-can'] = o.lanCan;
      return { lenh: 'datLop', lop: chuanLop(lop), ...id };
    }
    case 'xoaMau': case 'xemToanXa': case 'chupAnh': case 'chao': return { lenh: o.lenh, ...id };
    case 'thaNhanVat': return laSo(o.kinhDo) && laSo(o.viDo) && Math.abs(o.viDo) <= 90 && Math.abs(o.kinhDo) <= 180 ? { lenh: 'thaNhanVat', kinhDo: o.kinhDo, viDo: o.viDo, ...id } : null;
    case 'veBanDo': return { lenh: 'veBanDo', ...id };
    case 'timKiem': return typeof o.q === 'string' && o.q.trim() && o.q.length <= 120 ? { lenh: 'timKiem', q: o.q.trim(), ...id } : null;
    default: return null;
  }
};

export const phongBi = (s: SuKien): SuKien & { kenh: string; v: number } => ({ kenh: KENH, v: PHIEN_BAN_GIAO_THUC, ...s });

// ---- Tô màu theo số liệu (choropleth): nội suy tuyến tính giữa các mốc màu.
const hex = (m: string): [number, number, number] => [parseInt(m.slice(1, 3), 16), parseInt(m.slice(3, 5), 16), parseInt(m.slice(5, 7), 16)];
const sangHex = (c: [number, number, number]): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const noiSuyMau = (mau: readonly string[], t: number): string => {
  const k = Math.max(0, Math.min(1, t)) * (mau.length - 1);
  const i = Math.min(mau.length - 2, Math.floor(k));
  const [a, b] = [hex(mau[i]), hex(mau[i + 1])];
  const f = k - i;
  return sangHex([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
};
/**
 * Ngắt tự nhiên (Jenks / Fisher - tối ưu chính xác bằng quy hoạch động: tổng bình phương lệch trong lớp nhỏ nhất). Trả mốc trên của
 * từng lớp (tăng dần, phần tử cuối = max). Số lớp = min(k, số giá trị KHÁC nhau); rỗng -> []. n nhỏ (7 ấp) nên O(k n^2) là thừa đủ.
 */
export const ngatTuNhien = (giaTri: readonly number[], k = 5): number[] => {
  const x = [...giaTri].filter(laSo).sort((a, b) => a - b);
  const khac = x.filter((v, i) => i === 0 || v !== x[i - 1]);
  const soLop = Math.min(k, khac.length);
  if (soLop === 0) return [];
  if (soLop === khac.length) return khac;
  const n = x.length;
  const s1 = [0]; const s2 = [0];
  for (const v of x) { s1.push(s1[s1.length - 1] + v); s2.push(s2[s2.length - 1] + v * v); }
  const lech = (i: number, j: number) => { const m = j - i + 1; const t = s1[j + 1] - s1[i]; return s2[j + 1] - s2[i] - (t * t) / m; };
  // dp[c][j]: chia x[0..j] thành c + 1 lớp; tu[c][j]: chỉ số đầu lớp cuối.
  const dp: number[][] = [x.map((_, j) => lech(0, j))];
  const tu: number[][] = [x.map(() => 0)];
  for (let c = 1; c < soLop; c += 1) {
    dp.push(new Array<number>(n).fill(Infinity)); tu.push(new Array<number>(n).fill(0));
    for (let j = c; j < n; j += 1) {
      for (let i = c; i <= j; i += 1) {
        // Không cắt giữa hai giá trị bằng nhau (một giá trị chỉ thuộc một lớp).
        if (x[i] === x[i - 1]) continue;
        const v = dp[c - 1][i - 1] + lech(i, j);
        if (v < dp[c][j]) { dp[c][j] = v; tu[c][j] = i; }
      }
    }
  }
  const moc: number[] = [];
  let j = n - 1;
  for (let c = soLop - 1; c >= 0; c -= 1) { moc.unshift(x[j]); j = tu[c][j] - 1; }
  return moc;
};

export interface LopMau { mau: string; tu: number; den: number }
export interface KetQuaToMau {
  mau: Partial<Record<MaAp, string>>; tu: number; den: number;
  /** Dải màu liên tục (kiểu `lien-tuc`). */
  chuGiai: Array<{ mau: string; giaTri: number }>;
  /** Các lớp màu rời (kiểu `lop`); null ở kiểu liên tục. */
  lop: LopMau[] | null;
}
export const SO_LOP = 5;
export const toMauTheoAp = (giaTri: Partial<Record<MaAp, number>>, thang: ThangMau): KetQuaToMau => {
  const v = DANH_MUC_AP.map((a) => giaTri[a.ma]).filter(laSo);
  const tu = thang.tu ?? (v.length ? nhoNhat(v) : 0);
  const den = thang.den ?? (v.length ? lonNhat(v) : 1);
  const mau: Partial<Record<MaAp, string>> = {};
  const chuGiai = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ mau: noiSuyMau(thang.mau, t), giaTri: tu + (den - tu) * t }));
  if (thang.kieu === 'lien-tuc') {
    for (const a of DANH_MUC_AP) { const g = giaTri[a.ma]; if (laSo(g)) mau[a.ma] = noiSuyMau(thang.mau, den > tu ? (g - tu) / (den - tu) : 1); }
    return { mau, tu, den, chuGiai, lop: null };
  }
  // Có `tu` + `den` tường minh -> khoảng đều trong [tu, den]; không -> ngắt tự nhiên trên chính số liệu.
  const moc = thang.tu !== undefined && thang.den !== undefined && den > tu
    ? Array.from({ length: SO_LOP }, (_, i) => tu + ((den - tu) * (i + 1)) / SO_LOP)
    : ngatTuNhien(v, SO_LOP);
  const lop: LopMau[] = moc.map((m, i) => ({ mau: noiSuyMau(thang.mau, moc.length > 1 ? i / (moc.length - 1) : 1), tu: i === 0 ? Math.min(tu, m) : moc[i - 1], den: m }));
  for (const a of DANH_MUC_AP) {
    const g = giaTri[a.ma];
    if (!laSo(g) || !lop.length) continue;
    mau[a.ma] = (lop.find((l) => g <= l.den) ?? lop[lop.length - 1]).mau;
  }
  return { mau, tu, den, chuGiai, lop };
};

// ---- Quy đổi tầm nhìn 2D (MapLibre: tâm kinh / vĩ độ + mức phóng, ô 512 px) <-> 3D (three.js: khoảng cách camera tới tâm), để nút
// 2D / 3D giữ đúng chỗ đang xem. Chiều cao khung nhìn (mét) bằng nhau ở hai bên; camera 3D nhìn theo góc mở dọc `fovDo`.
const CHU_VI_XICH_DAO = 40075016.686;
export const metMoiDiemAnhMercator = (zoom: number, viDo: number): number => (CHU_VI_XICH_DAO * Math.cos((viDo * Math.PI) / 180)) / (512 * 2 ** zoom);
export const zoomSangKhoangCach = (zoom: number, viDo: number, caoPx: number, fovDo = 50): number =>
  (metMoiDiemAnhMercator(zoom, viDo) * Math.max(1, caoPx)) / (2 * Math.tan((fovDo * Math.PI) / 360));
export const khoangCachSangZoom = (kc: number, viDo: number, caoPx: number, fovDo = 50): number => {
  const cao = 2 * Math.max(1, kc) * Math.tan((fovDo * Math.PI) / 360);
  return Math.log2((CHU_VI_XICH_DAO * Math.cos((viDo * Math.PI) / 180) * Math.max(1, caoPx)) / (512 * cao));
};

// ---- Tham số URL của trang nhúng: /nhung?che-do=3d&ap=an-hoa&lop=ranh-ap,nhan-ap&nen=toi&nut=0&vien-ap=0&nen-ap=0&hop-tac=1
// Kế hoạch N2 (21/10/2026): mặc định 2D (MapLibre) - người dùng chốt "mọi nơi mở 2D"; `che-do=3d` để mở thẳng 3D.
export interface CauHinhNhung { cheDo: CheDo; ap: MaAp | null; lop: Record<LopNhung, boolean>; nen: 'sang' | 'toi'; nut: boolean; cuChi: CuChi; /** P4: nút "Thả nhân vật" (`choi=0` tắt). */ choi?: boolean;
  /** Kế hoạch V1 (22/10/2026): có bản đồ 3D không (`3d=0` = CHỈ 2D - không tải three.js / địa hình, không thả nhân vật). Mặc định có. */ ba?: boolean }
const coKhong = (v: string | null): boolean | undefined => (v === '0' ? false : v === '1' ? true : undefined);
export const docCauHinhUrl = (q: URLSearchParams): CauHinhNhung => {
  const dsLop = q.get('lop')?.split(',').filter((l): l is LopNhung => (MOI_LOP as readonly string[]).includes(l));
  // Kế hoạch N3: mặc định BẬT cả lớp `nha` (3D hiện nhà / công trình / cây của studio - người dùng chốt 21/10).
  const coTrongDs = (l: LopNhung) => (dsLop ? dsLop.includes(l) || ((l === 'vien-ap' || l === 'nen-ap') && dsLop.includes('ranh-ap')) : true);
  const lop = Object.fromEntries(MOI_LOP.map((l) => [l, coTrongDs(l)])) as Record<LopNhung, boolean>;
  lop['vien-ap'] = coKhong(q.get('vien-ap')) ?? lop['vien-ap'];
  lop['nen-ap'] = coKhong(q.get('nen-ap')) ?? lop['nen-ap'];
  lop['ranh-ap'] = lop['vien-ap'] || lop['nen-ap'];
  lop['lan-can'] = coKhong(q.get('lan-can')) ?? true;
  const cuon = q.get('cuon');
  return {
    cheDo: q.get('che-do') === '3d' && q.get('3d') !== '0' ? '3d' : '2d',
    ap: maAp(q.get('ap') ?? ''),
    lop,
    nen: q.get('nen') === 'toi' ? 'toi' : 'sang',
    nut: q.get('nut') !== '0',
    choi: q.get('choi') !== '0' && q.get('3d') !== '0',
    ba: q.get('3d') !== '0',
    cuChi: cuon === 'tu-do' ? 'tu-do' : q.get('hop-tac') === '1' || cuon === 'hop-tac' ? 'hop-tac' : 'nhung',
  };
};
export const vietCauHinhUrl = (c: Partial<CauHinhNhung>): string => {
  const q = new URLSearchParams();
  if (c.cheDo === '3d') q.set('che-do', '3d');
  if (c.ap) q.set('ap', c.ap);
  if (c.lop) {
    // Viền + nền cùng bật -> `ranh-ap` (khung cũ trong bộ nhớ đệm cũng hiểu); lệch nhau -> ghi riêng từng cờ.
    const l = c.lop;
    const ca = l['vien-ap'] && l['nen-ap'];
    q.set('lop', MOI_LOP.filter((k) => (k === 'lan-can' ? false : k === 'ranh-ap' ? ca : k === 'vien-ap' || k === 'nen-ap' ? !ca && l[k] : l[k])).join(','));
    if (l['lan-can'] === false) q.set('lan-can', '0');
  }
  if (c.nen === 'toi') q.set('nen', 'toi');
  if (c.nut === false) q.set('nut', '0');
  if (c.ba === false) q.set('3d', '0');
  else if (c.choi === false) q.set('choi', '0');
  if (c.cuChi === 'tu-do') q.set('cuon', 'tu-do');
  else if (c.cuChi === 'hop-tac') q.set('hop-tac', '1');
  const s = q.toString();
  return s ? `?${s}` : '';
};
