/**
 * DỰNG THẾ GIỚI TĨNH DÙNG CHUNG (kế hoạch P2, 22/10/2026 - "một nguồn sự thật"): mọi lớp KHÔNG tự di chuyển của trò chơi - hồ / sông,
 * mặt đường + dải phân cách + hạ tầng tuyến + hư hỏng, công trình 9 mẫu + bậc cổng, nhà OSM, mô hình studio đặt thêm, vùng, sơn đất,
 * nhà mẫu ven đường, cây rừng tự sinh, rải cây / đá, thảm cỏ, ruộng lúa, thùng rác, quán chợ (chỗ ngồi), cáp treo, đèn đường + cột
 * điện, bảng tên, biển cổng, biển báo, cột mốc địa danh, khu dân cư, lan can hồ. Mã CHUYỂN NGUYÊN VĂN từ `src/main.ts` (P2 tách - không
 * đổi hành vi trò chơi; số đo `__quetLanDuong` / `__venDuong` / `__do` khớp trước / sau), nay trò chơi và bản đồ 3D nhúng
 * (`src/ban-do/the-gioi-tinh.ts`) cùng gọi.
 *   chuanBiTheGioi  dữ liệu (nước studio, công trình tham số, chỉ mục đường, khoét lòng hồ, địa danh) - TRƯỚC khi có cảnh / vật lý
 *   dungTheGioi     dựng vào `canh`; trả các lớp + bộ cập nhật theo vị trí NEO (trò chơi: nhân vật; bản đồ: tâm camera)
 * KHÔNG ở đây: người / xe tự động, người chơi khác, phương tiện người chơi, mảnh vỡ, phá hủy, dưới nước (cá), vật lý.
 */
import * as THREE from 'three';
import { caoTai, taoDiaHinh, type MoTaDiaHinh, type DiaHinh } from '../loi/dia-hinh';
import { kcToiRanh, tamXa, trongVungChoi, trongXa, vungRanh, type RanhGioi } from '../loi/ranh-gioi';
import { muiTenDinhVi } from '../loi/mui-ten-dinh-vi';
import { khoangHo, mucVaCham, taoLuoiVatCan } from '../loi/ne-vat-can';
import { dungMuiTenDinhVi, dungVongDap } from './mui-ten-dinh-vi';
import { banKinhVongDap, muiTenRia } from '../loi/dap-dat';
import { choTha, coChuCanhBao, kepVaoXa, mucVienTai, type MucVien } from '../loi/cho-tha';
import { khoetLongHo, taoLopNuoc, type Ho } from '../loi/nuoc';
import { NHAN_LOAI, diemXuatPhat, poiGanNhat, type Poi } from '../loi/poi';
import { chonDiemVao, diemMacDinh, docViTri, luuViTri, timTruSo } from '../loi/vi-tri';
import { taoVatLy } from '../loi/vat-ly';
import { HE_SO_TOC_MAT } from '../loi/loai-mat';
import { dungDaiPhanCach } from '../loi/dai-phan-cach';
import { mucSauDoDau, mucTheoGpu, nenTaiNgam, nenToanManHinh } from '../loi/thiet-bi';
import { nguoiDuocNhin } from '../loi/npc-tat-dinh';
import { heSoTocSauVa, kieuDo, loaiCuaMa } from '../loi/pha-huy';
import { CHO_TRA_LOI, aiChoXin, laXe, ptDiCung, viTriGhe, xuLyXin } from '../loi/di-cung';
import { KHOA_TEN_TREN_KHONG, NHAN_MUC, THAM_SO, doanMuc, hopLe, tamNhanTrenKhong, taoBoTuDong, type LuaChon, type MucDoHoa } from '../loi/chat-luong';
import { datHeSoLod, dungCanh, dungDiaHinh, dungMatNuoc, dungRanhGioi, napAnhVeTinh, taoBoLayMau } from './canh';
import { dungCay } from './cay';
import { dungDuong, dungNha, type Duong, type Nha } from './duong-nha';
import { dungLuoiO, type LopTheoTam } from './luoi-o';
import { doRung, type LoaiCay } from '../loi/cay';
import { taoAmThanh } from '../am-thanh/co-ban';
import { buocMet, taoAmThanh2 } from '../am-thanh/mo-rong';
import { noiDungTroChoi, thongTinDonVi, tuMayChu } from '../loi/dia-danh-may-chu';
import { gopTheoToa } from '../loi/gan-toa';
import { dungDiaDanh } from './dia-danh';
import { datNutBieuTuong, ganHoatAnhNut, svgBieuTuong } from '../giao-dien/bieu-tuong';
import { dungNhanVat, dungOTo, dungXe, type NhanVat } from './nhan-vat';
import { CAC_LOAI_XE, NHAN_PT, THU_TU_PT, coBanDap, hieuLuc, keTiep, laHaiBanh, mauXeNguoiChoi, type LoaiXe, type PhuongTien } from '../loi/phuong-tien';
import { dongXe, xoayTheoVoLang, type MocXe } from './mo-hinh-xe';
import { taoTour, xepTuyen, type Tour } from '../loi/tour';
import { NHAN_THOI_TIET, taoThoiTiet, type ThoiTiet } from './thoi-tiet';
import { dungNguoiQuaLai, type LopNguoi } from './nguoi-qua-lai';
import { luoiTuMoHinh } from './va-cham';
import type { NhanVatThat } from './mo-hinh';
import { DAI_MOT_LUOT, canMuBaoHiem, trangThaiNv, type TrangThaiNv } from '../loi/nhan-vat-that';
import { dungThamCo } from './tham-co';
import { dungXeCo } from './xe-co';
import { NGAN_SACH_NGUOI } from '../loi/dam-dong';
import { CAC_MAU_CONG_TRINH, banKinh, datCongTrinh, diemMatBang, trongKhuonVien, truocCong, viTriBangCong, type MauCongTrinh } from '../loi/cong-trinh';
import { dungCongTrinh } from './cong-trinh';
import { vatChan, type VatCan } from '../loi/giao-thong';
import { coMenuMo, taoMenu } from '../giao-dien/menu';
import { nangCapMoiOChon } from '../giao-dien/o-chon';
import { ganCuonKhiXoay } from '../giao-dien/cuon-xoay';
import { batGiuManHinh, goiYManHinhChinh } from '../giao-dien/toan-man-hinh';
import { KICH_XE } from '../loi/phuong-tien';
import { HE_SO_TANG_TOC, batGiuToc, doiGiuToc, kmh as sangKmh, thoiGiuToc, tranTheoBien } from '../loi/toc-do';
import { TOC_DO_MAC_DINH } from '../loi/vi-pham';
import { NHAN_DEN, THONG_SO_DEN, batDauGoi, dangPhanh, denKeTiep, docCheDoDen, giayLen, huongToiCua, phaLen, trangThaiDen, tuTheChan, viTriGoi, type CheDoDen, type GoiXe, type TuTheLen } from '../loi/goi-xe';
import { dungKhuDanCu } from './khu-dan-cu';
import { CAC_MAU_NHA, gocNha, laDatXayDung, locNhaChong, sinhNhaVenDuong, type KichNha, type MauNha } from '../loi/khu-dan-cu';
import { docTai } from '../loi/dia-hinh';
import { taoBauTroi } from './troi';
import { anhSangLuc, buocGio, chuGio, docCheDoGio, gioThietBi, gioTuUrl, laGioBatDenXe, luuCheDoGio, type CheDoGio } from '../loi/thoi-gian';
import { taoManTai, tongCanTai } from '../giao-dien/man-tai';
import { chumHaiNgon, taoBanDoNho } from '../giao-dien/ban-do-nho';
import { gioBuoi, chuToaDo, docToaDo, sangLonLat } from '../loi/toa-do';
import { datDaiChuAnh } from '../loi/anh-chup';
import { ganDieuKhien } from '../dieu-khien/dieu-khien';
import { ganTheTab } from '../giao-dien/the-tab';
import { BONG_MAC_DINH, GIAY_BONG_TOI_THIEU, KHOA_BONG, KHOA_GIAY_BONG, KIEU_BONG, MAU_BONG, NHAN_KIEU_BONG, docBong, docGiayBong, hinhBong, maBong, thoiGianBong, type DangBong } from '../loi/bong-bong';
import { boBongBong, datHinhBong, veBongBong, veCanvasBong } from './bong-bong';
import { LichSuNv, NHAN_THE_NV, NHAN_VUNG_NV, THE_NV, VUNG_NV, cameraTheoThe, docOLuu, ghiOLuu, ngauNhienNv, type TheNv, type VungNv } from '../loi/nhan-vat-modal';
import { GIAY_LUOI } from '../loi/nhan-vat-that';
import { ganBoTriNut } from '../giao-dien/chinh-nut';
import { lonNhat, nhoNhat, noiVao } from '../loi/mang';
import { CAC_NUT, NHAN_VIEC, huongMan, nutNguCanh, type MaNut, type ViecNut } from '../loi/bo-tri-nut';
import { boCuc, doiTruc, mucFps } from '../loi/bo-cuc';
import { taoChiMucDuong, taoMatDi } from '../loi/mat-duong';
import { duongNhuTroChoi } from '../loi/tai-nguyen-sinh';
import { buocXe, nghiengXe, thamSoXe, tronGoc, type TrangThaiXe } from '../loi/lai-xe';
import { DEN_THAT } from '../loi/den-duong';
import { TI_LE_NGHIENG_CAMERA, buocLoXo, buocLoXoGoc, deMem, matNguoiLai, matTheoDau, nangCung, nenAnDau, quyGoc, thoiGianChuyen, type LoXo } from '../loi/chuyen-canh';
import { THAN_CAY } from '../loi/cay';
import { SO_TRU } from '../loi/vat-ly';
import { CAC_LOAI_DU, NHAN_LOAI_DU, docLoaiDu, type LoaiDu, CAO_TOI_THIEU_DU, KC_BAY_LUI, NHAN_CAMERA, NHAN_CHE_DO, THU_TU_GOC, bayToi, buocBay, buocDu, buocLui, gopCheDo, huongNhin, kcAnToan, lamMuotKc, tachCheDo, type CheDoDiChuyen, type Du, type GocNhin } from '../loi/camera';
import { ganDenXe, taoDenChieu, type DenXe } from './den-xe';
import type { Du3d } from './du';
import { danhDauBong, doSaoHien, dungMatTroi, taoBong } from './mat-troi';
import { buocTroi, doCauVong, doSangNgay, huongMatTroiThat, phaTrang } from '../loi/bau-troi';
import { datGio, ganGio, gioTheoThoiTiet, heSoGioCao, taoVatLieuNuoc } from './gio-nuoc';
import { NGUONG_MET, NGUONG_MO_HOI, buocPhoiNang, buocUot, cuChiMet, timVungNuoc, type BeMat } from '../loi/thoi-tiet-loi';
import { dungRuongLua } from './ruong-lua';
import { laRuong, taoTrongVung } from '../loi/ruong-lua';
import { dungRac } from './rac';
import type { LopDuoiNuoc } from './duoi-nuoc';
import { datThungRac } from '../loi/duoi-nuoc';
import { GOI_RONG, bienThiCongDaSua, loaiCoSua, thungRacDaSua, type BanTheGoi } from '../loi/ban-the-goi';
import { SAU_BAC, dungBacCong } from '../loi/bac-cong';
import { LOAI_CO_CSKV, TAM_MO_HOI_THOAI, cauThu } from '../loi/cskv';
import { taoAlbum } from '../giao-dien/album';
import { dungCapTreo, dungLanCan, dungVenDuong } from './ha-tang';
import { BAN_GOP, dangLamVatCan, docKieuVaCham, hopTuBao, truTuBao } from '../loi/va-cham-mo-hinh';
import { CAU_MAU_MAC_DINH, taoNhieuNguoi } from '../giao-dien/nhieu-nguoi';
import { dungNguoiChoiKhac } from './nguoi-choi-khac';
import { datHuongLen } from '../loi/hinh-duong';
import { KICH_CONG_TRINH } from '../loi/cong-trinh';
import { CLIP_VAO, DONG_TAC, HE_SO_BO, buocChuyen, datThan, datThanChuyen, laKieuDi, thoiDongTac, tuTheCua, type MaDongTac } from '../loi/dong-tac';
import { docTayCam } from '../loi/tay-cam';
import { docLienKet, taoLienKet } from '../loi/chia-se';
import { KHOA_DA_GHE, KHOA_YEU_THICH, danhHieu, docTap, doiYeuThich, ghiGhe, locDiaDanh, xoaTatCa } from '../loi/so-tay';
import { apDungNgonNgu, boThamSoNgonNgu, docNgonNgu, luuNgonNgu, napTuDien, t, type NgonNgu } from '../loi/ngon-ngu';
import { CHU_LOI, chuoiKhoaLoi, nenThuAnToan, taoBaoLoi, taoBoChanBaoLoi, type GiaiDoan } from '../loi/bao-loi';

