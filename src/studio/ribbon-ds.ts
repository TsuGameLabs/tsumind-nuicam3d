/**
 * RIBBON CỦA WORLD EDITOR (kế hoạch E1, 26/10/2026) - danh sách THUẦN (không DOM): thẻ -> nhóm -> nút. Mỗi nút gọi đúng một việc
 * ĐÃ CÓ của studio: công cụ vẽ (`cc`), thư viện lọc nhóm (`nhom`), bảng phụ (`bang`), phím tắt sẵn có (`phim` - phát lại qua bộ xử
 * lý phím nên hành vi y như bấm phím), nút có sẵn (`nut` - bộ chọn CSS) hoặc lệnh riêng của ribbon (`lenh`). E2a thêm lật / co giãn /
 * mảng / căn / phân bố vào thẻ Sửa (lệnh `sua-*` áp lên phần chọn); E2b thêm nhóm Thành phần (`tp-*`, phím 1 / 2 / 3 CHỈ trong ngữ cảnh
 * `thanh-phan` = công cụ Chọn + đang chọn một hình - ngoài đó 1 / 2 / 3 vẫn là công cụ vẽ). Không đặt nút chết. Test: `src/loi/__tests__/ribbon-ds.test.ts`.
 */
export type MaThe = 'trang-chu' | 've' | 'sua' | 'dia-hinh' | 'doi-tuong' | 'do-dac' | 'xem' | 'xuat-ban' | 'cai-dat';
export type HanhDongRibbon =
  | { cc: string }
  | { nhom: 'thuc-vat' | 'phuong-tien' }
  | { bang: string }
  | { phim: string; ctrl?: boolean; shift?: boolean }
  | { nut: string }
  | { lenh: 'an-giao-dien' | 'thu-gon-trai' | 'dan' | LenhSua | LenhTP };
/** E2a: lệnh thẻ Sửa áp lên phần chọn (một hoặc nhiều đối tượng). */
export type LenhSua = 'sua-lat-dong-tay' | 'sua-lat-bac-nam' | 'sua-lat-duong' | 'sua-xoay-diem' | 'sua-day-mat' | 'sua-co-gian' | 'sua-mang'
  | 'sua-can-tay' | 'sua-can-dong' | 'sua-can-bac' | 'sua-can-nam' | 'sua-phan-bo-x' | 'sua-phan-bo-z';
/** E2b: lệnh nhóm Thành phần (chế độ đỉnh / cạnh / mặt của MỘT hình đang chọn). */
export type LenhTP = 'tp-dinh' | 'tp-canh' | 'tp-mat' | 'tp-chen' | 'tp-xoa';
/** Ngữ cảnh phím tắt: `thanh-phan` = công cụ Chọn + đang chọn một hình (phím ở đây được trùng phím chung). */
export type NguCanh = 'chung' | 'thanh-phan';

export interface NutRibbon {
  ma: string;
  nhan: string;
  the: MaThe;
  nhom: string;
  /** Mô tả trong tooltip (phím tắt ghép tự động từ `phimTat`). */
  mo: string;
  /** Phím tắt hiển thị (dạng gốc, trước khi người dùng đổi phím): `v`, `Ctrl+Z`... */
  phimTat?: string;
  lon?: boolean;
  lam: HanhDongRibbon;
  /** Ngữ cảnh của phím tắt (mặc định `chung`). */
  ngu?: NguCanh;
}

export const THE_RIBBON: ReadonlyArray<{ ma: MaThe; nhan: string }> = [
  { ma: 'trang-chu', nhan: 'Trang chủ' }, { ma: 've', nhan: 'Vẽ' }, { ma: 'sua', nhan: 'Sửa' }, { ma: 'dia-hinh', nhan: 'Địa hình' },
  { ma: 'doi-tuong', nhan: 'Đối tượng' }, { ma: 'do-dac', nhan: 'Đo đạc' }, { ma: 'xem', nhan: 'Xem' }, { ma: 'xuat-ban', nhan: 'Xuất bản' },
  { ma: 'cai-dat', nhan: 'Cài đặt' },
];

const n = (the: MaThe, nhom: string, ma: string, nhan: string, mo: string, lam: HanhDongRibbon, phimTat?: string, lon = false): NutRibbon =>
  ({ ma, nhan, the, nhom, mo, lam, phimTat, lon });
const tp = (ma: string, nhan: string, mo: string, lenh: LenhTP, phimTat?: string): NutRibbon => ({ ...n('sua', 'Thành phần', ma, nhan, mo, { lenh }, phimTat), ngu: 'thanh-phan' });

