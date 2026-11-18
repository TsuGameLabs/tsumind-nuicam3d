/**
 * ĐIỀU PHỐI SỰ CỐ + ĐỘI NPC DỊCH VỤ (NPC2, 18/11/2026 - kế hoạch 11/11 mục 5) - LÕI THUẦN, không three.js / DOM.
 *
 * Người dùng yêu cầu: "đội NPC dịch vụ (thợ điện / nước / kỹ thuật, công nhân, kỹ sư, CSGT, Công an xã) CÓ GIỚI HẠN SỐ NGƯỜI, xe
 * vào từ ngoài ranh giới, đúng làn phải, đèn còi, đặt biển + đèn cảnh báo hai đầu, sửa xong đi tiếp / ra".
 *
 * Nên bài toán là một BỘ ĐIỀU PHỐI: số người / số xe mỗi nghề là HỮU HẠN (bảng nhân sự sửa ở studio - ST8 `nhanSu`), sự cố xếp
 * HÀNG ĐỢI theo ưu tiên, đội nào rảnh thì nhận việc gần nhất. Vì giới hạn đó mà modal "tông cột" trả lời được đúng sự thật
 * ("Cả 2 thợ đang sửa sự cố tại ..., ước chờ ~N phút") thay vì luôn luôn có người tới ngay.
 *
 * Mốc thời gian dùng ĐỒNG HỒ CHUNG của phòng (giây) như `pha-huy.ts` - mọi máy tính ra cùng một cảnh.
 */
import { NGHE_DICH_VU, type NhanSuDichVu } from './gia-dich-vu';
// Trải mảng vào đối số (Math.min) tràn ngăn xếp với mảng dài - bẫy đã gặp, cổng `mau-nguy-hiem.mjs` chặn; dùng bản an toàn.
import { nhoNhat } from './mang';

export type LoaiSuCo = 'cot-dien' | 'cot-den' | 'den-tin-hieu' | 'ong-nuoc' | 'mat-duong' | 'thung-rac' | 'va-cham' | 'bao-tin';
export const CAC_LOAI_SU_CO: readonly LoaiSuCo[] = ['va-cham', 'bao-tin', 'cot-dien', 'den-tin-hieu', 'ong-nuoc', 'cot-den', 'mat-duong', 'thung-rac'];

/**
 * Nghề CHÍNH sở hữu việc (đội của nghề này nhận sự cố và lái xe tới), và nghề ĐI KÈM phải có mặt mới làm được (kỹ sư điện đi
 * cùng thợ điện ở sự cố cột điện - đúng mô tả nghề của ST8). Mã nghề theo `NGHE_DICH_VU`.
 */
export const NGHE_CHINH: Record<LoaiSuCo, string> = {
  'cot-dien': 'tho-dien', 'cot-den': 'tho-dien', 'den-tin-hieu': 'ky-thuat', 'ong-nuoc': 'tho-nuoc',
  'mat-duong': 'cong-nhan', 'thung-rac': 'cong-nhan', 'va-cham': 'csgt', 'bao-tin': 'cong-an-xa',
};
export const NGHE_KEM: Partial<Record<LoaiSuCo, string>> = { 'cot-dien': 'ky-su-dien' };
/** Mọi nghề phải có mặt cho một loại sự cố (chính trước, đi kèm sau). THUẦN. */
export const ngheCan = (loai: LoaiSuCo): string[] => [NGHE_CHINH[loai], ...(NGHE_KEM[loai] ? [NGHE_KEM[loai]!] : [])];

/** Ưu tiên (1 = gấp nhất): tai nạn trước, rồi điện / tín hiệu, rồi nước, rồi hạ tầng nhẹ. */
export const UU_TIEN: Record<LoaiSuCo, number> = {
  'va-cham': 1, 'bao-tin': 2, 'cot-dien': 2, 'den-tin-hieu': 3, 'ong-nuoc': 3, 'cot-den': 4, 'mat-duong': 5, 'thung-rac': 6,
};

/** Phút (giờ trò chơi) để SỬA xong một sự cố - cũng là cơ sở của ước chờ trong modal. */
export const PHUT_SUA: Record<LoaiSuCo, number> = {
  'cot-dien': 25, 'cot-den': 12, 'den-tin-hieu': 10, 'ong-nuoc': 18, 'mat-duong': 20, 'thung-rac': 5, 'va-cham': 15, 'bao-tin': 10,
};

