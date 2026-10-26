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
import { boKhung, cheDoPin, giamHieuUngMacDinh, mucSauDoDau, nenTaiLaiSauMat, nenTaiNgam, nenToanManHinh, phanHang } from './loi/thiet-bi';
import { nguoiDuocNhin } from './loi/npc-tat-dinh';
import { heSoTocSauVa, kieuDo, loaiCuaMa } from './loi/pha-huy';
import { CHO_TRA_LOI, aiChoXin, laXe, ptDiCung, viTriGhe, xuLyXin } from './loi/di-cung';
import { KHOA_TEN_TREN_KHONG, NHAN_MUC, THAM_SO, doanMuc, hopLe, tamNhanTrenKhong, taoBoThichUng, tiLeDiemAnhThat, type LuaChon, type MucDoHoa, type ThayDoi } from './loi/chat-luong';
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
import { benConMo, boCuc, doiTruc, mucFps } from './loi/bo-cuc';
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
import { dungBangTen, dungCapTreo, dungLanCan, dungVenDuong } from './the-gioi/ha-tang';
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
// Kế hoạch U1 (23/10/2026): thủy vân màn tải LUÔN HIỆN + xin mã truy vết sớm (lớp B1 sau khi vào cảnh dùng lại mã này).
const tvTai = ganThuyVanTai(hoi('#tai'), { trang: nhungChoi ? 'nhung' : 'tro-choi', phienBan: __PHIEN_BAN__ });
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
    if (!import.meta.env.PROD) return; // máy dev không có Worker
    void fetch('/api/bao-loi', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).catch(() => undefined);
  } catch { /* báo lỗi không bao giờ được làm hỏng thêm */ }
};
window.addEventListener('error', (ev) => guiBaoLoi(ev.error ?? ev.message, true, 'chay'));
window.addEventListener('unhandledrejection', (ev) => guiBaoLoi(ev.reason, true, 'chay'));
/** Lớp TUỲ CHỌN (dữ liệu studio): hỏng thì ghi tên, báo về máy chủ, trả `macDinh` - không bao giờ chặn khởi động. */
const baoLop = (ten: string, e: unknown): void => { lopHong.push(ten); guiBaoLoi(e, true, 'lop-studio'); };
const thuLop = <T,>(ten: string, fn: () => T, macDinh: T): T => { try { return fn(); } catch (e) { baoLop(ten, e); return macDinh; } };

