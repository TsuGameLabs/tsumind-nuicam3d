/**
 * VÉ CÁP TREO (CT1, 30/11/2026) - phần THUẦN của luồng mua vé ở ga.
 *
 * Trò chơi KHÔNG có ví tiền: vé là thông tin niêm yết (giá + thời điểm giá) do studio đặt ở trang Giá dịch vụ (ST8), người chơi
 * chọn loại vé rồi lên cabin. Mã mục dịch vụ là mã HỆ THỐNG của ST8 (`DICH_VU_GOC`) nên studio sửa giá là trò chơi đổi theo;
 * máy chủ không trả được thì dùng `goiDichVuGoc` (giá tham khảo trong mã).
 *
 * Luồng: ga chân núi -> "Một chiều" / "Khứ hồi"; ga trên núi -> "Cáp treo xuống núi", và nếu đang giữ lượt về của vé khứ hồi thì
 * thêm lựa chọn ĐI LƯỢT VỀ (không mất thêm tiền). Lượt về chỉ dùng được MỘT lần, ở ga trên núi.
 *
 * Mô-đun này nhập `gia-dich-vu` (lõi ST8) nên lớp trò chơi phải nạp nó bằng `import()` TRỄ - gói khởi động đang sát trần 300 kB.
 */
import { chuThoiDiemGia, dinhDangGia, giaCua, type GoiDichVu } from './gia-dich-vu';

export type LoaiVe = 'len-mot-chieu' | 'len-khu-hoi' | 'xuong' | 'luot-ve';
/** Vị trí ga người chơi đang đứng. */
export type ViTriGa = 'chan' | 'nui';

/** Mã mục Giá dịch vụ (ST8) của từng loại vé; `luot-ve` đã trả tiền ở vé khứ hồi nên không tra giá. */
export const MA_DICH_VU_VE: Record<Exclude<LoaiVe, 'luot-ve'>, string> = {
  'len-mot-chieu': 'cap-treo-len-mot-chieu',
  'len-khu-hoi': 'cap-treo-len-khu-hoi',
  xuong: 'cap-treo-xuong',
};

const NHAN_VE: Record<LoaiVe, string> = {
  'len-mot-chieu': 'Một chiều',
  'len-khu-hoi': 'Khứ hồi',
  xuong: 'Cáp treo xuống núi',
  'luot-ve': 'Đi lượt về (vé khứ hồi)',
};

export interface LuaChonVe {
  loai: LoaiVe;
  /** Mã mục Giá dịch vụ, null với lượt về của vé khứ hồi. */
  ma: string | null;
  /** Tên loại vé ('Một chiều') - lớp giao diện dịch rồi ghép với `giaChu`. */
  ten: string;
  /** Giá đã định dạng ('270.000đ'), rỗng khi chưa niêm yết; 'Đã thanh toán' với lượt về của vé khứ hồi. */
  giaChu: string;
  /** Chữ trên nút, tiếng Việt: 'Một chiều 270.000đ'. */
  nhan: string;
  /** null = chưa niêm yết giá (studio ẩn mục / chưa đặt giá) hoặc đã trả tiền ở lượt đi. */
  gia: number | null;
  /** Dòng ghi chú thời điểm giá (mục 2.2 kế hoạch) - rỗng khi không có giá để ghi. */
  chuGia: string;
  /** Vé này cho đi KHỨ HỒI (giữ lượt về cho ga trên núi). */
  khuHoi: boolean;
}

/**
 * Các lựa chọn hiện trong hộp thoại ở ga. `goi` = gói công khai `/api/gia-dich-vu` (hoặc `goiDichVuGoc` khi ngoại tuyến);
 * mục nào studio ẩn / chưa niêm yết thì vẫn hiện nút nhưng không có giá (người chơi vẫn đi được - đây là trò chơi, không thu tiền).
 * THUẦN.
 */
export const luaChonVe = (ga: ViTriGa, conLuotVe: boolean, goi: GoiDichVu | null): LuaChonVe[] => {
  const mot = (loai: Exclude<LoaiVe, 'luot-ve'>): LuaChonVe => {
    const ma = MA_DICH_VU_VE[loai];
    const m = giaCua(goi, ma);
    const giaChu = m && m.gia !== null ? dinhDangGia(m.gia) : '';
    return {
      loai, ma, gia: m?.gia ?? null, khuHoi: loai === 'len-khu-hoi', ten: NHAN_VE[loai], giaChu,
      nhan: giaChu ? `${NHAN_VE[loai]} ${giaChu}` : NHAN_VE[loai],
      chuGia: m ? chuThoiDiemGia(m) : '',
    };
  };
  if (ga === 'chan') return [mot('len-mot-chieu'), mot('len-khu-hoi')];
  const ds: LuaChonVe[] = [];
  if (conLuotVe) ds.push({ loai: 'luot-ve', ma: null, ten: NHAN_VE['luot-ve'], giaChu: 'Đã thanh toán', nhan: `${NHAN_VE['luot-ve']} - Đã thanh toán`, gia: null, chuGia: '', khuHoi: false });
  ds.push(mot('xuong'));
  return ds;
};

/** Còn giữ lượt về sau khi bắt đầu một chuyến bằng vé `loai` (`truoc` = đang giữ lượt về trước đó). THUẦN. */
export const conLuotVeSau = (loai: LoaiVe, truoc: boolean): boolean => (loai === 'len-khu-hoi' ? true : loai === 'luot-ve' ? false : truoc);
