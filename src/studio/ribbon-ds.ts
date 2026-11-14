/**
 * RIBBON CỦA WORLD EDITOR (kế hoạch E1, 26/10/2026; E1b kiểu Office 27/10) - danh sách THUẦN (không DOM): thẻ -> nhóm -> nút. Mỗi nút
 * gọi đúng một việc ĐÃ CÓ của studio: công cụ vẽ (`cc`), thư viện lọc nhóm (`nhom`), bảng phụ (`bang`), phím tắt sẵn có (`phim` - phát
 * lại qua bộ xử lý phím nên hành vi y như bấm phím), lệnh riêng của ribbon (`lenh`), công cụ vẽ kèm tùy chọn (`tuy`), bật / tắt lớp
 * (`lop`), mở khối ở bảng trái (`khoi`), tới ô nhập ở bảng trái (`truong`) hoặc trang khác (`lien`). E2a thêm lật / co giãn / mảng /
 * căn / phân bố vào thẻ Sửa; E2b thêm nhóm Thành phần (`tp-*`, phím 1 / 2 / 3 CHỈ trong ngữ cảnh `thanh-phan` = công cụ Chọn + đang
 * chọn một hình - ngoài đó 1 / 2 / 3 vẫn là công cụ vẽ).
 * E1b: nút có `trong` nằm trong MENU SỔ XUỐNG / NÚT TÁCH (`MENU_RIBBON`, nút tách: bấm thân = `macDinh`, bấm ▾ = menu); thẻ `tep` là
 * trang BACKSTAGE; THẺ NGỮ CẢNH (`ngu` của thẻ) chỉ hiện khi phần chọn hợp; `NHOM_RIBBON` cho độ ưu tiên thu gọn + nút mở hộp góc nhóm.
 * Không đặt nút chết. Test: `src/loi/__tests__/ribbon-ds.test.ts`.
 */
import { NHAN_HT, KIEU_HT } from '../loi/ha-tang-tuyen';
import { KIEU_VK, NHAN_VK } from '../loi/vach-ke-mat';

export type MaThe = 'tep' | 'trang-chu' | 've' | 'sua' | 'dia-hinh' | 'doi-tuong' | 'do-dac' | 'xem' | 'xuat-ban' | 'ng-nha' | 'ng-tp' | 'ng-mo-hinh';
/** Điều kiện hiện thẻ ngữ cảnh: chọn nhà mới / công trình tham số; công cụ Chọn + một hình; chọn mô hình / khuôn viên. */
export type KhiNgu = 'nha' | 'thanh-phan' | 'mo-hinh';
export type HanhDongRibbon =
  | { cc: string }
  | { bang: string }
  | { phim: string; ctrl?: boolean; shift?: boolean }
  | { nut: string }
  | { lenh: 'an-giao-dien' | 'thu-gon-trai' | 'dan' | 'dung-mo-hinh' | LenhSua | LenhTP }
  | { tuy: 'cap' | 'kieuHt' | 'kieuNha' | 'kieuVk'; gt: string }
  | { lop: string }
  | { khoi: string }
  | { truong: readonly string[] }
  | { lien: string };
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
  /** Khóa `BIEU_TUONG` (`bieu-tuong.ts`); mục menu không bắt buộc. */
  bieuTuong?: string;
  /** Mã menu / nút tách chứa nút này (`MENU_RIBBON`). */
  trong?: string;
}

/** Menu sổ xuống (`menu`) hoặc nút tách (`tach`: thân chạy `macDinh`, ▾ mở menu). Đứng ở chỗ nút đầu tiên của nó trong nhóm. */
export interface MenuRibbon {
  ma: string;
  nhan: string;
  the: MaThe;
  nhom: string;
  kieu: 'menu' | 'tach';
  mo: string;
  bieuTuong: string;
  lon?: boolean;
  macDinh?: string;
}

export const THE_RIBBON: ReadonlyArray<{ ma: MaThe; nhan: string; ngu?: KhiNgu }> = [
  { ma: 'tep', nhan: 'Tệp' },
  { ma: 'trang-chu', nhan: 'Trang chủ' }, { ma: 've', nhan: 'Vẽ' }, { ma: 'sua', nhan: 'Sửa' }, { ma: 'dia-hinh', nhan: 'Địa hình' },
  { ma: 'doi-tuong', nhan: 'Đối tượng' }, { ma: 'do-dac', nhan: 'Đo đạc' }, { ma: 'xem', nhan: 'Xem' }, { ma: 'xuat-ban', nhan: 'Xuất bản' },
  { ma: 'ng-nha', nhan: 'Định dạng nhà', ngu: 'nha' }, { ma: 'ng-tp', nhan: 'Thành phần', ngu: 'thanh-phan' }, { ma: 'ng-mo-hinh', nhan: 'Mô hình', ngu: 'mo-hinh' },
];

