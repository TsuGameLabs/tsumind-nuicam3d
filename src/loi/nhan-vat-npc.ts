/**
 * HỒ SƠ NPC TỪ SEED (đợt 4, Phase B5) - THUẦN. Người qua lại dùng CÙNG hệ hồ sơ v2 với người chơi: áo / quần / giày dép, hoa văn,
 * biểu cảm, khuôn mặt, đủ kiểu tóc theo giới. Tất định theo (điểm, thứ tự) - nạp lại trang thì vẫn đúng những người ấy.
 *
 * Khác hồ sơ ngẫu nhiên của người chơi (`ngauNhienNv`): phân bố trang phục theo `trangPhucTuDong` (tỉ lệ người thật ngoài đường), tông
 * da tự động, tóc màu tối là chủ yếu, mặt lệch ít (đám đông không ai "méo"), phần lớn mặc theo bộ.
 */
import { bam } from './cay';
import { MAU_AO, SO_TONG_DA_TU_DONG, muTuDong, trangPhucTuDong, type GioiTinh } from './nhan-vat';
import { CHI_NU, KENH_MAT, KEP_MAT, NHAN_AO, NHAN_GIAY, NHAN_HOA_VAN, NHAN_QUAN, TOC_THEO_GIOI, chuanHoaV2, monTheoGioi, type BieuCam, type HoSoV2 } from './nhan-vat-v2';

/** Biểu cảm hợp với người đi đường (không ai "tức giận" giữa phố). */
const BIEU_CAM_NPC: BieuCam[] = ['binh-thuong', 'binh-thuong', 'binh-thuong', 'vui-ve', 'vui-ve', 'thong-minh', 'cuon-hut'];

/** Bộ sinh số tất định cho người thứ `k` của điểm `i`. */
export const sinhSo = (i: number, k: number, hat0 = 40): (() => number) => { let n = hat0; return () => bam(i, k, n++); };

const chon = <T>(ds: readonly T[], x: number): T => ds[Math.min(ds.length - 1, Math.floor(x * ds.length))];

export const hoSoNpc = (i: number, k: number): HoSoV2 => {
  const r = sinhSo(i, k);
  const gioi: GioiTinh = r() < 0.5 ? 'nam' : 'nu';
  const bo = trangPhucTuDong(r());
  const doiSlot = r() < 0.45;
  return chuanHoaV2({
    gioiTinh: gioi, dang: chon(['gay', 'vua', 'vua', 'vua', 'dam'], r()), cao: (gioi === 'nu' ? 1.5 : 1.58) + r() * 0.2,
    da: Math.floor(r() * SO_TONG_DA_TU_DONG),
    toc: chon(TOC_THEO_GIOI[gioi], r()), mauToc: r() < 0.85 ? Math.floor(r() * 2) : 2 + Math.floor(r() * 2),
    trangPhuc: bo, mauAo: Math.floor(r() * MAU_AO.length), mu: muTuDong(bo, r()),
    ao: doiSlot ? chon(monTheoGioi(NHAN_AO, CHI_NU.ao, gioi), r()) : 'theo-bo',
    quan: doiSlot && r() < 0.6 ? chon(monTheoGioi(NHAN_QUAN, CHI_NU.quan, gioi), r()) : 'theo-bo',
    giay: r() < 0.5 ? 'theo-bo' : chon(monTheoGioi(NHAN_GIAY, CHI_NU.giay, gioi), r()),
    hoaVanAo: r() < 0.65 ? 'tron' : chon(Object.keys(NHAN_HOA_VAN), r()),
    hoaVanQuan: r() < 0.85 ? 'tron' : chon(Object.keys(NHAN_HOA_VAN), r()),
    mauQuan: Math.floor(r() * MAU_AO.length), mauGiay: Math.floor(r() * MAU_AO.length),
    bieuCam: chon(BIEU_CAM_NPC, r()),
    mat: Object.fromEntries(KENH_MAT.map((kn) => [kn, Math.round((r() * 2 - 1) * KEP_MAT[kn] * 0.4 * 100) / 100])),
  });
};

/** Ngân sách tam giác MỘT nhân vật thật theo mức đồ hoạ (kế hoạch B5). Mức Thấp không có người qua lại - trần áp cho người chơi. */
export const TRAN_TAM_GIAC_NV = { thap: 15000, vua: 25000, cao: 40000 } as const;