export const NUT_RIBBON: readonly NutRibbon[] = [
  // Trang chủ
  n('trang-chu', 'Chọn', 'chon', 'Chọn', 'Chọn / sửa đối tượng', { cc: 'chon' }, 'V', true),
  n('trang-chu', 'Bộ nhớ tạm', 'chep', 'Chép', 'Sao chép đối tượng đang chọn', { phim: 'c', ctrl: true }, 'Ctrl+C'),
  n('trang-chu', 'Bộ nhớ tạm', 'dan', 'Dán', 'Vào chế độ đặt: bóng mờ theo chuột, bấm để đặt, R xoay 90°, Esc thôi', { lenh: 'dan' }, 'Ctrl+V'),
  n('trang-chu', 'Bộ nhớ tạm', 'nhan-ban', 'Nhân bản', 'Nhân bản phần chọn (lệch 5 m)', { phim: 'd', ctrl: true }, 'Ctrl+D'),
  n('trang-chu', 'Lịch sử', 'hoan-tac', 'Hoàn tác', 'Hoàn tác', { phim: 'z', ctrl: true }, 'Ctrl+Z'),
  n('trang-chu', 'Lịch sử', 'lam-lai', 'Làm lại', 'Làm lại', { phim: 'z', ctrl: true, shift: true }, 'Ctrl+Shift+Z'),
  n('trang-chu', 'Tìm', 'tim', 'Tìm', 'Tìm địa danh, đường, tọa độ', { phim: 'f', ctrl: true }, 'Ctrl+F'),
  n('trang-chu', 'Xuất bản', 'xuat-ban-nhanh', 'Xuất bản', 'Gửi duyệt / xuất bản lên trò chơi', { phim: 's', ctrl: true }, 'Ctrl+S', true),
  // Vẽ
  n('ve', 'Cơ bản', 'diem', 'Điểm', 'Điểm - địa danh mới', { cc: 'diem' }, '1', true),
  n('ve', 'Cơ bản', 'duong', 'Đường', 'Đường mới', { cc: 'duong' }, '2', true),
  n('ve', 'Cơ bản', 'vung', 'Vùng', 'Vùng', { cc: 'vung' }, '3', true),
  n('ve', 'Công trình', 'nha', 'Nhà', 'Nhà mới', { cc: 'nha' }, '4', true),
  n('ve', 'Công trình', 'cong-trinh', 'Công trình', 'Công trình tham số: nhà nhiều tầng, cầu thang, đục sàn', { cc: 'cong-trinh' }, '9', true),
  n('ve', 'Hạ tầng', 'ha-tang', 'Hạ tầng', 'Cầu, cống, bờ, mương, sông, dây điện', { cc: 'ha-tang' }, '7', true),
  // Sửa
  n('sua', 'Biến đổi', 'di-chuyen', 'Di chuyển', 'Di chuyển đường / nhà / vùng đang chọn tới chỗ mới', { phim: 'm' }, 'M', true),
  n('sua', 'Biến đổi', 'tay-keo', 'Kéo', 'Tay cầm kéo (mô hình / khuôn viên đang chọn)', { phim: 'w' }, 'W'),
  n('sua', 'Biến đổi', 'tay-xoay', 'Xoay', 'Tay cầm xoay (mô hình / khuôn viên đang chọn)', { phim: 'e' }, 'E'),
  n('sua', 'Biến đổi', 'tay-co-gian', 'Co giãn', 'Tay cầm co giãn (mô hình / khuôn viên đang chọn)', { phim: 'r' }, 'R'),
  n('sua', 'Lật / co giãn', 'lat-dong-tay', 'Lật đông-tây', 'Lật phần chọn đổi đông <-> tây quanh tâm khung bao', { lenh: 'sua-lat-dong-tay' }),
  n('sua', 'Lật / co giãn', 'lat-bac-nam', 'Lật bắc-nam', 'Lật phần chọn đổi bắc <-> nam quanh tâm khung bao', { lenh: 'sua-lat-bac-nam' }),
  n('sua', 'Lật / co giãn', 'lat-duong', 'Lật theo đường', 'Lật phần chọn (hoặc đỉnh chọn) qua đường bấm HAI điểm trên bản đồ', { lenh: 'sua-lat-duong' }),
  n('sua', 'Lật / co giãn', 'xoay-diem', 'Xoay quanh điểm', 'Xoay phần chọn (hoặc đỉnh chọn) quanh điểm bấm trên bản đồ, góc ở khối Lật / co giãn', { lenh: 'sua-xoay-diem' }),
  n('sua', 'Mặt', 'day-mat', 'Đẩy mặt', 'Đẩy / lùi mặt bằng (cao) hoặc một mặt đứng của nhà mới, vùng, công trình tham số', { lenh: 'sua-day-mat' }),
  n('sua', 'Lật / co giãn', 'co-gian-hinh', 'Co giãn hình', 'Co giãn tọa độ phần chọn theo tỉ lệ, quanh tâm hoặc một góc (mở khối ở bảng trái)', { lenh: 'sua-co-gian' }),
  n('sua', 'Mảng', 'mang', 'Mảng', 'Mảng thẳng / vòng của đối tượng đang chọn (mở khối ở bảng trái)', { lenh: 'sua-mang' }),
  n('sua', 'Căn / phân bố', 'can-tay', 'Căn tây', 'Căn tâm các đối tượng chọn theo mép tây', { lenh: 'sua-can-tay' }),
  n('sua', 'Căn / phân bố', 'can-dong', 'Căn đông', 'Căn tâm các đối tượng chọn theo mép đông', { lenh: 'sua-can-dong' }),
  n('sua', 'Căn / phân bố', 'can-bac', 'Căn bắc', 'Căn tâm các đối tượng chọn theo mép bắc', { lenh: 'sua-can-bac' }),
  n('sua', 'Căn / phân bố', 'can-nam', 'Căn nam', 'Căn tâm các đối tượng chọn theo mép nam', { lenh: 'sua-can-nam' }),
  n('sua', 'Căn / phân bố', 'phan-bo-x', 'Phân bố đông-tây', 'Phân bố đều (từ 3 đối tượng) theo đông-tây', { lenh: 'sua-phan-bo-x' }),
  n('sua', 'Căn / phân bố', 'phan-bo-z', 'Phân bố bắc-nam', 'Phân bố đều (từ 3 đối tượng) theo bắc-nam', { lenh: 'sua-phan-bo-z' }),
  tp('tp-dinh', 'Đỉnh', 'Chế độ ĐỈNH của hình đang chọn: Shift + bấm / Shift + kéo khung chọn nhiều, kéo tay cầm để dời / xoay', 'tp-dinh', '1'),
  tp('tp-canh', 'Cạnh', 'Chế độ CẠNH: bấm chấm giữa cạnh để chọn (Shift: chọn thêm), biến đổi theo hai đầu cạnh', 'tp-canh', '2'),
  tp('tp-mat', 'Mặt', 'Chế độ MẶT (nhà / vùng): bấm trong hình chọn cả mặt bằng', 'tp-mat', '3'),
  tp('tp-chen', 'Chèn đỉnh', 'Chèn đỉnh giữa các cạnh chọn (chế độ Cạnh) hoặc giữa các đỉnh chọn liền nhau', 'tp-chen'),
  tp('tp-xoa', 'Xóa đỉnh chọn', 'Xóa các đỉnh chọn, giữ một hình (vòng >= 3, tuyến >= 2 đỉnh)', 'tp-xoa'),
  n('sua', 'Hình học', 'vuong-goc', 'Vuông góc', 'Làm vuông góc các góc của nhà / vùng đang chọn', { phim: 'q' }, 'Q'),
  n('sua', 'Hình học', 'bat-luoi', 'Bắt lưới', 'Bật / tắt bắt lưới (1 m, 15 độ, 0,1 lần)', { phim: 'x' }, 'X'),
  n('sua', 'Xóa', 'xoa', 'Xóa', 'Xóa đối tượng / đoạn / đỉnh đang chọn', { phim: 'Delete' }, 'Delete'),
  // Địa hình
  n('dia-hinh', 'Địa hình', 'dia-hinh', 'Bút địa hình', 'Nâng / hạ / san địa hình', { cc: 'dia-hinh' }, '6', true),
  n('dia-hinh', 'Thực vật', 'rai', 'Rải', 'Rải cây / đá theo nét cọ hoặc vùng', { cc: 'rai' }, '0', true),
  // Đối tượng
  n('doi-tuong', 'Thư viện', 'mo-hinh', 'Mô hình', 'Đặt mô hình 3D', { cc: 'mo-hinh' }, '5', true),
  n('doi-tuong', 'Thư viện', 'cay', 'Cây', 'Cây / thực vật (thư viện lọc sẵn)', { nhom: 'thuc-vat' }),
  n('doi-tuong', 'Thư viện', 'phuong-tien', 'Phương tiện', 'Phương tiện (thư viện lọc sẵn)', { nhom: 'phuong-tien' }),
  n('doi-tuong', 'Mặt đường', 'hu-hong', 'Hư hỏng', 'Ổ gà, sụt lún, sạt lở', { cc: 'hu-hong' }, '8', true),
  n('doi-tuong', 'Quản lý', 'outliner', 'Cây đối tượng', 'Cây đối tượng - Outliner', { bang: 'cay' }, 'O'),
  // Đo đạc
  n('do-dac', 'Đo', 'do', 'Đo', 'Đo khoảng cách, góc, diện tích, tiết diện', { cc: 'do' }, 'U', true),
  // Xem
  n('xem', 'Chế độ', 'che-do', '2D / 3D', 'Đổi 2D / 3D', { phim: 'd' }, 'D', true),
  n('xem', 'Chế độ', 'mat-dat', 'Mặt đất', 'Nhìn từ mặt đất tại tâm', { phim: 'g' }, 'G'),
  n('xem', 'Điều hướng', 'huong-bac', 'Hướng Bắc', 'Xoay về hướng Bắc', { phim: 'n' }, 'N'),
  n('xem', 'Điều hướng', 'bay-toi', 'Bay tới', 'Bay tới đối tượng đang chọn', { phim: 'f' }, 'F'),
  n('xem', 'Điều hướng', 'phong-to', 'Phóng to', 'Phóng to', { phim: '+' }, '+'),
  n('xem', 'Điều hướng', 'thu-nho', 'Thu nhỏ', 'Thu nhỏ', { phim: '-' }, '-'),
  n('xem', 'Bản đồ', 'nen', 'Nền', 'Nền bản đồ', { bang: 'nen' }, 'B'),
  n('xem', 'Bản đồ', 'lop', 'Lớp', 'Lớp dữ liệu', { bang: 'du-lieu' }, 'L'),
  n('xem', 'Bản đồ', 'goc-nhin', 'Góc nhìn', 'Góc nhìn đã lưu (Alt+1..9 bay tới)', { bang: 'goc-nhin' }, 'K'),
  n('xem', 'Giao diện', 'thu-gon-trai', 'Bảng trái', 'Thu gọn / mở bảng trái', { lenh: 'thu-gon-trai' }),
  n('xem', 'Giao diện', 'an-giao-dien', 'Ẩn giao diện', 'Ẩn mọi bảng, chỉ còn bản đồ (Esc hiện lại)', { lenh: 'an-giao-dien' }),
  // Xuất bản
  n('xuat-ban', 'Phát hành', 'xuat-ban', 'Xuất bản', 'Gửi duyệt / xuất bản lên trò chơi', { phim: 's', ctrl: true }, 'Ctrl+S', true),
  n('xuat-ban', 'Kiểm tra', 'thay-doi', 'Thay đổi', 'Danh sách thay đổi', { bang: 'thay-doi' }, 'C'),
  n('xuat-ban', 'Kiểm tra', 'van-de', 'Vấn đề', 'Vấn đề', { bang: 'van-de' }, 'I'),
  n('xuat-ban', 'Kiểm tra', 'lich-su', 'Lịch sử', 'Lịch sử thao tác', { bang: 'lich-su' }, 'H'),
  n('xuat-ban', 'Phiên bản', 'phien-ban', 'Phiên bản', 'Phiên bản đã xuất bản - so sánh, khôi phục', { bang: 'phien-ban' }),
  n('xuat-ban', 'Dữ liệu', 'nhap-xuat', 'Nhập / Xuất', 'Nhập GeoJSON / KML / GPX / Shapefile / DXF; xuất GeoJSON / DXF / GLB / PNG / PDF', { bang: 'nhap-xuat' }),
  // Cài đặt
  n('cai-dat', 'Bàn phím', 'phim', 'Phím tắt', 'Phím tắt - xem / đổi phím', { bang: 'phim' }, '?', true),
  n('cai-dat', 'Khác', 'khac', 'Khác', 'Đề xuất agent, câu hỏi', { bang: 'khac' }),
];

