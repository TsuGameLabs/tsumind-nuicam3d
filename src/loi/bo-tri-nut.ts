/**
 * BỐ TRÍ NÚT CẢM ỨNG + NÚT THEO NGỮ CẢNH (đợt 4, Phase A2) - phần THUẦN.
 *
 * Người chơi kéo đổi vị trí, đổi cỡ, đổi độ mờ từng nút điều khiển trên điện thoại / máy tính bảng. Vị trí lưu là TÂM nút theo
 * tỉ lệ vùng chơi (0..1 tính từ mép trái / mép trên) nên đúng trên mọi cỡ màn hình; màn ngang và màn dọc lưu riêng (cầm dọc mà
 * tắt "tự xoay" thì chỗ trống khác hẳn). Nút chưa chỉnh = không có bản ghi = vị trí mặc định của CSS.
 */

export type MaNut = 'can' | 'chay' | 'nhay' | 'coi' | 'lai-trai' | 'lai-phai';
export const CAC_NUT: MaNut[] = ['can', 'chay', 'nhay', 'coi', 'lai-trai', 'lai-phai'];
export const NHAN_NUT: Record<MaNut, string> = {
  can: 'Cần điều khiển', chay: 'Nút Chạy', nhay: 'Nút Nhảy', coi: 'Nút Còi', 'lai-trai': 'Cụm mũi tên lái', 'lai-phai': 'Chân ga, chân phanh',
};

export interface ViTriNut { cx: number; cy: number; co: number; mo: number }
export type BoTri = Partial<Record<MaNut, ViTriNut>>;
export type HuongMan = 'ngang' | 'doc';
export interface HoSoBoTri { v: 1; ngang: BoTri; doc: BoTri }

export const KHOA_BO_TRI = 'ban-do-3d.bo-tri-nut';
export const CO_MIN = 0.6;
export const CO_MAX = 1.6;
export const MO_MIN = 0.3;
/** U3 (c): độ đậm MẶC ĐỊNH của nút cảm ứng - trong mờ vừa (người dùng: nút không được che cảnh). */
export const MO_MAC_DINH = 0.55;
const LE = 0.03;

const kep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));

export const kepViTri = (v: ViTriNut): ViTriNut => ({
  cx: kep(v.cx, LE, 1 - LE), cy: kep(v.cy, LE, 1 - LE), co: kep(v.co, CO_MIN, CO_MAX), mo: kep(v.mo, MO_MIN, 1),
});

export const huongMan = (rong: number, cao: number): HuongMan => (rong >= cao ? 'ngang' : 'doc');

export const hoSoTrong = (): HoSoBoTri => ({ v: 1, ngang: {}, doc: {} });

/** Đọc hồ sơ đã lưu; hỏng / lạ / không có thì trả hồ sơ trống (mọi nút ở chỗ mặc định). */
export const docBoTri = (kho: Pick<Storage, 'getItem'> | null): HoSoBoTri => {
  try {
    const raw = kho?.getItem(KHOA_BO_TRI);
    if (!raw) return hoSoTrong();
    const o = JSON.parse(raw) as Partial<HoSoBoTri>;
    if (o?.v !== 1) return hoSoTrong();
    const loc = (b: unknown): BoTri => {
      const ra: BoTri = {};
      if (!b || typeof b !== 'object') return ra;
      for (const ma of CAC_NUT) {
        const v = (b as Record<string, ViTriNut>)[ma];
        if (v && typeof v === 'object' && ['cx', 'cy', 'co', 'mo'].every((k) => typeof (v as unknown as Record<string, unknown>)[k] === 'number')) ra[ma] = kepViTri(v);
      }
      return ra;
    };
    return { v: 1, ngang: loc(o.ngang), doc: loc(o.doc) };
  } catch {
    return hoSoTrong();
  }
};

export const luuBoTri = (kho: Pick<Storage, 'setItem'> | null, h: HoSoBoTri): void => {
  try { kho?.setItem(KHOA_BO_TRI, JSON.stringify(h)); } catch { /* bộ nhớ bị chặn: chỉ không nhớ */ }
};

/** Dời một nút theo độ dời con trỏ (px) trong vùng chơi `rong` x `cao`. */
export const doiNut = (v: ViTriNut, dx: number, dy: number, rong: number, cao: number): ViTriNut =>
  kepViTri({ ...v, cx: v.cx + dx / Math.max(1, rong), cy: v.cy + dy / Math.max(1, cao) });