export const NHAN_SU_CO: Record<LoaiSuCo, string> = {
  'cot-dien': 'Cột điện bị tông', 'cot-den': 'Cột đèn bị tông', 'den-tin-hieu': 'Đèn tín hiệu hỏng', 'ong-nuoc': 'Ống nước vỡ',
  'mat-duong': 'Mặt đường hỏng', 'thung-rac': 'Thùng rác đổ', 'va-cham': 'Va chạm giao thông', 'bao-tin': 'Báo tin cho Công an xã',
};

/** Tốc độ chạy của xe dịch vụ (m/giây) - dùng cho ước thời gian tới nơi. */
export const TOC_XE_DICH_VU = 9;
/** Số phút trò chơi trong MỘT giây thật (giờ trò chơi chạy nhanh hơn giờ thật) - chỉ dùng để ĐỔI ước chờ sang phút. */
export const PHUT_MOI_GIAY = 1 / 60;

export interface SuCo {
  ma: string;
  loai: LoaiSuCo;
  x: number; z: number;
  /** Lúc báo (giây, đồng hồ chung). */ luc: number;
  /** Tên tuyến / địa danh gần nhất - để nói "đang sửa sự cố tại ..." */ noi?: string | null;
  /** Người chơi đã bỏ đi / hủy báo. */ huy?: boolean;
  /** Đã sửa xong (giữ lại trong danh sách một lúc để bảng còn hiện). */ xong?: boolean;
  /**
   * Sớm nhất được điều phối (giây, đồng hồ chung) - "Báo công ty điện lực" là ĐƠN VỊ NGOÀI XÃ: không tốn nhân sự của xã nhưng
   * phải chờ thêm `PHUT_NGOAI_XA` phút mới có người tới.
   */
  sanSang?: number;
}

export type PhaDoi = 'ranh' | 'toi' | 'dat-bien' | 'sua' | 'don' | 've';
export const PHA_DOI: readonly PhaDoi[] = ['ranh', 'toi', 'dat-bien', 'sua', 'don', 've'];

export interface DoiDichVu {
  ma: string;
  /** Nghề của đội (một đội = một xe + người của nghề đó). */ nghe: string;
  /** Số người / xe của đội này. */ so: number;
  pha: PhaDoi;
  /** Sự cố đang nhận (mã), `null` khi rảnh. */ viec: string | null;
  /** Lúc vào pha hiện tại (giây, đồng hồ chung). */ tuLuc: number;
  /** Đã vào xã chưa - đội còn việc thì KHÔNG ra ranh giới, chạy luôn tới việc kế. */ trongXa: boolean;
}

/** Giây cho từng pha (`sua` lấy theo loại sự cố: `PHUT_SUA` / `PHUT_MOI_GIAY`). */
export const GIAY_PHA: Record<Exclude<PhaDoi, 'ranh' | 'sua'>, number> = { toi: 0, 'dat-bien': 12, don: 10, 've': 0 };

/**
 * Bảng ĐỘI từ bảng nhân sự của studio: mỗi nghề có người / xe thì thành MỘT đội (giữ đúng số lượng để nói "Cả 2 thợ đang ...").
 * Nghề 0 người không có đội - sự cố cần nghề đó nằm hàng đợi mãi, modal nói rõ "xã chưa có <nghề>". THUẦN.
 */
export const dungDoi = (nhanSu: NhanSuDichVu): DoiDichVu[] => NGHE_DICH_VU
  .filter((n) => (nhanSu[n.ma] ?? 0) > 0)
  .map((n) => ({ ma: `doi-${n.ma}`, nghe: n.ma, so: nhanSu[n.ma] ?? 0, pha: 'ranh' as PhaDoi, viec: null, tuLuc: 0, trongXa: false }));

export const nhanNghe = (ma: string): string => NGHE_DICH_VU.find((n) => n.ma === ma)?.nhan ?? ma;
export const donViNghe = (ma: string): string => NGHE_DICH_VU.find((n) => n.ma === ma)?.donVi ?? 'người';

/** Thứ tự hàng đợi: ưu tiên nhỏ trước, cùng ưu tiên thì báo trước đi trước (không bỏ rơi sự cố cũ). THUẦN. */
export const sapHangDoi = (ds: readonly SuCo[]): SuCo[] => [...ds]
  .filter((s) => !s.huy && !s.xong)
  .sort((a, b) => UU_TIEN[a.loai] - UU_TIEN[b.loai] || a.luc - b.luc || (a.ma < b.ma ? -1 : 1));

