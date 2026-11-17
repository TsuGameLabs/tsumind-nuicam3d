/**
 * ĐI NHỜ XE NGƯỜI CHƠI KHÁC (đợt 9 Q5, Z20) - phần THUẦN. Đứng gần (<= `TAM_XIN` m) một người đang lái -> nút "Xin đi cùng"; chủ xe
 * bật "Cho người khác tự lên xe" thì nhận ngay, tắt thì chủ xe thấy "<tên> xin đi cùng" + Chấp nhận / Từ chối (tự từ chối sau
 * `CHO_TRA_LOI` giây). Đang đi cùng: người khách NGỒI ở ghế khách của chính xe đó (ô tô: ghế phụ; xe hai bánh: yên sau), gửi vị trí
 * dạng `pt = 'cung-<mã chủ xe>'` để mọi máy vẽ người khách ngồi đúng xe. Chủ xuống xe / rời phòng thì khách bước xuống cạnh xe.
 */
import { CAC_LOAI_XE, KICH_XE, laHaiBanh, type LoaiXe } from './phuong-tien';

export const TAM_XIN = 4.5;
/** @deprecated Dùng `CHO_HOI` (MP2) - giữ tên cũ cho mã đợt 9 Q5 chưa chuyển. */
export const CHO_TRA_LOI = 15;

/** Ghế khách trong HỆ XE (mũi xe -Z, phải +X, m): `y` = độ cao mặt ghế (xương chậu) so với đất. */
export const gheKhach = (loai: LoaiXe): { x: number; y: number; z: number } => {
  if (loai === 'xe-khach') return { x: 0.55, y: 0.95, z: 0.9 };
  if (laHaiBanh(loai)) return { x: 0, y: loai === 'xe-dap' ? 0.86 : 0.78, z: 0.42 };
  return { x: 0.38, y: 0.52, z: 0.08 };
};

/**
 * Mã chủ xe trong `pt` của người đang đi cùng; không phải thì `null`. MP2: `pt` mang THÊM số chỗ (`cung-<chủ>-<chỗ>`) để mọi
 * máy vẽ khách ngồi đúng ghế; bản cũ (`cung-<chủ>`) vẫn đọc được = chỗ 1 (ghế phụ / yên sau).
 */
export const maChuXe = (pt: string): number | null => { const m = /^cung-(\d{1,10})(?:-(\d{1,2}))?$/.exec(pt); return m ? Number(m[1]) : null; };
/** Số chỗ trong `pt` của người đang đi cùng (bản cũ không ghi chỗ -> 1). */
export const choTrongPt = (pt: string): number => { const m = /^cung-\d{1,10}-(\d{1,2})$/.exec(pt); return m ? Number(m[1]) : 1; };
export const ptDiCung = (chu: number, cho = 1): string => `cung-${chu}-${Math.max(1, Math.min(15, Math.floor(cho)))}`;
export const laXe = (pt: string): pt is LoaiXe => (CAC_LOAI_XE as string[]).includes(pt);

/**
 * Người lái gần nhất có thể xin đi cùng: mình đang đi bộ (không đi cùng ai), họ đang LÁI và đứng gần. Trả mã hoặc `null`. THUẦN.
 */
export const aiChoXin = (toi: { x: number; z: number; diBo: boolean; dangCung: boolean }, khac: Iterable<{ id: number; x: number; z: number; pt: string }>): number | null => {
  if (!toi.diBo || toi.dangCung) return null;
  let chon: number | null = null; let gan = TAM_XIN;
  for (const k of khac) {
    if (!Number.isFinite(k.x) || !laXe(k.pt)) continue;
    const d = Math.hypot(k.x - toi.x, k.z - toi.z);
    if (d <= gan) { gan = d; chon = k.id; }
  }
  return chon;
};

/**
 * MP2: người ĐI BỘ gần nhất để MỜI đi cùng - mình đang lái và còn chỗ trống, họ đang đi bộ (không ngồi xe ai) và đứng gần.
 * Trả mã hoặc `null`. THUẦN.
 */