/** Chuỗi khóa so trùng phím tắt: `ctrl+shift+z`, `v`... */
export const khoaPhim = (h: HanhDongRibbon): string | null =>
  'phim' in h ? `${h.ctrl ? 'ctrl+' : ''}${h.shift ? 'shift+' : ''}${h.phim.toLowerCase()}` : null;

/** Tooltip: mô tả + phím tắt (đã đổi theo người dùng nếu có). `doiPhim` nhận phím gốc một ký tự, trả phím đang dùng. */
export const chuTooltip = (b: NutRibbon, doiPhim: (goc: string) => string = (g) => g): string => {
  if (!b.phimTat) return b.mo;
  const p = b.phimTat.length === 1 ? doiPhim(b.phimTat.toLowerCase()).toUpperCase() : b.phimTat;
  return `${b.mo} (${p})`;
};

/** Nút theo thẻ, giữ thứ tự nhóm xuất hiện lần đầu. */
export const nhomTheoThe = (the: MaThe, ds: readonly NutRibbon[] = NUT_RIBBON): Array<{ nhom: string; nut: NutRibbon[] }> => {
  const m = new Map<string, NutRibbon[]>();
  for (const b of ds) if (b.the === the) { const a = m.get(b.nhom); if (a) a.push(b); else m.set(b.nhom, [b]); }
  return [...m].map(([nhom, nut]) => ({ nhom, nut }));
};