const n = (the: MaThe, nhom: string, ma: string, nhan: string, mo: string, lam: HanhDongRibbon, phimTat?: string, lon = false, bieuTuong?: string, trong?: string): NutRibbon =>
  ({ ma, nhan, the, nhom, mo, lam, phimTat, lon, bieuTuong, trong });
const tp = (ma: string, nhan: string, mo: string, lenh: LenhTP, phimTat: string | undefined, bt: string, trong?: string): NutRibbon =>
  ({ ...n('sua', 'Thành phần', ma, nhan, mo, { lenh }, phimTat, false, bt, trong), ngu: 'thanh-phan' });

/** Cấp đường hay vẽ (khớp `CapDuong` của `the-gioi-patch.ts`; test kiểm). */
const CAP_MENU: ReadonlyArray<[string, string]> = [
  ['primary', 'Quốc lộ / đường chính'], ['secondary', 'Đường tỉnh'], ['huong-lo', 'Hương lộ'], ['tertiary', 'Đường xã'], ['unclassified', 'Đường liên ấp'],
  ['residential', 'Đường trong khu dân cư'], ['service', 'Đường nội bộ / hẻm'], ['path', 'Lối đi bộ'],
];
/** Lớp bật / tắt nhanh ở menu Lớp (khớp khóa `lop` của `main.ts`; test kiểm). */
const LOP_MENU: ReadonlyArray<[string, string]> = [
  ['nha', 'Nhà'], ['duong', 'Đường'], ['moHinh', 'Mô hình đặt thêm'], ['vung', 'Vùng'], ['diaDanh', 'Địa danh'], ['donVi', 'Cơ quan, đơn vị'],
  ['net', 'Nét địa hình'], ['haTang', 'Hạ tầng + hư hỏng'], ['congTrinh', 'Công trình'], ['ranh', 'Ranh giới xã'], ['luoi', 'Lưới ô 256 m'],
];

export const MENU_RIBBON: readonly MenuRibbon[] = [
  { ma: 'm-dan', nhan: 'Dán', the: 'trang-chu', nhom: 'Bộ nhớ tạm', kieu: 'tach', mo: 'Dán (chế độ đặt) - ▾: nhân bản', bieuTuong: 'dan', lon: true, macDinh: 'dan' },
  { ma: 'm-duong', nhan: 'Đường', the: 've', nhom: 'Cơ bản', kieu: 'tach', mo: 'Đường mới - ▾: chọn cấp đường rồi vẽ', bieuTuong: 'duong', lon: true, macDinh: 'duong' },
  { ma: 'm-nha', nhan: 'Nhà', the: 've', nhom: 'Công trình', kieu: 'tach', mo: 'Nhà mới - ▾: nhà / chùa, đình', bieuTuong: 'nha', lon: true, macDinh: 'nha' },
  { ma: 'm-ha-tang', nhan: 'Hạ tầng', the: 've', nhom: 'Hạ tầng', kieu: 'tach', mo: 'Hạ tầng theo tuyến - ▾: chọn loại rồi vẽ', bieuTuong: 'ha-tang', lon: true, macDinh: 'ha-tang' },
  { ma: 'm-vach-ke', nhan: 'Vạch kẻ', the: 'doi-tuong', nhom: 'Mặt đường', kieu: 'tach', mo: 'Vạch kẻ mặt đường / bãi xe - ▾: chọn kiểu rồi kẻ', bieuTuong: 'vach-ke', lon: true, macDinh: 'vach-ke' },
  { ma: 'm-xoay', nhan: 'Xoay', the: 'sua', nhom: 'Biến đổi', kieu: 'menu', mo: 'Xoay quanh tâm (tay cầm) hoặc quanh điểm bấm', bieuTuong: 'xoay' },
  { ma: 'm-co-gian', nhan: 'Co giãn', the: 'sua', nhom: 'Biến đổi', kieu: 'tach', mo: 'Co giãn bằng tay cầm - ▾: co giãn hình theo tỉ lệ', bieuTuong: 'co-gian', macDinh: 'tay-co-gian' },
  { ma: 'm-lat', nhan: 'Lật', the: 'sua', nhom: 'Lật', kieu: 'tach', mo: 'Lật đông-tây - ▾: bắc-nam, theo đường', bieuTuong: 'lat', lon: true, macDinh: 'lat-dong-tay' },
  { ma: 'm-can', nhan: 'Căn', the: 'sua', nhom: 'Căn / phân bố', kieu: 'menu', mo: 'Căn tâm các đối tượng chọn theo một mép', bieuTuong: 'can' },
  { ma: 'm-phan-bo', nhan: 'Phân bố', the: 'sua', nhom: 'Căn / phân bố', kieu: 'menu', mo: 'Phân bố đều (từ 3 đối tượng)', bieuTuong: 'phan-bo' },
  { ma: 'm-tp', nhan: 'Thành phần', the: 'sua', nhom: 'Thành phần', kieu: 'menu', mo: 'Chế độ đỉnh / cạnh / mặt của MỘT hình đang chọn, chèn / xóa đỉnh', bieuTuong: 'thanh-phan', lon: true },
  { ma: 'm-lop', nhan: 'Lớp', the: 'xem', nhom: 'Bản đồ', kieu: 'tach', mo: 'Bảng Lớp dữ liệu - ▾: bật / tắt nhanh từng lớp', bieuTuong: 'lop', macDinh: 'lop' },
];