export const aiDeMoi = (toi: { x: number; z: number; dangLai: boolean; conCho: boolean }, khac: Iterable<{ id: number; x: number; z: number; pt: string }>): number | null => {
  if (!toi.dangLai || !toi.conCho) return null;
  let chon: number | null = null; let gan = TAM_XIN;
  for (const k of khac) {
    if (!Number.isFinite(k.x) || laXe(k.pt) || maChuXe(k.pt) !== null) continue;
    const d = Math.hypot(k.x - toi.x, k.z - toi.z);
    if (d <= gan) { gan = d; chon = k.id; }
  }
  return chon;
};

/** Chủ xe nhận lời xin: tự nhận (bật công tắc), hỏi, hay từ chối ngay (chủ không còn lái). THUẦN. */
export const xuLyXin = (chuDangLai: boolean, choTuLen: boolean): 'nhan' | 'hoi' | 'tu-choi' => (!chuDangLai ? 'tu-choi' : choTuLen ? 'nhan' : 'hoi');

/** Vị trí thế giới của ghế khách (x, z) + độ cao ghế, theo chỗ / hướng chủ xe (`h`: mũi xe nhìn về (-sin h, -cos h)). THUẦN. */
export const viTriGhe = (chu: { x: number; z: number; h: number }, loai: LoaiXe): { x: number; z: number; y: number } => {
  const g = gheKhach(loai);
  const [c, s] = [Math.cos(chu.h), Math.sin(chu.h)];
  // Hệ xe -> thế giới: quay quanh trục đứng góc h (x' = x cos + z sin, z' = -x sin + z cos).
  return { x: chu.x + g.x * c + g.z * s, z: chu.z - g.x * s + g.z * c, y: g.y };
};

// =====================================================================================================================
// MP2 (18/11/2026) - ĐI CHUNG XE đầy đủ: mời đi cùng, xin lên xe, đổi tay lái, đổi ghế, đề nghị dừng, rời xe ngay.
//
// MỘT máy trạng thái THUẦN cho cả hai phía (tài xế và khách) - mọi đường gọi của giao diện / phòng chơi đi qua `buocDiCung`.
// Vì sao một máy trạng thái: sáu thao tác ở trên nhân với hai vai (tài xế / khách) nhân với bốn kết cục (nhận, từ chối, hết
// hạn, mất kết nối) = 48 nhánh; làm rời rạc bằng cờ như đợt 9 Q5 thì chắc chắn lọt cặp (vd khách đổi ghế lúc tài xế vừa rời
// phòng). Ở đây mỗi lượt nhận MỘT sự kiện, trả về trạng thái MỚI + danh sách VIỆC cho lớp giao diện / three.js làm.
//
// QUYỀN VẬT LÝ (yêu cầu người dùng "tài xế có quyền vật lý"): chỉ tài xế chạy vật lý xe. Khách KHÔNG chạy vật lý - chỗ ngồi
// suy từ gói vị trí của tài xế (`viTriCho`), nên không bao giờ có hai máy cùng đẩy một xe. Đổi tay lái = đổi quyền đó:
// người nhận lái chạy vật lý từ chỗ / hướng / tốc độ cuối của xe, người nhường thành khách ở ghế của người kia.
// =====================================================================================================================

/** Hộp chấp nhận / từ chối đếm ngược (giây) - kế hoạch 11/11 mục 5 dòng MP2. */
export const CHO_HOI = 15;

/** Chỗ ngồi trong HỆ XE, gốc = chỗ NGƯỜI LÁI (mũi xe -Z, phải +X, m). Chỗ 0 luôn là tay lái. */
export interface Cho { i: number; nhan: string; x: number; y: number; z: number; lai: boolean }

/** Nhãn hàng ghế: `h` = số hàng (2 = hàng sau ghế phụ), `b` = bên. */
const nhanHang = (h: number, b: 'trai' | 'giua' | 'phai'): string => `Hàng ${h} ${b === 'trai' ? 'bên trái' : b === 'phai' ? 'bên phải' : 'giữa'}`;

/**
 * Bảng chỗ ngồi của một loại xe. Chỗ 1 GIỮ ĐÚNG vị trí ghế khách của đợt 9 Q5 (`gheKhach`) - bản cũ chỉ có một khách nên
 * không đổi hình đã phát hành; chỗ từ 2 trở đi xếp về phía đuôi xe. Số chỗ theo tên xe (ô tô 7 chỗ, xe khách 16 chỗ). THUẦN.
 */