/** Kiểu dáng CSS đặt lên phần tử nút từ một vị trí đã lưu (tâm nút trùng điểm lưu, phóng theo `co`). */
export const kieuNut = (v: ViTriNut): Record<string, string> => ({
  left: `${(v.cx * 100).toFixed(2)}%`, top: `${(v.cy * 100).toFixed(2)}%`, right: 'auto', bottom: 'auto',
  transform: `translate(-50%, -50%) scale(${v.co.toFixed(2)})`, opacity: v.mo.toFixed(2),
});

/**
 * ---- DẤU KHOÁ CHẠY TỰ ĐỘNG của cần điều khiển (đợt 9 Q1, Z16): người chơi chỉnh KHOẢNG CÁCH (bán kính cần, tính từ tâm cần) và CỠ dấu
 * khóa - cỡ lớn thì vùng nhận khóa cũng rộng theo. Lưu riêng một khóa (hồ sơ vị trí nút giữ nguyên dạng cũ), chung hai hướng màn.
 */
export interface KhoaChay { kc: number; co: number }
export const KHOA_KHOA_CHAY = 'ban-do-3d.khoa-chay';
export const KHOA_CHAY_MAC_DINH: KhoaChay = { kc: 2.3, co: 1 };
export const KC_KHOA_MIN = 1.6;
export const KC_KHOA_MAX = 3.6;
export const CO_KHOA_MIN = 0.7;
export const CO_KHOA_MAX = 1.8;
export const kepKhoaChay = (k: Partial<KhoaChay> | null | undefined): KhoaChay => ({
  kc: kep(Number(k?.kc ?? KHOA_CHAY_MAC_DINH.kc), KC_KHOA_MIN, KC_KHOA_MAX),
  co: kep(Number(k?.co ?? KHOA_CHAY_MAC_DINH.co), CO_KHOA_MIN, CO_KHOA_MAX),
});
export const docKhoaChay = (kho: Pick<Storage, 'getItem'> | null): KhoaChay => {
  try { const raw = kho?.getItem(KHOA_KHOA_CHAY); return kepKhoaChay(raw ? (JSON.parse(raw) as Partial<KhoaChay>) : null); } catch { return { ...KHOA_CHAY_MAC_DINH }; }
};
export const luuKhoaChay = (kho: Pick<Storage, 'setItem' | 'removeItem'> | null, k: KhoaChay | null): void => {
  try { if (k) kho?.setItem(KHOA_KHOA_CHAY, JSON.stringify(kepKhoaChay(k))); else kho?.removeItem(KHOA_KHOA_CHAY); } catch { /* bộ nhớ bị chặn */ }
};
/** Kéo dấu khóa dọc theo trục cần: `dy` px (âm = lên) trên cần bán kính `bk` px -> khoảng cách mới (bán kính). THUẦN. */
export const keoKhoaChay = (k: KhoaChay, dy: number, bk: number): KhoaChay => kepKhoaChay({ ...k, kc: k.kc - dy / Math.max(1, bk) });

// ---- Nút theo ngữ cảnh: hai nút tròn bên phải đổi nghĩa theo trạng thái người chơi.
export type ViecNut = 'chay' | 'chay-nhanh' | 'nhay' | 'coi' | 'tha-du' | 'dap-dat' | 'den' | 'tang-toc';
export const NHAN_VIEC: Record<ViecNut, string> = {
  chay: 'Chạy', 'chay-nhanh': 'Chạy nhanh', nhay: 'Nhảy', coi: 'Còi', 'tha-du': 'Thả dù', 'dap-dat': 'Đáp đất ngay', den: 'Đèn cos/pha', 'tang-toc': 'Tăng tốc',
};

/**
 * Nút trên (`chay`) và nút dưới (`nhay`) đang làm việc gì. `null` = ẩn. Bay tự do: "Thả dù" + "Đáp đất ngay" (yêu cầu 15/10);
 * đang treo dù: chỉ "Đáp đất ngay"; lái xe: nút trên thành "Đèn" (cos / pha, yêu cầu 15/10 - đợt 4 Phase A5), Còi là nút riêng.
 */
export const nutNguCanh = (s: { lai: boolean; bay: boolean; du: boolean }): { tren: ViecNut | null; duoi: ViecNut | null } => {
  if (s.du) return { tren: null, duoi: 'dap-dat' };
  if (s.bay) return { tren: 'tha-du', duoi: 'dap-dat' };
  // Đợt 8 P4 (Y19): lái xe - nút dưới thành TĂNG TỐC (giữ) trên mọi màn cảm ứng.
  if (s.lai) return { tren: 'den', duoi: 'tang-toc' };
  return { tren: 'chay', duoi: 'nhay' };
};