export const NUT_RIBBON: readonly NutRibbon[] = [
  // Tệp (Backstage)
  n('tep', 'Tệp', 'tep-nhap', 'Mở / Nhập', 'Nhập GeoJSON / KML / GPX / Shapefile / DXF vào bản nháp', { bang: 'nhap-xuat' }, undefined, true, 'nhap-xuat'),
  n('tep', 'Tệp', 'tep-xuat', 'Xuất', 'Xuất GeoJSON / DXF / GLB / PNG / PDF, đường bay camera', { bang: 'nhap-xuat' }, undefined, true, 'xuat-ban'),
  n('tep', 'Tệp', 'tep-xuat-ban', 'Xuất bản', 'Gửi duyệt / xuất bản lên trò chơi', { phim: 's', ctrl: true }, 'Ctrl+S', true, 'xuat-ban'),
  n('tep', 'Tệp', 'tep-phien-ban', 'Phiên bản', 'Phiên bản đã xuất bản - so sánh, khôi phục', { bang: 'phien-ban' }, undefined, true, 'phien-ban'),
  n('tep', 'Tệp', 'tep-lich-su', 'Lịch sử', 'Lịch sử thao tác', { bang: 'lich-su' }, 'H', true, 'lich-su'),
  n('tep', 'Tệp', 'phim', 'Phím tắt', 'Phím tắt - xem / đổi phím', { bang: 'phim' }, '?', true, 'phim'),
  n('tep', 'Tệp', 'khac', 'Công cụ khác', 'Đề xuất agent, câu hỏi', { bang: 'khac' }, undefined, true, 'khac'),
  n('tep', 'Tệp', 'tep-ranh-gioi', 'Ranh giới ấp', 'Vẽ / sửa / duyệt ranh giới 7 ấp, chia sẻ bản đồ (trang riêng)', { lien: '/ranh-gioi.html' }, undefined, true, 'ranh-gioi'),
  n('tep', 'Tệp', 'tep-quan-tri', 'Về Quản trị', 'Về trang quản trị studio', { lien: '/' }, undefined, true, 'quan-tri'),
  // Trang chủ
  n('trang-chu', 'Chọn', 'chon', 'Chọn', 'Chọn / sửa đối tượng', { cc: 'chon' }, 'V', true, 'chon'),
  n('trang-chu', 'Bộ nhớ tạm', 'dan', 'Dán', 'Vào chế độ đặt: bóng mờ theo chuột, bấm để đặt, R xoay 90°, Esc thôi', { lenh: 'dan' }, 'Ctrl+V', false, 'dan', 'm-dan'),
  n('trang-chu', 'Bộ nhớ tạm', 'nhan-ban', 'Nhân bản', 'Nhân bản phần chọn (lệch 5 m)', { phim: 'd', ctrl: true }, 'Ctrl+D', false, 'nhan-ban', 'm-dan'),
  n('trang-chu', 'Bộ nhớ tạm', 'chep', 'Chép', 'Sao chép đối tượng đang chọn', { phim: 'c', ctrl: true }, 'Ctrl+C', false, 'chep'),
  n('trang-chu', 'Lịch sử', 'hoan-tac', 'Hoàn tác', 'Hoàn tác', { phim: 'z', ctrl: true }, 'Ctrl+Z', false, 'hoan-tac'),
  n('trang-chu', 'Lịch sử', 'lam-lai', 'Làm lại', 'Làm lại', { phim: 'z', ctrl: true, shift: true }, 'Ctrl+Shift+Z', false, 'lam-lai'),
  n('trang-chu', 'Tìm', 'tim', 'Tìm', 'Tìm địa danh, đường, tọa độ', { phim: 'f', ctrl: true }, 'Ctrl+F', false, 'tim'),
  n('trang-chu', 'Xuất bản', 'xuat-ban-nhanh', 'Xuất bản', 'Gửi duyệt / xuất bản lên trò chơi', { phim: 's', ctrl: true }, 'Ctrl+S', true, 'xuat-ban'),
  // Vẽ
  n('ve', 'Cơ bản', 'diem', 'Điểm', 'Điểm - địa danh mới', { cc: 'diem' }, '1', true, 'diem'),
  n('ve', 'Cơ bản', 'duong', 'Đường', 'Đường mới', { cc: 'duong' }, '2', true, 'duong', 'm-duong'),
  ...CAP_MENU.map(([gt, nhan]) => n('ve', 'Cơ bản', `duong-${gt}`, nhan, `Vẽ đường mới cấp "${nhan}"`, { tuy: 'cap', gt }, undefined, false, undefined, 'm-duong')),
  n('ve', 'Cơ bản', 'vung', 'Vùng', 'Vùng', { cc: 'vung' }, '3', true, 'vung'),
  n('ve', 'Công trình', 'nha', 'Nhà', 'Nhà mới', { cc: 'nha' }, '4', true, 'nha', 'm-nha'),
  n('ve', 'Công trình', 'nha-chua', 'Chùa / đình', 'Vẽ chùa / đình (mái cong)', { tuy: 'kieuNha', gt: 'chua' }, undefined, false, undefined, 'm-nha'),
  n('ve', 'Công trình', 'cong-trinh', 'Công trình', 'Công trình tham số: nhà nhiều tầng, cầu thang, đục sàn', { cc: 'cong-trinh' }, '9', true, 'cong-trinh'),
  n('ve', 'Hạ tầng', 'ha-tang', 'Hạ tầng', 'Cầu, cống, bờ, mương, sông, dây điện', { cc: 'ha-tang' }, '7', true, 'ha-tang', 'm-ha-tang'),
  ...KIEU_HT.map((gt) => n('ve', 'Hạ tầng', `ht-${gt}`, NHAN_HT[gt], `Vẽ ${NHAN_HT[gt].toLowerCase()} theo tuyến`, { tuy: 'kieuHt', gt }, undefined, false, undefined, 'm-ha-tang')),
  // Sửa
  n('sua', 'Biến đổi', 'di-chuyen', 'Di chuyển', 'Di chuyển đường / nhà / vùng đang chọn tới chỗ mới', { phim: 'm' }, 'M', true, 'di-chuyen'),
  n('sua', 'Biến đổi', 'tay-keo', 'Kéo', 'Tay cầm kéo (mô hình / khuôn viên đang chọn)', { phim: 'w' }, 'W', false, 'tay-keo'),
  n('sua', 'Biến đổi', 'tay-xoay', 'Xoay quanh tâm', 'Tay cầm xoay (mô hình / khuôn viên đang chọn)', { phim: 'e' }, 'E', false, 'xoay', 'm-xoay'),
  n('sua', 'Biến đổi', 'xoay-diem', 'Xoay quanh điểm', 'Xoay phần chọn (hoặc đỉnh chọn) quanh điểm bấm trên bản đồ, góc ở khối Lật / co giãn', { lenh: 'sua-xoay-diem' }, undefined, false, 'bay-toi', 'm-xoay'),
  n('sua', 'Biến đổi', 'tay-co-gian', 'Co giãn (tay cầm)', 'Tay cầm co giãn (mô hình / khuôn viên đang chọn)', { phim: 'r' }, 'R', false, 'co-gian', 'm-co-gian'),
  n('sua', 'Biến đổi', 'co-gian-hinh', 'Co giãn hình', 'Co giãn tọa độ phần chọn theo tỉ lệ, quanh tâm hoặc một góc (mở khối ở bảng trái)', { lenh: 'sua-co-gian' }, undefined, false, 'co-gian', 'm-co-gian'),
  n('sua', 'Lật', 'lat-dong-tay', 'Lật đông-tây', 'Lật phần chọn đổi đông <-> tây quanh tâm khung bao', { lenh: 'sua-lat-dong-tay' }, undefined, false, 'lat', 'm-lat'),
  n('sua', 'Lật', 'lat-bac-nam', 'Lật bắc-nam', 'Lật phần chọn đổi bắc <-> nam quanh tâm khung bao', { lenh: 'sua-lat-bac-nam' }, undefined, false, 'lat', 'm-lat'),
  n('sua', 'Lật', 'lat-duong', 'Lật theo đường', 'Lật phần chọn (hoặc đỉnh chọn) qua đường bấm HAI điểm trên bản đồ', { lenh: 'sua-lat-duong' }, undefined, false, 'duong', 'm-lat'),
  n('sua', 'Mặt', 'day-mat', 'Đẩy mặt', 'Đẩy / lùi mặt bằng (cao) hoặc một mặt đứng của nhà mới, vùng, công trình tham số', { lenh: 'sua-day-mat' }, undefined, true, 'day-mat'),
  n('sua', 'Mảng', 'mang', 'Mảng', 'Mảng thẳng / vòng của đối tượng đang chọn (mở khối ở bảng trái)', { lenh: 'sua-mang' }, undefined, true, 'mang'),
  n('sua', 'Căn / phân bố', 'can-tay', 'Căn tây', 'Căn tâm các đối tượng chọn theo mép tây', { lenh: 'sua-can-tay' }, undefined, false, undefined, 'm-can'),
  n('sua', 'Căn / phân bố', 'can-dong', 'Căn đông', 'Căn tâm các đối tượng chọn theo mép đông', { lenh: 'sua-can-dong' }, undefined, false, undefined, 'm-can'),
  n('sua', 'Căn / phân bố', 'can-bac', 'Căn bắc', 'Căn tâm các đối tượng chọn theo mép bắc', { lenh: 'sua-can-bac' }, undefined, false, undefined, 'm-can'),
  n('sua', 'Căn / phân bố', 'can-nam', 'Căn nam', 'Căn tâm các đối tượng chọn theo mép nam', { lenh: 'sua-can-nam' }, undefined, false, undefined, 'm-can'),
  n('sua', 'Căn / phân bố', 'phan-bo-x', 'Phân bố đông-tây', 'Phân bố đều (từ 3 đối tượng) theo đông-tây', { lenh: 'sua-phan-bo-x' }, undefined, false, undefined, 'm-phan-bo'),
  n('sua', 'Căn / phân bố', 'phan-bo-z', 'Phân bố bắc-nam', 'Phân bố đều (từ 3 đối tượng) theo bắc-nam', { lenh: 'sua-phan-bo-z' }, undefined, false, undefined, 'm-phan-bo'),
  tp('tp-dinh', 'Đỉnh', 'Chế độ ĐỈNH của hình đang chọn: Shift + bấm / kéo khung chọn nhiều (Ctrl bỏ, Ctrl+A tất cả), kéo tay cầm để dời / xoay', 'tp-dinh', '1', 'dinh', 'm-tp'),
  tp('tp-canh', 'Cạnh', 'Chế độ CẠNH: bấm chấm giữa cạnh để chọn (Shift: chọn thêm), biến đổi theo hai đầu cạnh', 'tp-canh', '2', 'canh', 'm-tp'),
  tp('tp-mat', 'Mặt', 'Chế độ MẶT (nhà / vùng): bấm trong hình chọn cả mặt bằng', 'tp-mat', '3', 'mat-tp', 'm-tp'),
  tp('tp-chen', 'Chèn đỉnh', 'Chèn đỉnh giữa các cạnh chọn (chế độ Cạnh) hoặc giữa các đỉnh chọn liền nhau', 'tp-chen', undefined, 'chen-dinh', 'm-tp'),
  tp('tp-xoa', 'Xóa đỉnh chọn', 'Xóa các đỉnh chọn, giữ một hình (vòng >= 3, tuyến >= 2 đỉnh)', 'tp-xoa', undefined, 'xoa-dinh', 'm-tp'),
  n('sua', 'Hình học', 'vuong-goc', 'Vuông góc', 'Làm vuông góc các góc của nhà / vùng đang chọn', { phim: 'q' }, 'Q', false, 'vuong-goc'),
  n('sua', 'Hình học', 'bat-luoi', 'Bắt lưới', 'Bật / tắt bắt lưới (1 m, 15 độ, 0,1 lần)', { phim: 'x' }, 'X', false, 'bat-luoi'),
  n('sua', 'Xóa', 'xoa', 'Xóa', 'Xóa đối tượng / đoạn / đỉnh đang chọn', { phim: 'Delete' }, 'Delete', true, 'xoa'),
  // Địa hình
  n('dia-hinh', 'Địa hình', 'dia-hinh', 'Bút địa hình', 'Nâng / hạ / san địa hình', { cc: 'dia-hinh' }, '6', true, 'dia-hinh'),
  n('dia-hinh', 'Thực vật', 'rai', 'Rải', 'Rải cây / đá theo nét cọ hoặc vùng', { cc: 'rai' }, '0', true, 'rai'),
  // Đối tượng
  // ST1 (e): Cây / Phương tiện / ... là TAB trong modal "Đặt mô hình 3D" (không còn mục trùng ở ribbon).
  n('doi-tuong', 'Thư viện', 'mo-hinh', 'Mô hình', 'Đặt mô hình 3D - hộp chọn mẫu, tab theo nhóm (Nhà, Thực vật, Phương tiện...)', { cc: 'mo-hinh' }, '5', true, 'mo-hinh'),
  // ST11: trình dựng mô hình 3D (khối tham số, đẩy / kéo, khoét CSG, sơn PBR + mài mòn, dây LED) -> mục thư viện mới.
  n('doi-tuong', 'Thư viện', 'dung-mo-hinh', 'Dựng mô hình', 'Trình dựng mô hình 3D: khối tham số, đẩy / kéo mặt, khoét / giao, sơn PBR + mài mòn, dây LED nhiều màu, nhóm / tách -> lưu vào thư viện', { lenh: 'dung-mo-hinh' }, undefined, true, 'dung-mo-hinh'),
  // ST4: mặt bằng + vạch kẻ đặt tự do.
  n('doi-tuong', 'Mặt đường', 'mat-bang', 'Mặt bằng', 'Mặt bằng: bãi xe, sân, lối đi - nhựa, bê tông, gạch, đá, đất, cát, sỏi, cỏ nhân tạo; bó vỉa, độ dốc', { cc: 'mat-bang' }, undefined, true, 'mat-bang'),
  n('doi-tuong', 'Mặt đường', 'vach-ke', 'Vạch kẻ', 'Vạch kẻ: nét, ô đỗ xe, mũi tên, vạch người đi bộ, chữ, đảo giao thông', { cc: 'vach-ke' }, undefined, true, 'vach-ke', 'm-vach-ke'),
  ...KIEU_VK.map((gt) => n('doi-tuong', 'Mặt đường', `vk-${gt}`, NHAN_VK[gt], `Kẻ ${NHAN_VK[gt].toLowerCase()}`, { tuy: 'kieuVk', gt }, undefined, false, undefined, 'm-vach-ke')),
  // ST5: cầu thang, nền móng, rải thảm cỏ.
  n('doi-tuong', 'Kết cấu', 'cau-thang', 'Cầu thang', 'Cầu thang theo tuyến: mỗi đoạn có độ cao bậc / chiều sâu bậc / chiếu nghỉ riêng, lan can', { cc: 'cau-thang' }, undefined, true, 'cau-thang'),
  n('doi-tuong', 'Kết cấu', 'nen-mong', 'Nền móng', 'Nền móng + sàn: tường gạch / đá hộc / bê tông hoặc cột chống; sàn gạch men, xi măng, gỗ ván...', { cc: 'nen-mong' }, undefined, true, 'nen-mong'),
  n('doi-tuong', 'Kết cấu', 'co-rai', 'Rải cỏ', 'Cọ rải thảm cỏ: bán kính + mật độ, bám mặt đất, né nhà / đường / mô hình', { cc: 'co-rai' }, undefined, true, 'co-rai'),
  n('doi-tuong', 'Mặt đường', 'hu-hong', 'Hư hỏng', 'Ổ gà, sụt lún, sạt lở', { cc: 'hu-hong' }, '8', true, 'hu-hong'),
  n('doi-tuong', 'Quản lý', 'outliner', 'Cây đối tượng', 'Cây đối tượng - Outliner', { bang: 'cay' }, 'O', true, 'cay-dt'),
  // Đo đạc
  n('do-dac', 'Đo', 'do', 'Đo', 'Đo khoảng cách, góc, diện tích, tiết diện', { cc: 'do' }, 'U', true, 'do'),
  // Xem
  n('xem', 'Chế độ', 'che-do', '2D / 3D', 'Đổi 2D / 3D', { phim: 'd' }, 'D', true, 'che-do'),
  n('xem', 'Chế độ', 'mat-dat', 'Mặt đất', 'Nhìn từ mặt đất tại tâm', { phim: 'g' }, 'G', false, 'mat-dat'),
  n('xem', 'Điều hướng', 'huong-bac', 'Hướng Bắc', 'Xoay về hướng Bắc', { phim: 'n' }, 'N', false, 'bac'),
  n('xem', 'Điều hướng', 'bay-toi', 'Bay tới', 'Bay tới đối tượng đang chọn', { phim: 'f' }, 'F', false, 'bay-toi'),
  n('xem', 'Điều hướng', 'phong-to', 'Phóng to', 'Phóng to', { phim: '+' }, '+', false, 'phong-to'),
  n('xem', 'Điều hướng', 'thu-nho', 'Thu nhỏ', 'Thu nhỏ', { phim: '-' }, '-', false, 'thu-nho'),
  n('xem', 'Bản đồ', 'nen', 'Nền', 'Nền bản đồ', { bang: 'nen' }, 'B', false, 'nen'),
  n('xem', 'Bản đồ', 'lop', 'Lớp', 'Lớp dữ liệu (độ mờ, khóa, bắt điểm)', { bang: 'du-lieu' }, 'L', false, 'lop', 'm-lop'),
  ...LOP_MENU.map(([k, nhan]) => n('xem', 'Bản đồ', `lop-${k}`, nhan, `Bật / tắt lớp ${nhan.toLowerCase()}`, { lop: k }, undefined, false, undefined, 'm-lop')),
  n('xem', 'Bản đồ', 'goc-nhin', 'Góc nhìn', 'Góc nhìn đã lưu (Alt+1..9 bay tới)', { bang: 'goc-nhin' }, 'K', false, 'goc-nhin'),
  n('xem', 'Giao diện', 'thu-gon-trai', 'Thuộc tính', 'Thu gọn / mở bảng thuộc tính (bên phải)', { lenh: 'thu-gon-trai' }, undefined, false, 'bang-trai'),
  n('xem', 'Giao diện', 'an-giao-dien', 'Ẩn giao diện', 'Ẩn mọi bảng, chỉ còn bản đồ (Esc hiện lại)', { lenh: 'an-giao-dien' }, undefined, false, 'an-giao-dien'),
  // Xuất bản
  n('xuat-ban', 'Phát hành', 'xuat-ban', 'Xuất bản', 'Gửi duyệt / xuất bản lên trò chơi', { phim: 's', ctrl: true }, 'Ctrl+S', true, 'xuat-ban'),
  n('xuat-ban', 'Kiểm tra', 'thay-doi', 'Thay đổi', 'Danh sách thay đổi', { bang: 'thay-doi' }, 'C', false, 'thay-doi'),
  n('xuat-ban', 'Kiểm tra', 'van-de', 'Vấn đề', 'Vấn đề', { bang: 'van-de' }, 'I', false, 'van-de'),
  n('xuat-ban', 'Kiểm tra', 'lich-su', 'Lịch sử', 'Lịch sử thao tác', { bang: 'lich-su' }, 'H', false, 'lich-su'),
  n('xuat-ban', 'Phiên bản', 'phien-ban', 'Phiên bản', 'Phiên bản đã xuất bản - so sánh, khôi phục', { bang: 'phien-ban' }, undefined, true, 'phien-ban'),
  n('xuat-ban', 'Dữ liệu', 'nhap-xuat', 'Nhập / Xuất', 'Nhập GeoJSON / KML / GPX / Shapefile / DXF; xuất GeoJSON / DXF / GLB / PNG / PDF', { bang: 'nhap-xuat' }, undefined, true, 'nhap-xuat'),
  // THẺ NGỮ CẢNH - bản sao lối tắt của lệnh có sẵn (cùng `lam`), cộng tới ô Tầng / Mái ở bảng trái.
  n('ng-nha', 'Mặt', 'ng-nha-day-mat', 'Đẩy mặt', 'Đẩy / lùi mặt bằng hoặc một mặt đứng', { lenh: 'sua-day-mat' }, undefined, true, 'day-mat'),
  n('ng-nha', 'Kích thước', 'ng-nha-tang', 'Tầng', 'Tới ô tầng / chiều cao ở bảng trái', { truong: ['Tầng', 'Số tầng', 'Chiều cao'] }, undefined, true, 'tang'),
  n('ng-nha', 'Kích thước', 'ng-nha-mai', 'Mái', 'Tới ô kiểu mái ở bảng trái (công trình tham số)', { truong: ['Mái', 'Kiểu mái'] }, undefined, true, 'mai'),
  n('ng-nha', 'Hình', 'ng-nha-vuong-goc', 'Vuông góc', 'Làm vuông góc các góc của nhà đang chọn', { phim: 'q' }, 'Q', true, 'vuong-goc'),
  n('ng-tp', 'Chế độ', 'ng-tp-dinh', 'Đỉnh', 'Chế độ ĐỈNH (1)', { lenh: 'tp-dinh' }, undefined, true, 'dinh'),
  n('ng-tp', 'Chế độ', 'ng-tp-canh', 'Cạnh', 'Chế độ CẠNH (2)', { lenh: 'tp-canh' }, undefined, true, 'canh'),
  n('ng-tp', 'Chế độ', 'ng-tp-mat', 'Mặt', 'Chế độ MẶT (3) - nhà / vùng', { lenh: 'tp-mat' }, undefined, true, 'mat-tp'),
  n('ng-tp', 'Đỉnh', 'ng-tp-chen', 'Chèn đỉnh', 'Chèn đỉnh giữa các cạnh / đỉnh chọn', { lenh: 'tp-chen' }, undefined, false, 'chen-dinh'),
  n('ng-tp', 'Đỉnh', 'ng-tp-xoa', 'Xóa đỉnh chọn', 'Xóa các đỉnh chọn', { lenh: 'tp-xoa' }, undefined, false, 'xoa-dinh'),
  n('ng-mo-hinh', 'Biến đổi', 'ng-mh-keo', 'Dời', 'Tay cầm dời', { phim: 'w' }, 'W', true, 'tay-keo'),
  n('ng-mo-hinh', 'Biến đổi', 'ng-mh-xoay', 'Xoay', 'Tay cầm xoay', { phim: 'e' }, 'E', true, 'xoay'),
  n('ng-mo-hinh', 'Biến đổi', 'ng-mh-co-gian', 'Co giãn', 'Tay cầm co giãn', { phim: 'r' }, 'R', true, 'co-gian'),
  n('ng-mo-hinh', 'Xem', 'ng-mh-bay-toi', 'Bay tới', 'Bay tới mô hình đang chọn', { phim: 'f' }, 'F', true, 'bay-toi'),
];