export const choXe = (loai: LoaiXe): Cho[] => {
  const g = gheKhach(loai);
  const ds: Array<[string, number, number]> = [['Người lái', 0, 0], [laHaiBanh(loai) ? 'Yên sau' : 'Ghế phụ', g.x, g.z]];
  if (loai === 'o-to') {
    ds.push([nhanHang(2, 'trai'), -0.42, g.z + 0.87], [nhanHang(2, 'giua'), 0, g.z + 0.87], [nhanHang(2, 'phai'), 0.42, g.z + 0.87]);
    ds.push([nhanHang(3, 'trai'), -0.42, g.z + 1.74], [nhanHang(3, 'phai'), 0.42, g.z + 1.74]);
  } else if (loai === 'xe-dien') {
    ds.push([nhanHang(2, 'trai'), -0.45, g.z + 0.92], [nhanHang(2, 'phai'), 0.45, g.z + 0.92]);
    ds.push([nhanHang(3, 'trai'), -0.45, g.z + 1.84], [nhanHang(3, 'phai'), 0.45, g.z + 1.84]);
  } else if (loai === 'xe-khach') {
    for (let h = 0; h < 4; h += 1) {
      const z = g.z + 0.62 * (h + 1);
      ds.push([nhanHang(h + 2, 'trai'), -0.62, z], [nhanHang(h + 2, 'giua'), 0, z], [nhanHang(h + 2, 'phai'), 0.62, z]);
    }
    const zc = g.z + 0.62 * 5;
    ds.push([nhanHang(6, 'trai'), -0.62, zc], [nhanHang(6, 'phai'), 0.62, zc]);
  }
  return ds.map(([nhan, x, z], i) => ({ i, nhan, x, y: g.y, z, lai: i === 0 }));
};

/** Số chỗ KHÁCH (không tính tay lái) của một loại xe. THUẦN. */
export const soChoKhach = (loai: LoaiXe): number => choXe(loai).length - 1;

/** Vị trí thế giới của một chỗ ngồi theo chỗ / hướng xe (`h`: mũi xe nhìn về (-sin h, -cos h)). THUẦN. */
export const viTriCho = (chu: { x: number; z: number; h: number }, loai: LoaiXe, i: number): { x: number; z: number; y: number } => {
  const g = choXe(loai)[Math.max(0, Math.min(choXe(loai).length - 1, Math.floor(i)))];
  const [c, s] = [Math.cos(chu.h), Math.sin(chu.h)];
  return { x: chu.x + g.x * c + g.z * s, z: chu.z - g.x * s + g.z * c, y: g.y };
};

/**
 * Chỗ đứng khi RỜI XE: luôn ở LỀ PHẢI xe (bên phụ - không bước ra giữa đường), lùi về sau xe xa dần theo tốc độ để không bị
 * chính xe đó cán. `lan` = xe đang chạy nhanh (> 8 m/s ~ 29 km/h) nên người chơi lăn một vòng khi đáp (hoạt cảnh). THUẦN.
 */
export const diemRoiXe = (chu: { x: number; z: number; h: number }, loai: LoaiXe, toc: number): { x: number; z: number; lan: boolean } => {
  const k = KICH_XE[loai];
  const ngang = k.rong / 2 + 0.75;
  const t = Math.abs(toc);
  const lui = k.dai / 2 + Math.min(6, Math.max(0.6, t * 0.45));
  const [c, s] = [Math.cos(chu.h), Math.sin(chu.h)];
  return { x: chu.x + ngang * c + lui * s, z: chu.z - ngang * s + lui * c, lan: t > 8 };
};

/** Vai của mình trong một chuyến: ngoài xe / đang lái / đang là khách. */
export type VaiTro = 'ngoai' | 'lai' | 'khach';
/** Các loại yêu cầu cần người kia ĐỒNG Ý (đều có hộp đếm ngược `CHO_HOI` giây ở phía nhận). */
export type MaYeuCau = 'moi' | 'xin' | 'doi-lai' | 'doi-cho' | 'dung';
export const CAC_YEU_CAU: MaYeuCau[] = ['moi', 'xin', 'doi-lai', 'doi-cho', 'dung'];

