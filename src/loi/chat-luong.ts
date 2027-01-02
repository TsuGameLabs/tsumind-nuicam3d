/**
 * MỨC ĐỒ HOẠ (Giai đoạn 1, mục 10 - nguyên tắc N4 "chạy được trên thiết bị yếu") - phần THUẦN.
 *
 * Ba mức + "Tự động". Tự động = đoán mức ban đầu từ cấu hình máy, rồi HẠ một bậc mỗi khi tốc độ khung hình trung bình
 * dưới ngưỡng trong vài giây liền (không tự nâng lại: nâng rồi tụt là giật theo chu kỳ). Người dùng chọn tay thì giữ nguyên.
 */
export type MucDoHoa = 'thap' | 'vua' | 'cao';
export type LuaChon = MucDoHoa | 'tu-dong';

export interface ThamSoDoHoa {
  /** Trần tỉ lệ điểm ảnh (devicePixelRatio bị kẹp tới đây). */
  tiLeDiemAnh: number;
  /** Hệ số nhân khoảng cách đổi mức chi tiết địa hình (nhỏ = thưa sớm hơn). */
  heSoLod: number;
  /** Tầm nhìn xa của sương mù (mét). */
  tamNhin: number;
  /** Tầm hiện nhãn địa danh (mét). */
  tamNhan: number;
  /** Tầm vẽ cây (mét) - tính từ tâm ô địa hình. */
  tamCay: number;
  /** O2 (bảng 2.8 tài liệu 21/10): phần cây rừng tự sinh được vẽ (0..1) - thưa đều, không thưa theo cụm. */
  matDoCay: number;
}

export const THAM_SO: Record<MucDoHoa, ThamSoDoHoa> = {
  // O2: tỉ lệ điểm ảnh theo bảng 2.8 (Thấp 0,75 - Vừa 1 - Cao min(DPR, 2)); độ phân giải động hạ thêm theo `BAC_PHAN_GIAI`.
  thap: { tiLeDiemAnh: 0.75, heSoLod: 0.45, tamNhin: 5000, tamNhan: 1200, tamCay: 220, matDoCay: 0.35 },
  vua: { tiLeDiemAnh: 1, heSoLod: 1, tamNhin: 9000, tamNhan: 2500, tamCay: 520, matDoCay: 0.7 },
  cao: { tiLeDiemAnh: 2, heSoLod: 1.7, tamNhin: 14000, tamNhan: 4000, tamCay: 1200, matDoCay: 1 },
};

/**
 * Đợt 9 Q1 (Z18): tên địa danh TRÊN KHÔNG (nhãn nổi trên cột mốc) - công tắc trong Cài đặt > Giao diện; đồ họa Thấp thì TỰ TẮT (máy
 * yếu: mỗi nhãn là một lượt vẽ trong suốt không kiểm chiều sâu). Trả tầm hiện nhãn (mét, 0 = ẩn hết). THUẦN.
 */
export const tamNhanTrenKhong = (bat: boolean, muc: MucDoHoa): number => (bat && muc !== 'thap' ? THAM_SO[muc].tamNhan : 0);
export const KHOA_TEN_TREN_KHONG = 'ban-do-3d.ten-tren-khong';

export const NHAN_MUC: Record<LuaChon, string> = { 'tu-dong': 'Tự động', thap: 'Thấp', vua: 'Vừa', cao: 'Cao' };
/**
 * U1 (11/11/2026, yêu cầu nhóm U): đồ họa "Thấp" ẨN CỘT MÀU địa danh (mỗi cột là một trụ trong suốt không kiểm chiều sâu, chắn tầm
 * nhìn trên máy yếu) và ẨN MÂY trên vòm trời (`heSoMay` nhân vào độ phủ mây - 0 là trời trong). THUẦN.
 */
export const hienCotDiaDanh = (muc: MucDoHoa): boolean => muc !== 'thap';
export const heSoMay = (muc: MucDoHoa): number => (muc === 'thap' ? 0 : 1);
/**
 * LO-0130: giao diện NHẸ - bỏ kính mờ (`backdrop-filter`) và dải sáng chạy liên tục. Hai thứ này bắt GPU ghép lại cả màn hình mỗi
 * khung: điện thoại tầm trung từ 14,5 lên 32,1 khung/giây khi bỏ cả hai. Máy cảm ứng thì ở mọi mức, máy khác thì ở mức Thấp. THUẦN.
 */