const layJson = <T,>(duong: string, macDinh: T): Promise<T> =>
  fetch(duong).then((r) => (r.ok ? (r.json() as Promise<T>) : macDinh)).catch(() => macDinh);

type GoiApDung = ReturnType<typeof import('../loi/the-gioi-patch').apPatch>;
type ModPatch = typeof import('../loi/the-gioi-patch');
export interface DauVaoChuanBi {
  d: DiaHinh; mt: MoTaDiaHinh; ranh: RanhGioi;
  tg: GoiApDung | null; tgMod: ModPatch | null;
  dlNuoc: { ho: Ho[] }; dlDuongTho: { duong: Duong[] }; dlPoi: { diem: Poi[] }; dlMayChu: unknown;
  thuLop: <T>(ten: string, fn: () => T, macDinh: T) => T;
  baoLop: (ten: string, e: unknown) => void;
}

export const chuanBiTheGioi = async (v: DauVaoChuanBi) => {
  const { d, mt, ranh, tg, dlNuoc, dlDuongTho, dlPoi, dlMayChu, thuLop, baoLop } = v;
  // Đợt 9 Q11 (TER-09): mực nước hồ OSM studio sửa + vùng "mặt nước" + sông / kênh vẽ mới -> vào danh sách hồ TRƯỚC khi khoét lòng
  // (dùng lại cả lớp nước: mặt nước, bơi, dưới nước). Hồ >= 2 ha mặc định lấy bờ THẤP nhất - 0,2 m (lòng được khoét), nhỏ hơn lấy
  // bờ CAO nhất + 5 cm (lưới đất 30 m không hạ được lòng hẹp - mặt nước nổi).
  const [htMod, htLop] = tg?.haTang.length ? await Promise.all([import('../loi/ha-tang-tuyen'), import('./ha-tang-tuyen')]).catch((e) => { baoLop('ha-tang-nap', e); return [null, null] as const; }) : [null, null] as const;
  if (tg) thuLop('nuoc-studio', () => {
    dlNuoc.ho = dlNuoc.ho.map((h) => (tg.suaHo.has(`ho:${h.osm}`) ? { ...h, muc: tg.suaHo.get(`ho:${h.osm}`)! } : h));
    for (const v of tg.vung) if (v.kieu === 'mat-nuoc') {
      const cs = v.vong.map(([x, z]) => caoTai(d, x, z));
      let dt = 0; for (let i = 0, j = v.vong.length - 1; i < v.vong.length; j = i, i += 1) dt += (v.vong[j][0] + v.vong[i][0]) * (v.vong[j][1] - v.vong[i][1]);
      dt = Math.abs(dt) / 2;
      const tam: [number, number] = [v.vong.reduce((a, q) => a + q[0], 0) / v.vong.length, v.vong.reduce((a, q) => a + q[1], 0) / v.vong.length];
      dlNuoc.ho.push({ osm: -1, ten: null, dienTich: dt, muc: v.muc ?? (dt >= 20000 ? nhoNhat(cs) - 0.2 : lonNhat(cs) + 0.05), tam, vong: v.vong });
    }
    if (htMod) for (const t of tg.haTang) if (t.kieu === 'song') noiVao(dlNuoc.ho, htMod.songThanhHo(t.diem, t.rong ?? 20, (x, z) => caoTai(d, x, z), t.muc, t.id));
  }, undefined);
  // Đợt 9 Q13: CÔNG TRÌNH THAM SỐ (nạp trễ) - dựng trước vật lý; mặt bằng dùng chung bộ lọc "không mọc đè" với ruộng.
  const ctLop = tg?.congTrinhTs.length ? await import('./cong-trinh-ts').then((m) => m.dungLopCongTrinhTs(tg.congTrinhTs, (x, z) => caoTai(d, x, z))).catch((e) => { baoLop('cong-trinh-ts', e); return null; }) : null;
  // ST4g: lớp MẶT BẰNG + VẠCH KẺ nạp TRỄ (lõi hình học + vật liệu thủ tục nặng, gói khởi động đang sát trần) nhưng nạp Ở ĐÂY để
  // `dungTheGioi` dựng được ĐỒNG BỘ - phần mặt phải có trong vật lý ngay lượt đầu, không phải sau khi người chơi đã vào.
  const mbLop = tg && (tg.matBang.length || tg.vachKe.length)
    ? await import('./mat-bang').catch((e) => { baoLop('mat-bang-nap', e); return null; }) : null;
  // ST5g: lớp KẾT CẤU (nền móng, cầu thang, cỏ rải) cũng nạp TRỄ nhưng Ở ĐÂY - sàn nền móng + bậc thang phải có trong vật lý và
  // trong `caoMat` ngay lượt đầu (xe lấy cao độ bốn điểm tiếp đất từ đó).
  const kcLop = tg && (tg.nenMong.length || tg.cauThang.length || tg.coRai.length)
    ? await import('./ket-cau').catch((e) => { baoLop('ket-cau-nap', e); return null; }) : null;
  const trongCtts = taoTrongVung(ctLop?.vien ?? []);
  // Đợt 9 Q11 (Z10): vùng RUỘNG LÚA studio khoanh - cây / nhà mẫu không mọc trong ruộng, lúa luôn cấy.
  const trongRuong = taoTrongVung(tg ? tg.vung.filter((v) => v.kieu === 'ruong-lua').map((v) => v.vong) : []);
  // BỀ RỘNG theo cấp đường (đường tỉnh gấp đôi bản trước) + chỉ mục "điểm này có trên đường không" - dùng chung cho mặt đi, lọc
  // nhà / cây đè lên đường, cột điện (Phase 6), âm thanh.
  // "Đường lên Núi Cấm - Chùa Vạn Linh" (đợt 3 ngày 14/10/2026): OSM không đặt tên tuyến - là đường ngắn nhất trên mạng đường từ
  // đường tỉnh lên tới chùa (tệp tạm `poi.json` luôn có chùa, kể cả khi máy chủ địa danh không trả lời).
  // ST10: cùng hàm studio dùng để liệt kê bản thể ảo ven đường (`loi/tai-nguyen-sinh.ts`).
  const dlDuong = { duong: duongNhuTroChoi(dlDuongTho.duong, dlPoi.diem) };
  const matDuong = taoChiMucDuong(dlDuong.duong);
  khoetLongHo(d, dlNuoc.ho);
  const nuoc = taoLopNuoc(dlNuoc.ho);
  // Câu CSKV + câu mẫu từ CMS nằm TRONG vỏ `{ data }` - đọc thẳng `dlMayChu.cskv` thì luôn rỗng.
  const noiDungMayChu = noiDungTroChoi(dlMayChu);
  const tuMay = tuMayChu(dlMayChu, { goc: mt.gocUtm, caoTai: (x, z) => caoTai(d, x, z), trongXa: (x, z) => trongXa(ranh, x, z) });
  const poiGoc = tuMay.length ? tuMay : dlPoi.diem;
  // E2d: đơn vị / địa danh studio gắn TÒA NHÀ -> gộp theo tòa, điểm ở trọng tâm tòa (bảng liệt kê mọi đơn vị cùng tòa, tô sáng
  // khối nhà). Khuôn viên + biển cổng vẫn dựng theo `poiGoc` (vị trí ghim) - gắn tòa không làm thế giới đổi dáng.
  const poi = tg?.ganToa.length ? thuLop('gan-toa', () => gopTheoToa(poiGoc, tg.ganToa, (x, z) => caoTai(d, x, z)), poiGoc) : poiGoc;
  const nguonPoi = tuMay.length ? 'may-chu' : 'tep-tam';
  return { htMod, htLop, ctLop, mbLop, kcLop, trongCtts, trongRuong, dlDuong, matDuong, nuoc, noiDungMayChu, poi, poiGoc, nguonPoi };
};
export type ChuanBiTheGioi = Awaited<ReturnType<typeof chuanBiTheGioi>>;

