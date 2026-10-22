/**
 * CHỮ "ĐÃ TẢI / TỔNG" Ở GÓC DƯỚI PHẢI MÀN TẢI (kế hoạch G1, 22/10/2026): `12,4 MB / 21,7 MB` - dấu phẩy thập phân, một chữ số lẻ.
 * Tổng = byte biết trước lúc dựng (`__KICH_THUOC__`) + phần đếm thêm ngoài danh sách; không bao giờ hiện "đã tải > tổng" (tổng tự
 * nâng theo). Màn tải chỉ ghi DOM khi chuỗi đổi (bước 0,1 MB). THUẦN.
 */
export const MB = 1024 * 1024;

const motSoLe = (byte: number): string => (Math.floor((Math.max(0, byte) / MB) * 10) / 10).toFixed(1).replace('.', ',');

export const dinhDangMB = (daTai: number, tong: number): string => {
  const da = Math.max(0, daTai);
  const t = Math.max(da, tong, 0);
  // Làm tròn XUỐNG cả hai: số đã tải không nhảy lên trước khi đủ byte; tổng làm tròn LÊN để không bao giờ < số đã tải khi hiện.
  const chuTong = (Math.ceil((t / MB) * 10) / 10).toFixed(1).replace('.', ',');
  return `${motSoLe(da)} MB / ${chuTong} MB`;
};