/** Đội có nghề này nhận được sự cố đó không (chỉ nghề CHÍNH nhận việc; nghề đi kèm đi theo, không nhận riêng). THUẦN. */
export const nhanDuoc = (doi: DoiDichVu, loai: LoaiSuCo): boolean => doi.nghe === NGHE_CHINH[loai];
/** Đủ nghề để LÀM được loại sự cố này chưa (có đội nghề chính + đội nghề đi kèm nếu loại đó cần). THUẦN. */
export const duNghe = (doi: readonly DoiDichVu[], loai: LoaiSuCo): boolean =>
  ngheCan(loai).every((n) => doi.some((d) => d.nghe === n));

/** Giây sửa của một loại (đổi từ phút trò chơi). THUẦN. */
export const giaySua = (loai: LoaiSuCo): number => PHUT_SUA[loai] / PHUT_MOI_GIAY;
/** Giây chạy tới nơi (quãng đường mét / tốc độ xe dịch vụ), tối thiểu 4 giây. THUẦN. */
export const giayToi = (met: number): number => Math.max(4, met / TOC_XE_DICH_VU);

/**
 * MỘT lượt điều phối: đội rảnh nhận sự cố ĐẦU hàng đợi mà nghề nó làm được và GẦN nó nhất (khi có nhiều sự cố cùng ưu tiên).
 * Trả danh sách đội MỚI + các cặp (đội, sự cố) vừa gán. Không sửa `doi` / `ds`. THUẦN.
 */
export interface KetQuaDieuPhoi { doi: DoiDichVu[]; gan: Array<{ doi: string; suCo: string }> }
export const dieuPhoi = (doi: readonly DoiDichVu[], ds: readonly SuCo[], bay: number, choCua: (d: DoiDichVu) => { x: number; z: number }): KetQuaDieuPhoi => {
  const hang = sapHangDoi(ds);
  const dangLam = new Set(doi.map((d) => d.viec).filter((v): v is string => v !== null));
  const ra = doi.map((d) => ({ ...d }));
  const gan: Array<{ doi: string; suCo: string }> = [];
  for (const d of ra) {
    if (d.viec !== null || d.pha !== 'ranh') continue;
    const uuTien = hang.filter((s) => !dangLam.has(s.ma) && (s.sanSang ?? 0) <= bay && nhanDuoc(d, s.loai) && duNghe(ra, s.loai));
    if (!uuTien.length) continue;
    const muc = UU_TIEN[uuTien[0].loai];
    const p = choCua(d);
    const chon = uuTien.filter((s) => UU_TIEN[s.loai] === muc)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    d.viec = chon.ma; d.pha = 'toi'; d.tuLuc = bay;
    dangLam.add(chon.ma);
    gan.push({ doi: d.ma, suCo: chon.ma });
  }
  return { doi: ra, gan };
};

/**
 * Pha kế của MỘT đội theo thời gian đã ở trong pha. `metToi` = quãng đường tuyến tới nơi (chỉ dùng cho pha `toi`), `metVe` =
 * quãng về ranh giới. `conViec` = còn sự cố nào nghề này làm được -> xong việc thì ở lại xã (pha `ranh`, không `ve`). THUẦN.
 */
export const buocDoi = (d: DoiDichVu, bay: number, o: { loai: LoaiSuCo | null; metToi: number; metVe: number; conViec: boolean }): DoiDichVu => {
  const troi = bay - d.tuLuc;
  const sang = (pha: PhaDoi, giu = d.viec): DoiDichVu => ({ ...d, pha, viec: giu, tuLuc: bay, trongXa: pha !== 've' ? true : d.trongXa });
  if (d.pha === 'toi') return troi >= giayToi(o.metToi) ? sang('dat-bien') : d;
  if (d.pha === 'dat-bien') return troi >= GIAY_PHA['dat-bien'] ? sang('sua') : d;
  if (d.pha === 'sua') return o.loai && troi >= giaySua(o.loai) ? sang('don') : d;
  if (d.pha === 'don') {
    if (troi < GIAY_PHA.don) return d;
    // Xong việc: còn việc khác thì Ở LẠI xã (pha `ranh`, `trongXa` giữ true) - hết việc mới chạy ra ranh giới.
    return o.conViec ? { ...d, pha: 'ranh', viec: null, tuLuc: bay, trongXa: true } : { ...d, pha: 've', viec: null, tuLuc: bay, trongXa: true };
  }
  if (d.pha === 've') return troi >= giayToi(o.metVe) ? { ...d, pha: 'ranh', viec: null, tuLuc: bay, trongXa: false } : d;
  return d;
};