/** Nhóm: độ ưu tiên giữ nguyên khi thiếu chỗ (lớn = thu gọn SAU; mặc định 5) + nút mở hộp góc nhóm (↘). Khóa `the/nhom`. */
export const NHOM_RIBBON: Readonly<Record<string, { uuTien?: number; hop?: HanhDongRibbon }>> = {
  'trang-chu/Chọn': { uuTien: 9 }, 'trang-chu/Bộ nhớ tạm': { uuTien: 8 }, 'trang-chu/Xuất bản': { uuTien: 9 },
  've/Cơ bản': { uuTien: 9 }, 've/Công trình': { uuTien: 8 },
  'sua/Biến đổi': { uuTien: 9, hop: { khoi: 'bien-doi' } }, 'sua/Lật': { uuTien: 7, hop: { khoi: 'bien-doi' } }, 'sua/Mặt': { uuTien: 6, hop: { khoi: 'day-mat' } },
  'sua/Mảng': { uuTien: 4, hop: { khoi: 'mang' } }, 'sua/Căn / phân bố': { uuTien: 3 }, 'sua/Thành phần': { uuTien: 6, hop: { khoi: 'thanh-phan' } },
  'sua/Hình học': { uuTien: 4 }, 'sua/Xóa': { uuTien: 8 },
  'doi-tuong/Thư viện': { uuTien: 9 }, 'xem/Chế độ': { uuTien: 8 }, 'xem/Bản đồ': { uuTien: 7, hop: { bang: 'du-lieu' } }, 'xem/Giao diện': { uuTien: 3 },
  'xuat-ban/Phát hành': { uuTien: 9 }, 'xuat-ban/Kiểm tra': { uuTien: 7, hop: { bang: 'van-de' } },
  'ng-tp/Chế độ': { uuTien: 9, hop: { khoi: 'thanh-phan' } }, 'ng-nha/Mặt': { uuTien: 9, hop: { khoi: 'day-mat' } },
};

