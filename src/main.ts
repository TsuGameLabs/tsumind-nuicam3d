/**
 * VÒNG LẶP CHÍNH của trang tham quan (Giai đoạn 1): nạp dữ liệu -> khoét lòng hồ -> dựng cảnh + vật lý -> điều khiển nhân
 * vật trên địa hình thật của xã, trong viền ranh giới; địa danh có bảng thông tin và dịch chuyển nhanh; bản đồ nhỏ.
 * `window.__do` giữ số đo mỗi giây (khung hình, tam giác, vị trí) cho phép thử tự động và báo cáo hiệu năng.
 */
import * as THREE from 'three';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from './loi/dia-hinh';
import { kcToiRanh, tamXa, trongVungChoi, trongXa, vungRanh, type RanhGioi } from './loi/ranh-gioi';
import { muiTenDinhVi } from './loi/mui-ten-dinh-vi';
import { khoangHo, mucVaCham, taoLuoiVatCan } from './loi/ne-vat-can';
import { dungMuiTenDinhVi } from './the-gioi/mui-ten-dinh-vi';
import { taoChieuRaDa } from './the-gioi/chieu-ra-da';
import { dungDichDen } from './the-gioi/dich-den';
import { taoTimDuong, KICH_LUOI } from './loi/tim-duong';
import { buocBayToi, buocTheoDuong, datLaiTheoDuong, laBam, nenHuy, taoTheoDuong, xoayTheoHuong } from './loi/bam-de-di';
import { trenKhong as dangTrenKhong } from './loi/vong-ra-da';
import { HO_BAY_CAT_CANH, HO_BAY_MIN, banKinhVongDap, buocSanBay, kepChanBay, muiTenRia } from './loi/dap-dat';
import { choTha, coChuCanhBao, kepVaoXa, mucVienTai, type MucVien } from './loi/cho-tha';
import { khoetLongHo, taoLopNuoc, type Ho } from './loi/nuoc';
import { NHAN_LOAI, diemXuatPhat, poiGanNhat, type Poi } from './loi/poi';
import { choDungToa, trongVong } from './loi/gan-toa';
import { chonDiemVao, diemMacDinh, docViTri, luuViTri, timTruSo } from './loi/vi-tri';
import { taoVatLy } from './loi/vat-ly';
import { HE_SO_TOC_MAT } from './loi/loai-mat';
import { dungDaiPhanCach } from './loi/dai-phan-cach';
import { boKhung, cheDoPin, giamHieuUngMacDinh, mucSauDoDau, nenTaiNgam, nenToanManHinh, phanHang } from './loi/thiet-bi';
import { nguoiDuocNhin } from './loi/npc-tat-dinh';
import { heSoTocSauVa, kieuDo, loaiCuaMa } from './loi/pha-huy';
import { CHO_TRA_LOI, aiChoXin, laXe, ptDiCung, viTriGhe, xuLyXin } from './loi/di-cung';
import { KHOA_TEN_TREN_KHONG, NHAN_MUC, THAM_SO, doanMuc, giaoDienNhe, hienCotDiaDanh, hopLe, mucBatDau, nhoMucMay, tamNhanTrenKhong, taoBoThichUng, tiLeDiemAnhThat, type LuaChon, type MucDoHoa, type ThayDoi } from './loi/chat-luong';
import { datHeSoLod, dungCanh, dungDiaHinh, dungMatNuoc, dungRanhGioi, napAnhVeTinh, taoBoLayMau } from './the-gioi/canh';
import { dungCay } from './the-gioi/cay';
import { dungDuong, dungNha, type Duong, type Nha } from './the-gioi/duong-nha';
import { doRung, type LoaiCay } from './loi/cay';
import { taoAmThanh } from './am-thanh/co-ban';
import { buocMet, taoAmThanh2 } from './am-thanh/mo-rong';
import { noiDungTroChoi, thongTinDonVi, tuMayChu } from './loi/dia-danh-may-chu';
import { dungDiaDanh } from './the-gioi/dia-danh';
import { datNutBieuTuong, ganHoatAnhNut, svgBieuTuong } from './giao-dien/bieu-tuong';
import { dungNhanVat, dungOTo, dungXe, type NhanVat } from './the-gioi/nhan-vat';
import { CAC_LOAI_XE, NHAN_PT, THU_TU_PT, coBanDap, hieuLuc, keTiep, laHaiBanh, mauXeNguoiChoi, type LoaiXe, type PhuongTien } from './loi/phuong-tien';
import { dongXe, xoayTheoVoLang, type MocXe } from './the-gioi/mo-hinh-xe';
import { taoTour, xepTuyen, type Tour } from './loi/tour';
import { NHAN_THOI_TIET, taoThoiTiet, type ThoiTiet } from './the-gioi/thoi-tiet';
import { taoMayThap } from './the-gioi/may-thap';
import { dungNguoiQuaLai, type LopNguoi } from './the-gioi/nguoi-qua-lai';
import { luoiTuMoHinh } from './the-gioi/va-cham';
import type { NhanVatThat } from './the-gioi/mo-hinh';
import { DAI_MOT_LUOT, canMuBaoHiem, trangThaiNv, type TrangThaiNv } from './loi/nhan-vat-that';
import { dungThamCo } from './the-gioi/tham-co';
import { dungXeCo } from './the-gioi/xe-co';
import { NGAN_SACH_NGUOI } from './loi/dam-dong';
import { CAC_MAU_CONG_TRINH, banKinh, datCongTrinh, diemMatBang, trongKhuonVien, truocCong, viTriBangCong, type MauCongTrinh } from './loi/cong-trinh';
import { dungCongTrinh } from './the-gioi/cong-trinh';
import { vatChan, type VatCan } from './loi/giao-thong';
import { coMenuMo, taoMenu } from './giao-dien/menu';
import { nangCapMoiOChon } from './giao-dien/o-chon';
import { ganCuonKhiXoay } from './giao-dien/cuon-xoay';
import { batGiuManHinh } from './giao-dien/toan-man-hinh';
import { ganBenDiDong } from './giao-dien/ben-di-dong';
import { dungBongCham } from './the-gioi/bong-cham';
import { LOP_XE_MINH } from './loi/anh-sang';
import { KICH_XE } from './loi/phuong-tien';
import { HE_SO_TANG_TOC, batGiuToc, doiGiuToc, kmh as sangKmh, thoiGiuToc, tranTheoBien } from './loi/toc-do';
import { TOC_DO_MAC_DINH } from './loi/vi-pham';
import { NHAN_DEN, THONG_SO_DEN, batDauGoi, dangPhanh, denKeTiep, docCheDoDen, giayLen, huongToiCua, phaLen, trangThaiDen, tuTheChan, viTriGoi, type CheDoDen, type GoiXe, type TuTheLen } from './loi/goi-xe';
import { dungKhuDanCu } from './the-gioi/khu-dan-cu';
import { CAC_MAU_NHA, gocNha, laDatXayDung, locNhaChong, sinhNhaVenDuong, type KichNha, type MauNha } from './loi/khu-dan-cu';
import { docTai } from './loi/dia-hinh';
import { taoBauTroi } from './the-gioi/troi';
import {
  MAC_DINH, TEN_MAU_AO, TEN_MAU_DA, TEN_MAU_TOC, NHAN_CHE_MAT, NHAN_DANG, NHAN_GIOI_TINH, NHAN_MU, NHAN_TOC, NHAN_TRANG_PHUC, chuanHoa, docNhanVat, luuNhanVat,
  type CauHinhNhanVat, type GioiTinh, type KieuToc,
} from './loi/nhan-vat';
import { anhSangLuc, buocGio, chuGio, docCheDoGio, gioThietBi, gioTuUrl, laGioBatDenXe, luuCheDoGio, type CheDoGio } from './loi/thoi-gian';
import { taoManTai, tongCanTai } from './giao-dien/man-tai';
import { chumHaiNgon, taoBanDoNho } from './giao-dien/ban-do-nho';
import { gioBuoi, chuToaDo, docToaDo, sangLonLat } from './loi/toa-do';
import { datDaiChuAnh } from './loi/anh-chup';
import { ganDieuKhien } from './dieu-khien/dieu-khien';
import { ganTheTab } from './giao-dien/the-tab';
import {
  CHI_NU, KENH_MAT, KEP_MAT, MAC_DINH_V2, MAT_GOC, NHAN_AO, NHAN_BIEU_CAM, NHAN_GIAY, NHAN_HOA_VAN, NHAN_KENH_MAT, NHAN_QUAN, TOC_THEO_GIOI, chuanHoaV2, docHoSo, docMaChiaSe, luuHoSo,
  maChiaSe, monTheoGioi, slotKhoa, type BieuCam, type HoSoV2, type KenhMat,
} from './loi/nhan-vat-v2';
import { BONG_MAC_DINH, GIAY_BONG_TOI_THIEU, KHOA_BONG, KHOA_GIAY_BONG, KIEU_BONG, MAU_BONG, NHAN_KIEU_BONG, docBong, docGiayBong, hinhBong, maBong, thoiGianBong, type DangBong } from './loi/bong-bong';
import { boBongBong, datHinhBong, veBongBong, veCanvasBong } from './the-gioi/bong-bong';
import { LichSuNv, NHAN_THE_NV, NHAN_VUNG_NV, THE_NV, VUNG_NV, cameraTheoThe, docOLuu, ghiOLuu, ngauNhienNv, type TheNv, type VungNv } from './loi/nhan-vat-modal';
import { GIAY_LUOI } from './loi/nhan-vat-that';
import { ganBoTriNut } from './giao-dien/chinh-nut';
import { lonNhat, nhoNhat, noiVao } from './loi/mang';
import { CAC_NUT, NHAN_VIEC, huongMan, nutNguCanh, type MaNut, type ViecNut } from './loi/bo-tri-nut';
import { boCuc, doiTruc, mucFps } from './loi/bo-cuc';
import { khoiLuongXe } from './loi/manh-vo';
import { taoTrangThaiKet } from './loi/go-ket';
import { taoBoKcCam } from './loi/camera';
import { ganMenuNguCanh } from './giao-dien/menu-ngu-canh';
import { type TrangThaiDK } from './loi/trang-thai-dieu-khien';
import { chuanBiDuong, taoChiMucDuong, taoMatDi } from './loi/mat-duong';
import { tuyenNganNhat } from './loi/hinh-duong';
import { buocXe, nghiengXe, thamSoXe, tronGoc, type TrangThaiXe } from './loi/lai-xe';
import { DEN_THAT } from './loi/den-duong';
import { TI_LE_NGHIENG_CAMERA, buocLoXo, buocLoXoGoc, deMem, matNguoiLai, matTheoDau, nangCung, nenAnDau, quyGoc, thoiGianChuyen, type LoXo } from './loi/chuyen-canh';
import { THAN_CAY } from './loi/cay';
import { SO_TRU } from './loi/vat-ly';
import { CAC_LOAI_DU, NHAN_LOAI_DU, docLoaiDu, type LoaiDu, CAO_TOI_THIEU_DU, KC_BAY_LUI, NHAN_CAMERA, NHAN_CHE_DO, THU_TU_GOC, bayToi, buocBay, buocDu, TOC_BAY, TOC_BAY_NHANH, buocLui, gopCheDo, huongNhin, kcAnToan, lamMuotKc, tachCheDo, type CheDoDiChuyen, type Du, type GocNhin } from './loi/camera';
import { ganDenXe, taoDenChieu, type DenXe } from './the-gioi/den-xe';
import type { Du3d } from './the-gioi/du';
import { danhDauBong, doSaoHien, dungMatTroi, taoBong } from './the-gioi/mat-troi';
import { chuanBiTheGioi, dungTheGioi } from './the-gioi/dung-the-gioi';
import { buocTroi, doCauVong, doSangNgay, huongMatTroiThat, phaTrang } from './loi/bau-troi';
import { datGio, ganGio, gioTheoThoiTiet, heSoGioCao, taoVatLieuNuoc } from './the-gioi/gio-nuoc';
import { NGUONG_MET, NGUONG_MO_HOI, buocPhoiNang, buocUot, cuChiMet, timVungNuoc, type BeMat } from './loi/thoi-tiet-loi';
import { dungRuongLua } from './the-gioi/ruong-lua';
import { laRuong, taoTrongVung } from './loi/ruong-lua';
import { dungRac } from './the-gioi/rac';
import type { LopDuoiNuoc } from './the-gioi/duoi-nuoc';
import { datThungRac } from './loi/duoi-nuoc';
import { SAU_BAC, dungBacCong } from './loi/bac-cong';
import { LOAI_CO_CSKV, TAM_MO_HOI_THOAI, cauThu } from './loi/cskv';
import { taoAlbum } from './giao-dien/album';
import { dungCapTreo, dungLanCan, dungVenDuong } from './the-gioi/ha-tang';
import { CAU_MAU_MAC_DINH, cauBiDa, taoNhieuNguoi } from './giao-dien/nhieu-nguoi';
import { diemThaAnToan, docLenhChoi, goiChoi, laCheDoNhung } from './loi/choi-nhung';
import { dungNguoiChoiKhac } from './the-gioi/nguoi-choi-khac';
import { datHuongLen } from './loi/hinh-duong';
import { KICH_CONG_TRINH } from './loi/cong-trinh';
import { CLIP_VAO, DONG_TAC, HE_SO_BO, buocChuyen, dangBay, taoDangBay, datThan, datThanChuyen, laKieuDi, thoiDongTac, tuTheCua, type MaDongTac } from './loi/dong-tac';
import { docTayCam } from './loi/tay-cam';
import { docLienKet, taoLienKet } from './loi/chia-se';
import { KHOA_DA_GHE, KHOA_YEU_THICH, danhHieu, docTap, doiYeuThich, ghiGhe, locDiaDanh, xoaTatCa } from './loi/so-tay';
import { apDungNgonNgu, boThamSoNgonNgu, docNgonNgu, luuNgonNgu, napTuDien, t, type NgonNgu } from './loi/ngon-ngu';
import { maBanBaoLoi } from './loi/so-phien-ban';
import { CHU_LOI, chuoiKhoaLoi, nenThuAnToan, taoBaoLoi, taoBoChanBaoLoi, type GiaiDoan } from './loi/bao-loi';
import { ganThuyVanTai } from './giao-dien/thuy-van-tai';
import { buocThan } from './loi/huong-than';
import { amGiua, khungLap, thanRaTheGioi } from './loi/lap-chong-chong';
import { KHOA_GOI_Y, bamGoiY, chonThietBi, demLuot, docKhoGoiY, goiYThaoTac, nenHienGoiY, type ThietBiGoiY, type TrangThaiGoiY } from './loi/goi-y-thao-tac';