/** Sự cố đã được SỬA XONG chưa (đội đã qua pha `sua`). THUẦN. */
export const daSua = (doi: readonly DoiDichVu[], ma: string): boolean => !doi.some((d) => d.viec === ma && (d.pha === 'toi' || d.pha === 'dat-bien' || d.pha === 'sua'));

/** Đội đang nhận sự cố `ma`. THUẦN. */
export const doiCuaSuCo = (doi: readonly DoiDichVu[], ma: string): DoiDichVu | null => doi.find((d) => d.viec === ma) ?? null;

/**
 * ƯỚC CHỜ (phút trò chơi) cho một sự cố MỚI loại `loai` báo lúc `bay`: thời gian các đội làm được nghề đó xong việc đang làm +
 * các sự cố xếp trước nó, cộng quãng chạy tới. Không có đội nào làm được -> `null` ("xã chưa có nghề này"). THUẦN.
 */
export const uocCho = (doi: readonly DoiDichVu[], ds: readonly SuCo[], loai: LoaiSuCo, bay: number, met = 600): number | null => {
  if (!duNghe(doi, loai)) return null;
  const lam = doi.filter((d) => nhanDuoc(d, loai));
  if (!lam.length) return null;
  const xong = lam.map((d) => {
    if (d.viec === null && d.pha === 'ranh') return 0;
    const s = ds.find((v) => v.ma === d.viec);
    const con = s ? Math.max(0, giaySua(s.loai) - Math.max(0, bay - d.tuLuc)) : 0;
    return con + GIAY_PHA.don;
  });
  // Sự cố đang xếp TRƯỚC nó trong hàng đợi mà cũng do nghề này làm (chia đều cho các đội).
  const truoc = sapHangDoi(ds).filter((s) => nhanDuoc(lam[0], s.loai) && UU_TIEN[s.loai] <= UU_TIEN[loai]).length;
  const them = (truoc * giaySua(loai)) / lam.length;
  return Math.max(1, Math.round((nhoNhat(xong) + them + giayToi(met)) * PHUT_MOI_GIAY));
};

/**
 * Câu TRẠNG THÁI của một nghề cho modal "tông cột": nói đúng sự thật theo số người / số xe đang bận.
 * `t` = hàm dịch (khóa là chuỗi tiếng Việt), `noi` = nơi đội đang làm việc. THUẦN (không DOM).
 */
export const cauTrangThai = (doi: readonly DoiDichVu[], ds: readonly SuCo[], loai: LoaiSuCo, bay: number, t: (s: string) => string = (s) => s): string => {
  const thieu = ngheCan(loai).find((n) => !doi.some((d) => d.nghe === n));
  if (thieu) return `${t('Xã chưa có')} ${t(nhanNghe(thieu))} ${t('nào - hãy báo công ty điện lực.')}`;
  const lam = doi.filter((d) => nhanDuoc(d, loai));
  const ranh = lam.filter((d) => d.viec === null && d.pha === 'ranh');
  if (ranh.length) {
    const d = ranh[0];
    return `${t(nhanNghe(d.nghe))}: ${d.so} ${t(donViNghe(d.nghe))} ${t('đang rảnh - sẽ tới ngay.')}`;
  }
  const d = lam[0];
  const s = ds.find((v) => v.ma === d.viec);
  const noi = s?.noi ? ` ${t('tại')} ${s.noi}` : '';
  const phut = uocCho(doi, ds, loai, bay);
  return `${t('Cả')} ${d.so} ${t(donViNghe(d.nghe))} ${t(nhanNghe(d.nghe)).toLowerCase()} ${t('đang sửa sự cố')}${noi}, ${t('ước chờ')} ~${phut ?? '?'} ${t('phút')}.`;
};