/** Lệnh ghim được lên THANH TRUY CẬP NHANH (mặc định: Hoàn tác, Làm lại - hai nút có sẵn của trang). */
export const NUT_NHANH: readonly string[] = ['xuat-ban-nhanh', 'chon', 'dan', 'chep', 'tim', 'che-do', 'do', 'bat-luoi', 'xoa', 'nen', 'lop', 'phim'];

/** Chuỗi khóa so trùng phím tắt: `ctrl+shift+z`, `v`... */
export const khoaPhim = (h: HanhDongRibbon): string | null =>
  'phim' in h ? `${h.ctrl ? 'ctrl+' : ''}${h.shift ? 'shift+' : ''}${h.phim.toLowerCase()}` : null;

/** Phím hiển thị theo phím đang dùng (`doiPhim` nhận phím gốc một ký tự, trả phím đang dùng). */
export const phimHien = (b: NutRibbon, doiPhim: (goc: string) => string = (g) => g): string | null =>
  !b.phimTat ? null : b.phimTat.length === 1 ? doiPhim(b.phimTat.toLowerCase()).toUpperCase() : b.phimTat;

/** Tooltip: mô tả + phím tắt (đã đổi theo người dùng nếu có). */
export const chuTooltip = (b: NutRibbon, doiPhim: (goc: string) => string = (g) => g): string => {
  const p = phimHien(b, doiPhim);
  return p ? `${b.mo} (${p})` : b.mo;
};