export const giaoDienNhe = (muc: MucDoHoa, camUng: boolean): boolean => camUng || muc === 'thap';

const THU_TU: MucDoHoa[] = ['thap', 'vua', 'cao'];

export interface CauHinhMay { soLoi?: number; boNhoGb?: number; camUng?: boolean }

/** Đoán mức ban đầu. Thiếu thông tin (trình duyệt không khai) thì chọn "vừa". */
export const doanMuc = (m: CauHinhMay): MucDoHoa => {
  const loi = m.soLoi ?? 4;
  const nho = m.boNhoGb ?? 4;
  if (loi <= 2 || nho <= 2) return 'thap';
  if (m.camUng) return loi >= 8 && nho >= 6 ? 'vua' : 'thap';
  return loi >= 8 && nho >= 8 ? 'cao' : 'vua';
};

/**
 * LO-0130: NHỚ mức mà "Tự động" đã phải đổi tới trên máy này. Không nhớ thì lần mở nào cũng dựng cảnh ở mức đoán (nặng hơn), chơi vài
 * giây lại hạ và biên dịch lại shader. Chỉ dùng để BẮT ĐẦU THẤP HƠN mức đoán; bộ thích ứng vẫn tự nâng lại tới trần khi máy dư sức.
 */
export const KHOA_MUC_MAY = 'ban-do-3d.muc-may';
export const nhoMucMay = (kho: Pick<Storage, 'setItem'> | null, muc: MucDoHoa): void => {
  try { kho?.setItem(KHOA_MUC_MAY, muc); } catch { /* riêng tư: bỏ qua */ }
};
export const mucBatDau = (kho: Pick<Storage, 'getItem'> | null, doan: MucDoHoa): MucDoHoa => {
  let cu: string | null = null;
  try { cu = kho?.getItem(KHOA_MUC_MAY) ?? null; } catch { /* riêng tư: theo mức đoán */ }
  const i = THU_TU.indexOf(cu as MucDoHoa);
  return i >= 0 && i < THU_TU.indexOf(doan) ? THU_TU[i] : doan;
};

export const hopLe = (x: unknown): x is LuaChon => x === 'tu-dong' || x === 'thap' || x === 'vua' || x === 'cao';

/** Ngưỡng hạ bậc: trung bình dưới 24 khung/giây trong 4 giây liền. */
const NGUONG_FPS = 24;
const SO_GIAY = 4;

export interface BoTuDong {
  /** Gọi mỗi giây với số khung/giây vừa đo. Trả mức MỚI khi cần hạ, không thì `null`. */
  ghi: (fps: number) => MucDoHoa | null;
  muc: () => MucDoHoa;
  /** Đặt mức từ ngoài (đợt 9 Q4: đo 5 giây đầu) - các lần hạ sau tính tiếp từ mức này. */
  datMuc: (m: MucDoHoa) => void;
}

export const taoBoTuDong = (banDau: MucDoHoa): BoTuDong => {
  let muc = banDau;
  let mau: number[] = [];
  return {
    muc: () => muc,
    datMuc(m) { muc = m; mau = []; },
    ghi(fps) {
      mau.push(fps);
      if (mau.length < SO_GIAY) return null;
      const tb = mau.reduce((a, b) => a + b, 0) / mau.length;
      mau = [];
      const i = THU_TU.indexOf(muc);
      if (tb >= NGUONG_FPS || i === 0) return null;
      muc = THU_TU[i - 1];
      return muc;
    },
  };
};

// ---- O2 (kế hoạch 22/10, tài liệu 21/10 mục 2.8): CHẤT LƯỢNG TỰ THÍCH ỨNG v2 - độ phân giải động + mức, hạ / NÂNG có trễ.

/** Bậc độ phân giải động: hệ số nhân lên tỉ lệ điểm ảnh của mức. Hạ hết bậc mà vẫn chậm mới hạ MỨC (đổi tầm nhìn, cây, bóng). */
export const BAC_PHAN_GIAI = [1, 0.85, 0.7] as const;
/** Sàn tỉ lệ điểm ảnh tuyệt đối - dưới đây ảnh vỡ hạt, không đáng đổi lấy khung hình. */
export const SAN_TI_LE = 0.5;