export interface DauVaoTheGioi extends DauVaoChuanBi {
  cb: ChuanBiTheGioi;
  /** Cảnh (trò chơi) hoặc nhóm của lớp bản đồ. */
  canh: THREE.Object3D;
  anh: THREE.Texture | null;
  dlNha: { nha: Nha[] }; dlCapTreo: { diem: Array<{ x: number; z: number; loai: string; ten: string | null }> };
  /** Mức đồ họa lúc dựng (số đèn chiếu thật). */
  muc: MucDoHoa;
  /** Nạp mô hình .glb thật (`?mau-moi=0` = hình khối). Bộ nạp đã `khoiTao`. */
  mauMoi: boolean;
  /** Mô hình studio đặt thêm (đứng yên) vừa dựng - trò chơi thêm làm vật cản. */
  vaCham?: (o: THREE.Object3D) => void;
  /** VL1: hộp va chạm tĩnh (mô hình gộp `InstancedMesh` - suy từ bao của mẫu). */
  vaChamHop?: (v: { x: number; y: number; z: number; nuaX: number; nuaY: number; nuaZ: number; huong: number }) => void;
  /** VL1: trụ đứng tĩnh (cột, thân cây) cho mô hình gộp. */
  vaChamTru?: (v: { x: number; y: number; z: number; r: number; cao: number }) => void;
  /** false = bản đồ (không vật lý, không thứ tự chạy). */
  dong?: boolean;
  /** Lọc mô hình studio đặt thêm (bản đồ: bỏ phương tiện / người / mô hình chạy theo tuyến). */
  giuThem?: (t: { mo: string; tuyen?: unknown }) => boolean;
  /** Vẽ ranh xã đỏ (bản đồ đã có lớp ranh riêng: false). */
  ranhDo?: boolean;
}