/** Phần tử của một nhóm theo thứ tự: nút trần hoặc menu (đứng ở chỗ nút đầu tiên của nó). */
export type PhanTuNhom = { nut: NutRibbon } | { menu: MenuRibbon; muc: NutRibbon[] };

/** Nút theo thẻ, giữ thứ tự nhóm xuất hiện lần đầu. */
export const nhomTheoThe = (the: MaThe, ds: readonly NutRibbon[] = NUT_RIBBON): Array<{ nhom: string; nut: NutRibbon[] }> => {
  const m = new Map<string, NutRibbon[]>();
  for (const b of ds) if (b.the === the) { const a = m.get(b.nhom); if (a) a.push(b); else m.set(b.nhom, [b]); }
  return [...m].map(([nhom, nut]) => ({ nhom, nut }));
};

/** Điều khiển của từng nhóm sau khi gom nút vào menu / nút tách. */
export const dieuKhienNhom = (nut: readonly NutRibbon[], menu: readonly MenuRibbon[] = MENU_RIBBON): PhanTuNhom[] => {
  const ra: PhanTuNhom[] = [];
  const daCo = new Map<string, NutRibbon[]>();
  for (const b of nut) {
    if (!b.trong) { ra.push({ nut: b }); continue; }
    const a = daCo.get(b.trong);
    if (a) { a.push(b); continue; }
    const m = menu.find((x) => x.ma === b.trong);
    if (!m) { ra.push({ nut: b }); continue; }
    const muc = [b];
    daCo.set(b.trong, muc);
    ra.push({ menu: m, muc });
  }
  return ra;
};

const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();

/** TÌM LỆNH (Alt+Q): theo nhãn > đầu từ > chứa > mô tả, không dấu; nút thẻ ngữ cảnh bỏ trừ khi `coThe(the)`. */
export const timLenh = (q: string, coThe: (the: MaThe) => boolean = () => true, ds: readonly NutRibbon[] = NUT_RIBBON, toiDa = 8): NutRibbon[] => {
  const t = boDau(q).trim();
  if (!t) return [];
  const diem = (b: NutRibbon): number => {
    const nh = boDau(b.nhan);
    if (nh.startsWith(t)) return 4;
    if (nh.split(/[\s/-]+/).some((w) => w.startsWith(t))) return 3;
    if (nh.includes(t)) return 2;
    return boDau(`${b.mo} ${b.nhom}`).includes(t) ? 1 : 0;
  };
  return ds.map((b, i) => ({ b, d: coThe(b.the) ? diem(b) : 0, i })).filter((x) => x.d > 0).sort((a, b) => b.d - a.d || a.i - b.i).slice(0, toiDa).map((x) => x.b);
};