export interface YeuCau { ma: MaYeuCau; id: number; cho: number; loai: LoaiXe | null; luc: number }
export interface KhachNgoi { id: number; cho: number }

export interface TrangThaiDiCung {
  vai: VaiTro;
  /** Mã tài xế khi mình là khách; `null` khi không đi cùng ai. */
  chu: number | null;
  loai: LoaiXe | null;
  /** Chỗ mình đang ngồi (0 = tay lái). */
  cho: number;
  /** Khách trên xe MÌNH lái (tài xế giữ danh sách; trò chơi nạp lại từ gói `pt` của phòng). */
  khach: KhachNgoi[];
  /** Yêu cầu mình ĐÃ GỬI, đang chờ trả lời. */
  gui: YeuCau | null;
  /** Yêu cầu TỚI mình, đang hiện hộp Chấp nhận / Từ chối. */
  den: YeuCau | null;
  /** Công tắc "Cho người khác tự lên xe" (đợt 9 Q5) - bật thì `xin` được nhận ngay, không hỏi. */
  choTuLen: boolean;
  /** Tài xế đã chấp nhận đề nghị dừng của khách này (vòng lặp nhả ga / phanh tới khi dừng). */
  dungCho: number | null;
}

export const TT_DI_CUNG: TrangThaiDiCung = { vai: 'ngoai', chu: null, loai: null, cho: 0, khach: [], gui: null, den: null, choTuLen: false, dungCho: null };

/** Sự kiện vào máy trạng thái. `luc` = mốc `performance.now()` (ms) - dùng cho đếm ngược / hết hạn. */
export type SuKienDiCung =
  | { k: 'lai'; loai: LoaiXe }
  | { k: 'xuong'; dangChay?: boolean }
  | { k: 'gui'; ma: MaYeuCau; id: number; cho?: number; luc: number }
  | { k: 'nhan'; ma: MaYeuCau; id: number; cho?: number; loai?: LoaiXe | null; luc: number }
  | { k: 'dap'; ok: boolean }
  | { k: 'tra-loi'; ma: MaYeuCau; id: number; ok: boolean; cho?: number; loai?: LoaiXe | null; ds?: KhachNgoi[] }
  | { k: 'doi-cho'; cho: number; dsKhach?: KhachNgoi[] }
  | { k: 'khach-len'; id: number; cho: number }
  | { k: 'khach-ra'; id: number }
  | { k: 'mat'; id: number }
  | { k: 'nhip'; luc: number }
  | { k: 'cho-tu-len'; bat: boolean };

/** Việc cho lớp ngoài (giao diện / three.js / phòng chơi) làm sau một lượt chuyển trạng thái. */
export type ViecDiCung =
  | { v: 'gui'; den: number; ma: MaYeuCau; cho: number; loai: LoaiXe | null }
  | { v: 'dap'; den: number; ma: MaYeuCau; ok: boolean; cho: number; loai: LoaiXe | null; ds?: KhachNgoi[] }
  | { v: 'bao'; chu: string; ten?: number }
  | { v: 'len-xe'; chu: number; loai: LoaiXe; cho: number }
  | { v: 'roi-xe'; nhay: boolean }
  | { v: 'nhan-lai'; loai: LoaiXe; chu: number }
  | { v: 'nhuong-lai'; chu: number; cho: number }
  | { v: 'dung-xe'; id: number };

export interface KetQuaDiCung { tt: TrangThaiDiCung; viec: ViecDiCung[] }

/** Chỗ KHÁCH còn trống nhỏ nhất trên xe mình lái; hết chỗ thì `null`. THUẦN. */
export const choTrong = (tt: TrangThaiDiCung): number | null => {
  if (!tt.loai) return null;
  const n = choXe(tt.loai).length;
  for (let i = 1; i < n; i += 1) if (!tt.khach.some((k) => k.cho === i)) return i;
  return null;
};