/** Tỉ lệ điểm ảnh thật đưa vào `setPixelRatio`: min(DPR, trần mức) x hệ số bậc, không dưới sàn. THUẦN. */
export const tiLeDiemAnhThat = (dpr: number, muc: MucDoHoa, heSo = 1): number => {
  const goc = Math.min(Number.isFinite(dpr) && dpr > 0 ? dpr : 1, THAM_SO[muc].tiLeDiemAnh);
  return Math.max(Math.min(SAN_TI_LE, goc), Math.round(goc * heSo * 100) / 100);
};

/** Ngưỡng khung/giây: dưới `ha` (trung bình 3 giây) thì hạ một bậc; trên `nang` liền nhiều giây thì nâng. KPI 30 / 45 / 60. */
export const NGUONG_THICH_UNG: Record<MucDoHoa, { ha: number; nang: number }> = {
  thap: { ha: 26, nang: 45 },
  vua: { ha: 38, nang: 55 },
  cao: { ha: 50, nang: 57 },
};
/**
 * NT4 (30/11/2026): ngưỡng cho MỨC ĐỀ NGHỊ của hạng máy (`src/loi/hang-may.ts`, bảng mục 6.1 kế hoạch native) thay vì bảng
 * cố định ở trên. Bản web đoán mức từ GPU / lõi / bộ nhớ nên phải dùng ngưỡng chung; bản native biết hạng máy và CHỈ TIÊU
 * FPS p95 đã công bố của hạng đó, vậy thì đo theo đúng chỉ tiêu ấy. Tỉ lệ lấy đúng như bảng web đang dùng: hạ ở 85 % chỉ
 * tiêu (vua 38 / 45, cao 50 / 58), nâng khi vượt 115 % - và luôn chừa khoảng trễ >= 8 khung/giây giữa hạ và nâng.
 */
export const nguongTheoChiTieu = (chiTieu: number): { ha: number; nang: number } => {
  const c = Number.isFinite(chiTieu) && chiTieu > 0 ? chiTieu : 60;
  const ha = Math.round(c * 0.85);
  return { ha, nang: Math.max(Math.round(c * 1.15), ha + 8) };
};

const CUA_SO_HA = 3;
/** Giây nghỉ sau MỖI lần đổi (ảnh mới cần vài khung để ổn định + tránh đổi dồn). */
const NGHI = 3;
/** Giây dư liền để nâng một bậc phân giải / để nâng MỨC (lâu hơn - nâng mức đổi nhiều thứ). */
const DU_NANG_BAC = 8;
const DU_NANG_MUC = 20;
/** Vừa nâng mức mà phải hạ lại trong ngần này giây = mức đó không giữ được: CẤM nâng lên lại trong phiên (chống dao động). */
const CAM_SAU = 30;
/** Hạ bậc ngay sau khi nâng bậc: thời gian chờ nâng bậc nhân đôi (tối đa `TRAN_CHO`). */
const TRAN_CHO = 64;

export interface TrangThaiThichUng { muc: MucDoHoa; heSo: number }
export type LyDoDoi = 'ha-phan-giai' | 'ha-muc' | 'nang-phan-giai' | 'nang-muc' | 'mat-ngu-canh' | 'dat';
export interface ThayDoi extends TrangThaiThichUng { lyDo: LyDoDoi }

export interface BoThichUng {
  /** Gọi mỗi giây với số khung/giây vừa đo (chỉ khi trang đang hiện). Trả thay đổi cần áp, không thì `null`. */
  ghi: (fps: number) => ThayDoi | null;
  trangThai: () => TrangThaiThichUng;
  /** Mức cao nhất được phép tự nâng tới (hạng máy, trừ các mức đã bị cấm). */
  tran: () => MucDoHoa;
  /** Đặt mức từ ngoài (đo 3 giây đầu) - về bậc phân giải đầy đủ của mức đó. */
  datMuc: (m: MucDoHoa) => ThayDoi;
  /** Hạ trần (tiết kiệm pin, mất ngữ cảnh). Đang cao hơn trần thì hạ ngay. */
  datTran: (m: MucDoHoa) => ThayDoi | null;
  /** Trần khung/giây của màn hình / khóa tiết kiệm pin (mặc định 60): ngưỡng co theo, không đòi 50 khung khi bị khóa 30. */
  datTranFps: (fps: number) => void;
  /** Mất ngữ cảnh WebGL (thường do hết bộ nhớ GPU): về Thấp, trần Thấp cả phiên. */
  matNguCanh: () => ThayDoi;
}