const hoi = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s) as T;
import type { NguCanh } from './tro-choi/ngu-canh';
import { khoiTaiKhoanOffline } from './tro-choi/tai-khoan-offline';
import { khoiNhieuNguoi } from './tro-choi/nhieu-nguoi';
import { khoiDiChungXe } from './tro-choi/di-chung-xe';
import { khoiCapTreoVe } from './tro-choi/cap-treo-ve';
import { khoiSuCo } from './tro-choi/su-co';
import { khoiBangDiaDanh } from './tro-choi/bang-dia-danh';
import { khoiCaiDat } from './tro-choi/cai-dat';
import { khoiNhanVatModal } from './tro-choi/nhan-vat-modal';
import { khoiNguoiDangChoi } from './tro-choi/nguoi-dang-choi';
import { datDanhMucLoaiHinh } from './loi/ho-so-cong-khai';
import { khoiViPhamNpc } from './tro-choi/vi-pham-npc';
import { khoiPhuongTien } from './tro-choi/phuong-tien';
import { khoiBay } from './tro-choi/bay';
import { khoiGiaoDienNhanh } from './tro-choi/giao-dien-nhanh';
import { khoiChupQuay } from './tro-choi/chup-quay';
import { khoiCanhSat } from './tro-choi/canh-sat';
import { khoiDieuKhienPhim } from './tro-choi/dieu-khien-phim';
import { khoiVongLap } from './tro-choi/vong-lap';
import { taoVongBen } from './loi/vong-ben';
import { layMoNhe } from './loi/mo-nhe';
import { hienMoLai } from './giao-dien/mo-lai';
import { ganMatDoHoa } from './giao-dien/mat-do-hoa';
import { PHONG_WSS } from './loi/ten-mien';
import { caiKyYeuCau } from './giao-dien/ve-thuy-van';
import { docThamSoLk, moLienKetKy } from './loi/url-ky';
import { LA_APP, caiCauNoiApp } from './nen-tang';
// AN-B: chữ ký URL cho tuyến động - TRƯỚC lượt tải dữ liệu đầu tiên. App Android không có tuyến động nào.
if (LA_APP) void caiCauNoiApp(); else caiKyYeuCau();
declare const __KICH_THUOC__: Record<string, number>;
declare const __PHIEN_BAN__: string;
// Màn tải: phần trăm theo byte thật của dữ liệu + mô hình (ảnh vệ tinh nạp bằng thẻ img nên không tính).
const manTai = taoManTai(hoi('#tai'), __KICH_THUOC__, tongCanTai(__KICH_THUOC__, (d) => /\.(bin|glb)$/.test(d) || (d.endsWith('.json') && d !== '/data/ve-tinh.json')));
const layJson = <T,>(duong: string, macDinh: T): Promise<T> =>
  fetch(duong).then((r) => (r.ok ? (r.json() as Promise<T>) : macDinh)).catch(() => macDinh);

const KHOA_LUU = 'ban-do-3d.do-hoa';
/** Tên GPU (đợt 9 Q4) qua một ngữ cảnh WebGL TẠM - trả lại ngay (`WEBGL_lose_context`). `null` khi trình duyệt giấu / không có. */
const docTenGpu = (giu?: WebGLRenderingContext | WebGL2RenderingContext): string | null => {
  try {
    const gl = giu ?? document.createElement('canvas').getContext('webgl');
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const ten = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    // Ngữ cảnh của bộ dựng hình (`giu`) thì giữ nguyên - chỉ trả ngữ cảnh tạm.
    if (!giu) gl.getExtension('WEBGL_lose_context')?.loseContext();
    return ten || null;
  } catch { return null; }
};
const docLuaChon = (): LuaChon => {
  try { const x = localStorage.getItem(KHOA_LUU); return hopLe(x) ? x : 'tu-dong'; } catch { return 'tu-dong'; }
};
const luuLuaChon = (x: LuaChon): void => { try { localStorage.setItem(KHOA_LUU, x); } catch { /* chế độ riêng tư: bỏ qua */ } };

/** Trình duyệt có dựng được cảnh 3D không (WebGL 2). */
const coWebgl2 = (): boolean => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
};

const kho = ((): Storage | null => { try { return window.localStorage; } catch { return null; } })();

// ---- KHỞI ĐỘNG AN TOÀN + BÁO LỖI (20/10/2026, sau lỗi production "Maximum call stack size exceeded" do lưới dải bồn hoa của studio).
// (1) Mỗi lớp dựng từ DỮ LIỆU STUDIO chạy trong `thuLop`: hỏng thì bỏ lớp đó, báo về máy chủ, trò chơi vẫn mở. (2) Khởi động vẫn
// hỏng mà đang có gói thế giới -> tự nạp lại một lần ở CHẾ ĐỘ AN TOÀN (`?an-toan=1`: bỏ gói, thế giới gốc). (3) Mọi lỗi (khởi động,
// lớp, chưa bắt) gửi `POST /api/bao-loi` - Worker riêng, không dịch vụ ngoài, không dữ liệu cá nhân (`loi/bao-loi.ts`).
const anToan = new URLSearchParams(window.location.search).get('an-toan') === '1';
// Kế hoạch P4 (22/10/2026): trang này chạy trong KHUNG bản đồ nhúng (`/nhung-choi`) -> menu rút gọn (CSS theo `data-che-do`), không người /
// xe tự động, không phòng nhiều người, ban ngày cố định, không lưu / đọc vị trí, không màn hướng dẫn / tạo nhân vật; vào điểm người dùng thả.
const nhungChoi = laCheDoNhung(window.location.pathname, window.location.search);
if (nhungChoi) document.documentElement.dataset.cheDo = 'nhung-choi';
else if (LA_APP) document.documentElement.dataset.cheDo = 'app';
// Kế hoạch U1 (23/10/2026): thủy vân màn tải LUÔN HIỆN + xin mã truy vết sớm (lớp B1 sau khi vào cảnh dùng lại mã này).
const tvTai: ReturnType<typeof ganThuyVanTai> = LA_APP ? { ma: Promise.resolve(null), datGpu: () => {}, go: () => {} } : ganThuyVanTai(hoi('#tai'), { trang: nhungChoi ? 'nhung' : 'tro-choi', phienBan: __PHIEN_BAN__ });
const xongTai = (): void => { manTai.xong(); tvTai.go(); };
const KHOA_DA_THU_AN_TOAN = 'ban-do-3d.da-thu-an-toan';
let giaiDoan: GiaiDoan = 'tai-du-lieu';
let coGoiTheGioi = false;
const lopHong: string[] = [];
(window as any).__khoiDong = () => ({ giaiDoan, anToan, coGoiTheGioi, lopHong: [...lopHong] });
// Kế hoạch G1: báo lỗi mang số phiên bản (`v0.11.0-261022.411e2e6`); thiếu thì tên tệp JS chính như trước.
const BAN = maBanBaoLoi(__PHIEN_BAN__, new URL(import.meta.url).pathname.split('/').pop()?.replace(/\.(js|ts)$/, '') ?? 'khong-ro');
const choBaoLoi = taoBoChanBaoLoi(6);
const guiBaoLoi = (e: unknown, khongChan = false, gd: GiaiDoan = giaiDoan): void => {
  try {
    const b = taoBaoLoi(e, { giaiDoan: gd, ban: BAN, ua: navigator.userAgent, anToan, khongChan });
    if (!choBaoLoi(chuoiKhoaLoi(b))) return;
    (window as any).__baoLoi = [...((window as any).__baoLoi ?? []), b];
    if (LA_APP) { (window as any).TsuApp?.ghiLoi?.(JSON.stringify(b)); return; } // app: chỉ ghi logcat của máy, không gửi đi đâu
    if (!import.meta.env.PROD) return; // máy dev không có Worker
    void fetch('/api/bao-loi', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).catch(() => undefined);
  } catch { /* báo lỗi không bao giờ được làm hỏng thêm */ }
};
window.addEventListener('error', (ev) => guiBaoLoi(ev.error ?? ev.message, true, 'chay'));
window.addEventListener('unhandledrejection', (ev) => guiBaoLoi(ev.reason, true, 'chay'));
/** Lớp TUỲ CHỌN (dữ liệu studio): hỏng thì ghi tên, báo về máy chủ, trả `macDinh` - không bao giờ chặn khởi động. */
const baoLop = (ten: string, e: unknown): void => { lopHong.push(ten); guiBaoLoi(e, true, 'lop-studio'); };
const thuLop = <T,>(ten: string, fn: () => T, macDinh: T): T => { try { return fn(); } catch (e) { baoLop(ten, e); return macDinh; } };

/** Nhường luồng chính một lượt: màn tải vẽ được, app còn nhận phím Quay lại. */
const nhuongLuong = (): Promise<void> => new Promise((xong) => { setTimeout(xong, 0); });