/** Chỗ này đang trống (không phải tay lái, không ai ngồi, không phải chỗ của mình)? THUẦN. */
export const choTrongTai = (tt: TrangThaiDiCung, i: number, dsKhach: KhachNgoi[]): boolean =>
  Number.isInteger(i) && i >= 1 && tt.loai !== null && i < choXe(tt.loai).length && i !== tt.cho && !dsKhach.some((k) => k.cho === i);

/** Chỉ tài xế (hoặc người đi bộ) chạy vật lý; khách ngồi theo gói của tài xế. THUẦN. */
export const quyenVatLy = (tt: TrangThaiDiCung): boolean => tt.vai !== 'khach';

/** Yêu cầu này có hợp vai hiện tại của người GỬI không. THUẦN. */
export const duocGui = (tt: TrangThaiDiCung, ma: MaYeuCau): boolean => {
  if (tt.gui) return false;
  if (ma === 'xin') return tt.vai === 'ngoai';
  if (ma === 'moi') return tt.vai === 'lai' && choTrong(tt) !== null;
  if (ma === 'doi-lai') return tt.vai === 'khach' || (tt.vai === 'lai' && tt.khach.length > 0);
  if (ma === 'doi-cho') return tt.vai === 'khach';
  return tt.vai === 'khach';
};

/** Yêu cầu tới có hợp vai hiện tại của người NHẬN không. THUẦN. */
export const duocNhan = (tt: TrangThaiDiCung, ma: MaYeuCau, tu: number): boolean => {
  if (ma === 'xin' || ma === 'dung') return tt.vai === 'lai';
  if (ma === 'moi') return tt.vai === 'ngoai';
  if (ma === 'doi-cho') return tt.vai === 'khach' && tt.chu !== null && tt.chu !== tu;
  return tt.vai === 'lai' ? tt.khach.some((k) => k.id === tu) : tt.vai === 'khach' && tt.chu === tu;
};

const NGOAI = (choTuLen: boolean): TrangThaiDiCung => ({ ...TT_DI_CUNG, choTuLen });
const yc = (ma: MaYeuCau, id: number, cho: number, loai: LoaiXe | null, luc: number): YeuCau => ({ ma, id, cho, loai, luc });

/**
 * MỘT lượt chuyển trạng thái đi chung xe. THUẦN - không DOM, không mạng, không `performance.now()` (mốc đưa vào qua `luc`).
 * Trả về trạng thái MỚI (không sửa `tt`) + danh sách việc theo đúng thứ tự phải làm.
 */
