/**
 * VÒNG LẶP BỀN (LO-0130, 01/01/2027) - một khung hình hỏng không được làm đứng trò chơi. Trước đây `vong` tự đặt lịch khung kế ở CUỐI
 * thân hàm: ngoại lệ ở giữa là không còn khung nào nữa, hình đứng mãi. Nay việc đặt lịch nằm ngoài thân khung và luôn chạy.
 * Lỗi liền `toiDa` khung thì gọi `khiHong` MỘT lần (hiện nút "Mở lại") nhưng vòng lặp vẫn chạy: lỗi có thể tự hết. THUẦN.
 */
export interface DauVaoVongBen {
  /** Chạy một khung. Trả `true` khi đã vẽ xong; khung bỏ qua (khóa khung hình, màn đen) không xóa bộ đếm lỗi. */
  motKhung: (bayGio: number) => boolean;
  datLich: (vong: (bayGio: number) => void) => void;
  khiLoi: (e: unknown) => void;
  khiHong: () => void;
  toiDa?: number;
}

export const taoVongBen = ({ motKhung, datLich, khiLoi, khiHong, toiDa = 30 }: DauVaoVongBen): ((bayGio: number) => void) => {
  let lienTiep = 0;
  let daBao = false;
  const vong = (bayGio: number): void => {
    try {
      if (motKhung(bayGio)) lienTiep = 0;
    } catch (e) {
      lienTiep += 1;
      khiLoi(e);
      if (lienTiep >= toiDa && !daBao) { daBao = true; khiHong(); }
    } finally {
      datLich(vong);
    }
  };
  return vong;
};