const khoiDong = async (): Promise<void> => {
  // Phase T2: ngữ cảnh cho các module tách ra (xem ngu-canh.ts).
  const nc: NguCanh = {
    get nhungChoi() { return nhungChoi; },
    get ranh() { return ranh; },
    get d() { return d; },
    get nuoc() { return nuoc; },
    get caoMat() { return caoMat; },
    get thoiTiet() { return thoiTiet; },
    get mayThap() { return mayThap; },
    get nv() { return nv; }, set nv(v) { nv = v; },
    get vl() { return vl; },
    get vung() { return vung; },
    get dk() { return dk; },
    get denNoi() { return denNoi; },
    get matDuong() { return matDuong; },
    get dlDuong() { return dlDuong; },
    get ve() { return ve; },
    get canh() { return canh; },
    get vomTroi() { return vomTroi; }, set vomTroi(v) { vomTroi = v; },
    get sTroi() { return sTroi; },
    get lucTanh() { return lucTanh; }, set lucTanh(v) { lucTanh = v; },
    get nhaMau() { return nhaMau; },
    get kichNha() { return kichNha; },
    get nhaOsm() { return nhaOsm; },
    get viTriCongTrinh() { return viTriCongTrinh; },
    get venDuong() { return venDuong; },
    get soCongTrinhDoi() { return soCongTrinhDoi; },
    get thungRac() { return thungRac; },
    get hinhCongTrinh() { return hinhCongTrinh; },
    get congTrinh() { return congTrinh; },
    get doUot() { return doUot; }, set doUot(v) { doUot = v; },
    get heCaoCuoi() { return heCaoCuoi; }, set heCaoCuoi(v) { heCaoCuoi = v; },
    get phoiNang() { return phoiNang; }, set phoiNang(v) { phoiNang = v; },
    get nguoi() { return nguoi; }, set nguoi(v) { nguoi = v; },
    get xeCo() { return xeCo; },
    get denChieu() { return denChieu; },
    get ngoiCuoi() { return ngoiCuoi; }, set ngoiCuoi(v) { ngoiCuoi = v; },
    get phaHuy() { return phaHuy; }, set phaHuy(v) { phaHuy = v; },
    get kcDauCam() { return kcDauCam; }, set kcDauCam(v) { kcDauCam = v; },
    get dauAnCuoi() { return dauAnCuoi; }, set dauAnCuoi(v) { dauAnCuoi = v; },
    get trangThaiXe() { return trangThaiXe; }, set trangThaiXe(v) { trangThaiXe = v; },
    get viTriTru() { return viTriTru; }, set viTriTru(v) { viTriTru = v; },
    get phuongTien() { return phuongTien; }, set phuongTien(v) { phuongTien = v; },
    get cauHinhNv() { return cauHinhNv; }, set cauHinhNv(v) { cauHinhNv = v; },
    get nvThat() { return nvThat; }, set nvThat(v) { nvThat = v; },
    get nhieuNguoi() { return nhieuNguoi; },
    get diCung() { return diCung; }, set diCung(v) { diCung = v; },
    get nhanLai() { return nhanLai; }, set nhanLai(v) { nhanLai = v; },
    get dungTheoKhach() { return dungTheoKhach; }, set dungTheoKhach(v) { dungTheoKhach = v; },
    get diChung() { return diChung; },
    get suCo() { return suCo; },
    get capTreoVe() { return capTreoVe; },
    get nutXinDi() { return nutXinDi; },
    get bongToi() { return bongToi; }, set bongToi(v) { bongToi = v; },
    get may() { return may; },
    get gocNhin() { return gocNhin; }, set gocNhin(v) { gocNhin = v; },
    get cheDoDC() { return cheDoDC; }, set cheDoDC(v) { cheDoDC = v; },
    get cheDoDen() { return cheDoDen; }, set cheDoDen(v) { cheDoDen = v; },
    get giuToc() { return giuToc; }, set giuToc(v) { giuToc = v; },
    get batGioiHan() { return batGioiHan; }, set batGioiHan(v) { batGioiHan = v; },
    get gioiHanDang() { return gioiHanDang; }, set gioiHanDang(v) { gioiHanDang = v; },
    get goiXe() { return goiXe; }, set goiXe(v) { goiXe = v; },
    get viTriBay() { return viTriBay; },
    get hopNv() { return hopNv; },
    get chuyen() { return chuyen; }, set chuyen(v) { chuyen = v; },
    get nvSapMo() { return nvSapMo; }, set nvSapMo(v) { nvSapMo = v; },
    get xoayMo() { return xoayMo; }, set xoayMo(v) { xoayMo = v; },
    get chonXe() { return chonXe; },
    get menuXe() { return menuXe; },
    get dongTac() { return dongTac; }, set dongTac(v) { dongTac = v; },
    get cuChiMetDang() { return cuChiMetDang; }, set cuChiMetDang(v) { cuChiMetDang = v; },
    get kVao() { return kVao; }, set kVao(v) { kVao = v; },
    get raTu() { return raTu; }, set raTu(v) { raTu = v; },
    get chonDongTac() { return chonDongTac; },
    get menuDongTac() { return menuDongTac; },
    get banDoLon() { return banDoLon; },
    get nhinMat() { return nhinMat; },
    get vCamThu() { return vCamThu; },
    get nhatKyTuThe() { return nhatKyTuThe; },
    get trongLanCuoi() { return trongLanCuoi; }, set trongLanCuoi(v) { trongLanCuoi = v; },
    get nhatKy() { return nhatKy; },
    get hoi() { return hoi; },
    get kho() { return kho; },
    get manTai() { return manTai; },
    get dlNuoc() { return dlNuoc; },
    get mt() { return mt; },
    get anh() { return anh; },
    get dlNha() { return dlNha; },
    get poi() { return poi; },
    get nguonPoi() { return nguonPoi; },
    get luaChon() { return luaChon; }, set luaChon(v) { luaChon = v; },
    get boTuDong() { return boTuDong; },
    get muc() { return muc; }, set muc(v) { muc = v; },
    get khoaFps() { return khoaFps; }, set khoaFps(v) { khoaFps = v; },
    get khung() { return khung; },
    get bauTroi() { return bauTroi; },
    get bong() { return bong; },
    get troiSao() { return troiSao; },
    get ttTroiTruoc() { return ttTroiTruoc; }, set ttTroiTruoc(v) { ttTroiTruoc = v; },
    get thamVom() { return thamVom; },
    get vHuongTroi() { return vHuongTroi; },
    get vMatTroiThat() { return vMatTroiThat; },
    get doDau() { return doDau; },
    get giayDaChay() { return giayDaChay; }, set giayDaChay(v) { giayDaChay = v; },
    get apThayDoi() { return apThayDoi; },
    get mauMoi() { return mauMoi; },
    get heSoHH() { return heSoHH; },
    get luoiVatCan() { return luoiVatCan; },
    get capTreo() { return capTreo; },
    get lomHH() { return lomHH; },
    get vlNuoc() { return vlNuoc; },
    get ruong() { return ruong; },
    get capNhatChay() { return capNhatChay; },
    get rac() { return rac; },
    get camRac() { return camRac; },
    get lanCan() { return lanCan; },
    get poiBang() { return poiBang; },
    get huongBangTen() { return huongBangTen; },
    get diaDanh() { return diaDanh; },
    get cay() { return cay; },
    get khuDanCu() { return khuDanCu; },
    get theoTam() { return theoTam; },
    get vatLieuUot() { return vatLieuUot; },
    get ganNha() { return ganNha; },
    get trongCongTrinh() { return trongCongTrinh; },
    get thamCo() { return thamCo; },
    get nhaMauTho() { return nhaMauTho; },
    get boNv() { return boNv; },
    get boXe() { return boXe; },
    get amThanh() { return amThanh; },
    get uotDaAp() { return uotDaAp; }, set uotDaAp(v) { uotDaAp = v; },
    get lanMet() { return lanMet; }, set lanMet(v) { lanMet = v; },
    get hoiMoHoi() { return hoiMoHoi; }, set hoiMoHoi(v) { hoiMoHoi = v; },
    get henMet() { return henMet; }, set henMet(v) { henMet = v; },
    get coiNpc() { return coiNpc; }, set coiNpc(v) { coiNpc = v; },
    get demCoiNpc() { return demCoiNpc; }, set demCoiNpc(v) { demCoiNpc = v; },
    get BAN_KINH_LUA() { return BAN_KINH_LUA; },
    get duoiNuoc() { return duoiNuoc; }, set duoiNuoc(v) { duoiNuoc = v; },
    get BAN_KINH_RAC() { return BAN_KINH_RAC; },
    get quanCho() { return quanCho; }, set quanCho(v) { quanCho = v; },
    get diCap() { return diCap; }, set diCap(v) { diCap = v; },
    get lanSau() { return lanSau; }, set lanSau(v) { lanSau = v; },
    get henVang() { return henVang; }, set henVang(v) { henVang = v; },
    get mauDuoiNuoc() { return mauDuoiNuoc; },
    get SO_CO() { return SO_CO; },
    get CAY_GAN() { return CAY_GAN; },
    get BAN_KINH_VEN_DUONG() { return BAN_KINH_VEN_DUONG; },
    get xe() { return xe; },
    get denNguoiChoi() { return denNguoiChoi; },
    get du3d() { return du3d; }, set du3d(v) { du3d = v; },
    get chongChong() { return chongChong; }, set chongChong(v) { chongChong = v; },
    get lap() { return lap; }, set lap(v) { lap = v; },
    get sanHoBay() { return sanHoBay; }, set sanHoBay(v) { sanHoBay = v; },
    get vaoDang() { return vaoDang; },
    get kqDang() { return kqDang; },
    get bayLenCham() { return bayLenCham; }, set bayLenCham(v) { bayLenCham = v; },
    get bayXuongCham() { return bayXuongCham; }, set bayXuongCham(v) { bayXuongCham = v; },
    get kLap() { return kLap; }, set kLap(v) { kLap = v; },
    get mocTheGioi() { return mocTheGioi; },
    get tatDong() { return tatDong; },
    get biChanTruoc() { return biChanTruoc; }, set biChanTruoc(v) { biChanTruoc = v; },
    get manhVo() { return manhVo; }, set manhVo(v) { manhVo = v; },
    get demVaCham() { return demVaCham; }, set demVaCham(v) { demVaCham = v; },
    get themVatDo() { return themVatDo; },
    get nghiengPhanLuc() { return nghiengPhanLuc; }, set nghiengPhanLuc(v) { nghiengPhanLuc = v; },
    get chiTayDang() { return chiTayDang; }, set chiTayDang(v) { chiTayDang = v; },
    get tranXeY() { return tranXeY; }, set tranXeY(v) { tranXeY = v; },
    get phatManhVo() { return phatManhVo; },
    get lxXoay() { return lxXoay; }, set lxXoay(v) { lxXoay = v; },
    get lxNgang() { return lxNgang; }, set lxNgang(v) { lxNgang = v; },
    get lxMatY() { return lxMatY; }, set lxMatY(v) { lxMatY = v; },
    get lxDau() { return lxDau; },
    get vDauXe() { return vDauXe; },
    get vDauCam() { return vDauCam; },
    get qXeCam() { return qXeCam; },
    get eXeCam() { return eXeCam; },
    get vMatXe() { return vMatXe; },
    get xePitch() { return xePitch; }, set xePitch(v) { xePitch = v; },
    get quangLan() { return quangLan; }, set quangLan(v) { quangLan = v; },
    get xeRoll() { return xeRoll; }, set xeRoll(v) { xeRoll = v; },
    get laiTruoc() { return laiTruoc; }, set laiTruoc(v) { laiTruoc = v; },
    get ptTruoc() { return ptTruoc; }, set ptTruoc(v) { ptTruoc = v; },
    get tocNguoiChoi() { return tocNguoiChoi; }, set tocNguoiChoi(v) { tocNguoiChoi = v; },
    get viTriTruoc() { return viTriTruoc; },
    get tuTheNgoi() { return tuTheNgoi; },
    get tour() { return tour; }, set tour(v) { tour = v; },
    get tenTrenKhong() { return tenTrenKhong; }, set tenTrenKhong(v) { tenTrenKhong = v; },
    get nhanVat() { return nhanVat; }, set nhanVat(v) { nhanVat = v; },
    get kiosk() { return kiosk; },
    get diemVao() { return diemVao; },
    get coVaCham() { return coVaCham; },
    get matDuoiNpc() { return matDuoiNpc; },
    get tatDinhNpc() { return tatDinhNpc; },
    get ghiSuKien() { return ghiSuKien; }, set ghiSuKien(v) { ghiSuKien = v; },
    get timChuXe() { return timChuXe; },
    get tenKhac() { return tenKhac; },
    get ganXin() { return ganXin; }, set ganXin(v) { ganXin = v; },
    get xuongDiCung() { return xuongDiCung; },
    get nguoiKhac() { return nguoiKhac; },
    get muiTen() { return muiTen; },
    get raDa() { return raDa; },
    get truocTrenKhong() { return truocTrenKhong; }, set truocTrenKhong(v) { truocTrenKhong = v; },
    get vMuiTen() { return vMuiTen; },
    get muiTenDap() { return muiTenDap; },
    get vDap() { return vDap; },
    get kichVung() { return kichVung; },
    get daVeKhungDau() { return daVeKhungDau; }, set daVeKhungDau(v) { daVeKhungDau = v; },
    get doiCo() { return doiCo; },
    get hudFps() { return hudFps; },
    get hudFpsO() { return hudFpsO; },
    get hudCao() { return hudCao; },
    get hudMangO() { return hudMangO; },
    get hudMang() { return hudMang; },
    get hudGioO() { return hudGioO; },
    get hudGioSo() { return hudGioSo; },
    get hudGhi() { return hudGhi; },
    get datCanhBaoRanh() { return datCanhBaoRanh; },
    get bang() { return bang; },
    get bangTen() { return bangTen; },
    get bangLoai() { return bangLoai; },
    get bangMoTa() { return bangMoTa; },
    get bangLienKet() { return bangLienKet; },
    get bangAnh() { return bangAnh; },
    get bangNhan() { return bangNhan; },
    get veDonVi() { return veDonVi; },
    get moTenDiaDanh() { return moTenDiaDanh; },
    get trangThai() { return trangThai; },
    get banDo() { return banDo; },
    get tdLl() { return tdLl; },
    get tdXz() { return tdXz; },
    get dhGio() { return dhGio; },
    get dhBuoi() { return dhBuoi; },
    get hudToaDo() { return hudToaDo; },
    get dongHoTocEl() { return dongHoTocEl; },
    get dhTocSo() { return dhTocSo; },
    get dhTocKim() { return dhTocKim; },
    get dhTocDen() { return dhTocDen; },
    get dongHoToc() { return dongHoToc; },
    get dhTocMin() { return dhTocMin; },
    get dhTocBien() { return dhTocBien; },
    get dhTocGiu() { return dhTocGiu; },
    get dungTayCam() { return dungTayCam; }, set dungTayCam(v) { dungTayCam = v; },
    get capNhatGoiY() { return capNhatGoiY; },
    get hop() { return hop; },
    get bao() { return bao; },
    get sanTai() { return sanTai; },
    get dichDen() { return dichDen; },
    get timDuong() { return timDuong; },
    get theoDuong() { return theoDuong; },
    get bamDi() { return bamDi; }, set bamDi(v) { bamDi = v; },
    get dichMo() { return dichMo; }, set dichMo(v) { dichMo = v; },
    get hanTim() { return hanTim; }, set hanTim(v) { hanTim = v; },
    get camBamDi() { return camBamDi; },
    get hetGioTim() { return hetGioTim; },
    get vDichCuoi() { return vDichCuoi; },
    get bayToiRa() { return bayToiRa; },
    get huyBamDi() { return huyBamDi; },
    get khoiTim() { return khoiTim; },
    get du() { return du; }, set du(v) { du = v; },
    get daNhacDen() { return daNhacDen; }, set daNhacDen(v) { daNhacDen = v; },
    get denHauCuoi() { return denHauCuoi; }, set denHauCuoi(v) { denHauCuoi = v; },
    get toiThieuDang() { return toiThieuDang; }, set toiThieuDang(v) { toiThieuDang = v; },
    get heSoMatDang() { return heSoMatDang; }, set heSoMatDang(v) { heSoMatDang = v; },
    get demGioiHan() { return demGioiHan; }, set demGioiHan(v) { demGioiHan = v; },
    get nangNhinMat() { return nangNhinMat; }, set nangNhinMat(v) { nangNhinMat = v; },
    get tuTheLen() { return tuTheLen; },
    get xoayLen() { return xoayLen; }, set xoayLen(v) { xoayLen = v; },
    get giuDenTu() { return giuDenTu; }, set giuDenTu(v) { giuDenTu = v; },
    get loaiDu() { return loaiDu; }, set loaiDu(v) { loaiDu = v; },
    get xemDuNv() { return xemDuNv; }, set xemDuNv(v) { xemDuNv = v; },
    get heSoLui() { return heSoLui; }, set heSoLui(v) { heSoLui = v; },
    get kcCam() { return kcCam; }, set kcCam(v) { kcCam = v; },
    get nghiengBay() { return nghiengBay; },
    get ghiViTri() { return ghiViTri; },
    get hopCaiDat() { return hopCaiDat; },
    get capNhatGhiChu() { return capNhatGhiChu; },
    get amThanh2() { return amThanh2; },
    get oNhac() { return oNhac; },
    get datAmLuong() { return datAmLuong; },
    get nguonDaDat() { return nguonDaDat; }, set nguonDaDat(v) { nguonDaDat = v; },
    get buocTruoc() { return buocTruoc; }, set buocTruoc(v) { buocTruoc = v; },
    get met() { return met; }, set met(v) { met = v; },
    get hopHd() { return hopHd; },
    get cheDoGio() { return cheDoGio; }, set cheDoGio(v) { cheDoGio = v; },
    get gio() { return gio; }, set gio(v) { gio = v; },
    get oGio() { return oGio; },
    get nhanGio() { return nhanGio; },
    get heSoKcNv() { return heSoKcNv; }, set heSoKcNv(v) { heSoKcNv = v; },
    get khungXem() { return khungXem; },
    get denMatNv() { return denMatNv; },
    get huongLucMo() { return huongLucMo; }, set huongLucMo(v) { huongLucMo = v; },
    get vChuyenDich() { return vChuyenDich; },
    get qChuyenDich() { return qChuyenDich; },
    get vChoNgoi() { return vChoNgoi; },
    get lechXem() { return lechXem; },
    get lechXemTu() { return lechXemTu; },
    get lechXemDich() { return lechXemDich; }, set lechXemDich(v) { lechXemDich = v; },
    get giamCdCam() { return giamCdCam; },
    get batChuyenCanh() { return batChuyenCanh; },
    get moHopNvNgay() { return moHopNvNgay; },
    get oNhacVp() { return oNhacVp; },
    get boViPham() { return boViPham; }, set boViPham(v) { boViPham = v; },
    get demVp() { return demVp; }, set demVp(v) { demVp = v; },
    get hienViPham() { return hienViPham; },
    get viTriQd() { return viTriQd; }, set viTriQd(v) { viTriQd = v; },
    get metQd() { return metQd; }, set metQd(v) { metQd = v; },
    get buocNpc() { return buocNpc; },
    get npcGoi() { return npcGoi; },
    get xongLap() { return xongLap; },
    get menuCheDo() { return menuCheDo; },
    get giayCuChiMet() { return giayCuChiMet; }, set giayCuChiMet(v) { giayCuChiMet = v; },
    get phaDongTac() { return phaDongTac; }, set phaDongTac(v) { phaDongTac = v; },
    get henNhay() { return henNhay; }, set henNhay(v) { henNhay = v; },
    get choSau() { return choSau; }, set choSau(v) { choSau = v; },
    get thoiDongTacNay() { return thoiDongTacNay; },
    get hinhDay() { return hinhDay; },
    get day() { return day; },
    get laiGiaoDien() { return laiGiaoDien; }, set laiGiaoDien(v) { laiGiaoDien = v; },
    get tangTocCham() { return tangTocCham; }, set tangTocCham(v) { tangTocCham = v; },
    get lopBay() { return lopBay; }, set lopBay(v) { lopBay = v; },
    get datNutNguCanh() { return datNutNguCanh; },
    get tienDoTour() { return tienDoTour; },
    get dungTour() { return dungTour; },
    get giamChuyenDong() { return giamChuyenDong; },
    get batTour() { return batTour; },
    get datGiuToc() { return datGiuToc; },
    get datNutTourDu() { return datNutTourDu; },
    get choKiosk() { return choKiosk; },
    get giayRoi() { return giayRoi; }, set giayRoi(v) { giayRoi = v; },
    get tranFpsRanh() { return tranFpsRanh; }, set tranFpsRanh(v) { tranFpsRanh = v; },
    get tourCuaKiosk() { return tourCuaKiosk; }, set tourCuaKiosk(v) { tourCuaKiosk = v; },
    get chupAnh() { return chupAnh; }, set chupAnh(v) { chupAnh = v; },
    get thuyVan() { return thuyVan; }, set thuyVan(v) { thuyVan = v; },
    get manDen() { return manDen; }, set manDen(v) { manDen = v; },
    get album() { return album; },
    get checkinCon() { return checkinCon; }, set checkinCon(v) { checkinCon = v; },
    get checkinDaChup() { return checkinDaChup; }, set checkinDaChup(v) { checkinDaChup = v; },
    get flashCon() { return flashCon; }, set flashCon(v) { flashCon = v; },
    get denFlash() { return denFlash; },
    get vFlash() { return vFlash; },
    get mayAnh() { return mayAnh; },
    get anhVaoAlbum() { return anhVaoAlbum; }, set anhVaoAlbum(v) { anhVaoAlbum = v; },
    get cheDoAnh() { return cheDoAnh; }, set cheDoAnh(v) { cheDoAnh = v; },
    get quayPhim() { return quayPhim; }, set quayPhim(v) { quayPhim = v; },
    get loeManHinh() { return loeManHinh; },
    get bayVaoAlbum() { return bayVaoAlbum; },
    get dsCskv() { return dsCskv; },
    get cskvBiThay() { return cskvBiThay; },
    get hoiThoai() { return hoiThoai; },
    get cskvDangNoi() { return cskvDangNoi; }, set cskvDangNoi(v) { cskvDangNoi = v; },
    get dlMayChuCskv() { return dlMayChuCskv; },
    get hopBanDo() { return hopBanDo; },
    get nutYeuThich() { return nutYeuThich; },
    get nutNghe() { return nutNghe; },
    get coGiong() { return coGiong; },
    get dungDoc() { return dungDoc; },
    get coHopMo() { return coHopMo; },
    get truoc() { return truoc; }, set truoc(v) { truoc = v; },
    get lxThan() { return lxThan; }, set lxThan(v) { lxThan = v; },
    get khung1s() { return khung1s; }, set khung1s(v) { khung1s = v; },
    get giayChuaGhi() { return giayChuaGhi; }, set giayChuaGhi(v) { giayChuaGhi = v; },
    get moc1s() { return moc1s; }, set moc1s(v) { moc1s = v; },
    get poiDangHien() { return poiDangHien; }, set poiDangHien(v) { poiDangHien = v; },
    get toSang() { return toSang; }, set toSang(v) { toSang = v; },
    get phaBuoc() { return phaBuoc; }, set phaBuoc(v) { phaBuoc = v; },
    get bienDoBuoc() { return bienDoBuoc; }, set bienDoBuoc(v) { bienDoBuoc = v; },
    get khiBamPhimTat() { return khiBamPhimTat; }, set khiBamPhimTat(v) { khiBamPhimTat = v; },
    get troChuyenNpc() { return troChuyenNpc; }, set troChuyenNpc(v) { troChuyenNpc = v; },
    get bamTrungNpc() { return bamTrungNpc; }, set bamTrungNpc(v) { bamTrungNpc = v; },
    get moHop() { return moHop; },
    get quanLop() { return quanLop; },
    get benDiDong() { return benDiDong; },
    get menuNC() { return menuNC; },
    get dongBoKcCam() { return dongBoKcCam; }, set dongBoKcCam(v) { dongBoKcCam = v; },
    get ttDieuKhien() { return ttDieuKhien; }, set ttDieuKhien(v) { ttDieuKhien = v; },
    get henPassing() { return henPassing; }, set henPassing(v) { henPassing = v; },
    get passingKhung() { return passingKhung; }, set passingKhung(v) { passingKhung = v; },
    get passingDem() { return passingDem; }, set passingDem(v) { passingDem = v; },
    get khiBamK() { return khiBamK; }, set khiBamK(v) { khiBamK = v; },
    get khiBamJ() { return khiBamJ; }, set khiBamJ(v) { khiBamJ = v; },
    get veNutDen() { return veNutDen; }, set veNutDen(v) { veNutDen = v; },
    get denDaVe() { return denDaVe; }, set denDaVe(v) { denDaVe = v; },
    get moDs() { return moDs; },
    get doiXe() { return doiXe; },
    get xuongXe() { return xuongXe; },
    get doiCamera() { return doiCamera; },
    get doiCheDo() { return doiCheDo; },
    get anGiaoDien() { return anGiaoDien; },
    get doiNacGiu() { return doiNacGiu; },
    get moBanDo() { return moBanDo; },
    get noiDungMayChu() { return noiDungMayChu; },
    get chepLienKet() { return chepLienKet; },
    get thamSo() { return thamSo; },
    get khiNhaL() { return khiNhaL; }, set khiNhaL(v) { khiNhaL = v; },
    get khiBamL() { return khiBamL; }, set khiBamL(v) { khiBamL = v; },
    get denTruocGiu() { return denTruocGiu; }, set denTruocGiu(v) { denTruocGiu = v; },
    get roiBay() { return roiBay; },
    get veMinhHoaTre() { return veMinhHoaTre; }, set veMinhHoaTre(v) { veMinhHoaTre = v; },
    get chonKieuLai() { return chonKieuLai; },
    get nutChay() { return nutChay; },
    get nutNhay() { return nutNhay; },
    get loiBayXe() { return loiBayXe; },
    get henBayXe() { return henBayXe; }, set henBayXe(v) { henBayXe = v; },
    get dongBayXe() { return dongBayXe; },
    get huyLap() { return huyLap; },
    get nutXe() { return nutXe; },
    get khongLenXe() { return khongLenXe; },
    get oHoatCanhXe() { return oHoatCanhXe; },
    get layJson() { return layJson; },
    get doiNhanVat() { return doiNhanVat; },
    get dangBong() { return dangBong; }, set dangBong(v) { dangBong = v; },
    get giayBong() { return giayBong; }, set giayBong(v) { giayBong = v; },
    get menuCamera() { return menuCamera; },
    get luuLuaChon() { return luuLuaChon; },
    get chonMucUi() { return chonMucUi; }, set chonMucUi(v) { chonMucUi = v; },
    get apMuc() { return apMuc; },
    get choDung() { return choDung; },
    get macDinh() { return macDinh; },
    get KHOA_TU_XOAY() { return KHOA_TU_XOAY; },
    get tuXoay() { return tuXoay; }, set tuXoay(v) { tuXoay = v; },
    get hud() { return hud; },
    get ds() { return ds; },
    get oTim() { return oTim; },
    get dongDaGhe() { return dongDaGhe; },
    get daXoa() { return daXoa; }, set daXoa(v) { daXoa = v; },
    get gioEp() { return gioEp; },
    get tg() { return tg; },
    get ctLop() { return ctLop; },
    get choVaCham() { return choVaCham; },
    get themVaCham() { return themVaCham; }, set themVaCham(v) { themVaCham = v; },
    get themVaChamHop() { return themVaChamHop; }, set themVaChamHop(v) { themVaChamHop = v; },
    get themVaChamTru() { return themVaChamTru; }, set themVaChamTru(v) { themVaChamTru = v; },
    get maThung() { return maThung; }, set maThung(v) { maThung = v; },
    get thungVo() { return thungVo; },
    get ketXe() { return ketXe; },
    get choLuiTuDo() { return choLuiTuDo; }, set choLuiTuDo(v) { choLuiTuDo = v; },
    get tourBay() { return tourBay; }, set tourBay(v) { tourBay = v; },
    get boKc() { return boKc; },
    get hienTamNgam() { return hienTamNgam; }, set hienTamNgam(v) { hienTamNgam = v; },
    get tamNgam() { return tamNgam; },
    get bongCham() { return bongCham; },
    get oLacDau() { return oLacDau; },
    get choHop() { return choHop; },
    get choTru() { return choTru; },
    get luoiNhaOsm() { return luoiNhaOsm; },
    get hinhDuongVl() { return hinhDuongVl; },
    get hinhBacVl() { return hinhBacVl; },
    get hinhPcVl() { return hinhPcVl; },
    get hinhHtVl() { return hinhHtVl; },
    get hinhMbVl() { return hinhMbVl; },
    get hinhKcVl() { return hinhKcVl; },
    get hopKc() { return hopKc; },
    get dungCoKc() { return dungCoKc; },
    get bx() { return bx; },
    get bz() { return bz; },
    get tuDaLuu() { return tuDaLuu; },
    get cauMau() { return cauMau; },
    get tenGpu() { return tenGpu; },
    get PHONG_URL() { return PHONG_URL; },
    // @nc-ket-thuc
  };
  const ngonNgu = docNgonNgu(kho, window.location.search);
  await napTuDien(ngonNgu).catch(() => {}); // tiếng Anh: nạp từ điển trước khi dịch trang
  apDungNgonNgu(document, ngonNgu);
  manTai.chu([t('Đang tải tài nguyên...'), t('Đang tải địa hình xã Núi Cấm...')]);
  const [mt, bin, ranh, dlNuoc, dlPoi, anh, dlDuongGoc, dlNhaGoc, dlMayChu, dlCapTreo, dlTheGioi] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>),
    // Hai lớp dưới là TUỲ CHỌN: thiếu thì cảnh vẫn chạy, chỉ không có hồ / địa danh.
    layJson<{ ho: Ho[] }>('/data/nuoc.json', { ho: [] }),
    layJson<{ diem: Poi[] }>('/data/poi.json', { diem: [] }),
    napAnhVeTinh('/data/ve-tinh.webp'),
    layJson<{ duong: Duong[] }>('/data/duong.json', { duong: [] }),
    layJson<{ nha: Nha[] }>('/data/nha.json', { nha: [] }),
    // Danh sách CHÍNH THỨC do cán bộ quản lý (quantri./cms/map-3d). Hỏng / rỗng thì dùng tệp tạm `poi.json` ở trên.
    layJson<unknown>('/api/ban-do-3d/public?kem=don-vi', null),
    // Cáp treo Núi Cấm (OpenStreetMap, `npm run cap-treo`) - tùy chọn.
    layJson<{ diem: Array<{ x: number; z: number; loai: string; ten: string | null }> }>('/data/cap-treo.json', { diem: [] }),
    // Gói thế giới (đợt 4 Phase D1): lớp sửa của studio đè lên dữ liệu sinh. Chưa xuất bản / hỏng -> null = thế giới sinh nguyên bản.
    // `?nhap=1` (nút "Chơi thử" của studio, Phase D2): dùng BẢN NHÁP studio lưu trên máy này thay cho gói đã xuất bản.
    anToan ? Promise.resolve(null) : new URLSearchParams(window.location.search).get('nhap') === '1'
      ? Promise.resolve((() => { try { const t = kho?.getItem('ban-do-3d.studio-nhap'); return t ? { data: { bam: 'nhap', patch: JSON.parse(t) as unknown } } : null; } catch { return null; } })())
      : layJson<{ data?: { bam?: string; patch?: unknown } } | null>('/api/the-gioi', null),
  ]);
  // Module patch nạp TRỄ, chỉ khi có gói (gói khởi động đang sát trần 300 kB gzip).
  giaiDoan = 'goi-the-gioi';
  coGoiTheGioi = Boolean(dlTheGioi?.data?.patch);
  const tgMod = dlTheGioi?.data?.patch ? await import('./loi/the-gioi-patch').catch(() => null) : null;
  // Gói hỏng (lược đồ lạ, dữ liệu sai) -> thế giới gốc, không sập.
  const tg = thuLop('goi-the-gioi', () => { const g = tgMod ? tgMod.diTruPatch(dlTheGioi!.data!.patch) : null; return tgMod && g ? tgMod.apPatch(g.patch, dlNhaGoc.nha, dlDuongGoc.duong) : null; }, null);
  const dlDuongTho = tg ? { duong: tg.duong } : dlDuongGoc;
  const dlNha = tg ? { nha: tg.nha } : dlNhaGoc;
  const d = taoDiaHinh(mt, new Int16Array(bin));
  // Bút địa hình của studio (đợt 4 Phase D3): áp TRƯỚC mọi thứ đọc độ cao (hồ, lưới đất, Rapier, đường, nhà, cây).
  // Đợt 9 Q14: + nét cọ, lưới nhập, san nền - đúng thứ tự gói.
  if (tgMod && tg?.suaDat.length) thuLop('sua-dat', () => tgMod.apSuaDat(d, tg.suaDat), undefined);
  // Kế hoạch P2 (22/10/2026): dữ liệu + dựng thế giới tĩnh ở `the-gioi/dung-the-gioi.ts` (dùng chung với bản đồ 3D nhúng).
  // NV1: nhãn "loại hình người chơi" do studio đặt (danh mục ST9) - hồ sơ công khai + bảng "Người đang chơi".
  datDanhMucLoaiHinh((dlMayChu as { data?: { danhMuc?: unknown } } | null)?.data?.danhMuc);
  const cb = await chuanBiTheGioi({ d, mt, ranh, tg, tgMod, dlNuoc, dlDuongTho, dlPoi, dlMayChu, thuLop, baoLop });
  const { ctLop, dlDuong, matDuong, nuoc, noiDungMayChu, poi, nguonPoi } = cb;

  // ---- PHƯƠNG ÁN DỰ PHÒNG (mục 10.3): máy không có WebGL 2 thì KHÔNG để trang trắng - hiện bản đồ 2D + danh sách địa danh.
  const moDuPhong = (): void => {
    xongTai();
    hoi('#du-phong').hidden = false;
    taoBanDoNho(hoi<HTMLCanvasElement>('#du-phong-ban-do'), d, ranh, dlNuoc.ho, poi).ve(1e9, 1e9, 0);
    const dsDp = hoi('#du-phong-ds');
    for (const p of poi) {
      const li = document.createElement('li');
      li.textContent = `${p.ten} - ${t(NHAN_LOAI[p.loai])}, ${t('độ cao khoảng')} ${Math.round(p.doCao ?? p.cao)} m`;
      dsDp.append(li);
    }
    (window as any).__do = { duPhong: true, soPoi: poi.length };
  };
  if (!coWebgl2()) {
    moDuPhong();
    return;
  }

  // ---- MỨC ĐỒ HOẠ: lựa chọn đã lưu, hoặc "Tự động" (đoán theo máy rồi tự hạ khi chậm).
  let luaChon = docLuaChon();
  // Đợt 9 Q4 (Z26): đoán thêm theo TÊN GPU (`WEBGL_debug_renderer_info`, đọc bằng một ngữ cảnh tạm rồi trả lại ngay).
  const diDong = window.matchMedia('(pointer: coarse)').matches;
  const tenGpu = luaChon === 'tu-dong' ? docTenGpu() : null;
  // O2: phân hạng thêm DPR + mạng + WebGL2; bộ THÍCH ỨNG v2 (độ phân giải động, hạ / nâng có trễ, trần = hạng máy).
  const soLoi = navigator.hardwareConcurrency;
  const boNhoGb = (navigator as any).deviceMemory;
  const hang = phanHang({ gpu: tenGpu, soLoi, boNhoGb, diDong, dpr: window.devicePixelRatio, mang: (navigator as any).connection, webgl2: true },
    doanMuc({ soLoi, boNhoGb, camUng: diDong }));
  const boTuDong = taoBoThichUng(mucBatDau(kho, hang.muc), hang.tran);
  // LO-0130: phiên trước chết vì đồ họa -> phiên này bắt đầu ở Thấp (không ghi đè lựa chọn đã lưu).
  if (layMoNhe(window.location.search, kho)) { boTuDong.datTran('thap'); luaChon = 'tu-dong'; }
  let muc: MucDoHoa = luaChon === 'tu-dong' ? boTuDong.trangThai().muc : luaChon;
  let heSoPhanGiai = 1;
  let khoaFps = 0;

  giaiDoan = 'dung-canh';
  const khung = hoi<HTMLCanvasElement>('#canh');
  // Khử răng cưa chỉ chọn được lúc TẠO bộ dựng hình: bật trừ khi mức khởi đầu là "thấp".
  // Tạo ngữ cảnh có thể hỏng dù `coWebgl2()` đúng (GPU bị chặn, hết ngữ cảnh, khử răng cưa không hỗ trợ): thử lại cấu hình nhẹ nhất,
  // vẫn hỏng thì sang bản đồ 2D dự phòng thay vì báo lỗi.
  const taoVe = (): THREE.WebGLRenderer | null => {
    try { return new THREE.WebGLRenderer({ canvas: khung, antialias: muc !== 'thap', powerPreference: 'high-performance' }); } catch (e) { guiBaoLoi(e, true); }
    try { return new THREE.WebGLRenderer({ canvas: khung, antialias: false, powerPreference: 'default' }); } catch (e) { guiBaoLoi(e, true); }
    return null;
  };
  const ve0 = taoVe();
  if (!ve0) { moDuPhong(); return; }
  const ve = ve0;
  // LO-0130: hỏi nhật ký shader bắt luồng chính chờ GPU biên dịch xong từng chương trình; bản phát hành không in ra đâu cả.
  ve.debug.checkShaderErrors = !import.meta.env.PROD;
  tvTai.datGpu(tenGpu ?? docTenGpu(ve.getContext()));
  const soLanMatNguCanh = ganMatDoHoa({
    khung, thongBao: hoi('#thong-bao'), vung: hoi('#vung'), kho, boTuDong, muc: () => muc,
    baoLoi: (e) => guiBaoLoi(e, true, 'chay'),
    haMuc: (d) => { apThayDoi(d); luaChon = 'tu-dong'; chonMucUi?.(); },
  });
  const { canh, matTroi, moiTruong } = dungCanh();
  const bauTroi = taoBauTroi(canh, matTroi, moiTruong);
  const diaHinh = dungDiaHinh(d, anh);
  canh.add(diaHinh);
  // Đợt 3 Phase 7: bóng đổ theo hướng mặt trời (Thấp tắt) + đĩa mặt trời / trăng / sao trên trời.
  danhDauBong(diaHinh, false, true);
  const bong = taoBong(ve, matTroi);
  const troiSao = dungMatTroi();
  canh.add(troiSao.nhom);
  // Đợt 8 P5 (Y19): VÒM TRỜI shader (mây, sao lấp lánh, ngân hà, trăng có pha, chói nắng, cầu vồng sau mưa) - nạp trễ sau khởi động.
  let vomTroi: import('./the-gioi/vom-troi').VomTroi | null = null;
  const sTroi = { may: 0.5, lopMay: 0.5, mayToi: 0, duc: 0, choi: 0, cauVong: 0 };
  let ttTroiTruoc = 'quang';
  let lucTanh: number | null = null;
  const thamVom = { trang: new THREE.Vector3(0, 1, 0), tam: new THREE.Vector3(), chanTroi: new THREE.Color(), nen: new THREE.Color(), matTroi: new THREE.Vector3(), tg: 0, may: 0, lopMay: 0, mayToi: 0, duc: 0, choi: 0, sao: 0, sang: 1, phaTrang: 0.5, cauVong: 0 };
  // Mức Thấp (máy yếu) giữ trời cũ (màu nền + đĩa mặt trời / sao) - shader mây phủ cả màn hình tốn nhất ở GPU yếu.
  if (muc !== 'thap') setTimeout(() => {
    void import('./the-gioi/vom-troi').then(async (m) => { const v = m.dungVomTroi(muc === 'cao'); await bienDichLop(v.luoi); vomTroi = v; canh.add(v.luoi); troiSao.nhom.visible = false; }).catch(() => null);
  }, 1500);
  /** Biên dịch trước shader của một lớp nạp trễ (vòm trời, vành đai) rồi mới cho vào cảnh. Máy ảnh riêng: gọi được cả khi cảnh chưa dựng xong. */
  const bienDichLop = async (vat: THREE.Object3D): Promise<void> => {
    await import('./tai-nguyen/quan-ly').then((q) => q.bienDichTruoc(ve, vat, new THREE.PerspectiveCamera(), canh)).catch(() => undefined);
  };
  const vHuongTroi = new THREE.Vector3();
  // Đợt 8 P5: hướng mặt trời THẬT (đêm ở dưới đất) cho bầu trời; `vHuongTroi` là hướng nguồn sáng (đêm = trăng) cho bóng / nắng.
  const vMatTroiThat = new THREE.Vector3();
  const doDau: number[] = [];
  let giayDaChay = 0;
  /** Cài đặt cập nhật ô chọn mức + ghi chú (gán khi dựng hộp Cài đặt) - cho lúc mất ngữ cảnh chuyển sang Tự động. */
  let chonMucUi: (() => void) | null = null;
  /** U1: bật / tắt cụm cột màu địa danh - lớp địa danh dựng SAU `apMuc` (trong `dungTheGioi`) nên gán muộn, gọi lại ngay lúc gán. */
  let datCotDiaDanh: ((hien: boolean) => void) | null = null;
  const apMuc = (m: MucDoHoa, heSo = 1) => {
    muc = m;
    heSoPhanGiai = heSo;
    bong.datMuc(m);
    const ts = THAM_SO[m];
    ve.setPixelRatio(tiLeDiemAnhThat(window.devicePixelRatio, m, heSo));
    datHeSoLod(diaHinh, ts.heSoLod);
    if (canh.fog instanceof THREE.Fog) { canh.fog.far = ts.tamNhin; canh.fog.near = ts.tamNhin * 0.1; }
    // U1 (f): đồ họa Thấp ẩn cột màu địa danh (mây ẩn trong vòng lặp - `heSoMay`).
    datCotDiaDanh?.(hienCotDiaDanh(m));
    document.documentElement.classList.toggle('gd-nhe', giaoDienNhe(m, window.matchMedia('(pointer: coarse)').matches));
  };
  const apThayDoi = (d: ThayDoi) => {
    apMuc(d.muc, d.heSo); nhoMucMay(kho, d.muc);
    (window as any).__chatLuong.doi.push(`${d.lyDo}:${d.muc}:${d.heSo}`);
  };
  (window as any).__chatLuong = { hang, doi: [] as string[], trangThai: () => ({ luaChon, muc, heSo: heSoPhanGiai, tiLe: ve.getPixelRatio(), tran: boTuDong.tran(), khoaFps, matNguCanh: soLanMatNguCanh() }) };
  apMuc(muc);
  // O2: TIẾT KIỆM PIN (chỉ Chromium khai) - pin <= 20 % không sạc: khóa 30 khung/giây + trần Vừa; cắm sạc thì mở khóa (trần giữ).
  void (navigator as any).getBattery?.().then((pin: any) => {
    const xet = () => {
      const p = cheDoPin(pin);
      khoaFps = p ? p.khoaFps : 0;
      boTuDong.datTranFps(khoaFps || 60);
      const d = p ? boTuDong.datTran(p.tran) : null;
      if (d && luaChon === 'tu-dong') apThayDoi(d);
    };
    xet();
    pin.addEventListener?.('chargingchange', xet);
    pin.addEventListener?.('levelchange', xet);
  }).catch(() => undefined);
  // MÔ HÌNH THẬT (.glb dựng bằng Blender, `tools/blender/`): bộ nạp khởi tạo TRƯỚC; nhân vật + xe của trò chơi nạp SONG SONG với các
  // lớp thế giới (cây, nhà mẫu, công trình - trong `dungTheGioi`). `?mau-moi=0` tắt hẳn (so sánh / gỡ lỗi).
  const mauMoi = new URLSearchParams(window.location.search).get('mau-moi') !== '0';
  if (mauMoi) await import('./tai-nguyen/quan-ly').then((q) => q.khoiTao(ve)).catch(() => undefined);
  const moHinhNv = mauMoi ? await import('./the-gioi/mo-hinh').catch(() => null) : null;
  const moHinhXe = mauMoi ? await import('./the-gioi/mo-hinh-xe').catch(() => null) : null;
  const choBo = Promise.all([moHinhNv ? moHinhNv.napBoNhanVat() : Promise.resolve(null), moHinhXe ? moHinhXe.napBoXe() : Promise.resolve({})] as const);
  // Mô hình studio đặt thêm: nạp xong TRƯỚC khi có thế giới vật lý thì xếp hàng `choVaCham`, có rồi thì thêm ngay (`themVaCham`).
  const choVaCham: THREE.Object3D[] = [];
  let themVaCham: ((o: THREE.Object3D) => void) | null = null;
  // VL1: hộp / trụ va chạm cho mô hình GỘP (InstancedMesh) - xếp hàng như `choVaCham` nếu thế giới vật lý chưa có.
  let themVaChamHop: ((h: { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }) => void) | null = null;
  let themVaChamTru: ((t: { x: number; y: number; z: number; r: number; cao: number }) => void) | null = null;
  const choHop: Array<{ x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }> = [];
  const choTru: Array<{ x: number; y: number; z: number; r: number; cao: number }> = [];
  let maThung: number[] = [];
  const thungVo = new Set<number>();
  const ketXe = taoTrangThaiKet();
  let choLuiTuDo = false;
  let tourBay: { x: number; z: number; caoChan: number; caoDinh: number; bk: number; t: number } | null = null;
  const boKc = taoBoKcCam(7);
  let hienTamNgam = false;
  const tamNgam = hoi('#tam-ngam');
  // AS1 (a): bóng tiếp xúc dưới chân người / gầm xe (mức Thấp tắt bản đồ bóng nên vật như trôi trên mặt đất).
  const bongCham = dungBongCham();
  canh.add(bongCham.nhom);
  const oLacDau = hoi<HTMLInputElement>('#lac-dau');
  const tgw = await dungTheGioi({ d, mt, ranh, tg, tgMod, dlNuoc, dlDuongTho, dlPoi, dlMayChu, thuLop, baoLop, cb, canh, anh, dlNha, dlCapTreo, muc, mauMoi, vaCham: (o) => { if (themVaCham) themVaCham(o); else choVaCham.push(o); },
    vaChamHop: (h) => { if (themVaChamHop) themVaChamHop(h); else choHop.push(h); },
    vaChamTru: (t) => { if (themVaChamTru) themVaChamTru(t); else choTru.push(t); } });
  const {
    caoMat, vatLieuUot, vlNuoc, hinhDuongVl, hinhPcVl, hinhHtVl, hinhMbVl, hinhKcVl, hopKc, dungCoKc, hinhBacVl, lomHH, heSoHH, capNhatChay, viTriCongTrinh, soCongTrinhDoi, trongCongTrinh,
    nhaOsm, luoiNhaOsm, congTrinh, hinhCongTrinh, kichNha, nhaMauTho, nhaMau, ganNha, cay, vaoRuong, thamCo, ruong, thungRac, rac, camRac, dsQuan,
    capTreo, venDuong, luoiVatCan, poiBang, huongBangTen, diaDanh, khuDanCu, lanCan, theoTam,
  } = tgw;
  datCotDiaDanh = diaDanh.datCot;
  datCotDiaDanh(hienCotDiaDanh(muc));
  const [boNv, boXe] = await choBo;
  const amThanh = taoAmThanh();
  // Thời tiết (đợt 4 Phase A7): mưa chạm đúng bề mặt; vũng nước ở chỗ trũng + lề đường trong vùng chơi.
  const doBeMat = (x: number, z: number): { y: number; loai: BeMat } => {
    const dat = caoMat(x, z);
    const n = nuoc.mucTai(x, z);
    if (n !== null && n > dat) return { y: n, loai: 'nuoc' };
    const tren = vl.matDuoi(x, z, dat + 40);
    if (tren > dat + 1.2) return { y: tren, loai: 'mai' };
    return { y: dat, loai: matDuong.tren(x, z, 0.2) ? 'duong' : 'dat' };
  };
  const thoiTiet = taoThoiTiet(canh, matTroi, moiTruong, doBeMat, timVungNuoc(d, (x, z) => trongVungChoi(ranh, x, z) && nuoc.mucTai(x, z) === null, dlDuong.duong), caoMat);
  // TT1 (b): mây thấp trôi xuyên sườn núi khi trời quang (tắt ở mức đồ họa Thấp - vòng lặp quyết định).
  const mayThap = taoMayThap();
  canh.add(mayThap.nhom);
  diaHinh.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && m.color && !vatLieuUot.some((v) => v.m === m)) vatLieuUot.push({ m, mau: m.color.clone(), nham: m.roughness ?? 1, k: 0.8, nhamUot: Math.min(m.roughness ?? 1, 0.55) }); });
  let doUot = 0;
  let heCaoCuoi = 1;
  let uotDaAp = -1;
  let phoiNang = 0;
  let lanMet = 0;
  let hoiMoHoi = 0;
  let henMet = 0;
  // Người qua lại: có bộ nhân vật thật thì CHỜ nạp xong cả hai giới rồi mới dựng (không dựng hình khối rồi đổi giữa chừng).
  let nguoi: LopNguoi | null = null;
  const dungNguoi = () => { nguoi = dungNguoiQuaLai(poi, 6, NGAN_SACH_NGUOI.cao.nguoi, boNv ? (c) => { const h = boNv.tao(c); if (h) danhDauBong(h.nhom, true, false); return h; } : undefined); danhDauBong(nguoi.nhom, true, false); canh.add(nguoi.nhom); };
  if (boNv) void Promise.all([boNv.nap('nam'), boNv.nap('nu')]).then(dungNguoi); else dungNguoi();
  const xeCo = dungXeCo(dlDuong.duong, boXe as import('./the-gioi/mo-hinh-xe').BoXe, NGAN_SACH_NGUOI.cao.xe, (x, z) => laRuong(x, z, vaoRuong));
  canh.add(xeCo.nhom);
  // Đợt 8 P3: xe tự động bị chặn lâu thì bấm còi ngắn (0,45 giây) - dùng chung kênh còi của người chơi.
  let coiNpc: { loai: 'o-to' | 'xe-may' | 'chuong'; den: number } | null = null;
  let demCoiNpc = 0;
  xeCo.khiCoi((_x, _z, loai) => { demCoiNpc += 1; coiNpc = { loai: coBanDap(loai as PhuongTien) ? 'chuong' : laHaiBanh(loai as PhuongTien) ? 'xe-may' : 'o-to', den: performance.now() + 450 }; });
  danhDauBong(xeCo.nhom, true, false);
  const BAN_KINH_LUA: Record<MucDoHoa, number> = { thap: 0, vua: 26, cao: 38 };
  // Dưới nước (Phase 8): cá, đá đáy, nước văng; rác + thùng rác dọc vỉa hè.
  // Đợt 9 Q11: lớp cá / đá đáy / nước văng NẠP TRỄ (gói khởi động sát trần) - chưa nạp xong thì chưa có cá.
  let duoiNuoc: LopDuoiNuoc | null = null;
  void import('./the-gioi/duoi-nuoc').then((m) => { duoiNuoc = m.dungDuoiNuoc(dlNuoc.ho); canh.add(duoiNuoc.nhom); }).catch(() => undefined);
  const BAN_KINH_RAC: Record<MucDoHoa, number> = { thap: 0, vua: 45, cao: 70 };
  // Đợt 9 Q11: lớp quán / chợ NẠP TRỄ (gói khởi động sát trần) - chưa nạp xong thì xe tự động chưa ghé quán.
  let quanCho: ReturnType<typeof import('./the-gioi/quan-cho').dungQuanCho> | null = null;
  void import('./the-gioi/quan-cho').then((m) => {
    quanCho = m.dungQuanCho(dsQuan, poi.filter((q) => q.loai === 'cho').map((q) => ({ x: q.x + 9, z: q.z + 6 })), caoMat,
      boNv ? (c) => { const h = boNv.tao(c); if (h) danhDauBong(h.nhom, true, false); return h as never; } : undefined);
    canh.add(quanCho.nhom);
  }).catch(() => undefined);
  xeCo.datGhe(dsQuan.map((q) => ({ x: q.x - Math.sin(q.huong) * (q.sau / 2 + 7), z: q.z - Math.cos(q.huong) * (q.sau / 2 + 7) })), (x, z) => quanCho?.ghe(x, z) ?? false);
  // CT1: luồng vé + chuyến đi của khách nằm ở `tro-choi/cap-treo-ve.ts` (nút nổi, hộp vé, thanh tiến độ, bước ra ở ga đích).
  let diCap: NguCanh['diCap'] = null;
  let lanSau = 0;
  let henVang = 0;
  const mauDuoiNuoc = new THREE.Color('#1f5f6b');
  /** Cỏ / cây bụi theo mức đồ họa; mức Thấp tắt cả cỏ, người qua lại và xe (mục 10.1). */
  const SO_CO: Record<MucDoHoa, number> = { thap: 0, vua: 600, cao: 1600 };
  const CAY_GAN: Record<MucDoHoa, number> = { thap: 0, vua: 70, cao: 130 };
  /** Đèn đường, cột điện, lan can chỉ vẽ trong bán kính này quanh người chơi (Phase 17: toàn xã tốn 48 nghìn tam giác ở mức Thấp). */
  const BAN_KINH_VEN_DUONG: Record<MucDoHoa, number> = { thap: 200, vua: 320, cao: 480 };
  // Phương tiện của người chơi: mô hình thật (`tools/blender/xe.py`) kèm MỐC yên / tay lái / chỗ để chân; tệp nào nạp hỏng thì
  // loại đó dùng hình khối tạm và không có mốc (người lái hai bánh nhấc lên một chút, ngồi ô tô thì ẩn như trước).
  const xe = {} as Record<LoaiXe, { nhom: THREE.Group; moc: MocXe | null }>;
  const denNguoiChoi = {} as Record<LoaiXe, DenXe>;
  for (const loai of CAC_LOAI_XE) {
    const mau = (boXe as import('./the-gioi/mo-hinh-xe').BoXe)[loai];
    const nhom = mau ? mau.tao(mauXeNguoiChoi(loai)) : laHaiBanh(loai) ? dungXe(loai.startsWith('xe-may')) : dungOTo();
    nhom.visible = false;
    canh.add(nhom);
    danhDauBong(nhom, true, false);
    // AS1 (c): thân xe NGƯỜI CHƠI sang lớp riêng để đèn pha của CHÍNH nó không soi vào mình (ngôi thứ nhất lóa trắng nắp ca-pô).
    nhom.traverse((o) => o.layers.set(LOP_XE_MINH));
    xe[loai] = { nhom, moc: mau?.moc ?? null };
    denNguoiChoi[loai] = ganDenXe(nhom, laHaiBanh(loai));
  }
  // Đèn chiếu duy nhất của cảnh (soi đường trước xe người chơi) + tán dù.
  // Đèn chiếu đổ bóng ở mức Vừa / Cao (đợt 4 Phase A5) - quyết định lúc tạo, không bật / tắt giữa chừng.
  const denChieu = taoDenChieu(canh, muc !== 'thap');
  // Dù / dù lượn + chong chóng tre trên đầu khi bay tự do (đợt 4 Phase A4) - đợt 9 Q11: NẠP TRỄ (chỉ hiện khi bay; gói khởi động sát
  // trần 300 kB). Chưa nạp xong thì chưa vẽ - người chơi không bay ngay giây đầu.
  let du3d: Du3d | null = null;
  let chongChong: import('./the-gioi/du').ChongChong | null = null;
  // U5: hoạt cảnh lắp chong chóng đang chạy (giây thật + hướng camera lúc bấm) và khung hiện tại - xem `batDauLap`.
  let lap: { t: number; giam: boolean; xoay0: number; ngang0: number; gocTruoc: GocNhin } | null = null;
  // H2: sàn khoảng hở chân -> mặt dưới khi bay (`loi/dap-dat.ts` `buocSanBay`) + nút ▲ / ▼ cảm ứng đang giữ.
  let sanHoBay = HO_BAY_CAT_CANH;
  // H2: dáng bay theo vận tốc - đầu vào / kết quả dùng lại mỗi khung (không cấp phát).
  const vaoDang = { tien: 0, ngang: 0, nhanh: false, tg: 0, quai: false, giam: false };
  const kqDang = taoDangBay();
  let bayLenCham = false;
  let bayXuongCham = false;
  let kLap: import('./loi/lap-chong-chong').KhungLap | null = null;
  void import('./the-gioi/du').then((m) => {
    du3d = m.dungDu(); canh.add(du3d.nhom, du3d.day);
    chongChong = m.dungChongChong(); canh.add(chongChong.nhom);
  }).catch(() => undefined);
  /** Mốc của xe (tọa độ riêng của xe) ra tọa độ THẾ GIỚI - xe vừa được đặt vị trí / hướng trong khung hình này. */
  const mocTheGioi = (nhom: THREE.Group, m: THREE.Vector3) => nhom.localToWorld(m.clone());
  let ngoiCuoi: typeof tuTheNgoi | null = null;
  /** `?dong=0`: tắt người và xe tự động (đo hiệu năng phần còn lại, gỡ lỗi). */
  const tatDong = nhungChoi || new URLSearchParams(window.location.search).get('dong') === '0';
  let biChanTruoc = false;
  // Đợt 8 P3 (Y6): MẢNH VỠ khi va chạm - lớp nạp trễ ở lần va đầu (gói khởi động sát trần), bể hạt dựng sẵn, không cấp phát mỗi khung.
  let manhVo: import('./the-gioi/manh-vo').LopManhVo | null = null;
  let dangNapManhVo = false;
  let demVaCham = 0;
  // ---- PHÁ HỦY (đợt 9 Q6, Z24): lớp nạp trễ ở cú tông đầu tiên; vật đổ tắt khỏi lưới vật cản NGAY (khung sau không va lại).
  let phaHuy: import('./the-gioi/pha-huy').LopPhaHuy | null = null;
  let napPhaHuy: Promise<import('./the-gioi/pha-huy').LopPhaHuy> | null = null;
  const themVatDo = (v: import('./loi/pha-huy').VatDo) => {
    luoiVatCanSom?.tat(v.ma, true);
    datLaiTru();
    napPhaHuy ??= import('./the-gioi/pha-huy').then((m) => (phaHuy = m.dungPhaHuy({
      canh, caoMat, thung: thungRac,
      // VL1 (b): thùng rác là vật động - hất bằng xung lực, dựng lại bằng cách đặt lại tư thế.
      hatThung: (i, vx, vy, vz, q) => vl.hatVatDong(maThung[i] ?? -1, vx, vy, vz, q),
      dungThung: (i) => { const t = thungRac[i]; if (t) vl.datVatDong(maThung[i] ?? -1, t.x, caoMat(t.x, t.z) + 0.43, t.z, t.huong); },
      voThung: (i, vo) => { if (vo) thungVo.add(i); else thungVo.delete(i); },
      datCong: (l, i, g, ux, uz) => venDuong.datCong(l, i, g, ux, uz),
      cot: (l, i) => venDuong.cotVat(l, i), tatVatCan: (ma, co) => { luoiVatCanSom?.tat(ma, co); datLaiTru(); }, manhVo: (x, y, z, hx, hz, toc) => phatManhVo(x, y, z, hx, hz, toc),
    })));
    void napPhaHuy.then((l) => l.them(v));
  };
  const luoiVatCanSom: import('./loi/ne-vat-can').LuoiVatCan | null = luoiVatCan;
  const datLaiTru = () => { viTriTru = { x: 1e9, z: 1e9 }; };
  let nghiengPhanLuc = 0;
  let chiTayDang = false;
  let tranXeY: number | null = null;
  // VL1: mảnh vỡ theo LOẠI xe người chơi đang đi (`haiBanh` + khối lượng) và tốc độ lúc va - `loi/manh-vo.ts manhTheoXe`.
  const phatManhVo = (x: number, y: number, z: number, hx: number, hz: number, toc: number) => {
    const hai = laHaiBanh(phuongTien);
    const kl = khoiLuongXe(phuongTien);
    if (manhVo) { manhVo.phat(x, y, z, hx, hz, hai, kl, toc); return; }
    if (dangNapManhVo) return;
    dangNapManhVo = true;
    void import('./the-gioi/manh-vo').then((m) => { manhVo = m.dungManhVo(); canh.add(manhVo.nhom); manhVo.phat(x, y, z, hx, hz, hai, kl, toc); });
  };
  // Đợt 5 P2: lò xo của camera góc thứ nhất khi lái (hướng, góc ngẩng, độ cao mắt).
  let lxXoay: LoXo = { x: 0, v: 0 };
  let lxNgang: LoXo = { x: 0, v: 0 };
  let lxMatY: LoXo = { x: Number.NaN, v: 0 };
  // Đợt 9 Q2 (Z30): xương đầu người lái trong HỆ XE, lọc lò xo từng trục; camera -> đầu (đo cuối khung, đọc khung sau).
  const lxDau: LoXo[] = [{ x: Number.NaN, v: 0 }, { x: Number.NaN, v: 0 }, { x: Number.NaN, v: 0 }];
  const [vDauXe, vDauCam] = [new THREE.Vector3(), new THREE.Vector3()];
  let kcDauCam = Infinity;
  let dauAnCuoi = false;
  const [qXeCam, eXeCam, vMatXe] = [new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3()];
  let trangThaiXe: TrangThaiXe = { huong: 0, toc: 0, lai: 0 };
  let xePitch = 0;
  let quangLan = 0;
  let xeRoll = 0;
  let laiTruoc = false;
  let ptTruoc: PhuongTien = 'di-bo';
  // ⚠️ Đợt 9 Q3/Q6: khởi tạo XA (không phải NaN) - `Math.hypot(NaN) > 6` luôn sai nên bản cũ KHÔNG BAO GIỜ dựng bể trụ: thân cây,
  // cột đèn, thùng rác chưa từng là vật cản Rapier (người đi xuyên). `datLaiTru` = buộc dựng lại ở khung sau (vật vừa bị tông đổ).
  let viTriTru = { x: 1e9, z: 1e9 };
  let tocNguoiChoi = 0;
  const viTriTruoc = { x: 0, z: 0 };
  const tuTheNgoi: { yen: THREE.Vector3; truoc: THREE.Vector3; trai: THREE.Vector3; len: THREE.Vector3; tay?: { trai: THREE.Vector3; phai: THREE.Vector3 }; chan?: { trai: THREE.Vector3; phai: THREE.Vector3 }; quayDau?: number } = {
    yen: new THREE.Vector3(), truoc: new THREE.Vector3(), trai: new THREE.Vector3(), len: new THREE.Vector3(0, 1, 0),
  };
  let phuongTien: PhuongTien = 'di-bo';
  let tour: Tour | null = null;
  let tenTrenKhong = (() => { try { return kho?.getItem(KHOA_TEN_TREN_KHONG) !== '0'; } catch { return true; } })();
  // Nhân vật: cấu hình đã lưu ở máy, chưa có thì dùng mặc định và mở màn tạo nhân vật sau khi cảnh sẵn sàng.
  // Hồ sơ v2 (đợt 4 Phase B1): cùng khóa lưu, hồ sơ v1 tự di trú; slot mới giữ qua mọi lần sửa ở màn tạo nhân vật.
  const daLuu = docHoSo(kho);
  let cauHinhNv: HoSoV2 = daLuu ?? MAC_DINH_V2;
  let nhanVat: NhanVat = dungNhanVat(cauHinhNv);
  let nv = nhanVat.nhom;
  canh.add(nv);
  // Nhân vật THẬT (có khung xương) đứng thay hình khối khi tệp của giới tính đang chọn đã nạp; chưa nạp / nạp hỏng thì hình khối.
  let nvThat: NhanVatThat | null = null;
  const dungNvThat = () => {
    if (nvThat) { canh.remove(nvThat.nhom); nvThat.huy(); nvThat = null; }
    if (!boNv) return;
    const c = cauHinhNv;
    void boNv.nap(c.gioiTinh).then((ok) => {
      // Trong lúc chờ tải người chơi có thể đã đổi tiếp: chỉ dựng khi cấu hình vẫn là cái vừa hỏi.
      if (!ok || c !== cauHinhNv) return;
      if (nvThat) { canh.remove(nvThat.nhom); nvThat.huy(); }
      nvThat = boNv.tao(c);
      if (nvThat) { canh.add(nvThat.nhom); danhDauBong(nvThat.nhom, true, false); }
    });
  };
  dungNvThat();
  const doiNhanVat = (c: Partial<HoSoV2>) => {
    const vt = nv.position.clone();
    const xoay = nv.rotation.y;
    canh.remove(nv);
    nhanVat.huy();
    cauHinhNv = chuanHoaV2({ ...cauHinhNv, ...c });
    nhanVat = dungNhanVat(cauHinhNv);
    nv = nhanVat.nhom;
    nv.position.copy(vt);
    nv.rotation.y = xoay;
    canh.add(nv);
    dungNvThat();
  };

  // ĐIỂM VÀO (Phase 1 đợt 13/10): liên kết chia sẻ `?x=&z=` -> vị trí thiết bị này đã lưu -> trụ sở xã -> cổng khu du lịch.
  // Số từ URL và từ localStorage đều không tin được nên `chonDiemVao` kiểm lại từng ứng viên có nằm trong xã không.
  // Màn hình công cộng (`?kiosk=1`) không đọc, không ghi vị trí: người sau luôn bắt đầu ở trụ sở.
  const thamSo = new URLSearchParams(window.location.search);
  const kiosk = thamSo.get('kiosk') === '1';
  const trongXaTai = (x: number, z: number) => trongXa(ranh, x, z);
  const viTriLuu = kiosk || nhungChoi ? null : docViTri(kho);
  /** Chỗ đứng khi tới một địa danh: trước CỔNG nếu địa danh có công trình (không đặt người chơi vào giữa nhà), không thì cạnh cột mốc. */
  const choDung = (q: Poi): { x: number; z: number } => {
    // E2d: điểm gắn tòa nhà -> đứng ngoài mép đông của tòa (denNoi còn dò chỗ trống nếu vướng).
    if (q.toa) return choDungToa(q.toa.vong);
    const c = viTriCongTrinh.find((v) => v.ma === q.ma && hinhCongTrinh[v.mau]);
    return c ? truocCong(c) : { x: q.x + 4, z: q.z };
  };
  const truSoPoi = timTruSo(poi);
  const cacMoc = { truSo: truSoPoi ? choDung(truSoPoi) : null, cong: diemXuatPhat(poi), tam: tamXa(ranh) };
  const macDinh = diemMacDinh(cacMoc, trongXaTai);
  // Đợt 8 P2 (Y18): vị trí đã lưu / liên kết NGOÀI xã (đã tự đi ra) -> kẹp về ranh giới gần nhất thay vì về trụ sở.
  const kepDiem = <T extends { x: number; z: number }>(q: T | null): T | null => { if (!q) return null; const [x, z] = kepVaoXa(ranh, q.x, q.z); return { ...q, x, z }; };
  // AN-B: link chia sẻ KÝ `?lk=` (máy chủ kiểm chữ ký + hạn + thu hồi) thắng link tọa độ cũ `?x=&z=` (vẫn đọc - link đã chia sẻ trước).
  const lkKy = kiosk ? null : docThamSoLk(window.location.search);
  const tuLk = lkKy ? await moLienKetKy(window.fetch.bind(window), lkKy) : null;
  if (tuLk === 'khong-dung') window.setTimeout(() => bao(t('Liên kết vị trí đã hết hạn hoặc bị thu hồi - bạn bắt đầu ở chỗ mặc định.')), 1500);
  const diemVao = chonDiemVao({ lienKet: kepDiem(tuLk && typeof tuLk === 'object' ? tuLk : docLienKet(window.location.search)), daLuu: kepDiem(viTriLuu), ...cacMoc }, trongXaTai);
  const [bx, bz] = [diemVao.x, diemVao.z];
  const tuDaLuu = diemVao.nguon === 'da-luu' ? viTriLuu : null;
  manTai.chu([t('Đang khởi động...')]);
  giaiDoan = 'vat-ly';
  const vl = await taoVatLy(d, { x: bx, z: bz, cao: caoTai(d, bx, bz) }, nuoc);
  // Vùng cấm đi vào của studio (đợt 4 Phase D3): tường vô hình dọc mép.
  if (tgMod && tg) for (const v of tg.vung) if (v.kieu === 'khu-cam') for (const t of tgMod.tuongVung(v.vong)) vl.themHop({ ...t, y: caoTai(d, t.x, t.z) + t.nuaY - 1 });
  // ---- VẬT CẢN (đợt 2 ngày 13/10/2026, Phase 3): trước đây vật lý chỉ có địa hình nên nhân vật đi xuyên mọi thứ. Nhà mẫu = hộp theo
  // hộp bao của mô hình; công trình (có sân, cổng, tường rào) và nhà OSM = lưới tam giác của chính hình vẽ; thân cây = bể trụ
  // quanh người chơi (bên dưới). `?va=0` tắt (gỡ lỗi).
  const coVaCham = thamSo.get('va') !== '0';
  // Đợt 9 Q3: người tự động bám mặt trên cùng (bậc, sân, mô hình studio) - tạo MỘT lần, không cấp phát mỗi khung.
  const matDuoiNpc = (x: number, z: number, y: number) => vl.matDuoi(x, z, y);
  // Đợt 9 Q5 (Y16): người tự động theo lịch TẤT ĐỊNH + đồng hồ chung. Phép dò điểm đi chỉ dùng dữ liệu TĨNH (nước, lòng đường, nhà,
  // công trình, vật ven đường, tia tường bỏ thân cây) - mọi máy dò ra cùng một bộ điểm. Tạo MỘT lần (không cấp phát mỗi khung).
  const [vDoTinh, vHuongTinh] = [new THREE.Vector3(), new THREE.Vector3()];
  const tatDinhNpc = {
    dongHo: 0,
    diDuocTinh: (x: number, z: number, tx?: number, tz?: number): boolean => {
      if (nuoc.mucTai(x, z) !== null) return false;
      const g = matDuong.gan(x, z, 14);
      if (g && g.rong >= 4 && g.kc < g.rong / 2 + 0.1) return false;
      if (ganNha(x, z, 3.2) || trongCongTrinh(x, z, 0.6) || luoiVatCan.cham(x, z, 0.3)) return false;
      if (tx !== undefined && tz !== undefined && coVaCham) {
        const dx = x - tx; const dz = z - tz; const L = Math.hypot(dx, dz);
        if (L > 1e-4) {
          vDoTinh.set(tx, caoMat(tx, tz) + 0.9, tz); vHuongTinh.set(dx / L, 0, dz / L);
          const cham = vl.tiaTuongTinh(vDoTinh, vHuongTinh, L + 0.3);
          if (cham !== null && cham < L + 0.3) return false;
        }
      }
      return true;
    },
  };
  // Lan can Hồ Thủy Liêm (Phase 13) là vật cản.
  if (coVaCham) for (const l of lanCan) { await nhuongLuong(); vl.themLuoi(l.vaCham, Uint32Array.from({ length: l.vaCham.length / 3 }, (_, i) => i)); }
  // ---- NHIỀU NGƯỜI CHƠI (Phase 16): phòng chơi Durable Objects (`workers/phong`); kiosk thì không nối. Câu mẫu: máy chủ CMS hoặc mặc định.
  // Máy dev (localhost) không tự nối máy chủ thật - máy chủ từ chối nguồn lạ và mỗi lượt thử lại tốn hạn mức; `?nhieu=1` thì nối.
  const laMayDev = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  // MP1: máy dev thử với phòng CỤC BỘ (`wrangler dev` ở workers/phong): `?nhieu=1&phong=ws://localhost:<cổng>` - chỉ localhost.
  const phongDev = laMayDev ? /^ws:\/\/localhost:\d+$/.exec(thamSo.get('phong') ?? '')?.[0] : undefined;
  const PHONG_URL = LA_APP || kiosk || nhungChoi || thamSo.get('nhieu') === '0' || (laMayDev && thamSo.get('nhieu') !== '1') ? null : phongDev ?? PHONG_WSS;
  const cauMau = (): string[] => {
    return noiDungMayChu.cauMau ?? CAU_MAU_MAC_DINH;
  };
  // ---- Chống sao chép mức CÂN BẰNG (đợt 4 Phase G1, Q3): không menu chuột phải / không kéo ảnh trên khung chơi (ô nhập, hộp
  // thoại có chữ vẫn chọn / dán được); tín hiệu trình duyệt tự động chỉ GHI NHẬN về máy chủ, không khóa ai.
  hoi('#vung').addEventListener('contextmenu', (e) => { if (!(e.target as HTMLElement).closest('input, textarea, [contenteditable], #dia-danh-mo-ta, #dia-danh-don-vi')) e.preventDefault(); });
  hoi('#vung').addEventListener('dragstart', (e) => { if ((e.target as HTMLElement).tagName === 'IMG' || (e.target as HTMLElement).tagName === 'CANVAS') e.preventDefault(); });
  try {
    if (navigator.webdriver && !kiosk && !LA_APP && !sessionStorage.getItem('ban-do-3d.tin-hieu')) {
      sessionStorage.setItem('ban-do-3d.tin-hieu', '1');
      setTimeout(() => { void fetch('/api/tin-hieu', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loai: 'webdriver' }) }).catch(() => null); }, 8000);
    }
  } catch { /* riêng tư */ }
  let ghiSuKien: (s: Record<string, unknown>) => void = () => {};
  const { nhieuNguoi } = khoiTaiKhoanOffline(nc);
  let diCung: { id: number; ten: string; cho: number; loai: LoaiXe } | null = null;
  // MP2: xem `ngu-canh.ts` - bàn giao tay lái (hướng / tốc độ xe) và lệnh dừng theo đề nghị của khách.
  let nhanLai: { huong: number; toc: number } | null = null;
  let dungTheoKhach = false;
  let ganXin: number | null = null;
  let dangBong: DangBong = (() => { try { return docBong(kho?.getItem(KHOA_BONG)); } catch { return { ...BONG_MAC_DINH }; } })();
  let giayBong = (() => { try { return docGiayBong(kho?.getItem(KHOA_GIAY_BONG)); } catch { return GIAY_BONG_TOI_THIEU; } })();
  let bongToi: { s: THREE.Sprite; luc: number; song: number } | null = null;
  let truocTrenKhong = false;
  let khiBamPhimTat: (ma: string, e: KeyboardEvent) => void = () => {};
  let troChuyenNpc: () => boolean = () => false;
  let bamTrungNpc: NguCanh['bamTrungNpc'] = () => false;
  let khiNhaL = () => {};
  // U2 (f): do `khoiCaiDat` gán (thanh "Khoảng cách camera").
  let dongBoKcCam = () => {};
  // U3: trạng thái điều khiển khung trước (`loi/trang-thai-dieu-khien.ts`).
  let ttDieuKhien: TrangThaiDK = 'di-bo';
  // U3 (g): nháy pha (Passing) - mốc hết lượt; phím K / J; vẽ lại cụm nút đèn.
  let henPassing = 0;
  let passingKhung = 0;
  let passingDem = 0;
  let khiBamK = () => {};
  let khiBamJ = () => {};
  let veNutDen = () => {};
  let denDaVe: CheDoDen | null = null;
  let khiBamL = () => {};
  const KHOA_TU_XOAY = 'ban-do-3d.tu-xoay';
  let tuXoay = thamSo.get('xoay') !== '0' && (() => { try { return kho?.getItem(KHOA_TU_XOAY) !== '0'; } catch { return true; } })();
  let daVeKhungDau = false;
  const { nutXinDi, timChuXe, tenKhac, xuongDiCung, nguoiKhac, muiTen, raDa, vMuiTen, muiTenDap, vDap, may, vung, dk, kichVung, doiCo, moHop, quanLop } = khoiNhieuNguoi(nc);
  // MP2: đi chung xe - máy trạng thái thuần + hộp "Đi chung xe"; dựng SAU `khoiNhieuNguoi` (đọc `timChuXe` / `tenKhac` của nó).
  const diChung = khoiDiChungXe(nc);
  // NPC2: điều phối sự cố + đội NPC dịch vụ (đồ thị đường + lớp hình dựng TRỄ ở sự cố đầu tiên).
  const suCo = khoiSuCo(nc);
  // CT1: nút nổi "Đi cáp treo?" + hộp vé + thanh tiến độ (vòng lặp gọi `capTreoVe.capNhat()` mỗi khung).
  const capTreoVe = khoiCapTreoVe(nc);

  /*
   * U4 (b) (c) DI ĐỘNG BỀN (`giao-dien/ben-di-dong.ts`). Wake Lock xin NGAY ở đây - trước U4 chỉ xin sau khi tải xong nên màn tắt
   * giữa lúc tải (người dùng báo). `giuMan` nhả được để rảnh 30 phút thì hệ điều hành tự khóa màn.
   */
  const giuMan = batGiuManHinh();
  const benDiDong = ganBenDiDong(vung, khung as HTMLCanvasElement, giuMan, doiCo, t);

  let dungTayCam = false;
  let bamDi: { x: number; y: number; z: number; pha: 'tim' | 'di' | 'bay'; bay: boolean; xa: boolean; lap: number } | null = null;
  let dichMo = 0;
  let hanTim = 0;
  const { hud, hudFps, hudFpsO, hudCao, hudMangO, hudMang, hudGioO, hudGioSo, hudGhi, datCanhBaoRanh, bang, bangTen, bangLoai, bangMoTa, bangLienKet, bangAnh, bangNhan, veDonVi, moTenDiaDanh, trangThai, banDo, tdLl, tdXz, dhGio, dhBuoi, hudToaDo, dongHoTocEl, dhTocSo, dhTocKim, dhTocDen, dongHoToc, dhTocMin, dhTocBien, dhTocGiu, capNhatGoiY, hop, ds, oTim, dongDaGhe, bao, sanTai, dichDen, timDuong, theoDuong, camBamDi, hetGioTim, vDichCuoi, bayToiRa, huyBamDi, khoiTim } = khoiBangDiaDanh(nc);
  // ---- GÓC NHÌN (thứ ba / thứ nhất, phím V) và CHẾ ĐỘ (đi bộ / bay tự do, phím B) - hai trục riêng từ đợt 3 ngày 14/10/2026.
  // `viTriBay` = vị trí ĐẦU người đang bay: góc nhìn thứ nhất đặt camera ở đó, thứ ba đặt camera sau lưng. Thôi bay thì thả dù
  // (`du`) từ đúng chỗ đó xuống.
  let { goc: gocNhin, cheDo: cheDoDC } = tachCheDo(tuDaLuu?.camera);
  let du: Du | null = null;
  // Đợt 4 Phase A5: chế độ đèn xe (phím L / nút Đèn) và xe đang được gọi tới.
  // Đợt 5 P3: tắt / cos / pha, nhớ trên thiết bị (giá trị cũ "tự động" đọc thành tắt).
  let cheDoDen: CheDoDen = docCheDoDen((() => { try { return kho?.getItem('ban-do-3d.den-xe'); } catch { return null; } })());
  let denTruocGiu: CheDoDen | null = null;
  let daNhacDen = false;
  // Điều tốc (đợt 5 P3, `loi/toc-do.ts`): giữ tốc độ (m/s, null = tắt), giới hạn theo biển (Cài đặt), biển của đoạn đang đi (km/h).
  let giuToc: number | null = null;
  let denHauCuoi = false;
  let batGioiHan = (() => { try { return kho?.getItem('ban-do-3d.gioi-han-toc') !== '0'; } catch { return true; } })();
  let gioiHanDang: number | null = null;
  // Đợt 9 Q6 (Z12): tốc độ tối thiểu của tuyến đang chạy (studio đặt) - biển xanh trên đồng hồ.
  let toiThieuDang: number | null = null;
  let heSoMatDang = 1;
  let demGioiHan = 0;
  /** Nâng điểm nhìn của camera thứ ba lên tới mặt (chỉ móc chụp ảnh khuôn mặt dùng). */
  let nangNhinMat = 0;
  let goiXe: GoiXe | null = null;
  // Đợt 9 Q2 (Z19): tư thế người trong pha lên xe (ghi lại mỗi khung, không cấp phát) + camera quay dần ra sau xe.
  const tuTheLen: TuTheLen = { x: 0, z: 0, nang: 0, huong: 0, ngoi: false, k: 0 };
  let xoayLen: { tu: number; den: number; ngTu: number; t: number; dai: number } | null = null;
  let giuDenTu = -1;
  let loaiDu: LoaiDu = 'luon';
  let xemDuNv = false;
  let heSoLui = 0;
  let kcCam = 9;
  const viTriBay = new THREE.Vector3();
  const nghiengBay: [number, number] = [0, 0];
  /**
   * MỌI lượt dịch chuyển (địa danh, bản đồ lớn, thoát kẹt, phép thử) đi qua đây: đặt nhân vật xuống VÀ kéo camera bay theo. Trước
   * 13/10/2026 mỗi nơi tự gọi `vl.dichChuyen` nên ở chế độ bay mũi tên bản đồ nhỏ nhảy tới nơi mà cảnh 3D đứng nguyên.
   */
  const denNoi = (x0: number, z0: number) => {
    huyLap();
    // Đợt 8 P2 (Y18): ngoài xã thì kẹp về ranh giới gần nhất (ra ngoài chỉ bằng tự đi); trúng nhà thì dò ra chỗ trống gần nhất.
    const [x, z] = choTha(ranh, x0, z0, (a, b) => vl.matDuoi(a, b, caoTai(d, a, b) + 80), (a, b) => caoTai(d, a, b));
    const y = sanTai(x, z);
    vl.dichChuyen(x, y, z);
    du = null;
    const c = bayToi({ x, y, z }, dk.xoay, dk.ngang90, sanTai);
    viTriBay.set(c.x, c.y, c.z);
  };
  // ---- GHI NHỚ VỊ TRÍ: mỗi 5 giây và lúc rời trang / chuyển thẻ (điện thoại hay đóng thẻ mà không phát `pagehide` kịp).
  let daXoa = false;
  const ghiViTri = () => {
    if (kiosk || daXoa || nhungChoi) return;
    const q = vl.viTri();
    // Đang bị đẩy ngược ở ranh giới thì tọa độ vật lý có thể nằm NGOÀI xã trong một khung hình: không ghi chỗ đó.
    if (!trongVungChoi(ranh, q.x, q.z)) return;
    luuViTri(kho, { x: q.x, z: q.z, huong: nv.rotation.y, xoay: dk.xoay, phuongTien, camera: gopCheDo(gocNhin, cheDoDC) });
  };
  window.addEventListener('pagehide', ghiViTri);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') ghiViTri(); });
  let nguonDaDat = false;
  let buocTruoc = 0;
  let met = 0;
  const gioEp = gioTuUrl(window.location.search);
  let cheDoGio: CheDoGio = gioEp !== null || nhungChoi ? 'co-dinh' : kiosk ? 'thiet-bi' : docCheDoGio(kho);
  let gio = gioEp ?? (nhungChoi ? 10.5 : gioThietBi(new Date()));
  const { moDs, hopCaiDat, capNhatGhiChu, amThanh2, oNhac, datAmLuong, hopHd, chepLienKet, oGio, nhanGio } = khoiCaiDat(nc);

  // ---- Modal "Nhân vật của bạn" v2 (đợt 4 Phase B4): thẻ Cơ bản / Mặt / Biểu cảm / Tóc / Trang phục / Lưu; mọi ô đổi là nhân vật
  // đổi ngay + ghi một bước vào lịch sử hoàn tác. Phần thuần (lịch sử, ngẫu nhiên, ô lưu) ở `loi/nhan-vat-modal.ts`.
  let heSoKcNv = 1;
  let huongLucMo = 0;
  let chuyen: { p: THREE.Vector3; q: THREE.Quaternion; t: number; dai: number; xong?: () => void } | null = null;
  let lechXemDich: [number, number] = [0, 0];
  let nvSapMo = false;
  let xoayMo: { tu: number; den: number; ngTu: number; t: number; dai: number } | null = null;
  const { hopNv, khungXem, denMatNv, vChuyenDich, qChuyenDich, vChoNgoi, lechXem, lechXemTu, giamCdCam, batChuyenCanh, moHopNvNgay, moTaoNv } = khoiNhanVatModal(nc);
  khoiNguoiDangChoi(nc); // NV1

  // ---- Phương tiện: nút mở MENU tám lựa chọn (Phase 7); phím X vẫn đổi vòng (`THU_TU_PT`).
  const nutXe = hoi('#doi-xe');
  if (tuDaLuu) phuongTien = tuDaLuu.phuongTien;
  // Đang bay / đang thả dù thì không lên xe được. Đang đi bộ thì nút ghi "Chọn phương tiện" - chữ "Đi bộ" thuộc nút chế độ.
  const khongLenXe = () => cheDoDC === 'bay' || du !== null;
  // Chọn xe khi đang ĐI BỘ trên cạn: xe chạy tới từ phía sau rồi người đi tới cửa lên xe (đợt 4 Phase A5). Đang lái thì đổi ngay.
  const chonXe = (ma: PhuongTien) => {
    huyLap();
    if (ma === 'di-bo') { phuongTien = 'di-bo'; goiXe = null; return; }
    if (phuongTien === 'di-bo' && !tour && !vl.dangBoi() && oHoatCanhXe.checked) { const q = vl.viTri(); goiXe = batDauGoi(ma, q.x, q.z, nv.rotation.y); return; }
    phuongTien = ma;
  };
  const oHoatCanhXe = hoi<HTMLInputElement>('#hoat-canh-xe');
  let boViPham: { buoc: (m: { t: number; x: number; z: number; toc: number; fx: number; fz: number; laiXe: boolean; xe?: ReadonlyArray<{ x: number; z: number; fx: number; fz: number; toc: number }> }) => Array<{ loai: string; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }> } | null = null;
  let demVp = 0;
  let viTriQd: { x: number; z: number } | null = null;
  let metQd = 0;
  const { oNhacVp, hienViPham, buocNpc, npcGoi } = khoiViPhamNpc(nc);
  let henBayXe = 0;
  const { menuXe, doiXe, xuongXe, menuCamera, doiCamera, loiBayXe, dongBayXe } = khoiPhuongTien(nc);
  let dongTac: MaDongTac | 'khong' = 'khong';
  let cuChiMetDang: 'lau-mo-hoi' | 'tho-doc' | 'nhin-quanh' | null = null;
  let giayCuChiMet = 0;
  let phaDongTac = 0;
  let henNhay = 0;
  let kVao = 0;
  let raTu: MaDongTac | null = null;
  let choSau: MaDongTac | null = null;
  let veMinhHoaTre = () => {};
  let laiGiaoDien: boolean | null = null;
  const { traMatLap, xongLap, roiBay, menuCheDo, thoiDongTacNay, chonDongTac, menuDongTac, hinhDay, day, doiCheDo, chonKieuLai, nutChay, nutNhay } = khoiBay(nc);

  let tangTocCham = false;
  let lopBay: boolean | null = null;
  let giayRoi = 0;
  let tranFpsRanh = 0;
  let tourCuaKiosk = false;
  const { datNutNguCanh, anGiaoDien, tienDoTour, dungTour, giamChuyenDong, batTour, datGiuToc, doiNacGiu, datNutTourDu, choKiosk } = khoiGiaoDienNhanh(nc);

  let chupAnh = false;
  let thuyVan: import('./giao-dien/thuy-van').LopThuyVan | null = null;
  let manDen = false;
  let checkinCon = 0;
  let checkinDaChup = false;
  let flashCon = 0;
  let anhVaoAlbum = false;
  let cheDoAnh: { khung: (dt: number) => void; veKhung: () => void; dong: () => void } | null = null;
  let quayPhim: { ap: () => void; sauVe: () => void; dong: () => void; dangGhi: () => boolean } | null = null;
  let cskvDangNoi: (typeof dsCskv)[number] | null = null;
  const { album, denFlash, vFlash, mayAnh, loeManHinh, bayVaoAlbum } = khoiChupQuay(nc);
  const { dsCskv, cskvBiThay, hoiThoai, dlMayChuCskv, hopBanDo, banDoLon, moBanDo, nutYeuThich, nutNghe, coGiong, dungDoc } = khoiCanhSat(nc);

  /*
   * U4 (a) MENU NGỮ CẢNH: chuột phải (PC, bấm một lần) / chạm giữ 500 ms -> menu nổi tại điểm bấm. Cây mục do
   * `loi/menu-ngu-canh.ts` sinh theo TRẠNG THÁI điều khiển (U3), vị trí do ngăn xếp lớp nổi (U2) kẹp trong khung nhìn.
   */
  const menuNC = ganMenuNguCanh(vung, quanLop, () => ({
    tt: ttDieuKhien,
    xe: THU_TU_PT.filter((x) => x !== 'di-bo').map((ma) => ({ ma, nhan: t(NHAN_PT[ma]) })),
    dangTour: tour !== null,
    coTour: poi.length > 0,
  }), (ma, maCon) => {
    if (ma === 'chon-xe' && maCon) chonXe(maCon as PhuongTien);
    else if (ma === 'goi-taxi') chonXe('o-to');
    else if (ma === 'di-bo') { if (cheDoDC === 'bay' || du) doiCheDo(); else xuongXe(); }
    else if (ma === 'bay') doiCheDo();
    else if (ma === 'chup-anh') hoi<HTMLButtonElement>('#chup-anh').click();
    else if (ma === 'tour') { if (tour) dungTour(); else batTour(); }
    else if (ma === 'ban-do') moBanDo();
    else if (ma === 'cai-dat') hoi<HTMLButtonElement>('#mo-cai-dat').click();
  }, t, bao);

  // Phase T2: hai HÀM KHAI BÁO (được nâng - phía trên gọi tới) giữ ở main, ngoài các khối tách ra module.
  /** Hủy SẠCH (lên xe / gọi xe / động tác / dịch chuyển / tạo nhân vật trong lúc lắp): không bay, cất chong chóng, trả góc nhìn. */
  // Khai báo HÀM (được nâng): `denNoi` / `chonXe` ở phía trên gọi tới.
  function huyLap(): void {
    if (!lap) return;
    const l = lap;
    lap = null; kLap = null;
    traMatLap(l);
    chongChong?.datCanh(null);
  }
  function nhinMat(kc = 0.75): void {
    // Hướng MẶT đo thật: lưới mắt nằm trước tâm đầu (mô hình thật còn quay nửa vòng bên trong nên không suy từ nv.rotation.y được).
    let xoay = nv.rotation.y;
    const dau = nvThat?.soDo().dau;
    let mat: THREE.Vector3 | null = null;
    nvThat?.nhom.traverse((o) => { if (!mat && o.name.startsWith('mat') && (o as THREE.Mesh).isMesh) { const b = new THREE.Box3().setFromObject(o); mat = b.getCenter(new THREE.Vector3()); } });
    if (dau && mat) xoay = Math.atan2((mat as THREE.Vector3).x - dau.x, (mat as THREE.Vector3).z - dau.z);
    dk.xoay = xoay; dk.ngang90 = 0.02; dk.khoangCach = kc; dk.lucKeo = performance.now() + 1e9; nangNhinMat = 0.3;
  }
  const { coHopMo } = khoiDieuKhienPhim(nc);

  let truoc = -1;
  let lxThan = { x: 0, v: 0 };
  let khung1s = 0;
  let giayChuaGhi = 0;
  let moc1s = performance.now();
  let trongLanCuoi = { x: bx, z: bz };
  let poiDangHien: Poi | null = null;
  let toSang: import('./the-gioi/to-sang-toa').ToSangToa | null = null;
  let phaBuoc = 0;
  let bienDoBuoc = 0;
  const { vCamThu, nhatKyTuThe, nhatKy, vong } = khoiVongLap(nc);
  // T2: móc phép thử + chơi nhúng không trả gì cho main -> nạp TRỄ (bù phần getter `nc` thêm vào gói khởi động). Móc vẫn có trước
  // khung hình đầu: lời hứa xong trong lúc chờ mô hình nhân vật bên dưới.
  void import('./tro-choi/moc-thu').then((m) => m.khoiMocThu(nc)).catch((e) => baoLop('moc-thu', e));

  // Chờ mô hình nhân vật của cả hai giới (người chơi + người qua lại) rồi mới mở cảnh: không còn cảnh hình khối đổi sang người thật.
  giaiDoan = 'nhan-vat';
  if (boNv) await Promise.all([boNv.nap('nam'), boNv.nap('nu')]);
  // Mọi ô chọn đã có đủ lựa chọn: đổi sang ô chọn tự vẽ (quay theo vùng chơi trên điện thoại cầm dọc).
  nangCapMoiOChon(document, vung);
  // G1 (22/10/2026): IM LẶNG - bỏ lời nhắc "Thêm vào Màn hình chính" trong trò chơi; nút "Cài như ứng dụng" ở trang giới thiệu (G2).
  // Chế độ an toàn / lớp studio hỏng: nói cho người chơi biết vì sao thiếu đồ vật (đã báo đội phát triển).
  if (anToan) window.setTimeout(() => bao(t('Chế độ an toàn: tạm ẩn các thay đổi mới của bản đồ do gặp lỗi. Đội phát triển đã được báo.')), 1500);
  else if (lopHong.length) window.setTimeout(() => bao(t('Một vài lớp bản đồ chưa hiển thị được và đã được báo cho đội phát triển.')), 1500);
  // Cây quanh chỗ vào cảnh dựng trước bước biên dịch, không thì vật liệu cây biên dịch ở khung đầu.
  cay?.capNhat(new THREE.Vector3(bx, 0, bz), THAM_SO[nc.muc].tamCay);
  // LO-0130: biên dịch shader trong lúc màn tải còn hiện, trình duyệt làm ở luồng khác - vào cảnh không khựng từng vật liệu.
  if (mauMoi) await import('./tai-nguyen/quan-ly').then((q) => q.bienDichTruoc(ve, canh, may)).catch(() => undefined);
  xongTai();
  giaiDoan = 'chay';
  // ---- THỦY VÂN + MÃ TRUY VẾT (B1) + CHỐNG SAO CHÉP / DEVTOOLS (B2): nạp trễ sau khi vào cảnh; cấu hình ở studio thẻ Bảo mật.
  // Màn đen DevTools: dừng vẽ + tắt âm, đóng thì khôi phục theo công tắc âm thanh.
  window.setTimeout(() => {
    const trangBm = nhungChoi ? 'nhung' : 'tro-choi';
    const khiManDen = (mo: boolean) => {
      manDen = mo;
      const co = !mo && hoi<HTMLInputElement>('#am-thanh').checked;
      amThanh.bat(co); amThanh2.bat(co);
    };
    // B3: kết nối bị chặn (API 403 / phòng chơi 4003) -> dừng vẽ + tắt âm như màn đen, không khôi phục trong phiên này.
    // /api/toi thường trả TRƯỚC mốc này: màn đã có thì dừng ngay.
    addEventListener('ket-noi-bi-chan', () => khiManDen(true));
    if (document.getElementById('ket-noi-bi-chan')) khiManDen(true);
    if (!LA_APP) void import('./bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: trangBm, phienBan: __PHIEN_BAN__, nguon: m.nguonCongKhai(trangBm), maSan: tvTai.ma, khiManDen, guiTinHieu: true }))
      .then((b) => { thuyVan = b.thuyVan; }).catch(() => undefined);
  }, 1200);
  try { sessionStorage.removeItem(KHOA_DA_THU_AN_TOAN); } catch { /* riêng tư */ }
  requestAnimationFrame(taoVongBen({
    motKhung: vong,
    datLich: (v) => { requestAnimationFrame(v); },
    khiLoi: (e) => guiBaoLoi(e, true, 'chay'),
    khiHong: () => hienMoLai(vung, 'Trò chơi gặp lỗi và không chạy tiếp được.', () => undefined),
  }));
  // Lần đầu vào: hướng dẫn nhanh (bỏ qua được) rồi tới màn tạo nhân vật (mục 5.1, 7.3).
  const KHOA_HD = 'ban-do-3d.da-xem-huong-dan';
  const daXemHd = (() => { try { return kho?.getItem(KHOA_HD) === '1'; } catch { return true; } })();
  if (kiosk || nhungChoi) { /* màn hình công cộng / chơi trong bản đồ nhúng: không hỏi gì, vào thẳng cảnh */ } else if (!daXemHd) {
    try { kho?.setItem(KHOA_HD, '1'); } catch { /* riêng tư: bỏ qua */ }
    hopHd.addEventListener('close', () => { if (!daLuu) moTaoNv(); }, { once: true });
    moHop(hopHd);
  } else if (!daLuu) moTaoNv();
  // ---- VÀNH ĐAI 5 KM làm CẢNH XA (kế hoạch R4, 22/10/2026): chỉ hình (không vật lý - người chơi vẫn chơi trong xã), nạp trễ sau khi vào
  // game, tắt ở mức Thấp; sửa địa hình của studio áp lên vành như lõi. Thay khoảng trống ngoài lưới địa hình của xã.
  let soVanh = -1;
  if (muc !== 'thap' && !anToan) window.setTimeout(() => {
    void import('./ban-do/vanh-dai').then(async (m) => {
      const v = await m.napVanhDai(d, false, tg?.suaDat ?? []);
      if (!v) return;
      await bienDichLop(v.diaHinh);
      canh.add(v.diaHinh);
      soVanh = v.diaHinh.children.length;
    }).catch((e) => baoLop('vanh-dai', e));
  }, 3000);
  (window as any).__vanh = () => soVanh;
  if (nhungChoi) void import('./tro-choi/choi-nhung').then((m) => m.khoiChoiNhung(nc)).catch((e) => baoLop('choi-nhung', e));
  // Bộ đệm ngoại tuyến (mục 10.1): chỉ ở bản phát hành - ở máy dev nó giữ lại mô-đun cũ của Vite.
  if (import.meta.env.PROD && !LA_APP && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* không có cũng chạy */ });
};