const khoiDong = async (): Promise<void> => {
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
  const boTuDong = taoBoThichUng(hang.muc, hang.tran);
  let muc: MucDoHoa = luaChon === 'tu-dong' ? boTuDong.trangThai().muc : luaChon;
  let heSoPhanGiai = 1;
  let khoaFps = 0;
  let soLanMatNguCanh = 0;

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
  tvTai.datGpu(tenGpu ?? docTenGpu(ve.getContext()));
  // Mất ngữ cảnh đồ họa (GPU reset, máy hết bộ nhớ, tab nền lâu trên iOS): three.js tự giữ + khôi phục; báo người chơi + máy chủ.
  // O2: trả ngữ cảnh thì về Thấp (thường là hết bộ nhớ GPU) - chọn tay cũng hạ trong phiên (không ghi đè lựa chọn đã lưu); mất nhiều lần
  // hoặc chờ lâu thì mời tải lại.
  let lucMatNguCanh = 0;
  let henMat = 0;
  const moiTaiLai = () => { hoi('#thong-bao').textContent = t('Đồ họa không khôi phục được - hãy tải lại trang.'); hoi('#thong-bao').hidden = false; };
  khung.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    soLanMatNguCanh += 1;
    lucMatNguCanh = performance.now();
    guiBaoLoi(new Error('WebGL context lost'), true, 'chay');
    hoi('#thong-bao').textContent = t('Mất kết nối đồ họa - đang khôi phục...');
    hoi('#thong-bao').hidden = false;
    clearTimeout(henMat);
    if (nenTaiLaiSauMat(soLanMatNguCanh, 0)) moiTaiLai();
    else henMat = window.setTimeout(moiTaiLai, 10500);
  });
  khung.addEventListener('webglcontextrestored', () => {
    clearTimeout(henMat);
    if (nenTaiLaiSauMat(soLanMatNguCanh, (performance.now() - lucMatNguCanh) / 1000)) return;
    hoi('#thong-bao').hidden = true;
    apThayDoi(boTuDong.matNguCanh());
    luaChon = 'tu-dong';
    chonMucUi?.();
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
  const sTroi = { may: 0.5, mayToi: 0, choi: 0, cauVong: 0 };
  let ttTroiTruoc = 'quang';
  let lucTanh: number | null = null;
  const thamVom = { trang: new THREE.Vector3(0, 1, 0), tam: new THREE.Vector3(), chanTroi: new THREE.Color(), nen: new THREE.Color(), matTroi: new THREE.Vector3(), tg: 0, may: 0, mayToi: 0, choi: 0, sao: 0, sang: 1, phaTrang: 0.5, cauVong: 0 };
  // Mức Thấp (máy yếu) giữ trời cũ (màu nền + đĩa mặt trời / sao) - shader mây phủ cả màn hình tốn nhất ở GPU yếu.
  if (muc !== 'thap') setTimeout(() => {
    void import('./the-gioi/vom-troi').then((m) => { vomTroi = m.dungVomTroi(muc === 'cao'); canh.add(vomTroi.luoi); troiSao.nhom.visible = false; }).catch(() => null);
  }, 1500);
  const vHuongTroi = new THREE.Vector3();
  // Đợt 8 P5: hướng mặt trời THẬT (đêm ở dưới đất) cho bầu trời; `vHuongTroi` là hướng nguồn sáng (đêm = trăng) cho bóng / nắng.
  const vMatTroiThat = new THREE.Vector3();
  const doDau: number[] = [];
  let giayDaChay = 0;
  /** Cài đặt cập nhật ô chọn mức + ghi chú (gán khi dựng hộp Cài đặt) - cho lúc mất ngữ cảnh chuyển sang Tự động. */
  let chonMucUi: (() => void) | null = null;
  const apMuc = (m: MucDoHoa, heSo = 1) => {
    muc = m;
    heSoPhanGiai = heSo;
    bong.datMuc(m);
    const ts = THAM_SO[m];
    ve.setPixelRatio(tiLeDiemAnhThat(window.devicePixelRatio, m, heSo));
    datHeSoLod(diaHinh, ts.heSoLod);
    if (canh.fog instanceof THREE.Fog) { canh.fog.far = ts.tamNhin; canh.fog.near = ts.tamNhin * 0.1; }
  };
  const apThayDoi = (d: ThayDoi) => {
    apMuc(d.muc, d.heSo);
    (window as any).__chatLuong.doi.push(`${d.lyDo}:${d.muc}:${d.heSo}`);
  };
  (window as any).__chatLuong = { hang, doi: [] as string[], trangThai: () => ({ luaChon, muc, heSo: heSoPhanGiai, tiLe: ve.getPixelRatio(), tran: boTuDong.tran(), khoaFps, matNguCanh: soLanMatNguCanh }) };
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
  const tgw = await dungTheGioi({ d, mt, ranh, tg, tgMod, dlNuoc, dlDuongTho, dlPoi, dlMayChu, thuLop, baoLop, cb, canh, anh, dlNha, dlCapTreo, muc, mauMoi, vaCham: (o) => { if (themVaCham) themVaCham(o); else choVaCham.push(o); } });
  const {
    caoMat, vatLieuUot, vlNuoc, hinhDuongVl, hinhPcVl, hinhHtVl, hinhBacVl, lomHH, heSoHH, capNhatChay, viTriCongTrinh, soCongTrinhDoi, trongCongTrinh,
    nhaOsm, luoiNhaOsm, congTrinh, hinhCongTrinh, kichNha, nhaMauTho, nhaMau, ganNha, cay, vaoRuong, thamCo, ruong, thungRac, rac, camRac, dsQuan,
    capTreo, venDuong, luoiVatCan, bangTenDd, poiBang, huongBangTen, diaDanh, khuDanCu, lanCan,
  } = tgw;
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
  let diCap: { k: number } | null = null;
  const nutLenCap = hoi('#len-cap');
  nutLenCap.addEventListener('click', () => {
    if (!capTreo || diCap) return;
    // Lên cabin sắp tới ga gần nhất theo đúng chiều rời ga đó.
    const q = vl.viTri();
    const tg0 = (window as any).__tg as number;
    let tot = 0; let kc = Infinity;
    for (let k = 0; k < 18; k += 1) { const c = capTreo.sanCabin(k, tg0); const dd = Math.hypot(c.x - q.x, c.z - q.z); if (dd < kc) { kc = dd; tot = k; } }
    diCap = { k: tot };
    xuongXe();
    bao(t('Đang đi cáp treo'));
  });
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
      canh, caoMat, thung: thungRac, datThung: (i, tt) => rac.datThung(i, tt), datCong: (l, i, g, ux, uz) => venDuong.datCong(l, i, g, ux, uz),
      cot: (l, i) => venDuong.cotVat(l, i), tatVatCan: (ma, co) => { luoiVatCanSom?.tat(ma, co); datLaiTru(); }, manhVo: (...a) => phatManhVo(...a),
    })));
    void napPhaHuy.then((l) => l.them(v));
  };
  const luoiVatCanSom: import('./loi/ne-vat-can').LuoiVatCan | null = luoiVatCan;
  const datLaiTru = () => { viTriTru = { x: 1e9, z: 1e9 }; };
  let nghiengPhanLuc = 0;
  let chiTayDang = false;
  let tranXeY: number | null = null;
  const phatManhVo = (x: number, y: number, z: number, hx: number, hz: number, so: number, toc: number) => {
    if (manhVo) { manhVo.phat(x, y, z, hx, hz, so, toc); return; }
    if (dangNapManhVo) return;
    dangNapManhVo = true;
    void import('./the-gioi/manh-vo').then((m) => { manhVo = m.dungManhVo(); canh.add(manhVo.nhom); manhVo.phat(x, y, z, hx, hz, so, toc); });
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

  // ĐIỂM VÀO (Phase 1 đợt 13/10): liên kết chia sẻ `?x=&z=` -> vị trí thiết bị này đã lưu -> trụ sở UBND xã -> cổng khu du lịch.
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
  const diemVao = chonDiemVao({ lienKet: kepDiem(docLienKet(window.location.search)), daLuu: kepDiem(viTriLuu), ...cacMoc }, trongXaTai);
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
  if (coVaCham) for (const l of lanCan) vl.themLuoi(l.vaCham, Uint32Array.from({ length: l.vaCham.length / 3 }, (_, i) => i));
  // ---- NHIỀU NGƯỜI CHƠI (Phase 16): phòng chơi Durable Objects (`workers/phong`); kiosk thì không nối. Câu mẫu: máy chủ CMS hoặc mặc định.
  // Máy dev (localhost) không tự nối máy chủ thật - máy chủ từ chối nguồn lạ và mỗi lượt thử lại tốn hạn mức; `?nhieu=1` thì nối.
  const laMayDev = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  const PHONG_URL = kiosk || nhungChoi || thamSo.get('nhieu') === '0' || (laMayDev && thamSo.get('nhieu') !== '1') ? null : 'wss://ban-do-3d-phong.dieuhanhcongviecxanuicam.workers.dev';
  const cauMau = (): string[] => {
    return noiDungMayChu.cauMau ?? CAU_MAU_MAC_DINH;
  };
  // ---- Chống sao chép mức CÂN BẰNG (đợt 4 Phase G1, Q3): không menu chuột phải / không kéo ảnh trên khung chơi (ô nhập, hộp
  // thoại có chữ vẫn chọn / dán được); tín hiệu trình duyệt tự động chỉ GHI NHẬN về máy chủ, không khóa ai.
  hoi('#vung').addEventListener('contextmenu', (e) => { if (!(e.target as HTMLElement).closest('input, textarea, [contenteditable], #dia-danh-mo-ta, #dia-danh-don-vi')) e.preventDefault(); });
  hoi('#vung').addEventListener('dragstart', (e) => { if ((e.target as HTMLElement).tagName === 'IMG' || (e.target as HTMLElement).tagName === 'CANVAS') e.preventDefault(); });
  try {
    if (navigator.webdriver && !kiosk && !sessionStorage.getItem('ban-do-3d.tin-hieu')) {
      sessionStorage.setItem('ban-do-3d.tin-hieu', '1');
      setTimeout(() => { void fetch('/api/tin-hieu', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loai: 'webdriver' }) }).catch(() => null); }, 8000);
    }
  } catch { /* riêng tư */ }
  // ---- Cài ứng dụng (PWA, đợt 4 Phase G4): trình duyệt phát `beforeinstallprompt` ngay khi nạp trang - giữ lại, hiện nút trong
  // thẻ "Dữ liệu và riêng tư". iOS không có sự kiện này: hướng dẫn "Thêm vào Màn hình chính".
  {
    let moiCai: (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null = null;
    const dangCai = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as any).standalone === true;
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); moiCai = e as typeof moiCai; hoi('#cai-ung-dung-hang').hidden = false; });
    hoi('#cai-ung-dung').addEventListener('click', async () => {
      if (!moiCai) return;
      await moiCai.prompt();
      const kq = await moiCai.userChoice;
      if (kq.outcome === 'accepted') { hoi('#cai-ung-dung-hang').hidden = true; bao(t('Đã cài ứng dụng.')); }
      moiCai = null;
    });
    addEventListener('appinstalled', () => { hoi('#cai-ung-dung-hang').hidden = true; });
    hoi('#cai-ios').hidden = dangCai || !/iPhone|iPad|iPod/.test(navigator.userAgent);
  }
  // ---- Dữ liệu offline (đợt 4 Phase E3): gói trong Cache API (bộ đệm riêng `ban-do-3d-goi`, sw.js tìm thấy qua caches.match). Module nạp trễ khi mở thẻ; đã cài gói thì
  // tự cập nhật nền (sau khi trang chạy ổn) khi có bản phát hành mới - áp dụng ở lần mở trang sau, không tráo mã giữa ván.
  if ('caches' in window && !kiosk) {
    const nap = () => Promise.all([import('./giao-dien/goi-offline'), fetch('/offline-manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
    // Giao diện thẻ "Dữ liệu và riêng tư" ở module nạp trễ (giữ gói khởi động dưới trần 300 kB).
    const theDuLieu = () => import('./giao-dien/the-du-lieu').then((m) => m.ganTheDuLieu({ hoi, t, bao, kho, nap }));
    // Đợt 9 Q4 (Z26): TẢI NGẦM mọi gói offline (không hộp thoại) khi Wi-Fi / mạng không đo lưu lượng - bắt đầu 20 giây sau khi vào
    // (để phần đang cần tải trước), dừng ngay khi đổi sang 4G / bật Tiết kiệm dữ liệu / tắt công tắc; lần sau tải tiếp phần thiếu.
    const oTaiNgam = hoi<HTMLInputElement>('#tai-ngam');
    try { oTaiNgam.checked = kho?.getItem('ban-do-3d.tai-ngam') !== '0'; } catch { /* riêng tư */ }
    oTaiNgam.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.tai-ngam', oTaiNgam.checked ? '1' : '0'); } catch { /* riêng tư */ } if (oTaiNgam.checked) void taiNgam(); });
    const duocTaiNgam = () => nenTaiNgam((navigator as any).connection, window.matchMedia('(pointer: coarse)').matches, !oTaiNgam.checked) && navigator.onLine;
    let dangTaiNgam = false;
    const taiNgam = async () => {
      if (dangTaiNgam || !('caches' in window) || !duocTaiNgam()) return;
      dangTaiNgam = true;
      try {
        const [m, tho] = await nap();
        const dm = m.docDanhMuc(tho);
        if (!dm) return;
        const ql = m.taoQuanLyGoi({ caches, fetch: (...a) => fetch(...a), goc: location.origin });
        let xong = true;
        for (const g of dm.goi) if ((await ql.tai(g, () => {}, () => !duocTaiNgam())) !== 'xong') { xong = false; break; }
        if (xong) { try { kho?.setItem('ban-do-3d.offline-ban', dm.ban); } catch { /* riêng tư */ } void ql.donCu(dm); }
        trangThaiTaiNgam = xong ? 'xong' : 'dung';
      } catch { trangThaiTaiNgam = 'loi'; } finally { dangTaiNgam = false; }
    };
    let trangThaiTaiNgam: 'chua' | 'xong' | 'dung' | 'loi' = 'chua';
    (window as any).__thietBi = () => ({ gpu: tenGpu, muc, doDau: [...doDau], luaChon });
    (window as any).__taiNgam = () => ({ duoc: duocTaiNgam(), dang: dangTaiNgam, trang: trangThaiTaiNgam });
    if (!kiosk) window.setTimeout(() => { void taiNgam(); }, Number(thamSo.get('tai-ngam-sau') ?? 20000));
    (navigator as any).connection?.addEventListener?.('change', () => { void taiNgam(); });
    hoi('#cd-the-du-lieu').addEventListener('click', () => { void theDuLieu().then((x) => x.veOffline()); });
    // Cập nhật nền: đã từng cài gói và bản phát hành đổi -> tải phần đổi sau 30 s (không tranh băng thông lúc vào game).
    let banDaCai: string | null = null; try { banDaCai = kho?.getItem('ban-do-3d.offline-ban') ?? null; } catch { /* riêng tư */ }
    if (banDaCai) setTimeout(async () => {
      const [m, tho] = await nap();
      const dm = m.docDanhMuc(tho);
      if (!dm || dm.ban === banDaCai || !navigator.onLine) return;
      const ql = m.taoQuanLyGoi({ caches, fetch: (...a) => fetch(...a), goc: location.origin });
      let xong = true;
      for (const g of dm.goi) if ((await ql.tai(g, () => {}, () => false)) !== 'xong') xong = false;
      if (xong) { try { kho?.setItem('ban-do-3d.offline-ban', dm.ban); } catch { /* riêng tư */ } void ql.donCu(dm); }
    }, 30_000);
  }
  /** Ghi một sự kiện điểm vào Outbox (đợt 4 Phase E2) - gán thật ở khối Tài khoản bên dưới. */
  let ghiSuKien: (s: Record<string, unknown>) => void = () => {};
  const oTen = hoi<HTMLInputElement>('#nv-ten');
  try { oTen.value = kho?.getItem('ban-do-3d.ten') ?? ''; } catch { /* riêng tư */ }
  oTen.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.ten', oTen.value.slice(0, 20)); kho?.setItem('ban-do-3d.ten-tu-sua', '1'); } catch { /* riêng tư */ } });
  // ---- Tài khoản (đợt 4 Phase E1): khách = thiết bị (cookie HttpOnly của máy chủ trò chơi); Google tùy chọn. Không chặn khởi động.
  {
    const trangThaiTk = hoi('#tk-trang-thai');
    const oTb = hoi<HTMLInputElement>('#tk-ten-thiet-bi');
    const nutGg = hoi<HTMLButtonElement>('#tk-google');
    const nutRa = hoi<HTMLButtonElement>('#tk-dang-xuat');
    // B3: 403 có `x-chan` = IP / quốc gia bị chặn ở studio -> màn "Kết nối bị chặn" (module nạp trễ).
    const goi = (duong: string, init: RequestInit = {}) => fetch(duong, { credentials: 'same-origin', ...init, headers: { 'content-type': 'application/json', ...(init.headers ?? {}) } })
      .then(async (r) => {
        if (r.status === 403 && r.headers.get('x-chan')) { const j: unknown = await r.json().catch(() => null); void import('./giao-dien/ket-noi-bi-chan').then((m) => { const tt = m.docThongTinChan(j); if (tt) m.hienKetNoiBiChan(tt, t); }); return null; }
        return r.ok ? ((await r.json()) as { data?: any }).data ?? null : null;
      }).catch(() => null);
    const tenMacDinh = () => { const u = navigator.userAgent; return /iPhone|Android.*Mobile/.test(u) ? 'Điện thoại' : /iPad|Tablet|Android/.test(u) ? 'Máy tính bảng' : 'Máy tính'; };
    const ve = (d: { thietBi: { ten: string } | null; taiKhoan: { ten: string | null } | null; google: boolean } | null) => {
      if (!d) { trangThaiTk.textContent = t('Máy chủ tài khoản chưa trả lời - vẫn chơi bình thường với tư cách khách.'); nutGg.disabled = true; return; }
      if (d.thietBi) oTb.value = d.thietBi.ten;
      trangThaiTk.textContent = d.taiKhoan ? `${t('Đã đăng nhập Google')}: ${d.taiKhoan.ten ?? ''}` : t('Bạn đang chơi với tư cách khách.');
      nutGg.hidden = Boolean(d.taiKhoan); nutRa.hidden = !d.taiKhoan;
      nutGg.disabled = !d.google;
      nutGg.title = d.google ? '' : t('Đăng nhập Google chưa được bật trên máy chủ.');
      // Tên nhân vật TỰ ĐIỀN từ tài khoản chỉ khi người chơi chưa tự sửa; luôn xóa / sửa lại được.
      let tuSua = false; try { tuSua = kho?.getItem('ban-do-3d.ten-tu-sua') === '1'; } catch { /* riêng tư */ }
      if (d.taiKhoan?.ten && !tuSua && !oTen.value) { oTen.value = d.taiKhoan.ten.slice(0, 20); try { kho?.setItem('ban-do-3d.ten', oTen.value); } catch { /* riêng tư */ } }
    };
    // Q1: lần mở trò chơi đầu gửi kèm phiên bản (studio lọc người chơi theo phiên bản; chỉ phần SemVer, không build / commit).
    if (!kiosk) void goi(`/api/toi?v=${/\d+\.\d+\.\d+/.exec(__PHIEN_BAN__)?.[0] ?? ''}`).then(async (d) => {
      if (d && !d.thietBi) { await goi('/api/thiet-bi', { method: 'POST', body: JSON.stringify({ ten: tenMacDinh() }) }); d = await goi('/api/toi'); }
      ve(d);
    });
    hoi('#tk-luu-thiet-bi').addEventListener('click', async () => {
      const r = await goi('/api/thiet-bi', { method: 'POST', body: JSON.stringify({ ten: oTb.value }) });
      if (r?.thietBi) { oTb.value = r.thietBi.ten; bao(t('Đã lưu tên thiết bị.')); }
    });
    nutGg.addEventListener('click', () => { window.location.href = '/api/dang-nhap/google'; });
    // ---- Điểm / cửa hàng / xếp hạng (đợt 4 Phase E2): module nạp trễ khi mở thẻ Tài khoản.
    const veDiem = () => import('./giao-dien/the-tai-khoan').then(async (m) => {
      void m.veDiem({ hoi, t, bao, goi });
      const toi = await goi('/api/toi');
      m.veToCao({ hoi, t, bao, goi, danhSach: () => nhieuNguoi.danhSach(), khoa: toi?.khoa ?? nhieuNguoi.biKhoa() });
    });
    hoi('#cd-the-tai-khoan').addEventListener('click', () => { void outbox?.gui().then(veDiem); });
    // ---- Outbox sự kiện (nạp trễ). `ghiSuKien` gọi trước khi Outbox sẵn sàng thì xếp tạm trong bộ nhớ.
    let outbox: Awaited<ReturnType<typeof import('./giao-dien/outbox')['taoOutbox']>> | null = null;
    const choGhi: Array<Record<string, unknown>> = [];
    ghiSuKien = (s) => { if (kiosk) return; if (outbox) void outbox.them(s as never); else choGhi.push(s); };
    if (!kiosk) void import('./giao-dien/outbox').then(({ taoOutbox }) => {
      outbox = taoOutbox(async (lo) => goi('/api/su-kien', { method: 'POST', body: JSON.stringify({ suKien: lo }) }));
      for (const s of choGhi.splice(0)) void outbox.them(s as never);
      const guiNgay = () => { void outbox?.gui(); };
      setTimeout(guiNgay, 4000);
      addEventListener('online', guiNgay);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') guiNgay(); });
      setInterval(guiNgay, 60_000);
    });
    nutRa.addEventListener('click', async () => { await goi('/api/dang-xuat', { method: 'POST', body: '{}' }); ve(await goi('/api/toi')); });
    const kq = thamSo.get('dang-nhap');
    if (kq === 'ok') setTimeout(() => bao(t('Đăng nhập Google thành công.')), 1500);
    else if (kq === 'loi') setTimeout(() => bao(t('Đăng nhập Google chưa thành công - thử lại sau.')), 1500);
  }
  // Đợt 5 P4: gửi kèm MÃ NHÂN VẬT v2 - người khác dựng đúng nhân vật đã tạo bằng mô hình thật (ngân sách theo mức đồ họa).
  const nhieuNguoi = taoNhieuNguoi(PHONG_URL, () => oTen.value, () => cauHinhNv, () => maChiaSe(cauHinhNv));
  // ---- ĐI NHỜ XE (đợt 9 Q5, Z20 - `loi/di-cung.ts`): `diCung` = đang ngồi xe của người chơi khác; `xinDang` = đã xin, chờ trả lời.
  let diCung: { id: number; ten: string } | null = null;
  let xinDang: { id: number; luc: number } | null = null;
  let xinDen: { id: number; luc: number } | null = null;
  const nutXinDi = hoi<HTMLButtonElement>('#xin-di');
  const loiXinDi = hoi('#loi-xin-di');
  const oChoDiCung = hoi<HTMLInputElement>('#cho-di-cung');
  try { oChoDiCung.checked = kho?.getItem('ban-do-3d.cho-di-cung') === '1'; } catch { /* riêng tư */ }
  oChoDiCung.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.cho-di-cung', oChoDiCung.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  // Chủ xe của một người đang đi cùng (vẽ người khách ở ghế khách): chính mình hoặc người cùng phòng. Tạo một lần.
  const toiLaChu = { x: 0, z: 0, h: 0, pt: 'di-bo' };
  const timChuXe = (id: number) => {
    if (id === nhieuNguoi.id()) { toiLaChu.x = nv.position.x; toiLaChu.z = nv.position.z; toiLaChu.h = nv.rotation.y; toiLaChu.pt = phuongTien; return toiLaChu; }
    return nhieuNguoi.khac.get(id) ?? null;
  };
  const tenKhac = (id: number) => nhieuNguoi.khac.get(id)?.ten ?? t('Người chơi');
  let ganXin: number | null = null;
  nutXinDi.addEventListener('click', () => {
    if (ganXin === null) return;
    nhieuNguoi.xinDi(ganXin);
    xinDang = { id: ganXin, luc: performance.now() };
    nutXinDi.hidden = true;
    bao(`${t('Đã xin đi cùng')} ${tenKhac(ganXin)} - ${t('chờ trả lời...')}`);
  });
  const traLoiXin = (ok: boolean) => { if (!xinDen) return; nhieuNguoi.traLoiDi(xinDen.id, ok); xinDen = null; loiXinDi.hidden = true; };
  hoi('#xin-di-co').addEventListener('click', () => traLoiXin(true));
  hoi('#xin-di-khong').addEventListener('click', () => traLoiXin(false));
  nhieuNguoi.nghe.xinDi = (tuId) => {
    const kq = xuLyXin(phuongTien !== 'di-bo', oChoDiCung.checked);
    if (kq !== 'hoi') { nhieuNguoi.traLoiDi(tuId, kq === 'nhan'); if (kq === 'nhan') bao(`${tenKhac(tuId)} ${t('đã lên xe cùng bạn')}`); return; }
    if (xinDen) nhieuNguoi.traLoiDi(xinDen.id, false);
    xinDen = { id: tuId, luc: performance.now() };
    hoi('#loi-xin-di-chu').textContent = `${tenKhac(tuId)} ${t('xin đi cùng')}`;
    loiXinDi.hidden = false;
  };
  // Q1: quản trị đá khỏi phòng / khóa / xóa thiết bị -> báo lý do (thông báo dài hơn mặc định để kịp đọc).
  nhieuNguoi.nghe.biDa = (l, khoa) => { bao(cauBiDa(l, khoa, t)); };
  // Đợt 9 Q6 (Z24): người cùng phòng tông đổ một vật -> máy này vẽ đúng vật đó văng / cong rồi tổ công nhân dựng lại.
  nhieuNguoi.nghe.doVat = (m) => {
    const loai = loaiCuaMa(m.ma);
    if (!loai || phaHuy?.dangDo(m.ma)) return;
    const kieu = kieuDo(loai, Math.hypot(m.vx, m.vz));
    if (kieu !== 'rung') themVatDo({ ma: m.ma, loai, kieu, x0: m.x, z0: m.z, vx: m.vx, vz: m.vz, t0: nhieuNguoi.dongHo() });
  };
  nhieuNguoi.nghe.traLoiDi = (tuId, ok) => {
    if (!xinDang || xinDang.id !== tuId) return;
    xinDang = null;
    if (!ok) { bao(`${tenKhac(tuId)} ${t('đã từ chối')}`); return; }
    if (phuongTien !== 'di-bo') xuongXe();
    if (cheDoDC === 'bay') roiBay(false);
    diCung = { id: tuId, ten: tenKhac(tuId) };
    bao(`${t('Đang đi cùng')} ${diCung.ten} - ${t('bấm Đi bộ (E) để xuống xe')}`);
  };
  /** Thôi đi cùng: bước xuống bên phải xe (người khách ngồi ghế phụ / yên sau). */
  const xuongDiCung = (baoLyDo?: string) => {
    if (!diCung) return;
    const k = nhieuNguoi.khac.get(diCung.id);
    diCung = null;
    if (k && Number.isFinite(k.x)) denNoi(k.x + Math.cos(k.h) * 2, k.z - Math.sin(k.h) * 2);
    if (baoLyDo) bao(baoLyDo);
  };
  const NGAN_SACH_KHAC: Record<MucDoHoa, { so: number; tam: number }> = { thap: { so: 0, tam: 0 }, vua: { so: 6, tam: 90 }, cao: { so: 12, tam: 150 } };
  const nguoiKhac = dungNguoiChoiKhac(cauMau, {
    taoThat: boNv ? (c) => boNv.tao(c) : undefined, boXe: (boXe ?? null) as import('./the-gioi/mo-hinh-xe').BoXe | null,
    nganSach: () => NGAN_SACH_KHAC[muc], khiDung: (o) => danhDauBong(o, true, false),
  });
  canh.add(nguoiKhac.nhom);
  // Đợt 8 P1: chọn câu là bong bóng hiện NGAY trên đầu mình (không chờ phòng chơi) - kiểu / màu chọn ở thẻ "Câu chào" của modal
  // Nhân vật, gửi kèm mã kiểu để người khác thấy đúng như mình thấy.
  let dangBong: DangBong = (() => { try { return docBong(kho?.getItem(KHOA_BONG)); } catch { return { ...BONG_MAC_DINH }; } })();
  let giayBong = (() => { try { return docGiayBong(kho?.getItem(KHOA_GIAY_BONG)); } catch { return GIAY_BONG_TOI_THIEU; } })();
  let bongToi: { s: THREE.Sprite; luc: number; song: number } | null = null;
  const muiTen = dungMuiTenDinhVi();
  canh.add(muiTen.nhom);
  (window as any).__muiTen = () => ({ p: muiTen.nhom.position.toArray(), hien: muiTen.nhom.visible });
  // H2: vòng ra-đa điểm đáp CHIẾU lên bề mặt (vá vật liệu, không thêm lượt vẽ) - thay hai vòng phẳng vẽ đè của đợt 8.
  const raDa = taoChieuRaDa();
  raDa.va(canh);
  let truocTrenKhong = false;
  const vMuiTen = new THREE.Vector3();
  const muiTenDap = hoi('#mui-ten-dap');
  const vDap = new THREE.Vector3();
  const menuCau = taoMenu<string>(hoi('#cau-mau'), cauMau().map((c, i) => ({ ma: String(i), nhan: t(c) })), () => '', (ma) => {
    nhieuNguoi.noiCau(Number(ma), maBong(dangBong, giayBong));
    const chu = t(cauMau()[Number(ma)] ?? '');
    if (bongToi) { canh.remove(bongToi.s); boBongBong(bongToi.s); }
    const s = veBongBong(chu, dangBong);
    canh.add(s);
    bongToi = { s, luc: -1, song: thoiGianBong(chu, giayBong) };
  }, t('Chọn câu chào'), { nhanNut: () => t('Chào') });
  void menuCau;
  if (coVaCham) {
    for (const n of nhaMau) {
      const k = kichNha[n.mau];
      if (!k) continue;
      const [tam] = gocNha(n, k);
      vl.themHop({ x: tam[0], y: caoTai(d, n.x, n.z) - 0.15 + k.tam[1], z: tam[1], nuaX: k.rong / 2, nuaY: k.cao / 2, nuaZ: k.sau / 2, huong: n.huong });
    }
    const luoiCua = (h: THREE.BufferGeometry): [Float32Array, Uint32Array] => {
      const dinh = new Float32Array((h.attributes.position as THREE.BufferAttribute).array);
      const chiSo = h.index ? new Uint32Array(h.index.array) : Uint32Array.from({ length: dinh.length / 3 }, (_, i) => i);
      return [dinh, chiSo];
    };
    for (const c of congTrinh.dat) vl.themLuoi(...luoiCua(c.hinh), c);
    if (luoiNhaOsm) vl.themLuoi(...luoiCua(luoiNhaOsm.geometry));
    // Đường, hè, bó vỉa, ta luy, kè đá (đợt 3 ngày 14/10/2026, Phase 3): chân người / bánh xe đứng ĐÚNG mặt đường đã vẽ, bước lên
    // bó vỉa 15 cm, kè đá chặn lại - thay cho cách cũ "đứng trên đất rồi cộng độ nâng khi vẽ" (nguồn của nảy lên xuống).
    if (hinhDuongVl) vl.themLuoi(...luoiCua(hinhDuongVl), null, true);
    if (hinhBacVl) vl.themLuoi(...luoiCua(hinhBacVl), null, true);
    if (hinhPcVl) vl.themLuoi(...luoiCua(hinhPcVl));
    if (hinhHtVl) vl.themLuoi(...luoiCua(hinhHtVl), null, true);
    if (ctLop?.vc) vl.themLuoi(...luoiCua(ctLop.vc), null, true);
    // Sạt lở (đợt 9 Q11): đống đất đá chắn một phần đường - ba khối tất định quanh tâm.
    for (const h of tg?.huHong ?? []) if (h.kieu === 'sat-lo') for (let k = 0; k < 3; k += 1) {
      const g = k * 2.1 + h.x * 0.13;
      const [x, z] = [h.x + Math.cos(g) * h.r * 0.45, h.z + Math.sin(g) * h.r * 0.45];
      vl.themHop({ x, y: caoMat(x, z) + 0.3, z, nuaX: 0.6 + 0.2 * k, nuaY: 0.45, nuaZ: 0.5, huong: g });
    }
    themVaCham = (o) => vl.themLuoi(...luoiTuMoHinh(o));
    for (const o of choVaCham.splice(0)) themVaCham(o);
    // Đợt 8 P2 (Y18): điểm vào chọn TRƯỚC khi có vật cản - trúng nhà (mặt trên cùng là mái / sàn) thì dò ra chỗ trống gần nhất.
    const [vx, vz] = choTha(ranh, bx, bz, (a, b) => vl.matDuoi(a, b, caoTai(d, a, b) + 80), (a, b) => caoTai(d, a, b));
    if (vx !== bx || vz !== bz) vl.dichChuyen(vx, caoTai(d, vx, vz), vz);
  }

  const may = new THREE.PerspectiveCamera(60, 1, 0.3, 30000);
  const vung = hoi('#vung');
  ganCuonKhiXoay(vung);
  let khiBamPhimTat: (ma: string, e: KeyboardEvent) => void = () => {};
  // Phím L (đợt 4 Phase A5): bấm nhanh (< 300 ms) đổi đèn, giữ là nháy pha - đo bằng SỰ KIỆN nhấn / nhả, không đo theo khung
  // hình (máy 1-3 khung/giây thì cả nhấn lẫn nhả lọt giữa hai khung).
  let khiNhaL = () => {};
  let khiBamL = () => {};
  const dk = ganDieuKhien(vung, () => vung.classList.contains('xoay'), (ma, e) => { if (ma === 'KeyL') { giuDenTu = performance.now(); khiBamL(); } khiBamPhimTat(ma, e); }, undefined, (ma) => { if (ma === 'KeyL') khiNhaL(); });
  // Nhìn về phía TÂY (núi Cấm) lúc bắt đầu: camera đứng phía đông của nhân vật.
  dk.xoay = tuDaLuu ? tuDaLuu.xoay : Math.PI / 2;
  if (tuDaLuu) nv.rotation.y = tuDaLuu.huong;
  // BỐ CỤC THEO THIẾT BỊ (`loi/bo-cuc.ts`): bốn lớp trên `#vung` + quay 90 độ khi điện thoại cầm dọc. `?xoay=0` tắt (phép thử).
  const KHOA_TU_XOAY = 'ban-do-3d.tu-xoay';
  let tuXoay = thamSo.get('xoay') !== '0' && (() => { try { return kho?.getItem(KHOA_TU_XOAY) !== '0'; } catch { return true; } })();
  const kichVung = { rong: window.innerWidth, cao: window.innerHeight };
  let daVeKhungDau = false;
  const doiCo = () => {
    const bc = boCuc({ rong: window.innerWidth, cao: window.innerHeight, camUng: window.matchMedia('(pointer: coarse)').matches, tuXoay });
    for (const lop of ['xoay', 'cham', 'gon', 'thap'] as const) vung.classList.toggle(lop, bc[lop]);
    vung.style.width = bc.xoay ? `${bc.rong}px` : '';
    vung.style.height = bc.xoay ? `${bc.cao}px` : '';
    const w = bc.rong;
    const h = bc.cao;
    kichVung.rong = w; kichVung.cao = h;
    ve.setSize(w, h, false);
    may.aspect = w / h;
    may.updateProjectionMatrix();
    // Đợt 9 Q4 (Z26) - HẾT CHỚP khi xoay máy: `setSize` xóa canvas, khung kế tiếp mới vẽ lại -> một khung trống. Vẽ lại NGAY.
    if (daVeKhungDau) ve.render(canh, may);
  };
  window.addEventListener('resize', doiCo);
  // Xoay máy: đổi bố cục ngay khi hướng màn hình đổi (trước sự kiện `resize` - trình duyệt có thể đã vẽ một khung bố cục cũ).
  window.matchMedia('(orientation: portrait)').addEventListener('change', doiCo);
  window.screen.orientation?.addEventListener?.('change', doiCo);
  doiCo();
  // Nơi trình duyệt CHO khóa hướng (Android, sau khi toàn màn hình): khóa ngang thật ở lượt chạm đầu - màn hình hết dọc thì lớp
  // `xoay` tự tắt. iOS Safari không có `orientation.lock`: giữ cách quay bằng CSS. Chỉ thử MỘT lần, hỏng thì thôi.
  // Đợt 9 Q4 (Z26): MỌI lượt mở trên Android vào toàn màn hình + khóa ngang ở lượt chạm đầu (trước: chỉ khi đang cầm dọc).
  const khoaNgang = () => {
    const huong = window.screen.orientation as (ScreenOrientation & { lock?: (h: string) => Promise<void> }) | undefined;
    if (!nenToanManHinh({ coKhoaHuong: Boolean(huong?.lock), choToanManHinh: document.fullscreenEnabled, camUng: window.matchMedia('(pointer: coarse)').matches, dangToanManHinh: Boolean(document.fullscreenElement), kiosk: thamSo.get('kiosk') === '1' })) return;
    void (document.fullscreenElement ? Promise.resolve() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }))
      .then(() => huong?.lock?.('landscape')).catch(() => { /* không khóa được: vẫn quay bằng CSS */ });
  };
  window.addEventListener('pointerup', khoaNgang, { once: true });
  /** Mở hộp thoại. Vùng chơi đang bị quay thì mở KHÔNG modal: hộp modal thuộc lớp trên cùng của trình duyệt, không quay theo. */
  const moHop = (h: HTMLDialogElement) => {
    if (h.open) return;
    if (vung.classList.contains('xoay')) h.show(); else h.showModal();
    // Luôn mở từ ĐẦU hộp: trình duyệt dời tiêu điểm tới nút cuối (vd "Đóng") rồi cuộn theo - bản đồ lớn trên điện thoại từng mở ra
    // đã cuộn xuống đáy, nửa trên bản đồ khuất (lỗi 14/10/2026).
    h.scrollTop = 0;
    for (const c of h.querySelectorAll<HTMLElement>('#nv-bang')) c.scrollTop = 0;
  };

  // ---- Giao diện: bảng địa danh, danh sách dịch chuyển nhanh, bản đồ nhỏ.
  const hud = hoi('#hud');
  const [hudFpsO, hudFps, hudCao] = [hoi('#hud .hud-fps'), hoi('#hud .hud-fps .hud-so'), hoi('#hud .hud-cao .hud-so')];
  const canhBao = hoi('#canh-bao');
  const vienDo = hoi('#vien-do');
  // Viền ranh giới 4 mức (đợt 8 P2, Y15): <= 50 m ngoài ranh im; 51-100 m xanh dương; 101-150 m vàng; >= 151 m đỏ. Chỉ màu nhấp
  // nháy quanh mép màn hình (không đường kẻ); từ 101 m có thêm chữ nhấp nháy. Chỉ đổi DOM khi mức đổi.
  let mucDang: MucVien = 0;
  const datCanhBaoRanh = (muc: MucVien) => {
    if (muc === mucDang) return;
    mucDang = muc;
    vienDo.hidden = muc === 0;
    vienDo.dataset.muc = String(muc);
    canhBao.classList.toggle('ngoai', coChuCanhBao(muc));
    canhBao.dataset.muc = String(muc);
    if (!coChuCanhBao(muc)) { canhBao.hidden = true; return; }
    canhBao.textContent = muc === 3 ? t('Bạn đã đi quá xa địa bàn xã Núi Cấm - hãy quay lại') : t('Bạn đang bên ngoài địa bàn xã Núi Cấm');
    canhBao.hidden = false;
  };
  const bang = hoi('#dia-danh');
  const bangTen = hoi('#dia-danh-ten');
  const bangLoai = hoi('#dia-danh-loai');
  const bangMoTa = hoi('#dia-danh-mo-ta');
  const bangLienKet = hoi<HTMLAnchorElement>('#dia-danh-lien-ket');
  const bangDonVi = hoi('#dia-danh-don-vi');
  const bangAnh = hoi<HTMLImageElement>('#dia-danh-anh');
  const bangNhan = hoi('#dia-danh-nhan');
  /** Cơ quan, đơn vị tại điểm: địa chỉ, giờ làm việc, liên lạc ĐƯỢC PHÉP (máy chủ đã lọc). Mọi chữ qua `textContent`. */
  const veDonVi = (p: Poi) => {
    const dong = thongTinDonVi(p, t);
    bangDonVi.replaceChildren(...dong.map((g) => {
      const li = document.createElement('li');
      li.className = g.kieu;
      li.textContent = g.chu;
      if (g.sdt) {
        const a = document.createElement('a');
        a.href = `tel:${g.sdt.replace(/[^0-9+]/g, '')}`;
        a.textContent = g.sdt;
        li.append(' ', a);
      }
      return li;
    }));
    bangDonVi.hidden = dong.length === 0;
  };
  // Đợt 8 P1: tên địa danh nằm GIỮA PHÍA TRÊN (mọi thiết bị), không nền / viền; "Xem chi tiết" mở hộp nổi đủ thông tin + "Đóng".
  const hopDd = hoi<HTMLDialogElement>('#dd-chi-tiet');
  hoi('#dd-xem').addEventListener('click', () => { hoi('#dd-ct-ten').textContent = bangTen.textContent; moHop(hopDd); });
  hoi('#dong-dd-chi-tiet').addEventListener('click', () => hopDd.close());
  // Đợt 9 Q1 (Z15): tên hiện TỪ TÂM KÉO RA hai bên (`.mo-ten`, CSS clip-path). Gỡ lớp bằng hẹn giờ - nếu đồng hồ hoạt ảnh đứng (khung
  // WebGL quá nặng, xem bẫy đợt 8 P1) thì chữ vẫn hiện đủ sau 0,9 giây, không kẹt ở trạng thái đầu.
  let henMoTen = 0;
  const moTenDiaDanh = () => {
    bang.classList.remove('mo-ten');
    void bang.offsetWidth;
    bang.classList.add('mo-ten');
    window.clearTimeout(henMoTen);
    henMoTen = window.setTimeout(() => bang.classList.remove('mo-ten'), 900);
  };
  const bangTam = hoi('#dia-danh-tam');
  bangTam.hidden = nguonPoi === 'may-chu';
  const trangThai = hoi('#trang-thai');
  const banDo = taoBanDoNho(hoi<HTMLCanvasElement>('#ban-do'), d, ranh, dlNuoc.ho, poi);
  const [tdLl, tdXz, dhGio, dhBuoi] = [hoi('#toa-do .td-ll'), hoi('#toa-do .td-xz'), hoi('#dong-ho .dh-gio'), hoi('#dong-ho .dh-buoi')];
  const hudToaDo = { ll: '', xz: '', gio: '' };
  const [dongHoTocEl, dhTocSo, dhTocKim, dhTocDen] = [hoi('#dong-ho-toc'), hoi('#dong-ho-toc .dht-so'), hoi('#dong-ho-toc .dht-kim'), hoi('#dong-ho-toc .dht-den')];
  const dongHoToc = { hien: false, kmh: -1, den: '', bien: '-', giu: '-', min: '-' };
  const [dhTocBien, dhTocGiu, dhTocMin] = [hoi('#dong-ho-toc .dht-bien'), hoi('#dong-ho-toc .dht-giu'), hoi('#dong-ho-toc .dht-min')];
  // H1 (26/10/2026) - GỢI Ý THAO TÁC (`loi/goi-y-thao-tac.ts`): chip mờ ở đáy giữa (trên đồng hồ tốc độ khi lái), đổi theo trạng thái
  // + thiết bị; nút "?" bật / tắt (nhớ theo máy). Chỉ ghi DOM khi trạng thái / thiết bị / bật tắt đổi - không cấp phát mỗi khung.
  const chipGoiY = hoi('#chip-goi-y');
  const nutGoiY = hoi<HTMLButtonElement>('#nut-goi-y');
  let khoGoiY = docKhoGoiY((() => { try { return kho?.getItem(KHOA_GOI_Y); } catch { return null; } })());
  const goiYDang: { tt: TrangThaiGoiY | null; tb: ThietBiGoiY | null; hien: boolean } = { tt: null, tb: null, hien: false };
  let dungTayCam = false;
  const luuGoiY = () => { try { kho?.setItem(KHOA_GOI_Y, JSON.stringify(khoGoiY)); } catch { /* riêng tư */ } };
  const veGoiY = () => {
    if (!goiYDang.tt || !goiYDang.tb) return;
    chipGoiY.textContent = goiYThaoTac(goiYDang.tt, goiYDang.tb).map((s) => t(s)).join(' · ');
    chipGoiY.hidden = !goiYDang.hien;
    nutGoiY.setAttribute('aria-pressed', String(goiYDang.hien));
    nutGoiY.title = goiYDang.hien ? t('Ẩn gợi ý thao tác') : t('Hiện gợi ý thao tác');
  };
  /** Mỗi khung: chỉ làm việc khi trạng thái / thiết bị đổi. Vào trạng thái mới = một lượt dùng (tự ẩn sau 3 lượt nếu chưa bấm "?"). */
  const capNhatGoiY = (tt: TrangThaiGoiY, tb: ThietBiGoiY) => {
    if (tt === goiYDang.tt && tb === goiYDang.tb) return;
    if (tt !== goiYDang.tt) { goiYDang.hien = nenHienGoiY(khoGoiY, tt); khoGoiY = demLuot(khoGoiY, tt); luuGoiY(); }
    goiYDang.tt = tt; goiYDang.tb = tb;
    veGoiY();
  };
  nutGoiY.addEventListener('click', () => {
    if (!goiYDang.tt) return;
    khoGoiY = bamGoiY(khoGoiY, goiYDang.tt); luuGoiY();
    goiYDang.hien = nenHienGoiY(khoGoiY, goiYDang.tt);
    veGoiY();
  });
  const hop = hoi<HTMLDialogElement>('#dich-chuyen');
  const ds = hoi('#dich-chuyen-ds');
  // Sổ tay: địa danh đã ghé + yêu thích (lưu ở máy). Danh sách dựng lại mỗi lần mở / gõ ô tìm / bấm sao.
  const oTim = hoi<HTMLInputElement>('#tim-dia-danh');
  const dongDaGhe = hoi('#da-ghe');
  const thongBao = hoi('#thong-bao');
  let henThongBao = 0;
  const bao = (chu: string) => {
    thongBao.textContent = chu;
    thongBao.hidden = false;
    window.clearTimeout(henThongBao);
    henThongBao = window.setTimeout(() => { thongBao.hidden = true; }, 3500);
  };
  const sanTai = (x: number, z: number) => Math.max(caoTai(d, x, z), nuoc.mucTai(x, z) ?? -Infinity);
  // H3: BẤM / CHẠM ĐỂ ĐI (`loi/bam-de-di.ts` + `loi/tim-duong.ts`) - chỉ Góc nhìn thứ nhất, đi bộ (tìm đường vòng vật cản) hoặc bay
  // (bay thẳng giữ độ cao). Đi bằng chính bộ điều khiển đi bộ; phím / cần / nhảy chạm vào là hủy. Phòng nhiều người: chỉ vị trí như đi tay.
  const dichDen = dungDichDen();
  canh.add(dichDen.nhom);
  const timDuong = taoTimDuong();
  const theoDuong = taoTheoDuong();
  let bamDi: { x: number; y: number; z: number; pha: 'tim' | 'di' | 'bay'; bay: boolean; xa: boolean; lap: number } | null = null;
  let dichMo = 0;
  let yRefBamDi = 0;
  let hanTim = 0;
  const camBamDi = (x: number, z: number): boolean => vl.camTai(x, z, yRefBamDi);
  const hetGioTim = (): boolean => performance.now() > hanTim;
  const vBam = new THREE.Vector3();
  const vDichCuoi = new THREE.Vector3();
  const bayToiRa = { x: 0, z: 0 };
  const xoaDuongCham = () => dichDen.datDuong(0, 0, timDuong.diem, 0, sanTai);
  const huyBamDi = () => { bamDi = null; xoaDuongCham(); };
  const khoiTim = (b: NonNullable<typeof bamDi>) => {
    const q = vl.viTri();
    yRefBamDi = vl.chan();
    timDuong.batDau(q.x, q.z, b.x, b.z);
    b.xa = Math.hypot(b.x - q.x, b.z - q.z) > KICH_LUOI / 2 - 3;
    b.pha = 'tim';
    xoaDuongCham();
  };
  const batDauBamDi = (x: number, y: number, z: number): boolean => {
    if (gocNhin !== 'thu-nhat' || tour || coHopMo() || cheDoAnh || lap || du || phuongTien !== 'di-bo' || vl.dangBoi() || diCung || diCap) return false;
    const bay = cheDoDC === 'bay';
    if (!trongVungChoi(ranh, x, z)) return false;
    // Lớp nạp trễ (nhà, công trình) chưa được vá vòng ra-đa thì vá ngay (chỉ vật liệu mới).
    raDa.va(canh);
    bamDi = { x, y, z, pha: bay ? 'bay' : 'tim', bay, xa: false, lap: 0 };
    if (!bay) khoiTim(bamDi);
    return true;
  };
  const khiBamCanh = (cx: number, cy: number) => {
    const rc = vung.getBoundingClientRect();
    const xoay = vung.classList.contains('xoay');
    const u = xoay ? cy - rc.top : cx - rc.left;
    const v = xoay ? rc.right - cx : cy - rc.top;
    vBam.set((u / Math.max(1, khung.clientWidth)) * 2 - 1, 1 - (v / Math.max(1, khung.clientHeight)) * 2, 0.5).unproject(may).sub(may.position).normalize();
    const kc = vl.tia(may.position, vBam, 1500);
    if (kc === null) return;
    const x = may.position.x + vBam.x * kc;
    const z = may.position.z + vBam.z * kc;
    batDauBamDi(x, Math.max(may.position.y + vBam.y * kc, sanTai(x, z)), z);
  };
  {
    // Phân biệt BẤM với KÉO xoay (`laBam`): chạm hai ngón (thu phóng) không tính; chỉ bấm THẲNG lên cảnh 3D (không trúng nút / HUD).
    const ngonBam = new Map<number, { x: number; y: number; t: number }>();
    let nhieuNgon = false;
    vung.addEventListener('pointerdown', (e) => {
      if (!(e.target instanceof HTMLCanvasElement) || e.target.id !== 'canh' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      ngonBam.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      if (ngonBam.size > 1) nhieuNgon = true;
    });
    const nhaBam = (e: PointerEvent) => {
      const a = ngonBam.get(e.pointerId);
      if (!a) return;
      ngonBam.delete(e.pointerId);
      const mot = !nhieuNgon;
      if (ngonBam.size === 0) nhieuNgon = false;
      if (e.type === 'pointerup' && laBam(e.clientX - a.x, e.clientY - a.y, performance.now() - a.t, mot ? 1 : 2)) khiBamCanh(e.clientX, e.clientY);
    };
    vung.addEventListener('pointerup', nhaBam);
    vung.addEventListener('pointercancel', nhaBam);
  }
  (window as any).__bamDiToi = (x: number, z: number) => batDauBamDi(x, sanTai(x, z), z);
  (window as any).__bamDi = () => (bamDi ? { pha: bamDi.pha, x: bamDi.x, z: bamDi.z, so: timDuong.soDiem(), do: timDuong.soDo(), mo: timDuong.soMo(), chiSo: theoDuong.chiSo } : null);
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
  const veDs = () => {
    const daGhe = docTap(kho, KHOA_DA_GHE);
    const yeuThich = docTap(kho, KHOA_YEU_THICH);
    const soGhe = poi.filter((p) => daGhe.has(p.ma)).length;
    dongDaGhe.textContent = `${t('Đã ghé')} ${soGhe} / ${poi.length} · ${t(danhHieu(soGhe, poi.length))}`;
    ds.replaceChildren();
    for (const p of locDiaDanh(poi, oTim.value, yeuThich, (q) => t(NHAN_LOAI[q.loai]))) {
      const nut = document.createElement('button');
      nut.type = 'button';
      nut.textContent = `${daGhe.has(p.ma) ? '✓ ' : ''}${p.ten} · ${t(NHAN_LOAI[p.loai])} · ${Math.round(p.cao)} m`;
      nut.addEventListener('click', () => {
        // Đặt xuống cách cột mốc vài mét về phía đông để không đứng trong cột.
        const cho = choDung(p);
        denNoi(cho.x, cho.z);
        hop.close();
      });
      const sao = document.createElement('button');
      sao.type = 'button';
      sao.className = 'sao';
      sao.textContent = '★';
      sao.setAttribute('aria-label', `${t('Yêu thích')}: ${p.ten}`);
      sao.setAttribute('aria-pressed', String(yeuThich.has(p.ma)));
      sao.addEventListener('click', () => { doiYeuThich(kho, p.ma); veDs(); });
      const li = document.createElement('li');
      li.append(nut, sao);
      ds.append(li);
    }
  };
  oTim.addEventListener('input', veDs);
  const moDs = () => { if (poi.length === 0) return; oTim.value = ''; veDs(); moHop(hop); };
  hoi('#mo-dich-chuyen').hidden = poi.length === 0;
  hoi('#mo-dich-chuyen').addEventListener('click', moDs);
  hoi('#dong-dich-chuyen').addEventListener('click', () => hop.close());

  // Cài đặt: mức đồ họa.
  const hopCaiDat = hoi<HTMLDialogElement>('#cai-dat');
  // Cài đặt chia THẺ dọc (đợt 4, Phase A1). Đổi thẻ thì cuộn hộp về đầu - bảng mới có thể ngắn hơn chỗ đang cuộn.
  ganTheTab(hoi('.cd-the'), () => { hopCaiDat.scrollTop = 0; });
  const chonMuc = hoi<HTMLSelectElement>('#chon-muc');
  const ghiChuMuc = hoi('#muc-dang-dung');
  for (const k of Object.keys(NHAN_MUC) as LuaChon[]) chonMuc.add(new Option(t(NHAN_MUC[k]), k));
  const capNhatGhiChu = () => { ghiChuMuc.textContent = luaChon === 'tu-dong' ? `${t('Đang dùng mức:')} ${t(NHAN_MUC[muc])}` : ''; };
  chonMuc.value = luaChon;
  capNhatGhiChu();
  chonMucUi = () => { chonMuc.value = luaChon; capNhatGhiChu(); doiCo(); };
  chonMuc.addEventListener('change', () => {
    luaChon = hopLe(chonMuc.value) ? chonMuc.value : 'tu-dong';
    luuLuaChon(luaChon);
    if (luaChon === 'tu-dong') { const tt = boTuDong.trangThai(); apMuc(tt.muc, tt.heSo); } else apMuc(luaChon);
    doiCo();
    capNhatGhiChu();
  });
  hoi<HTMLInputElement>('#am-thanh').addEventListener('change', (e) => { const co = (e.target as HTMLInputElement).checked; amThanh.bat(co); amThanh2.bat(co); });
  // Âm thanh đợt 3 (Phase 14): nguồn theo vị trí ở chợ và chùa; hai thanh âm lượng; nhạc nền.
  const amThanh2 = taoAmThanh2();
  const oNhac = hoi<HTMLInputElement>('#nhac-nen');
  const datAmLuong = () => amThanh2.amLuong(Number(hoi<HTMLInputElement>('#am-hieu-ung').value), Number(hoi<HTMLInputElement>('#am-nhac').value));
  for (const id of ['#am-hieu-ung', '#am-nhac']) hoi(id).addEventListener('input', datAmLuong);
  let nguonDaDat = false;
  let buocTruoc = 0;
  let met = 0;
  hoi('#mo-cai-dat').addEventListener('click', () => moHop(hopCaiDat));
  hoi('#dong-cai-dat').addEventListener('click', () => hopCaiDat.close());
  const oSoDo = hoi<HTMLInputElement>('#hien-so-do');
  oSoDo.addEventListener('change', () => { hud.hidden = !oSoDo.checked; });
  // Đợt 9 Q1 (Z18): công tắc tên địa danh trên không (mặc định bật; đồ họa Thấp tự tắt - `tamNhanTrenKhong`).
  const oTenTrenKhong = hoi<HTMLInputElement>('#ten-tren-khong');
  oTenTrenKhong.checked = tenTrenKhong;
  oTenTrenKhong.addEventListener('change', () => {
    tenTrenKhong = oTenTrenKhong.checked;
    try { kho?.setItem(KHOA_TEN_TREN_KHONG, tenTrenKhong ? '1' : '0'); } catch { /* riêng tư */ }
  });
  const oTuXoay = hoi<HTMLInputElement>('#tu-xoay');
  oTuXoay.checked = tuXoay;
  oTuXoay.addEventListener('change', () => {
    tuXoay = oTuXoay.checked;
    try { kho?.setItem(KHOA_TU_XOAY, tuXoay ? '1' : '0'); } catch { /* riêng tư: bỏ qua */ }
    // Hộp Cài đặt đang mở theo kiểu của hướng cũ: đóng trước khi đổi hướng.
    hopCaiDat.close();
    doiCo();
  });
  const chonNgonNgu = hoi<HTMLSelectElement>('#ngon-ngu');
  chonNgonNgu.value = document.documentElement.lang === 'en' ? 'en' : 'vi';
  // Đổi ngôn ngữ = lưu rồi nạp lại trang: mọi nhãn (kể cả các ô chọn dựng bằng mã) được dựng lại đúng một đường.
  // ⚠️ KHÔNG `location.reload()`: vào bằng liên kết `?lang=en` thì tham số trên URL thắng lựa chọn vừa lưu và trang nạp lại vẫn
  // ngôn ngữ cũ (lỗi 13/10/2026). Mở lại chính trang này với `lang=` đã gỡ, các tham số khác giữ nguyên.
  chonNgonNgu.addEventListener('change', () => {
    luuNgonNgu(kho, chonNgonNgu.value as NgonNgu);
    ghiViTri();
    window.location.replace(`${window.location.pathname}${boThamSoNgonNgu(window.location.search)}`);
  });
  // Hướng dẫn nhanh: tự mở ở lần đầu vào, mở lại được từ Cài đặt hoặc phím H.
  const hopHd = hoi<HTMLDialogElement>('#huong-dan');
  hoi('#mo-huong-dan').addEventListener('click', () => { hopCaiDat.close(); moHop(hopHd); });
  hoi('#dong-huong-dan').addEventListener('click', () => hopHd.close());
  const chepLienKet = (x: number, z: number) => {
    const lk = taoLienKet(window.location.origin, x, z);
    // Không có quyền bảng tạm (trang không an toàn / trình duyệt chặn) thì hiện liên kết để người dùng tự chép.
    (navigator.clipboard?.writeText(lk) ?? Promise.reject(new Error('khong co bang tam')))
      .then(() => bao(t('Đã chép liên kết vị trí.')))
      .catch(() => window.prompt(t('Liên kết tới vị trí này:'), lk));
  };
  // Kế hoạch G1: dòng 2 của nhãn bản thử = số phiên bản; giữ lâu (cảm ứng) hoặc bấm phải (chuột) = chép chuỗi phiên bản.
  {
    const nhan = hoi('#nhan-thu');
    hoi('#nhan-ban').textContent = __PHIEN_BAN__;
    const chep = () => { void navigator.clipboard?.writeText(__PHIEN_BAN__).then(() => bao(t('Đã chép số phiên bản.'))).catch(() => undefined); };
    let henGiu = 0;
    nhan.addEventListener('contextmenu', (e) => { e.preventDefault(); chep(); });
    nhan.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') henGiu = window.setTimeout(chep, 600); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) nhan.addEventListener(ev, () => window.clearTimeout(henGiu));
  }
  hoi('#chep-vi-tri').addEventListener('click', () => { const q = vl.viTri(); hopCaiDat.close(); chepLienKet(q.x, q.z); });
  // Bấm vào tọa độ dưới bản đồ nhỏ: chép "vĩ độ, kinh độ" (dán thẳng vào Google Maps / ô Đi tới tọa độ) kèm tọa độ cảnh.
  hoi('#toa-do').addEventListener('click', () => {
    const q = vl.viTri();
    const [kd, vd] = sangLonLat(q.x, q.z, mt.gocUtm);
    const chu = `${vd.toFixed(5)}, ${kd.toFixed(5)} (x ${Math.round(q.x)}, z ${Math.round(q.z)})`;
    (navigator.clipboard?.writeText(chu) ?? Promise.reject(new Error('khong co bang tam')))
      .then(() => bao(t('Đã chép tọa độ.')))
      .catch(() => window.prompt(t('Tọa độ chỗ bạn đứng:'), chu));
  });
  // Thoát kẹt (mục 7.2): về điểm MẶC ĐỊNH (trụ sở UBND / cổng khu du lịch) - không về điểm vào, vì điểm vào có thể chính là chỗ
  // đang kẹt mà thiết bị đã ghi nhớ.
  hoi('#thoat-ket').addEventListener('click', () => { denNoi(macDinh.x, macDinh.z); hopCaiDat.close(); });
  hoi('#xoa-du-lieu').addEventListener('click', () => {
    if (!window.confirm(t('Xóa nhân vật, cài đặt, vị trí và sổ tay địa danh đã lưu trên thiết bị này?'))) return;
    daXoa = true;
    xoaTatCa(kho);
    window.location.reload();
  });

  // ---- Giờ trong ngày: tự chạy (một ngày trong game = 24 phút thật) hoặc cố định bằng thanh trượt.
  // Đợt 2 ngày 13/10/2026: mặc định THEO GIỜ THIẾT BỊ; kéo thanh = giờ đứng ở chỗ đã kéo; hai ô tích loại trừ nhau. `?gio=` ép giờ.
  const gioEp = gioTuUrl(window.location.search);
  // Chơi nhúng: BAN NGÀY cố định (ưu tiên nhìn địa hình - người dùng chốt).
  let cheDoGio: CheDoGio = gioEp !== null || nhungChoi ? 'co-dinh' : kiosk ? 'thiet-bi' : docCheDoGio(kho);
  let gio = gioEp ?? (nhungChoi ? 10.5 : gioThietBi(new Date()));
  const oGio = hoi<HTMLInputElement>('#gio');
  const oTuChay = hoi<HTMLInputElement>('#gio-tu-chay');
  const oGioThietBi = hoi<HTMLInputElement>('#gio-thiet-bi');
  const oGioCoDinh = hoi<HTMLInputElement>('#gio-co-dinh');
  const nhanGio = hoi('#gio-nhan');
  const datCheDoGio = (c: CheDoGio, luu = true) => {
    cheDoGio = c;
    oTuChay.checked = c === 'tu-troi';
    oGioThietBi.checked = c === 'thiet-bi';
    oGioCoDinh.checked = c === 'co-dinh';
    if (luu && !kiosk && !nhungChoi) luuCheDoGio(kho, c);
  };
  datCheDoGio(cheDoGio, false);
  oGio.value = gio.toFixed(2);
  oGio.addEventListener('input', () => { gio = Number(oGio.value); datCheDoGio('co-dinh'); });
  // Ba nút radio cùng nhóm (đợt 3 ngày 14/10/2026 thay hai ô tích): chọn một nút là bỏ hai nút kia.
  for (const r of [oTuChay, oGioThietBi, oGioCoDinh]) r.addEventListener('change', () => { if (r.checked) datCheDoGio(r.value as CheDoGio); });

  // ---- Modal "Nhân vật của bạn" v2 (đợt 4 Phase B4): thẻ Cơ bản / Mặt / Biểu cảm / Tóc / Trang phục / Lưu; mọi ô đổi là nhân vật
  // đổi ngay + ghi một bước vào lịch sử hoàn tác. Phần thuần (lịch sử, ngẫu nhiên, ô lưu) ở `loi/nhan-vat-modal.ts`.
  const hopNv = hoi<HTMLDialogElement>('#tao-nhan-vat');
  const datLuaChon = (o: HTMLSelectElement, ds: Array<[string, string]>) => {
    const cu = o.value;
    o.replaceChildren(...ds.map(([k, n]) => new Option(t(n), k)));
    if (ds.some(([k]) => k === cu)) o.value = cu;
  };
  const them = (id: string, ds: Record<string, string>) => { const o = hoi<HTMLSelectElement>(id); datLuaChon(o, Object.entries(ds)); return o; };
  // Màu: ô chọn hiện TÊN màu ("Tông da trắng", "Màu áo tím"...) thay cho số thứ tự.
  const mauO = (id: string, ten: string[]) => { const o = hoi<HTMLSelectElement>(id); datLuaChon(o, ten.map((n, i) => [String(i), n])); return o; };
  const o = {
    gioiTinh: them('#nv-gioi-tinh', NHAN_GIOI_TINH), dang: them('#nv-dang', NHAN_DANG), toc: hoi<HTMLSelectElement>('#nv-toc'),
    trangPhuc: them('#nv-trang-phuc', NHAN_TRANG_PHUC), da: mauO('#nv-da', TEN_MAU_DA), mauToc: mauO('#nv-mau-toc', TEN_MAU_TOC),
    mauAo: mauO('#nv-mau-ao', TEN_MAU_AO), cao: hoi<HTMLInputElement>('#nv-cao'), mu: them('#nv-mu', NHAN_MU), che: them('#nv-che', NHAN_CHE_MAT),
    ao: hoi<HTMLSelectElement>('#nv-ao'), quan: hoi<HTMLSelectElement>('#nv-quan'), giay: hoi<HTMLSelectElement>('#nv-giay'),
    hoaVanAo: them('#nv-hv-ao', NHAN_HOA_VAN), hoaVanQuan: them('#nv-hv-quan', NHAN_HOA_VAN),
    mauQuan: mauO('#nv-mau-quan', TEN_MAU_AO), mauGiay: mauO('#nv-mau-giay', TEN_MAU_AO),
  };
  const oHienHet = hoi<HTMLInputElement>('#nv-hien-het');
  // Danh sách theo GIỚI (tóc, món chỉ-nữ); "Hiện cả kiểu của giới kia" bỏ lọc. Món đang mặc luôn có trong danh sách.
  const locTheoGioi = () => {
    const g = cauHinhNv.gioiTinh;
    const het = oHienHet.checked;
    const toc = het ? Object.keys(NHAN_TOC) as KieuToc[] : [...new Set([...TOC_THEO_GIOI[g], cauHinhNv.toc])];
    datLuaChon(o.toc, toc.map((k) => [k, NHAN_TOC[k]]));
    const mon = <T extends string>(ds: Record<T, string>, chiNu: T[], dang: T) => [...new Set([...(het ? Object.keys(ds) as T[] : monTheoGioi(ds, chiNu, g)), dang])].map((k): [string, string] => [k, ds[k]]);
    datLuaChon(o.ao, mon(NHAN_AO, CHI_NU.ao, cauHinhNv.ao));
    datLuaChon(o.quan, mon(NHAN_QUAN, CHI_NU.quan, cauHinhNv.quan));
    datLuaChon(o.giay, mon(NHAN_GIAY, CHI_NU.giay, cauHinhNv.giay));
  };
  const nhanCao = hoi('#nv-cao-nhan');
  const oMat = new Map<KenhMat, HTMLInputElement>();
  {
    const ds = hoi('#nv-mat-ds');
    for (const k of KENH_MAT) {
      const nhan = document.createElement('label');
      nhan.htmlFor = `nv-mat-${k}`;
      nhan.textContent = t(NHAN_KENH_MAT[k]);
      const r = document.createElement('input');
      Object.assign(r, { type: 'range', id: `nv-mat-${k}`, min: String(-KEP_MAT[k]), max: String(KEP_MAT[k]), step: '0.05' });
      ds.append(nhan, r);
      oMat.set(k, r);
    }
  }
  const oBieuCam = hoi('#nv-bieu-cam');
  for (const [k, n] of Object.entries(NHAN_BIEU_CAM)) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: t(n) });
    b.dataset.bc = k;
    b.setAttribute('role', 'radio');
    b.addEventListener('click', () => doiVaGhi({ bieuCam: k as BieuCam }));
    oBieuCam.append(b);
  }
  const nutHoanTac = hoi<HTMLButtonElement>('#nv-hoan-tac');
  const nutLamLai = hoi<HTMLButtonElement>('#nv-lam-lai');
  let lichSu = new LichSuNv(cauHinhNv);
  const doVaoO = () => {
    locTheoGioi();
    const c = cauHinhNv;
    o.gioiTinh.value = c.gioiTinh; o.dang.value = c.dang; o.toc.value = c.toc; o.trangPhuc.value = c.trangPhuc;
    o.da.value = String(c.da); o.mauToc.value = String(c.mauToc); o.mauAo.value = String(c.mauAo);
    o.cao.value = String(Math.round(c.cao * 100));
    o.mu.value = c.mu; o.che.value = c.che;
    o.ao.value = c.ao; o.quan.value = c.quan; o.giay.value = c.giay; o.hoaVanAo.value = c.hoaVanAo; o.hoaVanQuan.value = c.hoaVanQuan;
    o.mauQuan.value = String(c.mauQuan); o.mauGiay.value = String(c.mauGiay);
    const khoa = slotKhoa(c);
    for (const x of [o.ao, o.hoaVanAo]) x.disabled = khoa.ao;
    for (const x of [o.quan, o.hoaVanQuan, o.mauQuan]) x.disabled = khoa.quan;
    o.mauGiay.disabled = c.giay === 'theo-bo' || GIAY_LUOI[c.giay].chanTran;
    for (const [k, r] of oMat) r.value = String(c.mat[k]);
    for (const b of oBieuCam.querySelectorAll<HTMLButtonElement>('button')) b.setAttribute('aria-checked', String(b.dataset.bc === c.bieuCam));
    nhanCao.textContent = `${Math.round(c.cao * 100)} cm`;
    nutHoanTac.disabled = !lichSu.coHoanTac; nutLamLai.disabled = !lichSu.coLamLai;
  };
  /** Đổi nhân vật + ghi lịch sử + vẽ lại các ô (ô khóa / danh sách theo giới phụ thuộc giá trị mới). */
  const doiVaGhi = (c: Partial<HoSoV2>) => { doiNhanVat(c); lichSu.them(cauHinhNv); doVaoO(); };
  const docTuO = () => doiVaGhi({
    gioiTinh: o.gioiTinh.value as GioiTinh, dang: o.dang.value as CauHinhNhanVat['dang'], toc: o.toc.value as KieuToc, trangPhuc: o.trangPhuc.value as CauHinhNhanVat['trangPhuc'],
    da: Number(o.da.value), mauToc: Number(o.mauToc.value), mauAo: Number(o.mauAo.value), cao: Number(o.cao.value) / 100,
    mu: o.mu.value as CauHinhNhanVat['mu'], che: o.che.value as CauHinhNhanVat['che'],
    ao: o.ao.value as HoSoV2['ao'], quan: o.quan.value as HoSoV2['quan'], giay: o.giay.value as HoSoV2['giay'],
    hoaVanAo: o.hoaVanAo.value as HoSoV2['hoaVanAo'], hoaVanQuan: o.hoaVanQuan.value as HoSoV2['hoaVanQuan'],
    mauQuan: Number(o.mauQuan.value), mauGiay: Number(o.mauGiay.value),
  });
  for (const x of Object.values(o)) x.addEventListener(x === o.cao ? 'change' : 'input', docTuO);
  // Thanh trượt chiều cao / khuôn mặt: kéo thì đổi ngay (không ghi lịch sử từng nấc), thả tay mới ghi MỘT bước.
  o.cao.addEventListener('input', () => { doiNhanVat({ cao: Number(o.cao.value) / 100 }); nhanCao.textContent = `${o.cao.value} cm`; });
  const docMat = () => Object.fromEntries([...oMat].map(([k, r]) => [k, Number(r.value)])) as HoSoV2['mat'];
  for (const r of oMat.values()) {
    r.addEventListener('input', () => doiNhanVat({ mat: docMat() }));
    r.addEventListener('change', () => doiVaGhi({ mat: docMat() }));
  }
  hoi('#nv-mat-goc').addEventListener('click', () => doiVaGhi({ mat: { ...MAT_GOC } }));
  oHienHet.addEventListener('change', locTheoGioi);
  const apLichSu = (h: HoSoV2 | null) => { if (!h) return; doiNhanVat(h); doVaoO(); };
  nutHoanTac.addEventListener('click', () => apLichSu(lichSu.hoanTac()));
  nutLamLai.addEventListener('click', () => apLichSu(lichSu.lamLai()));
  hopNv.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).tagName === 'INPUT' && (e.target as HTMLInputElement).type === 'text') return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); apLichSu(lichSu.hoanTac()); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); apLichSu(lichSu.lamLai()); }
  });
  // Ngẫu nhiên có khóa vùng (lựa chọn khóa nhớ trên thiết bị).
  const khoaVung = new Set<VungNv>();
  try { for (const v of JSON.parse(kho?.getItem('ban-do-3d.nv-khoa-vung') ?? '[]') as string[]) if ((VUNG_NV as readonly string[]).includes(v)) khoaVung.add(v as VungNv); } catch { /* hỏng / riêng tư */ }
  {
    const ds = hoi('#nv-khoa-ds');
    for (const v of VUNG_NV) {
      const nhan = document.createElement('label');
      const x = document.createElement('input');
      Object.assign(x, { type: 'checkbox', checked: khoaVung.has(v) });
      x.dataset.vung = v;
      x.addEventListener('change', () => {
        if (x.checked) khoaVung.add(v); else khoaVung.delete(v);
        try { kho?.setItem('ban-do-3d.nv-khoa-vung', JSON.stringify([...khoaVung])); } catch { /* riêng tư */ }
      });
      nhan.append(x, ` ${t(NHAN_VUNG_NV[v])}`);
      ds.append(nhan);
    }
  }
  hoi('#nv-ngau-nhien').addEventListener('click', () => doiVaGhi(ngauNhienNv(cauHinhNv, khoaVung)));
  // Thẻ + camera tự lia theo thẻ (Mặt / Biểu cảm / Tóc = cận mặt).
  const oThe = hoi('#nv-the');
  let theDang: TheNv = 'co-ban';
  let heSoKcNv = 1;
  const chonThe = (the: TheNv, lia = true) => {
    theDang = the;
    for (const b of oThe.querySelectorAll<HTMLButtonElement>('button')) { const c = b.dataset.the === the; b.setAttribute('aria-selected', String(c)); b.tabIndex = c ? 0 : -1; }
    for (const sec of hopNv.querySelectorAll<HTMLElement>('.nv-o-the')) sec.hidden = sec.dataset.the !== the;
    if (!lia) return;
    const cam = cameraTheoThe(the);
    heSoKcNv = cam.canMat ? cam.khoangCach / 3.4 : 1;
    if (cam.canMat) nhinMat(cam.khoangCach);
    else { dk.khoangCach = cam.khoangCach; dk.ngang90 = 0.2; nangNhinMat = 0; dk.xoay = huongLucMo + Math.PI; dk.lucKeo = performance.now() + 1e9; }
    if (the === 'luu') { veOLuu(); oMa.value = maChiaSe(cauHinhNv); }
  };
  for (const the of THE_NV) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: t(NHAN_THE_NV[the]), id: `nv-the-${the}` });
    b.dataset.the = the;
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => chonThe(the));
    oThe.append(b);
  }
  oThe.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = (THE_NV.indexOf(theDang) + (e.key === 'ArrowRight' ? 1 : THE_NV.length - 1)) % THE_NV.length;
    chonThe(THE_NV[i]);
    hoi<HTMLButtonElement>(`#nv-the-${THE_NV[i]}`).focus();
  });
  // Thẻ Lưu: 5 ô + mã chia sẻ.
  const oMa = hoi<HTMLInputElement>('#nv-ma');
  const baoNv = hoi('#nv-bao');
  const veOLuu = () => {
    const ds = docOLuu(kho);
    hoi('#nv-o-luu').replaceChildren(...ds.map((x, i) => {
      const li = document.createElement('li');
      const dong = document.createElement('div');
      dong.className = 'dong';
      const nhan = document.createElement('span');
      nhan.textContent = x ? `${t(NHAN_GIOI_TINH[x.hoSo.gioiTinh])}, ${t(NHAN_TRANG_PHUC[x.hoSo.trangPhuc as keyof typeof NHAN_TRANG_PHUC] ?? '')} - ${new Date(x.luuLuc).toLocaleDateString('vi-VN')}` : t('Ô trống');
      const nut = (chu: string, f: () => void, tat = false) => { const b = document.createElement('button'); Object.assign(b, { type: 'button', textContent: t(chu), disabled: tat }); b.dataset.o = String(i); b.addEventListener('click', f); return b; };
      dong.append(nhan,
        nut('Lưu vào ô', () => { ghiOLuu(kho, i, cauHinhNv); veOLuu(); baoNv.textContent = `${t('Đã lưu vào ô')} ${i + 1}.`; }),
        nut('Mặc', () => { if (x) { doiVaGhi(x.hoSo); baoNv.textContent = `${t('Đã mặc ô')} ${i + 1}.`; } }, !x),
        nut('Xóa', () => { ghiOLuu(kho, i, null); veOLuu(); }, !x));
      li.append(dong);
      return li;
    }));
  };
  hoi('#nv-chep-ma').addEventListener('click', () => {
    oMa.value = maChiaSe(cauHinhNv);
    oMa.select();
    void navigator.clipboard?.writeText(oMa.value).then(() => { baoNv.textContent = t('Đã sao chép mã nhân vật.'); }, () => { baoNv.textContent = t('Hãy tự sao chép mã trong ô.'); });
  });
  hoi('#nv-ap-ma').addEventListener('click', () => {
    const h = docMaChiaSe(oMa.value);
    if (!h) { baoNv.textContent = t('Mã nhân vật không hợp lệ.'); return; }
    doiVaGhi(h);
    baoNv.textContent = t('Đã áp dụng nhân vật từ mã.');
  });
  // Loại dù (đợt 4 Phase A4) - lưu riêng, không đổi lược đồ nhân vật.
  const oDu = them('#nv-du', NHAN_LOAI_DU);
  try { loaiDu = docLoaiDu(kho?.getItem('ban-do-3d.loai-du')); } catch { /* riêng tư */ }
  oDu.value = loaiDu;
  oDu.addEventListener('input', () => { loaiDu = docLoaiDu(oDu.value); try { kho?.setItem('ban-do-3d.loai-du', loaiDu); } catch { /* riêng tư */ } });
  // Đợt 8 P4 (Y17): chạm / đổi "Loại dù" thì XEM TRƯỚC - nhân vật lơ lửng cách đất 1 m, treo dù đã bung (động cơ đeo lưng: không
  // cánh). Đổi ô khác trong hộp hoặc đóng hộp thì thôi.
  for (const su of ['focus', 'input', 'click']) oDu.addEventListener(su, () => { xemDuNv = true; });
  hopNv.addEventListener('input', (e) => { if (e.target !== oDu) xemDuNv = false; });
  hopNv.addEventListener('close', () => { xemDuNv = false; });
  // Giảm hiệu ứng (đợt 8 P1, đặc tả mục 11.3): lớp `giam-hu` trên <html> tắt chuyển động, hoa văn, làm mờ nền. Nhớ ở thiết bị.
  {
    const o = hoi<HTMLInputElement>('#giam-hieu-ung');
    const KHOA_GIAM = 'ban-do-3d.giam-hieu-ung';
    // O2: chưa chọn tay thì theo `prefers-reduced-motion` của hệ điều hành.
    let daLuu: string | null = null;
    try { daLuu = kho?.getItem(KHOA_GIAM) ?? null; } catch { /* riêng tư */ }
    o.checked = giamHieuUngMacDinh(daLuu, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const ap = () => document.documentElement.classList.toggle('giam-hu', o.checked);
    ap();
    o.addEventListener('change', () => { ap(); try { kho?.setItem(KHOA_GIAM, o.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  }
  // Thẻ "Câu chào" (đợt 8 P1): xem trước vẽ bằng CHÍNH hàm vẽ bong bóng trong cảnh.
  const xemBong = hoi('#nv-bong-xem');
  const veXemBong = () => { const { c } = veCanvasBong(t('Xin chào!'), dangBong); c.className = 'nv-bong-anh'; xemBong.replaceChildren(c); };
  const ghiBong = () => { try { kho?.setItem(KHOA_BONG, JSON.stringify(dangBong)); } catch { /* riêng tư */ } };
  const oKieuBong = hoi('#nv-bong-kieu');
  const oMauBong = hoi('#nv-bong-mau');
  const dongBoBong = () => {
    for (const b of oKieuBong.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.kieu === dangBong.kieu));
    for (const b of oMauBong.querySelectorAll('button')) b.setAttribute('aria-checked', String(Number(b.dataset.mau) === dangBong.mau));
    veXemBong();
  };
  for (const k of KIEU_BONG) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: t(NHAN_KIEU_BONG[k]) });
    b.setAttribute('role', 'radio'); b.dataset.kieu = k;
    b.addEventListener('click', () => { dangBong = { ...dangBong, kieu: k }; ghiBong(); dongBoBong(); });
    oKieuBong.append(b);
  }
  MAU_BONG.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.title = t(m.ten); b.setAttribute('aria-label', t(m.ten)); b.setAttribute('role', 'radio'); b.dataset.mau = String(i);
    b.style.background = `linear-gradient(180deg, ${m.nhat}, ${m.dam})`; b.style.borderColor = m.vien;
    b.addEventListener('click', () => { dangBong = { ...dangBong, mau: i }; ghiBong(); dongBoBong(); });
    oMauBong.append(b);
  });
  dongBoBong();
  // Đợt 9 Q1 (Z22) -> H1: thanh kéo thời gian hiện câu chào 10-30 giây (mặc định 10, giá trị cũ nâng lên 10); gửi kèm mã kiểu.
  const oGiayBong = hoi<HTMLInputElement>('#nv-bong-giay');
  const nhanGiayBong = hoi('#nv-bong-giay-nhan');
  const veGiayBong = () => { nhanGiayBong.textContent = `${giayBong} ${t('giây')}`; oGiayBong.setAttribute('aria-valuetext', nhanGiayBong.textContent); };
  oGiayBong.value = String(giayBong);
  veGiayBong();
  oGiayBong.addEventListener('input', () => {
    giayBong = docGiayBong(Number(oGiayBong.value));
    veGiayBong();
    try { kho?.setItem(KHOA_GIAY_BONG, String(giayBong)); } catch { /* riêng tư */ }
  });
  let kcTruocKhiTao = dk.khoangCach;
  // KHUNG XEM TRƯỚC: hộp phủ kín màn hình, trong suốt; camera được dời tâm (`setViewOffset`) để nhân vật đứng giữa khung `#nv-xem` -
  // màn dọc thì khung ở TRÊN các ô chọn. Nhân vật giữ hướng lúc mở; kéo trong khung để xoay camera quanh.
  const khungXem = hoi('#nv-xem');
  let huongLucMo = 0;
  // ĐỢT 5 P2 - CHUYỂN CẢNH: `batChuyenCanh` chụp tư thế camera HIỆN TẠI; từ khung sau vòng lặp tính tư thế đích như thường rồi đặt
  // camera trên đường bay giữa hai tư thế (xem cuối phần camera trong `vong`). `nvSapMo` = camera đang bay tới trước mặt nhân vật,
  // hộp "Nhân vật của bạn" CHƯA mở - mọi chỗ cần "đang xem nhân vật" đọc `xemNv` (= hộp mở HOẶC sắp mở).
  let chuyen: { p: THREE.Vector3; q: THREE.Quaternion; t: number; dai: number; xong?: () => void } | null = null;
  const [vChuyenDich, qChuyenDich] = [new THREE.Vector3(), new THREE.Quaternion()];
  const vChoNgoi = new THREE.Vector3();
  const lechXem: [number, number] = [0, 0];
  const lechXemTu: [number, number] = [0, 0];
  let lechXemDich: [number, number] = [0, 0];
  let nvSapMo = false;
  let gocTruocKhiTao: GocNhin = 'thu-ba';
  const giamCdCam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** `quang` / `goc` ước lượng quãng camera sẽ đi - chỉ để chọn thời lượng (0,55 - 1,6 giây). */
  const batChuyenCanh = (quang: number, goc: number, xong?: () => void) => {
    const dai = thoiGianChuyen(quang, goc, giamCdCam);
    // Đang chuyển dở thì bắt đầu từ CHỖ camera đang đứng (không giật về đầu lượt cũ); `xong` của lượt cũ vẫn phải chạy.
    const xongCu = chuyen?.xong;
    chuyen = { p: may.position.clone(), q: may.quaternion.clone(), t: 0, dai, xong: xongCu || xong ? () => { xongCu?.(); xong?.(); } : undefined };
    lechXemTu[0] = lechXem[0]; lechXemTu[1] = lechXem[1];
  };
  const moHopNvNgay = () => { nvSapMo = false; moHop(hopNv); vung.classList.add('tao-nv'); chonThe(theDang); };
  const moTaoNv = () => {
    huyLap();
    if (hopNv.open || nvSapMo) return;
    lichSu = new LichSuNv(cauHinhNv);
    baoNv.textContent = '';
    // Đợt 8 P2 (Y14): nhân vật GIỮ hướng đang quay mặt (trước đây `huongLucMo = dk.xoay + PI` làm nhân vật giật quay lại phía
    // camera); CAMERA quay vòng quanh nhân vật ra trước mặt (đi cung ngắn nhất), xong mới mở hộp.
    doVaoO(); kcTruocKhiTao = dk.khoangCach; huongLucMo = nv.rotation.y;
    gocTruocKhiTao = gocNhin;
    const ngoaiThuBa = gocNhin !== 'thu-ba' || cheDoDC === 'bay' || Boolean(du);
    // H1 (26/10/2026): đang BAY thì KHÔNG thôi bay (trước đây `roiBay` đặt người xuống đất) - giữ nguyên độ cao, phím đi bị khóa trong
    // lúc hộp mở (`coHopMo`), camera quỹ đạo quanh người đang lơ lửng (`pBayXem` trong `vong`); đóng hộp thì bay tiếp.
    if (gocNhin !== 'thu-ba') { gocNhin = 'thu-ba'; menuCamera.dongBo(); }
    nvSapMo = true;
    const lech = quyGoc(huongLucMo + Math.PI - dk.xoay);
    xoayMo = { tu: dk.xoay, den: dk.xoay + lech, ngTu: dk.ngang90, t: 0, dai: thoiGianChuyen(0, lech, giamCdCam) };
    // Từ góc thứ nhất / trên xe / bay: camera còn phải bay ra vị trí thứ ba - chuyển cảnh mượt CHỒNG lên đường quay vòng.
    if (ngoaiThuBa) batChuyenCanh(Math.max(4, dk.khoangCach), 0);
  };
  /** Đang quay vòng camera ra trước mặt nhân vật trước khi mở hộp "Nhân vật của bạn". */
  let xoayMo: { tu: number; den: number; ngTu: number; t: number; dai: number } | null = null;
  hoi('#mo-nhan-vat').addEventListener('click', moTaoNv);
  hopNv.addEventListener('close', () => {
    luuHoSo(kho, cauHinhNv); dk.khoangCach = kcTruocKhiTao; nangNhinMat = 0; dk.lucKeo = 0;
    vung.classList.remove('tao-nv');
    nhieuNguoi.guiHinh();
    // Bay ngược về góc nhìn cũ (lái xe ở góc thứ nhất thì về lại ghế lái).
    if (gocTruocKhiTao !== gocNhin) { gocNhin = gocTruocKhiTao; menuCamera.dongBo(); }
    batChuyenCanh(Math.max(4, dk.khoangCach), Math.PI);
  });
  {
    let id: number | null = null; let kx = 0; let ky = 0;
    khungXem.addEventListener('pointerdown', (e) => { id = e.pointerId; kx = e.clientX; ky = e.clientY; khungXem.setPointerCapture(e.pointerId); });
    khungXem.addEventListener('pointermove', (e) => {
      if (id !== e.pointerId) return;
      const [dx] = doiTruc(e.clientX - kx, e.clientY - ky, vung.classList.contains('xoay'));
      kx = e.clientX; ky = e.clientY;
      dk.xoay -= dx * 0.01;
    });
    const tha = (e: PointerEvent) => { if (id === e.pointerId) id = null; };
    khungXem.addEventListener('pointerup', tha);
    khungXem.addEventListener('pointercancel', tha);
  }
  // Lưu NGAY khi bấm Xong: sự kiện `close` của dialog Chromium phát ở bước vẽ khung kế tiếp (máy yếu / thẻ nền thì trễ cả giây).
  hoi('#xong-nhan-vat').addEventListener('click', () => { luuHoSo(kho, cauHinhNv); hopNv.close(); });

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
  // ---- Nhắc vi phạm giao thông (đợt 4 Phase D6). Chỉ nhắc, không phạt. Lời nhắc chỉ kèm trích luật khi gói nội dung có văn bản
  // ĐÃ THẨM ĐỊNH (Q6) - chưa có thì chỉ hướng dẫn cách làm đúng, không bịa trích dẫn.
  const oNhacVp = hoi<HTMLInputElement>('#nhac-vi-pham');
  try { oNhacVp.checked = kho?.getItem('ban-do-3d.nhac-vi-pham') !== '0'; } catch { /* riêng tư */ }
  oNhacVp.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.nhac-vi-pham', oNhacVp.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  let boViPham: { buoc: (m: { t: number; x: number; z: number; toc: number; fx: number; fz: number; laiXe: boolean; xe?: ReadonlyArray<{ x: number; z: number; fx: number; fz: number; toc: number }> }) => Array<{ loai: string; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }> } | null = null;
  let loiNhacVp: Record<string, { tieuDe: string; dung: string }> = {};
  let demVp = 0;
  void import('./loi/vi-pham').then((m) => { boViPham = m.taoBoPhatHien(matDuong); loiNhacVp = m.LOI_NHAC; });
  const theVp = hoi('#nhac-vp');
  let vpDang: { loai: string; t: number; ten: string | null } | null = null;
  let anVp: number | null = null;
  const ghiNhatKyVp = (khoa: string, ban: object) => {
    try { const ds = JSON.parse(kho?.getItem(khoa) ?? '[]') as object[]; ds.push(ban); kho?.setItem(khoa, JSON.stringify(ds.slice(-50))); } catch { /* riêng tư */ }
  };
  const hienViPham = (v: { loai: string; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }) => {
    const l = loiNhacVp[v.loai];
    if (!l) return;
    vpDang = v;
    hoi('#nhac-vp-td').textContent = t(l.tieuDe);
    hoi('#nhac-vp-chu').textContent = `${v.tocDoKmh !== undefined ? `${v.tocDoKmh} / ${v.gioiHan} km/h. ` : ''}${t(l.dung)}`;
    theVp.hidden = false;
    ghiNhatKyVp('ban-do-3d.vi-pham', { loai: v.loai, luc: Date.now(), ten: v.ten });
    ghiSuKien({ loai: 'vi-pham', kieu: v.loai });
    if (anVp) clearTimeout(anVp);
    anVp = window.setTimeout(() => { theVp.hidden = true; }, 9000);
  };
  hoi('#nhac-vp-dong').addEventListener('click', () => { theVp.hidden = true; });
  // Đợt 8 P2 (Y15): "Góp ý" (U1: đổi chữ từ "Báo sai"; tuyến / bảng / id giữ tên cũ) -> hộp nhập lý do -> máy chủ (`/api/bao-sai`, D1) -> biên tập viên xử lý ở studio mục "Góp ý cảnh báo".
  // Chụp vị trí / tốc độ LÚC bị nhắc (người chơi có thể đã đi tiếp khi gõ lý do).
  const hopBs = hoi<HTMLDialogElement>('#hop-bao-sai');
  const oLyDo = hoi<HTMLTextAreaElement>('#bs-ly-do');
  const baoBs = hoi('#bs-bao');
  let bsDang: { loai: string; ten: string | null; x: number; z: number; tocDo?: number; gioiHan?: number } | null = null;
  for (const g of ['Tôi đang đi đúng làn đường', 'Chỗ này không có vỉa hè', 'Giới hạn tốc độ ở đây sai', 'Đường này hai chiều', 'Định vị bị lệch']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t(g);
    b.addEventListener('click', () => { oLyDo.value = oLyDo.value ? `${oLyDo.value.trim()}. ${b.textContent}` : b.textContent ?? ''; oLyDo.focus(); });
    hoi('#bs-goi-y').append(b);
  }
  hoi('#nhac-vp-sai').addEventListener('click', () => {
    if (!vpDang) return;
    const q = vl.viTri();
    const v = vpDang as typeof vpDang & { tocDoKmh?: number; gioiHan?: number };
    bsDang = { loai: v.loai, ten: v.ten, x: q.x, z: q.z, tocDo: v.tocDoKmh, gioiHan: v.gioiHan };
    theVp.hidden = true;
    if (anVp) clearTimeout(anVp);
    hoi('#bs-vp').textContent = `${hoi('#nhac-vp-td').textContent ?? ''}${v.ten ? ` - ${v.ten}` : ''}`;
    oLyDo.value = '';
    baoBs.textContent = '';
    hoi<HTMLButtonElement>('#bs-gui').disabled = false;
    moHop(hopBs);
    oLyDo.focus();
  });
  hoi('#bs-huy').addEventListener('click', () => hopBs.close());
  hoi<HTMLFormElement>('#bs-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!bsDang) return;
    const lyDo = oLyDo.value.trim();
    if (lyDo.length < 5) { baoBs.textContent = t('Hãy viết lý do ít nhất 5 chữ.'); return; }
    const nut = hoi<HTMLButtonElement>('#bs-gui');
    nut.disabled = true;
    ghiNhatKyVp('ban-do-3d.bao-sai', { ...bsDang, lyDo, luc: Date.now() });
    try {
      const r = await fetch('/api/bao-sai', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...bsDang, lyDo }) });
      if (!r.ok) {
        const b = await r.json().catch(() => null) as { message?: string } | null;
        baoBs.textContent = b?.message ?? t('Chưa gửi được - thử lại sau.');
        nut.disabled = false;
        return;
      }
    } catch { baoBs.textContent = t('Chưa gửi được (mất mạng?) - thử lại sau.'); nut.disabled = false; return; }
    hopBs.close();
    bsDang = null;
    bao(t('Cảm ơn góp ý của bạn - biên tập viên sẽ xem và điều chỉnh.'));
  });
  (window as any).__viPham = { hien: hienViPham, sanSang: () => Boolean(boViPham) };
  // ---- NPC + trắc nghiệm (đợt 4 Phase D6): gói nội dung ĐÃ XUẤT BẢN (chưa có thì không có NPC nào). Nạp sau khởi động, không chặn.
  const hopHt = hoi<HTMLDialogElement>('#hoi-dap-npc');
  const nutNpc = hoi<HTMLButtonElement>('#npc-noi');
  let dsNpc: Array<{ npc: import('./loi/noi-dung').Npc; hinh: THREE.Object3D }> = [];
  let goiNd: import('./loi/noi-dung').GoiNoiDung | null = null;
  let npcGan: (typeof dsNpc)[number] | null = null;
  let demNpc = 0;
  hoi('#dong-hoi-dap-npc').addEventListener('click', () => hopHt.close());
  void layJson<{ data?: unknown } | null>('/api/noi-dung', null).then((tho) => {
    const g = (tho?.data ?? null) as import('./loi/noi-dung').GoiNoiDung | null;
    if (!g || g.v !== 1 || !Array.isArray(g.npc) || !g.npc.length) return;
    goiNd = g;
    const TP: Record<string, CauHinhNhanVat['trangPhuc']> = { cskv: 'cskv', csgt: 'cskv', 'truong-ap': 'du-khach', 'huong-dan-vien': 'ao-ba-ba', 'nguoi-dan': 'du-khach' };
    dsNpc = g.npc.filter((n) => Number.isFinite(n.x) && Number.isFinite(n.z)).map((npc) => {
      const hinh = dungNhanVat(chuanHoa({ gioiTinh: 'nam', trangPhuc: TP[npc.vai] ?? 'du-khach' })).nhom;
      hinh.position.set(npc.x, caoMat(npc.x, npc.z), npc.z);
      hinh.name = `npc:${npc.id}`;
      canh.add(hinh);
      return { npc, hinh };
    });
  });
  nutNpc.addEventListener('click', () => {
    if (!npcGan || !goiNd) return;
    nutNpc.hidden = true;
    void import('./giao-dien/hoi-thoai').then(({ moHoiThoai }) => moHoiThoai(hopHt, npcGan!.npc, goiNd!, t, kho, (d) => { if (d > 0) bao(`${t('Điểm tạm tính')} +${d}`); }, (cauHoi, chon) => ghiSuKien({ loai: 'tra-loi', cauHoi, chon })));
  });
  let viTriQd: { x: number; z: number } | null = null;
  let metQd = 0;
  /** Gọi mỗi khung: hiện nút "Trò chuyện" khi đứng gần NPC (đi bộ). */
  // Đợt 9 Q5 (Y16): NPC quay sang NGƯỜI ĐẾN SAU trong tầm 3,5 m (mình hoặc người cùng phòng); cuộc trò chuyện đang mở không bị đóng.
  const denNpc = new Map<string, Map<number, number>>();
  const nhinNpc = new Map<string, { x: number; z: number }>();
  const buocNpc = (dt: number, x: number, z: number, diBo: boolean) => {
    if (!dsNpc.length) return;
    for (const n of dsNpc) {
      const d = nhinNpc.get(n.npc.id);
      if (!d) continue;
      const h = Math.atan2(-(d.x - n.npc.x), -(d.z - n.npc.z));
      n.hinh.rotation.y += Math.atan2(Math.sin(h - n.hinh.rotation.y), Math.cos(h - n.hinh.rotation.y)) * Math.min(1, dt * 4);
    }
    demNpc += dt;
    if (demNpc < 0.25) return;
    demNpc = 0;
    const bay = performance.now();
    for (const n of dsNpc) {
      if (Math.hypot(n.npc.x - x, n.npc.z - z) > 80) { nhinNpc.delete(n.npc.id); continue; }
      const gan: number[] = [];
      if (Math.hypot(n.npc.x - x, n.npc.z - z) < 3.5) gan.push(-1);
      for (const k of nhieuNguoi.khac.values()) if (Number.isFinite(k.x) && Math.hypot(n.npc.x - k.x, n.npc.z - k.z) < 3.5) gan.push(k.id);
      const den = denNpc.get(n.npc.id) ?? denNpc.set(n.npc.id, new Map()).get(n.npc.id)!;
      const ai = nguoiDuocNhin(den, gan, bay);
      const k = ai === null ? null : ai === -1 ? { x, z } : nhieuNguoi.khac.get(ai) ?? null;
      if (k) nhinNpc.set(n.npc.id, { x: k.x, z: k.z }); else nhinNpc.delete(n.npc.id);
    }
    npcGan = diBo && !hopHt.open ? dsNpc.find((n) => Math.hypot(n.npc.x - x, n.npc.z - z) < 3.5) ?? null : null;
    nutNpc.hidden = !npcGan;
    if (npcGan) nutNpc.textContent = `${t('Trò chuyện với')} ${npcGan.npc.ten}`;
  };
  (window as any).__npc = () => ({ so: dsNpc.length, gan: npcGan?.npc.id ?? null });
  try { oHoatCanhXe.checked = kho?.getItem('ban-do-3d.hoat-canh-xe') !== '0'; } catch { /* riêng tư */ }
  oHoatCanhXe.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.hoat-canh-xe', oHoatCanhXe.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  const menuXe = taoMenu<PhuongTien>(nutXe, THU_TU_PT.map((ma) => ({ ma, nhan: t(NHAN_PT[ma]) })), () => goiXe?.loai ?? phuongTien, chonXe, t('Chọn phương tiện'),
    { khoa: (ma) => ma !== 'di-bo' && khongLenXe(), nhanNut: (gt) => (gt === 'di-bo' ? t('Chọn phương tiện') : null) });
  // Phím X: đổi NHANH (không hoạt cảnh); đang gọi xe thì lên luôn xe đang tới.
  const doiXe = () => { if (khongLenXe()) return; if (goiXe) { phuongTien = goiXe.loai; goiXe = null; } else phuongTien = keTiep(phuongTien); menuXe.dongBo(); };
  const xuongXe = () => { goiXe = null; if (diCung) { xuongDiCung(); return; } if (phuongTien === 'di-bo') return; phuongTien = 'di-bo'; menuXe.dongBo(); };
  hoi('#xuong-xe').addEventListener('click', xuongXe);

  const nutCamera = hoi('#doi-camera');
  // Lần trước rời trang lúc đang bay: camera bay bắt đầu ngay sau lưng nhân vật.
  { const q = vl.viTri(); const c = bayToi({ x: q.x, y: sanTai(q.x, q.z), z: q.z }, dk.xoay, dk.ngang90, sanTai); viTriBay.set(c.x, c.y, c.z); }
  // Đổi góc nhìn: camera bay mượt giữa hai góc (đợt 5 P2), không nhảy cắt cảnh.
  const menuCamera = taoMenu<GocNhin>(nutCamera, THU_TU_GOC.map((ma) => ({ ma, nhan: t(NHAN_CAMERA[ma]) })), () => gocNhin, (ma) => { if (ma !== gocNhin) batChuyenCanh(dk.khoangCach, 0.3); gocNhin = ma; }, t('Chọn góc nhìn'));
  const doiCamera = () => { batChuyenCanh(dk.khoangCach, 0.3); gocNhin = gocNhin === 'thu-ba' ? 'thu-nhat' : 'thu-ba'; menuCamera.dongBo(); };
  // Bắt đầu bay: xuống xe, đầu người bay ở ngay trên đầu nhân vật đang đứng.
  // U3 (23/10/2026): đang TRÊN XE (lái hoặc đi nhờ) thì KHÔNG tự xuống xe và bay - nhắc chuyển sang Đi bộ (nút, menu, phím B).
  const loiBayXe = hoi('#loi-bay-xe');
  let henBayXe = 0;
  const dongBayXe = () => { loiBayXe.hidden = true; clearTimeout(henBayXe); };
  hoi('#bay-xe-dong').addEventListener('click', dongBayXe);
  hoi('#bay-xe-di-bo').addEventListener('click', () => { dongBayXe(); xuongXe(); menuCheDo.dongBo(); bao(t('Đã chuyển sang Đi bộ - bấm Bay tự do (phím B) để bay.')); });
  const batBay = () => {
    if (du) { bao(t('Đang thả dù - chờ chạm đất rồi mới bay lại được.')); return; }
    if (cheDoDC === 'bay') return;
    if (phuongTien !== 'di-bo' || diCung) {
      loiBayXe.hidden = false;
      clearTimeout(henBayXe); henBayXe = window.setTimeout(dongBayXe, 8000);
      return;
    }
    dongBayXe();
    // U5 (23/10/2026): HOẠT CẢNH LẮP CHONG CHÓNG (~4 giây, `loi/lap-chong-chong.ts`) trước khi bay. Bấm lại B / phím đi / Esc / cần điều
    // khiển = lắp xong ngay. Chong chóng chưa nạp (nạp trễ) hoặc đang tham quan tự động thì bay ngay như cũ.
    if (lap) { xongLap(); return; }
    xuongXe();
    if (chongChong && !tour) { batDauLap(); return; }
    batBayNgay(0);
  };
  /** Vào chế độ bay (sau hoạt cảnh). `nang` = độ cao hoạt cảnh đã nâng người lên (m). */
  const batBayNgay = (nang: number) => {
    const q = vl.viTri();
    // Bắt đầu ở đúng chỗ đang đứng (mắt), chong chóng kéo lên 1 m trong ~1 giây (xem phần kẹp độ cao trong `vong`).
    viTriBay.set(q.x, vl.chan() + cauHinhNv.cao * 0.93 + nang, q.z);
    nghiengBay[0] = 0; nghiengBay[1] = 0;
    sanHoBay = HO_BAY_CAT_CANH;
    cheDoDC = 'bay';
    // Camera hơi cao sau lưng: thấy lưng + đầu người bay (đợt 4 Phase A4), vẫn kéo xoay 360 độ được. Chỉ nâng góc DỌC - hướng NGANG
    // `dk.xoay` giữ nguyên (U3: giữ hướng camera đang nhìn, thân tự xoay về).
    dk.ngang90 = Math.max(dk.ngang90, 0.45);
  };
  // ---- U5: trạng thái hoạt cảnh lắp. H2 (26/10): KHÔNG còn camera bay vòng / tạm chuyển thứ ba - thứ ba camera đứng yên, thứ nhất ở
  // nguyên trong mắt (cúi nhìn tay, `kLap.matNgang`). Người chơi khác (phòng) thấy nhân vật đứng rồi bay - không đồng bộ từng khung.
  const batDauLap = () => {
    lap = { t: 0, giam: giamCdCam, xoay0: dk.xoay, ngang0: dk.ngang90, gocTruoc: gocNhin };
    kLap = khungLap(0, { cao: cauHinhNv.cao, giam: lap.giam });
  };
  /** Thứ nhất: trả góc nhìn lúc bấm (hoạt cảnh đã cúi / ngước mắt). Thứ ba: camera của người chơi, không đụng. */
  const traMatLap = (l: NonNullable<typeof lap>) => { if (l.gocTruoc === 'thu-nhat' && gocNhin === 'thu-nhat') { dk.xoay = l.xoay0; dk.ngang90 = l.ngang0; } };
  /** Kết thúc hoạt cảnh (hết giờ hoặc bỏ qua): bay ngay từ trạng thái cuối. */
  const xongLap = () => {
    if (!lap) return;
    const l = lap;
    const nang = kLap?.nang ?? 0;
    lap = null; kLap = null;
    traMatLap(l);
    chongChong?.datCanh(null);
    batBayNgay(nang);
    menuCheDo.dongBo();
  };
  /** Hủy SẠCH (lên xe / gọi xe / động tác / dịch chuyển / tạo nhân vật trong lúc lắp): không bay, cất chong chóng, trả góc nhìn. */
  // Khai báo HÀM (được nâng): `denNoi` / `chonXe` ở phía trên gọi tới.
  function huyLap(): void {
    if (!lap) return;
    const l = lap;
    lap = null; kLap = null;
    traMatLap(l);
    chongChong?.datCanh(null);
  }
  (window as any).__lap = () => (lap && kLap ? { t: lap.t, tl: kLap.t, giam: lap.giam, muGan: kLap.muGan, canhLap: kLap.canhLap, matNgang: kLap.matNgang, matTron: kLap.matTron, nang: kLap.nang, goc: gocNhin } : null);
  /** Thôi bay. `thaDu` = bung dù hạ xuống từ chỗ đang bay; không thì đặt thẳng xuống mặt dưới chân. */
  const roiBay = (thaDu = true) => {
    if (cheDoDC !== 'bay') return;
    cheDoDC = 'di-bo';
    const [x, z] = [viTriBay.x, viTriBay.z];
    const yChan = viTriBay.y - cauHinhNv.cao * 0.93;
    const mat = Math.max(vl.matDuoi(x, z, yChan), nuoc.mucTai(x, z) ?? -Infinity);
    if (!thaDu || yChan - mat < CAO_TOI_THIEU_DU) { vl.dichChuyen(x, mat, z); du = null; }
    else du = { x, y: yChan, z, t: 0, loai: loaiDu };
  };
  const menuCheDo = taoMenu<CheDoDiChuyen>(hoi('#doi-che-do'), (['di-bo', 'bay'] as CheDoDiChuyen[]).map((ma) => ({ ma, nhan: t(NHAN_CHE_DO[ma]) })),
    () => cheDoDC, (ma) => { if (ma === 'bay') batBay(); else roiBay(); menuXe.dongBo(); }, t('Chọn chế độ'),
    { khoa: (ma) => ma === 'bay' && du !== null, nhanNut: (gt) => (gt === 'bay' ? t('Thả dù') : null) });
  // ---- ĐỘNG TÁC TẠI CHỖ (đợt 3 ngày 14/10/2026, Phase 5): chọn ở menu; làm tới khi đụng vào điều khiển. Chọn thì xuống xe / thôi bay.
  let dongTac: MaDongTac | 'khong' = 'khong';
  let cuChiMetDang: 'lau-mo-hoi' | 'tho-doc' | 'nhin-quanh' | null = null;
  let giayCuChiMet = 0;
  let phaDongTac = 0;
  let henNhay = 0;
  // Đợt 9 Q2 (Z29): pha chuyển tiếp 0..1 của động tác nằm / ngồi (`loi/dong-tac.ts`). `raTu` = động tác đang ĐỨNG DẬY (tua ngược,
  // người chưa đi được); `choSau` = động tác vừa chọn, bắt đầu khi đã đứng dậy xong.
  let kVao = 0;
  let raTu: MaDongTac | null = null;
  let choSau: MaDongTac | null = null;
  /** Thôi động tác đang làm: động tác có chuyển tiếp thì đứng dậy từ từ (tua ngược từ pha hiện tại). */
  const thoiDongTacNay = () => {
    if (dongTac !== 'khong' && CLIP_VAO[tuTheCua(dongTac)] && kVao > 0) raTu = dongTac;
    dongTac = 'khong';
  };
  const chonDongTac = (ma: MaDongTac | 'khong') => {
    huyLap();
    if (ma === dongTac) return;
    const dangNam = dongTac !== 'khong' && Boolean(CLIP_VAO[tuTheCua(dongTac)]) && kVao > 0;
    thoiDongTacNay();
    if (ma === 'khong') return;
    if (dangNam || raTu) choSau = ma; else { dongTac = ma; phaDongTac = 0; kVao = 0; }
    xuongXe(); if (cheDoDC === 'bay') { roiBay(false); menuCheDo.dongBo(); }
  };
  const menuDongTac = taoMenu<MaDongTac | 'khong'>(hoi('#dong-tac'), [{ ma: 'khong' as const, nhan: t('Thôi động tác') }, ...DONG_TAC.map((d) => ({ ma: d.ma, nhan: t(d.nhan) }))],
    () => dongTac, chonDongTac, t('Chọn động tác'),
    { nhanNut: (gt) => (gt === 'khong' ? t('Động tác') : null) });
  // Dây nhảy: một đường cong 24 đỉnh nối hai tay, quay quanh trục ngang của người (vẽ lại mỗi khung khi đang nhảy dây).
  const hinhDay = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3));
  const day = new THREE.Line(hinhDay, new THREE.LineBasicMaterial({ color: '#e11d48' }));
  day.visible = false;
  day.frustumCulled = false;
  canh.add(day);
  const doiCheDo = () => { if (cheDoDC === 'bay') roiBay(); else batBay(); menuCheDo.dongBo(); menuXe.dongBo(); };
  // Kiểu lái trên màn cảm ứng: cần điều khiển (mặc định) hoặc nút mũi tên + chân ga / chân phanh. Nhớ trên thiết bị này.
  let veMinhHoaTre = () => {};
  const chonKieuLai = hoi<HTMLSelectElement>('#kieu-lai');
  try { chonKieuLai.value = kho?.getItem('ban-do-3d.kieu-lai') === 'nut' ? 'nut' : 'can'; } catch { /* riêng tư */ }
  const apKieuLai = () => vung.classList.toggle('lai-nut', chonKieuLai.value === 'nut');
  chonKieuLai.addEventListener('change', () => { apKieuLai(); veMinhHoaTre(); try { kho?.setItem('ban-do-3d.kieu-lai', chonKieuLai.value); } catch { /* riêng tư */ } });
  apKieuLai();
  const nutChay = document.querySelector<HTMLElement>('[data-nut="chay"]');
  const nutNhay = document.querySelector<HTMLElement>('[data-nut="nhay"]');
  // Đợt 9 Q1 (Z16): biểu tượng cho nút Còi, cụm chân ga / phanh / tăng tốc và dấu khóa chạy; hoạt ảnh khi chạm.
  for (const [chon, ma, nhan] of [['[data-nut="coi"]', 'coi', 'Bóp còi'], ['[data-lai="ga"]', 'ga', 'Chân ga'], ['[data-lai="phanh"]', 'phanh', 'Chân phanh'], ['[data-lai="tang-toc"]', 'tang-toc', 'Tăng tốc']] as const) {
    const el = document.querySelector<HTMLElement>(chon);
    if (el) datNutBieuTuong(el, ma, t(nhan));
  }
  const dauKhoa = document.querySelector<HTMLElement>('[data-can-khoa]');
  if (dauKhoa) dauKhoa.innerHTML = svgBieuTuong('khoa');
  ganHoatAnhNut(vung);
  let laiGiaoDien: boolean | null = null;

  // ---- ĐỢT 4 Phase A2: bố trí nút cảm ứng (kéo đổi chỗ / cỡ / độ mờ), làm gọn giao diện, nút theo ngữ cảnh.
  const boTri = ganBoTriNut(vung, kho, t, () => vung.classList.contains('xoay'));
  new ResizeObserver(() => boTri.apDung()).observe(vung);
  // Hình minh họa trong thẻ "Nút cảm ứng": màn hình + vị trí từng nút theo bố trí đã lưu (nút chưa chỉnh vẽ ở chỗ mặc định).
  const MAC_DINH_NUT: Record<'ngang' | 'doc', Record<MaNut, [number, number, number]>> = {
    ngang: { can: [0.1, 0.78, 15], chay: [0.93, 0.62, 9], nhay: [0.93, 0.86, 9], coi: [0.85, 0.86, 7], 'lai-trai': [0.15, 0.8, 14], 'lai-phai': [0.86, 0.8, 12] },
    doc: { can: [0.22, 0.88, 17], chay: [0.85, 0.8, 10], nhay: [0.85, 0.92, 10], coi: [0.66, 0.92, 8], 'lai-trai': [0.27, 0.9, 16], 'lai-phai': [0.75, 0.9, 13] },
  };
  const veMinhHoa = () => {
    veMinhHoaTre = veMinhHoa;
    const svg = hoi('#minh-hoa-nut');
    const h = huongMan(vung.offsetWidth, vung.offsetHeight);
    const bt = boTri.hoSo()[h];
    const [w, hh] = h === 'ngang' ? [240, 112] : [80, 116];
    const x0 = (240 - w) / 2;
    let ve = `<rect x="${x0}" y="4" width="${w}" height="${hh}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.5"/>`;
    // Đợt 5 P6: hình vẽ THEO KIỂU LÁI đang chọn - "nút mũi tên + chân ga, chân phanh" vẽ cụm bốn mũi tên (bên trái) + hai bàn đạp
    // Phanh / Ga (bên phải) + Còi; "cần điều khiển" vẽ cần + Chạy / Nhảy như cũ.
    const kieuNut = chonKieuLai.value === 'nut';
    const vi = (ma: MaNut) => { const md = MAC_DINH_NUT[h][ma]; const v = bt[ma]; return { cx: x0 + (v?.cx ?? md[0]) * w, cy: 4 + (v?.cy ?? md[1]) * hh, r: md[2] * (v?.co ?? 1) * (h === 'ngang' ? 1 : 0.6), da: Boolean(v), mo: 0.35 + 0.5 * (v?.mo ?? 1) }; };
    if (kieuNut) {
      const a = vi('lai-trai');
      const muiTen = (dx: number, dy: number, quay: number) => `<path d="M-4 2 0-3 4 2" transform="translate(${(a.cx + dx).toFixed(1)} ${(a.cy + dy).toFixed(1)}) rotate(${quay})" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      const o = a.r * 0.62;
      ve += `<circle cx="${a.cx.toFixed(1)}" cy="${a.cy.toFixed(1)}" r="${a.r.toFixed(1)}" fill="${a.da ? '#facc15' : 'currentColor'}" fill-opacity="0.18"/>`;
      ve += muiTen(0, -o, 0) + muiTen(0, o, 180) + muiTen(-o, 0, -90) + muiTen(o, 0, 90);
      const b = vi('lai-phai');
      for (const [dx, chu, mau] of [[-0.55, t('Phanh'), '#ef4444'], [0.55, t('Ga'), '#22c55e']] as const) {
        const [rw, rh] = [b.r * 0.85, b.r * 1.5];
        const cx = b.cx + dx * b.r * 1.15;
        ve += `<rect x="${(cx - rw / 2).toFixed(1)}" y="${(b.cy - rh / 2).toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="2.5" fill="${mau}" fill-opacity="0.7"/><text x="${cx.toFixed(1)}" y="${(b.cy + 2).toFixed(1)}" font-size="5" text-anchor="middle" fill="#fff">${chu}</text>`;
      }
      const c = vi('coi');
      ve += `<circle cx="${c.cx.toFixed(1)}" cy="${c.cy.toFixed(1)}" r="${c.r.toFixed(1)}" fill="${c.da ? '#facc15' : 'currentColor'}" fill-opacity="${c.mo.toFixed(2)}"/>`;
      svg.innerHTML = ve;
      return;
    }
    for (const ma of CAC_NUT) {
      if (ma === 'coi' || ma === 'lai-trai' || ma === 'lai-phai') continue;
      const md = MAC_DINH_NUT[h][ma];
      const v = bt[ma];
      const [cx, cy, r] = [x0 + (v?.cx ?? md[0]) * w, 4 + (v?.cy ?? md[1]) * hh, md[2] * (v?.co ?? 1) * (h === 'ngang' ? 1 : 0.6)];
      ve += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${v ? '#facc15' : 'currentColor'}" fill-opacity="${(0.35 + 0.5 * (v?.mo ?? 1)).toFixed(2)}"/>`;
    }
    svg.innerHTML = ve;
  };
  veMinhHoa();
  hoi('#mo-chinh-nut').addEventListener('click', () => { hopCaiDat.close(); boTri.moChinh(() => { moHop(hopCaiDat); veMinhHoa(); }); });
  hoi('#khoi-phuc-nut').addEventListener('click', () => { boTri.khoiPhuc(); veMinhHoa(); bao(t('Đã đưa mọi nút về vị trí mặc định.')); });
  // Làm gọn: hai nút ≡ mở dải nút bên trái / phải; chạm vào cảnh thì gập lại.
  const oLamGon = hoi<HTMLInputElement>('#lam-gon');
  try { oLamGon.checked = kho?.getItem('ban-do-3d.lam-gon') === '1'; } catch { /* riêng tư */ }
  const datMo = (ben: 'trai' | 'phai', mo: boolean) => { vung.classList.toggle(`mo-${ben}`, mo); hoi(`#gon-${ben}`).setAttribute('aria-expanded', String(mo)); };
  const apLamGon = () => { vung.classList.toggle('lam-gon', oLamGon.checked); datMo('trai', false); datMo('phai', false); };
  oLamGon.addEventListener('change', () => { apLamGon(); try { kho?.setItem('ban-do-3d.lam-gon', oLamGon.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  apLamGon();
  // Đợt 9 Q1 (Z35): mở ≡ bên này thì ≡ bên kia tự thu (`benConMo`).
  for (const ben of ['trai', 'phai'] as const) {
    hoi(`#gon-${ben}`).addEventListener('click', () => {
      const mo = benConMo(ben, { trai: vung.classList.contains('mo-trai'), phai: vung.classList.contains('mo-phai') });
      datMo('trai', mo.trai); datMo('phai', mo.phai);
    });
  }
  khung.addEventListener('pointerdown', () => { if (vung.classList.contains('lam-gon')) { datMo('trai', false); datMo('phai', false); } });
  // Nút theo ngữ cảnh: "Thả dù" / "Đáp đất ngay" là HÀNH ĐỘNG một lần, chặn ở pha capture để trình nghe giữ-phím (chạy / nhảy) không nhận.
  const lamViec = (viec: ViecNut) => {
    if (viec === 'den') { datCheDoDen(denKeTiep(cheDoDen)); return; }
    if (viec === 'tha-du') { roiBay(true); menuCheDo.dongBo(); menuXe.dongBo(); }
    else if (viec === 'dap-dat') {
      if (cheDoDC === 'bay') { roiBay(true); menuCheDo.dongBo(); menuXe.dongBo(); }
      if (du) du = { ...du, nhanh: true };
    }
  };
  // Máy tính (đợt 4 Phase A4): đang bay thì nút chế độ là "Thả dù" - bấm là bung dù, không mở menu.
  hoi('#doi-che-do').addEventListener('click', (e) => { if (cheDoDC === 'bay') { e.stopImmediatePropagation(); lamViec('tha-du'); } }, true);
  vung.addEventListener('pointerdown', (e) => {
    if (vung.classList.contains('chinh-nut')) return;
    const nut = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-nut]') : null;
    const viec = nut?.dataset.viec as ViecNut | undefined;
    if (viec === 'tha-du' || viec === 'dap-dat' || viec === 'den') { e.stopPropagation(); lamViec(viec); }
    // Đợt 8 P4 (Y19): nút "Tăng tốc" khi lái - GIỮ để chạy nhanh (không gửi "nhảy" = phanh tay).
    if (viec === 'tang-toc' && nut) {
      e.stopPropagation();
      tangTocCham = true;
      const nha = () => { tangTocCham = false; nut.removeEventListener('pointerup', nha); nut.removeEventListener('pointercancel', nha); nut.removeEventListener('lostpointercapture', nha); };
      try { nut.setPointerCapture(e.pointerId); } catch { /* đã nhả */ }
      nut.addEventListener('pointerup', nha); nut.addEventListener('pointercancel', nha); nut.addEventListener('lostpointercapture', nha);
    }
  }, true);
  let khoaNguCanh = '';
  let tangTocCham = false;
  // H2: nút ▲ / ▼ khi bay (cảm ứng) - GIỮ để lên / hạ; nhả, hủy hoặc mất con trỏ là thôi.
  for (const nut of vung.querySelectorAll<HTMLElement>('[data-bay]')) {
    const len = nut.dataset.bay === 'len';
    const dat = (giu: boolean) => { if (len) bayLenCham = giu; else bayXuongCham = giu; nut.classList.toggle('dang-giu', giu); };
    nut.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { nut.setPointerCapture(e.pointerId); } catch { /* đã nhả */ } dat(true); });
    for (const ten of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) nut.addEventListener(ten, () => dat(false));
  }
  let lopBay: boolean | null = null;
  const datNutNguCanh = (lai: boolean) => {
    const nc = nutNguCanh({ lai, bay: cheDoDC === 'bay', du: du !== null });
    const khoa = `${nc.tren}|${nc.duoi}|${cheDoDen}`;
    if (khoa === khoaNguCanh) return;
    khoaNguCanh = khoa;
    for (const [el, viec] of [[nutChay, nc.tren], [nutNhay, nc.duoi]] as const) {
      if (!el) continue;
      el.hidden = viec === null;
      // Đợt 9 Q1 (Z16): biểu tượng có hoạt ảnh theo việc (`giao-dien/bieu-tuong.ts`); đèn vẽ tia theo chế độ tắt / cos / pha.
      if (viec) { el.dataset.viec = viec; el.dataset.den = cheDoDen; datNutBieuTuong(el, viec, viec === 'den' ? t(NHAN_DEN[cheDoDen]) : t(NHAN_VIEC[viec])); }
    }
  };

  // ---- Ẩn giao diện để ngắm cảnh / chụp ảnh (phím F); nút mờ "Hiện giao diện" để quay lại trên màn cảm ứng.
  const nutHienLai = hoi('#hien-lai');
  const anGiaoDien = (an: boolean) => { vung.classList.toggle('an-gd', an); nutHienLai.hidden = !an; };
  hoi('#an-giao-dien').addEventListener('click', () => anGiaoDien(true));
  nutHienLai.addEventListener('click', () => anGiaoDien(false));

  // ---- Thời tiết: ô chọn trong Cài đặt và menu nhanh ở thanh dưới là HAI lối vào của cùng một giá trị.
  const chonThoiTiet = hoi<HTMLSelectElement>('#thoi-tiet');
  for (const k of Object.keys(NHAN_THOI_TIET) as ThoiTiet[]) chonThoiTiet.add(new Option(t(NHAN_THOI_TIET[k]), k));
  const menuThoiTiet = taoMenu<ThoiTiet>(
    hoi('#doi-thoi-tiet'), (Object.keys(NHAN_THOI_TIET) as ThoiTiet[]).map((ma) => ({ ma, nhan: t(NHAN_THOI_TIET[ma]) })),
    () => thoiTiet.dang(), (ma) => { thoiTiet.dat(ma); chonThoiTiet.value = ma; }, t('Chọn thời tiết'),
  );
  chonThoiTiet.addEventListener('change', () => { thoiTiet.dat(chonThoiTiet.value as ThoiTiet); menuThoiTiet.dongBo(); });

  // ---- Tham quan tự động: lần lượt đưa người chơi tới từng địa danh, camera xoay chậm quanh; bấm lại nút để dừng.
  const nutTour = hoi('#tour');
  const tienDoTour = hoi('#tour-tien-do');
  const nhanTour = nutTour.querySelector<HTMLElement>('.nhan') ?? nutTour;
  const dungTour = () => { tour = null; nhanTour.textContent = t('Tham quan tự động'); tienDoTour.hidden = true; nutTour.classList.remove('dang-tour'); vung.classList.remove('dang-tour'); nutTour.setAttribute('aria-pressed', 'false'); };
  const giamChuyenDong = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  nutTour.hidden = poi.length === 0;
  const batTour = () => {
    const q = vl.viTri();
    tour = taoTour(xepTuyen(poi, { x: q.x, z: q.z }));
    nhanTour.textContent = t('Dừng tham quan');
    tienDoTour.hidden = false;
    nutTour.classList.add('dang-tour');
    vung.classList.add('dang-tour');
    nutTour.setAttribute('aria-pressed', 'true');
  };
  nutTour.addEventListener('click', () => { if (du) { lamViec('dap-dat'); return; } if (tour) dungTour(); else batTour(); });
  // Đang treo dù: nút tham quan thành "Đáp đất ngay" (đợt 4 Phase A4) - đổi nhãn khi trạng thái dù đổi.
  // Đợt 5 P3 - ĐÈN NHẠY: đổi đèn NGAY lúc NHẤN phím L (bản cũ đổi lúc NHẢ để đo giữ 300 ms - chậm 0,1-0,3 giây, máy yếu tới 1 giây).
  // Giữ L >= 300 ms là nháy pha: lúc nhả trả lại chế độ trước khi nhấn (lượt đổi ở lúc nhấn bị hủy, không hiện thông báo lần hai).
  const datCheDoDen = (c: CheDoDen, baoChu = true) => {
    cheDoDen = c; khoaNguCanh = '';
    try { kho?.setItem('ban-do-3d.den-xe', c); } catch { /* riêng tư */ }
    if (baoChu) bao(t(NHAN_DEN[c]));
  };
  khiBamL = () => { if (phuongTien === 'di-bo') { denTruocGiu = null; return; } denTruocGiu = cheDoDen; datCheDoDen(denKeTiep(cheDoDen)); };
  khiNhaL = () => {
    if (giuDenTu >= 0 && performance.now() - giuDenTu >= 300 && denTruocGiu) datCheDoDen(denTruocGiu, false);
    giuDenTu = -1; denTruocGiu = null;
  };
  // Giữ tốc độ: bật / tắt, đổi nấc (phím C, = / -, chạm đồng hồ tốc độ, nút + / -).
  const datGiuToc = (bat: boolean) => {
    if (!bat) { if (giuToc !== null) { giuToc = null; bao(t('Thôi giữ tốc độ')); } return; }
    if (phuongTien === 'di-bo') return;
    const tran = Math.min(thamSoXe(phuongTien).tocToiDa * HE_SO_TANG_TOC[phuongTien], tranTheoBien(batGioiHan, gioiHanDang) ?? Infinity);
    const g = batGiuToc(trangThaiXe.toc, tran);
    if (g === null) { bao(t('Chạy tới rồi mới giữ tốc độ được')); return; }
    giuToc = g; bao(`${t('Giữ tốc độ')} ${Math.round(sangKmh(g))} km/h`);
  };
  const doiNacGiu = (buoc: number) => {
    if (giuToc === null || phuongTien === 'di-bo') return;
    const tran = Math.min(thamSoXe(phuongTien).tocToiDa * HE_SO_TANG_TOC[phuongTien], tranTheoBien(batGioiHan, gioiHanDang) ?? Infinity);
    giuToc = doiGiuToc(giuToc, buoc, tran); bao(`${t('Giữ tốc độ')} ${Math.round(sangKmh(giuToc))} km/h`);
  };
  hoi('#dong-ho-toc').addEventListener('click', () => datGiuToc(giuToc === null));
  hoi('#dht-cong').addEventListener('click', (e) => { e.stopPropagation(); doiNacGiu(1); });
  hoi('#dht-tru').addEventListener('click', (e) => { e.stopPropagation(); doiNacGiu(-1); });
  {
    const o = hoi<HTMLInputElement>('#gioi-han-toc');
    o.checked = batGioiHan;
    o.addEventListener('change', () => { batGioiHan = o.checked; try { kho?.setItem('ban-do-3d.gioi-han-toc', batGioiHan ? '1' : '0'); } catch { /* riêng tư */ } });
  }
  let tourLaDapDat = false;
  const datNutTourDu = () => {
    const dangDu = du !== null;
    if (dangDu === tourLaDapDat) return;
    tourLaDapDat = dangDu;
    nutTour.classList.toggle('dap-dat', dangDu);
    nhanTour.textContent = dangDu ? t('Đáp đất ngay') : t(tour ? 'Dừng tham quan' : 'Tham quan tự động');
  };

  // ---- CHẾ ĐỘ KIOSK (mục 2.3, màn hình cảm ứng ở trụ sở / điểm du lịch): mở bằng `?kiosk=1`. Không ai chạm trong `cho` giây
  // (mặc định 60) thì tự chạy tham quan, hết tuyến chạy lại; có người chạm là dừng để họ tự điều khiển.
  const choKiosk = Math.min(600, Math.max(3, Number(thamSo.get('cho')) || 60));
  let giayRoi = 0;
  let tourCuaKiosk = false;
  if (kiosk) {
    const coNguoi = () => { giayRoi = 0; if (tourCuaKiosk && tour) { tourCuaKiosk = false; dungTour(); } };
    for (const sk of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(sk, coNguoi, { passive: true });
  }

  // ---- Chụp ảnh (mục 7.6): ẩn giao diện, dựng một khung hình rồi lưu NGAY trong cùng lượt (bộ đệm vẽ chưa bị xóa).
  let chupAnh = false;
  let thuyVan: import('./giao-dien/thuy-van').LopThuyVan | null = null;
  /** B2: màn đen DevTools đang phủ -> không vẽ / mô phỏng. */
  let manDen = false;
  hoi('#chup-anh').addEventListener('click', () => { chupAnh = true; });
  // ---- CHECKIN + ALBUM (Phase 12): nhân vật giơ máy ảnh, lóe trắng, ảnh nổi lên rồi bay vào nút Album; ảnh lưu IndexedDB.
  const album = taoAlbum();
  let checkinCon = 0;
  let checkinDaChup = false;
  let flashCon = 0;
  const denFlash = new THREE.PointLight('#ffffff', 0, 14, 2);
  canh.add(denFlash);
  const vFlash = new THREE.Vector3();
  const mayAnh = new THREE.PerspectiveCamera(60, 1, 0.2, 30000);
  let anhVaoAlbum = false;
  hoi('#checkin').addEventListener('click', () => { if (checkinCon <= 0) { checkinCon = DAI_MOT_LUOT['chup-anh']; checkinDaChup = false; } });
  const hopAlbum = hoi<HTMLDialogElement>('#album');
  const veAlbum = async () => {
    const ds = await album.ds();
    const ul = hoi('#album-ds');
    for (const im of ul.querySelectorAll('img')) URL.revokeObjectURL(im.src);
    ul.replaceChildren(...(ds.length ? ds.map((a) => {
      const li = document.createElement('li');
      const url = URL.createObjectURL(a.blob);
      const im = document.createElement('img'); im.src = url; im.alt = a.ten;
      const p0 = document.createElement('p'); p0.className = 'hang-nut';
      // Đợt 5 P7: "Tải về" -> "Xem": mở ảnh trong hộp nổi (nút X đóng + nút Tải về).
      const tai = document.createElement('button'); tai.type = 'button'; tai.textContent = t('Xem');
      tai.addEventListener('click', () => moXemAnh(url, a.ten));
      const xoa = document.createElement('button'); xoa.type = 'button'; xoa.textContent = t('Xóa');
      xoa.addEventListener('click', () => { void album.xoa(a.id).then(veAlbum); });
      p0.append(tai, xoa); li.append(im, p0);
      return li;
    }) : [Object.assign(document.createElement('li'), { textContent: t('Album chưa có ảnh nào.') })]));
  };
  hoi('#mo-album').addEventListener('click', () => { void veAlbum().then(() => moHop(hopAlbum)); });
  const hopXemAnh = hoi<HTMLDialogElement>('#xem-anh');
  const anhXem = hoi<HTMLImageElement>('#xem-anh-img');
  let tenXem = '';
  const moXemAnh = (url: string, ten: string) => { anhXem.src = url; anhXem.alt = ten; tenXem = ten; hoi('#xem-anh-td').textContent = ten; moHop(hopXemAnh); };
  hoi('#xem-anh-dong').addEventListener('click', () => hopXemAnh.close());
  hoi('#xem-anh-tai').addEventListener('click', () => { const l = document.createElement('a'); l.href = anhXem.src; l.download = `${tenXem}.png`; l.click(); });
  hopXemAnh.addEventListener('click', (e) => { if (e.target === hopXemAnh) hopXemAnh.close(); });
  hoi('#dong-album').addEventListener('click', () => hopAlbum.close());
  // ---- Chế độ chụp ảnh (đợt 4 Phase F1): module nạp trễ; khi mở thì vòng lặp chính đóng băng thế giới (xem đầu `vong`).
  let cheDoAnh: { khung: (dt: number) => void; veKhung: () => void; dong: () => void } | null = null;
  (window as any).__thuyVan = () => thuyVan;
  const moCheDoAnh = () => {
    if (cheDoAnh || coHopMo()) return;
    void import('./giao-dien/che-do-anh').then((m) => {
      cheDoAnh = m.moCheDoAnh({
        ve, canh, may, vung, tam: () => nv.position.clone(), t, bao,
        anTuDong: (an) => { if (nguoi) nguoi.nhom.visible = !an; xeCo.nhom.visible = !an && muc !== 'thap'; },
        vaoAlbum: (b, ten) => { void album.them(b, ten); },
        inThuyVan: (g, w, h) => thuyVan?.veLen(g, w, h),
        thoat: () => { cheDoAnh = null; },
      });
    });
  };
  hoi('#che-do-anh').addEventListener('click', moCheDoAnh);
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !(e.target as HTMLElement).closest?.('input, textarea, select') && !coHopMo()) moCheDoAnh(); });
  (window as any).__cheDoAnh = () => cheDoAnh;
  // ---- Quay phim (đợt 4 Phase F2): module nạp trễ; thế giới VẪN chạy, camera phim áp ngay trước khi vẽ (xem `ve.render` trong `vong`).
  let quayPhim: { ap: () => void; sauVe: () => void; dong: () => void; dangGhi: () => boolean } | null = null;
  const moQuayPhim = () => {
    if (quayPhim || coHopMo()) return;
    cheDoAnh?.dong();
    void import('./giao-dien/quay-phim').then((m) => {
      quayPhim = m.moQuayPhim({
        ve, may, vung, t, bao, tam: () => nv.position.clone(), huong: () => dk.xoay, luongAm: () => amThanh.luongGhi(),
        tranGiay: muc === 'thap' ? 15 : 30, thoat: () => { quayPhim = null; },
        thuyVan: () => (thuyVan?.dangHien() ? thuyVan : null),
      });
    });
  };
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey && !(e.target as HTMLElement).closest?.('input, textarea, select') && !coHopMo()) moQuayPhim(); });
  addEventListener('che-do-anh:quay-phim', moQuayPhim);
  (window as any).__quayPhim = () => quayPhim;
  (window as any).__viTriMay = () => may.position.toArray();
  // Đợt 5 P7: CHỚP ĐÈN trước (đèn flash thật ở máy ảnh trên tay + lóe trắng màn hình), RỒI ảnh mới hiện và bay vào Album.
  const loeManHinh = () => { const loe = hoi('#loe'); loe.hidden = false; loe.style.animation = 'none'; void loe.offsetWidth; loe.style.animation = ''; window.setTimeout(() => { loe.hidden = true; }, 520); };
  const bayVaoAlbum = (blob: Blob) => {
    const im = hoi<HTMLImageElement>('#anh-bay');
    im.src = URL.createObjectURL(blob);
    window.setTimeout(() => {
      im.hidden = false;
      Object.assign(im.style, { left: '50%', top: '50%', width: '46%', opacity: '1', transform: 'translate(-50%, -50%)' });
    }, 380);
    window.setTimeout(() => {
      // Nút Album ở dãy nút trên bên phải: bay về góc đó (tọa độ phần trăm của vùng chơi - đúng cả khi giao diện bị quay).
      Object.assign(im.style, { left: '86%', top: '4%', width: '3%', opacity: '0.2' });
    }, 1300);
    window.setTimeout(() => { im.hidden = true; URL.revokeObjectURL(im.src); bao(t('Đã lưu ảnh vào Album.')); }, 2300);
  };
  // ---- CẢNH SÁT KHU VỰC (Phase 12): đứng ở cổng trụ sở / văn phòng ấp / công an; tới gần thì chào, giữ khoảng cách, nói chuyện.
  const dsCskv = poi.filter((q) => (LOAI_CO_CSKV as readonly string[]).includes(q.loai)).slice(0, 8).map((q, i) => {
    const ct = viTriCongTrinh.find((c) => c.ma === q.ma);
    const vt = ct ? truocCong(ct, 2.5) : { x: q.x + 3, z: q.z + 3 };
    const huong = ct ? ct.huong + Math.PI : 0;
    const c = { ...chuanHoa({ gioiTinh: i % 3 === 2 ? 'nu' : 'nam', dang: 'vua', cao: 1.7, da: 1, toc: 'ngan', mauToc: 0, trangPhuc: 'du-khach', mauAo: 0 }), trangPhuc: 'cskv' } as CauHinhNhanVat;
    const goc = new THREE.Group();
    canh.add(goc);
    if (coVaCham) vl.themHop({ x: vt.x, y: caoMat(vt.x, vt.z) + 0.9, z: vt.z, nuaX: 1.1, nuaY: 0.9, nuaZ: 1.1, huong });
    return { ...vt, huong, c, goc, that: null as null | { nhom: THREE.Group; capNhat: (dt: number, tt: TrangThaiNv) => void }, khoi: null as NhanVat | null, chao: 0, cau: 0 };
  });
  const hoiThoai = hoi('#hoi-thoai');
  let cskvDangNoi: (typeof dsCskv)[number] | null = null;
  hoi('#hoi-thoai-tiep').addEventListener('click', () => { if (cskvDangNoi) { cskvDangNoi.cau += 1; hoi('#hoi-thoai-chu').textContent = t(cauThu(cskvDangNoi.cau, dlMayChuCskv)); } });
  hoi('#hoi-thoai-dong').addEventListener('click', () => { hoiThoai.hidden = true; if (cskvDangNoi) cskvDangNoi.chao = 99; });
  const dlMayChuCskv = noiDungMayChu.cskv;

  // Bản đồ lớn: bấm vào bản đồ nhỏ để mở; bấm một điểm TRONG xã để dịch chuyển tới đó.
  const hopBanDo = hoi<HTMLDialogElement>('#ban-do-lon');
  const khungLon = hoi<HTMLCanvasElement>('#ban-do-lon-anh');
  const banDoLon = taoBanDoNho(khungLon, d, ranh, dlNuoc.ho, poi, true);
  const baoBanDo = hoi('#ban-do-lon-bao');
  const moBanDo = () => { baoBanDo.textContent = ''; moHop(hopBanDo); };
  hoi('#ban-do').addEventListener('click', moBanDo);
  hoi('#dong-ban-do-lon').addEventListener('click', () => hopBanDo.close());
  // Thu phóng + kéo (đợt 3 ngày 14/10/2026): lăn chuột / chụm hai ngón quanh điểm dưới con trỏ, kéo một ngón để dời, bốn nút.
  // Tọa độ lấy bằng `offsetX / offsetY` - hệ RIÊNG của phần tử, đúng cả khi vùng chơi đang bị quay 90 độ.
  const anhTl = () => khungLon.width / Math.max(1, khungLon.clientWidth);
  const ngon = new Map<number, { x: number; y: number }>();
  let daKeo = 0;
  khungLon.addEventListener('pointerdown', (e) => {
    ngon.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (ngon.size === 1) daKeo = 0;
    khungLon.setPointerCapture(e.pointerId);
  });
  khungLon.addEventListener('pointermove', (e) => {
    const cu = ngon.get(e.pointerId);
    if (!cu) return;
    const moi = { x: e.offsetX, y: e.offsetY };
    if (ngon.size === 1) {
      banDoLon.keo((moi.x - cu.x) * anhTl(), (moi.y - cu.y) * anhTl());
      daKeo += Math.hypot(moi.x - cu.x, moi.y - cu.y);
    } else if (ngon.size === 2) {
      const khac = [...ngon.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (khac) {
        // Dời theo TÂM hai ngón rồi phóng quanh tâm mới: vừa thu phóng vừa kéo (đợt 4 Phase A3).
        const c = chumHaiNgon(cu, moi, khac);
        banDoLon.keo(c.dx * anhTl(), c.dy * anhTl());
        banDoLon.phong(c.k, c.cx * anhTl(), c.cy * anhTl());
      }
      daKeo = Infinity;
    }
    ngon.set(e.pointerId, moi);
  });
  const nhaNgon = (e: PointerEvent) => { ngon.delete(e.pointerId); };
  // Tọa độ dưới con trỏ / ngón tay (đợt 4 Phase A3): rê chuột hoặc chạm giữ trên bản đồ lớn.
  const bdToaDo = hoi('#bd-toa-do');
  const hienToaDoBd = (e: PointerEvent) => {
    const [x, z] = banDoLon.tuDiemAnh(e.offsetX * anhTl(), e.offsetY * anhTl());
    const [kd, vd] = sangLonLat(x, z, mt.gocUtm);
    bdToaDo.textContent = `${chuToaDo(kd, vd, document.documentElement.lang === 'en')} · x ${Math.round(x)} z ${Math.round(z)}`;
    bdToaDo.hidden = false;
  };
  khungLon.addEventListener('pointermove', (e) => { if (ngon.size <= 1) hienToaDoBd(e); });
  khungLon.addEventListener('pointerdown', hienToaDoBd);
  khungLon.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') bdToaDo.hidden = true; });
  hoi<HTMLFormElement>('#bd-di-toi').addEventListener('submit', (e) => {
    e.preventDefault();
    const o = hoi<HTMLInputElement>('#bd-o-toa-do');
    const xz = docToaDo(o.value, mt.gocUtm);
    if (!xz) { baoBanDo.textContent = t('Không đọc được tọa độ. Gõ "vĩ độ, kinh độ" như 10.48172, 104.99001 hoặc "x -1812 z -679".'); return; }
    denNoi(xz[0], xz[1]);
    hopBanDo.close();
  });
  khungLon.addEventListener('pointerup', nhaNgon);
  khungLon.addEventListener('pointercancel', nhaNgon);
  khungLon.addEventListener('wheel', (e) => {
    e.preventDefault();
    banDoLon.phong(e.deltaY > 0 ? 1 / 1.25 : 1.25, e.offsetX * anhTl(), e.offsetY * anhTl());
  }, { passive: false });
  khungLon.addEventListener('click', (e) => {
    // Vừa kéo / chụm thì KHÔNG dịch chuyển - chỉ một cú chạm gọn (lệch dưới 8 điểm ảnh) mới tính là bấm.
    if (daKeo > 8) return;
    const [x, z] = banDoLon.tuDiemAnh(e.offsetX * anhTl(), e.offsetY * anhTl());
    denNoi(x, z);
    hopBanDo.close();
  });
  const giuaAnh = (): [number, number] => [khungLon.width / 2, khungLon.height / 2];
  (window as any).__bdLon = () => ({ k: banDoLon.doPhong(), tam: banDoLon.tuDiemAnh(...giuaAnh()) });
  hoi('#bd-phong-to').addEventListener('click', () => banDoLon.phong(1.6, ...giuaAnh()));
  hoi('#bd-thu-nho').addEventListener('click', () => banDoLon.phong(1 / 1.6, ...giuaAnh()));
  hoi('#bd-ve-giua').addEventListener('click', () => { const q = vl.viTri(); banDoLon.datTam(q.x, q.z, Math.max(3, banDoLon.doPhong())); });
  hoi('#bd-toan-xa').addEventListener('click', () => banDoLon.datTam(d.x0 + d.rong / 2, d.z0 + d.dai / 2, 1));
  hopBanDo.addEventListener('keydown', (e) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); banDoLon.phong(1.6, ...giuaAnh()); }
    if (e.key === '-' || e.key === '_') { e.preventDefault(); banDoLon.phong(1 / 1.6, ...giuaAnh()); }
  });

  // Mốc khung hình trước: lấy ở KHUNG ĐẦU TIÊN, không lấy `performance.now()` ở đây. Mốc `requestAnimationFrame` truyền vào là
  // lúc BẮT ĐẦU khung hình - trên máy chậm nó SỚM hơn `performance.now()` lấy lúc khởi động, cho bước thời gian ÂM (đo thật:
  // -290 ms) và nhân vật bị đẩy xuyên mặt đất ngay khung đầu.
  // ---- Bảng địa danh: yêu thích + chia sẻ vị trí.
  const nutYeuThich = hoi('#dd-yeu-thich');
  nutYeuThich.addEventListener('click', () => { if (poiDangHien) nutYeuThich.setAttribute('aria-pressed', String(doiYeuThich(kho, poiDangHien.ma))); });
  hoi('#dd-chia-se').addEventListener('click', () => { if (poiDangHien) chepLienKet(poiDangHien.x + 4, poiDangHien.z); });
  // Thuyết minh (mục 7.4): trình duyệt tự đọc đoạn giới thiệu - không tệp âm thanh, không gửi gì đi. Chữ vẫn hiện làm phụ đề.
  const nutNghe = hoi('#dd-nghe');
  const coGiong = 'speechSynthesis' in window;
  const dungDoc = () => { if (coGiong) window.speechSynthesis.cancel(); nutNghe.textContent = t('Nghe giới thiệu'); nutNghe.setAttribute('aria-pressed', 'false'); };
  nutNghe.addEventListener('click', () => {
    if (!coGiong || !poiDangHien?.moTa) return;
    if (nutNghe.getAttribute('aria-pressed') === 'true') { dungDoc(); return; }
    const cau = new SpeechSynthesisUtterance(`${poiDangHien.ten}. ${poiDangHien.moTa}`);
    cau.lang = 'vi-VN';
    cau.onend = dungDoc;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(cau);
    nutNghe.textContent = t('Dừng đọc');
    nutNghe.setAttribute('aria-pressed', 'true');
  });

  // ---- Phím tắt (mục 7.1). Đang gõ trong ô nhập hoặc đang mở một hộp thoại thì không bắt.
  const coHopMo = () => hop.open || hopCaiDat.open || hopBanDo.open || hopNv.open || nvSapMo || hopHd.open;
  // Mã phím nhận từ `ganDieuKhien` đã chuẩn hóa qua bộ gõ tiếng Việt (Telex gửi "ư" thay cho W...) và chỉ gọi khi phím vừa được
  // bấm (gói lặp của bộ gõ không gọi lại) - đợt 4, Phase A1.
  khiBamPhimTat = (ma, e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (ma === 'Escape' && lap) { xongLap(); return; }
    if (ma === 'Escape' && vung.classList.contains('an-gd')) { anGiaoDien(false); return; }
    if (coHopMo() || coMenuMo()) return;
    if (ma === 'KeyX') doiXe();
    else if (ma === 'KeyV') doiCamera();
    else if (ma === 'KeyB') doiCheDo();
    else if (ma === 'KeyE') xuongXe();
    else if (ma === 'KeyG') hoi<HTMLButtonElement>('#dong-tac').click();
    else if (ma === 'KeyT') hoi<HTMLButtonElement>('#cau-mau').click();
    else if (ma === 'KeyF') anGiaoDien(!vung.classList.contains('an-gd'));
    else if (ma === 'KeyM') moBanDo();
    else if (ma === 'KeyH') moHop(hopHd);
    else if (ma === 'KeyC' && phuongTien !== 'di-bo') datGiuToc(giuToc === null);
    // Đợt 8 P4 (Y7): phím Z bật / tắt BÒ (đi bộ).
    else if (ma === 'KeyZ' && phuongTien === 'di-bo' && cheDoDC !== 'bay') { dongTac = dongTac === 'bo' ? 'khong' : 'bo'; phaDongTac = 0; menuDongTac.dongBo(); }
    else if ((ma === 'Equal' || ma === 'NumpadAdd') && phuongTien !== 'di-bo') doiNacGiu(1);
    else if ((ma === 'Minus' || ma === 'NumpadSubtract') && phuongTien !== 'di-bo') doiNacGiu(-1);
    else if (ma === 'Tab') { e.preventDefault(); moDs(); }
  };

  let truoc = -1;
  const [vBay, vPhai, vLenCam, LEN_TROI, mtBay] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Matrix4()];
  const [vTam, vGoc, vPhaiVai, vDinhDau] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const pBayXem = { x: 0, y: 0, z: 0 };
  const vCamThu = new THREE.Vector3();
  const tayLap: import('./the-gioi/mo-hinh').TayDung = { trai: new THREE.Vector3(), phai: new THREE.Vector3(), bamTrai: 0, bamPhai: 0 };
  const [vMuLap, vCanhLap] = [new THREE.Vector3(), new THREE.Vector3()];
  let lxThan = { x: 0, v: 0 };
  const [vDoNpc, vHuongNpc] = [new THREE.Vector3(), new THREE.Vector3()];
  const vGhiCam = new THREE.Vector3();
  const nhatKyTuThe: Array<NonNullable<ReturnType<NhanVatThat['tuThe']>>> = [];
  const dangLaiDo = () => ({ huong: Math.round(trangThaiXe.huong * 1000) / 1000, toc: Math.round(trangThaiXe.toc * 100) / 100, lai: Math.round(trangThaiXe.lai * 1000) / 1000 });
  let khung1s = 0;
  let giayChuaGhi = 0;
  let moc1s = performance.now();
  let trongLanCuoi = { x: bx, z: bz };
  let poiDangHien: Poi | null = null;
  // E2d: tô sáng tòa nhà của điểm đang hiện bảng (nạp trễ lớp three.js lần đầu cần).
  const poiToa = poi.filter((q) => q.toa);
  const trongToaGan = (x: number, z: number): Poi | null => {
    for (const q of poiToa) if (trongVong(x, z, q.toa!.vong) || Math.hypot(q.x - x, q.z - z) < 30) return q;
    return null;
  };
  let toSang: import('./the-gioi/to-sang-toa').ToSangToa | null = null;
  const datToSang = (q: Poi | null) => {
    if (!q?.toa) { toSang?.dat(null); return; }
    const y0 = q.toa.vong.reduce((m, [x, z]) => Math.min(m, caoTai(d, x, z)), Infinity);
    if (toSang) { toSang.dat(q.toa, y0); return; }
    void import('./the-gioi/to-sang-toa').then((m) => { toSang = m.dungToSangToa(); canh.add(toSang.nhom); if (poiDangHien === q) toSang.dat(q.toa!, y0); }).catch(() => undefined);
  };
  (window as any).__toSangToa = () => (toSang?.nhom.visible ? poiDangHien?.toa?.id ?? null : null);
  /** 40 khung hình đầu: [dt, chân, mặt đất] - cho phép thử dò lỗi lúc khởi động. */
  const nhatKy: Array<[number, number, number]> = [];
  let phaBuoc = 0;
  let bienDoBuoc = 0;

  const htmlGoc = document.documentElement;
  const vong = (bayGio: number) => {
    // O2: khóa 30 khung/giây khi pin yếu - bỏ khung TRƯỚC khi tính bước thời gian (khung sau nhận đủ dt).
    if (boKhung(bayGio, truoc, khoaFps)) { requestAnimationFrame(vong); return; }
    if (manDen) { truoc = -1; requestAnimationFrame(vong); return; }
    const dt = truoc < 0 ? 0 : Math.min(0.1, Math.max(0, (bayGio - truoc) / 1000));
    truoc = bayGio;
    // Chế độ chụp ảnh (F1): THẾ GIỚI ĐÓNG BĂNG - chỉ camera của chế độ ảnh chạy, vẽ rồi sang khung sau.
    if (cheDoAnh) { cheDoAnh.khung(dt); cheDoAnh.veKhung(); requestAnimationFrame(vong); return; }
    // Đồng hồ TRÒ CHƠI (giây đã mô phỏng) - phép thử trình duyệt chờ theo nó: máy không card đồ họa chỉ 1-3 khung/giây, mỗi khung
    // tối đa 0,1 giây, nên chờ theo đồng hồ thật là đo sai.
    (window as any).__tg = ((window as any).__tg ?? 0) + dt;

    // Hướng đi theo CAMERA: tiến = hướng camera đang nhìn (chiếu xuống mặt đất). Hộp dịch chuyển mở thì đứng yên.
    const sin = Math.sin(dk.xoay);
    const cos = Math.cos(dk.xoay);
    const dung = coHopMo();
    // Tay cầm game (nếu có cắm): cần trái đi, cần phải xoay camera, A nhảy, B chạy. Không đụng tới thì bàn phím / cảm ứng quyết.
    const tayCam = docTayCam(navigator.getGamepads?.().find((g) => g?.connected));
    const vao = tayCam.coDung
      ? { ngang: tayCam.ngang || dk.ngang, doc: tayCam.doc || dk.doc, chay: tayCam.chay || dk.chay || tangTocCham, nhay: tayCam.nhay || dk.nhay }
      : { ngang: dk.ngang, doc: dk.doc, chay: dk.chay || tangTocCham, nhay: dk.nhay };
    // Chạy tự động (khóa ở cần điều khiển): chạy thẳng theo hướng camera, vẫn bẻ lái được bằng cách kéo xoay góc nhìn.
    if (dk.tuChay && !tayCam.coDung) { vao.ngang = 0; vao.doc = 1; vao.chay = true; }
    dk.xoay -= tayCam.xoayNgang * dt * 2.2;
    dk.ngang90 = Math.min(1.35, Math.max(-1, dk.ngang90 + tayCam.xoayDoc * dt * 1.4));
    // U5: hoạt cảnh lắp chong chóng - phím đi / cần điều khiển / nhảy = bỏ qua. H2: thứ nhất - mắt theo dòng thời gian (cúi nhìn tay).
    if (lap) {
      const truoc = lap.t;
      lap.t += dt;
      if (Math.hypot(vao.doc, vao.ngang) > 0.2 || vao.nhay) xongLap();
      else {
        for (const a of amGiua(truoc, lap.t, lap.giam)) amThanh2.amLap(a);
        kLap = khungLap(lap.t, { cao: cauHinhNv.cao, giam: lap.giam });
        if (lap.gocTruoc === 'thu-nhat' && gocNhin === 'thu-nhat') {
          dk.xoay = lap.xoay0; dk.ngang90 = lap.ngang0 + (kLap.matNgang - lap.ngang0) * kLap.matTron; dk.lucKeo = performance.now();
        }
        if (kLap.xong) xongLap();
      }
    }
    // `bay` = đang bay tự do; `goc` = góc nhìn đang dùng (tham quan tự động luôn thứ ba). `dangDu` = đang thả dù.
    const bay = !tour && cheDoDC === 'bay';
    const goc: GocNhin = tour ? 'thu-ba' : gocNhin;
    const dangDu = !tour && du !== null;
    // Nằm trườn (giữ C): chỉ khi đi bộ trên mặt đất.
    const truon = dk.truon && !bay && !dangDu && phuongTien === 'di-bo' && !vl.dangBoi();
    if (cheDoGio !== 'co-dinh') { gio = buocGio(cheDoGio, gio, dt, new Date()); oGio.value = gio.toFixed(2); }
    nhanGio.textContent = chuGio(gio);
    // Đang bay tự do thì phím đi điều khiển CAMERA, nhân vật đứng yên.
    let huong = dung || bay ? { x: 0, z: 0 } : { x: vao.ngang * cos - vao.doc * sin, z: -vao.ngang * sin - vao.doc * cos };
    // H3: BẤM ĐỂ ĐI - phím / cần / nhảy / chạy tự động chạm vào là hủy; đổi góc nhìn, lên xe, mở hộp, đổi đi bộ <-> bay cũng hủy.
    if (bamDi) {
      if (nenHuy(vao.ngang, vao.doc, vao.nhay) || dk.tuChay || goc !== 'thu-nhat' || dung || goiXe || lap || phuongTien !== 'di-bo' || bamDi.bay !== bay || vl.dangBoi()) huyBamDi();
      else if (bamDi.pha === 'tim') {
        // Tìm đường trải nhiều khung: tối đa 2 ms mỗi khung.
        hanTim = performance.now() + 2;
        const kq = timDuong.buoc(camBamDi, hetGioTim);
        if (kq === 'khong') { bao(t('Không tìm được đường tới chỗ đó')); huyBamDi(); }
        else if (kq !== 'dang') {
          datLaiTheoDuong(theoDuong);
          bamDi.pha = 'di';
          if (kq === 'gan') bao(t('Không tới được đúng chỗ đó - đi tới chỗ gần nhất'));
          if (hoi<HTMLInputElement>('#duong-cham').checked) { const q = vl.viTri(); dichDen.datDuong(q.x, q.z, timDuong.diem, timDuong.soDiem(), sanTai); }
        }
      } else if (bamDi.pha === 'di') {
        const q = vl.viTri();
        buocTheoDuong(theoDuong, timDuong.diem, timDuong.soDiem(), q.x, q.z, dt);
        if (theoDuong.ket) { bao(t('Bị vướng đường - đã dừng lại')); huyBamDi(); }
        else if (theoDuong.xong) {
          // Đích xa hơn ô lưới: tới mép thì tìm tiếp từ chỗ mới.
          if (bamDi.xa && bamDi.lap < 8 && Math.hypot(bamDi.x - q.x, bamDi.z - q.z) > 2) { bamDi.lap += 1; khoiTim(bamDi); } else huyBamDi();
        } else {
          huong = { x: theoDuong.hx, z: theoDuong.hz };
          vao.chay = vao.chay || theoDuong.chay;
          // Mắt quay dần theo hướng đi, trừ lúc người chơi vừa kéo nhìn quanh.
          if (performance.now() - dk.lucKeo > 1200) dk.xoay = tronGoc(dk.xoay, xoayTheoHuong(theoDuong.hx, theoDuong.hz), dt * 3);
        }
      }
    }
    // GỌI XE (đợt 4 Phase A5): xe chạy tới; tới nơi thì người tự đi tới cửa rồi lên. Người chơi tự đi / nhảy = lên luôn (bỏ qua).
    if (goiXe) {
      goiXe.t += dt;
      const tuDi = Math.hypot(huong.x, huong.z) > 0.05 || vao.nhay;
      // Ngồi vào xe: đặt xe + người đúng chỗ đỗ, đổi sang lái; camera chuyển mượt nốt phần còn lại (đợt 9 Q2).
      const ngoiVao = (g: GoiXe) => {
        denNoi(g.den[0], g.den[1]); trangThaiXe = { ...trangThaiXe, huong: g.huong, toc: 0 }; phuongTien = g.loai; goiXe = null; menuXe.dongBo();
        if (g.pha === 'len') batChuyenCanh(2, 0);
        xoayLen = null;
      };
      if (tuDi || bay || vl.dangBoi()) {
        if (!bay && !vl.dangBoi() && goiXe.pha === 'len') ngoiVao(goiXe);
        else { if (!bay && !vl.dangBoi()) phuongTien = goiXe.loai; goiXe = null; xoayLen = null; menuXe.dongBo(); }
      } else if (goiXe.pha === 'len') {
        goiXe.tLen = (goiXe.tLen ?? 0) + dt;
        if (goiXe.tLen >= giayLen(goiXe.loai)) ngoiVao(goiXe);
      } else if (viTriGoi(goiXe).toi) {
        goiXe.pha = 'di';
        const q0 = vl.viTri();
        const h = huongToiCua(goiXe, q0.x, q0.z);
        if (h) huong = h;
        else {
          // Tới cửa: bắt đầu hoạt cảnh lên xe - chỗ ngồi đo từ mốc `yen` của xe đang đỗ; camera quay dần ra SAU xe.
          goiXe.pha = 'len'; goiXe.tLen = 0; goiXe.tuCho = [q0.x, q0.z]; goiXe.huongTu = nv.rotation.y;
          const xg = xe[goiXe.loai];
          if (xg.moc?.yen) {
            xg.nhom.updateMatrixWorld(true);
            const w = xg.nhom.localToWorld(vChoNgoi.copy(xg.moc.yen));
            goiXe.cho = [w.x, w.z];
            goiXe.nangCuoi = w.y - caoMat(q0.x, q0.z) - 0.53 * cauHinhNv.cao;
          }
          const lech = quyGoc(goiXe.huong - dk.xoay);
          xoayLen = { tu: dk.xoay, den: dk.xoay + lech, ngTu: dk.ngang90, t: 0, dai: giayLen(goiXe.loai) + 0.35 };
        }
      }
    }
    if (xoayLen) {
      xoayLen.t = Math.min(1, xoayLen.t + dt / xoayLen.dai);
      const e = deMem(xoayLen.t);
      dk.xoay = xoayLen.tu + (xoayLen.den - xoayLen.tu) * e;
      dk.ngang90 = xoayLen.ngTu + (0.25 - xoayLen.ngTu) * e;
      if (xoayLen.t >= 1) xoayLen = null;
    }
    const dangBo = dongTac === 'bo' && !vl.dangBoi();
    if (truon || dangBo) vao.chay = false;
    if (dongTac !== 'khong' && (thoiDongTac({ ngang: vao.ngang, doc: bamDi?.pha === 'di' ? 1 : vao.doc, nhay: vao.nhay, truon: dk.truon, tuChay: dk.tuChay }, laKieuDi(dongTac)) || bay || dangDu || phuongTien !== 'di-bo')) {
      thoiDongTacNay(); menuDongTac.dongBo();
    }
    const dongTacDang = dongTac !== 'khong' && !tour && !vl.dangBoi();
    if (dongTacDang) phaDongTac += dt * ((2 * Math.PI) / (14 / 24));
    // Chuyển tiếp nằm / ngồi xuống - đứng dậy (đợt 9 Q2): lúc đứng dậy người chưa đi / nhảy được; lên xe / bay / xuống nước thì bỏ.
    if (dongTacDang) { kVao = buocChuyen(tuTheCua(dongTac as MaDongTac), kVao, dt, false); raTu = null; }
    else if (raTu) {
      kVao = buocChuyen(tuTheCua(raTu), kVao, dt, true);
      if (kVao <= 0 || bay || dangDu || phuongTien !== 'di-bo' || vl.dangBoi() || tour) {
        raTu = null; kVao = 0;
        if (choSau) { dongTac = choSau; phaDongTac = 0; choSau = null; menuDongTac.dongBo(); }
      }
    } else kVao = 0;
    if (raTu) { huong = { x: 0, z: 0 }; vao.nhay = false; }
    // Nhảy CO CHÂN: bấm nhảy khi đang đứng đất đi bộ thì phát một lượt hoạt ảnh `nhay`.
    henNhay = Math.max(0, henNhay - dt);
    if (vao.nhay && !dung && !bay && !dangDu && !truon && phuongTien === 'di-bo' && vl.dangDungDat() && !vl.dangBoi() && henNhay === 0) henNhay = DAI_MOT_LUOT.nhay;
    // BAY: phím đi điều khiển người bay (đầu ở `viTriBay`) - cập nhật TRƯỚC khi đặt thân và camera, không thì thân trễ một khung
    // (bay nhanh 160 m/giây là trễ vài mét). Không ra khỏi xã: ra ngoài thì giữ vị trí ngang, chỉ đổi độ cao.
    const lenBay = vao.nhay || bayLenCham;
    const xuongBay = dk.truon || bayXuongCham;
    if (bay && !dung) {
      const hoMat = cauHinhNv.cao * 0.93 + HO_BAY_MIN;
      const moi = buocBay(viTriBay, dk.xoay, dk.ngang90, { ngang: vao.ngang, doc: vao.doc, len: lenBay, xuong: xuongBay, nhanh: vao.chay }, dt, sanTai, hoMat);
      if (trongVungChoi(ranh, moi.x, moi.z)) viTriBay.set(moi.x, moi.y, moi.z); else viTriBay.y = Math.max(sanTai(viTriBay.x, viTriBay.z) + hoMat, moi.y);
      // H3: bấm để đi khi bay - bay THẲNG tới trên điểm bấm, giữ độ cao (sàn lơ lửng vẫn kẹp bên dưới), tới nơi thì lơ lửng.
      if (bamDi?.pha === 'bay') {
        const toi = buocBayToi(viTriBay.x, viTriBay.z, bamDi.x, bamDi.z, vao.chay ? TOC_BAY_NHANH : TOC_BAY * 1.5, dt, bayToiRa);
        if (performance.now() - dk.lucKeo > 1200 && !toi) dk.xoay = tronGoc(dk.xoay, xoayTheoHuong(bayToiRa.x - viTriBay.x, bayToiRa.z - viTriBay.z), dt * 3);
        viTriBay.x = bayToiRa.x; viTriBay.z = bayToiRa.z;
        if (toi) huyBamDi();
      }
    }
    if (bay) {
      // Lơ lửng: bàn chân (mắt - 0,93 chiều cao) trên mặt đất / mặt nước / mái nhà (tia xuống) ít nhất `sanHoBay` - cất cánh 1 m (chong
      // chóng kéo lên dần, không nhảy vọt); H2: giữ phím xuống thì sàn hạ theo tới 0,05 m, giữ lên thì về lại 1 m.
      const yMat = Math.max(sanTai(viTriBay.x, viTriBay.z), vl.matDuoi(viTriBay.x, viTriBay.z, viTriBay.y));
      const yChan = viTriBay.y - cauHinhNv.cao * 0.93;
      sanHoBay = dung ? sanHoBay : buocSanBay(sanHoBay, yChan - yMat, xuongBay, lenBay);
      viTriBay.y = kepChanBay(yChan, yMat, sanHoBay, dt) + cauHinhNv.cao * 0.93;
    }
    // Tham quan tự động: tới giờ thì nhảy sang địa danh kế; trong lúc đó camera tự xoay, người chơi không điều khiển.
    if (tour) {
      const kq = tour.buoc(dt);
      if (kq === 'het') { dungTour(); if (tourCuaKiosk) batTour(); }
      else if (kq) { denNoi(kq.x + 5, kq.z); dk.khoangCach = 16; dk.ngang90 = 0.3; }
      if (tour) {
        if (!giamChuyenDong) dk.xoay += dt * 0.28;
        const v = tour.viTri();
        tienDoTour.textContent = `${t('Điểm')} ${v.so} / ${v.tong}`;
      }
    }
    if (kiosk && !tour && poi.length > 0) {
      giayRoi += dt;
      if (giayRoi > choKiosk) {
        // Đóng mọi hộp thoại người trước để lại rồi chạy tour.
        for (const h of [hop, hopCaiDat, hopBanDo, hopNv, hopHd]) if (h.open) h.close();
        tourCuaKiosk = true;
        batTour();
      }
    }
    const ptDung = hieuLuc(phuongTien, vl.dangBoi());
    const xemNv = hopNv.open || nvSapMo;
    if (xoayMo) {
      xoayMo.t = xoayMo.dai <= 0 ? 1 : Math.min(1, xoayMo.t + dt / xoayMo.dai);
      const e = deMem(xoayMo.t);
      dk.xoay = xoayMo.tu + (xoayMo.den - xoayMo.tu) * e;
      dk.ngang90 = xoayMo.ngTu + (0.2 - xoayMo.ngTu) * e;
      dk.lucKeo = performance.now() + 1e9;
      if (xoayMo.t >= 1 && !chuyen) { xoayMo = null; moHopNvNgay(); }
    }
    // ---- LÁI XE (`loi/lai-xe.ts`): xe có hướng + tốc độ + góc lái riêng. Tiến / lùi = ga; trái / phải = bẻ lái; phím cách = phanh tay.
    // Đang tham quan tự động / bay tự do / mở hộp thoại thì nhả ga (xe trôi rồi dừng).
    const dangLai = ptDung !== 'di-bo';
    { const q = vl.viTri(); buocNpc(dt, q.x, q.z, !dangLai && cheDoDC !== 'bay' && !du && !tour);
      // Quãng đường cho sổ cái điểm (E2): bỏ bước nhảy > 15 m trong một khung (dịch chuyển, vào lại trang), không tính bay / tham quan tự động.
      if (viTriQd && cheDoDC !== 'bay' && !tour) { const b = Math.hypot(q.x - viTriQd.x, q.z - viTriQd.z); if (b < 15) metQd += b; }
      viTriQd = { x: q.x, z: q.z };
      if (metQd >= 200) { ghiSuKien({ loai: 'quang-duong', met: Math.round(metQd), laiXe: dangLai }); metQd = 0; } }
    // Vật lý chỉ nhận bước tối đa 1/20 giây: máy chậm (khung hình dài tới 0,1 giây) thì chia thành nhiều bước con - trước đây máy
    // dưới 20 khung/giây đi CHẬM hơn thật (đo: còn một nửa ở 2 khung/giây).
    const soBuoc = Math.max(1, Math.ceil(dt / 0.05));
    if (dangLai !== laiTruoc || (dangLai && ptDung !== ptTruoc)) {
      // Vừa lên xe / đổi xe: xe quay theo hướng nhân vật đang nhìn, đứng yên; thân va chạm to theo bề ngang xe.
      trangThaiXe = { huong: nv.rotation.y, toc: 0, lai: 0 };
      vl.datBanKinh(dangLai ? KICH_XE[ptDung as LoaiXe].rong / 2 : 0.3);
      laiTruoc = dangLai; ptTruoc = ptDung;
    }
    biChanTruoc = false;
    if (dangLai) {
      const ts = thamSoXe(ptDung as LoaiXe);
      const tuDo = !dung && !tour && !bay;
      // Biển tốc độ của đoạn đang đi: 4 lần / giây, CÙNG nguồn với bộ nhắc vượt tốc độ (gói thế giới, không có thì theo cấp đường).
      demGioiHan -= dt;
      if (demGioiHan <= 0) {
        demGioiHan = 0.25;
        const q = vl.viTri();
        const g = matDuong.gan(q.x, q.z, 20);
        gioiHanDang = g ? g.tocDo ?? TOC_DO_MAC_DINH[g.cap] ?? 40 : null;
        toiThieuDang = g?.tocMin ?? null;
        // Đợt 9 Q10 (Z6): mặt lầy / cát / đất / đang thi công làm xe chậm lại (nhựa, bê tông như cũ).
        heSoMatDang = g?.mat ? HE_SO_TOC_MAT[g.mat] : 1;
      }
      const phanhNgay = tuDo && (vao.nhay || dk.phanh);
      if (giuToc !== null && (!tuDo || thoiGiuToc({ phanh: phanhNgay, ga: vao.doc, toc: trangThaiXe.toc, giu: giuToc }))) datGiuToc(false);
      const tran0 = tranTheoBien(batGioiHan, gioiHanDang);
      // Đợt 9 Q11 (Z2): đi qua ổ gà / sụt lún / sạt lở thì chậm thêm (tra mỗi khung - ổ gà chỉ nửa mét, 4 lần / giây sẽ trượt qua).
      const heSoMat = heSoMatDang * heSoHH(nv.position.x, nv.position.z);
      const tran = heSoMat < 1 ? Math.min(tran0 ?? Infinity, ts.tocToiDa * HE_SO_TANG_TOC[ptDung as LoaiXe] * heSoMat) : tran0;
      trangThaiXe = buocXe(trangThaiXe, {
        ga: tuDo ? vao.doc : 0, lai: tuDo ? -vao.ngang : 0, nhanh: vao.chay, phanhTay: phanhNgay,
        heSoNhanh: HE_SO_TANG_TOC[ptDung as LoaiXe], tran, giu: giuToc,
      }, dt, ts);
      const [fx, fz] = [-Math.sin(trangThaiXe.huong), -Math.cos(trangThaiXe.huong)];
      // Phía trước / phía SAU (đang lùi) là người hay xe tự động: xe DỪNG, không đâm xuyên (đợt 3 ngày 14/10/2026: trước đây chỉ
      // chặn khi tiến - lùi xe là xuyên qua người và xe khác).
      const kich = KICH_XE[ptDung as LoaiXe];
      const lui = trangThaiXe.toc < 0;
      const [hx, hz] = lui ? [-fx, -fz] : [fx, fz];
      // Phát hiện vi phạm (đợt 4 Phase D6): 10 lần/giây, bộ phát hiện nạp trễ.
      if (boViPham && oNhacVp.checked && !tour) {
        demVp += dt;
        if (demVp >= 0.1) {
          demVp = 0;
          const q = vl.viTri();
          for (const v of boViPham.buoc({ t: performance.now() / 1000, x: q.x, z: q.z, toc: Math.abs(trangThaiXe.toc), fx: hx, fz: hz, laiXe: true, xe: xeCo.soDo().gan })) hienViPham(v);
        }
      }
      if (muc !== 'thap' && Math.abs(trangThaiXe.toc) > 0.2) {
        const q0 = vl.viTri();
        // Người đi bộ: vẫn phanh sớm (vùng phanh) - không bao giờ tông người.
        if (vatChan({ x: q0.x, z: q0.z, fx: hx, fz: hz, rong: kich.rong, dai: kich.dai, toc: 0 }, nguoi?.vatCan() ?? [])) { trangThaiXe.toc = 0; biChanTruoc = true; }
      }
      // Đợt 8 P3 (Y1, Y6): xe khác / cột đèn / cột điện / thùng rác - tới SÁT được (không còn dừng cách 2,5 m), CHẠM thì va: dừng
      // (chạm nhẹ) hoặc nảy lùi + mảnh vỡ văng (va mạnh). Thân hộp gần đúng (`khoangHo`), đo ở vị trí của bước kế tiếp.
      if (Math.abs(trangThaiXe.toc) > 0.05) {
        const q0 = vl.viTri();
        const chieu = Math.sign(trangThaiXe.toc);
        const buoc = trangThaiXe.toc * dt;
        const xeNc = { x: q0.x + hx * buoc, z: q0.z + hz * buoc, fx: hx * chieu, fz: hz * chieu, rong: kich.rong, dai: kich.dai, toc: 0 };
        let va: VatCan | null = null;
        for (const v of xeCo.vatCan()) if (khoangHo(xeNc, v) < 0) { va = v; break; }
        if (!va) for (const v of luoiVatCan.quanh(q0.x, q0.z, kich.dai + 2, 12)) if (khoangHo(xeNc, v) < 0) { va = v; break; }
        // Đợt 9 Q6 (Z24): thùng rác / cột có mã -> tông ĐỔ được (văng, vỡ, cong) theo tốc độ; báo cả phòng chơi.
        const loaiDo = va && 'maVat' in va && typeof va.maVat === 'string' ? loaiCuaMa(va.maVat) : null;
        const kieu = loaiDo ? kieuDo(loaiDo, Math.abs(trangThaiXe.toc)) : null;
        if (va && loaiDo && kieu && kieu !== 'rung') {
          const ma = (va as unknown as { maVat: string }).maVat;
          const toc = Math.abs(trangThaiXe.toc);
          const v = { ma, loai: loaiDo, kieu, x0: va.x, z0: va.z, vx: hx * chieu * toc, vz: hz * chieu * toc, t0: nhieuNguoi.dongHo() };
          themVatDo(v);
          nhieuNguoi.guiDoVat({ ma, x: v.x0, z: v.z0, vx: v.vx, vz: v.vz });
          if (kieu !== 'xe-dich') phatManhVo(va.x, caoMat(va.x, va.z) + 0.5, va.z, hx * chieu, hz * chieu, kieu === 'cong' ? 20 : 8, toc);
          demVaCham += 1;
          trangThaiXe.toc *= heSoTocSauVa(kieu);
          if (kieu === 'cong') biChanTruoc = true;
        } else if (va) {
          const muc = mucVaCham(Math.abs(trangThaiXe.toc));
          if (muc > 0) {
            const [ox, oz] = [(q0.x + va.x) / 2, (q0.z + va.z) / 2];
            phatManhVo(ox, caoMat(ox, oz) + 0.6, oz, hx * chieu, hz * chieu, muc === 2 ? 26 : 12, Math.abs(trangThaiXe.toc));
            demVaCham += 1;
          }
          trangThaiXe.toc = muc === 2 ? -trangThaiXe.toc * 0.2 : 0;
          biChanTruoc = true;
        }
      }
      // MŨI / ĐUÔI XE KHÔNG LẤN VÀO TƯỜNG: thân va chạm là viên nang to theo bề NGANG xe, nên mũi xe dài hơn thò qua tường (lỗi người
      // dùng báo 14/10). Dò ba tia (giữa + hai góc) theo chiều đang chạy, chỉ tính mặt dốc đứng - ta luy, dốc đường không chặn.
      if (Math.abs(trangThaiXe.toc) > 0.05) {
        const q0 = vl.viTri();
        const buoc = Math.abs(trangThaiXe.toc) * dt;
        const can = kich.dai / 2 + buoc + 0.12;
        const [px0, pz0] = [-hz, hx];
        vTam.set(hx, 0, hz);
        for (const lech of [0, -0.45, 0.45]) {
          vGoc.set(q0.x + px0 * kich.rong * lech, vl.chan() + 0.75, q0.z + pz0 * kich.rong * lech);
          // Đợt 9 Q6: bỏ qua trụ cột / thùng rác ven đường - chúng có phép tông riêng (đổ / cong) ở trên.
          const cham = vl.tiaTuong(vGoc, vTam, can, true);
          if (cham !== null && cham < can) { trangThaiXe.toc = 0; biChanTruoc = true; break; }
        }
      }
      const q1 = vl.viTri();
      for (let k = 0; k < soBuoc; k += 1) vl.buocVanToc(dt / soBuoc, fx * trangThaiXe.toc, fz * trangThaiXe.toc);
      // Đâm vào tường / nhà: quãng đi thật ngắn hơn hẳn quãng muốn đi -> tốc độ của xe rút về tốc độ thật (không "ủi" mãi vào tường).
      if (dt > 0 && Math.abs(trangThaiXe.toc) > 0.5) {
        const q2 = vl.viTri();
        const that = ((q2.x - q1.x) * fx + (q2.z - q1.z) * fz) / dt;
        if (Math.abs(that) < Math.abs(trangThaiXe.toc) * 0.5) trangThaiXe.toc = that;
      }
      // Camera tự về SAU XE khi xe đang chạy và người chơi không vừa kéo góc nhìn.
      // Góc thứ NHẤT (đợt 4 Phase A5): luôn nhìn theo mũi xe - thấy vô lăng / tay lái và hai tay - trừ lúc vừa kéo nhìn quanh.
      // Bản trước giữ hướng camera cũ: lên xe xong camera nhìn ngang ra cửa sổ, chỉ thấy khung kính / nắp capo.
      const keoGan = performance.now() - dk.lucKeo < 1500;
      // Đợt 5 P2: LÒ XO TỚI HẠN thay hệ số `dt * 6` - cùng một đường cong ở mọi tốc độ khung, có vận tốc nên bẻ lái liên tục
      // camera quay ĐỀU theo, không khựng một khung rồi vọt (lỗi "xoay giật theo góc cạnh").
      if (gocNhin === 'thu-nhat' && !bay && !keoGan) {
        lxXoay = buocLoXoGoc({ x: dk.xoay, v: lxXoay.v }, trangThaiXe.huong, 9, dt);
        dk.xoay = lxXoay.x;
        lxNgang = buocLoXo({ x: dk.ngang90, v: lxNgang.v }, 0.3, 6, dt);
        dk.ngang90 = lxNgang.x;
      } else {
        lxXoay.v = 0; lxNgang.v = 0;
        if (tuDo && Math.abs(trangThaiXe.toc) > 0.8 && !keoGan) dk.xoay = tronGoc(dk.xoay, trangThaiXe.huong, dt * 2.2);
      }
    } else {
      if (diCung) {
        // Đi nhờ xe (Z20): không chạy vật lý - người theo ghế khách của xe chủ (đặt ở phần vị trí bên dưới). Chủ xuống xe / rời phòng
        // thì bước xuống.
        const k = nhieuNguoi.khac.get(diCung.id);
        if (!k || !laXe(k.pt)) xuongDiCung(`${diCung.ten} ${t('đã xuống xe - bạn cũng xuống')}`);
      } else if (diCap && capTreo) {
        // Đi cáp treo: đứng trong cabin, không chạy vật lý; tới gần ga kia thì bước ra.
        const c = capTreo.sanCabin(diCap.k, (window as any).__tg);
        const tg = capTreo.ga;
        const gan = tg.find((g) => Math.hypot(g.x - c.x, g.z - c.z) < 10 && ((c.chieu === 1 && c.s > c.tong - 12) || (c.chieu === -1 && c.s < 12)));
        if (gan) { diCap = null; denNoi(gan.x + 9, gan.z); bao(t('Đã tới ga')); }
      } else if (dangDu && du) {
        // Thả dù: thân vật lý đứng yên, người treo dù hạ dần; lái ngang bằng phím đi. Chạm mặt (đất, nước, mái nhà) là đáp.
        // Dù có cánh: A / D xoay hướng (người + cánh + camera cùng xoay), W bay tới, S phanh. Không bấm gì thì hạ thẳng - đáp đúng
        // chỗ đã thả (tiêu chí A4). Động cơ đeo lưng đi tự do theo hướng camera.
        let huongDu = huong;
        if (!dung && (du.loai ?? 'luon') !== 'phan-luc') {
          dk.xoay -= vao.ngang * dt * 0.75;
          const tien = vao.doc > 0 ? 0.6 + 0.4 * vao.doc : 0;
          huongDu = { x: -Math.sin(dk.xoay) * tien, z: -Math.cos(dk.xoay) * tien };
        }
        const kq = buocDu(du, dung ? { x: 0, z: 0 } : huongDu, dt, (x, z, y) => Math.max(vl.matDuoi(x, z, y + 0.5), nuoc.mucTai(x, z) ?? -Infinity), !dung && vao.nhay);
        du = trongVungChoi(ranh, kq.du.x, kq.du.z) ? kq.du : { ...kq.du, x: du.x, z: du.z };
        if (kq.chamDat) { vl.dichChuyen(du.x, du.y, du.z); du = null; menuCheDo.dongBo(); menuXe.dongBo(); }
      } else {
        // LẶN (đợt 3 Phase 8): đang bơi giữ C thì lặn xuống, phím cách thì nổi lên.
        if (vl.dangBoi() && !tour) {
          const q0 = vl.viTri();
          const mucN = nuoc.mucTai(q0.x, q0.z);
          const sauToiDa = mucN === null ? 0 : Math.max(0, mucN - caoTai(d, q0.x, q0.z) - 1.2);
          if (dk.truon && !dung) lanSau = Math.min(sauToiDa, lanSau + dt * 1.4);
          if (vao.nhay && !dung) lanSau = Math.max(0, lanSau - dt * 2.2);
        } else lanSau = 0;
        for (let k = 0; k < soBuoc; k += 1) vl.buoc(dt / soBuoc, tour ? { x: 0, z: 0 } : huong, vao.chay, k === 0 && !dung && !tour && !bay && !truon && vao.nhay && !vl.dangBoi(), truon ? 0.3 : dangBo ? HE_SO_BO : 1, lanSau);
      }
    }
    let p = vl.viTri();
    // Tốc độ thật của người chơi (làm mượt) - người tự động chỉ giật mình khi xe đang CHẠY tới.
    const tocTho = Math.hypot(p.x - viTriTruoc.x, p.z - viTriTruoc.z) / Math.max(dt, 1e-3);
    // Trên 60 m/giây là một lượt DỊCH CHUYỂN (địa danh, bản đồ lớn), không phải đang chạy.
    if (tocTho < 60) tocNguoiChoi += (tocTho - tocNguoiChoi) * Math.min(1, dt * 6);
    viTriTruoc.x = p.x; viTriTruoc.z = p.z;
    if (nhatKy.length < 40) nhatKy.push([Math.round(dt * 1000), Math.round(vl.chan() * 100) / 100, Math.round(caoTai(d, p.x, p.z) * 100) / 100]);

    // Ranh giới (đợt 4 Phase A6): được đi ra ngoài xã tối đa 100 m; quá dải đó thì đưa về điểm cuối còn trong vùng chơi.
    // Cảnh báo hai bậc: chạm ranh -> "Bạn đã tới ranh giới"; ra ngoài -> chữ thu vào tâm rồi bung thành "Bạn đang bên ngoài..."
    // + viền màn hình nhấp nháy đỏ.
    {
      const vr = vungRanh(ranh, p.x, p.z);
      if (vr !== 'vuot') trongLanCuoi = { x: p.x, z: p.z };
      else {
        vl.dichChuyen(trongLanCuoi.x, caoTai(d, trongLanCuoi.x, trongLanCuoi.z), trongLanCuoi.z);
        p = vl.viTri();
      }
      datCanhBaoRanh(vr === 'vuot' ? 3 : mucVienTai(ranh, p.x, p.z));
    }

    // Đứng trên đường thì chân ở MẶT ĐƯỜNG (nhô `NANG_DUONG` trên địa hình) - hết cảnh bánh xe chìm vào đường.
    // Chân đã đứng trên vật cản đường thật thì gần như không phải nâng; chỉ bù vài cm sai số (tắt va chạm `?va=0` thì bù hết).
    const nangMat = vl.dangDungDat() ? Math.max(0, Math.min(coVaCham ? 0.3 : 99, caoMat(p.x, p.z) - vl.chan())) : 0;
    nv.position.set(p.x, vl.chan() + nangMat, p.z);
    // Đang lên xe (đợt 9 Q2): người đi liền từ cửa vào chỗ ngồi - camera bám theo người đang bước.
    const lenXe = goiXe && goiXe.pha === 'len' ? phaLen(goiXe, tuTheLen) : null;
    if (lenXe) { nv.position.set(lenXe.x, nv.position.y + lenXe.nang, lenXe.z); p = { x: lenXe.x, y: p.y + lenXe.nang, z: lenXe.z }; }
    if (du) { nv.position.set(du.x, du.y, du.z); p = { x: du.x, y: du.y + cauHinhNv.cao / 2, z: du.z }; }
    const xemDu = xemDuNv && hopNv.open;
    if (xemDu) { nv.position.y += 1; p = { x: p.x, y: p.y + 1, z: p.z }; }
    if (diCap && capTreo) { const c = capTreo.sanCabin(diCap.k, (window as any).__tg); nv.position.set(c.x, c.y, c.z); p = { x: c.x, y: c.y + cauHinhNv.cao / 2, z: c.z }; }
    // H1: xem nhân vật lúc đang bay - camera thứ ba quỹ đạo quanh THÂN người bay (chân = mắt - 0,93 chiều cao), không quanh chỗ cất cánh.
    if (bay && xemNv) { pBayXem.x = viTriBay.x; pBayXem.y = viTriBay.y - cauHinhNv.cao * 0.43; pBayXem.z = viTriBay.z; p = pBayXem; }
    const chuXe = diCung ? nhieuNguoi.khac.get(diCung.id) : undefined;
    if (diCung && chuXe && laXe(chuXe.pt)) {
      const g = viTriGhe(chuXe, chuXe.pt);
      const y = caoMat(g.x, g.z) + g.y - 0.53 * cauHinhNv.cao;
      nv.position.set(g.x, y, g.z);
      p = { x: g.x, y: y + cauHinhNv.cao / 2, z: g.z };
    }
    // Đầu dò cho phép thử (đợt 3 Phase 3): mỗi khung ghi độ cao chân / xe so với mặt đi - đo "nảy lên xuống".
    const ghi = (window as any).__ghiChan as number[][] | undefined;
    if (ghi && ghi.length < 3000) ghi.push([Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, Math.round(nv.position.y * 1000) / 1000, Math.round(caoMat(p.x, p.z) * 1000) / 1000, vl.dangDungDat() ? 1 : 0]);
    du3d?.nhom.position.copy(nv.position);
    const dangDi = dangLai ? Math.abs(trangThaiXe.toc) > 0.3 : Math.hypot(huong.x, huong.z) > 0.05;
    // Mở màn tạo nhân vật thì quay mặt về phía camera để người dùng thấy mặt trước.
    // U3 (23/10/2026): MỘT nguồn sự thật cho hướng thân (`loi/huong-than.ts`). Bay / Thứ nhất đi bộ: thân xoay MƯỢT theo hướng camera
    // (trước đây chỉ HÌNH quay theo camera, `nv.rotation.y` giữ hướng cũ -> về Thứ ba hình bật lại hướng cũ); hình người đọc `nv.rotation.y`.
    const thanTheoCam = goc === 'thu-nhat' && ptDung === 'di-bo' && !vl.dangBoi() && !truon && !du && !dongTacDang;
    const epHuong = xemNv ? huongLucMo : diCung && chuXe ? chuXe.h : lenXe ? lenXe.huong : dangLai ? trangThaiXe.huong : du ? dk.xoay : null;
    lxThan = epHuong !== null ? { x: epHuong, v: 0 }
      : buocThan({ x: nv.rotation.y, v: lxThan.v }, { bay: bay || Boolean(lap), thuNhat: thanTheoCam, dangDi, huongDi: Math.atan2(-huong.x, -huong.z), xoay: lap ? lap.xoay0 : dk.xoay, than: nv.rotation.y }, dt);
    const huongNv = lxThan.x;
    const nghieng = dangLai ? nghiengXe(trangThaiXe, thamSoXe(ptDung as LoaiXe)) : 0;
    nv.rotation.order = 'YXZ';
    nv.rotation.y = huongNv;
    // Bơi: thân ngả về trước. Trườn: nằm sấp sát đất (dáng bơi tạm thay hoạt ảnh trườn - hoạt ảnh thật ở Phase 5).
    // Đợt 8 P4 (Y17): bay bằng động cơ đeo lưng - thân CHÚI về trước theo lực đẩy (đứng yên trên không: hơi chúi).
    nghiengPhanLuc += ((du && du.loai === 'phan-luc' ? -0.12 - 0.38 * Math.max(0, dung ? 0 : vao.doc) : 0) - nghiengPhanLuc) * Math.min(1, dt * 4);
    nv.rotation.x = vl.dangBoi() ? (lanSau > 0.3 ? -1.45 : -1.1) : truon ? -1.42 : du ? nghiengPhanLuc : 0;
    if (truon) nv.position.y += 0.22;
    const tuTheDang = dongTacDang ? tuTheCua(dongTac as MaDongTac) : raTu ? tuTheCua(raTu) : null;
    const dangChuyenDt = tuTheDang !== null && Boolean(CLIP_VAO[tuTheDang]) && kVao < 1;
    if (tuTheDang) {
      const k = dangChuyenDt ? datThanChuyen(tuTheDang, cauHinhNv.cao, kVao) : datThan(tuTheDang, cauHinhNv.cao, phaDongTac);
      nv.rotation.x = k.xoayX; nv.position.y += k.nangY;
      nv.position.x -= Math.sin(huongNv) * k.tien; nv.position.z -= Math.cos(huongNv) * k.tien;
    }
    // Hoạt ảnh: pha bước tăng theo tốc độ; đứng yên thì tay chân về thẳng.
    phaBuoc += dangLai ? dt * Math.abs(trangThaiXe.toc) * 1.6 : dt * (vl.dangBoi() ? 5 : vao.chay ? 13 : 8.5) * (dangDi || vl.dangBoi() ? 1 : 0);
    bienDoBuoc += ((dangDi ? (vao.chay ? 0.95 : 0.6) : 0) - bienDoBuoc) * Math.min(1, dt * 10);
    const xeDung = ptDung === 'di-bo' ? null : xe[ptDung];
    const haiBanh = laHaiBanh(ptDung);
    nhanVat.ngoiXe(haiBanh);
    nhanVat.hoatAnh(phaBuoc, bienDoBuoc, vl.dangBoi());
    for (const [k, x] of Object.entries(xe) as Array<[LoaiXe, { nhom: THREE.Group }]>) {
      if (goiXe && goiXe.loai === k && ptDung === 'di-bo') {
        // Xe đang được gọi tới: chạy trên mặt đi từ phía sau, chậm dần, đỗ song song hướng người.
        const g = viTriGoi(goiXe);
        x.nhom.visible = true;
        x.nhom.position.set(g.x, caoMat(g.x, g.z), g.z);
        x.nhom.rotation.set(0, goiXe.huong, 0);
        quangLan += g.toc * dt;
        dongXe(x.nhom, quangLan, 0);
        denNguoiChoi[k].dat(laGioBatDenXe(gio), g.toi);
        continue;
      }
      x.nhom.visible = k === ptDung;
      if (x.nhom.visible) {
        // XE NGHIÊNG THEO DỐC (đợt 3 ngày 14/10/2026): bốn điểm tiếp đất (mũi, đuôi, hai bên) đọc từ chính mặt đi; ngóc / chúi theo
        // dốc dọc, ô tô nghiêng thêm theo dốc ngang (xe hai bánh thì chỉ nghiêng vào cua). Làm mượt để không rung.
        const kx = KICH_XE[k];
        const [fx2, fz2] = [-Math.sin(huongNv), -Math.cos(huongNv)];
        const [L, W] = [kx.dai * 0.4, kx.rong * 0.4];
        // Đợt 9 Q11 (Z2): bánh sa xuống ổ gà / sụt lún -> trừ độ lõm ở điểm tiếp đất đó (thân xe chúi / nghiêng theo = xóc).
        const [aT, zT, aS, zS] = [nv.position.x + fx2 * L, nv.position.z + fz2 * L, nv.position.x - fx2 * L, nv.position.z - fz2 * L];
        const [aP, zP, aR, zR] = [nv.position.x - fz2 * W, nv.position.z + fx2 * W, nv.position.x + fz2 * W, nv.position.z - fx2 * W];
        const hT = caoMat(aT, zT) - lomHH(aT, zT);
        const hS = caoMat(aS, zS) - lomHH(aS, zS);
        const hP = caoMat(aP, zP) - lomHH(aP, zP);
        const hTr = caoMat(aR, zR) - lomHH(aR, zR);
        const tron = Math.min(1, dt * (lomHH(nv.position.x, nv.position.z) > 0 ? 18 : 8));
        xePitch += (Math.atan2(hT - hS, 2 * L) - xePitch) * tron;
        xeRoll += ((laHaiBanh(k) ? 0 : Math.atan2(hP - hTr, 2 * W)) - xeRoll) * tron;
        x.nhom.position.copy(nv.position);
        if (vl.dangDungDat()) x.nhom.position.y = Math.max(nv.position.y, (hT + hS) / 2) - lomHH(nv.position.x, nv.position.z) * 0.6;
        x.nhom.rotation.order = 'YXZ';
        x.nhom.rotation.set(xePitch, huongNv, nghieng + xeRoll);
        // Bánh lăn theo QUÃNG ĐI THẬT (lùi thì quay ngược), bánh trước + vô lăng theo góc lái (Phase 6).
        quangLan += trangThaiXe.toc * dt;
        dongXe(x.nhom, quangLan, trangThaiXe.lai);
        x.nhom.updateMatrixWorld(true);
      }
    }
    // Ngồi xe: có mốc thì nhân vật thật được đặt vào yên, tay lên tay lái, chân lên chỗ để chân (IK); hình khối chỉ nhấc lên một chút.
    const moc = nvThat ? xeDung?.moc ?? null : null;
    let ngoi: typeof tuTheNgoi | null = null;
    if (xeDung && moc?.yen) {
      ngoi = tuTheNgoi;
      ngoi.yen.copy(mocTheGioi(xeDung.nhom, moc.yen));
      // Ba trục CỦA XE (đã nghiêng theo cua): ngả lưng, khuỷu, gối tính trong hệ này - tính theo trục thế giới thì khi xe nghiêng thân
      // người bị bẻ sang một bên và tay rung (đo 13/10/2026: đầu lệch ngang 35-40 cm, bàn tay nhảy 6-13 cm mỗi khung khi vào cua).
      ngoi.truoc.set(0, 0, -1).applyQuaternion(xeDung.nhom.quaternion);
      ngoi.trai.set(-1, 0, 0).applyQuaternion(xeDung.nhom.quaternion);
      ngoi.len.set(0, 1, 0).applyQuaternion(xeDung.nhom.quaternion);
      // Ô tô có vô lăng: hai mốc tay xoay theo vành vô lăng khi bẻ lái (góc nhìn thứ nhất thấy tay xoay vô lăng).
      const tamVl = moc['vo-lang-tam'];
      const trucVl = tamVl && moc['vo-lang-truc'] ? moc['vo-lang-truc'].clone().sub(tamVl).normalize() : null;
      const theoVl = (q: THREE.Vector3) => (tamVl && trucVl ? xoayTheoVoLang(q, tamVl, trucVl, trangThaiXe.lai) : q);
      ngoi.tay = moc['tay-trai'] && moc['tay-phai'] ? { trai: mocTheGioi(xeDung.nhom, theoVl(moc['tay-trai'])), phai: mocTheGioi(xeDung.nhom, theoVl(moc['tay-phai'])) } : undefined;
      ngoi.chan = moc['chan-trai'] && moc['chan-phai'] ? { trai: mocTheGioi(xeDung.nhom, moc['chan-trai']), phai: mocTheGioi(xeDung.nhom, moc['chan-phai']) } : undefined;
      if (ngoi.chan && coBanDap(ptDung)) {
        // Xe đạp: hai bàn chân quay tròn quanh trục giữa, lệch nhau nửa vòng, nhanh chậm theo bước đi.
        for (const [chan, pha] of [[ngoi.chan.trai, phaBuoc * 0.5], [ngoi.chan.phai, phaBuoc * 0.5 + Math.PI]] as Array<[THREE.Vector3, number]>) {
          chan.y += Math.cos(pha) * 0.16;
          chan.addScaledVector(ngoi.truoc, Math.sin(pha) * 0.16);
        }
      }
      // Xe hai bánh đứng yên: chân TRÁI chống xuống đất; lùi: hai chân chống đẩy lùi + ngoái đầu nhìn sau (đợt 4 Phase A5).
      ngoi.quayDau = 0;
      const tc = tuTheChan(ptDung as LoaiXe, trangThaiXe.toc);
      if (ngoi.chan && tc !== 'gac') {
        const datDat = (chan: THREE.Vector3, ben: number) => {
          chan.copy(ngoi!.yen).addScaledVector(ngoi!.trai, ben * 0.36).addScaledVector(ngoi!.truoc, tc === 'chong-hai' ? 0.18 : 0.05);
          chan.y = caoMat(chan.x, chan.z) + 0.07;
        };
        datDat(ngoi.chan.trai, 1);
        if (tc === 'chong-hai') { datDat(ngoi.chan.phai, -1); ngoi.quayDau = 1.15; }
      }
    } else if (haiBanh) nv.position.y += 0.12;
    bauTroi.dat(gio, nv.position);
    bong.datTam(nv.position);
    // Gió (cỏ, lúa, cây) + mặt nước theo đồng hồ trò chơi; mưa làm lúa rạp.
    const tgNay = (window as any).__tg as number;
    const gioNay = gioTheoThoiTiet(thoiTiet.dang());
    // Gió mạnh dần theo độ cao người chơi (đợt 4 Phase A8) - cây, cỏ, lúa cùng lắc mạnh hơn khi bay cao / đứng trên núi.
    const caoTrenDat = Math.max(0, may.position.y - caoTai(d, may.position.x, may.position.z));
    const heCao = heSoGioCao(caoTrenDat, may.position.y);
    gioNay.manh *= heCao;
    heCaoCuoi = heCao;
    // O2: "Giảm hiệu ứng" (mặc định theo prefers-reduced-motion) -> cây / cỏ chỉ rung khẽ.
    datGio(tgNay, gioNay.manh * (htmlGoc.classList.contains('giam-hu') ? 0.3 : 1), gioNay.rap);
    vlNuoc.capNhat(tgNay);
    ruong.capNhat(nv.position, BAN_KINH_LUA[muc], caoMat);
    capNhatChay?.(tgNay);
    duoiNuoc?.capNhat(tgNay, nv.position, (x, z) => caoTai(d, x, z));
    rac.capNhat(nv.position, BAN_KINH_RAC[muc], camRac);
    // Đợt 9 Q6 (Z24): rác bị xe hất bay; vật bị tông (thùng văng, cột cong, tổ công nhân dựng lại) theo đồng hồ chung.
    if (dangLai) rac.daXe(nv.position.x - Math.sin(trangThaiXe.huong) * KICH_XE[ptDung as LoaiXe].dai * 0.45, nv.position.z - Math.cos(trangThaiXe.huong) * KICH_XE[ptDung as LoaiXe].dai * 0.45, -Math.sin(trangThaiXe.huong), -Math.cos(trangThaiXe.huong), Math.abs(trangThaiXe.toc));
    rac.capNhatBay(dt);
    phaHuy?.capNhat(nhieuNguoi.dongHo(), dt);
    quanCho?.capNhat(dt, tgNay, nv.position, muc === 'thap' || nhungChoi ? -1 : muc === 'vua' ? 3 : 5);
    capTreo?.capNhat(tgNay);
    toSang?.capNhat((window as any).__tg ?? 0);
    nhieuNguoi.capNhat(dt, { x: p.x, z: p.z, h: nv.rotation.y, tt: diCung ? 'ngoi' : dangDi ? (vao.chay ? 'chay' : 'di') : vl.dangBoi() ? 'boi' : 'dung', pt: diCung ? ptDiCung(diCung.id) : ptDung });
    // Nút "Xin đi cùng" (4 lần / giây đủ) + lời xin quá hạn tự từ chối / thôi chờ.
    {
      ganXin = xinDang ? null : aiChoXin({ x: p.x, z: p.z, diBo: ptDung === 'di-bo' && !bay && !du && !diCap, dangCung: Boolean(diCung) }, nhieuNguoi.khac.values());
      nutXinDi.hidden = ganXin === null;
      if (ganXin !== null) nutXinDi.textContent = `${t('Xin đi cùng')} ${tenKhac(ganXin)}`;
      const bayMs = performance.now();
      if (xinDen && bayMs - xinDen.luc > CHO_TRA_LOI * 1000) traLoiXin(false);
      if (xinDang && bayMs - xinDang.luc > CHO_TRA_LOI * 1000) { xinDang = null; bao(t('Chưa có trả lời - thử lại sau.')); }
    }
    nguoiKhac.capNhat(dt, nhieuNguoi.khac, caoMat, p, may.position, timChuXe);
    if (bongToi) {
      if (bongToi.luc < 0) bongToi.luc = performance.now() / 1000;
      const [mo, to] = hinhBong(performance.now() / 1000 - bongToi.luc, bongToi.song);
      if (mo <= 0) { canh.remove(bongToi.s); boBongBong(bongToi.s); bongToi = null; }
      else {
        datHinhBong(bongToi.s, mo, to);
        const dau = nvThat?.soDo().dau;
        bongToi.s.position.set(nv.position.x, dau ? dau.y + 0.32 : nv.position.y + cauHinhNv.cao + (dangLai ? 0.6 : 0.3), nv.position.z);
      }
    }
    {
      // Đợt 8 P2 (Y14): phóng xa thì mũi tên vàng nảy trên đầu chỉ chỗ nhân vật (dùng vị trí camera của khung trước).
      // H2: bám vị trí THẬT - đang bay thì thân ở `viTriBay` (chân = mắt - 0,93 chiều cao), `nv` vẫn ở chỗ cất cánh. Trên không (bay /
      // dù / rơi) thì LUÔN hiện, trừ khi camera nằm trong đầu (thứ nhất không lùi).
      const pThat = cheDoDC === 'bay' ? vMuiTen.set(viTriBay.x, viTriBay.y - cauHinhNv.cao * 0.93, viTriBay.z) : nv.position;
      const trenKhong = !xemNv && dangTrenKhong({
        bay: cheDoDC === 'bay', du: du !== null, dungDat: vl.dangDungDat(), boi: vl.dangBoi(),
        doCaoChan: phuongTien === 'di-bo' ? pThat.y - Math.max(sanTai(pThat.x, pThat.z), vl.matDuoi(pThat.x, pThat.z, pThat.y + 0.1)) : 0,
      });
      const kc = may.position.distanceTo(pThat);
      const anMt = xemNv || vung.classList.contains('an-gd');
      const ngoaiDau = goc === 'thu-ba' || heSoLui > 0.35;
      const mt = muiTenDinhVi(anMt ? 0 : kc, (window as any).__tg ?? 0, giamCdCam);
      const mo = trenKhong && !anMt && ngoaiDau ? 1 : mt.mo;
      muiTen.dat(pThat.x, pThat.y + cauHinhNv.cao + (dangLai ? 1.6 : 0.6) + mt.nay + mt.tiLe * 0.3, pThat.z, mo, mt.tiLe);
      // Vòng ra-đa dưới chân khi ở trên không; ngoài khung nhìn thì mũi tên ở rìa màn hình chỉ về nó (đợt 8 P4, Y17).
      if (trenKhong && !truocTrenKhong) raDa.va(canh);
      truocTrenKhong = trenKhong;
      const yDap = trenKhong ? Math.max(vl.matDuoi(pThat.x, pThat.z, pThat.y + 0.1), sanTai(pThat.x, pThat.z)) : 0;
      raDa.dat(pThat.x, pThat.y, pThat.z, banKinhVongDap(pThat.y - yDap), trenKhong && !(window as any).__tatRaDa, (window as any).__tg ?? 0, giamCdCam);
      let mr = { hien: false, x: 0, y: 0, goc: 0 };
      if (trenKhong) {
        vDap.set(pThat.x, yDap, pThat.z).applyMatrix4(may.matrixWorldInverse);
        const sau = vDap.z > 0;
        vDap.applyMatrix4(may.projectionMatrix);
        mr = muiTenRia(vDap.x, vDap.y, sau, kichVung.rong, kichVung.cao);
      }
      if (muiTenDap.hidden === mr.hien) muiTenDap.hidden = !mr.hien;
      if (mr.hien) muiTenDap.style.transform = `translate(${mr.x.toFixed(0)}px, ${mr.y.toFixed(0)}px) rotate(${mr.goc.toFixed(3)}rad)`;
      (window as any).__raDa = trenKhong ? { x: pThat.x, y: pThat.y, z: pThat.z, yDap, mo } : null;
      // H3: điểm đến của bấm để đi - ghim mờ + vòng lan màu hổ phách (chế độ "đích" của vòng ra-đa); mờ dần khi tới / hủy.
      dichMo = bamDi ? Math.min(1, dichMo + dt * 4) : Math.max(0, dichMo - dt * 3);
      if (bamDi) vDichCuoi.set(bamDi.x, bamDi.y, bamDi.z);
      // Ghim mờ dần khi người còn cách < 3 m (sát mắt ở góc thứ nhất thì thành khối che màn); vòng trên mặt đất vẫn giữ.
      const gan = Math.min(1, Math.max(0, (Math.hypot(vDichCuoi.x - pThat.x, vDichCuoi.z - pThat.z) - 1) / 2));
      dichDen.dat(vDichCuoi.x, vDichCuoi.y, vDichCuoi.z, anMt ? 0 : dichMo * gan, (window as any).__tg ?? 0);
      raDa.datDich(vDichCuoi.x, vDichCuoi.y, vDichCuoi.z, 1.6 * (0.4 + 0.6 * dichMo), dichMo > 0.02 && !anMt, (window as any).__tg ?? 0, giamCdCam);
    }
    manhVo?.capNhat(dt, caoMat);
    venDuong.datDen(laGioBatDenXe(gio));
    venDuong.datTanXa(Math.max(doUot, thoiTiet.dang() === 'suong-mu' ? 0.8 : thoiTiet.dang() === 'mua' ? 1 : 0));
    venDuong.ganCho(nv.position.x, nv.position.z, BAN_KINH_VEN_DUONG[muc]);
    for (const l of lanCan) l.nhom.visible = Math.hypot(l.x - nv.position.x, l.z - nv.position.z) < l.r + BAN_KINH_VEN_DUONG[muc];
    bangTenDd.capNhat(nv.position, poiBang, caoMat, huongBangTen);
    nutLenCap.hidden = !capTreo || Boolean(diCap) || !capTreo.ga.some((g) => Math.hypot(g.x - nv.position.x, g.z - nv.position.z) < 16);
    // CSKV: mô hình thật khi gần, chào điều lệnh khi người chơi đi bộ tới gần lần đầu, rồi nói chuyện (hộp hội thoại).
    let ganCskv: (typeof dsCskv)[number] | null = null;
    for (const c of dsCskv) {
      const kc = Math.hypot(c.x - p.x, c.z - p.z);
      c.goc.visible = kc < 120;
      if (!c.goc.visible) continue;
      if (!c.that && boNv && kc < 60) { const h = boNv.tao(c.c); if (h) { c.that = h as never; c.goc.add(h.nhom); danhDauBong(h.nhom, true, false); } }
      if (!c.that && !c.khoi) { c.khoi = dungNhanVat(c.c); c.goc.add(c.khoi.nhom); }
      if (c.khoi) c.khoi.nhom.visible = !c.that;
      c.goc.position.set(c.x, caoMat(c.x, c.z), c.z);
      const gan = kc < TAM_MO_HOI_THOAI && ptDung === 'di-bo' && !bay;
      if (gan) ganCskv = c;
      c.goc.rotation.y = (gan ? Math.atan2(p.x - c.x, p.z - c.z) : c.huong) + Math.PI;
      if (gan && c.chao === 0) c.chao = DAI_MOT_LUOT.chao;
      if (c.chao > 0 && c.chao < 90) c.chao = Math.max(0.001, c.chao - dt);
      const ttC: TrangThaiNv = c.chao > 0.01 && c.chao < 90 ? 'chao' : gan ? 'ke-chuyen' : 'nghiem';
      c.that?.capNhat(dt, ttC);
      if (!gan && kc > 8) c.chao = 0;
    }
    if (ganCskv !== cskvDangNoi) {
      cskvDangNoi = ganCskv;
      hoiThoai.hidden = !ganCskv || ganCskv.chao === 99;
      if (ganCskv) hoi('#hoi-thoai-chu').textContent = t(cauThu(ganCskv.cau, dlMayChuCskv));
    }
    // Nước văng quanh hai tay khi bơi trên mặt nước và đang đánh tay.
    henVang -= dt;
    if (vl.dangBoi() && lanSau < 0.3 && dangDi && henVang <= 0 && muc !== 'thap') {
      henVang = 0.28;
      const mN = nuoc.mucTai(nv.position.x, nv.position.z);
      if (mN !== null) {
        const [fx3, fz3] = [-Math.sin(nv.rotation.y), -Math.cos(nv.rotation.y)];
        for (const b of [-1, 1]) duoiNuoc?.phunNuoc(nv.position.x + fx3 * 0.7 - fz3 * 0.3 * b, mN + 0.05, nv.position.z + fz3 * 0.7 + fx3 * 0.3 * b);
      }
    }
    if (canh.fog instanceof THREE.Fog) { canh.fog.far = THAM_SO[muc].tamNhin; canh.fog.near = THAM_SO[muc].tamNhin * 0.1; }

    // Xe bốn bánh: chỉ hiện người lái khi xe có mốc ghế (mô hình thật) - hình khối tạm không có ghế nên vẫn ẩn.
    nv.visible = goc !== 'thu-nhat' && (ptDung === 'di-bo' || haiBanh || Boolean(ngoi));
    if (nvThat) {
      // Mô hình thật đứng thay chỗ hình khối: cùng vị trí, hướng, độ nghiêng khi bơi. Co giãn đã đặt lúc dựng.
      // GÓC NHÌN THỨ NHẤT / BAY TỰ DO (đợt 2 ngày 13/10/2026, Phase 4): vẫn vẽ nhân vật nhưng THU ĐẦU về một điểm - người chơi thấy
      // hai tay mình vung khi đi, nắm tay lái khi ngồi xe, vươn về trước khi bay. Trước đây ở hai góc nhìn này nhân vật bị ẩn hẳn.
      // Bay lùi ở góc thứ nhất: camera đã lùi ra sau (heSoLui) - vẽ đủ đầu để thấy toàn thân.
      const ngoiTrong = goc === 'thu-nhat' && !(bay && heSoLui > 0.35);
      nvThat.nhom.visible = ngoiTrong || chuyen ? !xemNv : nv.visible;
      // Đợt 9 Q2 (Z30): đang chuyển góc nhìn thì đầu chỉ thu khi camera đã vào tới đầu (đo ở khung trước, `kcDauCam`).
      const anDauNay = nenAnDau(ngoiTrong, Boolean(chuyen), kcDauCam);
      nvThat.anDau(anDauNay);
      dauAnCuoi = anDauNay;
      // Đợt 8 P3 (Y4): LÁI ở góc thứ nhất chỉ thấy hai cẳng tay + bàn tay trên vô lăng / ghi đông (không thân, không cổ cụt).
      chiTayDang = anDauNay && ptDung !== 'di-bo' && Boolean(ngoi);
      nvThat.chiTay(chiTayDang);
      nvThat.datLuoiDong('mu-bao-hiem', canMuBaoHiem(ptDung));
      nv.visible = false;
      nvThat.nhom.position.copy(nv.position);
      let phaClip: number | undefined;
      let tt: TrangThaiNv = trangThaiNv({ boi: vl.dangBoi() || truon, ngoiXe: ptDung !== 'di-bo', dangDi, chay: vao.chay });
      // Đợt 3 Phase 5: hoạt ảnh thật cho treo dù, trườn, nhảy co chân, động tác tại chỗ.
      if (diCung) tt = 'ngoi';
      else if (du || xemDu) tt = 'treo-du';
      else if (truon) tt = 'truon';
      else if (henNhay > 0) tt = 'nhay';
      else if (lenXe) tt = lenXe.ngoi ? 'ngoi' : 'dung';
      else if (dangChuyenDt && tuTheDang && ptDung === 'di-bo') { tt = CLIP_VAO[tuTheDang]!; phaClip = kVao; }
      else if (dongTacDang && (!dangDi || laKieuDi(dongTac)) && ptDung === 'di-bo') tt = dongTac as TrangThaiNv;
      // Đợt 8 P4 (Y7): lặn sâu dưới nước - hoạt ảnh lặn kiểu ếch thay cho bơi sải trên mặt.
      else if (vl.dangBoi() && lanSau > 0.3) tt = 'lan';
      else if (cuChiMetDang && !dangDi && ptDung === 'di-bo') tt = cuChiMetDang;
      nvThat.datLuoiDong('hoa', dongTacDang && dongTac === 'ngam-sao' && cauHinhNv.gioiTinh === 'nu');
      nvThat.datLuoiDong('may-anh', checkinCon > 0);
      if (checkinCon > 0 && ptDung === 'di-bo' && !bay && !du) tt = 'chup-anh';
      if (bay) {
        // ĐỢT 5 P3 - BAY TỰ DO THẲNG ĐỨNG (người dùng 17/10, thay dáng nằm ngang của đợt 4 A4): chong chóng tre trên đỉnh đầu KÉO người
        // lên, thân thẳng đứng hơi chúi theo hướng bay, chân trái co (mo-hinh.ts `bayDung`), lơ lửng nhịp nhẹ. Chân cách mắt 0,93 chiều
        // cao; `viTriBay` là chỗ MẮT - lơ lửng tối thiểu 1 m trên mặt dưới chân (kẹp ở phần cập nhật `viTriBay`).
        const tien = dung ? 0 : vao.doc;
        const ngang = dung ? 0 : vao.ngang;
        nghiengBay[0] += (-0.2 * tien * (vao.chay ? 1.5 : 1) - nghiengBay[0]) * Math.min(1, dt * 3);
        nghiengBay[1] += (-0.14 * ngang - nghiengBay[1]) * Math.min(1, dt * 3);
        nvThat.nhom.rotation.order = 'YXZ';
        nvThat.nhom.rotation.set(nghiengBay[0], nv.rotation.y, nghiengBay[1]);
        nvThat.nhom.position.set(viTriBay.x, viTriBay.y - cauHinhNv.cao * 0.93 + Math.sin(((window as any).__tg ?? 0) * 2.4) * 0.04, viTriBay.z);
        tt = 'dung';
        ngoi = null;
      } else {
        nvThat.nhom.rotation.order = 'YXZ';
        // Thứ nhất + đi bộ: thân quay theo hướng NHÌN (hai tay luôn ở trước mặt), và dùng dáng chạy bộ - khuỷu gập nên bàn tay
        // vung vào tầm nhìn; dáng đi thường thì tay xuôi dưới mép màn hình, không thấy gì.
        const thuNhatDiBo = goc === 'thu-nhat' && ptDung === 'di-bo' && !vl.dangBoi() && !truon && !du && !dongTacDang;
        nvThat.nhom.rotation.set(nv.rotation.x, nv.rotation.y, nghieng);
        if (thuNhatDiBo && (tt === 'di' || tt === 'chay')) tt = 'chay-bo';
      }
      // U5: lắp chong chóng - đứng, hai tay theo đích IK (hệ thân -> thế giới), cuối hoạt cảnh nhấc người lên 1 m.
      let tayDung: import('./the-gioi/mo-hinh').TayDung | null = null;
      if (lap && kLap && !bay) {
        tt = 'dung';
        nvThat.nhom.position.y += kLap.nang;
        const g = nvThat.nhom.position;
        thanRaTheGioi(kLap.tayTrai, g.x, g.y, g.z, nv.rotation.y, tayLap.trai);
        thanRaTheGioi(kLap.tayPhai, g.x, g.y, g.z, nv.rotation.y, tayLap.phai);
        tayLap.bamTrai = kLap.bamTrai; tayLap.bamPhai = kLap.bamPhai;
        tayDung = tayLap;
      }
      // H2: dáng bay theo vận tốc - chong chóng (bay tự do) và động cơ đeo lưng (dù `phan-luc`, hai tay nắm quai).
      const phanLuc = du?.loai === 'phan-luc' && !tour;
      let dangBayNay: import('./loi/dong-tac').DangBay | null = null;
      if (bay || phanLuc) {
        vaoDang.tien = dung ? 0 : vao.doc; vaoDang.ngang = dung ? 0 : vao.ngang; vaoDang.nhanh = vao.chay;
        vaoDang.tg = (window as any).__tg ?? 0; vaoDang.quai = phanLuc; vaoDang.giam = giamCdCam;
        dangBayNay = dangBay(vaoDang, kqDang);
      }
      nvThat.capNhat(dt, tt, ngoi, bay || phanLuc ? 1 : 0, phaClip, tayDung, dangBayNay);
      ngoiCuoi = ngoi;
      if ((window as any).__ghiTuThe && nhatKyTuThe.length < 4000) { const tt = nvThat.tuThe(); if (tt) nhatKyTuThe.push(tt); }
    }
    // Dù + dây dù nối đúng tay / vai THẬT (sau khi nhân vật đã đặt tư thế khung này) - đợt 4 Phase A4.
    {
      const hienDu = (Boolean(du) && !tour) || xemDu;
      let treo: { vaiTrai: THREE.Vector3; vaiPhai: THREE.Vector3; tayTrai: THREE.Vector3; tayPhai: THREE.Vector3 } | null = null;
      if (hienDu && nvThat && nvThat.nhom.visible) {
        const sd = nvThat.soDo();
        if (sd.vai && sd.dau && sd.tayTrai && sd.tayPhai) {
          treo = { vaiTrai: sd.vai, vaiPhai: vPhaiVai.set(2 * sd.dau.x - sd.vai.x, sd.vai.y, 2 * sd.dau.z - sd.vai.z), tayTrai: sd.tayTrai, tayPhai: sd.tayPhai };
        }
      }
      if (du3d) du3d.nhom.rotation.y = nvThat ? nvThat.nhom.rotation.y : nv.rotation.y;
      du3d?.dat(hienDu, du?.loai ?? loaiDu, du?.t ?? (xemDu ? 5 : 0), du ? vao.ngang : 0, Boolean(du) && vao.nhay, treo, (window as any).__tg ?? 0, nghiengPhanLuc);
      // Chong chóng: ở đỉnh đầu, trục theo hướng đỉnh đầu (khi bay nằm ngang là hướng bay).
      const dangLap = Boolean(lap && kLap && !bay);
      const hienCc = ((bay && !(goc === 'thu-nhat' && heSoLui < 0.35)) || (dangLap && Boolean(kLap?.hienMu))) && Boolean(nvThat);
      if (chongChong) chongChong.nhom.visible = hienCc;
      if (hienCc && nvThat && chongChong) {
        const dau = nvThat.soDo().dau;
        if (dangLap && kLap && !kLap.muGan) {
          // U5: mũ + trục trong tay (hệ thân -> thế giới), cánh rời ở tay phải tới lúc "cạch" (hệ của nhóm: +X phải, -Z trước).
          const g = nvThat.nhom.position;
          chongChong.nhom.rotation.set(0, nv.rotation.y, 0);
          thanRaTheGioi(kLap.mu, g.x, g.y, g.z, nv.rotation.y, vMuLap);
          chongChong.nhom.position.copy(vMuLap);
          const [mx, my, mz] = kLap.mu; const [cx, cy, cz] = kLap.canh;
          chongChong.datCanh(kLap.canhLap ? null : vCanhLap.set(cx - mx, cy - my, -(cz - mz)), kLap.gocCanh);
          chongChong.quay(dt, kLap.tocQuay);
        } else if (dau) {
          chongChong.nhom.quaternion.copy(nvThat.nhom.quaternion);
          chongChong.nhom.position.copy(dau).addScaledVector(vDinhDau.set(0, 1, 0).applyQuaternion(nvThat.nhom.quaternion), 0.13);
          chongChong.quay(dt, dangLap && kLap ? kLap.tocQuay : 34);
        }
      }
    }
    if (xemNv) {
      // Tâm ảnh dời vào giữa khung xem trước; khoảng cách chọn sao cho cả người vừa khoảng 45% chiều cao khung.
      const [w, h] = [kichVung.rong, kichVung.cao];
      const kh = Math.max(80, khungXem.offsetHeight);
      // Thẻ Mặt / Biểu cảm / Tóc (đợt 4 Phase B4): cận mặt = cùng phép vừa khung nhân hệ số của thẻ.
      dk.khoangCach = Math.min(9, Math.max(3.4 * heSoKcNv, (3.4 * heSoKcNv * h) / kh));
      // Xem trước dù: lùi xa thấy trọn cánh dù 9 m phía trên + nhìn cao lên giữa người và cánh.
      if (xemDu) { dk.khoangCach = loaiDu === 'phan-luc' ? 6 : 15; nangNhinMat = loaiDu === 'phan-luc' ? 0.3 : 2.6; } else if (nangNhinMat > 1 && !du) nangNhinMat = 0;
      // Hộp chưa mở (camera đang bay tới) thì khung xem chưa có kích thước: giữ độ dời của lần đo trước.
      if (khungXem.offsetWidth > 0) lechXemDich = [w / 2 - (khungXem.offsetLeft + khungXem.offsetWidth / 2), h / 2 - (khungXem.offsetTop + khungXem.offsetHeight / 2)];
    }
    // Mặt cắt gần: góc nhìn thứ nhất / bay cần thấy bàn tay ở sát camera.
    const ganMoi = goc === 'thu-ba' || (bay && heSoLui > 0.35) ? 0.3 : goc === 'thu-nhat' && ngoi ? 0.32 : 0.12;
    if (may.near !== ganMoi) { may.near = ganMoi; may.updateProjectionMatrix(); }
    const f = huongNhin(dk.xoay, dk.ngang90);
    if (bay && !xemNv) {
      // Góc thứ ba: camera sau lưng người bay. Góc thứ nhất: camera ở đầu, nhưng BAY LÙI thì lùi ra sau thấy toàn thân.
      heSoLui = goc === 'thu-nhat' ? buocLui(heSoLui, dung ? 0 : vao.doc, dt) : 0;
      nvThat?.doMo(1);
      const kcMuon = goc === 'thu-ba' ? cauHinhNv.cao + Math.max(3, dk.khoangCach * 0.6) : KC_BAY_LUI * heSoLui;
      // Góc thứ nhất: mắt ở ĐẦU (tâm thân + nửa chiều cao theo hướng bay); góc thứ ba: quỹ đạo quanh tâm thân.
      // Đợt 5 P3: thân THẲNG ĐỨNG nên mắt chính là `viTriBay` (nhích ra trước 12 cm); thứ ba quỹ đạo quanh ngực.
      const goc0 = goc === 'thu-nhat' ? vGoc.copy(viTriBay).addScaledVector(vBay.set(f.x, 0, f.z).normalize(), 0.12) : vGoc.copy(viTriBay).setY(viTriBay.y - cauHinhNv.cao * 0.3);
      if (kcMuon < 0.05) { may.position.copy(goc0); kcCam = 0; }
      else {
        vTam.set(-f.x, -f.y + 0.18, -f.z).normalize();
        kcCam = lamMuotKc(kcCam, kcAnToan(kcMuon, vl.tia(goc0, vTam, kcMuon)), dt);
        may.position.copy(goc0).addScaledVector(vTam, kcCam);
        may.position.y = Math.max(sanTai(may.position.x, may.position.z) + 0.5, may.position.y);
      }
      may.lookAt(may.position.x + f.x, may.position.y + f.y, may.position.z + f.z);
    } else if (goc === 'thu-ba') {
      // Góc thứ ba, KHÔNG NHÌN XUYÊN TƯỜNG: thả tia từ nhân vật ra chỗ camera muốn đứng; chạm nhà / cây / sườn đồi thì camera
      // trượt sát vào trước vật đó (vẫn xoay 360 độ được), thoáng thì lùi dần về khoảng cũ.
      vTam.set(Math.sin(dk.xoay) * Math.cos(dk.ngang90), Math.sin(dk.ngang90), Math.cos(dk.xoay) * Math.cos(dk.ngang90));
      // Đang treo dù: nhắm cao lên giữa người và cánh, lùi xa ít nhất 15 m - thấy trọn cánh dù và dây (đợt 4 Phase A4).
      const nangDu = du && (du.loai ?? 'luon') !== 'phan-luc' ? 3.2 : nangNhinMat;
      vGoc.set(p.x, p.y + 0.6 + nangDu, p.z);
      const muon = du && nangDu > 0 ? Math.max(dk.khoangCach, 15) : dk.khoangCach;
      kcCam = xemNv ? muon : lamMuotKc(kcCam, kcAnToan(muon, vl.tia(vGoc, vTam, muon)), dt);
      const cx = vGoc.x + vTam.x * kcCam;
      const cz = vGoc.z + vTam.z * kcCam;
      may.position.set(cx, Math.max(sanTai(cx, cz) + 0.6, vGoc.y + vTam.y * kcCam), cz);
      may.lookAt(p.x, p.y + 0.5 + nangDu, p.z);
      // Đợt 8 P3 (Y1): camera bị tường ép sát người (< 1,1 m tới thân) thì thân mờ dần (lưới chấm) - không nhìn xuyên vào trong áo.
      if (nvThat) nvThat.doMo(xemNv ? 1 : (Math.hypot(may.position.x - p.x, may.position.y - (p.y + 0.2), may.position.z - p.z) - 0.5) / 0.6);
    } else {
      nvThat?.doMo(1);
      // Thứ nhất: mắt ở khoảng 93% chiều cao nhân vật, nhích ra TRƯỚC 12 cm. Ngồi xe: mắt theo đầu thật của người lái. Trườn: sát đất.
      const dauNl = nvThat && (ngoi || (tuTheDang !== null && tuTheDang !== 'dung')) ? nvThat.soDo().dau : null;
      // Lái xe (đợt 4 Phase A5): mắt LÙI 22 cm sau đầu, cao 6 cm - vô lăng / tay lái và HAI TAY nằm ở nửa dưới khung hình. Cổ (đầu đã
      // ẩn) nằm trong 25 cm trước camera: mặt cắt gần 0,28 m (đặt ở `ganMoi`) cắt nó khỏi hình, tay lái ở xa hơn 0,5 m vẫn hiện.
      // ĐỢT 5 P2 - GIÁ CAMERA GẮN KHUNG XE: mắt tính trong HỆ XE (mốc yên + chiều cao mắt ngồi), không đọc XƯƠNG ĐẦU nữa. Xương đầu
      // lắc theo IK tay lái, ngả lưng và nghiêng cua (xe hai bánh đầu dời 35-40 cm ngang) - camera bám nó là khung hình giật khi bẻ
      // lái. Nay: khung xe với độ nghiêng cua chỉ còn 35%, độ cao mắt qua lò xo (hấp thụ ổ gà), camera nghiêng nhẹ theo cua.
      const mocNgoi = ngoi && xeDung?.moc?.yen ? xeDung : null;
      if (mocNgoi && mocNgoi.moc?.yen) {
        // Đợt 8 P3 (Y4): mắt không vượt TRẦN xe (đo từ hình xe, `tranTrong`) - đầu không xuyên trần / kính.
        const tran = (boXe as import("./the-gioi/mo-hinh-xe").BoXe)[ptDung as LoaiXe]?.tranTrong;
        // Đợt 9 Q2 (Z30): mắt theo XƯƠNG ĐẦU thật đo trong hệ xe (lọc lò xo), thiếu xương thì ước lượng theo yên như trước.
        let m = matNguoiLai(mocNgoi.moc.yen, cauHinhNv.cao, haiBanh);
        if (tran !== undefined && tran !== null) m.y = Math.min(m.y, tran - 0.14);
        if (nvThat && nvThat.viTriDau(vDauXe)) {
          mocNgoi.nhom.worldToLocal(vDauXe);
          const moi = !Number.isFinite(lxDau[0].x) || Math.abs(lxDau[1].x - vDauXe.y) > 1.5;
          for (let i = 0; i < 3; i += 1) { const g = vDauXe.getComponent(i); lxDau[i] = moi ? { x: g, v: 0 } : buocLoXo(lxDau[i], g, 6, dt); }
          m = matTheoDau({ x: lxDau[0].x, y: lxDau[1].x, z: lxDau[2].x }, cauHinhNv.cao, tran ?? null);
        }
        tranXeY = tran === undefined || tran === null ? null : mocNgoi.nhom.position.y + tran * mocNgoi.nhom.scale.y;
        qXeCam.setFromEuler(eXeCam.set(xePitch, huongNv, nghieng * TI_LE_NGHIENG_CAMERA + xeRoll, 'YXZ'));
        vMatXe.set(m.x, m.y, m.z).multiply(mocNgoi.nhom.scale).applyQuaternion(qXeCam).add(mocNgoi.nhom.position);
        lxMatY = Number.isFinite(lxMatY.x) && Math.abs(lxMatY.x - vMatXe.y) < 2 ? buocLoXo(lxMatY, vMatXe.y, 22, dt) : { x: vMatXe.y, v: 0 };
        may.position.set(vMatXe.x, lxMatY.x, vMatXe.z);
      }
      else if (dauNl) may.position.set(dauNl.x + f.x * 0.1, dauNl.y + 0.1, dauNl.z + f.z * 0.1);
      else if (truon) may.position.set(p.x + f.x * 1.2, nv.position.y + 0.25, p.z + f.z * 1.2);
      // Đang dù: người treo hơi chúi về trước và hay cúi nhìn xuống - mắt đặt trước mặt 0,45 m, không thì camera nằm trong vai.
      else if (du) may.position.set(p.x + f.x * 0.45, nv.position.y + cauHinhNv.cao * 0.96, p.z + f.z * 0.45);
      // H2: lắp chong chóng ở thứ nhất - mắt lên cùng người (cuối hoạt cảnh nhấc 1 m).
      else may.position.set(p.x + f.x * 0.12, nv.position.y + cauHinhNv.cao * 0.93 + (lap && kLap ? kLap.nang : 0), p.z + f.z * 0.12);
      may.lookAt(may.position.x + f.x, may.position.y + f.y, may.position.z + f.z);
      // Nghiêng nhẹ theo cua (chỉ phần nhìn về phía trước - nhìn ngang thì không nghiêng).
      if (mocNgoi && haiBanh) may.rotateZ(nghieng * TI_LE_NGHIENG_CAMERA * Math.max(0, Math.cos(quyGoc(dk.xoay - huongNv))));
      if (!mocNgoi) { lxMatY.x = Number.NaN; lxDau[0].x = Number.NaN; }
    }
    // ĐỢT 5 P2 - CHUYỂN CẢNH: camera đã có tư thế ĐÍCH của khung này (tính như bình thường ở trên); đang chuyển thì đặt nó trên
    // đường bay từ tư thế lúc bắt đầu -> đích (đích tính lại mỗi khung nên vẫn đúng khi nhân vật / xe đang chạy). Xong thì gọi `xong`
    // (vd mở hộp "Nhân vật của bạn" khi camera đã tới trước mặt nhân vật).
    if (chuyen) {
      if (chuyen.dai <= 0) chuyen.t = 1;
      else chuyen.t = Math.min(1, chuyen.t + dt / chuyen.dai);
      const e = deMem(chuyen.t);
      vChuyenDich.copy(may.position);
      qChuyenDich.copy(may.quaternion);
      may.position.lerpVectors(chuyen.p, vChuyenDich, e);
      may.position.y += nangCung(e, chuyen.p.distanceTo(vChuyenDich));
      may.quaternion.slerpQuaternions(chuyen.q, qChuyenDich, e);
      if (chuyen.t >= 1) { const xong = chuyen.xong; chuyen = null; xong?.(); }
    }
    // Khoảng cách camera -> đầu (cho `nenAnDau` khung sau).
    kcDauCam = nvThat && nvThat.viTriDau(vDauCam) ? may.position.distanceTo(vDauCam) : Infinity;
    {
      // Dời tâm ảnh khi xem trước nhân vật: chuyển dần cùng camera (trước đây bật / tắt tức thì - khung hình nhảy ngang).
      const e = chuyen ? deMem(chuyen.t) : 1;
      const [ox, oy] = xemNv ? lechXemDich : [0, 0];
      lechXem[0] = chuyen ? lechXemTu[0] + (ox - lechXemTu[0]) * e : ox;
      lechXem[1] = chuyen ? lechXemTu[1] + (oy - lechXemTu[1]) * e : oy;
      // Đầu dò cho phép thử (đợt 5 P2): mỗi khung ghi hướng nhìn + vị trí camera - đo độ mượt (bước góc mỗi khung không gai).
      const gc = (window as any).__ghiCam as number[][] | undefined;
      if (gc && gc.length < 4000) { may.getWorldDirection(vGhiCam); gc.push([dt, Math.atan2(vGhiCam.x, vGhiCam.z), may.position.x, may.position.y, may.position.z, trangThaiXe.huong]); }
      if (Math.abs(lechXem[0]) + Math.abs(lechXem[1]) > 0.5) may.setViewOffset(kichVung.rong, kichVung.cao, lechXem[0], lechXem[1], kichVung.rong, kichVung.cao);
      else if (may.view?.enabled) may.clearViewOffset();
    }
    // Dây nhảy: hai đầu ở hai tay (ngang hông, cách thân 33 cm), giữa dây võng theo nửa vòng, quét quanh trục ngang - lúc dây qua chân
    // (góc = pi) đúng lúc người nảy cao nhất.
    day.visible = dongTacDang && dongTac === 'nhay-day';
    if (day.visible) {
      const vt = hinhDay.attributes.position as THREE.BufferAttribute;
      const g = 2 * phaDongTac;
      const [c, s0] = [Math.cos(nv.rotation.y), Math.sin(nv.rotation.y)];
      for (let i = 0; i <= 24; i += 1) {
        const u = i / 24;
        const lx = -0.33 + 0.66 * u;
        const r = 0.96 * Math.sin(Math.PI * u);
        const ly = 0.95 + r * Math.cos(g);
        const lz = r * Math.sin(g);
        vt.setXYZ(i, nv.position.x + lx * c + lz * s0, nv.position.y + ly - 0.11 * Math.abs(Math.sin(phaDongTac)), nv.position.z - lx * s0 + lz * c);
      }
      vt.needsUpdate = true;
    }
    // ĐÈN XE 18:00 - 06:00: mọi xe tự động (đều có người lái) + xe người chơi đang ngồi; đèn chiếu thật chỉ cho xe người chơi.
    const batDenXe = laGioBatDenXe(gio);
    xeCo.datDen(batDenXe);
    // Đèn xe người chơi (đợt 4 Phase A5): chế độ tự động / cos / pha (phím L bấm nhanh), giữ L = nháy pha; đèn PHANH sáng cả ngày.
    const den = trangThaiDen(cheDoDen, giuDenTu >= 0 && performance.now() - giuDenTu >= 300);
    // Trời tối mà đèn xe người chơi còn tắt: nhắc MỘT lần mỗi lượt lên xe.
    if (!dangLai) daNhacDen = false;
    else if (batDenXe && cheDoDen === 'tat' && !daNhacDen && !bay) { daNhacDen = true; bao(t('Trời tối - bật đèn xe bằng phím L hoặc nút Đèn')); }
    const phanhXe = dangLai && dangPhanh({ phanhTay: vao.nhay || dk.phanh, ga: vao.doc, toc: trangThaiXe.toc });
    denHauCuoi = phanhXe;
    for (const k of CAC_LOAI_XE) if (!(goiXe && goiXe.loai === k)) denNguoiChoi[k].dat(k === ptDung && den.bat, k === ptDung && phanhXe);
    const coDenChieu = den.bat && dangLai && muc !== 'thap' && !bay;
    denChieu.den.shadow.autoUpdate = coDenChieu;
    denChieu.dat(coDenChieu ? xe[ptDung as LoaiXe].nhom : null, dangLai ? denNguoiChoi[ptDung as LoaiXe].mui : null, THONG_SO_DEN[den.pha ? 'pha' : 'cos']);
    // Đồng hồ tốc độ khi lái (mọi góc nhìn).
    // Đợt 5 P3: xe đạp (sức người) không có đồng hồ tốc độ.
    const coDongHo = dangLai && ptDung !== 'xe-dap';
    if (coDongHo !== dongHoToc.hien) { dongHoToc.hien = coDongHo; dongHoTocEl.hidden = !coDongHo; }
    if (coDongHo) {
      // Đợt 9 Q6 (Z12): biển giới hạn của tuyến LUÔN hiện khi đang trên đường (trước: chỉ khi bật "chạy theo biển").
      const bien = gioiHanDang !== null ? String(gioiHanDang) : '';
      const min = toiThieuDang !== null ? String(toiThieuDang) : '';
      if (min !== dongHoToc.min) { dongHoToc.min = min; dhTocMin.textContent = min; dhTocMin.hidden = min === ''; }
      // Biển thấp hơn tốc độ đã đặt: xe chạy theo biển - đồng hồ hiện tốc độ đang THỰC GIỮ.
      const giuChu = giuToc !== null ? String(Math.round(Math.min(sangKmh(giuToc), batGioiHan && gioiHanDang !== null ? gioiHanDang : Infinity))) : '';
      if (bien !== dongHoToc.bien) { dongHoToc.bien = bien; dhTocBien.textContent = bien; dhTocBien.hidden = bien === ''; }
      if (giuChu !== dongHoToc.giu) { dongHoToc.giu = giuChu; dhTocGiu.textContent = giuChu ? `${t('Giữ')} ${giuChu}` : ''; dongHoTocEl.classList.toggle('dang-giu', giuChu !== ''); }
      const kmh = Math.round(Math.abs(trangThaiXe.toc) * 3.6);
      if (kmh !== dongHoToc.kmh) { dongHoToc.kmh = kmh; dhTocSo.textContent = String(kmh); dhTocKim.style.transform = `rotate(${-120 + Math.min(240, (kmh / 120) * 240)}deg)`; }
      const che = den.bat ? (den.pha ? 'pha' : 'cos') : 'tat';
      if (che !== dongHoToc.den) { dongHoToc.den = che; dhTocDen.dataset.den = che; dhTocDen.textContent = che === 'tat' ? '' : che === 'pha' ? 'PHA' : 'COS'; }
    }
    // CÒI (phím Q / nút Còi): chỉ khi đang ngồi xe. Xe đạp là chuông.
    amThanh.datCoi(dangLai && dk.coi && !dung && !bay ? (coBanDap(ptDung) ? 'chuong' : laHaiBanh(ptDung) ? 'xe-may' : 'o-to') : coiNpc && performance.now() < coiNpc.den ? coiNpc.loai : null);
    // Giao diện khi lái: nút Còi thay Nhảy, "Chạy" -> "Chạy nhanh", nút "Đi bộ" (xuống xe), gợi ý phím ở mép trái.
    const laiGd = dangLai && !bay;
    if (laiGd !== laiGiaoDien) {
      laiGiaoDien = laiGd;
      vung.classList.toggle('dang-lai', laiGd);
      hoi('#xuong-xe').hidden = !laiGd;
    }
    datNutNguCanh(laiGd);
    if (bay !== lopBay) { lopBay = bay; vung.classList.toggle('dang-bay', bay); if (!bay) { bayLenCham = false; bayXuongCham = false; } }
    datNutTourDu();
    if (tayCam.coDung) dungTayCam = true; else if (dk.doc || dk.ngang) dungTayCam = false;
    capNhatGoiY(laiGd ? 'lai' : bay ? 'bay' : 'di-bo', chonThietBi({ tayCam: dungTayCam, camUng: vung.classList.contains('cham') }));
    { const a = anhSangLuc(gio); vHuongTroi.set(a.huong[0], a.huong[1], a.huong[2]).normalize(); huongMatTroiThat(gio, vMatTroiThat); troiSao.capNhat(vMatTroiThat, may.position); }
    // Camera DƯỚI mặt nước: sương xanh đục, tầm nhìn 22 m (thấy đá, cá ở đáy) - như lặn thật.
    {
      const mucCam = nuoc.mucTai(may.position.x, may.position.z);
      const duoi = mucCam !== null && may.position.y < mucCam - 0.05;
      if (duoi && canh.fog instanceof THREE.Fog) { canh.fog.color.copy(mauDuoiNuoc); canh.fog.near = 0.5; canh.fog.far = 22; if (canh.background instanceof THREE.Color) canh.background.copy(mauDuoiNuoc); }
    }
    diaDanh.capNhat(may.position, tamNhanTrenKhong(tenTrenKhong, muc));
    // Cây mô hình thật quanh NGƯỜI CHƠI (không phải quanh camera - camera bay xa thì không cần): Thấp 0, Vừa 70 m, Cao 130 m.
    cay?.datMatDo(THAM_SO[muc].matDoCay);
    cay?.capNhat(may.position, THAM_SO[muc].tamCay, CAY_GAN[muc], nv.position);
    khuDanCu?.capNhat(may.position, THAM_SO[muc].tamCay * 1.8);
    congTrinh.capNhat(may.position, Math.max(1500, THAM_SO[muc].tamCay * 3));
    // Độ ướt + mặt ướt; nước bắn dưới chân / bánh xe khi đất ướt.
    doUot = buocUot(doUot, thoiTiet.dang() === 'mua', dt);
    if (Math.abs(doUot - uotDaAp) > 0.02) {
      uotDaAp = doUot;
      for (const v of vatLieuUot) { if (v.mau) v.m.color.copy(v.mau).multiplyScalar(1 - (1 - v.k) * doUot); v.m.roughness = v.nham + (v.nhamUot - v.nham) * doUot; }
    }
    thoiTiet.chiTiet(muc !== 'thap');
    thoiTiet.capNhat(dt, may.position, THAM_SO[muc].tamNhin, { x: nv.position.x, y: nv.position.y, z: nv.position.z, cao: cauHinhNv.cao }, doUot);
    if (vomTroi && canh.fog instanceof THREE.Fog && canh.background instanceof THREE.Color) {
      const tt = thoiTiet.dang();
      const tgT = (window as any).__tg ?? 0;
      if (ttTroiTruoc === 'mua' && tt !== 'mua') lucTanh = tgT;
      if (tt === 'mua') lucTanh = null;
      ttTroiTruoc = tt;
      buocTroi(sTroi, tt, doCauVong(lucTanh === null ? null : tgT - lucTanh, tt, vMatTroiThat.y), dt);
      thamVom.tam.copy(may.position); thamVom.chanTroi.copy(canh.fog.color); thamVom.nen.copy(canh.background); thamVom.matTroi.copy(vMatTroiThat);
      // Trăng: ban đêm đúng hướng nguồn sáng (ánh trăng chiếu cảnh), ban ngày đối diện mặt trời.
      if (vMatTroiThat.y < 0) thamVom.trang.copy(vHuongTroi); else thamVom.trang.copy(vMatTroiThat).negate();
      thamVom.tg = tgT; thamVom.may = sTroi.may; thamVom.mayToi = sTroi.mayToi; thamVom.choi = sTroi.choi; thamVom.cauVong = sTroi.cauVong;
      thamVom.sao = doSaoHien(vMatTroiThat.y); thamVom.sang = doSangNgay(vMatTroiThat.y); thamVom.phaTrang = phaTrang(Date.now());
      vomTroi.dat(thamVom);
      vlNuoc.datTroi(canh.fog.color);
    }
    if (doUot > 0.15 && !bay && !du && !vl.dangBoi()) {
      const tocBan = dangLai ? Math.abs(trangThaiXe.toc) : Math.hypot(huong.x, huong.z) * (vao.chay ? 6 : 3);
      if (tocBan > 0.5 && Math.random() < dt * Math.min(18, tocBan * 2)) {
        // Hai bánh / hai bàn chân: điểm bắn lùi sau người / xe một chút, lệch trái phải ngẫu nhiên.
        const [fx, fz] = [-Math.sin(nv.rotation.y), -Math.cos(nv.rotation.y)];
        const lui = dangLai ? KICH_XE[ptDung as LoaiXe].dai * 0.35 : 0.1;
        const ngang = dangLai ? KICH_XE[ptDung as LoaiXe].rong * 0.45 : 0.12;
        const ben = Math.random() < 0.5 ? -1 : 1;
        const [bx, bz] = [nv.position.x - fx * lui - fz * ngang * ben, nv.position.z - fz * lui + fx * ngang * ben];
        thoiTiet.ban(bx, caoMat(bx, bz), bz, Math.min(1, tocBan / 12) * doUot);
      }
    }
    // Nắng gắt: phơi nắng lâu đổ mồ hôi, đứng yên thì cử chỉ mệt (lau mồ hôi / thở dốc / nhìn quanh tìm bóng mát); vào bóng thì hồi.
    {
      const nangGat = thoiTiet.dang() === 'nang-gat' && gio > 8 && gio < 17.5;
      let trongBong = false;
      if (nangGat) {
        const vg = vGoc.set(nv.position.x, nv.position.y + cauHinhNv.cao * 0.9, nv.position.z);
        trongBong = vl.tia(vg, vHuongTroi, 60) !== null;
      }
      phoiNang = buocPhoiNang(phoiNang, nangGat && !dangLai && !bay && !du && !vl.dangBoi(), trongBong, dt);
      if (phoiNang > NGUONG_MO_HOI && nvThat) {
        hoiMoHoi -= dt;
        // Đợt 8 P4 (Y19): KHÔNG nhỏ giọt liên tục (người dùng: trông như vòi nước) - thỉnh thoảng một giọt, 6-12 giây một lần.
        if (hoiMoHoi <= 0) { const dau = nvThat.soDo().dau; if (dau) thoiTiet.moHoi(dau.x, dau.y + 0.05, dau.z); hoiMoHoi = 6 + Math.random() * 6; }
      }
      const dungYen = !dangLai && Math.hypot(huong.x, huong.z) < 0.05 && !bay && !du && dongTac === 'khong';
      if (phoiNang > NGUONG_MET && dungYen) {
        henMet += dt;
        // Đứng yên dưới nắng: lần đầu (và cứ mỗi lần thứ hai) là đưa tay LAU TRÁN.
        if (henMet > 4 && !cuChiMetDang) { cuChiMetDang = lanMet % 2 === 0 ? 'lau-mo-hoi' : cuChiMet(lanMet); lanMet += 1; henMet = 0; giayCuChiMet = 0; }
      } else henMet = 0;
      if (cuChiMetDang) { giayCuChiMet += dt; if (giayCuChiMet > 3.2 || !dungYen) cuChiMetDang = null; }
    }
    // Chơi nhúng (P4): KHÔNG người / xe tự động (người dùng chốt).
    if (nguoi) nguoi.nhom.visible = muc !== 'thap' && !nhungChoi;
    xeCo.nhom.visible = muc !== 'thap' && !nhungChoi;
    if (muc !== 'thap' && !nhungChoi) {
      const ns = tatDong ? NGAN_SACH_NGUOI.thap : NGAN_SACH_NGUOI[muc];
      const laiXe = ptDung !== 'di-bo';
      // Đang tham quan tự động / bay tự do thì người tự động không phản ứng với "người chơi".
      const nc = tour || bay ? null : { x: p.x, z: p.z, laiXe, toc: tocNguoiChoi };
      // Chỗ người tự động KHÔNG được đi: nước, LÒNG đường (hè, lối mòn < 4 m thì được), trong nhà.
      // Đợt 5 P4 - KHÔNG XUYÊN TƯỜNG: thêm khuôn viên công trình công cộng (trụ sở, chùa, trường... - bản cũ không chặn) và một TIA dò
      // tường thật (mặt đứng của nhà / công trình / lan can trong vật lý) từ chỗ đứng tới chỗ định bước, cho người trong 70 m.
      nguoi?.capNhat(dt, nv.position, caoMat, (x, z, tx, tz) => {
        if (nuoc.mucTai(x, z) !== null) return true;
        const g = matDuong.gan(x, z, 14);
        if (g && g.rong >= 4 && g.kc < g.rong / 2 + 0.1) return true;
        if (ganNha(x, z, 3.2) || trongCongTrinh(x, z, 0.6) || luoiVatCan.cham(x, z, 0.3)) return true;
        for (const v of xeCo.vatCan()) if (Math.hypot(v.x - x, v.z - z) < v.r * 0.8) return true;
        if (tx !== undefined && tz !== undefined && coVaCham && Math.hypot(tx - p.x, tz - p.z) < 110) {
          const dx = x - tx; const dz = z - tz; const L = Math.hypot(dx, dz);
          if (L > 1e-4) {
            vDoNpc.set(tx, caoMat(tx, tz) + 0.9, tz); vHuongNpc.set(dx / L, 0, dz / L);
            const cham = vl.tiaTuong(vDoNpc, vHuongNpc, L + 0.3);
            if (cham !== null && cham < L + 0.3) return true;
          }
        }
        return false;
      }, nc, ns.nguoi, ns.that, coVaCham ? matDuoiNpc : undefined, (tatDinhNpc.dongHo = nhieuNguoi.dongHo(), tatDinhNpc));
      const kichNc = laiXe ? KICH_XE[ptDung].dai * 0.42 : 0.4;
      xeCo.capNhat(dt, nv.position, caoMat, [...(nguoi?.vatCan() ?? []), { x: p.x, z: p.z, r: kichNc, la: 'nguoi-choi' }], ns.xe);
    }
    thamCo.capNhat(nv.position, SO_CO[muc], (x, z) => caoTai(d, x, z));
    // Bể trụ THÂN CÂY quanh người chơi: đổi khi đã đi quá 6 m (cả xã có hơn trăm nghìn cây - không dựng vật cản cho tất cả).
    if (coVaCham && (cay || luoiVatCan.so) && Math.hypot(p.x - viTriTru.x, p.z - viTriTru.z) > 6) {
      viTriTru = { x: p.x, z: p.z };
      // Đợt 8 P3 (Y1): cột đèn / cột điện / thùng rác gần nhất (tối đa 16) cũng vào bể trụ - người chơi đi bộ không xuyên cột.
      const cot = luoiVatCan.quanh(p.x, p.z, 40, 16).map((c) => ({ x: c.x, y: caoMat(c.x, c.z) - 0.3, z: c.z, r: c.r, cao: c.r > 0.3 ? 1.3 : 9, ven: true }));
      vl.datTru([...cot, ...(cay?.quanh(p.x, p.z, 45, SO_TRU - cot.length) ?? []).map((c) => ({ x: c.x, y: c.y - 0.5, z: c.z, r: THAN_CAY[c.loai].r * c.tiLe, cao: THAN_CAY[c.loai].cao * c.tiLe + 0.5 }))]);
    }
    // Gần nước: đang bơi = 1; đứng trong tầm 60 m quanh hồ thì nghe nhỏ dần.
    amThanh.capNhat(p.y, vl.dangBoi() ? 1 : dlNuoc.ho.some((h) => Math.hypot(h.tam[0] - p.x, h.tam[1] - p.z) < 160) ? 0.4 : 0, Math.min(1, Math.max(0, (heCao - 1) / 1.1) + (bay && vao.chay && !dung ? 0.25 : 0)));
    if (!nguonDaDat && hoi<HTMLInputElement>('#am-thanh').checked) {
      nguonDaDat = true;
      amThanh2.datNguon(poi.filter((q) => q.loai === 'cho' || (q.loai === 'tin-nguong' && /chùa/i.test(q.ten))).map((q) => ({ loai: q.loai === 'cho' ? 'cho' as const : 'chua' as const, x: q.x, z: q.z })));
      datAmLuong();
    }
    met = buocMet(met, vao.chay && dangDi && ptDung === 'di-bo', dt);
    const nhipBuoc = Math.floor(phaBuoc / Math.PI);
    amThanh2.capNhat(dt, { x: p.x, z: p.z, huong: dk.xoay + Math.PI, buoc: ptDung === 'di-bo' && dangDi && nhipBuoc !== buocTruoc && vl.dangDungDat(), trongNuoc: vl.dangBoi(), laiXe: ptDung === 'di-bo' ? null : ptDung, toc: trangThaiXe.toc, met, nhacNen: oNhac.checked });
    buocTruoc = nhipBuoc;

    // Tới gần một địa danh (30 m) thì hiện bảng thông tin.
    // Địa danh có công trình: bảng hiện khi đứng trong / sát khuôn viên (cột mốc nằm giữa nhà, cách cổng hơn 30 m).
    const ctGan = viTriCongTrinh.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < banKinh(c.mau) + 10 && trongKhuonVien(c, p.x, p.z, 10));
    // E2d: đứng trong / sát khung tòa nhà gắn đơn vị cũng hiện bảng (tòa lớn: tâm cách cửa hơn 30 m).
    const gan = poiGanNhat(poi, p.x, p.z, 30) ?? (ctGan ? poi.find((q) => q.ma === ctGan.ma) ?? null : null) ?? trongToaGan(p.x, p.z);
    if (gan !== poiDangHien) {
      poiDangHien = gan;
      datToSang(gan);
      bang.hidden = !gan;
      dungDoc();
      nutNghe.hidden = !coGiong || !gan?.moTa;
      if (gan) {
        // Điểm danh: lần đầu ghé thì báo; trạng thái yêu thích hiện trên nút.
        if (ghiGhe(kho, gan.ma)) bao(`${t('Địa danh mới:')} ${gan.ten}`);
        nutYeuThich.setAttribute('aria-pressed', String(docTap(kho, KHOA_YEU_THICH).has(gan.ma)));
        bangTen.textContent = gan.ten;
        moTenDiaDanh();
        bangLoai.textContent = `${t(NHAN_LOAI[gan.loai])} · ${t('độ cao khoảng')} ${Math.round(gan.doCao ?? gan.cao)} m`;
        veDonVi(gan);
        // Chữ trơn qua `textContent` - nội dung do cán bộ nhập không bao giờ được dựng thành HTML.
        // Đợt 9 Q17: ảnh + nhãn của địa danh (studio đặt).
        bangAnh.hidden = !gan.anh; if (gan.anh) bangAnh.src = `/api/tep/${gan.anh}`;
        bangNhan.textContent = gan.nhan?.length ? gan.nhan.map((x) => `#${x}`).join(' ') : ''; bangNhan.hidden = !gan.nhan?.length;
        bangMoTa.textContent = gan.moTa ?? '';
        bangMoTa.hidden = !gan.moTa;
        bangLienKet.hidden = !gan.lienKet;
        if (gan.lienKet) bangLienKet.href = gan.lienKet;
      }
    }
    trangThai.hidden = !vl.dangBoi();

    quayPhim?.ap(); // camera phim (F2) đè lên camera trò chơi khi đang ghi
    ve.render(canh, may);
    quayPhim?.sauVe(); // B1: chép khung + thủy vân sang canvas ghi phim (cùng tác vụ với lượt vẽ - bộ đệm WebGL còn nguyên)
    daVeKhungDau = true;
    // Checkin: hết nửa đầu động tác giơ máy thì chụp; ảnh vào Album (không tải về).
    if (checkinCon > 0) {
      checkinCon -= dt;
      if (!checkinDaChup && checkinCon < DAI_MOT_LUOT['chup-anh'] * 0.55) { checkinDaChup = true; chupAnh = true; anhVaoAlbum = true; flashCon = 0.16; loeManHinh(); }
    }
    // Đèn flash của máy ảnh: sáng gắt 0,16 giây ở tay phải (đèn có sẵn từ lúc khởi động, cường độ 0 - không đổi số đèn của cảnh).
    if (flashCon > 0 || denFlash.intensity > 0) {
      flashCon = Math.max(0, flashCon - dt);
      const tay = nvThat?.soDo().tayPhai;
      if (tay) denFlash.position.copy(tay).add(vFlash.set(-Math.sin(nv.rotation.y) * 0.25, 0.1, -Math.cos(nv.rotation.y) * 0.25));
      denFlash.intensity = flashCon > 0 ? 60 : 0;
    }
    if (chupAnh) {
      chupAnh = false;
      // Khung "Núi Cấm - An Giang" (mục 7.6): chép khung hình sang một canvas 2D rồi vẽ dải chữ ở đáy. Ảnh chỉ nằm ở máy người dùng.
      let nguon: HTMLCanvasElement = khung;
      // Đợt 5 P7: ảnh CHECKIN là GÓC NHÌN THỨ NHẤT của nhân vật - dựng riêng một khung từ mắt nhân vật nhìn theo hướng mặt (ẩn chính
      // nhân vật), chép ngay sang canvas 2D, rồi dựng lại khung của camera trò chơi để màn hình không nháy cảnh khác.
      const fpv = anhVaoAlbum ? document.createElement('canvas').getContext('2d') : null;
      if (fpv) {
        const dau = nvThat?.soDo().dau ?? vFlash.set(nv.position.x, nv.position.y + cauHinhNv.cao * 0.93, nv.position.z);
        const h0 = nv.rotation.y;
        mayAnh.aspect = may.aspect; mayAnh.fov = may.fov; mayAnh.near = 0.2; mayAnh.far = may.far; mayAnh.updateProjectionMatrix();
        mayAnh.position.set(dau.x - Math.sin(h0) * 0.2, dau.y + 0.04, dau.z - Math.cos(h0) * 0.2);
        mayAnh.lookAt(mayAnh.position.x - Math.sin(h0), mayAnh.position.y - 0.04, mayAnh.position.z - Math.cos(h0));
        const hienNv = nvThat?.nhom.visible ?? false;
        if (nvThat) nvThat.nhom.visible = false;
        const hienNvKhoi = nv.visible; nv.visible = false;
        ve.render(canh, mayAnh);
        fpv.canvas.width = khung.width; fpv.canvas.height = khung.height;
        fpv.drawImage(khung, 0, 0);
        if (nvThat) nvThat.nhom.visible = hienNv;
        nv.visible = hienNvKhoi;
        ve.render(canh, may);
        nguon = fpv.canvas;
      }
      const coDaiChu = hoi<HTMLInputElement>('#khung-anh').checked;
      // Kế hoạch B1: thủy vân đang hiện thì IN vào điểm ảnh (cả khi tắt dải chữ).
      const but = coDaiChu || thuyVan?.dangHien() ? document.createElement('canvas').getContext('2d') : null;
      if (but) {
        const [w, h] = [nguon.width, nguon.height];
        but.canvas.width = w;
        but.canvas.height = h;
        but.drawImage(nguon, 0, 0);
      }
      if (but && coDaiChu) {
        const [w, h] = [nguon.width, nguon.height];
        // Dải chữ ở đáy: tên bên trái, dòng "Vị trí địa lý..." bên phải. ĐO chữ trước khi vẽ - khung hẹp (điện thoại) thì hai dòng
        // xếp chồng, chữ co lại cho vừa (lỗi 14/10/2026: hai dòng đè lên nhau trên ảnh chụp ở điện thoại).
        const bo = datDaiChuAnh(w, h, (co, dam) => { but.font = `${dam ? 600 : 400} ${co}px system-ui, sans-serif`; return (s: string) => but.measureText(s).width; },
          'Núi Cấm - An Giang', t('Vị trí địa lý đang được xây dựng và phát triển'));
        but.fillStyle = 'rgba(15, 23, 42, 0.78)';
        but.fillRect(0, h - bo.cao, w, bo.cao);
        but.fillStyle = '#f8fafc';
        but.textBaseline = 'middle';
        but.font = `600 ${bo.coTen}px system-ui, sans-serif`;
        but.textAlign = 'left';
        but.fillText('Núi Cấm - An Giang', bo.le, bo.yTen);
        but.font = `${bo.coPhu}px system-ui, sans-serif`;
        but.textAlign = bo.haiDong ? 'left' : 'right';
        but.fillText(t('Vị trí địa lý đang được xây dựng và phát triển'), bo.haiDong ? bo.le : w - bo.le, bo.yPhu);
      }
      if (but) { thuyVan?.veLen(but, but.canvas.width, but.canvas.height); nguon = but.canvas; }
      const vaoAlbum = anhVaoAlbum;
      anhVaoAlbum = false;
      nguon.toBlob((tep) => {
        if (!tep) return;
        const tenAnh = `nui-cam-3d-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`;
        if (vaoAlbum) { void album.them(tep, tenAnh); bayVaoAlbum(tep); return; }
        const url = URL.createObjectURL(tep);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nui-cam-3d-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      }, 'image/png');
    }
    banDo.ve(p.x, p.z, huongNv);
    // Tọa độ + đồng hồ dưới bản đồ nhỏ (đợt 4 Phase A3): ghi lại DOM chỉ khi chữ đổi.
    {
      const [kd, vd] = sangLonLat(p.x, p.z, mt.gocUtm);
      const ll = chuToaDo(kd, vd, document.documentElement.lang === 'en');
      const xz = `x ${Math.round(p.x)} · z ${Math.round(p.z)}`;
      if (ll !== hudToaDo.ll) { hudToaDo.ll = ll; tdLl.textContent = ll; }
      if (xz !== hudToaDo.xz) { hudToaDo.xz = xz; tdXz.textContent = xz; }
      const g = gioBuoi(gio);
      if (g.hhmm !== hudToaDo.gio) { hudToaDo.gio = g.hhmm; dhGio.textContent = g.hhmm; dhBuoi.textContent = t(g.buoi); }
    }
    if (hopBanDo.open) banDoLon.ve(p.x, p.z, huongNv);

    khung1s += 1;
    if (bayGio - moc1s >= 1000) {
      const fps = Math.round((khung1s * 1000) / (bayGio - moc1s));
      khung1s = 0;
      moc1s = bayGio;
      const tt = ve.info.render;
      giayChuaGhi += 1;
      if (giayChuaGhi >= 5) { giayChuaGhi = 0; ghiViTri(); }
      // Tự động: máy chậm thì hạ một bậc (chỉ khi trang đang hiện - thẻ nền bị trình duyệt bóp khung hình).
      if (luaChon === 'tu-dong' && document.visibilityState === 'visible') {
        // Đợt 9 Q4: 5 giây ĐẦU (sau màn tải) đo riêng - chậm hẳn thì hạ ngay, không chờ nhiều lượt 4 giây.
        // O2: rút còn 3 giây; sau đó bộ thích ứng v2 (độ phân giải động + mức, hạ / nâng có trễ).
        if (++giayDaChay > 2 && doDau.length < 3) { doDau.push(fps); if (doDau.length === 3) { const m = mucSauDoDau(muc, doDau.reduce((a, b) => a + b, 0) / 3); if (m) { apThayDoi(boTuDong.datMuc(m)); doiCo(); capNhatGhiChu(); } } }
        const tdoi = doDau.length < 3 ? null : boTuDong.ghi(fps);
        if (tdoi) { const doiMuc = tdoi.muc !== muc; apThayDoi(tdoi); if (doiMuc) { doiCo(); capNhatGhiChu(); } }
      }
      // Đợt 9 Q1 (Z16): HUD kiểu trò chơi - ô FPS có đèn màu theo độ mượt + ô độ cao; số tam giác chỉ còn ở chú thích (rê chuột).
      hudFps.textContent = String(fps);
      hudFpsO.dataset.muc = mucFps(fps);
      hudCao.textContent = vl.chan().toFixed(0);
      hudFpsO.title = `${fps} ${t('khung/giây')} · ${tt.triangles.toLocaleString('vi')} ${t('tam giác')}`;
      (window as any).__do = {
        fps, tamGiac: tt.triangles, luotVe: tt.calls, cao: vl.chan(), x: p.x, z: p.z, dungDat: vl.dangDungDat(), boi: vl.dangBoi(),
        coAnh: Boolean(anh), soHo: dlNuoc.ho.length, soPoi: poi.length, nguonPoi, poiGan: gan?.ten ?? null, muc, luaChon,
        kiosk, mauMoi, nvThat: Boolean(nvThat), camera: bay ? 'bay' : goc, goc, cheDoDC, du: du ? { x: Math.round(du.x * 10) / 10, y: Math.round(du.y * 10) / 10, z: Math.round(du.z * 10) / 10, t: Math.round(du.t * 10) / 10 } : null, kcCam: Math.round(kcCam * 100) / 100, kcMuon: dk.khoangCach, truon, denXe: laGioBatDenXe(gio), coi: ptDung !== 'di-bo' && dk.coi ? (coBanDap(ptDung) ? 'chuong' : laHaiBanh(ptDung) ? 'xe-may' : 'o-to') : null, laiGd: vung.classList.contains('dang-lai'), mayY: may.position.y, may: may.position.toArray().map(Math.round), diemVao: diemVao.nguon, anGd: vung.classList.contains('an-gd'), boCuc: ['xoay', 'cham', 'gon', 'thap'].filter((l) => vung.classList.contains(l)).join(' '), tuChay: dk.tuChay, kichVung: [kichVung.rong, kichVung.cao], ngonNgu: document.documentElement.lang,
        daGhe: docTap(kho, KHOA_DA_GHE).size,
        phuongTien: ptDung, lai: dangLaiDo(), vatCan: vl.soVatCan(), nangMat: Math.round((nv.position.y - vl.chan()) * 100) / 100, trenDuong: matDuong.tren(p.x, p.z), soNhaTho: nhaMauTho.length, thoiTiet: thoiTiet.dang(), tour: tour ? tour.viTri() : null, soNguoi: nguoi?.soNguoi ?? 0, nguoi: nguoi?.soDo() ?? null, xe: xeCo.soDo(), biChanTruoc, demVaCham, demCoiNpc, chiTay: chiTayDang, tranXe: tranXeY, manhVo: manhVo?.dangBay() ?? 0, tocNguoiChoi: Math.round(tocNguoiChoi * 10) / 10, soNhaMau: khuDanCu?.soNha ?? 0, congTrinh: viTriCongTrinh.map((c) => `${c.mau}:${c.ma}`), soCongTrinh: congTrinh.soCongTrinh, soXe: xeCo.soXe, soCo: thamCo.dangVe(), soLua: ruong.soKhom(), denHau: denHauCuoi, nhieuNguoi: { noi: nhieuNguoi.dangKetNoi(), khac: nguoiKhac.so(), that: nguoiKhac.soThat() }, dongTac, diCap: Boolean(diCap), soDen: venDuong.soDen, soCotDien: venDuong.soCot, denCotDangVe: venDuong.dangVe(), soNguoiQuan: quanCho?.soNguoi() ?? 0, soCa: duoiNuoc?.soCa() ?? 0, soThung: rac.soThung, lanSau: Math.round(lanSau * 10) / 10, bong: ve.shadowMap.enabled,
        soHinh: ve.info.memory.geometries, soKetCau: ve.info.memory.textures,
        soCay: cay?.tongCay ?? 0, soCayThat: cay?.dangVeThat() ?? 0, soDuong: dlDuong.duong.length, soNha: dlNha.nha.length,
        gio, cheDoGio, phanTramTai: manTai.daTai(), nhanVat: cauHinhNv, soKhoiNhanVat: nv.children[0]?.children.length ?? 0,
      };
    }
    requestAnimationFrame(vong);
  };

  // Đo hiệu năng theo lớp (tools/thu/do-lop.mjs): ẩn từng nhóm con của cảnh rồi xem tam giác giảm bao nhiêu.
  (window as any).__canh = canh;
  // Kế hoạch O1: bài đo `do-hieu-nang.mjs` ước bộ nhớ GPU (khung vẽ, MSAA, bóng) từ renderer.
  (window as any).__ve = ve;
  // Camera ra TRƯỚC MẶT nhân vật, gần (ảnh duyệt khuôn mặt / biểu cảm - đợt 4 Phase B2).
  (window as any).__chieuDau = () => { const d = nvThat?.soDo().dau; if (!d) return null; const v = d.clone().project(may); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };
  function nhinMat(kc = 0.75): void {
    // Hướng MẶT đo thật: lưới mắt nằm trước tâm đầu (mô hình thật còn quay nửa vòng bên trong nên không suy từ nv.rotation.y được).
    let xoay = nv.rotation.y;
    const dau = nvThat?.soDo().dau;
    let mat: THREE.Vector3 | null = null;
    nvThat?.nhom.traverse((o) => { if (!mat && o.name.startsWith('mat') && (o as THREE.Mesh).isMesh) { const b = new THREE.Box3().setFromObject(o); mat = b.getCenter(new THREE.Vector3()); } });
    if (dau && mat) xoay = Math.atan2((mat as THREE.Vector3).x - dau.x, (mat as THREE.Vector3).z - dau.z);
    dk.xoay = xoay; dk.ngang90 = 0.02; dk.khoangCach = kc; dk.lucKeo = performance.now() + 1e9; nangNhinMat = 0.3;
  }
  (window as any).__nhinMat = nhinMat;
  (window as any).__nvHoSo = () => cauHinhNv;
  (window as any).__ve = ve;
  (window as any).__gio = () => ({ heCao: heCaoCuoi });
  (window as any).__troi = () => ({ vom: Boolean(vomTroi), ...sTroi, lucTanh, pha: phaTrang(Date.now()) });
  (window as any).__thoiTiet = (uot?: number, nang?: number) => { if (uot !== undefined) doUot = uot; if (nang !== undefined) phoiNang = nang; let tia = 0; canh.traverse((o) => { if ((o as THREE.LineSegments).isLineSegments && (o as THREE.LineSegments).geometry.attributes.color) { const a = (o as THREE.LineSegments).geometry.attributes.position.array; for (let i = 1; i < a.length; i += 30) if (a[i] > -1e4) tia += 1; } }); let vung = false; canh.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && ((o as THREE.InstancedMesh).material as THREE.Material).transparent && (o as THREE.InstancedMesh).geometry.type === 'CircleGeometry') vung = o.visible; }); return { uot: doUot, nang: phoiNang, tia, vung, cuChi: cuChiMetDang }; };
  (window as any).__ranh = { vung: (x: number, z: number) => vungRanh(ranh, x, z), kc: (x: number, z: number) => kcToiRanh(ranh, x, z), vong: ranh.vong[0] };
  (window as any).__caoMat = caoMat;
  // Đợt 5 P5 - QUÉT LẤN ĐƯỜNG: mọi nhà mẫu, khối nhà OSM, công trình (trừ cổng chào) - điểm mặt bằng nào nằm trên lòng đường / hè.
  (window as any).__quetLanDuong = () => {
    const tren = (x: number, z: number) => matDuong.tren(x, z, -0.05);
    const nhaM = nhaMau.filter((n) => { const k = kichNha[n.mau]; if (!k) return false; const [cx, cz] = gocNha(n, k)[0]; return diemMatBang(cx, cz, n.huong, k.rong, k.sau).some(([x, z]) => tren(x, z)); });
    const osm = nhaOsm.filter((n) => n.vong.some(([x, z]) => matDuong.trongLong(x, z)));
    const ct = viTriCongTrinh.filter((c) => c.mau !== 'cong-chao' && diemMatBang(c.x, c.z, c.huong, KICH_CONG_TRINH[c.mau].rong, KICH_CONG_TRINH[c.mau].sau).some(([x, z]) => tren(x, z)));
    const den = venDuong.soDo().den.filter((d) => { const a = matDuong.gan(d.x, d.z, 30); const b = matDuong.gan(d.tx, d.tz, 30); return !a || !b || b.kc >= a.kc; });
    return { nhaMau: nhaM.length, tongNhaMau: nhaMau.length, osm: osm.length, congTrinh: ct.map((c) => c.mau), soCongTrinhDoi, denQuayVaoHe: den.length, tongDen: venDuong.soDo().den.length, denThat: venDuong.soDo().that };
  };
  (window as any).__dieuToc = () => ({ giu: giuToc, gioiHan: gioiHanDang, bat: batGioiHan, toc: trangThaiXe.toc });
  (window as any).__chuyen = () => ({ dang: Boolean(chuyen || xoayMo), sapMo: nvSapMo, mo: hopNv.open });
  // Phép thử đợt 9 Q2 (tools/thu/dot9-q2.mjs): pha lên xe, chuyển tiếp động tác, đầu ẩn khi đổi góc nhìn.
  // Phép thử đợt 9 Q5 (tools/thu/dot9-q5.mjs): phòng chơi, đi cùng, vị trí người tự động gần (so giữa hai máy).
  (window as any).__q5 = () => ({
    noi: nhieuNguoi.dangKetNoi(), id: nhieuNguoi.id(), khac: [...nhieuNguoi.khac.values()].map((k) => ({ id: k.id, pt: k.pt, x: k.x, z: k.z })),
    diCung: diCung?.id ?? null, nv: [nv.position.x, nv.position.z], dongHo: nhieuNguoi.dongHo(), lech: nhieuNguoi.dongHo() - Date.now() / 1000, npc: nguoi?.soDo().gan ?? [],
    xinDen: xinDen?.id ?? null, nutXin: !nutXinDi.hidden,
  });
  (window as any).__lichNpc = (t: number) => nguoi?.lichTai(t) ?? [];
  // Phép thử đợt 9 Q6: vật đang đổ; giả lập tin `do-vat` từ người cùng phòng.
  (window as any).__q6 = { so: () => phaHuy?.so() ?? 0, tin: (m: { ma: string; x: number; z: number; vx: number; vz: number; id: number }) => nhieuNguoi.nghe.doVat?.(m), thung: () => thungRac.slice(0, 400).map((t, i) => ({ i, x: t.x, z: t.z })), tru: () => viTriTru };
  (window as any).__q2 = {
    trang: () => ({
      goi: goiXe?.pha ?? null, pt: phuongTien, kVao, raTu, dongTac, xoay: dk.xoay, huongXe: trangThaiXe.huong, chuyen: Boolean(chuyen),
      kcDau: kcDauCam, nv: nv.position.toArray(), nvX: nv.rotation.x, viTri: (({ x, z }) => [x, z])(vl.viTri()), may: may.position.toArray(),
      dauAn: dauAnCuoi, bay: viTriBay.toArray(), goc: gocNhin, yen: ngoiCuoi ? ngoiCuoi.yen.toArray() : null,
    }),
    chonXe: (ma: PhuongTien) => chonXe(ma),
    dongTac: (ma: MaDongTac | 'khong') => { chonDongTac(ma); menuDongTac.dongBo(); },
  };
  (window as any).__denXe = () => ({ che: cheDoDen, tam: denChieu.den.distance, cuongDo: denChieu.den.intensity, bong: denChieu.den.castShadow, goi: goiXe ? { loai: goiXe.loai, pha: goiXe.pha } : null });
  // Phép thử trình duyệt (tools/thu/phase-4.mjs): số đo tư thế của nhân vật thật so với mốc của xe đang lái.
  (window as any).__nguoiLai = () => {
    if (!nvThat) return null;
    const s = nvThat.soDo();
    if (!s.vai || !s.dau || !s.chau || !s.tayTrai || !s.tayPhai || !s.chanTrai || !s.chanPhai) return null;
    const ngang = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
    const g = ngoiCuoi;
    return {
      ngoi: Boolean(g), hien: nvThat.nhom.visible, cao: s.dau.y - nv.position.y + 0.12,
      tayThapHonVai: s.vai.y - (s.tayTrai.y + s.tayPhai.y) / 2, tayCachTruc: Math.max(ngang(s.tayTrai, s.chau), ngang(s.tayPhai, s.chau)),
      chauCachYen: g ? s.chau.distanceTo(g.yen) : null,
      tayCachLai: g?.tay ? Math.max(s.tayTrai.distanceTo(g.tay.trai), s.tayPhai.distanceTo(g.tay.phai)) : null,
      chanCachMoc: g?.chan ? Math.max(s.chanTrai.distanceTo(g.chan.trai), s.chanPhai.distanceTo(g.chan.phai)) : null,
    };
  };
  (window as any).__thanBay = () => { if (!nvThat) return null; const s = nvThat.soDo(); return { hien: nvThat.nhom.visible, may: may.position.toArray(), nhin: huongNhin(dk.xoay, dk.ngang90), goc: nvThat.nhom.position.toArray(), tay: s.tayTrai?.toArray(), tayP: s.tayPhai?.toArray(), vai: s.vai?.toArray(), chau: s.chau?.toArray(), dau: s.dau?.toArray(), chanT: s.chanTrai?.toArray(), chanP: s.chanPhai?.toArray() }; };
  // Dò tư thế (Phase 4 đợt 2): ghi tư thế nhân vật thật ở MỖI khung hình vào một vòng đệm; `__tuThe(true)` xóa và bắt đầu lại.
  // Đợt 8 P1 (bài thử): bong bóng câu chào của chính mình - vị trí so với đầu + độ mờ + tọa độ trên màn hình.
  (window as any).__bongToi = () => {
    if (!bongToi) return null;
    const v = bongToi.s.position.clone().project(may);
    return { y: bongToi.s.position.y, chan: nv.position.y, mo: bongToi.s.material.opacity, man: [(v.x + 1) / 2, (1 - v.y) / 2] };
  };
  (window as any).__tuThe = (xoa = false) => { if (xoa) nhatKyTuThe.length = 0; return nhatKyTuThe; };
  // U3 (23/10/2026): hướng camera THẬT (từ ma trận camera), hướng `dk.xoay`, hướng thân `nv.rotation.y`, hướng HÌNH người - đo lỗi
  // "đổi góc nhìn bật hướng về sau lưng".
  (window as any).__camera = () => {
    may.getWorldDirection(vCamThu);
    return { x: nv.position.x, z: nv.position.z, nhin: Math.atan2(-vCamThu.x, -vCamThu.z), xoay: dk.xoay, than: nv.rotation.y, hinh: nvThat?.nhom.rotation.y ?? null, goc: gocNhin, cheDo: cheDoDC, pt: phuongTien, chuyen: Boolean(chuyen) };
  };
  // Ảnh chụp tư thế: camera đứng ở góc `lech` so với sau lưng nhân vật, sát lại.
  (window as any).__camThu = (lech: number) => { dk.xoay = nv.rotation.y + lech; dk.khoangCach = 3.6; dk.ngang90 = 0.15; dk.lucKeo = performance.now() + 1e9; };
  // Phép thử Phase 6: bước vào giữa sân trước của trụ sở.
  (window as any).__vaoSan = () => { const c = viTriCongTrinh.find((v) => v.mau === 'tru-so'); if (!c) return false; const q = truocCong(c, -6); denNoi(q.x, q.z); return true; };
  // Phép thử Phase 3 đợt 2: đứng trước cổng một công trình, nhìn thẳng vào nhà; `hoi = true` trả vị trí hiện tại so với tâm công trình.
  (window as any).__thuVaCham = (mau: string, cach: number, hoi = false) => {
    const c = viTriCongTrinh.find((v) => v.mau === mau && hinhCongTrinh[v.mau]);
    if (!c) return null;
    const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
    if (hoi) { const q = vl.viTri(); const doc = (q.x - c.x) * fx + (q.z - c.z) * fz; return { doc, sauNha: doc < -2 }; }
    const q = truocCong(c, cach);
    denNoi(q.x, q.z);
    // Camera đứng SAU người chơi (phía ngoài cổng): phím tiến = đi vào nhà.
    dk.xoay = Math.atan2(fx, fz);
    return true;
  };
  (window as any).__raDuong = () => {
    const du = dlDuong.duong.filter((x) => x.ten === 'Đường tỉnh 948').sort((a, b) => b.diem.length - a.diem.length)[0];
    if (!du) return null;
    const i = Math.floor(du.diem.length / 2);
    const [a, b] = [du.diem[i - 1], du.diem[i]];
    denNoi((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const h = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
    nv.rotation.y = h; dk.xoay = h;
    return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, rong: du.rong };
  };
  (window as any).__duong = () => ({
    rong948: dlDuong.duong.find((x) => x.ten === 'Đường tỉnh 948')?.rong ?? null,
    nhaTrenDuong: nhaMau.filter((n) => { const k = kichNha[n.mau]; return k ? gocNha(n, k).some(([x, z]) => matDuong.tren(x, z, 0)) : false; }).length,
  });
  (window as any).__banDoLon = () => ({ k: banDoLon.doPhong() });
  (window as any).__dk = dk;
  // U4 (23/10/2026): đo độ mượt xe NPC theo TỪNG khung (bài thử ghi bằng requestAnimationFrame).
  (window as any).__xeCo = () => xeCo.soDo().gan;
  (window as any).__duongGan = (x: number, z: number) => matDuong.gan(x, z);
  // Bot dò lỗi vật lý (đợt 9 Q3, tools/thu/rong-bien.mjs): điểm mẫu dọc đường thật, dịch tới + quay theo tuyến, trạng thái chân.
  (window as any).__q3 = {
    mau: (n: number) => {
      const ds = dlDuong.duong.filter((x) => x.diem.length > 3 && trongXa(ranh, x.diem[1][0], x.diem[1][1]));
      return Array.from({ length: n }, (_, k) => {
        const du = ds[Math.floor(((k + 0.5) * ds.length) / n)];
        const i = Math.max(1, Math.floor(du.diem.length / 2));
        const [a, b] = [du.diem[i - 1], du.diem[i]];
        return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, h: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), rong: du.rong, ten: du.ten ?? '' };
      });
    },
    // Cổng công trình có sân cao (bậc + dốc): đứng 4,5 m trước cổng, nhìn vào sân; `san` = độ cao mặt sân.
    cong: () => congTrinh.dat.filter((c) => KICH_CONG_TRINH[c.mau] && c.mau !== 'cong-chao').map((c) => {
      const k = KICH_CONG_TRINH[c.mau]!;
      const [fx, fz] = [-Math.sin(c.huong), -Math.cos(c.huong)];
      // Chân cầu thang thật (bậc chạy tới khi chạm đất) + 1,5 m.
      const kc = k.sau / 2 + dungBacCong({ x: c.x, z: c.z, huong: c.huong, sau: k.sau, rong: k.rong, ySan: c.y + 0.2 }, (x, z) => caoTai(d, x, z)).soBac * SAU_BAC + 1.5;
      return { x: c.x + fx * kc, z: c.z + fz * kc, h: c.huong + Math.PI, san: c.y + 0.2, ten: c.mau, giay: Math.max(4, (kc - k.sau / 2) / 3.5 + 1.5) };
    }),
    den: (x: number, z: number, h: number) => { denNoi(x, z); nv.rotation.y = h; dk.xoay = h; trangThaiXe = { ...trangThaiXe, huong: h, toc: 0 }; },
    xe: (ma: PhuongTien) => { goiXe = null; phuongTien = ma; menuXe.dongBo(); },
    trang: () => { const q = vl.viTri(); return { x: q.x, z: q.z, chan: vl.chan(), mat: caoMat(q.x, q.z), dat: caoTai(d, q.x, q.z), dung: vl.dangDungDat(), toc: trangThaiXe.toc, nvY: nv.position.y }; },
  };
  (window as any).__datHuongXe = (h: number) => { trangThaiXe = { ...trangThaiXe, huong: h, toc: 0 }; nv.rotation.y = h; };
  // Nhà mẫu gần (x, z) nhất: phép thử camera chống xuyên tường đứng cạnh một căn nhà thật.
  (window as any).__nhaGan = (x: number, z: number) => {
    let tot: { x: number; z: number; huong: number; rong: number; sau: number; goc: Array<[number, number]> } | null = null;
    let kc = Infinity;
    for (const n of nhaMau) {
      const k = kichNha[n.mau];
      const c = Math.hypot(n.x - x, n.z - z);
      if (k && c < kc) { kc = c; tot = { x: n.x, z: n.z, huong: n.huong, rong: k.rong, sau: k.sau, goc: gocNha(n, k) }; }
    }
    return tot;
  };
  (window as any).__venDuong = () => venDuong.soDo();
  (window as any).__viTriNv = () => { const q = vl.viTri(); return { x: q.x, z: q.z, huong: nv.rotation.y, chan: vl.chan(), dat: caoTai(d, q.x, q.z) }; };
  // Lối cho phép thử tự động và cho gỡ lỗi: dịch chuyển tới một tọa độ cảnh.
  (window as any).__den = (x: number, z: number) => denNoi(x, z);
  (window as any).__vl = { matDuoi: (x: number, z: number, tu: number) => vl.matDuoi(x, z, tu), camTai: (x: number, z: number) => vl.camTai(x, z, vl.chan()), tiaTuong: (o: THREE.Vector3Like, h: THREE.Vector3Like, xa: number) => vl.tiaTuong(o, h, xa), tia: (o: THREE.Vector3Like, h: THREE.Vector3Like, xa: number) => vl.tia(o, h, xa), chan: () => vl.chan(), dat: () => { const q = vl.viTri(); return caoTai(d, q.x, q.z); }, dungDat: () => vl.dangDungDat(), nhatKy,
    // Đợt 8 P2: đặt THẲNG (bỏ qua kẹp ranh / né nhà của denNoi) - chỉ để phép thử đứng ngoài xã như khi tự đi ra.
    datThang: (x: number, z: number) => { trongLanCuoi = { x, z }; vl.dichChuyen(x, caoTai(d, x, z), z); } };

  // Chờ mô hình nhân vật của cả hai giới (người chơi + người qua lại) rồi mới mở cảnh: không còn cảnh hình khối đổi sang người thật.
  giaiDoan = 'nhan-vat';
  if (boNv) await Promise.all([boNv.nap('nam'), boNv.nap('nu')]);
  // Mọi ô chọn đã có đủ lựa chọn: đổi sang ô chọn tự vẽ (quay theo vùng chơi trên điện thoại cầm dọc).
  nangCapMoiOChon(document, vung);
  batGiuManHinh();
  // G1 (22/10/2026): IM LẶNG - bỏ lời nhắc "Thêm vào Màn hình chính" trong trò chơi; nút "Cài như ứng dụng" ở trang giới thiệu (G2).
  // Chế độ an toàn / lớp studio hỏng: nói cho người chơi biết vì sao thiếu đồ vật (đã báo đội phát triển).
  if (anToan) window.setTimeout(() => bao(t('Chế độ an toàn: tạm ẩn các thay đổi mới của bản đồ do gặp lỗi. Đội phát triển đã được báo.')), 1500);
  else if (lopHong.length) window.setTimeout(() => bao(t('Một vài lớp bản đồ chưa hiển thị được và đã được báo cho đội phát triển.')), 1500);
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
    void import('./bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: trangBm, phienBan: __PHIEN_BAN__, nguon: m.nguonCongKhai(trangBm), maSan: tvTai.ma, khiManDen, guiTinHieu: true }))
      .then((b) => { thuyVan = b.thuyVan; }).catch(() => undefined);
  }, 1200);
  try { sessionStorage.removeItem(KHOA_DA_THU_AN_TOAN); } catch { /* riêng tư */ }
  requestAnimationFrame(vong);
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
      canh.add(v.diaHinh);
      soVanh = v.diaHinh.children.length;
    }).catch((e) => baoLop('vanh-dai', e));
  }, 3000);
  (window as any).__vanh = () => soVanh;
  // ---- CHƠI NHÚNG (P4): nhận điểm thả từ khung bản đồ (CÙNG NGUỒN), nút "Về bản đồ" trả vị trí + hướng về khung cha.
  if (nhungChoi) {
    if (thoiTiet.dang() !== 'quang') thoiTiet.dat('quang' as ThoiTiet);
    const guiCha = (o: object) => { if (window.parent !== window) window.parent.postMessage(goiChoi(o), window.location.origin); };
    const nutVe = document.createElement('button');
    nutVe.type = 'button'; nutVe.id = 've-ban-do'; nutVe.className = 'nut-ve-ban-do'; nutVe.textContent = t('Về bản đồ');
    nutVe.setAttribute('aria-label', t('Về bản đồ (thoát chế độ chơi)'));
    nutVe.addEventListener('click', () => { const q = vl.viTri(); guiCha({ su: 'veBanDo', x: q.x, z: q.z, huong: dk.xoay }); });
    vung.append(nutVe);
    /** Đứng được: trong xã, không phải mặt nước, không quá dốc, không trên mái / trong nhà (mặt trên cùng sát mặt đất). */
    const dungDuoc = (x: number, z: number) => trongVungChoi(ranh, x, z) && nuoc.mucTai(x, z) === null && docTai(d, x, z) < 0.55
      && vl.matDuoi(x, z, caoTai(d, x, z) + 80) < caoMat(x, z) + 0.8;
    window.addEventListener('message', (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const l = docLenhChoi(e.data);
      if (!l || l.lenh !== 'vaoDiem') return;
      const q = diemThaAnToan(l.x, l.z, dungDuoc, 3, 400) ?? { x: l.x, z: l.z };
      denNoi(q.x, q.z);
      if (l.huong !== undefined) { nv.rotation.y = l.huong; dk.xoay = l.huong + Math.PI; }
      const v = vl.viTri();
      guiCha({ su: 'daVao', x: v.x, z: v.z });
      (window as any).__daVao = { x: v.x, z: v.z, yeuCau: [l.x, l.z] };
    });
    guiCha({ su: 'sanSang' });
  }
  // Bộ đệm ngoại tuyến (mục 10.1): chỉ ở bản phát hành - ở máy dev nó giữ lại mô-đun cũ của Vite.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* không có cũng chạy */ });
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
