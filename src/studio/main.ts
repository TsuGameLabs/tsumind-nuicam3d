/**
 * WORLD EDITOR (đợt 6 - viết lại theo cách làm của iD / RapiD / JOSM trong video tham khảo của người dùng - ngoài repo).
 *   Thanh trên: công cụ Chọn / Điểm / Đường / Vùng / Nhà / Mô hình / Địa hình, Hoàn tác, Làm lại, Xuất bản (số thay đổi).
 *   Bảng trái: tìm kiếm + "Sửa đối tượng" theo loại (trường thuộc tính, đo đạc, xem dạng văn bản) hoặc tùy chọn của công cụ đang vẽ.
 *   Bản đồ: kéo trái dời, phải xoay, cuộn phóng theo con trỏ (`khung-nhin.ts`); 2D / 3D / Mặt đất; bản đồ nhỏ, thước, tọa độ.
 *   Bảng phải: Nền, Lớp dữ liệu, Vấn đề (bộ kiểm `loi/kiem-the-gioi.ts`), Thay đổi (so với bản đang phát hành), Phím tắt, Khác.
 * Bản nháp DỰA TRÊN bản đang phát hành (`trinh-sua.ts` - soSanhGoi); xuất bản gửi kèm mã gói gốc để Worker chặn ghi đè (409).
 * Trạng thái = danh sách `ThaoTac` bất biến + lịch sử hoàn tác; mọi thứ vẽ ra màn hình suy ra từ danh sách đó.
 */
import type { DuLieuLuocDo } from '../loi/luoc-do-form';
import { NHAN_PHAN_CACH, THONG_SO_PC, type KieuPhanCach, type PhanCach } from '../loi/dai-phan-cach';
import { NHAN_GACH, NHAN_VACH_TIM, VACH_MAC_DINH, type DoanGach, type KieuGach, type VachKe } from '../loi/vach-gach';
import { catmullRom, doDocTuyen, dungHaTang, NHAN_HT, THONG_SO_HT, type KieuHt } from '../loi/ha-tang-tuyen';
import { MAC_DINH_HH, NHAN_HH, type KieuHh } from '../loi/hu-hong';
import { NHAN_BIEN, type CotDoc, type KieuBien } from '../loi/bien-bao';
import { MAT_NEN_THI_CONG, NHAN_MAT_DUONG, TOC_MIN_CAP, chuyenDuongDat } from '../loi/loai-mat';
import { KIEU_TRANG_THAI, demTrangThai, phanTrangThai } from '../loi/trang-thai-op';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../loi/dia-hinh';
import { apSuaDat, diTruPatch, type SuaDat, maDuong, maNha, RONG_MAC_DINH, type CapDuong, type KieuVung, type SuaDuong, type ThaoTac } from '../loi/the-gioi-patch';
import { dungCanh, dungDiaHinh, napAnhVeTinh } from '../the-gioi/canh';
import { dungDuong, dungNha, type Duong, type Nha } from '../the-gioi/duong-nha';
import { banSaoMau, datNgoai, khoiTao, lay, tiLeNgoai } from '../tai-nguyen/quan-ly';
import { taoThuVien } from './thu-vien';
import { khoiBanThe } from './ban-the';
import { dungRibbon } from './ribbon';
import type { HanhDongRibbon, KhiNgu, LenhSua, LenhTP } from './ribbon-ds';
import { taoHangCho, taoTuLuu } from './luu-tu-dong';
import { ngoaiPhamVi, soSanhPhienBan } from '../loi/phien-ban';
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import * as DB from '../loi/dan-bong';
import * as GT from '../loi/gan-toa';
import { KICH_CONG_TRINH } from '../loi/cong-trinh';
import { chuViCoLo, demVung, dienTichChong, dienTichCoLo, diemTuCat, NHAN_PHEP, phepVung, tachVung, type PhepVung } from '../loi/vung-hinh';
import { dinhDai, dinhDienTich, doDiem, tietDien } from '../loi/do-dac';
import { gomCum } from '../loi/gom-cum';
import { dungLopRai } from '../the-gioi/rai';
import { docTai } from '../loi/dia-hinh';
import { dungLopCongTrinhTs } from '../the-gioi/cong-trinh-ts';
import { dungLopSonDat } from '../the-gioi/son-dat';
import { NHAN_LOP_DAT } from '../loi/son-dat';
import { NHAN_CO, NHAN_FALLOFF, apLuoiNhap, docAsc, docDauPng, boLocPng, docRaw16, dongGoiPng, hangPng16, maHoaLuoi, worldFile, type Falloff, type KieuCo } from '../loi/co-dia-hinh';
import type { LopDat } from '../loi/the-gioi-patch';
import { dungCongTrinhTs, KIEU_MAI, KIEU_THANG, mauNha, type CongTrinhTs } from '../loi/dung-cong-trinh';
import { anhXemTruoc } from './anh-xem';
import { chuanBiDuong, taoChiMucDuong } from '../loi/mat-duong';
import { kiemDeXuat } from '../loi/vung-the-gioi';
import { chuToaDo, docToaDo, sangCanh, sangLonLat } from '../loi/toa-do';
import { trongVungChoi, type RanhGioi } from '../loi/ranh-gioi';
import { chieuDai, chieuLenDoan, chuVi, dienTich, kiemTheGioi, tamDaGiac, trongDaGiac, vuongGoc, type Diem, type VanDe } from '../loi/kiem-the-gioi';
import { type LoaiBam, batDiem, dichHinh, donGian, duongSongSong, huongDo, lamMuot, noiDuong, xoayHinh, type KetQuaBam } from '../loi/hinh-hoc-duong';
import { chenDinh } from '../loi/the-gioi-patch';
import { matCatCua } from '../loi/mat-duong';
import { tuMayChu } from '../loi/dia-danh-may-chu';
import { trongXa } from '../loi/ranh-gioi';
import { chuLoiVung, kiemVungSua } from '../loi/vung-sua';
import { taoKhuonVien, type KhuonVien } from './khuon-vien';
import * as TS from './trinh-sua';
import { hoi, nut, oChon, oChu, oSo, oTich, tao, taiVe } from './dom';
import { doDaiDep, metMoiDiemAnh, taoKhungNhin } from '../ban-do/khung-nhin';
import { chuoiNhiPhan, lonNhat, nhoNhat, noiVao } from '../loi/mang';
import { api, kho, MAU_DD, MAU_VUNG, NHAN_CAP, NHAN_CAP_CHON, NHAN_MAT, NHAN_MAT_NEN, NHAN_VUNG, type Chon, type CongCu, type DiaDanhMay, type DongGuiDuyet, type DonViMay, type DuongHien, type KetQuaApi, type MatCatGt, type NhaHien, type VachGachGt } from './chung';
import type { NguCanh } from './ngu-canh';
import { khoiChoDuyet } from './cho-duyet';
import { khoiLopPhu } from './lop-phu';
import { khoiVanhDaiStudio } from './vanh-dai-studio';
import { khoiLopTrangThai } from './lop-trang-thai';
import { khoiMoHinhDat } from './mo-hinh-dat';
import { khoiGhim } from './ghim';
import { khoiOutliner } from './outliner';
import { khoiApThaoTac } from './ap-thao-tac';
import { khoiChonDoiTuong } from './chon-doi-tuong';
import { khoiTuLuu } from './tu-luu';
import { khoiChieuTia } from './chieu-tia';
import { khoiThuVienBang } from './thu-vien-bang';
import { khoiCongCuVe } from './cong-cu-ve';
import { khoiDiaDanhApi } from './dia-danh-api';
import { khoiNpcWe } from './npc-we';
import { khoiConTro } from './con-tro';
import { khoiChonKhung } from './chon-khung';
import { khoiTayCam } from './tay-cam';
import { khoiNetCo } from './net-co';
import { khoiBangTrai } from './bang-trai';
import { khoiKhoiDuong } from './khoi-duong';
import { khoiKeoMoHinh } from './keo-mo-hinh';
import { khoiTuongTac } from './tuong-tac';
import { khoiGanToa } from './gan-toa';
import { khoiThanhPhan } from './thanh-phan';
import { khoiBangPhai } from './bang-phai';
import { khoiHoanTacTim } from './hoan-tac-tim';
import { khoiBanDoNho } from './ban-do-nho';
import { khoiDanBong } from './dan-bong';
import { khoiNhapSoDong } from './nhap-so-dong';
import { khoiBanPhim } from './ban-phim';
import { khoiXuatBan } from './xuat-ban';
import { khoiBoCuc } from './bo-cuc';
import { khoiDung3d } from './dung-3d';
import { laCheDoDat, type CheDoDat } from '../loi/dung-3d-studio';
import type { Ho } from '../loi/nuoc';
import { apChuDeDaLuu, ganNutChuDe } from '../chung/chu-de';
import type { VatLieuMb } from '../loi/mat-bang';
import type { VatLieuThang } from '../loi/cau-thang';
import type { KieuNm, SanNm, VlCot } from '../loi/nen-mong';
import type { KieuCo as KieuCoRai } from '../loi/co-rai';
import type { ChuVk, GocODo, KieuVk, MauVk, MuiTenVk, NetVk } from '../loi/vach-ke-mat';

