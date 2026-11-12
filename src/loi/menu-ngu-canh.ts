/**
 * MENU NGỮ CẢNH (U4, 11/11/2026 - kế hoạch 11/11 dòng U4) - phần THUẦN: CÂY MỤC theo trạng thái điều khiển, và phép đi lại bằng
 * phím mũi tên. Mở bằng chuột phải (PC, bấm MỘT lần - giữ + kéo vẫn xoay camera) hoặc chạm giữ 500 ms không dời (cảm ứng);
 * vị trí do `loi/lop-noi.ts kepLopNoi` kẹp trong khung nhìn như popover của U2.
 */
import type { TrangThaiDK } from './trang-thai-dieu-khien';

export interface MucMenu {
  readonly ma: string;
  readonly nhan: string;
  /** Mục con (danh sách xe) - mở sang phải bằng mũi tên. */
  readonly con?: readonly MucMenu[];
  /** Mờ, không bấm được (kèm lý do để nơi gọi hiện nhắc). */
  readonly tat?: boolean;
  readonly viSao?: string;
}

/** Thời gian chạm GIỮ (ms) để mở menu trên màn cảm ứng. */
export const GIU_MO_MENU = 500;

export interface TinhHinhMenu {
  readonly tt: TrangThaiDK;
  /** Danh sách phương tiện cho mục con. */
  readonly xe: readonly { readonly ma: string; readonly nhan: string }[];
  readonly dangTour: boolean;
  /** Có địa danh để tham quan tự động không. */
  readonly coTour: boolean;
}

/**
 * Cây mục theo trạng thái. Đang CHỜ XE / LÊN XE / CÁP TREO: trò chơi đang điều khiển nhân vật nên chỉ còn các mục không đụng tới
 * nhân vật (Chụp ảnh, Bản đồ, Cài đặt) - mọi mục đổi phương tiện / bay đều tắt.
 */
export const cayMenuNguCanh = (s: TinhHinhMenu): MucMenu[] => {
  const hoatCanh = s.tt === 'cho-xe' || s.tt === 'len-xe' || s.tt === 'cap-treo';
  const viSaoHoatCanh = 'Đang lên xe - xong rồi mới đổi được';
  const ds: MucMenu[] = [];
  ds.push({ ma: 'chon-xe', nhan: 'Chọn phương tiện', con: s.xe, tat: hoatCanh, viSao: hoatCanh ? viSaoHoatCanh : undefined });
  // Gọi taxi: một chiếc ô tô chạy tới chỗ người chơi (hoạt cảnh gọi xe) - lối nhanh cho mục hay dùng nhất.
  ds.push({ ma: 'goi-taxi', nhan: 'Gọi taxi tới đây', tat: hoatCanh || s.tt === 'lai', viSao: s.tt === 'lai' ? 'Đang trên xe' : hoatCanh ? viSaoHoatCanh : undefined });
  if (s.tt === 'bay') ds.push({ ma: 'di-bo', nhan: 'Đi bộ' });
  else if (s.tt === 'lai') ds.push({ ma: 'di-bo', nhan: 'Xuống xe, đi bộ' });
  else ds.push({ ma: 'bay', nhan: 'Bay tự do', tat: hoatCanh, viSao: hoatCanh ? viSaoHoatCanh : undefined });
  ds.push({ ma: 'chup-anh', nhan: 'Chụp ảnh' });
  if (s.coTour) ds.push({ ma: 'tour', nhan: s.dangTour ? 'Dừng tham quan' : 'Tham quan tự động', tat: hoatCanh, viSao: hoatCanh ? viSaoHoatCanh : undefined });
  ds.push({ ma: 'ban-do', nhan: 'Bản đồ' });
  ds.push({ ma: 'cai-dat', nhan: 'Cài đặt' });
  return ds;
};

/**
 * Chỉ số mục kế tiếp khi bấm mũi tên lên / xuống - BỎ QUA mục đang tắt, vòng lại đầu / cuối. `-1` khi chưa chọn gì (mũi tên xuống
 * chọn mục bấm được đầu tiên). Danh sách toàn mục tắt thì trả `-1`. THUẦN.
 */
export const buocChon = (ds: readonly MucMenu[], i: number, buoc: 1 | -1): number => {
  if (ds.length === 0) return -1;
  let j = i;
  for (let n = 0; n < ds.length; n += 1) {
    j = ((j + buoc) % ds.length + ds.length) % ds.length;
    if (!ds[j].tat) return j;
  }
  return -1;
};