export const buocDiCung = (tt: TrangThaiDiCung, sk: SuKienDiCung): KetQuaDiCung => {
  const viec: ViecDiCung[] = [];
  const huyDen = (t: TrangThaiDiCung): TrangThaiDiCung => {
    if (!t.den) return t;
    viec.push({ v: 'dap', den: t.den.id, ma: t.den.ma, ok: false, cho: t.den.cho, loai: null });
    return { ...t, den: null };
  };
  switch (sk.k) {
    case 'cho-tu-len':
      return { tt: { ...tt, choTuLen: sk.bat }, viec };

    case 'lai': {
      // Lên xe CỦA MÌNH: xóa mọi yêu cầu đang treo (vai đổi thì yêu cầu cũ vô nghĩa), danh sách khách bắt đầu lại.
      // Đang là khách xe người khác mà tự chọn xe của mình -> xuống xe họ trước (không ngồi hai xe một lúc).
      const t = huyDen(tt);
      if (t.gui) viec.push({ v: 'bao', chu: 'Đã thôi yêu cầu đi chung xe.' });
      if (t.vai === 'khach' && t.chu !== null) viec.push({ v: 'roi-xe', nhay: false });
      return { tt: { ...NGOAI(t.choTuLen), vai: 'lai', loai: sk.loai }, viec };
    }

    case 'xuong': {
      const t = huyDen(tt);
      if (t.vai === 'khach' && t.chu !== null && t.loai) viec.push({ v: 'roi-xe', nhay: sk.dangChay === true });
      return { tt: NGOAI(t.choTuLen), viec };
    }

    case 'gui': {
      if (!duocGui(tt, sk.ma)) {
        if (tt.gui) viec.push({ v: 'bao', chu: 'Đang chờ trả lời - chờ xong rồi gửi tiếp.' });
        return { tt, viec };
      }
      const cho = sk.ma === 'moi' ? (choTrong(tt) ?? 0) : sk.ma === 'doi-cho' ? tt.cho : sk.cho ?? tt.cho;
      viec.push({ v: 'gui', den: sk.id, ma: sk.ma, cho, loai: tt.vai === 'lai' ? tt.loai : null });
      return { tt: { ...tt, gui: yc(sk.ma, sk.id, cho, tt.loai, sk.luc) }, viec };
    }

    case 'nhan': {
      if (!duocNhan(tt, sk.ma, sk.id)) {
        viec.push({ v: 'dap', den: sk.id, ma: sk.ma, ok: false, cho: 0, loai: null });
        return { tt, viec };
      }
      // Xin đi cùng + công tắc "cho tự lên xe": nhận NGAY, không hỏi (giữ nếp đợt 9 Q5). Hết chỗ thì từ chối kèm lý do.
      if (sk.ma === 'xin' && tt.choTuLen) {
        const i = choTrong(tt);
        if (i === null) {
          viec.push({ v: 'dap', den: sk.id, ma: 'xin', ok: false, cho: 0, loai: tt.loai });
          viec.push({ v: 'bao', chu: 'Xe đã đủ chỗ.' });
          return { tt, viec };
        }
        viec.push({ v: 'dap', den: sk.id, ma: 'xin', ok: true, cho: i, loai: tt.loai });
        viec.push({ v: 'bao', chu: 'đã lên xe cùng bạn', ten: sk.id });
        return { tt: { ...tt, khach: [...tt.khach, { id: sk.id, cho: i }] }, viec };
      }
      const t = huyDen(tt); // Hai lời cùng lúc: lời CŨ bị từ chối, hộp hiện lời mới nhất.
      return { tt: { ...t, den: yc(sk.ma, sk.id, sk.cho ?? 0, sk.loai ?? null, sk.luc) }, viec };
    }

    case 'dap': {
      const d = tt.den;
      if (!d) return { tt, viec };
      if (!sk.ok || !duocNhan(tt, d.ma, d.id)) {
        viec.push({ v: 'dap', den: d.id, ma: d.ma, ok: false, cho: d.cho, loai: null });
        return { tt: { ...tt, den: null }, viec };
      }
      if (d.ma === 'xin') {
        const i = choTrong(tt);
        if (i === null) {
          viec.push({ v: 'dap', den: d.id, ma: 'xin', ok: false, cho: 0, loai: tt.loai });
          viec.push({ v: 'bao', chu: 'Xe đã đủ chỗ.' });
          return { tt: { ...tt, den: null }, viec };
        }
        viec.push({ v: 'dap', den: d.id, ma: 'xin', ok: true, cho: i, loai: tt.loai });
        return { tt: { ...tt, den: null, khach: [...tt.khach, { id: d.id, cho: i }] }, viec };
      }
      if (d.ma === 'moi') {
        if (!d.loai) {
          viec.push({ v: 'dap', den: d.id, ma: 'moi', ok: false, cho: 0, loai: null });
          return { tt: { ...tt, den: null }, viec };
        }
        viec.push({ v: 'dap', den: d.id, ma: 'moi', ok: true, cho: d.cho, loai: null });
        viec.push({ v: 'len-xe', chu: d.id, loai: d.loai, cho: d.cho });
        return { tt: { ...NGOAI(tt.choTuLen), vai: 'khach', chu: d.id, loai: d.loai, cho: d.cho }, viec };
      }
      if (d.ma === 'dung') {
        viec.push({ v: 'dap', den: d.id, ma: 'dung', ok: true, cho: 0, loai: tt.loai });
        viec.push({ v: 'dung-xe', id: d.id });
        return { tt: { ...tt, den: null, dungCho: d.id }, viec };
      }
      if (d.ma === 'doi-cho') {
        // Khách đổi ghế với khách: hai bên đổi chỗ cho nhau (chỗ của mình gửi kèm để người kia ngồi đúng).
        viec.push({ v: 'dap', den: d.id, ma: 'doi-cho', ok: true, cho: tt.cho, loai: tt.loai });
        return { tt: { ...tt, den: null, cho: d.cho }, viec };
      }
      // doi-lai: hai chiều.
      if (tt.vai === 'lai' && tt.loai) {
        const k = tt.khach.find((x) => x.id === d.id);
        if (!k) {
          viec.push({ v: 'dap', den: d.id, ma: 'doi-lai', ok: false, cho: 0, loai: null });
          return { tt: { ...tt, den: null }, viec };
        }
        const con = tt.khach.filter((x) => x.id !== d.id);
        viec.push({ v: 'dap', den: d.id, ma: 'doi-lai', ok: true, cho: k.cho, loai: tt.loai, ds: con });
        viec.push({ v: 'nhuong-lai', chu: d.id, cho: k.cho });
        return { tt: { ...NGOAI(tt.choTuLen), vai: 'khach', chu: d.id, loai: tt.loai, cho: k.cho }, viec };
      }
      // Mình là khách, tài xế MỜI nhường tay lái.
      if (!d.loai || tt.chu === null) {
        viec.push({ v: 'dap', den: d.id, ma: 'doi-lai', ok: false, cho: 0, loai: null });
        return { tt: { ...tt, den: null }, viec };
      }
      viec.push({ v: 'dap', den: d.id, ma: 'doi-lai', ok: true, cho: tt.cho, loai: null });
      viec.push({ v: 'nhan-lai', loai: d.loai, chu: d.id });
      return { tt: { ...NGOAI(tt.choTuLen), vai: 'lai', loai: d.loai, khach: [{ id: d.id, cho: tt.cho }] }, viec };
    }

    case 'tra-loi': {
      const g = tt.gui;
      if (!g || g.id !== sk.id || g.ma !== sk.ma) return { tt, viec };
      if (!sk.ok) {
        viec.push({ v: 'bao', chu: g.ma === 'dung' ? 'chưa dừng xe được' : 'đã từ chối', ten: sk.id });
        return { tt: { ...tt, gui: null }, viec };
      }
      if (g.ma === 'xin' || g.ma === 'moi') {
        if (g.ma === 'moi') {
          const cho = sk.cho ?? g.cho;
          viec.push({ v: 'bao', chu: 'đã lên xe cùng bạn', ten: sk.id });
          return { tt: { ...tt, gui: null, khach: [...tt.khach.filter((k) => k.id !== sk.id), { id: sk.id, cho }] }, viec };
        }
        const loai = sk.loai ?? g.loai;
        if (!loai) return { tt: { ...tt, gui: null }, viec };
        const cho = sk.cho ?? 1;
        viec.push({ v: 'len-xe', chu: sk.id, loai, cho });
        return { tt: { ...NGOAI(tt.choTuLen), vai: 'khach', chu: sk.id, loai, cho }, viec };
      }
      if (g.ma === 'dung') {
        viec.push({ v: 'bao', chu: 'sẽ dừng xe', ten: sk.id });
        return { tt: { ...tt, gui: null }, viec };
      }
      if (g.ma === 'doi-cho') {
        viec.push({ v: 'bao', chu: 'đã đổi ghế' });
        return { tt: { ...tt, gui: null, cho: sk.cho ?? tt.cho }, viec };
      }
      // doi-lai được đồng ý.
      if (tt.vai === 'khach' && tt.loai) {
        const cu = tt.cho;
        const ds = [...(sk.ds ?? []).filter((k) => k.id !== sk.id && k.cho !== cu), { id: sk.id, cho: cu }];
        viec.push({ v: 'nhan-lai', loai: tt.loai, chu: sk.id });
        return { tt: { ...NGOAI(tt.choTuLen), vai: 'lai', loai: tt.loai, khach: ds }, viec };
      }
      if (tt.vai === 'lai' && tt.loai) {
        const cho = sk.cho ?? tt.khach.find((k) => k.id === sk.id)?.cho ?? 1;
        viec.push({ v: 'nhuong-lai', chu: sk.id, cho });
        return { tt: { ...NGOAI(tt.choTuLen), vai: 'khach', chu: sk.id, loai: tt.loai, cho }, viec };
      }
      return { tt: { ...tt, gui: null }, viec };
    }

    case 'doi-cho': {
      // Đổi sang chỗ TRỐNG: không cần ai đồng ý (ghế trống là của chung). Chỗ có người thì phải gửi `doi-cho`.
      if (tt.vai !== 'khach' || !choTrongTai(tt, sk.cho, sk.dsKhach ?? [])) return { tt, viec };
      return { tt: { ...tt, cho: sk.cho }, viec: [{ v: 'bao', chu: 'đã đổi ghế' }] };
    }

    case 'khach-len': {
      if (tt.vai !== 'lai') return { tt, viec };
      return { tt: { ...tt, khach: [...tt.khach.filter((k) => k.id !== sk.id), { id: sk.id, cho: sk.cho }] }, viec };
    }

    case 'khach-ra': {
      if (tt.vai !== 'lai' || !tt.khach.some((k) => k.id === sk.id)) return { tt, viec };
      return { tt: { ...tt, khach: tt.khach.filter((k) => k.id !== sk.id), dungCho: tt.dungCho === sk.id ? null : tt.dungCho }, viec };
    }

    case 'mat': {
      let t = tt;
      if (t.gui?.id === sk.id) { viec.push({ v: 'bao', chu: 'đã rời phòng chơi', ten: sk.id }); t = { ...t, gui: null }; }
      if (t.den?.id === sk.id) t = { ...t, den: null }; // Không trả lời ai nữa - kết nối đã đứt.
      if (t.vai === 'khach' && t.chu === sk.id) {
        // Tài xế mất kết nối: xe không còn ai giữ quyền vật lý -> khách bước xuống tại chỗ (không nhảy - không biết tốc độ).
        viec.push({ v: 'roi-xe', nhay: false });
        viec.push({ v: 'bao', chu: 'đã rời phòng chơi - bạn xuống xe', ten: sk.id });
        return { tt: NGOAI(t.choTuLen), viec };
      }
      if (t.vai === 'lai') t = { ...t, khach: t.khach.filter((k) => k.id !== sk.id), dungCho: t.dungCho === sk.id ? null : t.dungCho };
      return { tt: t, viec };
    }

    case 'nhip': {
      let t = tt;
      if (t.gui && sk.luc - t.gui.luc > CHO_HOI * 1000) {
        viec.push({ v: 'bao', chu: 'Chưa có trả lời - thử lại sau.' });
        t = { ...t, gui: null };
      }
      if (t.den && sk.luc - t.den.luc > CHO_HOI * 1000) {
        viec.push({ v: 'dap', den: t.den.id, ma: t.den.ma, ok: false, cho: t.den.cho, loai: null });
        viec.push({ v: 'bao', chu: 'Hết thời gian trả lời - đã từ chối.' });
        t = { ...t, den: null };
      }
      return { tt: t, viec };
    }

    default:
      return { tt, viec };
  }
};