/**
 * Bộ điều khiển thích ứng: CHẬM -> hạ bậc phân giải trước (rẻ, khó thấy), hết bậc mới hạ mức; DƯ lâu -> nâng bậc, đủ bậc rồi mới nâng
 * mức (không quá `tran` - hạng máy lúc khởi động). Chống dao động: nghỉ sau mỗi lần đổi, ngưỡng hạ / nâng cách xa nhau (trễ), nâng mức
 * rồi tụt lại ngay thì cấm mức đó, nâng bậc rồi tụt lại ngay thì chờ nâng lâu gấp đôi. THUẦN - đồng hồ là số lần `ghi`.
 */
export const taoBoThichUng = (banDau: MucDoHoa, tranBanDau: MucDoHoa = banDau, nguongRieng: Partial<Record<MucDoHoa, { ha: number; nang: number }>> = {}): BoThichUng => {
  const idx = (m: MucDoHoa) => THU_TU.indexOf(m);
  let muc = banDau;
  let bac = 0;
  let tran = THU_TU[Math.max(idx(banDau), idx(tranBanDau))];
  let tranFps = 60;
  let giay = 0;
  let nghiDen = 0;
  let mau: number[] = [];
  let du = 0;
  let choNang = DU_NANG_BAC;
  let lucNangBac = -1e9;
  let lucNangMuc = -1e9;
  const ra = (lyDo: LyDoDoi): ThayDoi => { nghiDen = giay + NGHI; mau = []; du = 0; return { muc, heSo: BAC_PHAN_GIAI[bac], lyDo }; };
  const nguong = () => {
    // NT4: `nguongRieng` (bản native: ngưỡng theo chỉ tiêu của hạng máy) phủ lên bảng chung, mức nào không khai thì giữ bảng.
    const n = nguongRieng[muc] ?? NGUONG_THICH_UNG[muc];
    return { ha: Math.min(n.ha, tranFps * 0.85), nang: n.nang <= tranFps * 0.95 ? n.nang : Infinity };
  };
  return {
    trangThai: () => ({ muc, heSo: BAC_PHAN_GIAI[bac] }),
    tran: () => tran,
    datTranFps(f) { tranFps = Number.isFinite(f) && f > 0 ? f : 60; mau = []; du = 0; },
    datMuc(m) { muc = idx(m) > idx(tran) ? tran : m; bac = 0; return ra('dat'); },
    datTran(m) {
      if (idx(m) < idx(tran)) tran = m;
      if (idx(muc) <= idx(tran)) return null;
      muc = tran; bac = 0;
      return ra('ha-muc');
    },
    matNguCanh() { tran = 'thap'; muc = 'thap'; bac = 0; return ra('mat-ngu-canh'); },
    ghi(fps) {
      giay += 1;
      if (!Number.isFinite(fps) || fps < 0 || giay <= nghiDen) return null;
      const n = nguong();
      mau.push(fps);
      if (mau.length > CUA_SO_HA) mau.shift();
      du = fps >= n.nang ? du + 1 : 0;
      if (mau.length === CUA_SO_HA && mau.reduce((a, b) => a + b, 0) / CUA_SO_HA < n.ha) {
        if (bac < BAC_PHAN_GIAI.length - 1) {
          if (giay - lucNangBac <= choNang + NGHI + CUA_SO_HA) choNang = Math.min(TRAN_CHO, choNang * 2);
          bac += 1;
          return ra('ha-phan-giai');
        }
        if (muc === 'thap') { mau = []; return null; }
        if (giay - lucNangMuc <= CAM_SAU) tran = THU_TU[idx(muc) - 1];
        muc = THU_TU[idx(muc) - 1];
        bac = 0;
        return ra('ha-muc');
      }
      if (bac > 0 && du >= choNang) { bac -= 1; lucNangBac = giay; return ra('nang-phan-giai'); }
      if (bac === 0 && idx(muc) < idx(tran) && du >= DU_NANG_MUC) {
        muc = THU_TU[idx(muc) + 1];
        // Lên mức mới ở bậc phân giải THẤP nhất rồi leo dần - vừa lên đã đầy đủ dễ tụt ngay.
        bac = BAC_PHAN_GIAI.length - 1;
        lucNangMuc = giay;
        return ra('nang-muc');
      }
      return null;
    },
  };
};