export const dungTheGioi = async (v: DauVaoTheGioi) => {
  const { d, ranh, tg, tgMod, dlNuoc, dlDuongTho, dlPoi, thuLop, baoLop, canh, anh, dlNha, dlCapTreo, muc } = v;
  const { htLop, ctLop, mbLop, kcLop, trongCtts, trongRuong, dlDuong, matDuong, nuoc, poi, poiGoc } = v.cb;
  void tgMod; void dlPoi;
  // Bản đồ (P2 mục 3.2): nhường luồng chính giữa các lớp nặng. LO-0130: trò chơi cũng nhường - màn tải không đứng.
  const nghi = (): Promise<void> => new Promise((xong) => { setTimeout(xong, 0); });
  // ---- BẢN THỂ SINH TỪ MÃ (ST10g): studio ẩn / dời / xoay / co từng cột đèn, cột điện, thùng rác, biển thi công, cây rừng mà trò
  // chơi TỰ SINH. Một gói cho mọi bộ dựng dưới (`loi/ban-the-goi.ts` áp `apBanThe` của ST10); không có gói thì rỗng = không tốn gì.
  const btSinh: BanTheGoi = tg ? { an: tg.anSinh, sua: tg.suaSinh } : GOI_RONG;
  /** Độ cao MẶT ĐI: địa hình + độ nâng của mặt đường. Mọi thứ đứng trên đường (người chơi, xe, người tự động) dùng hàm này. */
  // Trên đường: độ cao của CHÍNH lưới mặt đường đã vẽ (`taoMatDi`) - bánh xe chạm đúng mặt đường. Ngoài mép: vát dần về mặt đất.
  let matDi: (x: number, z: number) => number | null = () => null;
  let hinhDuongVl: THREE.BufferGeometry | null = null;
  // Các lớp tự ẩn theo khoảng cách (LO-0130); lớp nạp trễ tự thêm vào khi dựng xong.
  const theoTam: LopTheoTam[] = [];
  let hinhPcVl: THREE.BufferGeometry | null = null;
  // Đợt 3 (14/10/2026): mặt đường + hè + ta luy là VẬT CẢN THẬT trong vật lý - ngoài lưới đường thì mặt đi chính là địa hình.
  // ST4g: MẶT BẰNG studio đặt (bãi xe, sân, lối đi, nền) NÂNG mặt đi lên - gán sau khi có mặt đường nên bãi xe trùm lên lòng
  // đường vẫn lấy đúng cao độ mặt đường làm gốc. Không có mặt bằng nào thì giữ nguyên đường đi cũ (không thêm lượt gọi hàm).
  let caoCoMb: ((x: number, z: number) => number) | null = null;
  // ST5g: SÀN NỀN MÓNG studio đặt là mặt đi CAO NHẤT (thắng cả mặt bằng) - cầu thang dẫn lên sàn, xe / người đứng đúng trên sàn.
  let caoCoKc: ((x: number, z: number) => number) | null = null;
  const caoMat = (x: number, z: number) => (caoCoKc ? caoCoKc(x, z) : caoCoMb ? caoCoMb(x, z) : matDi(x, z) ?? caoTai(d, x, z));
  // Mặt nước gợn sóng (bản đồ pháp tuyến trôi + phản chiếu trời theo góc nhìn).
  // Mặt đường / mặt đất ƯỚT khi mưa (đợt 4 Phase A7): tối màu + bóng hơn theo độ ướt.
  const vatLieuUot: Array<{ m: THREE.MeshStandardMaterial; mau?: THREE.Color; nham: number; k: number; nhamUot: number }> = [];
  const matNuoc = dungMatNuoc(dlNuoc.ho);
  const vlNuoc = taoVatLieuNuoc();
  matNuoc.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).material = vlNuoc.vl; o.receiveShadow = true; } });
  canh.add(matNuoc);
  if (v.ranhDo !== false) canh.add(dungRanhGioi(ranh, d));
  await nghi();
  if (dlDuong.duong.length) {
    const luoiDuong = dungDuong(dlDuong.duong, d);
    noiVao(vatLieuUot, ([luoiDuong.material].flat() as THREE.Material[]).map((m) => ({ m: m as THREE.MeshStandardMaterial, mau: (m as THREE.MeshStandardMaterial).color?.clone(), nham: (m as THREE.MeshStandardMaterial).roughness ?? 1, k: 0.68, nhamUot: 0.22 })));
    // Vẽ theo ô 480 m (LO-0130): `luoiDuong` không vào cảnh, chỉ còn là nguồn vị trí cho vật lý và `taoMatDi`. Vạch sơn, miệng cống ẩn khi xa.
    const nhomDuong = new THREE.Group();
    nhomDuong.name = 'duong';
    for (const m of [luoiDuong, ...luoiDuong.children as THREE.Mesh[]]) {
      const l = dungLuoiO(m.geometry.attributes.position.array, m.geometry.attributes.color.array, { ten: m.name, vl: m.material as THREE.Material, canh: 480, xa: m === luoiDuong ? undefined : 2.5 });
      if (l.luoi.length) nhomDuong.add(...l.luoi);
      theoTam.push(l);
      m.geometry.deleteAttribute('normal'); m.geometry.deleteAttribute('color');
    }
    danhDauBong(nhomDuong, false, true);
    canh.add(nhomDuong);
    hinhDuongVl = luoiDuong.geometry;
    // Đợt 9 Q10 (Z4 / Y20): DẢI PHÂN CÁCH studio đặt (bồn hoa, bồn cây lớn, cây kiểng, rào sắt, rào di động) - lưới riêng, cũng là vật cản.
    const coPc = dlDuong.duong.filter((x) => (x as { phanCach?: unknown }).phanCach);
    if (coPc.length) thuLop('dai-phan-cach', () => {
      const vt: number[] = []; const mau: number[] = [];
      for (const x of coPc) {
        const pc = (x as unknown as { phanCach: import('../loi/dai-phan-cach').PhanCach }).phanCach;
        const r = dungDaiPhanCach(x.diem, pc, x.rong, (a, b) => caoTai(d, a, b));
        noiVao(vt, r.vt); noiVao(mau, r.mau);
      }
      if (vt.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
        m.name = 'dai-phan-cach';
        danhDauBong(m, true, true);
        canh.add(m);
        hinhPcVl = g;
      }
    }, undefined);
    matDi = taoMatDi((luoiDuong.geometry.attributes.position as THREE.BufferAttribute).array);
  }
  // ---- MẶT BẰNG + VẠCH KẺ (ST4g): đa giác phủ vật liệu + vạch sơn studio đặt. Vật liệu thủ tục (vá, vệt bánh, mép mòn) ở
  // `loi/van-mat-bang.ts`; phần MẶT vào vật lý (`hinhMbVl`) để người / xe đứng đúng trên bãi; `caoCoMb` nâng `caoMat` lên mặt bằng.
  const coMb = Boolean(mbLop && tg && (tg.matBang.length || tg.vachKe.length));
  const datMat = (x: number, z: number) => matDi(x, z) ?? caoTai(d, x, z);
  if (mbLop && tg && coMb) caoCoMb = mbLop.caoCoMatBang(tg.matBang, datMat);
  const lopMb = mbLop && tg && coMb ? thuLop('mat-bang', () => mbLop.dungLopMatBang(tg.matBang, tg.vachKe, datMat), null) : null;
  const hinhMbVl: THREE.BufferGeometry | null = lopMb?.vc ?? null;
  if (lopMb) {
    danhDauBong(lopMb.nhom, false, true);
    canh.add(lopMb.nhom);
    noiVao(vatLieuUot, lopMb.vatLieu.map((m) => ({ m, mau: m.color.clone(), nham: m.roughness, k: 0.72, nhamUot: Math.min(m.roughness, 0.3) })));
  }
  (window as any).__st4g = () => ({
    mb: tg?.matBang.length ?? 0, vk: tg?.vachKe.length ?? 0,
    ...(lopMb?.so ?? { matBang: 0, vachKeO: 0, tgMat: 0, tgVach: 0, dinhMon: 0 }),
    vatCan: hinhMbVl ? hinhMbVl.attributes.position.count / 3 : 0,
    cao: (x: number, z: number) => caoMat(x, z),
    dat: (x: number, z: number) => caoTai(d, x, z),
  });
  // ---- KẾT CẤU (ST5g): NỀN MÓNG + sàn, CẦU THANG, CỎ RẢI của studio. Nền móng dựng trên mặt đi sẵn có (gồm mặt bằng của ST4g),
  // cầu thang đặt LÊN sàn nền qua `caoCoNenMong`; sàn vào vật lý bằng lưới (`hinhKcVl`), bậc / lan can / cột bằng hộp (`hopKc`).
  // Cỏ dựng SAU (xem `dungCoKc` ở cuối) vì ô cấm cần cả vật lý - cỏ không có va chạm nên không cần có ngay khung đầu.
  const coKc = Boolean(kcLop && tg && (tg.nenMong.length || tg.cauThang.length || tg.coRai.length));
  const caoTruocKc = (x: number, z: number) => (caoCoMb ? caoCoMb(x, z) : datMat(x, z));
  const lopKc = kcLop && tg && coKc
    ? thuLop('ket-cau', () => kcLop.dungLopKetCau(tg, ranh, caoTruocKc, datMat), null) : null;
  const hinhKcVl: THREE.BufferGeometry | null = lopKc?.vc ?? null;
  const hopKc = lopKc?.hop ?? [];
  if (lopKc) {
    caoCoKc = lopKc.caoSan;
    danhDauBong(lopKc.nhom, true, true);
    canh.add(lopKc.nhom);
    noiVao(vatLieuUot, lopKc.vatLieu.map((m) => ({ m, mau: m.color.clone(), nham: m.roughness, k: 0.74, nhamUot: Math.min(m.roughness, 0.3) })));
  }
  await nghi();
  // ---- HẠ TẦNG THEO TUYẾN (đợt 9 Q11 - Z1): cầu, cống, bờ đất, đường ruộng, rãnh, mương, dây điện, mốc ranh giới (sông đã vào lớp
  // nước ở trên). Một lưới màu theo đỉnh + mặt nước mương + dây; phần đi được / vật cản thành lưới Rapier (`hinhHtVl`).
  let hinhHtVl: THREE.BufferGeometry | null = null;
  if (htLop && tg) thuLop('ha-tang', () => {
    const l = htLop.dungLopHaTang(tg.haTang, (x, z) => caoTai(d, x, z));
    danhDauBong(l.nhom, true, true);
    canh.add(l.nhom);
    hinhHtVl = l.vc;
    if (l.theoTam) theoTam.push(l.theoTam);
  }, undefined);
  if (ctLop) { danhDauBong(ctLop.nhom, true, true); canh.add(ctLop.nhom); }
  (window as any).__congTrinhTs = () => ({ so: tg?.congTrinhTs.length ?? 0, vatCan: ctLop?.vc ? ctLop.vc.attributes.position.count / 3 : 0 });
  (window as any).__haTang = () => ({ tuyen: tg?.haTang.length ?? 0, ho: dlNuoc.ho.length, vatCan: hinhHtVl ? hinhHtVl.attributes.position.count / 3 : 0 });
  await nghi();
  // ---- HƯ HỎNG MẶT ĐƯỜNG (đợt 9 Q11 - Z2): ổ gà / ổ voi / sụt lún / sạt lở - miếng lõm vẽ nổi + XE XÓC (độ lõm trừ vào bốn điểm
  // tiếp đất) + chậm lại. Module nạp trễ; trước khi nạp xong thì không có hiệu ứng.
  let lomHH: (x: number, z: number) => number = () => 0;
  let heSoHH: (x: number, z: number) => number = () => 1;
  if (tg?.huHong.length) {
    const dsHH = tg.huHong;
    void import('../loi/hu-hong').then((H) => {
      const cm = H.taoChiMucHuHong(dsHH);
      lomHH = cm.lom; heSoHH = cm.heSo;
      const vt: number[] = []; const mau: number[] = [];
      for (const h of dsHH) { const l = H.luoiHuHong(h, caoMat, matDuong.tren(h.x, h.z, 0) ? [0.31, 0.32, 0.345] : [0.5, 0.42, 0.3]); for (const v of l.vt) vt.push(v); for (const v of l.mau) mau.push(v); }
      const cl = new THREE.Color();
      for (let i = 0; i < mau.length; i += 3) { cl.setRGB(mau[i], mau[i + 1], mau[i + 2], THREE.SRGBColorSpace); mau[i] = cl.r; mau[i + 1] = cl.g; mau[i + 2] = cl.b; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 }));
      m.name = 'hu-hong';
      m.receiveShadow = true;
      canh.add(m);
    }).catch((e) => baoLop('hu-hong', e));
  }
  (window as any).__huHong = () => ({ so: tg?.huHong.length ?? 0, lom: (x: number, z: number) => lomHH(x, z), heSo: (x: number, z: number) => heSoHH(x, z) });
  // CÔNG TRÌNH CÔNG CỘNG (Phase 6): trụ sở, công an, trạm y tế, trường, chợ, chùa, cổng chào dựng theo `kieu` của đơn vị / tên địa danh.
  // Khối nhà OSM và nhà mẫu nằm trong khuôn viên một công trình bị bỏ (không để hai lớp nhà chồng nhau).
  const lanDuong = (x: number, z: number) => { const g = matDuong.gan(x, z, 60); return g && g.kc < g.ngoai / 2 ? { sau: g.ngoai / 2 - g.kc, x: g.x, z: g.z } : null; };
  const { ds: viTriCongTrinh, soDoi: soCongTrinhDoi } = datCongTrinh(poiGoc, dlDuong.duong, (x, z) => trongXa(ranh, x, z), lanDuong);
  // Đợt 7: studio dời / xoay cả khuôn viên (`cong-trinh.dich`, hệ thế giới).
  if (tg?.congTrinh.size) for (const c of viTriCongTrinh) { const sc = tg.congTrinh.get(c.ma)?.dich; if (sc) { c.x += sc.dx; c.z += sc.dz; c.huong += sc.xoay; } }
  const trongCongTrinh = (x: number, z: number, le = 3) => viTriCongTrinh.some((c) => c.mau !== 'cong-chao' && trongKhuonVien(c, x, z, le));
  const nhaOsm = dlNha.nha.filter((n) => {
    const tx = n.vong.reduce((t, v) => t + v[0], 0) / n.vong.length;
    const tz = n.vong.reduce((t, v) => t + v[1], 0) / n.vong.length;
    // Đợt 5 P5: thêm - không đỉnh nào của khối nhà nằm trong LÒNG đường (dữ liệu OSM lệch vài mét đè lên làn xe).
    return !trongCongTrinh(tx, tz) && !matDuong.tren(tx, tz, 1) && !n.vong.some(([x, z]) => matDuong.trongLong(x, z));
  });
  const luoiNhaOsm = nhaOsm.length ? dungNha(nhaOsm, d) : null;
  if (luoiNhaOsm) canh.add(luoiNhaOsm);
  // Mô hình THÊM bởi studio (đợt 4 Phase D1): mã mô hình = mã trong manifest, bám mặt đi nếu gói không cho độ cao.
  // Nạp xong TRƯỚC khi có thế giới vật lý thì xếp hàng `choVaCham`, có rồi thì thêm ngay (`themVaCham`, gán sau `taoVatLy`).
  const choVaCham: THREE.Object3D[] = [];
  // Đợt 9 Q12: mô hình CHẠY THEO TUYẾN (studio gán) - cập nhật mỗi khung, không làm vật cản.
  let capNhatChay: ((t: number) => void) | null = null;
  let soThemInst = 0;
  const dsThem = tg ? (v.giuThem ? tg.them.filter(v.giuThem) : tg.them) : [];
  if (tg && dsThem.length) {
    void Promise.all([import('../tai-nguyen/quan-ly'), import('../loi/thu-vien')]).then(async ([{ lay, banSaoMau, datNgoai, tiLeNgoai }, TV]) => {
      const chay: Array<{ o: THREE.Object3D; diem: Array<[number, number]>; dai: number[]; toc: number }> = [];
      const vt = { x: 0, z: 0, huong: 0 };
      // Đợt 9 Q12: mô hình từ THƯ VIỆN TÀI NGUYÊN (mã `tn-...`) - tra danh mục ra tệp R2 trước khi nạp.
      if (dsThem.some((t) => t.mo.startsWith('tn-'))) {
        const dm = await layJson<{ data?: Array<{ ma: string; tep: string; tiLe?: number }> }>('/api/tai-nguyen', {});
        datNgoai(Array.isArray(dm.data) ? dm.data : []);
      }
      // Đợt 9 Q15 (W6): mẫu có >= 40 bản -> InstancedMesh (một lượt vẽ mỗi lưới), không vật cản riêng từng bản (thường là cây / đồ nhỏ).
      const demMo = new Map<string, number>(); for (const t of dsThem) demMo.set(t.mo, (demMo.get(t.mo) ?? 0) + 1);
      const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const Yt = new THREE.Vector3(0, 1, 0); const P = new THREE.Vector3(); const S = new THREE.Vector3();
      for (const [mo, n] of demMo) {
        if (n < BAN_GOP) continue;
        const g = await lay(mo); if (!g) continue;
        const ts = dsThem.filter((t) => t.mo === mo && !t.tuyen);
        soThemInst += ts.length;
        const goc = banSaoMau(g); const g0 = goc.getObjectByName('lod0') ?? goc; goc.updateMatrixWorld(true);
        g0.traverse((x) => {
          const m = x as THREE.Mesh; if (!m.isMesh || m.userData.khongVaCham) return;
          const im = new THREE.InstancedMesh(m.geometry, m.material, ts.length);
          ts.forEach((t, i) => { const k = t.co * tiLeNgoai(mo); im.setMatrixAt(i, M.compose(P.set(t.x, t.y ?? caoMat(t.x, t.z), t.z), Q.setFromAxisAngle(Yt, t.xoay), S.set(k, k, k)).multiply(m.matrixWorld)); });
          im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; im.name = `them-inst:${mo}`;
          canh.add(im);
        });
        /*
         * VL1 (11/11/2026) - GỐC LỖI "mô hình đặt ở studio thì đi xuyên qua": nhánh GỘP này trước đây không thêm vật cản nào.
         * Nay suy hình va chạm từ BAO của mẫu (đo MỘT lần) rồi đặt một hộp / trụ cho từng bản - rẻ hơn lưới tam giác của 40+ bản.
         * Mẫu mỏng / thấp (thảm cỏ, vệt sơn) hoặc ghi `userData.vaCham = 'khong'` thì vẫn đi xuyên được.
         */
        const bb = new THREE.Box3().setFromObject(g0);
        const bao = { minX: bb.min.x, minY: bb.min.y, minZ: bb.min.z, maxX: bb.max.x, maxY: bb.max.y, maxZ: bb.max.z };
        const kieu = docKieuVaCham(goc.userData?.vaCham ?? g0.userData?.vaCham, ts.length);
        if (kieu !== 'khong' && Number.isFinite(bao.maxY)) {
          for (const t of ts) {
            const k = t.co * tiLeNgoai(mo);
            if (!dangLamVatCan(bao, k)) continue;
            const dat = { x: t.x, y: t.y ?? caoMat(t.x, t.z), z: t.z, xoay: t.xoay, co: k };
            if (kieu === 'tru') v.vaChamTru?.(truTuBao(bao, dat));
            else v.vaChamHop?.(hopTuBao(bao, dat));
          }
        }
      }
      for (const t of dsThem) {
        if ((demMo.get(t.mo) ?? 0) >= BAN_GOP && !t.tuyen) continue;
        const g = await lay(t.mo);
        if (!g) continue;
        const o = banSaoMau(g);
        o.name = `them:${t.id}`;
        o.position.set(t.x, t.y ?? caoMat(t.x, t.z), t.z);
        o.rotation.y = t.xoay;
        o.scale.setScalar(t.co * tiLeNgoai(t.mo));
        danhDauBong(o, true, true);
        canh.add(o);
        // Đợt 9 Q3 (Z13): mô hình studio CÓ VA CHẠM (lưới tam giác của chính hình) - trước đây người / xe đi xuyên qua.
        if (t.tuyen && t.toc) { chay.push({ o, diem: t.tuyen, dai: TV.daiTichLuy(t.tuyen), toc: t.toc / 3.6 }); continue; }
        v.vaCham?.(o);
      }
      if (chay.length) capNhatChay = (tg0) => { for (const c of chay) { TV.viTriTheoTuyen(c.diem, c.dai, c.toc, tg0, vt); c.o.position.set(vt.x, caoMat(vt.x, vt.z), vt.z); c.o.rotation.y = vt.huong; } };
    }).catch((e) => baoLop('mo-hinh-them', e));
  }
  // Hiệu ứng vùng (đợt 4 Phase D4) - module nạp trễ, chỉ khi gói có vùng.
  let soVatVung = 0;
  if (tg?.vung.length) {
    void import('./vung').then(({ dungVung }) => {
      const v = dungVung(tg.vung, { caoMat, trenDuong: (x, z, le) => matDuong.tren(x, z, le), nha: dlNha.nha });
      canh.add(v.nhom);
      return v.xong.then(() => { v.nhom.traverse(() => { soVatVung += 1; }); });
    }).catch((e) => baoLop('vung', e));
  }
  // Đợt 9 Q14 (TER-06): lớp sơn mặt đất - module nạp trễ, chỉ khi gói có nét sơn.
  let soOSon = 0;
  if (tg?.sonDat.length) void import('./son-dat').then(({ dungLopSonDat }) => { const m = dungLopSonDat(tg.sonDat, caoMat); soOSon = m.userData.soO as number; canh.add(m); }).catch((e) => baoLop('son-dat', e));
  (window as any).__sonDat = () => soOSon;
  (window as any).__vung = () => ({ soVat: soVatVung, nhom: canh.getObjectByName('vung-studio')?.children.length ?? 0 });
  (window as any).__caoTai = (x: number, z: number) => caoTai(d, x, z);
  (window as any).__theGioi = () => ({ coGoi: Boolean(tg), boQua: tg?.boQua ?? [], them: tg?.them.length ?? 0, nha: dlNha.nha.length, duong: dlDuongTho.duong.length });
  // Mô hình THẬT (.glb dựng bằng Blender, `tools/blender/`): cây, nhà mẫu, 9 mẫu công trình. Tệp nào nạp hỏng thì thứ đó dùng lại
  // hình khối. Bộ nạp (`quan-ly.khoiTao`) do người gọi khởi tạo trước; nhân vật / xe của trò chơi nạp SONG SONG ở `main.ts`.
  const moHinh = v.mauMoi ? await import('./mo-hinh').catch(() => null) : null;
  const TEN_CAY: LoaiCay[] = ['thot-not', 'dua', 'xoai', 'tre', 'cay-rung'];
  const [hinhCayDs, hinhNhaDs, hinhCtDs] = moHinh
    ? await Promise.all([
      Promise.all(TEN_CAY.map((l) => moHinh.napHinh(`/models/${l}.glb`))),
      Promise.all(CAC_MAU_NHA.map((m) => moHinh.napHinh(`/models/${m}.glb`))),
      Promise.all(CAC_MAU_CONG_TRINH.map((m) => moHinh.napPhan(`/models/${m}.glb`))),
    ])
    : [[], [], []];
  const hinhCongTrinh: Partial<Record<MauCongTrinh, THREE.BufferGeometry>> = {};
  // Tệp gốc: mặt trước +Z của glTF; mô hình trong bản đồ nhìn về -Z nên quay nửa vòng một lần ở đây.
  // Đợt 7: tệp là các BỘ PHẬN - gộp lại MỘT hình như cũ; khuôn viên nào studio đã sửa thì dựng hình RIÊNG (module nạp trễ).
  const phanCongTrinh: Partial<Record<MauCongTrinh, Array<{ ten: string; hinh: THREE.BufferGeometry }>>> = {};
  CAC_MAU_CONG_TRINH.forEach((m, i) => {
    const p = hinhCtDs[i];
    if (!p || !moHinh) return;
    for (const x of p) x.hinh.rotateY(Math.PI);
    phanCongTrinh[m] = p;
    const h = moHinh.gopPhan(p);
    if (h) hinhCongTrinh[m] = h;
  });
  const hinhRieng = new Map<string, THREE.BufferGeometry>();
  if (tg?.congTrinh.size) {
    const sct = await import('./sua-cong-trinh').catch(() => null);
    for (const c of viTriCongTrinh) {
      const sua = tg.congTrinh.get(c.ma); const p = phanCongTrinh[c.mau];
      if (!sua || !p || !sct || !Object.keys(sua.phan).length) continue;
      const h = sct.dungHinhSua(p, sua.phan);
      if (h) hinhRieng.set(c.ma, h);
    }
  }
  await nghi();
  const congTrinh = dungCongTrinh(viTriCongTrinh, hinhCongTrinh, (x, z) => caoTai(d, x, z), hinhRieng);
  canh.add(congTrinh.nhom);
  danhDauBong(congTrinh.nhom, true, true);
  // BẬC CỔNG + DỐC (Phase 9): công trình có sân cao hơn đất trước cổng thì dựng bậc thang + dốc cho xe; cũng là vật cản thật.
  let hinhBacVl: THREE.BufferGeometry | null = null;
  {
    const vt: number[] = [];
    const mauB: number[] = [];
    for (const c of congTrinh.dat) {
      const k = KICH_CONG_TRINH[c.mau];
      if (!k || c.mau === 'cong-chao') continue;
      const b = dungBacCong({ x: c.x, z: c.z, huong: c.huong, sau: k.sau, rong: k.rong, ySan: c.y + 0.2 }, (x, z) => caoTai(d, x, z));
      noiVao(vt, b.vt); noiVao(mauB, b.mau);
    }
    if (vt.length) {
      datHuongLen(vt);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
      const cl = new THREE.Color();
      g.setAttribute('color', new THREE.Float32BufferAttribute(mauB.map((v, i) => { if (i % 3 === 0) { cl.setRGB(mauB[i], mauB[i + 1], mauB[i + 2], THREE.SRGBColorSpace); } return [cl.r, cl.g, cl.b][i % 3]; }), 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      m.name = 'bac-cong';
      danhDauBong(m, true, true);
      canh.add(m);
      hinhBacVl = g;
    }
  }
  const hinhCay: Partial<Record<LoaiCay, THREE.BufferGeometry>> = {};
  TEN_CAY.forEach((l, i) => { const h = hinhCayDs[i]; if (h) hinhCay[l] = h; });
  const hinhNha: Partial<Record<MauNha, THREE.BufferGeometry>> = {};
  CAC_MAU_NHA.forEach((m, i) => { const h = hinhNhaDs[i]; if (h) hinhNha[m] = h; });
  const layMau = anh ? taoBoLayMau(anh, d) : null;
  // Khu dân cư ven đường: nhà mẫu đặt theo đường OSM + ảnh vệ tinh (xem `loi/khu-dan-cu.ts`), rồi LỌC căn đè lên mặt đường / đè nhau.
  // Kích thước mặt bằng lấy từ hộp bao của chính mô hình .glb.
  const kichNha: Partial<Record<MauNha, KichNha>> = {};
  for (const m of CAC_MAU_NHA) {
    const h = hinhNha[m];
    if (!h) continue;
    h.computeBoundingBox();
    const b = h.boundingBox as THREE.Box3;
    kichNha[m] = { rong: b.max.x - b.min.x, sau: b.max.z - b.min.z, cao: b.max.y - b.min.y, tam: [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2] };
  }
  await nghi();
  const nhaMauTho = Object.keys(hinhNha).length ? sinhNhaVenDuong({
    duong: dlDuong.duong,
    trongXa: (x, z) => trongXa(ranh, x, z),
    trongNuoc: (x, z) => nuoc.mucTai(x, z) !== null,
    doc: (x, z) => docTai(d, x, z),
    xayDung: layMau ? (x, z) => { const [r, g, b] = layMau(x, z); return laDatXayDung(r, g, b); } : () => false,
    tranh: [...poi.map((p): [number, number] => [p.x, p.z]), ...dlNha.nha.map((n): [number, number] => n.vong[0])],
  }, 900).filter((n) => !trongCongTrinh(n.x, n.z, 8) && !trongRuong(n.x, n.z) && !trongCtts(n.x, n.z)) : [];
  const nhaMau = locNhaChong(nhaMauTho, kichNha, (x, z, le) => matDuong.tren(x, z, le));
  // Chỗ có nhà (mẫu + OSM) - cây không mọc sát nhà.
  const oNha = new Map<string, Array<[number, number]>>();
  for (const [x, z] of [...nhaMau.map((n): [number, number] => [n.x, n.z]), ...nhaOsm.flatMap((n) => n.vong)]) {
    const k = `${Math.floor(x / 16)}|${Math.floor(z / 16)}`;
    (oNha.get(k) ?? oNha.set(k, []).get(k)!).push([x, z]);
  }
  const ganNha = (x: number, z: number, r: number): boolean => {
    const [cx, cz] = [Math.floor(x / 16), Math.floor(z / 16)];
    for (let a = cx - 1; a <= cx + 1; a += 1) for (let b = cz - 1; b <= cz + 1; b += 1) for (const q of oNha.get(`${a}|${b}`) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r) return true;
    return false;
  };
  await nghi();
  const cay = layMau ? dungCay({
    d,
    trongXa: (x, z) => trongXa(ranh, x, z),
    trongNuoc: (x, z) => nuoc.mucTai(x, z) !== null,
    rung: (x, z) => { const [r, g, b] = layMau(x, z); return doRung(r, g, b); },
    // Không mọc trên mặt đường (lề 2 m), trong khuôn viên công trình, sát nhà mẫu / nhà OSM.
    cam: (x, z) => matDuong.tren(x, z, 2) || trongCongTrinh(x, z, 2) || ganNha(x, z, 7) || trongRuong(x, z) || trongCtts(x, z),
  }, hinhCay, btSinh) : null;
  if (cay) { canh.add(cay.nhom); danhDauBong(cay.nhom, true, false); }
  // Đợt 9 Q17 (W4.3): RẢI CÂY / ĐÁ từ studio - nạp trễ, InstancedMesh.
  let soRai = 0;
  if (tg?.rai.length) {
    const dsRai = tg.rai;
    void Promise.all([import('./rai'), import('../tai-nguyen/quan-ly')]).then(async ([R, Q]) => {
      if (dsRai.some((r) => r.mau.some((m) => m.startsWith('tn-')))) { const dm = await layJson<{ data?: Array<{ ma: string; tep: string; tiLe?: number }> }>('/api/tai-nguyen', {}); Q.datNgoai(Array.isArray(dm.data) ? dm.data : []); }
      const l = await R.dungLopRai(dsRai, { caoMat, docTai: (x, z) => docTai(d, x, z), trenDuong: (x, z) => matDuong.tren(x, z, 1.5), ganNha: (x, z) => ganNha(x, z, 4) || trongCtts(x, z) }, (ma) => Q.lay(ma));
      danhDauBong(l.nhom, true, false); canh.add(l.nhom); theoTam.push(l); soRai = l.so;
    }).catch((e) => baoLop('rai', e));
  }
  (window as any).__rai = () => soRai;
  // Đợt 9 Q7: cùng phép xét ruộng với lớp lúa (bên dưới) - tuyến qua ruộng có máy cày.
  const vaoRuong: import('../loi/ruong-lua').DauVaoRuong = {
    caoTai: (x, z) => caoTai(d, x, z), docTai: (x, z) => docTai(d, x, z),
    cam: (x, z) => matDuong.tren(x, z, 1.5) || nuoc.mucTai(x, z) !== null || trongCongTrinh(x, z, 3) || ganNha(x, z, 6) || !trongXa(ranh, x, z) || trongCtts(x, z),
    vung: trongRuong,
  };
  await nghi();
  const thamCo = dungThamCo({
    trongXa: (x, z) => trongXa(ranh, x, z),
    trongNuoc: (x, z) => nuoc.mucTai(x, z) !== null,
    doc: (x, z) => docTai(d, x, z),
    rung: layMau ? (x, z) => { const [r, g, b] = layMau(x, z); return doRung(r, g, b); } : () => 0,
  });
  canh.add(thamCo.nhom);
  // Ruộng lúa quanh người chơi trên đất trũng phẳng của đồng bằng (Phase 7); Thấp tắt.
  const ruong = dungRuongLua(vaoRuong);
  canh.add(ruong.nhom);
  const thungRac = thungRacDaSua(datThungRac(dlDuong.duong), btSinh);
  const rac = dungRac(thungRac, caoMat);
  canh.add(rac.nhom);
  const camRac = (x: number, z: number) => matDuong.tren(x, z, 0.3) || nuoc.mucTai(x, z) !== null || trongCongTrinh(x, z, 2) || ganNha(x, z, 2.5);
  // Quán nước (nhà mẫu `quan`) + chợ (địa danh loại chợ): bàn ghế, sạp trái cây, người bán, khách, phục vụ (Phase 11).
  const dsQuan = nhaMau.filter((n) => n.mau === 'quan').map((n) => ({ x: n.x, z: n.z, huong: n.huong, sau: kichNha.quan?.sau ?? 8 }));
  await nghi();
  // ---- HẠ TẦNG (Phase 13): cáp treo, đèn đường + cột điện, bảng tên địa danh, lan can Hồ Thủy Liêm.
  const capTreo = dlCapTreo.diem.length >= 2 ? dungCapTreo(dlCapTreo.diem, (x, z) => caoTai(d, x, z)) : null;
  if (capTreo) {
    canh.add(capTreo.nhom);
    danhDauBong(capTreo.nhom, true, false);
    // CT1: mô hình thật (ga, trụ, cabin của CT1m) nạp TRỄ rồi thay vào chỗ hình khối tạm - đánh dấu bóng LẠI cho lưới mới.
    if (v.mauMoi) void capTreo.napMoHinh().then((ok) => { if (ok) danhDauBong(capTreo.nhom, true, false); }).catch(() => undefined);
  }
  // Đợt 5 P5: số đèn chiếu thật + bóng đổ theo mức đồ họa LÚC KHỞI ĐỘNG (cố định - đổi số đèn là biên dịch lại shader).
  // Cột đèn ở NGÃ BA / NGÃ TƯ: đầu cần gần đường khác hơn đường của mình (cần chĩa vào giữa giao lộ hoặc quay về hè đường kia) - bỏ.
  const denHopLe = (x: number, z: number, tx: number, tz: number) => { const a = matDuong.gan(x, z, 30); const b = matDuong.gan(tx, tz, 30); return Boolean(a && b && b.kc < a.kc); };
  await nghi();
  const venDuong = dungVenDuong(dlDuong.duong, caoMat, DEN_THAT[muc].so, DEN_THAT[muc].bong, denHopLe, btSinh);
  canh.add(venDuong.nhom);
  // Đợt 8 P3 (Y1): cột đèn, cột điện, thùng rác là VẬT CẢN - xe người chơi va dừng lại, người đi bộ tự động đi vòng.
  const luoiVatCan = taoLuoiVatCan([...venDuong.vatCan(), ...thungRac.map((t, i) => ({ x: t.x, z: t.z, r: 0.38, maVat: `thung:${i}` }))]);
  // Đợt 5 P6: bảng tên CỐ ĐỊNH, mặt quay ra đường gần nhất (tính một lần mỗi địa danh) - bản cũ quay theo người chơi mỗi khung.
  const huongBangCache = new Map<string, number>();
  const huongBangTen = (q: { ten: string; x: number; z: number }): number => {
    let h = huongBangCache.get(q.ten);
    if (h === undefined) { const g = matDuong.gan(q.x, q.z, 120); h = g ? Math.atan2(g.x - q.x, g.z - q.z) : 0; huongBangCache.set(q.ten, h); }
    return h;
  };
  // Đợt 8 P1: chỗ cắm bảng - địa danh có khuôn viên thì NGOÀI cổng (`viTriBangCong`), còn lại cạnh cột mốc 3 m như cũ.
  const ctTheoMa = new Map(viTriCongTrinh.filter((c) => c.mau !== 'cong-chao').map((c) => [c.ma, c] as const));
  const poiBang = poi.map((q) => {
    const c = q.toa ? undefined : ctTheoMa.get(q.ma);
    // Đợt 9 Q8 (Y8): điểm KHÔNG có khuôn viên (cơ quan đặt trong nhà dân / nhà OSM) - cắm bảng ở MÉP ĐƯỜNG gần nhất, mặt quay ra đường.
    // Bản cũ cắm cách cột mốc 3 m: cột mốc đơn vị thường nằm giữa tòa nhà nên bảng kẹt trong tường, không ai thấy.
    if (!c) {
      const g = matDuong.gan(q.x, q.z, 60);
      if (!g || g.kc < g.ngoai / 2 + 0.5) return { ten: q.ten, x: q.x + 3, z: q.z };
      const [ux, uz] = [(q.x - g.x) / g.kc, (q.z - g.z) / g.kc];
      const cach = g.ngoai / 2 + 0.9;
      return { ten: q.ten, x: g.x + ux * cach, z: g.z + uz * cach, h: Math.atan2(-ux, -uz) + Math.PI };
    }
    const v = viTriBangCong(c);
    return { ten: q.ten, x: v.x, z: v.z, h: v.huong };
  });
  // ---- BIỂN CỔNG CƠ QUAN (đợt 9 Q8, Y8): in tên + logo lên tấm biển trống của mô hình; nạp trễ (không vào gói khởi động).
  let soBienCong = 0;
  window.setTimeout(() => {
    void Promise.all([import('../loi/bien-cong'), import('./bien-cong')]).then(([L, V]) => {
      const ds: import('./bien-cong').BienCong[] = [];
      for (const c of viTriCongTrinh) {
        const sua = tg?.congTrinh.get(c.ma);
        const kieu = L.kieuBien(c.mau, sua?.kieuBien);
        const dat = congTrinh.dat.find((x) => x.mau === c.mau && Math.hypot(x.x - c.x, x.z - c.z) < 0.5);
        const vt = kieu === 'khong' || !dat ? null : L.viTriBien({ ...c, y: dat.y });
        if (!vt || kieu === 'khong') continue;
        const q = poiGoc.find((p) => p.ma === (sua?.diaDanh ?? c.ma));
        ds.push({ ...vt, kieu, chu: L.chuBien({ studio: sua?.tenCong, donVi: q?.cong?.ten, diaDanh: q?.ten ?? c.ma }), logo: q?.cong?.logo ?? null });
      }
      const lop = V.dungBienCong(ds);
      danhDauBong(lop.nhom, false, true);
      canh.add(lop.nhom);
      soBienCong = lop.so;
    }).catch(() => undefined);
  }, 2500);
  (window as any).__bienCong = () => soBienCong;
  // ---- BIỂN BÁO (đợt 9 Q10, Z11): biển studio đặt + biển "đang thi công" tự có ở hai đầu tuyến mặt "Đang thi công"; nạp trễ.
  let soBienBao = 0;
  const dsBien: Array<{ x: number; z: number; huong: number; kieu: import('../loi/bien-bao').KieuBien; so?: number }> = [...(tg?.bienBao ?? [])];
  const coThiCong = dlDuong.duong.filter((x) => (x as { mat?: string }).mat === 'thi-cong');
  if (dsBien.length || coThiCong.length) {
    window.setTimeout(() => {
      void Promise.all([import('../loi/bien-bao'), import('./bien-bao')]).then(([L, V]) => {
        // ST10g: biển "đang thi công" cũng là bản thể sinh từ mã - studio ẩn / dời được từng cái.
        for (const b of bienThiCongDaSua(coThiCong.flatMap((x) => L.bienThiCong(x.diem, x.rong)), btSinh)) dsBien.push({ ...b, kieu: 'thi-cong' });
        const lop = V.dungBienBao(dsBien.map((b) => ({ ...b, y: caoMat(b.x, b.z) })));
        danhDauBong(lop.nhom, true, false);
        canh.add(lop.nhom);
        soBienBao = lop.so;
      }).catch(() => undefined);
    }, 3000);
  }
  (window as any).__bienBao = () => soBienBao;
  await nghi();
  const diaDanh = dungDiaDanh(poi);
  canh.add(diaDanh.nhom);
  const khuDanCu = nhaMau.length ? dungKhuDanCu(nhaMau, hinhNha, (x, z) => caoTai(d, x, z)) : null;
  if (khuDanCu) { canh.add(khuDanCu.nhom); danhDauBong(khuDanCu.nhom, true, true); }
  // Lan can Hồ Thủy Liêm (Phase 13) là vật cản.
  const lanCan: Array<{ nhom: THREE.Group; x: number; z: number; r: number; vaCham: Float32Array }> = [];
  for (const h of dlNuoc.ho.filter((x) => /thu[ỷy] li[êe]m/i.test(x.ten ?? ''))) {
    const lc = dungLanCan(h.vong, (x, z) => caoTai(d, x, z));
    canh.add(lc.nhom);
    const [cx, cz] = [h.vong.reduce((a, q) => a + q[0], 0) / h.vong.length, h.vong.reduce((a, q) => a + q[1], 0) / h.vong.length];
    lanCan.push({ nhom: lc.nhom, x: cx, z: cz, r: lonNhat(h.vong.map((q) => Math.hypot(q[0] - cx, q[1] - cz))), vaCham: lc.vaCham });
  }
  // ---- CỎ RẢI (ST5g): dựng SAU cùng - ô cấm cần cả lưới đường / nhà / khuôn viên / vật ven đường ở trên, và cần thế giới vật lý
  // (trò chơi gọi `dungCoKc` với hàm dò `vl.camTai` sau khi dựng vật lý; bản đồ gọi với `null`).
  const camCoRe = (x: number, z: number): boolean => matDuong.tren(x, z, 0.6) || nuoc.mucTai(x, z) !== null
    || trongCongTrinh(x, z, 0.5) || ganNha(x, z, 2.5) || luoiVatCan.cham(x, z, 0.4) || trongCtts(x, z);
  const dungCoKc = (camDat: ((x: number, z: number) => boolean) | null): void => { lopKc?.dungCo(camCoRe, camDat); };
  (window as any).__st5g = () => ({
    goiNm: tg?.nenMong.length ?? 0, goiCt: tg?.cauThang.length ?? 0, goiCo: tg?.coRai.length ?? 0,
    ...(lopKc?.so() ?? { nm: 0, ct: 0, co: 0, nenMong: 0, cauThang: 0, tgSan: 0, hopBac: 0, hopLanCan: 0, cotNm: 0, coO: 0, buiCo: 0, doVatLy: 0, lechXa: 0, bacCao: 0 }),
    hop: hopKc.length,
    vatCan: hinhKcVl ? hinhKcVl.attributes.position.count / 3 : 0,
    cao: (x: number, z: number) => caoMat(x, z),
    dat: (x: number, z: number) => caoTai(d, x, z),
  });
  // ST10g: mốc thử - gói sửa bản thể + số / vị trí vật sinh từ mã sau khi đã áp bản sửa (bài thử `tools/thu/dot-st10g.mjs`).
  (window as any).__st10g = () => ({
    an: tg?.anSinh.size ?? 0, sua: tg?.suaSinh.size ?? 0, loai: [...loaiCoSua(btSinh)],
    luoi: { x0: d.x0, z0: d.z0, buoc: d.buoc },
    soDen: venDuong.soDen, soCot: venDuong.soCot, soThung: thungRac.length, soCay: cay?.tongCay ?? 0,
    den: venDuong.vatCan().filter((o) => o.maVat.startsWith('den:')).map((o) => ({ x: o.x, z: o.z, r: o.r })),
    cot: venDuong.vatCan().filter((o) => o.maVat.startsWith('cot:')).map((o) => ({ x: o.x, z: o.z })),
    thung: thungRac.map((t) => ({ x: t.x, z: t.z, huong: t.huong })),
    bien: dsBien.map((b) => ({ x: b.x, z: b.z, kieu: b.kieu })),
    cayQuanh: (x: number, z: number, r: number) => (cay?.quanh(x, z, r, 40) ?? []).map((c) => ({ x: c.x, y: c.y, z: c.z, tiLe: c.tiLe, xoay: c.xoay, loai: c.loai })),
    soVatCan: luoiVatCan.so,
    dat: (x: number, z: number) => caoTai(d, x, z),
    canVat: (x: number, z: number, r: number) => luoiVatCan.cham(x, z, r),
  });
  return {
    caoMat, vatLieuUot, matNuoc, vlNuoc, hinhDuongVl, hinhPcVl, hinhHtVl, hinhBacVl, hinhMbVl, hinhKcVl, hopKc, dungCoKc,
    lomHH: (x: number, z: number) => lomHH(x, z), heSoHH: (x: number, z: number) => heSoHH(x, z),
    capNhatChay: (t: number) => capNhatChay?.(t),
    soThemInst: () => soThemInst, soRai: () => soRai, soVatVung: () => soVatVung,
    viTriCongTrinh, soCongTrinhDoi, trongCongTrinh, nhaOsm, luoiNhaOsm, congTrinh, hinhCongTrinh, hinhNha, kichNha, nhaMauTho, nhaMau, ganNha,
    cay, vaoRuong, thamCo, ruong, thungRac, rac, camRac, dsQuan, capTreo, venDuong, luoiVatCan, poiBang, huongBangTen,
    diaDanh, khuDanCu, lanCan, theoTam,
  };
};
export type TheGioi = Awaited<ReturnType<typeof dungTheGioi>>;