/** Số giây còn lại của hộp đếm ngược (làm tròn lên, kẹp 0..CHO_HOI). THUẦN. */
export const giayConLai = (y: YeuCau | null, luc: number): number =>
  y === null ? 0 : Math.max(0, Math.min(CHO_HOI, Math.ceil((y.luc + CHO_HOI * 1000 - luc) / 1000)));

/** Câu hỏi trong hộp Chấp nhận / Từ chối theo loại yêu cầu (chèn tên người gửi ở lớp giao diện). THUẦN. */
export const cauHoi = (ma: MaYeuCau): string =>
  ma === 'moi' ? 'mời bạn đi cùng xe' : ma === 'xin' ? 'xin đi cùng' : ma === 'doi-lai' ? 'muốn đổi tay lái với bạn'
    : ma === 'doi-cho' ? 'muốn đổi ghế với bạn' : 'đề nghị dừng xe';

/** Nhãn nút cho từng yêu cầu người chơi gửi đi. THUẦN. */
export const nhanYeuCau = (ma: MaYeuCau): string =>
  ma === 'moi' ? 'Mời đi cùng' : ma === 'xin' ? 'Xin đi cùng' : ma === 'doi-lai' ? 'Đổi tay lái' : ma === 'doi-cho' ? 'Đổi ghế' : 'Đề nghị dừng';