khoiDong().catch((e) => {
  guiBaoLoi(e);
  const b = taoBaoLoi(e, { giaiDoan, ban: BAN, ua: navigator.userAgent, anToan });
  const daThu = (() => { try { return sessionStorage.getItem(KHOA_DA_THU_AN_TOAN) === '1'; } catch { return true; } })();
  // Dữ liệu studio làm hỏng khởi động -> tự mở lại MỘT lần bỏ gói thế giới (người chơi vẫn vào được thế giới gốc).
  if (nenThuAnToan({ coGoiTheGioi, anToan, daThu, loai: b.loai })) {
    try { sessionStorage.setItem(KHOA_DA_THU_AN_TOAN, '1'); } catch { /* riêng tư */ }
    const u = new URL(window.location.href); u.searchParams.set('an-toan', '1');
    window.setTimeout(() => window.location.replace(u.toString()), 400); // chờ báo lỗi (keepalive) rời trang
    manTai.chu([t('Đang mở lại ở chế độ an toàn...')]);
    return;
  }
  manTai.loi(`${t('Không khởi động được bản đồ 3D.')} ${t(CHU_LOI[b.loai])} (${b.thongDiep.slice(0, 120)})`);
  const hang = document.createElement('p'); hang.className = 'tai-nut';
  const nut = (chu: string, lam: () => void) => { const n = document.createElement('button'); n.type = 'button'; n.textContent = chu; n.addEventListener('click', lam); hang.append(n); };
  nut(t('Thử lại'), () => { try { sessionStorage.removeItem(KHOA_DA_THU_AN_TOAN); } catch { /* riêng tư */ } window.location.reload(); });
  if (coGoiTheGioi && !anToan) nut(t('Chế độ an toàn'), () => { const u = new URL(window.location.href); u.searchParams.set('an-toan', '1'); window.location.assign(u.toString()); });
  if (anToan) nut(t('Thoát chế độ an toàn'), () => { const u = new URL(window.location.href); u.searchParams.delete('an-toan'); window.location.assign(u.toString()); });
  hoi('#tai .tai-khoi')?.append(hang);
});