// X1: chủ đề Sáng / Tối đã nhớ - đặt TRƯỚC khi dựng giao diện (giảm nháy màu).
apChuDeDaLuu();
const nutChuDe = document.querySelector<HTMLButtonElement>('#nut-chu-de');
if (nutChuDe) ganNutChuDe(nutChuDe);
declare const __PHIEN_BAN__: string;

const khoiDong = async (): Promise<void> => {
  // Phase T1: ngữ cảnh cho các module tách ra (xem ngu-canh.ts).
  let keoMH: ReturnType<typeof khoiKeoMoHinh> | null = null;
  const nc: NguCanh = {
    get quyen() { return quyen; },
    get ds() { return ds; }, set ds(v) { ds = v; },
    get gocHt() { return gocHt; }, set gocHt(v) { gocHt = v; },
    get napGuiDuyet() { return napGuiDuyet; },
    get veTrangThai() { return veTrangThai; },
    get bao() { return bao; },
    get vanDe() { return vanDe; }, set vanDe(v) { vanDe = v; },
    get bangPhai() { return bangPhai; }, set bangPhai(v) { bangPhai = v; },
    get veBangPhai() { return veBangPhai; }, set veBangPhai(v) { veBangPhai = v; },
    get capNhatDem() { return capNhatDem; },
    get hangCho() { return hangCho; },
    get kn() { return kn; },
    get may() { return may; },
    get dk() { return dk; },
    get nhomVe() { return nhomVe; },
    get huy() { return huy; },
    get veDo() { return veDo; },
    get chon() { return chon; }, set chon(v) { chon = v; },
    get datGizmo() { return datGizmo; },
    get batLuoi() { return batLuoi; }, set batLuoi(v) { batLuoi = v; },
    get doiBatLuoi() { return doiBatLuoi; },
    get cc() { return cc; }, set cc(v) { cc = v; },
    get dangVe() { return dangVe; }, set dangVe(v) { dangVe = v; },
    get tuyChon() { return tuyChon; },
    get dangVeBat() { return dangVeBat; }, set dangVeBat(v) { dangVeBat = v; },
    get diemDo() { return diemDo; }, set diemDo(v) { diemDo = v; },
    get diChuyen() { return diChuyen; }, set diChuyen(v) { diChuyen = v; },
    get datDan() { return datDan; }, set datDan(v) { datDan = v; },
    get layDiem() { return layDiem; }, set layDiem(v) { layDiem = v; },
    get kv() { return kv; }, set kv(v) { kv = v; },
    get cheDoTP() { return cheDoTP; }, set cheDoTP(v) { cheDoTP = v; },
    get tpDinh() { return tpDinh; }, set tpDinh(v) { tpDinh = v; },
    get tpCanh() { return tpCanh; }, set tpCanh(v) { tpCanh = v; },
    get opCua() { return opCua; },
    get hinhChon() { return hinhChon; },
    get coTP() { return coTP; },
    get tpBat() { return tpBat; },
    get veChon() { return veChon; },
    get veDangVe() { return veDangVe; },
    get veBangTrai() { return veBangTrai; }, set veBangTrai(v) { veBangTrai = v; },
    get apLenh() { return apLenh; },
    get viTriCua() { return viTriCua; },
    get datChon() { return datChon; },
    get capNhatGoiY() { return capNhatGoiY; },
    get huyVe() { return huyVe; },
    get datCongCu() { return datCongCu; },
    get xongVe() { return xongVe; },
    get capNhatCheDo() { return capNhatCheDo; },
    get idDangChon() { return idDangChon; },
    get chonNhieu() { return chonNhieu; },
    get thoiLayDiem() { return thoiLayDiem; },
    get ganCho() { return ganCho; }, set ganCho(v) { ganCho = v; },
    get thoiGan() { return thoiGan; },
    get datTP() { return datTP; },
    get xoaTP() { return xoaTP; },
    get vuongGocChon() { return vuongGocChon; },
    get xoaDoanChon() { return xoaDoanChon; },
    get xoaDinhChon() { return xoaDinhChon; },
    get moBangPhai() { return moBangPhai; },
    get hop() { return hop; },
    get moXuatBan() { return moXuatBan; },
    get hoanTac() { return hoanTac; },
    get lamLai() { return lamLai; },
    get oTim() { return oTim; },
    get batDauDiChuyen() { return batDauDiChuyen; },
    get saoChep() { return saoChep; },
    get veBong() { return veBong; },
    get goiYDan() { return goiYDan; },
    get thoatDatDan() { return thoatDatDan; },
    get dan() { return dan; },
    get cao() { return cao; },
    get khung() { return khung; },
    get canh() { return canh; },
    get diaHinh() { return diaHinh; }, set diaHinh(v) { diaHinh = v; },
    get vanhStudio() { return vanhStudio; }, set vanhStudio(v) { vanhStudio = v; },
    get duongHien() { return duongHien; }, set duongHien(v) { duongHien = v; },
    get nhaHien() { return nhaHien; }, set nhaHien(v) { nhaHien = v; },
    get nhaLuoi() { return nhaLuoi; }, set nhaLuoi(v) { nhaLuoi = v; },
    get conTro() { return conTro; }, set conTro(v) { conTro = v; },
    get khoPhien() { return khoPhien; },
    get banSao() { return banSao; }, set banSao(v) { banSao = v; },
    get gocSao() { return gocSao; }, set gocSao(v) { gocSao = v; },
    get troTrenKhung() { return troTrenKhung; }, set troTrenKhung(v) { troTrenKhung = v; },
    get chonThem() { return chonThem; }, set chonThem(v) { chonThem = v; },
    get goiY() { return goiY; },
    get tia() { return tia; },
    get ndc() { return ndc; },
    get bam() { return bam; },
    get suKienCuoi() { return suKienCuoi; }, set suKienCuoi(v) { suKienCuoi = v; },
    get mt() { return mt; },
    get anh() { return anh; },
    get ranh() { return ranh; },
    get gocUtm() { return gocUtm; },
    get lichSu() { return lichSu; },
    get diaDanh() { return diaDanh; }, set diaDanh(v) { diaDanh = v; },
    get donVi() { return donVi; }, set donVi(v) { donVi = v; },
    get apDs() { return apDs; },
    get mf() { return mf; },
    get ve() { return ve; },
    get gioXem() { return gioXem; }, set gioXem(v) { gioXem = v; },
    get apGio() { return apGio; },
    get vaiTro() { return vaiTro; },
    get banPhat() { return banPhat; },
    get dsGuiDuyet() { return dsGuiDuyet; }, set dsGuiDuyet(v) { dsGuiDuyet = v; },
    get nen() { return nen; }, set nen(v) { nen = v; },
    get doDam() { return doDam; }, set doDam(v) { doDam = v; },
    get doSang() { return doSang; }, set doSang(v) { doSang = v; },
    get apDoSang() { return apDoSang; },
    get dungLaiDat() { return dungLaiDat; },
    get lop() { return lop; },
    get luoiDuong() { return luoiDuong; }, set luoiDuong(v) { luoiDuong = v; },
    get chiMuc() { return chiMuc; }, set chiMuc(v) { chiMuc = v; },
    get nhomVung() { return nhomVung; },
    get nhomThem() { return nhomThem; },
    get nhomHt() { return nhomHt; },
    get nhomCtts() { return nhomCtts; },
    get nhomRai() { return nhomRai; },
    get luocDo() { return luocDo; }, set luocDo(v) { luocDo = v; },
    get anDT() { return anDT; },
    get khoaDT() { return khoaDT; },
    get anLoai() { return anLoai; },
    get luuBo() { return luuBo; },
    get napBanPhat() { return napBanPhat; },
    get bayToiVanDe() { return bayToiVanDe; },
    get khoaLop() { return khoaLop; },
    get apLop() { return apLop; },
    get ribbon() { return ribbon; },
    get loaiBam() { return loaiBam; },
    get luuLoaiBam() { return luuLoaiBam; },
    get locCay() { return locCay; }, set locCay(v) { locCay = v; },
    get timCay() { return timCay; }, set timCay(v) { timCay = v; },
    get tenOp() { return tenOp; },
    get PHIM_DOI() { return PHIM_DOI; },
    get phimRieng() { return phimRieng; },
    get luuPhim() { return luuPhim; },
    get nhapXuat() { return nhapXuat; }, set nhapXuat(v) { nhapXuat = v; },
    get dlHo() { return dlHo; },
    get net() { return net; },
    get xemTang() { return xemTang; },
    get canhBaoCtts() { return canhBaoCtts; }, set canhBaoCtts(v) { canhBaoCtts = v; },
    get vienCtts() { return vienCtts; }, set vienCtts(v) { vienCtts = v; },
    get veCtts() { return veCtts; },
    get gizmo() { return gizmo; },
    get bamMat() { return bamMat; }, set bamMat(v) { bamMat = v; },
    get napGhim() { return napGhim; },
    get dinhChon() { return dinhChon; }, set dinhChon(v) { dinhChon = v; },
    get khepDo() { return khepDo; }, set khepDo(v) { khepDo = v; },
    get doanChon() { return doanChon; }, set doanChon(v) { doanChon = v; },
    get khepChon() { return khepChon; },
    get dinhTP() { return dinhTP; },
    get laTuyen() { return laTuyen; },
    get thongTinTuyen() { return thongTinTuyen; },
    get docToiDa() { return docToiDa; },
    get thuVien() { return thuVien; },
    get doDac() { return doDac; },
    get xemVanBan() { return xemVanBan; },
    get nutChung() { return nutChung; },
    get khoiTocDo() { return khoiTocDo; },
    get nhapSo() { return nhapSo; },
    get khoiHeightmap() { return khoiHeightmap; },
    get khoiThaNuoc() { return khoiThaNuoc; },
    get nutSanNen() { return nutSanNen; },
    get khoiCotDoc() { return khoiCotDoc; },
    get khoiVachGach() { return khoiVachGach; },
    get khoiDatBien() { return khoiDatBien; },
    get khoiMatCat() { return khoiMatCat; },
    get khoiSongSong() { return khoiSongSong; },
    get khoiCongCu() { return khoiCongCu; },
    get batDauLayDiem() { return batDauLayDiem; },
    get khoiToaGhim() { return khoiToaGhim; },
    get khoiMat() { return khoiMat; },
    get latChon() { return latChon; },
    get khoiLatCoGian() { return khoiLatCoGian; },
    get moKhoi() { return moKhoi; },
    // ST1 (c): viền + kéo mô hình (gán sau - getter an toàn khi gọi sớm).
    get veVien() { return () => keoMH?.veVien(); },
    get huyKeoMH() { return () => (keoMH?.huy() ?? false) || huyTayCam(); },
    get dangKeoMH() { return () => (keoMH?.dangKeo() ?? false) || gizmo.dragging; },
    get vatThe() { return vatThe; },
    get veThem() { return veThem; },
    get gocXoayDiem() { return gocXoayDiem; }, set gocXoayDiem(v) { gocXoayDiem = v; },
    get doiViTriGhim() { return doiViTriGhim; },
    get npcWe() { return npcWe; },
    get apBienDoi() { return apBienDoi; },
    get bienDoiTP() { return bienDoiTP; },
    get d() { return d; },
    get khoiDonViToa() { return khoiDonViToa; },
    get veGhim() { return veGhim; },
    get diemDat() { return diemDat; },
    get kcManHinhDoan() { return kcManHinhDoan; },
    get trungDinh() { return trungDinh; },
    get nhat() { return nhat; },
    get batCuoi() { return batCuoi; }, set batCuoi(v) { batCuoi = v; },
    get veBat() { return veBat; },
    get taoRai() { return taoRai; },
    get xuong() { return xuong; }, set xuong(v) { xuong = v; },
    get keo() { return keo; }, set keo(v) { keo = v; },
    get dichNhom() { return dichNhom; },
    get bamBanDo() { return bamBanDo; },
    get tamTP() { return tamTP; }, set tamTP(v) { tamTP = v; },
    get gizmoTP() { return gizmoTP; },
    get datViTriGizmoTP() { return datViTriGizmoTP; }, set datViTriGizmoTP(v) { datViTriGizmoTP = v; },
    get raManHinh() { return raManHinh; },
    get lechLuoi() { return lechLuoi; },
    get nhomGhim() { return nhomGhim; },
    get nhomCum() { return nhomCum; },
    get moDangChon() { return moDangChon; }, set moDangChon(v) { moDangChon = v; },
    get veDaGiac() { return veDaGiac; },
    get gan() { return gan; },
    get trungGhim() { return trungGhim; },
    get moFormDiaDanhMoi() { return moFormDiaDanhMoi; },
    get xongLayDiem() { return xongLayDiem; },
    get xongGan() { return xongGan; },
    get diemTro() { return diemTro; },
    get datBanDan() { return datBanDan; },
    get nhomBong() { return nhomBong; },
    get nhomNet() { return nhomNet; },
    get nhomRanh() { return nhomRanh; },
    get veLuoi() { return veLuoi; },
    get veHaTang() { return veHaTang; },
    get lenhTP() { return lenhTP; },
    get suaRibbon() { return suaRibbon; },
    get vaoDatDan() { return vaoDatDan; },
    get ghimViTri() { return ghimViTri; },
    get ghimGom() { return ghimGom; },
    get phamVi() { return phamVi; },
    get nhanLcStudio() { return nhanLcStudio; }, set nhanLcStudio(v) { nhanLcStudio = v; },
    get gomGhim() { return gomGhim; },
    get khoaMemCua() { return khoaMemCua; }, set khoaMemCua(v) { khoaMemCua = v; },
    get baoHienDien() { return baoHienDien; }, set baoHienDien(v) { baoHienDien = v; },
    get phimGiu() { return phimGiu; },
    get veThuoc() { return veThuoc; },
    get veBdn() { return veBdn; },
    get instTheo() { return instTheo; },
    get dlDuong() { return dlDuong; },
    get dlNha() { return dlNha; },
    get daChuyenDat() { return daChuyenDat; },
    get veDat() { return veDat; },
    get maGoc() { return maGoc; },
    get maNhaGoc() { return maNhaGoc; },
    get tinhHien() { return tinhHien; },
    get duongVuaDoi() { return duongVuaDoi; }, set duongVuaDoi(v) { duongVuaDoi = v; },
    get veDuong() { return veDuong; },
    get veNha() { return veNha; },
    get veVung() { return veVung; },
    get veNetDat() { return veNetDat; },
    get veRai() { return veRai; },
    get veSon() { return veSon; },
    get veBienBao() { return veBienBao; },
    get khungTheo() { return khungTheo; },
    get datKhuonVien() { return datKhuonVien; },
    get nhomChon() { return nhomChon; },
    get MAU_HT() { return MAU_HT; },
    get choCuaToi() { return choCuaToi; }, set choCuaToi(v) { choCuaToi = v; },
    get caoVanh() { return caoVanh; }, set caoVanh(v) { caoVanh = v; },
    get caoGoc() { return caoGoc; },
    get khoaDat() { return khoaDat; }, set khoaDat(v) { khoaDat = v; },
    get khoaDuong() { return khoaDuong; }, set khoaDuong(v) { khoaDuong = v; },
    get hoNuoc() { return hoNuoc; }, set hoNuoc(v) { hoNuoc = v; },
    get dung3d() { return dung3d; },
    get banThe() { return banThe; },
    get cheDoDat() { return cheDoDat; }, set cheDoDat(v) { cheDoDat = v; },
    get yDatMoi() { return yDatMoi; },
    get toi() { return toi; },
    // @nc-ket-thuc
  };
  const [mt, bin, dlDuong, dlNha, anh, mf, ranh] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    fetch('/data/duong.json').then((r) => r.json() as Promise<{ duong: Duong[] }>),
    fetch('/data/nha.json').then((r) => r.json() as Promise<{ nha: Nha[] }>),
    napAnhVeTinh('/data/ve-tinh.webp'),
    fetch('/models/manifest.json').then((r) => r.json() as Promise<{ tep: Record<string, { tamGiac: number }> }>),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>).catch(() => null),
  ]);
  // Đợt 9 Q11 (TER-09): hồ OSM - viền xanh, chọn được để chỉnh mực nước (thao tác `sua-ho`).
  const dlHo = await fetch('/data/nuoc.json').then((r) => r.json() as Promise<{ ho: Array<{ osm: number; ten: string | null; dienTich: number; muc: number; tam: [number, number]; vong: Array<[number, number]> }> }>).catch(() => ({ ho: [] }));
  const d = taoDiaHinh(mt, new Int16Array(bin));
  // Kế hoạch R4: ngoài hộp lõi lấy độ cao VÀNH ĐAI (khi đã nạp) - đặt / sửa ngoài xã bám đúng mặt đất vành.
  let caoVanh: ((x: number, z: number) => number) | null = null;
  const xLoi1 = mt.x0 + (mt.cot - 1) * mt.buoc; const zLoi1 = mt.z0 + (mt.hang - 1) * mt.buoc;
  const cao = (x: number, z: number) => (caoVanh && (x < mt.x0 || x > xLoi1 || z < mt.z0 || z > zLoi1) ? caoVanh(x, z) : caoTai(d, x, z));
  const gocUtm = mt.gocUtm;
  const khung = hoi('#khung');
  const kn = taoKhungNhin(khung, cao, { x: -1900, z: -1580 });
  const { ve, may, dk } = kn;
  await khoiTao(ve);
  const { canh, matTroi, moiTruong } = dungCanh();
  canh.fog = null;
  let gioXem = 10;
  const apGio = () => {
    // Mặt trời đi từ đông (6 giờ) qua đỉnh (12 giờ) sang tây (18 giờ); sáng sớm / chiều tà ngả cam, đêm (< 5,5 / > 18,5) tối xanh.
    const a = ((gioXem - 6) / 12) * Math.PI; const cao2 = Math.sin(a);
    matTroi.position.set(Math.cos(a) * 4000, Math.max(200, cao2 * 5000), 1500);
    const am = Math.max(0, Math.min(1, cao2 * 1.6));
    matTroi.intensity = 0.25 + 1.4 * am; moiTruong.intensity = 0.35 + 0.8 * am;
    matTroi.color.setHSL(0.09 + 0.04 * am, 0.9 - 0.5 * am, 0.6 + 0.2 * am);
    const troi = new THREE.Color().setHSL(0.58, 0.55, 0.2 + 0.55 * am).lerp(new THREE.Color('#f59e0b'), (1 - am) * 0.25 * (cao2 > 0 ? 1 : 0));
    canh.background = troi; if (canh.fog) canh.fog.color.copy(troi);
  };

  // ================================================================ máy chủ: vai trò + bản đang phát hành
  const toi = await api<{ email: string; vaiTro: string[]; phamVi?: Array<[number, number]> | null }>('/api/studio/toi');
  const phamVi = toi.data?.phamVi ?? null;
  const vaiTro = toi.data?.vaiTro ?? [];
  const quyen = { sua: vaiTro.includes('quan-tri') || vaiTro.includes('bien-tap'), xuatBan: vaiTro.includes('quan-tri') || vaiTro.includes('xuat-ban'), coMay: toi.ok };
  const phatHanh = await api<{ bam: string; patch: unknown }>('/api/the-gioi');
  const banPhat = phatHanh.ok && phatHanh.data
    ? { bam: phatHanh.data.bam as string | null, ds: Object.values(diTruPatch(phatHanh.data.patch)?.patch.o ?? {}).flat() }
    : phatHanh.status === 404 ? { bam: null as string | null, ds: [] as ThaoTac[] } : null;
  let goc = TS.docGoc(kho);
  let ds: ThaoTac[] = TS.docNhap(kho);
  const coNhap = (() => { try { return kho?.getItem(TS.KHOA_NHAP) != null; } catch { return false; } })();
  if (!goc && banPhat) {
    // Lần đầu ở máy này (hoặc nháp từ trước đợt 6): gốc = bản đang phát hành; chưa có nháp thì nháp bắt đầu TỪ bản đó.
    goc = { bam: banPhat.bam, ds: banPhat.ds };
    TS.luuGoc(kho, goc.bam, goc.ds);
    if (!coNhap) { ds = [...banPhat.ds]; TS.luuNhap(kho, ds); }
  }
  let gocHt: { bam: string | null; ds: ThaoTac[] } = goc ?? { bam: null, ds: [] };
  // Đợt 9 Q10 (Z7): đường vẽ cũ cấp "Đường đất" TỰ CHUYỂN thành Đường xã + Đường đất cứng (giữ bề rộng); bảng Vấn đề liệt kê để rà.
  const daChuyenDat = new Set<string>();
  { const c = chuyenDuongDat(ds); if (c.doi.length) { ds = c.ds; for (const id of c.doi) daChuyenDat.add(id); TS.luuNhap(kho, ds); } }
  // Đợt 9 Q9: lịch sử 200 bước (trước: 100).
  const lichSu = new TS.LichSu<ThaoTac[]>(ds, 200);
  let dsGuiDuyet: DongGuiDuyet[] = [];
  let choCuaToi: ThaoTac[] = [];
  const { napGuiDuyet } = await khoiChoDuyet(nc);

  // ================================================================ địa hình + lớp nền
  const caoGoc = d.cao.slice();
  let nen: 've-tinh' | 'dia-hinh' | 'xam' | 'ban-do' = 've-tinh';
  /** Đợt 9 Q17 (TER-10): độ đậm ảnh vệ tinh (trộn với xám), nền "Bản đồ" vẽ từ dữ liệu đường / nhà / nước / ranh giới của xã. */
  let doDam = 1;
  let doSang = 1;
  let diaHinh = dungDiaHinh(d, anh);
  canh.add(diaHinh);
  const apDoSang = () => diaHinh.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m?.color) m.color.setScalar(nen === 'xam' ? 0.5 * doSang : doSang); });
  let banDoNenTx: THREE.Texture | null = null;
  const banDoNen = (): THREE.Texture => {
    if (banDoNenTx) return banDoNenTx;
    const W = 4096; const H = Math.round((W * (d.hang - 1)) / (d.cot - 1));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
    const sx = (x: number) => ((x - d.x0) / ((d.cot - 1) * d.buoc)) * W; const sz = (z: number) => ((z - d.z0) / ((d.hang - 1) * d.buoc)) * H; const k = W / ((d.cot - 1) * d.buoc);
    g.fillStyle = '#eef0e6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#9cc7e4'; for (const h of dlHo.ho) { g.beginPath(); h.vong.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.closePath(); g.fill(); }
    g.fillStyle = '#d6c7b8'; g.strokeStyle = '#a8968a'; g.lineWidth = 1; for (const n of dlNha.nha) { g.beginPath(); n.vong.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.closePath(); g.fill(); g.stroke(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [mau, them] of [['#8d8d8d', 1.6], ['#ffffff', 0]] as const) for (const r of dlDuong.duong) { g.strokeStyle = mau === '#ffffff' && r.rong >= 7 ? '#fde68a' : mau; g.lineWidth = Math.max(1.5, r.rong * k + them * 2); g.beginPath(); r.diem.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.stroke(); }
    if (ranh) { g.strokeStyle = '#b91c1c'; g.setLineDash([12, 8]); g.lineWidth = 3; for (const v of ranh.vong) { g.beginPath(); v.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sz(z)) : g.moveTo(sx(x), sz(z)))); g.closePath(); g.stroke(); } g.setLineDash([]); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    banDoNenTx = t; return t;
  };
  const anhMo = (): THREE.Texture => {
    const img = anh!.image as CanvasImageSource & { width: number; height: number };
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d')!;
    g.fillStyle = '#9ca3af'; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = doDam; g.drawImage(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.flipY = anh!.flipY;
    return t;
  };
  const dungLaiDat = () => {
    canh.remove(diaHinh); diaHinh.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    diaHinh = dungDiaHinh(d, nen === 'dia-hinh' ? null : nen === 'ban-do' ? banDoNen() : doDam < 1 && anh ? anhMo() : anh);
    if (nen === 'xam') diaHinh.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m) m.map = null; });
    canh.add(diaHinh); apDoSang();
  };
  // Vành đai (R4): khai ở main - module vanh-dai-studio gán, áp thao tác / vẽ đọc.
  let vanhStudio: import('../ban-do/vanh-dai').VanhDai | null = null;
  let nhanLcStudio: import('../ban-do/vanh-dai').NhanLanCan | null = null;
  let khoaDat = '';
  let hoNuoc: Ho[] = [];
  let khoaDuong = '';
  const { veDat } = khoiVanhDaiStudio(nc);

  // ================================================================ đối tượng hiện (sinh + vẽ mới), có mã để chọn
  let duongHien: DuongHien[] = [];
  let nhaHien: NhaHien[] = [];
  const maGoc = new Map<Duong, string>(dlDuong.duong.map((x) => [x, maDuong(x)]));
  const maNhaGoc = new Map<Nha, string>(dlNha.nha.map((x) => [x, maNha(x)]));
  const tinhHien = () => {
    const an = new Set(ds.filter((t) => t.loai === 'an').map((t) => t.id));
    const suaD = new Map<string, SuaDuong>(); const suaN = new Map<string, number>();
    const moiD = new Map<string, Extract<ThaoTac, { loai: 'them-duong' }>>(); const moiN = new Map<string, Extract<ThaoTac, { loai: 'them-nha' }>>();
    const chen = new Map<string, Array<[number, number]>>();
    for (const t of ds) {
      if (t.loai === 'sua-duong') suaD.set(t.id, { ...suaD.get(t.id), ...t.gt });
      else if (t.loai === 'sua-nha' && t.gt.cao) suaN.set(t.id, t.gt.cao);
      else if (t.loai === 'them-duong') moiD.set(t.id, t);
      else if (t.loai === 'them-nha') moiN.set(t.id, t);
      else if (t.loai === 'chen-dinh') (chen.get(t.duong) ?? chen.set(t.duong, []).get(t.duong)!).push(t.diem);
    }
    duongHien = [];
    // Cùng cách áp như `apPatch` của trò chơi: chèn đỉnh (điểm nối) rồi mới đè thuộc tính đã sửa.
    for (const g of dlDuong.duong) {
      const id = maGoc.get(g)!;
      if (an.has(id)) continue;
      const c = chen.get(id);
      duongHien.push({ id, moi: false, d: { ...g, ...(c ? { diem: c.reduce((d0, q) => chenDinh(d0, q), g.diem) } : {}), ...suaD.get(id) } });
    }
    for (const [id, t] of moiD) if (!an.has(id)) { const { loai: _l, id: _i, ...r } = t; duongHien.push({ id, moi: true, d: r }); }
    nhaHien = [];
    for (const n of dlNha.nha) { const id = maNhaGoc.get(n)!; if (!an.has(id)) nhaHien.push({ id, moi: false, n: suaN.has(id) ? { ...n, cao: suaN.get(id)! } : n }); }
    for (const [id, t] of moiN) if (!an.has(id)) nhaHien.push({ id, moi: true, n: { cao: t.cao, loai: t.kieuNha, vong: t.vong } });
  };

  const lop = { nha: true, duong: true, moHinh: true, vung: true, diaDanh: true, donVi: true, ranh: true, luoi: false, net: true, congTrinh: true, haTang: true, nuoc: true };
  let luoiDuong: THREE.Object3D | null = null;
  let chiMuc = taoChiMucDuong(chuanBiDuong(dlDuong.duong, new Set()));
  let duongVuaDoi = false;
  const veDuong = () => {
    const k = JSON.stringify(duongHien.map((x) => [x.id, x.moi ? x.d.diem : 0, x.d.rong, x.d.mat ?? '']));
    if (k === khoaDuong) return;
    khoaDuong = k;
    if (luoiDuong) { canh.remove(luoiDuong); luoiDuong.traverse((x) => (x as THREE.Mesh).geometry?.dispose()); }
    duongVuaDoi = true;
    luoiDuong = dungDuong(duongHien.map((x) => x.d), d);
    luoiDuong.visible = lop.duong;
    canh.add(luoiDuong);
    chiMuc = taoChiMucDuong(chuanBiDuong(duongHien.map((x) => x.d), new Set()));
  };
  let nhaLuoi: THREE.Mesh | null = null;
  let khoaNha = '';
  const veNha = () => {
    const k = JSON.stringify(nhaHien.map((x) => [x.id, x.n.cao, x.moi ? x.n.vong : 0]));
    if (k === khoaNha) return;
    khoaNha = k;
    if (nhaLuoi) { canh.remove(nhaLuoi); nhaLuoi.geometry.dispose(); }
    nhaLuoi = nhaHien.length ? dungNha(nhaHien.map((x) => x.n), d) : null;
    if (nhaLuoi) { nhaLuoi.visible = lop.nha; canh.add(nhaLuoi); }
  };

  let canhBaoCtts = new Map<string, string[]>();
  let vienCtts = new Map<string, Diem[]>();
  const { nhomVung, nhomNet, nhomRanh, nhomVe, nhomThem, nhomGhim, nhomChon, huy, net, veVung, veLuoi, veNetDat, nhomHt, MAU_HT, veHaTang, nhomCtts, xemTang, veCtts, nhomRai, veRai, veDo, veSon, veBienBao } = khoiLopPhu(nc);
  const { veTrangThai } = khoiLopTrangThai(nc);
  const dung3d = khoiDung3d(nc);
  const banThe = khoiBanThe(nc);

  let chon: Chon = null;
  let bamMat = (() => { try { return kho?.getItem('ban-do-3d.studio-bam-mat') !== '0'; } catch { return true; } })();
  // Đợt 9 Q9 (P8): BẮT LƯỚI cho tay cầm (phím X bật / tắt): dời theo 1 m, xoay theo 15 độ, co giãn theo 0,1.
  let batLuoi = (() => { try { return kho?.getItem('ban-do-3d.studio-bat-luoi') === '1'; } catch { return false; } })();
  // ST3 (b): chế độ đặt mô hình mới (nhớ theo máy).
  let cheDoDat: CheDoDat = (() => { try { const v = kho?.getItem('ban-do-3d.studio-che-do-dat'); return laCheDoDat(v) ? v : 'xep-chong'; } catch { return 'xep-chong' as const; } })();
  const { vatThe, gizmo, datGizmo, doiBatLuoi, instTheo, veThem, huyTayCam, yDatMoi } = khoiMoHinhDat(nc);

  let diaDanh: DiaDanhMay[] = [];
  /** Đợt 9 Q17: lược đồ thuộc tính tùy biến của điểm (quản trị định nghĩa). */
  let luocDo: DuLieuLuocDo | null = null;
  let donVi: DonViMay[] = [];
  const { ghimViTri, ghimGom, nhomCum, gomGhim, veGhim, napGhim } = khoiGhim(nc);

  // ================================================================ trạng thái chọn / vẽ
  let cc: CongCu = 'chon';
  let dinhChon = -1;
  let dangVe: Diem[] = [];
  let conTro: THREE.Vector3 | null = null;
  let moDangChon: string | null = null;
  const tuyChon = { rai: { cheDo: 'net' as 'net' | 'vung', mau: ['xoai', 'dua', 'cay-rung'], matDo: 150, coMin: 0.8, coMax: 1.25, docToiDa: 30, cachToiThieu: 4, tranhDuong: true, tranhNha: true, banKinh: 15 }, veCho: null as { kieu: 'lo' | 'tach'; id: string } | null, co: { kieu: 'cham' as KieuCo | 'cham' | 'son', banKinh: 60, cuong: 2, falloff: 'muot' as Falloff, apLuc: true, muc: null as number | null, lop: 'co' as LopDat, tuDong: false, banKinhSon: 6 }, mauNhanh: 'nha' as 'nha' | 'vong-xoay' | 'cong-vien' | 'pin-mat-troi' | 'cong-chao', ct: { rong: 6, sau: 14, soTang: 2, mai: 'doc-2' as CongTrinhTs['mai']['kieu'], thang: 'U' as NonNullable<CongTrinhTs['cauThang']>[number]['kieu'] }, kieuHt: 'cau-be-tong' as KieuHt, kieuHh: 'o-ga' as KieuHh, cap: 'residential' as CapDuong, caoNha: 4.5, kieuNha: 'nha' as 'nha' | 'chua', tuVuong: true, mb: { vl: 'be-tong' as VatLieuMb, boVia: 0.15, doc: 0 }, vk: { kieu: 'o-do' as KieuVk, mau: 'trang' as MauVk, net: 'lien' as NetVk, goc: 90 as GocODo, muiTen: 'thang' as MuiTenVk, chu: 'STOP' as ChuVk }, thang: { rong: 1.5, caoBac: 0.15, sauBac: 0.3, nghi: 0, vl: 'da' as VatLieuThang, lanCan: true }, nm: { kieu: 'gach' as KieuNm, san: 'gach-men' as SanNm, vlCot: 'be-tong' as VlCot, cachCot: 3, nang: 0.45 }, coRai: { banKinh: 4, matDo: 2, kieu: 'co' as KieuCoRai }, kieuVung: 'khu-cam' as KieuVung, banKinh: 60, doi: 5, bam: true, matCatTheoGoc: true };
  let dangVeBat: Array<KetQuaBam | null> = [];
  // Đợt 9 Q17 (W4.2): CÔNG CỤ ĐO - điểm đo riêng (không phải thao tác), khép vùng để đo diện tích.
  let diemDo: Diem[] = [];
  let khepDo = false;
  /** Công cụ đang vẽ ĐA GIÁC khép (vùng, nhà, rải theo vùng). */
  const veDaGiac = () => cc === 'vung' || cc === 'nha' || cc === 'mat-bang' || cc === 'nen-mong' || (cc === 'vach-ke' && tuyChon.vk.kieu === 'dao') || (cc === 'rai' && tuyChon.rai.cheDo === 'vung');
  /** Đợt 7: di chuyển CẢ đối tượng (phím M) và bản sao (Ctrl+C / Ctrl+V). */
  let diChuyen: { id: string; hinh: Diem[]; tu: Diem } | null = null;
  // E0: bộ nhớ tạm chép / dán NHIỀU đối tượng, sống qua tải lại trong tab (sessionStorage - không xin quyền clipboard hệ thống).
  const khoPhien = ((): Storage | null => { try { return window.sessionStorage; } catch { return null; } })();
  let banSao: ThaoTac[] = TS.docBanSao(khoPhien);
  // E2c: DÁN CHUẨN HOÁ - điểm gốc lúc Ctrl+C (null = tâm nhóm) + chế độ ĐẶT (bóng mờ theo con trỏ; bấm / Ctrl+V đặt, R xoay 90 độ, Esc thôi).
  let gocSao: Diem | null = null;
  let datDan: { quay: number; tai: Diem | null } | null = null;
  // E2c: lấy điểm trên bản đồ cho LẬT theo đường tự vẽ (2 điểm) / XOAY quanh điểm bấm (1 điểm, góc `gocXoayDiem` độ, dương = kim đồng hồ).
  let layDiem: { viec: 'lat' | 'xoay'; diem: Diem[] } | null = null;
  let gocXoayDiem = 90;
  /** E0: ĐOẠN đang chọn của tuyến (giữa đỉnh i và i+1) - bấm chấm xám giữa đoạn; -1 = không. */
  let doanChon = -1;
  /** Con trỏ đang ở trên khung bản đồ (không phải trên bảng) - Ctrl+V dán tại con trỏ, không thì giữa khung nhìn. */
  let troTrenKhung = false;
  let kv: KhuonVien | null = null;
  // E2b: CHẾ ĐỘ THÀNH PHẦN của MỘT hình đang chọn (phím 1 / 2 / 3 khi công cụ Chọn): đỉnh / cạnh chọn NHIỀU; null = sửa như cũ.
  let cheDoTP: BD.CheDoTP | null = null;
  let tpDinh: number[] = [];
  let tpCanh: number[] = [];
  let tamTP: Diem | null = null;
  const gizmoTP = tao('div', { lop: 'gizmo-tp', hidden: true },
    tao('div', { lop: 'tp-xoay', title: 'Kéo vòng để xoay các đỉnh chọn quanh tâm (bắt lưới: 15 độ)' }),
    tao('div', { lop: 'tp-doi', title: 'Kéo để dời các đỉnh chọn (bắt lưới: 1 m)' }));
  // Vòng xoay là nét SVG (chỉ NÉT nhận chuột - lòng vòng vẫn bấm được đỉnh bên dưới).
  {
    const ns = 'http://www.w3.org/2000/svg';
    const sv = document.createElementNS(ns, 'svg'); const vo = document.createElementNS(ns, 'circle');
    for (const [k, v] of [['viewBox', '0 0 68 68'], ['width', '68'], ['height', '68']]) sv.setAttribute(k, v);
    for (const [k, v] of [['cx', '34'], ['cy', '34'], ['r', '30']]) vo.setAttribute(k, v);
    sv.append(vo); gizmoTP.querySelector('.tp-xoay')!.append(sv);
  }
  khung.append(gizmoTP);
  /** Gán ở phần con trỏ (cần `raManHinh`); gọi mỗi khung khi tay cầm đang hiện. */
  let datViTriGizmoTP = () => undefined as void;

  const opCua = (id: string) => ds.find((t) => t.id === id && t.loai !== 'an' && t.loai !== 'sua-duong' && t.loai !== 'sua-nha');
  const hinhChon = (): Diem[] | null => (chon?.kieu === 'tao' ? TS.hinhCua(opCua(chon.id)) : null);
  const khepChon = () => { const t = chon?.kieu === 'tao' ? opCua(chon.id) : undefined; return t?.loai === 'them-nha' || t?.loai === 'vung' || t?.loai === 'mat-bang' || t?.loai === 'nen-mong' || (t?.loai === 'vach-ke' && t.kieu === 'dao'); };
  /** E2b: vào được chế độ thành phần = công cụ Chọn + đúng MỘT hình (đường / hạ tầng / nhà / vùng mới) đang chọn. */
  const coTP = () => cc === 'chon' && !chonThem.length && Boolean(hinhChon()) && !kv?.dangSua();
  const tpBat = () => cheDoTP !== null && coTP();
  /** Đỉnh mà phép biến đổi thành phần áp lên: chế độ Cạnh = hai đầu các cạnh chọn. */
  const dinhTP = (): number[] => {
    const h = hinhChon();
    if (!h || !tpBat()) return [];
    return cheDoTP === 'canh' ? BD.dinhCuaCanh(tpCanh, h.length, khepChon()) : BD.chiSoHopLe(h.length, tpDinh);
  };

  // Đợt 9 Q10 (Z5): các tuyến chọn THÊM (Shift) - tô tím; `thongTinTuyen` lấy hình + thuộc tính của một tuyến (vẽ mới / sinh).
  let chonThem: Chon[] = [];
  const { anDT, khoaDT, anLoai, luuBo, laTuyen, thongTinTuyen, veChon, veDangVe } = khoiOutliner(nc);

  // ================================================================ chữ trạng thái
  let henBao = 0;
  const bao = (chu: string) => { hoi('#trang-thai').textContent = chu; clearTimeout(henBao); henBao = window.setTimeout(() => { hoi('#trang-thai').textContent = ''; }, 6000); };
  const goiY = (chu: string | null) => { const g = hoi('#goi-y'); g.hidden = !chu; g.textContent = chu ?? ''; };

  let vanDe: VanDe[] = [];
  let bangPhai: string | null = null;
  // Khai báo trước (gán ở dưới) - các hàm vẽ bảng gọi chéo nhau.
  let veBangTrai: () => void = () => {};
  let veBangPhai: () => void = () => {};
  const { docToiDa, capNhatDem, apDs, apLenh, veCanhGoc, napBanPhat } = khoiApThaoTac(nc);

  // Đợt 9 Q18: gán ở phần hiện diện (cuối khởi động) - trước đó là hàm rỗng.
  let khoaMemCua: (id: string) => string | null = () => null;
  let baoHienDien: () => Promise<void> = async () => undefined;
  const { viTriCua, datChon, bayToiVanDe } = khoiChonDoiTuong(nc);
  const { tia, ndc, diemDat, raManHinh, gan, kcManHinhDoan, trungDinh, trungGhim, khoaLop, nhat } = khoiChieuTia(nc);
  const { thuVien, apLop, ribbon } = khoiThuVienBang(nc);

  let batCuoi: KetQuaBam | null = null;
  const { loaiBam, luuLoaiBam, veBat, bam, capNhatGoiY, huyVe, datCongCu, taoRai, xongVe } = khoiCongCuVe(nc);
  const { doiViTriGhim, moFormDiaDanhMoi } = khoiDiaDanhApi(nc);
  const npcWe = khoiNpcWe(nc);

  let xuong: { x: number; y: number } | null = null;
  // E2b: `nhom` = kéo CÁC ĐỈNH CHỌN (chế độ thành phần) - `tu` là điểm đất lúc nhấn, `chiSo` các đỉnh dời theo.
  let keo: { kieu: 'dinh' | 'giua' | 'ghim' | 'nhom'; i: number; khoa?: string; hinh?: Diem[]; chiSo?: number[]; tu?: Diem } | null = null;
  let suKienCuoi: PointerEvent | null = null;
  const { lechLuoi, dichNhom, bamBanDo } = khoiConTro(nc);
  khoiChonKhung(nc);
  khoiTayCam(nc);
  khoiNetCo(nc);
  keoMH = khoiKeoMoHinh(nc);
  const { doDac, xemVanBan, capNhatCheDo, nutChung } = khoiBangTrai(nc);
  const { khoiTocDo, khoiHeightmap, khoiThaNuoc, nutSanNen, khoiCotDoc, khoiVachGach, khoiDatBien, khoiMatCat, khoiSongSong, khoiCongCu } = khoiKhoiDuong(nc);
  let locCay = '';
  let timCay = '';
  const { idDangChon, tenOp, chonNhieu, apBienDoi, batDauLayDiem, thoiLayDiem } = khoiTuongTac(nc);

  /** E2d: đang chờ bấm chọn tòa cho ghim nào (khai ở main - module gan-toa và phần còn lại cùng đọc / gán). */
  let ganCho: { kieu: GT.KieuGan; ma: string } | null = null;
  const { khungTheo, thoiGan, xongGan, khoiToaGhim, khoiDonViToa, xongLayDiem, khoiMat, latChon, khoiLatCoGian, moKhoi } = khoiGanToa(nc);
  const { datTP, bienDoiTP, xoaTP, lenhTP, suaRibbon, vuongGocChon, xoaDoanChon, xoaDinhChon } = khoiThanhPhan(nc);
  const { moBangPhai } = khoiBangPhai(nc);
  const { hop, moXuatBan } = khoiXuatBan(nc);
  const { hoanTac, lamLai, oTim } = khoiHoanTacTim(nc);
  const nhapSo = khoiNhapSoDong(nc);
  const { phimGiu, PHIM_DOI, phimRieng, luuPhim } = khoiBanPhim(nc);
  const { veBdn, veThuoc } = khoiBanDoNho(nc);

  // ================================================================ khuôn viên công trình (đợt 7)
  ve.localClippingEnabled = true; // cắt ngang để xem nội thất
  const lanDuong = (x: number, z: number) => { const g = chiMuc.gan(x, z, 60); return g && g.kc < g.ngoai / 2 ? { sau: g.ngoai / 2 - g.kc, x: g.x, z: g.z } : null; };
  const trongXa2 = (x: number, z: number) => (ranh ? trongXa(ranh, x, z) : true);
  function datKhuonVien(): void {
    if (!kv) return;
    const poi = tuMayChu({ data: { diaDanh: diaDanh.filter((x) => x.hienThi), donVi: donVi.filter((x) => x.hienThi) } }, { goc: gocUtm, caoTai: cao, trongXa: trongXa2 });
    kv.datViTri(poi, duongHien.map((x) => x.d), trongXa2, lanDuong);
    kv.veLai();
  }
  const { batDauDiChuyen, saoChep, diemTro, nhomBong, veBong, goiYDan, vaoDatDan, thoatDatDan, datBanDan, dan } = khoiDanBong(nc);

  // ================================================================ chạy
  new ResizeObserver(() => kn.coGian()).observe(khung);
  kn.coGian();
  apDs(ds);
  datCongCu('chon');
  veCanhGoc();
  capNhatCheDo();
  void napGhim().then(async () => {
    npcWe.moThamSo();
    veBangTrai();
    kv = await taoKhuonVien({ canh, may, ve, dkBat: (b) => { dk.enabled = b; }, cao, layDs: () => ds, apLenh, bao, veBangTrai: () => veBangTrai(), bayToi: kn.bayToi }).catch(() => null);
    datKhuonVien();
    veBangTrai();
  });
  // Đợt 9 Q9 (P8): bảng thuộc tính KÉO ĐỔI RỘNG (16-40 rem), nhớ trên máy này. X3: bảng nằm bên PHẢI (máy rộng) -> kéo mép trái.
  {
    const trai = hoi('#trai');
    const tay = tao('div', { lop: 'keo-rong', title: 'Kéo để đổi độ rộng bảng' });
    tay.setAttribute('role', 'separator'); tay.setAttribute('aria-orientation', 'vertical');
    trai.append(tay);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const benPhai = () => matchMedia('(min-width: 901px)').matches;
    const dat = (px: number) => { const w = Math.max(16 * rem, Math.min(40 * rem, px)); trai.style.width = `${w}px`; kn.coGian(); return w; };
    try { const v = Number(kho?.getItem('ban-do-3d.studio-rong-trai')); if (v > 0) dat(v); } catch { /* riêng tư */ }
    let keo: number | null = null;
    tay.addEventListener('pointerdown', (e) => { keo = e.pointerId; tay.setPointerCapture(e.pointerId); tay.classList.add('dang'); });
    tay.addEventListener('pointermove', (e) => { if (keo === e.pointerId) { const r = trai.getBoundingClientRect(); dat(benPhai() ? r.right - e.clientX : e.clientX - r.left); } });
    const tha = (e: PointerEvent) => { if (keo !== e.pointerId) return; keo = null; tay.classList.remove('dang'); try { kho?.setItem('ban-do-3d.studio-rong-trai', String(trai.getBoundingClientRect().width)); } catch { /* riêng tư */ } };
    tay.addEventListener('pointerup', tha); tay.addEventListener('pointercancel', tha);
  }
  if (!quyen.coMay) bao('Chưa nối máy chủ studio - chỉ soạn nháp trên máy này.');
  let nhapXuat: ReturnType<typeof import('./nhap-xuat').taoNhapXuat> | null = null;
  const { hangCho, luuNgay } = khoiTuLuu(nc);
  khoiBoCuc(nc, luuNgay);
  (window as unknown as Record<string, unknown>).__studio = {
    ds: () => ds, apLenh: (x: ThaoTac[]) => apLenh(x), ve, chon: () => chon?.id ?? null, may, quyDao: dk, canh, caoTai: (x: number, z: number) => cao(x, z),
    duongChon: () => (chon?.kieu === 'duong-sinh' ? chon.id : null), kn, datCongCu, datChon, vanDe: () => vanDe, thayDoi: () => TS.soSanhGoi(gocHt.ds, ds), trungDinh, raManHinh, kv: () => kv, duongHien: () => duongHien,
    chonNhieu, dangChon: idDangChon, rb: ribbon, tuyChon,
    // ST3: số vật thể của từng lớp 3D dựng bằng bộ dựng trò chơi + số hồ lớp nước + chế độ đặt; `dungNgay` bỏ qua chờ 150 ms.
    st3: () => ({ lop: (window as unknown as { __st3?: unknown }).__st3 ?? null, ho: hoNuoc.length, khoet: hoNuoc.filter((h) => h.osm === -1).map((h) => [h.muc, h.tam[0], h.tam[1]]), cheDoDat }),
    // ST10: bản thể sinh từ mã - số theo loại, loại đang hiện, số điểm đánh dấu đã vẽ; `veNgay` bỏ qua chờ 150 ms.
    st10: () => banThe.so(), st10Bat: (l: import('../loi/tai-nguyen-sinh').LoaiBanThe, v: boolean) => banThe.batLoai(l, v), st10Tim: (id: string) => banThe.hienTai(id), st10Goc: (id: string) => banThe.tim(id), st10VeNgay: () => banThe.ve(),
    st3Dung: () => dung3d.dungNgay(), chonMau: (ma: string) => { datCongCu('mo-hinh'); moDangChon = ma; for (const h of document.querySelectorAll('dialog[open]')) (h as HTMLDialogElement).close(); },
    // E6: công cụ đang dùng + điểm đang vẽ + ô nhập số động có đang mở (bài thử `dot-e6.mjs`).
    e6: () => ({ cc, dangVe: dangVe.map((q) => [q[0], q[1]]), oNhap: nhapSo.dangMo() }),
    tp: () => ({ cheDo: tpBat() ? cheDoTP : null, dinh: dinhTP(), canh: tpCanh }), datTP,
    dan: () => ({ dat: datDan ? { quay: datDan.quay, tai: datDan.tai } : null, goc: gocSao, bong: nhomBong.children.length, layDiem: layDiem?.viec ?? null }),
    gan: () => ({ cho: ganCho, ghim: Object.fromEntries([...ghimViTri].map(([k, v]) => [k, [v.x, v.z]])), vien: nhomChon.children.length }),
  };
};

void khoiDong();
// Kế hoạch B1: thủy vân trên studio (khi quản trị chọn trang "Studio") - cùng cấu hình với trò chơi.
setTimeout(() => { void import('../bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: 'studio', phienBan: __PHIEN_BAN__, nguon: m.nguonStudio() })).catch(() => undefined); }, 1500);