/** Lựa chọn trong modal khi tông cột. */
export type ChonSuCo = 'tho-dien' | 'dien-luc' | 'cong-an' | 'cho' | 'bo-di';
export const NHAN_CHON: Record<ChonSuCo, string> = {
  'tho-dien': 'Gọi thợ điện', 'dien-luc': 'Báo công ty điện lực', 'cong-an': 'Gọi Công an xã', cho: 'Chờ tại đây', 'bo-di': 'Bỏ đi',
};

/**
 * Hệ quả của một lựa chọn: có mở sự cố mới không (loại gì), có giữ người chơi đứng chờ không. "Báo công ty điện lực" luôn nhận
 * (đơn vị ngoài xã - không tốn nhân sự của xã) nhưng chờ lâu hơn. THUẦN.
 */
export const hieuQuaChon = (c: ChonSuCo): { moi: LoaiSuCo | null; cho: boolean; ngoaiXa: boolean } => {
  if (c === 'tho-dien') return { moi: 'cot-dien', cho: false, ngoaiXa: false };
  if (c === 'dien-luc') return { moi: 'cot-dien', cho: false, ngoaiXa: true };
  if (c === 'cong-an') return { moi: 'bao-tin', cho: false, ngoaiXa: false };
  if (c === 'cho') return { moi: null, cho: true, ngoaiXa: false };
  return { moi: null, cho: false, ngoaiXa: false };
};
/** Đơn vị ngoài xã (điện lực) chờ thêm bao nhiêu phút (giờ trò chơi) trước khi được điều phối. THUẦN. */
export const PHUT_NGOAI_XA = 20;
/** Mốc `sanSang` cho một sự cố báo lúc `bay`: ngoài xã thì cộng `PHUT_NGOAI_XA`. THUẦN. */
export const mocSanSang = (bay: number, ngoaiXa: boolean): number => bay + (ngoaiXa ? PHUT_NGOAI_XA / PHUT_MOI_GIAY : 0);

/**
 * BIỂN + ĐÈN CẢNH BÁO hai đầu đoạn: hai điểm cách sự cố `KHOANG_BIEN` m về hai phía dọc đường (hướng đường `fx, fz`), lệch sang
 * lề phải của từng chiều để không đứng giữa lòng đường. `huong` = góc quay y để mặt biển nhìn về phía xe tới. THUẦN.
 */
export const KHOANG_BIEN = 18;
export const bienCanhBao = (x: number, z: number, fx: number, fz: number, rong = 6): Array<{ x: number; z: number; huong: number }> => {
  const d = Math.hypot(fx, fz) || 1;
  const [ux, uz] = [fx / d, fz / d];
  const e = Math.max(0.6, rong / 2 - 0.6);
  // Bên phải của chiều (ux, uz) là (-uz, ux).
  return [
    { x: x - ux * KHOANG_BIEN - uz * e, z: z - uz * KHOANG_BIEN + ux * e, huong: Math.atan2(-ux, -uz) },
    { x: x + ux * KHOANG_BIEN + uz * e, z: z + uz * KHOANG_BIEN - ux * e, huong: Math.atan2(ux, uz) },
  ];
};

/** Đèn xoay của xe dịch vụ: hệ số sáng 0..1 nhấp theo `bay` (2,2 vòng / giây); đội đang `ranh` thì tắt. THUẦN. */
export const denXoay = (pha: PhaDoi, bay: number): number => (pha === 'ranh' ? 0 : 0.5 + 0.5 * Math.sin(bay * 2.2 * Math.PI * 2));
/** Còi: chỉ bật khi đang CHẠY tới việc gấp (ưu tiên <= 2). THUẦN. */
export const coiDichVu = (pha: PhaDoi, loai: LoaiSuCo | null): boolean => pha === 'toi' && loai !== null && UU_TIEN[loai] <= 2;

/**
 * TUẦN TRA (CSGT / Công an xã): xe chạy VÒNG liên tục - quãng `t` mét trên một vòng kín dài `dai` quay về 0 (không quay đầu như
 * `quangQuaLai` của xe thường: xe tuần tra đi vòng, không chạy ngược chiều). THUẦN.
 */
export const quangVongTuan = (t: number, dai: number): number => (dai <= 0 ? 0 : ((t % dai) + dai) % dai);
/** Nghề đi tuần tra liên tục (xe luôn chạy trong xã, nhận việc giữa đường). THUẦN. */
export const laTuanTra = (nghe: string): boolean => nghe === 'csgt' || nghe === 'cong-an-xa';
