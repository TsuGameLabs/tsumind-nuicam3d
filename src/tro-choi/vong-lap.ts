/** VÒNG LẶP KHUNG HÌNH: điều khiển, vật lý, camera, xe, NPC, thời tiết, vẽ. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { caoTai } from '../loi/dia-hinh';
import { trongVungChoi, vungRanh } from '../loi/ranh-gioi';
import { muiTenDinhVi } from '../loi/mui-ten-dinh-vi';
import { khoangHo, mucVaCham } from '../loi/ne-vat-can';
import { buocBayToi, buocTheoDuong, datLaiTheoDuong, nenHuy, xoayTheoHuong } from '../loi/bam-de-di';
import { buocGoKet } from '../loi/go-ket';
import { LOP_DK, canNhaDauVao, chanDauVao, giuKhoaChay, huongKhoaChay, lopTheoTrangThai, suyTrangThai } from '../loi/trang-thai-dieu-khien';
import { trenKhong as dangTrenKhong } from '../loi/vong-ra-da';
import { HO_BAY_MIN, banKinhVongDap, buocSanBay, kepChanBay, muiTenRia } from '../loi/dap-dat';
import { mucVienTai } from '../loi/cho-tha';
import { type Ho } from '../loi/nuoc';
import { NHAN_LOAI, poiGanNhat, type Poi } from '../loi/poi';
import { trongVong } from '../loi/gan-toa';
import { HE_SO_TOC_MAT } from '../loi/loai-mat';
import { boKhung, mucSauDoDau } from '../loi/thiet-bi';
import { heSoTocSauVa, kieuDo, loaiCuaMa } from '../loi/pha-huy';
import { laXe, ptDiCung, viTriCho } from '../loi/di-cung';
import { THAM_SO, heSoMay, tamNhanTrenKhong } from '../loi/chat-luong';
import { buocMet } from '../am-thanh/mo-rong';
import { dungNhanVat } from '../the-gioi/nhan-vat';
import { CAC_LOAI_XE, coBanDap, hieuLuc, laHaiBanh, type LoaiXe, KICH_XE } from '../loi/phuong-tien';
import { dongXe, xoayTheoVoLang } from '../the-gioi/mo-hinh-xe';
import type { NhanVatThat } from '../the-gioi/mo-hinh';
import { DAI_MOT_LUOT, canMuBaoHiem, trangThaiNv, type TrangThaiNv } from '../loi/nhan-vat-that';
import { NGAN_SACH_NGUOI } from '../loi/dam-dong';
import { banKinh, trongKhuonVien } from '../loi/cong-trinh';
import { vatChan, type VatCan } from '../loi/giao-thong';
import { HE_SO_TANG_TOC, kmh as sangKmh, thoiGiuToc, tocDinh, tranTheoBien } from '../loi/toc-do';
import { TOC_DO_MAC_DINH } from '../loi/vi-pham';
import { THONG_SO_DEN, dangPhanh, giayLen, huongToiCua, maDenMp, phaLen, trangThaiDen, tuTheChan, viTriGoi, type GoiXe } from '../loi/goi-xe';
import { anhSangLuc, buocGio, chuGio, laGioBatDenXe } from '../loi/thoi-gian';
import { gioBuoi, chuToaDo, sangLonLat } from '../loi/toa-do';
import { datDaiChuAnh } from '../loi/anh-chup';
import { hinhBong } from '../loi/bong-bong';
import { boBongBong, datHinhBong } from '../the-gioi/bong-bong';
import { boCuc, mucFps, mucMang } from '../loi/bo-cuc';
import { capGio, kmhGio, tenHuongGio, tinhGio, type Gio } from '../loi/gio';
import { buocXe, nghiengXe, thamSoXe, tronGoc } from '../loi/lai-xe';
import { TI_LE_NGHIENG_CAMERA, buocLoXo, buocLoXoGoc, deMem, matNguoiLai, matTheoDau, nangCung, nenAnDau, quyGoc } from '../loi/chuyen-canh';
import { THAN_CAY } from '../loi/cay';
import { SO_TRU } from '../loi/vat-ly';
import { KC_BAY_LUI, LECH_VAI, TOC_BAY, TOC_BAY_NHANH, bkVongBay, buocBay, buocDu, buocKcCam, buocLui, huongNhin, kcAnToan, lamMuotKc, phaiCua, type GocNhin, type TuTheBay } from '../loi/camera';
import { datCameraThuBa, datChoiDenXe, lapVongBay, sauKhungCamera } from '../the-gioi/goc-nhin';
import { danhDauBong, doSaoHien } from '../the-gioi/mat-troi';
import { buocTroi, doCauVong, doSangNgay, huongMatTroiThat, phaTrang } from '../loi/bau-troi';
import { datGio, gioTheoThoiTiet, heSoGioCao } from '../the-gioi/gio-nuoc';
import { NGUONG_MET, NGUONG_MO_HOI, buocPhoiNang, buocUot, cuChiMet } from '../loi/thoi-tiet-loi';
import { TAM_MO_HOI_THOAI, cauThu } from '../loi/cskv';
import { CLIP_VAO, HE_SO_BO, buocChuyen, dangBay, datThan, datThanChuyen, laKieuDi, thoiDongTac, tuTheCua, type MaDongTac } from '../loi/dong-tac';
import { docTayCam } from '../loi/tay-cam';
import { KHOA_DA_GHE, KHOA_YEU_THICH, docTap, ghiGhe } from '../loi/so-tay';
import { t } from '../loi/ngon-ngu';
import { buocThan } from '../loi/huong-than';
import { amGiua, khungLap, thanRaTheGioi } from '../loi/lap-chong-chong';
import { chonThietBi } from '../loi/goi-y-thao-tac';
import type { NguCanh } from './ngu-canh';

export const khoiVongLap = (nc: NguCanh) => {
  const { hoi, nhungChoi, kho, manTai, ranh, dlNuoc, mt, anh, dlNha, d, poi, matDuong, nuoc, nguonPoi, dlDuong, boTuDong, khung, ve, canh, bauTroi, bong, troiSao, sTroi, thamVom, vHuongTroi, vMatTroiThat, doDau, apThayDoi, mauMoi, caoMat, heSoHH, luoiVatCan, capTreo, lomHH, vlNuoc, ruong, capNhatChay, rac, camRac, venDuong, lanCan, poiBang, huongBangTen, diaDanh, cay, khuDanCu, theoTam, congTrinh, vatLieuUot, ganNha, trongCongTrinh, thamCo, viTriCongTrinh, nhaMauTho, boNv, boXe, amThanh, thoiTiet, mayThap, xeCo, BAN_KINH_LUA, BAN_KINH_RAC, mauDuoiNuoc, SO_CO, CAY_GAN, BAN_KINH_VEN_DUONG, xe, denNguoiChoi, denChieu, vaoDang, kqDang, mocTheGioi, tatDong, themVatDo, phatManhVo, lxDau, vDauXe, vDauCam, qXeCam, eXeCam, vMatXe, viTriTruoc, tuTheNgoi, kiosk, diemVao, vl, coVaCham, matDuoiNpc, tatDinhNpc, nhieuNguoi, nutXinDi, timChuXe, tenKhac, xuongDiCung, nguoiKhac, muiTen, raDa, vMuiTen, muiTenDap, vDap, may, vung, dk, kichVung, doiCo, hudFps, hudFpsO, hudCao, hudMangO, hudMang, hudGioO, hudGioSo, hudGhi, datCanhBaoRanh, bang, bangTen, bangLoai, bangMoTa, bangLienKet, bangAnh, bangNhan, veDonVi, moTenDiaDanh, trangThai, banDo, tdLl, tdXz, dhGio, dhBuoi, hudToaDo, dongHoTocEl, dhTocSo, dhTocKim, dhTocDen, dongHoToc, dhTocMin, dhTocBien, dhTocGiu, capNhatGoiY, hop, bao, sanTai, dichDen, timDuong, theoDuong, camBamDi, hetGioTim, vDichCuoi, bayToiRa, huyBamDi, khoiTim, tuTheLen, viTriBay, nghiengBay, denNoi, ghiViTri, hopCaiDat, capNhatGhiChu, amThanh2, oNhac, datAmLuong, hopHd, oGio, nhanGio, hopNv, khungXem, denMatNv, vChuyenDich, qChuyenDich, vChoNgoi, lechXem, lechXemTu, giamCdCam, batChuyenCanh, moHopNvNgay, oNhacVp, hienViPham, buocNpc, menuXe, xongLap, menuCheDo, thoiDongTacNay, menuDongTac, hinhDay, day, datNutNguCanh, tienDoTour, dungTour, giamChuyenDong, batTour, datGiuToc, datNutTourDu, choKiosk, album, denFlash, vFlash, mayAnh, loeManHinh, bayVaoAlbum, dsCskv, cskvBiThay, hoiThoai, dlMayChuCskv, hopBanDo, banDoLon, nutYeuThich, nutNghe, coGiong, dungDoc, coHopMo } = nc;
  const [vBay, vPhai, vLenCam, LEN_TROI, mtBay] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Matrix4()];
  const [vTam, vGoc, vPhaiVai, vDinhDau] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const pBayXem = { x: 0, y: 0, z: 0 };
  const vCamThu = new THREE.Vector3();
  const tayLap: import('../the-gioi/mo-hinh').TayDung = { trai: new THREE.Vector3(), phai: new THREE.Vector3(), bamTrai: 0, bamPhai: 0 };
  const [vMuLap, vCanhLap] = [new THREE.Vector3(), new THREE.Vector3()];
  const [vDoNpc, vHuongNpc] = [new THREE.Vector3(), new THREE.Vector3()];
  const vGhiCam = new THREE.Vector3();
  // U2 (b): vectơ tạm cho đèn mặt của khung xem trước nhân vật (không cấp phát trong vòng lặp khung).
  const vLenMat = new THREE.Vector3();
  // CAM1 (c): gốc tia của chùm cầu quét (dùng lại - không cấp phát mỗi khung).
  const vQuet = new THREE.Vector3();
  // CAM1 (d): tư thế camera của tour bay vòng.
  const tuTheBay: TuTheBay = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };
  /** U1: gió hiện thời - MỘT đối tượng dùng lại (`tinhGio` ghi tại chỗ), không cấp phát mỗi lượt đo HUD. */
  const gioDang: Gio = { huong: 0, toc: 0 };
  const nhatKyTuThe: Array<NonNullable<ReturnType<NhanVatThat['tuThe']>>> = [];
  const dangLaiDo = () => ({ huong: Math.round(nc.trangThaiXe.huong * 1000) / 1000, toc: Math.round(nc.trangThaiXe.toc * 100) / 100, lai: Math.round(nc.trangThaiXe.lai * 1000) / 1000 });
  // E2d: tô sáng tòa nhà của điểm đang hiện bảng (nạp trễ lớp three.js lần đầu cần).
  const poiToa = poi.filter((q) => q.toa);
  const trongToaGan = (x: number, z: number): Poi | null => {
    for (const q of poiToa) if (trongVong(x, z, q.toa!.vong) || Math.hypot(q.x - x, q.z - z) < 30) return q;
    return null;
  };
  const datToSang = (q: Poi | null) => {
    if (!q?.toa) { nc.toSang?.dat(null); return; }
    const y0 = q.toa.vong.reduce((m, [x, z]) => Math.min(m, caoTai(d, x, z)), Infinity);
    if (nc.toSang) { nc.toSang.dat(q.toa, y0); return; }
    void import('../the-gioi/to-sang-toa').then((m) => { nc.toSang = m.dungToSangToa(); canh.add(nc.toSang.nhom); if (nc.poiDangHien === q) nc.toSang.dat(q.toa!, y0); }).catch(() => undefined);
  };
  (window as any).__toSangToa = () => (nc.toSang?.nhom.visible ? nc.poiDangHien?.toa?.id ?? null : null);
  /** 40 khung hình đầu: [dt, chân, mặt đất] - cho phép thử dò lỗi lúc khởi động. */
  const nhatKy: Array<[number, number, number]> = [];

  const htmlGoc = document.documentElement;
  /** Một khung. Việc đặt lịch khung kế ở `loi/vong-ben.ts` (main.ts nối) - KHÔNG gọi requestAnimationFrame ở đây. */
  const vong = (bayGio: number): boolean => {
    // T2: nhân vật / hồ sơ chỉ đổi theo thao tác giao diện (không đổi giữa một khung) - đọc getter MỘT lần mỗi khung.
    const nv = nc.nv, nvThat = nc.nvThat, cauHinhNv = nc.cauHinhNv;
    // O2: khóa 30 khung/giây khi pin yếu - bỏ khung TRƯỚC khi tính bước thời gian (khung sau nhận đủ dt).
    const tranKhung = nc.tranFpsRanh > 0 ? (nc.khoaFps > 0 ? Math.min(nc.khoaFps, nc.tranFpsRanh) : nc.tranFpsRanh) : nc.khoaFps;
    if (boKhung(bayGio, nc.truoc, tranKhung)) return false;
    if (nc.manDen) { nc.truoc = -1; return false; }
    const dt = nc.truoc < 0 ? 0 : Math.min(0.1, Math.max(0, (bayGio - nc.truoc) / 1000));
    nc.truoc = bayGio;
    // U4 (c): rảnh 15 phút phủ tối + hạ trần khung hình, 30 phút DỪNG VẼ + nhả Wake Lock (`loi/ranh-roi.ts`).
    const phaRoi = nc.benDiDong.apRanh(dt);
    nc.tranFpsRanh = phaRoi.tranFps;
    if (phaRoi.dungVe) return false;
    // Chế độ chụp ảnh (F1): THẾ GIỚI ĐÓNG BĂNG - chỉ camera của chế độ ảnh chạy, vẽ rồi sang khung sau.
    if (nc.cheDoAnh) { nc.cheDoAnh.khung(dt); nc.cheDoAnh.veKhung(); return true; }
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
      ? { ngang: tayCam.ngang || dk.ngang, doc: tayCam.doc || dk.doc, chay: tayCam.chay || dk.chay || nc.tangTocCham, nhay: tayCam.nhay || dk.nhay }
      : { ngang: dk.ngang, doc: dk.doc, chay: dk.chay || nc.tangTocCham, nhay: dk.nhay };
    // U3: MÁY TRẠNG THÁI ĐIỀU KHIỂN (`loi/trang-thai-dieu-khien.ts`) - một nguồn cho "ai đang nắm nhân vật"; mỗi lượt BÀN GIAO
    // nhả sạch đầu vào đang giữ (gốc hai lỗi: gọi xe rồi bấm di chuyển thì đơ, khóa chạy + gọi xe thì xe tự tăng tốc).
    const ttDk = suyTrangThai({
      diCap: nc.diCap !== null,
      bay: (!nc.tour && nc.cheDoDC === 'bay') || nc.du !== null,
      goiXe: nc.goiXe?.pha ?? null,
      trenXe: nc.phuongTien !== 'di-bo' || nc.diCung !== null,
      tuChay: dk.tuChay,
    });
    if (ttDk !== nc.ttDieuKhien) {
      const banGiao = canNhaDauVao(nc.ttDieuKhien, ttDk);
      nc.ttDieuKhien = ttDk;
      // Chỉ lượt BÀN GIAO quyền điều khiển mới nhả sạch: `di-bo` <-> `chay-khoa` là thao tác của chính người chơi.
      if (banGiao) { dk.nhaHet(); vao.ngang = 0; vao.doc = 0; vao.chay = false; vao.nhay = false; }
      const lop = lopTheoTrangThai(ttDk);
      for (const l of LOP_DK) vung.classList.toggle(l, lop[l]);
    }
    // Hoạt cảnh (chờ xe / lên xe / cáp treo): trò chơi đang đưa nhân vật đi - chặn đầu vào.
    if (chanDauVao(ttDk)) { vao.ngang = 0; vao.doc = 0; vao.chay = false; vao.nhay = false; }
    // Chạy tự động (khóa ở cần điều khiển): chạy thẳng theo hướng camera, vẫn bẻ lái được bằng cách kéo xoay góc nhìn.
    else if (dk.tuChay && !tayCam.coDung) { vao.ngang = 0; vao.doc = 1; vao.chay = true; }
    if (dk.tuChay && !giuKhoaChay(ttDk)) dk.tuChay = false; // U3: khóa chạy chỉ sống khi đi bộ trên mặt đất
    dk.xoay -= tayCam.xoayNgang * dt * 2.2;
    dk.ngang90 = Math.min(1.35, Math.max(-1, dk.ngang90 + tayCam.xoayDoc * dt * 1.4));
    // U5: hoạt cảnh lắp chong chóng - phím đi / cần điều khiển / nhảy = bỏ qua. H2: thứ nhất - mắt theo dòng thời gian (cúi nhìn tay).
    if (nc.lap) {
      const truoc = nc.lap.t;
      nc.lap.t += dt;
      if (Math.hypot(vao.doc, vao.ngang) > 0.2 || vao.nhay) xongLap();
      else {
        for (const a of amGiua(truoc, nc.lap.t, nc.lap.giam)) amThanh2.amLap(a);
        nc.kLap = khungLap(nc.lap.t, { cao: cauHinhNv.cao, giam: nc.lap.giam });
        if (nc.lap.gocTruoc === 'thu-nhat' && nc.gocNhin === 'thu-nhat') {
          dk.xoay = nc.lap.xoay0; dk.ngang90 = nc.lap.ngang0 + (nc.kLap.matNgang - nc.lap.ngang0) * nc.kLap.matTron; dk.lucKeo = performance.now();
        }
        if (nc.kLap.xong) xongLap();
      }
    }
    // `bay` = đang bay tự do; `goc` = góc nhìn đang dùng (tham quan tự động luôn thứ ba). `dangDu` = đang thả dù.
    const bay = !nc.tour && nc.cheDoDC === 'bay';
    const goc: GocNhin = nc.tour ? 'thu-ba' : nc.gocNhin;
    const dangDu = !nc.tour && nc.du !== null;
    // Nằm trườn (giữ C): chỉ khi đi bộ trên mặt đất.
    const truon = dk.truon && !bay && !dangDu && nc.phuongTien === 'di-bo' && !vl.dangBoi();
    if (nc.cheDoGio !== 'co-dinh') { nc.gio = buocGio(nc.cheDoGio, nc.gio, dt, new Date()); const v = nc.gio.toFixed(2); if (v !== hudToaDo.oGio) { hudToaDo.oGio = v; oGio.value = v; } } else hudToaDo.oGio = '';
    const chuGioNay = chuGio(nc.gio);
    if (chuGioNay !== hudToaDo.nhanGio) { hudToaDo.nhanGio = chuGioNay; nhanGio.textContent = chuGioNay; }
    // Đang bay tự do thì phím đi điều khiển CAMERA, nhân vật đứng yên.
    let huong = dung || bay ? { x: 0, z: 0 } : { x: vao.ngang * cos - vao.doc * sin, z: -vao.ngang * sin - vao.doc * cos };
    // U3 (f) KHÓA CHẠY: hướng đi bám góc camera MỖI KHUNG - chạm-kéo xoay góc nhìn là nhân vật vòng theo (hướng thân cũng đọc từ
    // `huong` nên đi theo). Đặt lại ở đây để không lệ thuộc `vao` (bấm-để-đi / tay cầm có thể đã ghi vào `huong`).
    if (dk.tuChay && !dung && !bay && !tayCam.coDung) { const k = huongKhoaChay(dk.xoay); huong = { x: k.x, z: k.z }; }
    // H3: BẤM ĐỂ ĐI - phím / cần / nhảy / chạy tự động chạm vào là hủy; đổi góc nhìn, lên xe, mở hộp, đổi đi bộ <-> bay cũng hủy.
    if (nc.bamDi) {
        if (nenHuy(vao.ngang, vao.doc, vao.nhay) || dk.tuChay || goc !== 'thu-ba' || dung || nc.goiXe || nc.lap || nc.phuongTien !== 'di-bo' || nc.bamDi.bay !== bay || vl.dangBoi()) huyBamDi();
      else if (nc.bamDi.pha === 'tim') {
        // Tìm đường trải nhiều khung: tối đa 2 ms mỗi khung.
        nc.hanTim = performance.now() + 2;
        const kq = timDuong.buoc(camBamDi, hetGioTim);
        if (kq === 'khong') { bao(t('Không tìm được đường tới chỗ đó')); huyBamDi(); }
        else if (kq !== 'dang') {
          datLaiTheoDuong(theoDuong);
          nc.bamDi.pha = 'di';
          if (kq === 'gan') bao(t('Không tới được đúng chỗ đó - đi tới chỗ gần nhất'));
          if (hoi<HTMLInputElement>('#duong-cham').checked) { const q = vl.viTri(); dichDen.datDuong(q.x, q.z, timDuong.diem, timDuong.soDiem(), sanTai); }
        }
      } else if (nc.bamDi.pha === 'di') {
        const q = vl.viTri();
        buocTheoDuong(theoDuong, timDuong.diem, timDuong.soDiem(), q.x, q.z, dt);
        if (theoDuong.ket) { bao(t('Bị vướng đường - đã dừng lại')); huyBamDi(); }
        else if (theoDuong.xong) {
          // Đích xa hơn ô lưới: tới mép thì tìm tiếp từ chỗ mới.
          if (nc.bamDi.xa && nc.bamDi.lap < 8 && Math.hypot(nc.bamDi.x - q.x, nc.bamDi.z - q.z) > 2) { nc.bamDi.lap += 1; khoiTim(nc.bamDi); } else huyBamDi();
        } else {
          huong = { x: theoDuong.hx, z: theoDuong.hz };
          vao.chay = vao.chay || theoDuong.chay;
          // Mắt quay dần theo hướng đi, trừ lúc người chơi vừa kéo nhìn quanh.
          if (performance.now() - dk.lucKeo > 1200) dk.xoay = tronGoc(dk.xoay, xoayTheoHuong(theoDuong.hx, theoDuong.hz), dt * 3);
        }
      }
    }
    /*
     * GỌI XE (đợt 4 Phase A5). U3 BỎ lối "người chơi tự đi = lên luôn" - đó là lỗi ĐƠ (phương tiện đổi giữa hoạt cảnh, người
     * một chỗ xe chỗ khác). Nay `cho-xe` / `len-xe` chặn đầu vào; muốn thôi thì chọn "Đi bộ". Vào nước / bay vẫn hủy lượt gọi.
     */
    if (nc.goiXe) {
      nc.goiXe.t += dt;
      // Ngồi vào xe: đặt xe + người đúng chỗ đỗ, đổi sang lái (đợt 9 Q2).
      const ngoiVao = (g: GoiXe) => {
        denNoi(g.den[0], g.den[1]); nc.trangThaiXe = { ...nc.trangThaiXe, huong: g.huong, toc: 0 }; nc.phuongTien = g.loai; nc.goiXe = null; menuXe.dongBo();
        if (g.pha === 'len') batChuyenCanh(2, 0);
        nc.xoayLen = null;
      };
      if (bay || vl.dangBoi()) {
        nc.goiXe = null; nc.xoayLen = null; menuXe.dongBo();
      } else if (nc.goiXe.pha === 'len') {
        nc.goiXe.tLen = (nc.goiXe.tLen ?? 0) + dt;
        if (nc.goiXe.tLen >= giayLen(nc.goiXe.loai)) ngoiVao(nc.goiXe);
      } else if (viTriGoi(nc.goiXe).toi) {
        nc.goiXe.pha = 'di';
        const q0 = vl.viTri();
        const h = huongToiCua(nc.goiXe, q0.x, q0.z);
        if (h) huong = h;
        else {
          // Tới cửa: bắt đầu hoạt cảnh lên xe - chỗ ngồi đo từ mốc `yen` của xe đang đỗ; camera quay dần ra SAU xe.
          nc.goiXe.pha = 'len'; nc.goiXe.tLen = 0; nc.goiXe.tuCho = [q0.x, q0.z]; nc.goiXe.huongTu = nv.rotation.y;
          const xg = xe[nc.goiXe.loai];
          if (xg.moc?.yen) {
            xg.nhom.updateMatrixWorld(true);
            const w = xg.nhom.localToWorld(vChoNgoi.copy(xg.moc.yen));
            nc.goiXe.cho = [w.x, w.z];
            nc.goiXe.nangCuoi = w.y - caoMat(q0.x, q0.z) - 0.53 * cauHinhNv.cao;
          }
          const lech = quyGoc(nc.goiXe.huong - dk.xoay);
          nc.xoayLen = { tu: dk.xoay, den: dk.xoay + lech, ngTu: dk.ngang90, t: 0, dai: giayLen(nc.goiXe.loai) + 0.35 };
        }
      }
    }
    if (nc.xoayLen) {
      nc.xoayLen.t = Math.min(1, nc.xoayLen.t + dt / nc.xoayLen.dai);
      const e = deMem(nc.xoayLen.t);
      dk.xoay = nc.xoayLen.tu + (nc.xoayLen.den - nc.xoayLen.tu) * e;
      dk.ngang90 = nc.xoayLen.ngTu + (0.25 - nc.xoayLen.ngTu) * e;
      if (nc.xoayLen.t >= 1) nc.xoayLen = null;
    }
    const dangBo = nc.dongTac === 'bo' && !vl.dangBoi();
    if (truon || dangBo) vao.chay = false;
    if (nc.dongTac !== 'khong' && (thoiDongTac({ ngang: vao.ngang, doc: nc.bamDi?.pha === 'di' ? 1 : vao.doc, nhay: vao.nhay, truon: dk.truon, tuChay: dk.tuChay }, laKieuDi(nc.dongTac)) || bay || dangDu || nc.phuongTien !== 'di-bo')) {
      thoiDongTacNay(); menuDongTac.dongBo();
    }
    const dongTacDang = nc.dongTac !== 'khong' && !nc.tour && !vl.dangBoi();
    if (dongTacDang) nc.phaDongTac += dt * ((2 * Math.PI) / (14 / 24));
    // Chuyển tiếp nằm / ngồi xuống - đứng dậy (đợt 9 Q2): lúc đứng dậy người chưa đi / nhảy được; lên xe / bay / xuống nước thì bỏ.
    if (dongTacDang) { nc.kVao = buocChuyen(tuTheCua(nc.dongTac as MaDongTac), nc.kVao, dt, false); nc.raTu = null; }
    else if (nc.raTu) {
      nc.kVao = buocChuyen(tuTheCua(nc.raTu), nc.kVao, dt, true);
      if (nc.kVao <= 0 || bay || dangDu || nc.phuongTien !== 'di-bo' || vl.dangBoi() || nc.tour) {
        nc.raTu = null; nc.kVao = 0;
        if (nc.choSau) { nc.dongTac = nc.choSau; nc.phaDongTac = 0; nc.choSau = null; menuDongTac.dongBo(); }
      }
    } else nc.kVao = 0;
    if (nc.raTu) { huong = { x: 0, z: 0 }; vao.nhay = false; }
    // Nhảy CO CHÂN: bấm nhảy khi đang đứng đất đi bộ thì phát một lượt hoạt ảnh `nhay`.
    nc.henNhay = Math.max(0, nc.henNhay - dt);
    if (vao.nhay && !dung && !bay && !dangDu && !truon && nc.phuongTien === 'di-bo' && vl.dangDungDat() && !vl.dangBoi() && nc.henNhay === 0) nc.henNhay = DAI_MOT_LUOT.nhay;
    // BAY: phím đi điều khiển người bay (đầu ở `viTriBay`) - cập nhật TRƯỚC khi đặt thân và camera, không thì thân trễ một khung
    // (bay nhanh 160 m/giây là trễ vài mét). Không ra khỏi xã: ra ngoài thì giữ vị trí ngang, chỉ đổi độ cao.
    const lenBay = vao.nhay || nc.bayLenCham;
    const xuongBay = dk.truon || nc.bayXuongCham;
    if (bay && !dung) {
      const hoMat = cauHinhNv.cao * 0.93 + HO_BAY_MIN;
      const moi = buocBay(viTriBay, dk.xoay, dk.ngang90, { ngang: vao.ngang, doc: vao.doc, len: lenBay, xuong: xuongBay, nhanh: vao.chay }, dt, sanTai, hoMat);
      if (trongVungChoi(ranh, moi.x, moi.z)) viTriBay.set(moi.x, moi.y, moi.z); else viTriBay.y = Math.max(sanTai(viTriBay.x, viTriBay.z) + hoMat, moi.y);
      // H3: bấm để đi khi bay - bay THẲNG tới trên điểm bấm, giữ độ cao (sàn lơ lửng vẫn kẹp bên dưới), tới nơi thì lơ lửng.
      if (nc.bamDi?.pha === 'bay') {
        const toi = buocBayToi(viTriBay.x, viTriBay.z, nc.bamDi.x, nc.bamDi.z, vao.chay ? TOC_BAY_NHANH : TOC_BAY * 1.5, dt, bayToiRa);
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
      nc.sanHoBay = dung ? nc.sanHoBay : buocSanBay(nc.sanHoBay, yChan - yMat, xuongBay, lenBay);
      viTriBay.y = kepChanBay(yChan, yMat, nc.sanHoBay, dt) + cauHinhNv.cao * 0.93;
    }
    // Tham quan tự động: tới giờ thì nhảy sang địa danh kế; trong lúc đó camera tự xoay, người chơi không điều khiển.
    if (nc.tour) {
      const kq = nc.tour.buoc(dt);
      if (kq === 'het') { dungTour(); if (nc.tourCuaKiosk) batTour(); }
      // CAM1 (d): tour BAY VÒNG trên công trình (đỉnh + 25 m) chứ không đứng dưới đất; nhân vật vẫn dịch tới để lúc dừng là
      // đứng ngay tại địa danh.
      else if (kq) { denNoi(kq.x + 5, kq.z); nc.tourBay = lapVongBay(kq, caoMat, (x, z, y) => vl.matDuoi(x, z, y), viTriCongTrinh); }
      if (nc.tour) {
        if (nc.tourBay && !giamChuyenDong) nc.tourBay.t += dt;
        const v = nc.tour.viTri();
        tienDoTour.textContent = `${t('Điểm')} ${v.so} / ${v.tong}`;
      }
    }
    if (kiosk && !nc.tour && poi.length > 0) {
      nc.giayRoi += dt;
      if (nc.giayRoi > choKiosk) {
        // Đóng mọi hộp thoại người trước để lại rồi chạy tour.
        for (const h of [hop, hopCaiDat, hopBanDo, hopNv, hopHd]) if (h.open) h.close();
        nc.tourCuaKiosk = true;
        batTour();
      }
    }
    const ptDung = hieuLuc(nc.phuongTien, vl.dangBoi());
    const xemNv = hopNv.open || nc.nvSapMo;
    if (nc.xoayMo) {
      nc.xoayMo.t = nc.xoayMo.dai <= 0 ? 1 : Math.min(1, nc.xoayMo.t + dt / nc.xoayMo.dai);
      const e = deMem(nc.xoayMo.t);
      dk.xoay = nc.xoayMo.tu + (nc.xoayMo.den - nc.xoayMo.tu) * e;
      dk.ngang90 = nc.xoayMo.ngTu + (0.2 - nc.xoayMo.ngTu) * e;
      dk.lucKeo = performance.now() + 1e9;
      if (nc.xoayMo.t >= 1 && !nc.chuyen) { nc.xoayMo = null; moHopNvNgay(); }
    }
    // ---- LÁI XE (`loi/lai-xe.ts`): xe có hướng + tốc độ + góc lái riêng. Tiến / lùi = ga; trái / phải = bẻ lái; phím cách = phanh tay.
    // Đang tham quan tự động / bay tự do / mở hộp thoại thì nhả ga (xe trôi rồi dừng).
    const dangLai = ptDung !== 'di-bo';
    { const q = vl.viTri(); buocNpc(dt, q.x, q.z, !dangLai && nc.cheDoDC !== 'bay' && !nc.du && !nc.tour);
      // Quãng đường cho sổ cái điểm (E2): bỏ bước nhảy > 15 m trong một khung (dịch chuyển, vào lại trang), không tính bay / tham quan tự động.
      if (nc.viTriQd && nc.cheDoDC !== 'bay' && !nc.tour) { const b = Math.hypot(q.x - nc.viTriQd.x, q.z - nc.viTriQd.z); if (b < 15) nc.metQd += b; }
      nc.viTriQd = { x: q.x, z: q.z };
      if (nc.metQd >= 200) { nc.ghiSuKien({ loai: 'quang-duong', met: Math.round(nc.metQd), laiXe: dangLai }); nc.metQd = 0; } }
    // Vật lý chỉ nhận bước tối đa 1/20 giây: máy chậm (khung hình dài tới 0,1 giây) thì chia thành nhiều bước con - trước đây máy
    // dưới 20 khung/giây đi CHẬM hơn thật (đo: còn một nửa ở 2 khung/giây).
    const soBuoc = Math.max(1, Math.ceil(dt / 0.05));
    if (dangLai !== nc.laiTruoc || (dangLai && ptDung !== nc.ptTruoc)) {
      // Vừa lên xe / đổi xe: xe quay theo hướng nhân vật đang nhìn, đứng yên; thân va chạm to theo bề ngang xe.
      // MP2: vừa NHẬN tay lái từ người khác -> xe chạy TIẾP (hướng + tốc độ cuối của xe), không đứng sững giữa đường.
      nc.trangThaiXe = { huong: nc.nhanLai?.huong ?? nv.rotation.y, toc: nc.nhanLai?.toc ?? 0, lai: 0 };
      nc.nhanLai = null;
      nc.diChung.dongBoLai(dangLai ? (ptDung as LoaiXe) : null);
      vl.datBanKinh(dangLai ? KICH_XE[ptDung as LoaiXe].rong / 2 : 0.3);
      nc.laiTruoc = dangLai; nc.ptTruoc = ptDung;
    }
    nc.biChanTruoc = false;
    if (dangLai) {
      const ts = thamSoXe(ptDung as LoaiXe);
      const tuDo = !dung && !nc.tour && !bay;
      // Biển tốc độ của đoạn đang đi: 4 lần / giây, CÙNG nguồn với bộ nhắc vượt tốc độ (gói thế giới, không có thì theo cấp đường).
      nc.demGioiHan -= dt;
      if (nc.demGioiHan <= 0) {
        nc.demGioiHan = 0.25;
        const q = vl.viTri();
        const g = matDuong.gan(q.x, q.z, 20);
        nc.gioiHanDang = g ? g.tocDo ?? TOC_DO_MAC_DINH[g.cap] ?? 40 : null;
        nc.toiThieuDang = g?.tocMin ?? null;
        // Đợt 9 Q10 (Z6): mặt lầy / cát / đất / đang thi công làm xe chậm lại (nhựa, bê tông như cũ).
        nc.heSoMatDang = g?.mat ? HE_SO_TOC_MAT[g.mat] : 1;
      }
      // MP2: tài xế đã nhận "đề nghị dừng" của khách -> nhả ga + phanh tới khi xe đứng (`di-chung-xe.ts` giữ luật).
      const dungKhach = nc.diChung.lenhDung(nc.trangThaiXe.toc, vao.doc);
      const phanhNgay = (tuDo && (vao.nhay || dk.phanh)) || dungKhach;
      if (nc.giuToc !== null && (!tuDo || thoiGiuToc({ phanh: phanhNgay, ga: vao.doc, toc: nc.trangThaiXe.toc, giu: nc.giuToc }))) datGiuToc(false);
      const tran0 = tranTheoBien(nc.batGioiHan, nc.gioiHanDang);
      // Đợt 9 Q11 (Z2): đi qua ổ gà / sụt lún / sạt lở thì chậm thêm (tra mỗi khung - ổ gà chỉ nửa mét, 4 lần / giây sẽ trượt qua).
      const heSoMat = nc.heSoMatDang * heSoHH(nv.position.x, nv.position.z);
      const tran = heSoMat < 1 ? Math.min(tran0 ?? Infinity, tocDinh(ptDung as LoaiXe) * heSoMat) : tran0;
      nc.trangThaiXe = buocXe(nc.trangThaiXe, {
        ga: tuDo && !dungKhach ? vao.doc : 0, lai: tuDo ? -vao.ngang : 0, nhanh: vao.chay && !dungKhach, phanhTay: phanhNgay,
        heSoNhanh: HE_SO_TANG_TOC[ptDung as LoaiXe], tran, giu: nc.giuToc, goKet: nc.choLuiTuDo,
      }, dt, ts);
      const [fx, fz] = [-Math.sin(nc.trangThaiXe.huong), -Math.cos(nc.trangThaiXe.huong)];
      // Phía trước / phía SAU (đang lùi) là người hay xe tự động: xe DỪNG, không đâm xuyên (đợt 3 ngày 14/10/2026: trước đây chỉ
      // chặn khi tiến - lùi xe là xuyên qua người và xe khác).
      const kich = KICH_XE[ptDung as LoaiXe];
      const lui = nc.trangThaiXe.toc < 0;
      const [hx, hz] = lui ? [-fx, -fz] : [fx, fz];
      // Phát hiện vi phạm (đợt 4 Phase D6): 10 lần/giây, bộ phát hiện nạp trễ.
      if (nc.boViPham && oNhacVp.checked && !nc.tour) {
        nc.demVp += dt;
        if (nc.demVp >= 0.1) {
          nc.demVp = 0;
          const q = vl.viTri();
          for (const v of nc.boViPham.buoc({ t: performance.now() / 1000, x: q.x, z: q.z, toc: Math.abs(nc.trangThaiXe.toc), fx: hx, fz: hz, laiXe: true, xe: xeCo.soDo().gan })) hienViPham(v);
        }
      }
      if (nc.muc !== 'thap' && Math.abs(nc.trangThaiXe.toc) > 0.2) {
        const q0 = vl.viTri();
        // Người đi bộ: vẫn phanh sớm (vùng phanh) - không bao giờ tông người.
        if (vatChan({ x: q0.x, z: q0.z, fx: hx, fz: hz, rong: kich.rong, dai: kich.dai, toc: 0 }, nc.nguoi?.vatCan() ?? [])) { nc.trangThaiXe.toc = 0; nc.biChanTruoc = true; }
      }
      // Đợt 8 P3 (Y1, Y6): xe khác / cột đèn / cột điện / thùng rác - tới SÁT được (không còn dừng cách 2,5 m), CHẠM thì va: dừng
      // (chạm nhẹ) hoặc nảy lùi + mảnh vỡ văng (va mạnh). Thân hộp gần đúng (`khoangHo`), đo ở vị trí của bước kế tiếp.
      if (Math.abs(nc.trangThaiXe.toc) > 0.05) {
        const q0 = vl.viTri();
        const chieu = Math.sign(nc.trangThaiXe.toc);
        const buoc = nc.trangThaiXe.toc * dt;
        const xeNc = { x: q0.x + hx * buoc, z: q0.z + hz * buoc, fx: hx * chieu, fz: hz * chieu, rong: kich.rong, dai: kich.dai, toc: 0 };
        let va: VatCan | null = null;
        for (const v of xeCo.vatCan()) if (khoangHo(xeNc, v) < 0) { va = v; break; }
        if (!va) for (const v of luoiVatCan.quanh(q0.x, q0.z, kich.dai + 2, 12)) if (khoangHo(xeNc, v) < 0) { va = v; break; }
        // Đợt 9 Q6 (Z24): thùng rác / cột có mã -> tông ĐỔ được (văng, vỡ, cong) theo tốc độ; báo cả phòng chơi.
        const loaiDo = va && 'maVat' in va && typeof va.maVat === 'string' ? loaiCuaMa(va.maVat) : null;
        const kieu = loaiDo ? kieuDo(loaiDo, Math.abs(nc.trangThaiXe.toc)) : null;
        if (va && loaiDo && kieu && kieu !== 'rung') {
          const ma = (va as unknown as { maVat: string }).maVat;
          const toc = Math.abs(nc.trangThaiXe.toc);
          const v = { ma, loai: loaiDo, kieu, x0: va.x, z0: va.z, vx: hx * chieu * toc, vz: hz * chieu * toc, t0: nhieuNguoi.dongHo() };
          themVatDo(v);
          nhieuNguoi.guiDoVat({ ma, x: v.x0, z: v.z0, vx: v.vx, vz: v.vz });
          if (kieu !== 'xe-dich') phatManhVo(va.x, caoMat(va.x, va.z) + 0.5, va.z, hx * chieu, hz * chieu, toc);
          nc.demVaCham += 1;
          nc.trangThaiXe.toc *= heSoTocSauVa(kieu);
          // NPC2: tông đổ CỘT -> modal "Xử lý thế nào?" (gọi thợ / báo điện lực / gọi Công an xã / chờ / bỏ đi).
          if (kieu === 'cong') { nc.biChanTruoc = true; nc.suCo.tongCot(loaiDo === 'cot' ? 'cot' : 'den', va.x, va.z); }
        } else if (va) {
          const muc = mucVaCham(Math.abs(nc.trangThaiXe.toc));
          if (muc > 0) {
            const [ox, oz] = [(q0.x + va.x) / 2, (q0.z + va.z) / 2];
            phatManhVo(ox, caoMat(ox, oz) + 0.6, oz, hx * chieu, hz * chieu, Math.abs(nc.trangThaiXe.toc));
            nc.demVaCham += 1;
          }
          nc.trangThaiXe.toc = muc === 2 ? -nc.trangThaiXe.toc * 0.2 : 0;
          nc.biChanTruoc = true;
        }
        // VL1 (c) GỠ KẸT XE (`loi/go-ket.ts`): kẹt liên tục 1 giây -> đẩy ra theo pháp tuyến + cho lùi / xoay tại chỗ 1,6 giây.
        const go = buocGoKet(nc.ketXe, { ga: vao.doc, toc: nc.trangThaiXe.toc, cham: nc.biChanTruoc }, dt);
        nc.choLuiTuDo = go.choLui;
        if (go.day > 0 && va) {
          const L = Math.hypot(q0.x - va.x, q0.z - va.z) || 1;
          vl.dichChuyen(q0.x + ((q0.x - va.x) / L) * go.day, vl.chan(), q0.z + ((q0.z - va.z) / L) * go.day);
          nc.trangThaiXe.toc = 0;
          bao(t('Đã gỡ xe ra khỏi chỗ kẹt - lùi lại rồi đi tiếp.'));
        }
      }
      // MŨI / ĐUÔI XE KHÔNG LẤN VÀO TƯỜNG: thân va chạm là viên nang to theo bề NGANG xe, nên mũi xe dài hơn thò qua tường (lỗi người
      // dùng báo 14/10). Dò ba tia (giữa + hai góc) theo chiều đang chạy, chỉ tính mặt dốc đứng - ta luy, dốc đường không chặn.
      if (Math.abs(nc.trangThaiXe.toc) > 0.05) {
        const q0 = vl.viTri();
        const buoc = Math.abs(nc.trangThaiXe.toc) * dt;
        const can = kich.dai / 2 + buoc + 0.12;
        const [px0, pz0] = [-hz, hx];
        vTam.set(hx, 0, hz);
        for (const lech of [0, -0.45, 0.45]) {
          vGoc.set(q0.x + px0 * kich.rong * lech, vl.chan() + 0.75, q0.z + pz0 * kich.rong * lech);
          // Đợt 9 Q6: bỏ qua trụ cột / thùng rác ven đường - chúng có phép tông riêng (đổ / cong) ở trên.
          const cham = vl.tiaTuong(vGoc, vTam, can, true);
          if (cham !== null && cham < can) { nc.trangThaiXe.toc = 0; nc.biChanTruoc = true; break; }
        }
      }
      const q1 = vl.viTri();
      for (let k = 0; k < soBuoc; k += 1) vl.buocVanToc(dt / soBuoc, fx * nc.trangThaiXe.toc, fz * nc.trangThaiXe.toc);
      // Đâm vào tường / nhà: quãng đi thật ngắn hơn hẳn quãng muốn đi -> tốc độ của xe rút về tốc độ thật (không "ủi" mãi vào tường).
      if (dt > 0 && Math.abs(nc.trangThaiXe.toc) > 0.5) {
        const q2 = vl.viTri();
        const that = ((q2.x - q1.x) * fx + (q2.z - q1.z) * fz) / dt;
        if (Math.abs(that) < Math.abs(nc.trangThaiXe.toc) * 0.5) nc.trangThaiXe.toc = that;
      }
      // Camera tự về SAU XE khi xe đang chạy và người chơi không vừa kéo góc nhìn.
      // Góc thứ NHẤT (đợt 4 Phase A5): luôn nhìn theo mũi xe - thấy vô lăng / tay lái và hai tay - trừ lúc vừa kéo nhìn quanh.
      // Bản trước giữ hướng camera cũ: lên xe xong camera nhìn ngang ra cửa sổ, chỉ thấy khung kính / nắp capo.
      const keoGan = performance.now() - dk.lucKeo < 1500;
      // Đợt 5 P2: LÒ XO TỚI HẠN thay hệ số `dt * 6` - cùng một đường cong ở mọi tốc độ khung, có vận tốc nên bẻ lái liên tục
      // camera quay ĐỀU theo, không khựng một khung rồi vọt (lỗi "xoay giật theo góc cạnh").
      if (nc.gocNhin === 'thu-nhat' && !bay && !keoGan) {
        nc.lxXoay = buocLoXoGoc({ x: dk.xoay, v: nc.lxXoay.v }, nc.trangThaiXe.huong, 9, dt);
        dk.xoay = nc.lxXoay.x;
        nc.lxNgang = buocLoXo({ x: dk.ngang90, v: nc.lxNgang.v }, 0.3, 6, dt);
        dk.ngang90 = nc.lxNgang.x;
      } else {
        nc.lxXoay.v = 0; nc.lxNgang.v = 0;
        if (tuDo && Math.abs(nc.trangThaiXe.toc) > 0.8 && !keoGan) dk.xoay = tronGoc(dk.xoay, nc.trangThaiXe.huong, dt * 2.2);
      }
    } else {
      if (nc.diCung) {
        // Đi nhờ xe (Z20): không chạy vật lý - người theo ghế khách của xe chủ (đặt ở phần vị trí bên dưới). Chủ xuống xe / rời phòng
        // thì bước xuống.
        const k = nhieuNguoi.khac.get(nc.diCung.id);
        if (!k || !laXe(k.pt)) xuongDiCung(`${nc.diCung.ten} ${t('đã xuống xe - bạn cũng xuống')}`);
      } else if (nc.diCap && capTreo) {
        // CT1: đi cáp treo = đứng trong cabin, không chạy vật lý. Thanh tiến độ và lượt bước ra ở ga đích do
        // `tro-choi/cap-treo-ve.ts` lo (`nc.capTreoVe.capNhat()` dưới cùng vòng lặp).
      } else if (dangDu && nc.du) {
        // Thả dù: thân vật lý đứng yên, người treo dù hạ dần; lái ngang bằng phím đi. Chạm mặt (đất, nước, mái nhà) là đáp.
        // Dù có cánh: A / D xoay hướng (người + cánh + camera cùng xoay), W bay tới, S phanh. Không bấm gì thì hạ thẳng - đáp đúng
        // chỗ đã thả (tiêu chí A4). Động cơ đeo lưng đi tự do theo hướng camera.
        let huongDu = huong;
        if (!dung && (nc.du.loai ?? 'luon') !== 'phan-luc') {
          dk.xoay -= vao.ngang * dt * 0.75;
          const tien = vao.doc > 0 ? 0.6 + 0.4 * vao.doc : 0;
          huongDu = { x: -Math.sin(dk.xoay) * tien, z: -Math.cos(dk.xoay) * tien };
        }
        const kq = buocDu(nc.du, dung ? { x: 0, z: 0 } : huongDu, dt, (x, z, y) => Math.max(vl.matDuoi(x, z, y + 0.5), nuoc.mucTai(x, z) ?? -Infinity), !dung && vao.nhay);
        nc.du = trongVungChoi(ranh, kq.du.x, kq.du.z) ? kq.du : { ...kq.du, x: nc.du.x, z: nc.du.z };
        if (kq.chamDat) { vl.dichChuyen(nc.du.x, nc.du.y, nc.du.z); nc.du = null; menuCheDo.dongBo(); menuXe.dongBo(); }
      } else {
        // LẶN (đợt 3 Phase 8): đang bơi giữ C thì lặn xuống, phím cách thì nổi lên.
        if (vl.dangBoi() && !nc.tour) {
          const q0 = vl.viTri();
          const mucN = nuoc.mucTai(q0.x, q0.z);
          const sauToiDa = mucN === null ? 0 : Math.max(0, mucN - caoTai(d, q0.x, q0.z) - 1.2);
          if (dk.truon && !dung) nc.lanSau = Math.min(sauToiDa, nc.lanSau + dt * 1.4);
          if (vao.nhay && !dung) nc.lanSau = Math.max(0, nc.lanSau - dt * 2.2);
        } else nc.lanSau = 0;
        for (let k = 0; k < soBuoc; k += 1) vl.buoc(dt / soBuoc, nc.tour ? { x: 0, z: 0 } : huong, vao.chay, k === 0 && !dung && !nc.tour && !bay && !truon && vao.nhay && !vl.dangBoi(), truon ? 0.3 : dangBo ? HE_SO_BO : 1, nc.lanSau);
      }
    }
    let p = vl.viTri();
    // Tốc độ thật của người chơi (làm mượt) - người tự động chỉ giật mình khi xe đang CHẠY tới.
    const tocTho = Math.hypot(p.x - viTriTruoc.x, p.z - viTriTruoc.z) / Math.max(dt, 1e-3);
    // Trên 60 m/giây là một lượt DỊCH CHUYỂN (địa danh, bản đồ lớn), không phải đang chạy.
    if (tocTho < 60) nc.tocNguoiChoi += (tocTho - nc.tocNguoiChoi) * Math.min(1, dt * 6);
    viTriTruoc.x = p.x; viTriTruoc.z = p.z;
    if (nhatKy.length < 40) nhatKy.push([Math.round(dt * 1000), Math.round(vl.chan() * 100) / 100, Math.round(caoTai(d, p.x, p.z) * 100) / 100]);

    // Ranh giới (đợt 4 Phase A6): được đi ra ngoài xã tối đa 100 m; quá dải đó thì đưa về điểm cuối còn trong vùng chơi.
    // Cảnh báo hai bậc: chạm ranh -> "Bạn đã tới ranh giới"; ra ngoài -> chữ thu vào tâm rồi bung thành "Bạn đang bên ngoài..."
    // + viền màn hình nhấp nháy đỏ.
    {
      const vr = vungRanh(ranh, p.x, p.z);
      if (vr !== 'vuot') nc.trongLanCuoi = { x: p.x, z: p.z };
      else {
        vl.dichChuyen(nc.trongLanCuoi.x, caoTai(d, nc.trongLanCuoi.x, nc.trongLanCuoi.z), nc.trongLanCuoi.z);
        p = vl.viTri();
      }
      datCanhBaoRanh(vr === 'vuot' ? 3 : mucVienTai(ranh, p.x, p.z));
    }

    // Đứng trên đường thì chân ở MẶT ĐƯỜNG (nhô `NANG_DUONG` trên địa hình) - hết cảnh bánh xe chìm vào đường.
    // Chân đã đứng trên vật cản đường thật thì gần như không phải nâng; chỉ bù vài cm sai số (tắt va chạm `?va=0` thì bù hết).
    const nangMat = vl.dangDungDat() ? Math.max(0, Math.min(coVaCham ? 0.3 : 99, caoMat(p.x, p.z) - vl.chan())) : 0;
    nv.position.set(p.x, vl.chan() + nangMat, p.z);
    // Đang lên xe (đợt 9 Q2): người đi liền từ cửa vào chỗ ngồi - camera bám theo người đang bước.
    const lenXe = nc.goiXe && nc.goiXe.pha === 'len' ? phaLen(nc.goiXe, tuTheLen) : null;
    if (lenXe) { nv.position.set(lenXe.x, nv.position.y + lenXe.nang, lenXe.z); p = { x: lenXe.x, y: p.y + lenXe.nang, z: lenXe.z }; }
    if (nc.du) { nv.position.set(nc.du.x, nc.du.y, nc.du.z); p = { x: nc.du.x, y: nc.du.y + cauHinhNv.cao / 2, z: nc.du.z }; }
    const xemDu = nc.xemDuNv && hopNv.open;
    if (xemDu) { nv.position.y += 1; p = { x: p.x, y: p.y + 1, z: p.z }; }
    if (nc.diCap && capTreo) { const c = capTreo.sanCabin(nc.diCap.k, (window as any).__tg); nv.position.set(c.x, c.y, c.z); p = { x: c.x, y: c.y + cauHinhNv.cao / 2, z: c.z }; }
    // H1: xem nhân vật lúc đang bay - camera thứ ba quỹ đạo quanh THÂN người bay (chân = mắt - 0,93 chiều cao), không quanh chỗ cất cánh.
    if (bay && xemNv) { pBayXem.x = viTriBay.x; pBayXem.y = viTriBay.y - cauHinhNv.cao * 0.43; pBayXem.z = viTriBay.z; p = pBayXem; }
    const chuXe = nc.diCung ? nhieuNguoi.khac.get(nc.diCung.id) : undefined;
    if (nc.diCung && chuXe && laXe(chuXe.pt)) {
      const g = viTriCho(chuXe, chuXe.pt, nc.diCung.cho);
      const y = caoMat(g.x, g.z) + g.y - 0.53 * cauHinhNv.cao;
      nv.position.set(g.x, y, g.z);
      p = { x: g.x, y: y + cauHinhNv.cao / 2, z: g.z };
    }
    // Đầu dò cho phép thử (đợt 3 Phase 3): mỗi khung ghi độ cao chân / xe so với mặt đi - đo "nảy lên xuống".
    const ghi = (window as any).__ghiChan as number[][] | undefined;
    if (ghi && ghi.length < 3000) ghi.push([Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, Math.round(nv.position.y * 1000) / 1000, Math.round(caoMat(p.x, p.z) * 1000) / 1000, vl.dangDungDat() ? 1 : 0]);
    nc.du3d?.nhom.position.copy(nv.position);
    const dangDi = dangLai ? Math.abs(nc.trangThaiXe.toc) > 0.3 : Math.hypot(huong.x, huong.z) > 0.05;
    // Mở màn tạo nhân vật thì quay mặt về phía camera để người dùng thấy mặt trước.
    // U3 (23/10/2026): MỘT nguồn sự thật cho hướng thân (`loi/huong-than.ts`). Bay / Thứ nhất đi bộ: thân xoay MƯỢT theo hướng camera
    // (trước đây chỉ HÌNH quay theo camera, `nv.rotation.y` giữ hướng cũ -> về Thứ ba hình bật lại hướng cũ); hình người đọc `nv.rotation.y`.
    const thanTheoCam = goc === 'thu-nhat' && ptDung === 'di-bo' && !vl.dangBoi() && !truon && !nc.du && !dongTacDang;
    const epHuong = xemNv ? nc.huongLucMo : nc.diCung && chuXe ? chuXe.h : lenXe ? lenXe.huong : dangLai ? nc.trangThaiXe.huong : nc.du ? dk.xoay : null;
    nc.lxThan = epHuong !== null ? { x: epHuong, v: 0 }
      : buocThan({ x: nv.rotation.y, v: nc.lxThan.v }, { bay: bay || Boolean(nc.lap), thuNhat: thanTheoCam, dangDi, huongDi: Math.atan2(-huong.x, -huong.z), xoay: nc.lap ? nc.lap.xoay0 : dk.xoay, than: nv.rotation.y }, dt);
    const huongNv = nc.lxThan.x;
    const nghieng = dangLai ? nghiengXe(nc.trangThaiXe, thamSoXe(ptDung as LoaiXe)) : 0;
    nv.rotation.order = 'YXZ';
    nv.rotation.y = huongNv;
    // Bơi: thân ngả về trước. Trườn: nằm sấp sát đất (dáng bơi tạm thay hoạt ảnh trườn - hoạt ảnh thật ở Phase 5).
    // Đợt 8 P4 (Y17): bay bằng động cơ đeo lưng - thân CHÚI về trước theo lực đẩy (đứng yên trên không: hơi chúi).
    nc.nghiengPhanLuc += ((nc.du && nc.du.loai === 'phan-luc' ? -0.12 - 0.38 * Math.max(0, dung ? 0 : vao.doc) : 0) - nc.nghiengPhanLuc) * Math.min(1, dt * 4);
    nv.rotation.x = vl.dangBoi() ? (nc.lanSau > 0.3 ? -1.45 : -1.1) : truon ? -1.42 : nc.du ? nc.nghiengPhanLuc : 0;
    if (truon) nv.position.y += 0.22;
    const tuTheDang = dongTacDang ? tuTheCua(nc.dongTac as MaDongTac) : nc.raTu ? tuTheCua(nc.raTu) : null;
    const dangChuyenDt = tuTheDang !== null && Boolean(CLIP_VAO[tuTheDang]) && nc.kVao < 1;
    if (tuTheDang) {
      const k = dangChuyenDt ? datThanChuyen(tuTheDang, cauHinhNv.cao, nc.kVao) : datThan(tuTheDang, cauHinhNv.cao, nc.phaDongTac);
      nv.rotation.x = k.xoayX; nv.position.y += k.nangY;
      nv.position.x -= Math.sin(huongNv) * k.tien; nv.position.z -= Math.cos(huongNv) * k.tien;
    }
    // Hoạt ảnh: pha bước tăng theo tốc độ; đứng yên thì tay chân về thẳng.
    nc.phaBuoc += dangLai ? dt * Math.abs(nc.trangThaiXe.toc) * 1.6 : dt * (vl.dangBoi() ? 5 : vao.chay ? 13 : 8.5) * (dangDi || vl.dangBoi() ? 1 : 0);
    nc.bienDoBuoc += ((dangDi ? (vao.chay ? 0.95 : 0.6) : 0) - nc.bienDoBuoc) * Math.min(1, dt * 10);
    const xeDung = ptDung === 'di-bo' ? null : xe[ptDung];
    const haiBanh = laHaiBanh(ptDung);
    nc.nhanVat.ngoiXe(haiBanh);
    nc.nhanVat.hoatAnh(nc.phaBuoc, nc.bienDoBuoc, vl.dangBoi());
    for (const [k, x] of Object.entries(xe) as Array<[LoaiXe, { nhom: THREE.Group }]>) {
      if (nc.goiXe && nc.goiXe.loai === k && ptDung === 'di-bo') {
        // Xe đang được gọi tới: chạy trên mặt đi từ phía sau, chậm dần, đỗ song song hướng người.
        const g = viTriGoi(nc.goiXe);
        x.nhom.visible = true;
        x.nhom.position.set(g.x, caoMat(g.x, g.z), g.z);
        x.nhom.rotation.set(0, nc.goiXe.huong, 0);
        nc.quangLan += g.toc * dt;
        dongXe(x.nhom, nc.quangLan, 0);
        denNguoiChoi[k].dat(laGioBatDenXe(nc.gio), g.toi);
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
        nc.xePitch += (Math.atan2(hT - hS, 2 * L) - nc.xePitch) * tron;
        nc.xeRoll += ((laHaiBanh(k) ? 0 : Math.atan2(hP - hTr, 2 * W)) - nc.xeRoll) * tron;
        x.nhom.position.copy(nv.position);
        if (vl.dangDungDat()) x.nhom.position.y = Math.max(nv.position.y, (hT + hS) / 2) - lomHH(nv.position.x, nv.position.z) * 0.6;
        x.nhom.rotation.order = 'YXZ';
        x.nhom.rotation.set(nc.xePitch, huongNv, nghieng + nc.xeRoll);
        // Bánh lăn theo QUÃNG ĐI THẬT (lùi thì quay ngược), bánh trước + vô lăng theo góc lái (Phase 6).
        nc.quangLan += nc.trangThaiXe.toc * dt;
        dongXe(x.nhom, nc.quangLan, nc.trangThaiXe.lai);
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
      const theoVl = (q: THREE.Vector3) => (tamVl && trucVl ? xoayTheoVoLang(q, tamVl, trucVl, nc.trangThaiXe.lai) : q);
      ngoi.tay = moc['tay-trai'] && moc['tay-phai'] ? { trai: mocTheGioi(xeDung.nhom, theoVl(moc['tay-trai'])), phai: mocTheGioi(xeDung.nhom, theoVl(moc['tay-phai'])) } : undefined;
      ngoi.chan = moc['chan-trai'] && moc['chan-phai'] ? { trai: mocTheGioi(xeDung.nhom, moc['chan-trai']), phai: mocTheGioi(xeDung.nhom, moc['chan-phai']) } : undefined;
      if (ngoi.chan && coBanDap(ptDung)) {
        // Xe đạp: hai bàn chân quay tròn quanh trục giữa, lệch nhau nửa vòng, nhanh chậm theo bước đi.
        for (const [chan, pha] of [[ngoi.chan.trai, nc.phaBuoc * 0.5], [ngoi.chan.phai, nc.phaBuoc * 0.5 + Math.PI]] as Array<[THREE.Vector3, number]>) {
          chan.y += Math.cos(pha) * 0.16;
          chan.addScaledVector(ngoi.truoc, Math.sin(pha) * 0.16);
        }
      }
      // Xe hai bánh đứng yên: chân TRÁI chống xuống đất; lùi: hai chân chống đẩy lùi + ngoái đầu nhìn sau (đợt 4 Phase A5).
      ngoi.quayDau = 0;
      const tc = tuTheChan(ptDung as LoaiXe, nc.trangThaiXe.toc);
      if (ngoi.chan && tc !== 'gac') {
        const datDat = (chan: THREE.Vector3, ben: number) => {
          chan.copy(ngoi!.yen).addScaledVector(ngoi!.trai, ben * 0.36).addScaledVector(ngoi!.truoc, tc === 'chong-hai' ? 0.18 : 0.05);
          chan.y = caoMat(chan.x, chan.z) + 0.07;
        };
        datDat(ngoi.chan.trai, 1);
        if (tc === 'chong-hai') { datDat(ngoi.chan.phai, -1); ngoi.quayDau = 1.15; }
      }
    } else if (haiBanh) nv.position.y += 0.12;
    bauTroi.dat(nc.gio, nv.position);
    bong.datTam(nv.position);
    // Gió (cỏ, lúa, cây) + mặt nước theo đồng hồ trò chơi; mưa làm lúa rạp.
    const tgNay = (window as any).__tg as number;
    const gioNay = gioTheoThoiTiet(thoiTiet.dang());
    // Gió mạnh dần theo độ cao người chơi (đợt 4 Phase A8) - cây, cỏ, lúa cùng lắc mạnh hơn khi bay cao / đứng trên núi.
    const caoTrenDat = Math.max(0, may.position.y - caoTai(d, may.position.x, may.position.z));
    const heCao = heSoGioCao(caoTrenDat, may.position.y);
    gioNay.manh *= heCao;
    nc.heCaoCuoi = heCao;
    // O2: "Giảm hiệu ứng" (mặc định theo prefers-reduced-motion) -> cây / cỏ chỉ rung khẽ.
    datGio(tgNay, gioNay.manh * (htmlGoc.classList.contains('giam-hu') ? 0.3 : 1), gioNay.rap);
    vlNuoc.capNhat(tgNay);
    ruong.capNhat(nv.position, BAN_KINH_LUA[nc.muc], caoMat);
    capNhatChay?.(tgNay);
    nc.duoiNuoc?.capNhat(tgNay, nv.position, (x, z) => caoTai(d, x, z));
    rac.capNhat(nv.position, BAN_KINH_RAC[nc.muc], camRac);
    // Đợt 9 Q6 (Z24): rác bị xe hất bay; vật bị tông (thùng văng, cột cong, tổ công nhân dựng lại) theo đồng hồ chung.
    if (dangLai) rac.daXe(nv.position.x - Math.sin(nc.trangThaiXe.huong) * KICH_XE[ptDung as LoaiXe].dai * 0.45, nv.position.z - Math.cos(nc.trangThaiXe.huong) * KICH_XE[ptDung as LoaiXe].dai * 0.45, -Math.sin(nc.trangThaiXe.huong), -Math.cos(nc.trangThaiXe.huong), Math.abs(nc.trangThaiXe.toc));
    rac.capNhatBay(dt);
    nc.phaHuy?.capNhat(nhieuNguoi.dongHo(), dt); nc.suCo.nhip(nhieuNguoi.dongHo(), dt); // NPC2: điều phối + xe dịch vụ + tuần tra
    nc.quanCho?.capNhat(dt, tgNay, nv.position, nc.muc === 'thap' || nhungChoi ? -1 : nc.muc === 'vua' ? 3 : 5);
    capTreo?.capNhat(tgNay);
    nc.toSang?.capNhat((window as any).__tg ?? 0);
    nhieuNguoi.capNhat(dt, { x: p.x, z: p.z, h: nv.rotation.y, tt: nc.diCung ? 'ngoi' : dangDi ? (vao.chay ? 'chay' : 'di') : vl.dangBoi() ? 'boi' : 'dung', pt: nc.diCung ? ptDiCung(nc.diCung.id, nc.diCung.cho) : ptDung, ...(dangLai ? { den: maDenMp(nc.cheDoDen, performance.now() < nc.henPassing), coi: dk.coi && !dung, phanh: nc.denHauCuoi } : {}) }); // MP1: xe + đèn + còi
    // MP2: nhịp đi chung xe - hết hạn 15 giây, đếm ngược hộp, nút "Xin / Mời đi cùng", danh sách khách trên xe mình.
    nc.ganXin = nc.diChung.nhip(performance.now(), { x: p.x, z: p.z, loai: dangLai ? (ptDung as LoaiXe) : null, diBo: ptDung === 'di-bo' && !bay && !nc.du && !nc.diCap });
    nguoiKhac.capNhat(dt, nhieuNguoi.khac, caoMat, p, may.position, timChuXe);
    if (nc.bongToi) {
      if (nc.bongToi.luc < 0) nc.bongToi.luc = performance.now() / 1000;
      const [mo, to] = hinhBong(performance.now() / 1000 - nc.bongToi.luc, nc.bongToi.song);
      if (mo <= 0) { canh.remove(nc.bongToi.s); boBongBong(nc.bongToi.s); nc.bongToi = null; }
      else {
        datHinhBong(nc.bongToi.s, mo, to);
        const dau = nvThat?.soDo().dau;
        nc.bongToi.s.position.set(nv.position.x, dau ? dau.y + 0.32 : nv.position.y + cauHinhNv.cao + (dangLai ? 0.6 : 0.3), nv.position.z);
      }
    }
    {
      // Đợt 8 P2 (Y14): phóng xa thì mũi tên vàng nảy trên đầu chỉ chỗ nhân vật (dùng vị trí camera của khung trước).
      // H2: bám vị trí THẬT - đang bay thì thân ở `viTriBay` (chân = mắt - 0,93 chiều cao), `nv` vẫn ở chỗ cất cánh. Trên không (bay /
      // dù / rơi) thì LUÔN hiện, trừ khi camera nằm trong đầu (thứ nhất không lùi).
      const pThat = nc.cheDoDC === 'bay' ? vMuiTen.set(viTriBay.x, viTriBay.y - cauHinhNv.cao * 0.93, viTriBay.z) : nv.position;
      const trenKhong = !xemNv && dangTrenKhong({
        bay: nc.cheDoDC === 'bay', du: nc.du !== null, dungDat: vl.dangDungDat(), boi: vl.dangBoi(),
        doCaoChan: nc.phuongTien === 'di-bo' ? pThat.y - Math.max(sanTai(pThat.x, pThat.z), vl.matDuoi(pThat.x, pThat.z, pThat.y + 0.1)) : 0,
      });
      const kc = may.position.distanceTo(pThat);
      const anMt = xemNv || vung.classList.contains('an-gd');
      const ngoaiDau = goc === 'thu-ba' || nc.heSoLui > 0.35;
      const mt = muiTenDinhVi(anMt ? 0 : kc, (window as any).__tg ?? 0, giamCdCam);
      const mo = trenKhong && !anMt && ngoaiDau ? 1 : mt.mo;
      muiTen.dat(pThat.x, pThat.y + cauHinhNv.cao + (dangLai ? 1.6 : 0.6) + mt.nay + mt.tiLe * 0.3, pThat.z, mo, mt.tiLe);
      // Vòng ra-đa dưới chân khi ở trên không; ngoài khung nhìn thì mũi tên ở rìa màn hình chỉ về nó (đợt 8 P4, Y17).
      if (trenKhong && !nc.truocTrenKhong) raDa.va(canh);
      nc.truocTrenKhong = trenKhong;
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
      nc.dichMo = nc.bamDi ? Math.min(1, nc.dichMo + dt * 4) : Math.max(0, nc.dichMo - dt * 3);
      if (nc.bamDi) vDichCuoi.set(nc.bamDi.x, nc.bamDi.y, nc.bamDi.z);
      // Ghim mờ dần khi người còn cách < 3 m (sát mắt ở góc thứ nhất thì thành khối che màn); vòng trên mặt đất vẫn giữ.
      const gan = Math.min(1, Math.max(0, (Math.hypot(vDichCuoi.x - pThat.x, vDichCuoi.z - pThat.z) - 1) / 2));
      dichDen.dat(vDichCuoi.x, vDichCuoi.y, vDichCuoi.z, anMt ? 0 : nc.dichMo * gan, (window as any).__tg ?? 0);
      raDa.datDich(vDichCuoi.x, vDichCuoi.y, vDichCuoi.z, 1.6 * (0.4 + 0.6 * nc.dichMo), nc.dichMo > 0.02 && !anMt, (window as any).__tg ?? 0, giamCdCam);
    }
    nc.manhVo?.capNhat(dt, caoMat);
    venDuong.datDen(laGioBatDenXe(nc.gio));
    venDuong.datTanXa(Math.max(nc.doUot, thoiTiet.dang() === 'suong-mu' ? 0.8 : thoiTiet.dang() === 'mua' ? 1 : 0));
    venDuong.ganCho(nv.position.x, nv.position.z, BAN_KINH_VEN_DUONG[nc.muc]);
    for (const l of lanCan) l.nhom.visible = Math.hypot(l.x - nv.position.x, l.z - nv.position.z) < l.r + BAN_KINH_VEN_DUONG[nc.muc];
    nc.capTreoVe.capNhat(); // CT1: nút nổi ở ga, thanh tiến độ trong cabin, bước ra ở ga đích
    // CSKV: mô hình thật khi gần, chào điều lệnh khi người chơi đi bộ tới gần lần đầu, rồi nói chuyện (hộp hội thoại).
    const biThay = cskvBiThay(dt); // ST6g: CSKV "cứng" (sinh từ `poi`) bị NPC của studio THAY - studio là nguồn, không dựng chồng
    let ganCskv: (typeof dsCskv)[number] | null = null;
    for (const [i, c] of dsCskv.entries()) {
      const kc = biThay.has(i) ? Infinity : Math.hypot(c.x - p.x, c.z - p.z);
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
    if (ganCskv !== nc.cskvDangNoi) {
      nc.cskvDangNoi = ganCskv;
      hoiThoai.hidden = !ganCskv || ganCskv.chao === 99;
      if (ganCskv) hoi('#hoi-thoai-chu').textContent = t(cauThu(ganCskv.cau, dlMayChuCskv));
    }
    // Nước văng quanh hai tay khi bơi trên mặt nước và đang đánh tay.
    nc.henVang -= dt;
    if (vl.dangBoi() && nc.lanSau < 0.3 && dangDi && nc.henVang <= 0 && nc.muc !== 'thap') {
      nc.henVang = 0.28;
      const mN = nuoc.mucTai(nv.position.x, nv.position.z);
      if (mN !== null) {
        const [fx3, fz3] = [-Math.sin(nv.rotation.y), -Math.cos(nv.rotation.y)];
        for (const b of [-1, 1]) nc.duoiNuoc?.phunNuoc(nv.position.x + fx3 * 0.7 - fz3 * 0.3 * b, mN + 0.05, nv.position.z + fz3 * 0.7 + fx3 * 0.3 * b);
      }
    }
    if (canh.fog instanceof THREE.Fog) { canh.fog.far = THAM_SO[nc.muc].tamNhin; canh.fog.near = THAM_SO[nc.muc].tamNhin * 0.1; }

    // Xe bốn bánh: chỉ hiện người lái khi xe có mốc ghế (mô hình thật) - hình khối tạm không có ghế nên vẫn ẩn.
    nv.visible = goc !== 'thu-nhat' && (ptDung === 'di-bo' || haiBanh || Boolean(ngoi));
    if (nvThat) {
      // Mô hình thật đứng thay chỗ hình khối: cùng vị trí, hướng, độ nghiêng khi bơi. Co giãn đã đặt lúc dựng.
      // GÓC NHÌN THỨ NHẤT / BAY TỰ DO (đợt 2 ngày 13/10/2026, Phase 4): vẫn vẽ nhân vật nhưng THU ĐẦU về một điểm - người chơi thấy
      // hai tay mình vung khi đi, nắm tay lái khi ngồi xe, vươn về trước khi bay. Trước đây ở hai góc nhìn này nhân vật bị ẩn hẳn.
      // Bay lùi ở góc thứ nhất: camera đã lùi ra sau (heSoLui) - vẽ đủ đầu để thấy toàn thân.
      const ngoiTrong = goc === 'thu-nhat' && !(bay && nc.heSoLui > 0.35);
      nvThat.nhom.visible = ngoiTrong || nc.chuyen ? !xemNv : nv.visible;
      // Đợt 9 Q2 (Z30): đang chuyển góc nhìn thì đầu chỉ thu khi camera đã vào tới đầu (đo ở khung trước, `kcDauCam`).
      const anDauNay = nenAnDau(ngoiTrong, Boolean(nc.chuyen), nc.kcDauCam);
      nvThat.anDau(anDauNay);
      nc.dauAnCuoi = anDauNay;
      // Đợt 8 P3 (Y4): LÁI ở góc thứ nhất chỉ thấy hai cẳng tay + bàn tay trên vô lăng / ghi đông (không thân, không cổ cụt).
      nc.chiTayDang = anDauNay && ptDung !== 'di-bo' && Boolean(ngoi);
      nvThat.chiTay(nc.chiTayDang);
      nvThat.datLuoiDong('mu-bao-hiem', canMuBaoHiem(ptDung));
      nv.visible = false;
      nvThat.nhom.position.copy(nv.position);
      let phaClip: number | undefined;
      let tt: TrangThaiNv = trangThaiNv({ boi: vl.dangBoi() || truon, ngoiXe: ptDung !== 'di-bo', dangDi, chay: vao.chay });
      // Đợt 3 Phase 5: hoạt ảnh thật cho treo dù, trườn, nhảy co chân, động tác tại chỗ.
      if (nc.diCung) tt = 'ngoi';
      else if (nc.du || xemDu) tt = 'treo-du';
      else if (truon) tt = 'truon';
      else if (nc.henNhay > 0) tt = 'nhay';
      else if (lenXe) tt = lenXe.ngoi ? 'ngoi' : 'dung';
      else if (dangChuyenDt && tuTheDang && ptDung === 'di-bo') { tt = CLIP_VAO[tuTheDang]!; phaClip = nc.kVao; }
      else if (dongTacDang && (!dangDi || laKieuDi(nc.dongTac)) && ptDung === 'di-bo') tt = nc.dongTac as TrangThaiNv;
      // Đợt 8 P4 (Y7): lặn sâu dưới nước - hoạt ảnh lặn kiểu ếch thay cho bơi sải trên mặt.
      else if (vl.dangBoi() && nc.lanSau > 0.3) tt = 'lan';
      else if (nc.cuChiMetDang && !dangDi && ptDung === 'di-bo') tt = nc.cuChiMetDang;
      nvThat.datLuoiDong('hoa', dongTacDang && nc.dongTac === 'ngam-sao' && cauHinhNv.gioiTinh === 'nu');
      nvThat.datLuoiDong('may-anh', nc.checkinCon > 0);
      if (nc.checkinCon > 0 && ptDung === 'di-bo' && !bay && !nc.du) tt = 'chup-anh';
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
        const thuNhatDiBo = goc === 'thu-nhat' && ptDung === 'di-bo' && !vl.dangBoi() && !truon && !nc.du && !dongTacDang;
        nvThat.nhom.rotation.set(nv.rotation.x, nv.rotation.y, nghieng);
        if (thuNhatDiBo && (tt === 'di' || tt === 'chay')) tt = 'chay-bo';
      }
      // U5: lắp chong chóng - đứng, hai tay theo đích IK (hệ thân -> thế giới), cuối hoạt cảnh nhấc người lên 1 m.
      let tayDung: import('../the-gioi/mo-hinh').TayDung | null = null;
      if (nc.lap && nc.kLap && !bay) {
        tt = 'dung';
        nvThat.nhom.position.y += nc.kLap.nang;
        const g = nvThat.nhom.position;
        thanRaTheGioi(nc.kLap.tayTrai, g.x, g.y, g.z, nv.rotation.y, tayLap.trai);
        thanRaTheGioi(nc.kLap.tayPhai, g.x, g.y, g.z, nv.rotation.y, tayLap.phai);
        tayLap.bamTrai = nc.kLap.bamTrai; tayLap.bamPhai = nc.kLap.bamPhai;
        tayDung = tayLap;
      }
      // H2: dáng bay theo vận tốc - chong chóng (bay tự do) và động cơ đeo lưng (dù `phan-luc`, hai tay nắm quai).
      const phanLuc = nc.du?.loai === 'phan-luc' && !nc.tour;
      let dangBayNay: import('../loi/dong-tac').DangBay | null = null;
      if (bay || phanLuc) {
        vaoDang.tien = dung ? 0 : vao.doc; vaoDang.ngang = dung ? 0 : vao.ngang; vaoDang.nhanh = vao.chay;
        vaoDang.tg = (window as any).__tg ?? 0; vaoDang.quai = phanLuc; vaoDang.giam = giamCdCam;
        dangBayNay = dangBay(vaoDang, kqDang);
      }
      nvThat.capNhat(dt, tt, ngoi, bay || phanLuc ? 1 : 0, phaClip, tayDung, dangBayNay);
      nc.ngoiCuoi = ngoi;
      if ((window as any).__ghiTuThe && nhatKyTuThe.length < 4000) { const tt = nvThat.tuThe(); if (tt) nhatKyTuThe.push(tt); }
    }
    // Dù + dây dù nối đúng tay / vai THẬT (sau khi nhân vật đã đặt tư thế khung này) - đợt 4 Phase A4.
    {
      const hienDu = (Boolean(nc.du) && !nc.tour) || xemDu;
      let treo: { vaiTrai: THREE.Vector3; vaiPhai: THREE.Vector3; tayTrai: THREE.Vector3; tayPhai: THREE.Vector3 } | null = null;
      if (hienDu && nvThat && nvThat.nhom.visible) {
        const sd = nvThat.soDo();
        if (sd.vai && sd.dau && sd.tayTrai && sd.tayPhai) {
          treo = { vaiTrai: sd.vai, vaiPhai: vPhaiVai.set(2 * sd.dau.x - sd.vai.x, sd.vai.y, 2 * sd.dau.z - sd.vai.z), tayTrai: sd.tayTrai, tayPhai: sd.tayPhai };
        }
      }
      if (nc.du3d) nc.du3d.nhom.rotation.y = nvThat ? nvThat.nhom.rotation.y : nv.rotation.y;
      nc.du3d?.dat(hienDu, nc.du?.loai ?? nc.loaiDu, nc.du?.t ?? (xemDu ? 5 : 0), nc.du ? vao.ngang : 0, Boolean(nc.du) && vao.nhay, treo, (window as any).__tg ?? 0, nc.nghiengPhanLuc);
      // Chong chóng: ở đỉnh đầu, trục theo hướng đỉnh đầu (khi bay nằm ngang là hướng bay).
      const dangLap = Boolean(nc.lap && nc.kLap && !bay);
      const hienCc = ((bay && !(goc === 'thu-nhat' && nc.heSoLui < 0.35)) || (dangLap && Boolean(nc.kLap?.hienMu))) && Boolean(nvThat);
      if (nc.chongChong) nc.chongChong.nhom.visible = hienCc;
      if (hienCc && nvThat && nc.chongChong) {
        const dau = nvThat.soDo().dau;
        if (dangLap && nc.kLap && !nc.kLap.muGan) {
          // U5: mũ + trục trong tay (hệ thân -> thế giới), cánh rời ở tay phải tới lúc "cạch" (hệ của nhóm: +X phải, -Z trước).
          const g = nvThat.nhom.position;
          nc.chongChong.nhom.rotation.set(0, nv.rotation.y, 0);
          thanRaTheGioi(nc.kLap.mu, g.x, g.y, g.z, nv.rotation.y, vMuLap);
          nc.chongChong.nhom.position.copy(vMuLap);
          const [mx, my, mz] = nc.kLap.mu; const [cx, cy, cz] = nc.kLap.canh;
          nc.chongChong.datCanh(nc.kLap.canhLap ? null : vCanhLap.set(cx - mx, cy - my, -(cz - mz)), nc.kLap.gocCanh);
          nc.chongChong.quay(dt, nc.kLap.tocQuay);
        } else if (dau) {
          nc.chongChong.nhom.quaternion.copy(nvThat.nhom.quaternion);
          nc.chongChong.nhom.position.copy(dau).addScaledVector(vDinhDau.set(0, 1, 0).applyQuaternion(nvThat.nhom.quaternion), 0.13);
          nc.chongChong.quay(dt, dangLap && nc.kLap ? nc.kLap.tocQuay : 34);
        }
      }
    }
    if (xemNv) {
      // Tâm ảnh dời vào giữa khung xem trước; khoảng cách chọn sao cho cả người vừa khoảng 45% chiều cao khung.
      const [w, h] = [kichVung.rong, kichVung.cao];
      const kh = Math.max(80, khungXem.offsetHeight);
      // Thẻ Mặt / Biểu cảm / Tóc (đợt 4 Phase B4): cận mặt = cùng phép vừa khung nhân hệ số của thẻ.
      dk.khoangCach = Math.min(9, Math.max(3.4 * nc.heSoKcNv, (3.4 * nc.heSoKcNv * h) / kh));
      // Xem trước dù: lùi xa thấy trọn cánh dù 9 m phía trên + nhìn cao lên giữa người và cánh.
      if (xemDu) { dk.khoangCach = nc.loaiDu === 'phan-luc' ? 6 : 15; nc.nangNhinMat = nc.loaiDu === 'phan-luc' ? 0.3 : 2.6; } else if (nc.nangNhinMat > 1 && !nc.du) nc.nangNhinMat = 0;
      // Hộp chưa mở (camera đang bay tới) thì khung xem chưa có kích thước: giữ độ dời của lần đo trước.
      if (khungXem.offsetWidth > 0) nc.lechXemDich = [w / 2 - (khungXem.offsetLeft + khungXem.offsetWidth / 2), h / 2 - (khungXem.offsetTop + khungXem.offsetHeight / 2)];
      // U2 (b): đèn mặt DỊU đứng cùng phía camera, chếch lên 1,2 m - thấy rõ khuôn mặt cả lúc trời tối / đứng trong bóng nhà.
      denMatNv.position.copy(may.position).addScaledVector(vLenMat.set(0, 1, 0), 1.2);
      denMatNv.target.position.set(p.x, p.y + cauHinhNv.cao * 0.35, p.z);
      denMatNv.target.updateMatrixWorld();
      denMatNv.intensity = 0.9;
    } else if (denMatNv.intensity !== 0) denMatNv.intensity = 0;
    // Mặt cắt gần: góc nhìn thứ nhất / bay cần thấy bàn tay ở sát camera.
    const ganMoi = goc === 'thu-ba' || (bay && nc.heSoLui > 0.35) ? 0.3 : goc === 'thu-nhat' && ngoi ? 0.32 : 0.12;
    if (may.near !== ganMoi) { may.near = ganMoi; may.updateProjectionMatrix(); }
    const f = huongNhin(dk.xoay, dk.ngang90);
    if (bay && !xemNv) {
      // Góc thứ ba: camera sau lưng người bay. Góc thứ nhất: camera ở đầu, nhưng BAY LÙI thì lùi ra sau thấy toàn thân.
      nc.heSoLui = goc === 'thu-nhat' ? buocLui(nc.heSoLui, dung ? 0 : vao.doc, dt) : 0;
      nvThat?.doMo(1);
      const kcMuon = goc === 'thu-ba' ? cauHinhNv.cao + Math.max(3, dk.khoangCach * 0.6) : KC_BAY_LUI * nc.heSoLui;
      // Góc thứ nhất: mắt ở ĐẦU (tâm thân + nửa chiều cao theo hướng bay); góc thứ ba: quỹ đạo quanh tâm thân.
      // Đợt 5 P3: thân THẲNG ĐỨNG nên mắt chính là `viTriBay` (nhích ra trước 12 cm); thứ ba quỹ đạo quanh ngực.
      const goc0 = goc === 'thu-nhat' ? vGoc.copy(viTriBay).addScaledVector(vBay.set(f.x, 0, f.z).normalize(), 0.12) : vGoc.copy(viTriBay).setY(viTriBay.y - cauHinhNv.cao * 0.3);
      if (kcMuon < 0.05) { may.position.copy(goc0); nc.kcCam = 0; }
      else {
        vTam.set(-f.x, -f.y + 0.18, -f.z).normalize();
        nc.kcCam = lamMuotKc(nc.kcCam, kcAnToan(kcMuon, vl.tia(goc0, vTam, kcMuon)), dt);
        may.position.copy(goc0).addScaledVector(vTam, nc.kcCam);
        may.position.y = Math.max(sanTai(may.position.x, may.position.z) + 0.5, may.position.y);
      }
      may.lookAt(may.position.x + f.x, may.position.y + f.y, may.position.z + f.z);
    } else if (goc === 'thu-ba') {
      // Góc thứ ba: camera lệch VAI PHẢI + cầu quét + chống "bơm" (`the-gioi/goc-nhin.ts`).
      const nangDu = nc.du && (nc.du.loai ?? 'luon') !== 'phan-luc' ? 3.2 : nc.nangNhinMat;
      nc.kcCam = datCameraThuBa({ may, p, nangDu, xoay: dk.xoay, ngang90: dk.ngang90, xemNv, dt, bo: nc.boKc,
        muon: nc.du && nangDu > 0 ? Math.max(dk.khoangCach, 15) : dk.khoangCach,
        lechVai: nc.du || xemNv ? 0 : LECH_VAI,
        tia: (o, h, xa) => vl.tia(o, h, xa), sanTai, vGoc, vTam, vQuet,
      });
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
        const tran = (boXe as import("../the-gioi/mo-hinh-xe").BoXe)[ptDung as LoaiXe]?.tranTrong;
        // Đợt 9 Q2 (Z30): mắt theo XƯƠNG ĐẦU thật đo trong hệ xe (lọc lò xo), thiếu xương thì ước lượng theo yên như trước.
        let m = matNguoiLai(mocNgoi.moc.yen, cauHinhNv.cao, haiBanh);
        if (tran !== undefined && tran !== null) m.y = Math.min(m.y, tran - 0.14);
        if (nvThat && nvThat.viTriDau(vDauXe)) {
          mocNgoi.nhom.worldToLocal(vDauXe);
          const moi = !Number.isFinite(lxDau[0].x) || Math.abs(lxDau[1].x - vDauXe.y) > 1.5;
          for (let i = 0; i < 3; i += 1) { const g = vDauXe.getComponent(i); lxDau[i] = moi ? { x: g, v: 0 } : buocLoXo(lxDau[i], g, 6, dt); }
          m = matTheoDau({ x: lxDau[0].x, y: lxDau[1].x, z: lxDau[2].x }, cauHinhNv.cao, tran ?? null);
        }
        nc.tranXeY = tran === undefined || tran === null ? null : mocNgoi.nhom.position.y + tran * mocNgoi.nhom.scale.y;
        qXeCam.setFromEuler(eXeCam.set(nc.xePitch, huongNv, nghieng * TI_LE_NGHIENG_CAMERA + nc.xeRoll, 'YXZ'));
        vMatXe.set(m.x, m.y, m.z).multiply(mocNgoi.nhom.scale).applyQuaternion(qXeCam).add(mocNgoi.nhom.position);
        nc.lxMatY = Number.isFinite(nc.lxMatY.x) && Math.abs(nc.lxMatY.x - vMatXe.y) < 2 ? buocLoXo(nc.lxMatY, vMatXe.y, 22, dt) : { x: vMatXe.y, v: 0 };
        may.position.set(vMatXe.x, nc.lxMatY.x, vMatXe.z);
      }
      else if (dauNl) may.position.set(dauNl.x + f.x * 0.1, dauNl.y + 0.1, dauNl.z + f.z * 0.1);
      else if (truon) may.position.set(p.x + f.x * 1.2, nv.position.y + 0.25, p.z + f.z * 1.2);
      // Đang dù: người treo hơi chúi về trước và hay cúi nhìn xuống - mắt đặt trước mặt 0,45 m, không thì camera nằm trong vai.
      else if (nc.du) may.position.set(p.x + f.x * 0.45, nv.position.y + cauHinhNv.cao * 0.96, p.z + f.z * 0.45);
      // H2: lắp chong chóng ở thứ nhất - mắt lên cùng người (cuối hoạt cảnh nhấc 1 m).
      else may.position.set(p.x + f.x * 0.12, nv.position.y + cauHinhNv.cao * 0.93 + (nc.lap && nc.kLap ? nc.kLap.nang : 0), p.z + f.z * 0.12);
      may.lookAt(may.position.x + f.x, may.position.y + f.y, may.position.z + f.z);
      // Nghiêng nhẹ theo cua (chỉ phần nhìn về phía trước - nhìn ngang thì không nghiêng).
      if (mocNgoi && haiBanh) may.rotateZ(nghieng * TI_LE_NGHIENG_CAMERA * Math.max(0, Math.cos(quyGoc(dk.xoay - huongNv))));
      if (!mocNgoi) { nc.lxMatY.x = Number.NaN; lxDau[0].x = Number.NaN; }
    }
    // ĐỢT 5 P2 - CHUYỂN CẢNH: camera đã có tư thế ĐÍCH của khung này (tính như bình thường ở trên); đang chuyển thì đặt nó trên
    // đường bay từ tư thế lúc bắt đầu -> đích (đích tính lại mỗi khung nên vẫn đúng khi nhân vật / xe đang chạy). Xong thì gọi `xong`
    // (vd mở hộp "Nhân vật của bạn" khi camera đã tới trước mặt nhân vật).
    if (nc.chuyen) {
      if (nc.chuyen.dai <= 0) nc.chuyen.t = 1;
      else nc.chuyen.t = Math.min(1, nc.chuyen.t + dt / nc.chuyen.dai);
      const e = deMem(nc.chuyen.t);
      vChuyenDich.copy(may.position);
      qChuyenDich.copy(may.quaternion);
      may.position.lerpVectors(nc.chuyen.p, vChuyenDich, e);
      may.position.y += nangCung(e, nc.chuyen.p.distanceTo(vChuyenDich));
      may.quaternion.slerpQuaternions(nc.chuyen.q, qChuyenDich, e);
      if (nc.chuyen.t >= 1) { const xong = nc.chuyen.xong; nc.chuyen = null; xong?.(); }
    }
    // Khoảng cách camera -> đầu (cho `nenAnDau` khung sau).
    nc.kcDauCam = nvThat && nvThat.viTriDau(vDauCam) ? may.position.distanceTo(vDauCam) : Infinity;
    {
      // Dời tâm ảnh khi xem trước nhân vật: chuyển dần cùng camera (trước đây bật / tắt tức thì - khung hình nhảy ngang).
      const e = nc.chuyen ? deMem(nc.chuyen.t) : 1;
      const [ox, oy] = xemNv ? nc.lechXemDich : [0, 0];
      lechXem[0] = nc.chuyen ? lechXemTu[0] + (ox - lechXemTu[0]) * e : ox;
      lechXem[1] = nc.chuyen ? lechXemTu[1] + (oy - lechXemTu[1]) * e : oy;
      // Đầu dò cho phép thử (đợt 5 P2): mỗi khung ghi hướng nhìn + vị trí camera - đo độ mượt (bước góc mỗi khung không gai).
      const gc = (window as any).__ghiCam as number[][] | undefined;
      if (gc && gc.length < 4000) { may.getWorldDirection(vGhiCam); gc.push([dt, Math.atan2(vGhiCam.x, vGhiCam.z), may.position.x, may.position.y, may.position.z, nc.trangThaiXe.huong]); }
      if (Math.abs(lechXem[0]) + Math.abs(lechXem[1]) > 0.5) may.setViewOffset(kichVung.rong, kichVung.cao, lechXem[0], lechXem[1], kichVung.rong, kichVung.cao);
      else if (may.view?.enabled) may.clearViewOffset();
    }
    // Dây nhảy: hai đầu ở hai tay (ngang hông, cách thân 33 cm), giữa dây võng theo nửa vòng, quét quanh trục ngang - lúc dây qua chân
    // (góc = pi) đúng lúc người nảy cao nhất.
    day.visible = dongTacDang && nc.dongTac === 'nhay-day';
    if (day.visible) {
      const vt = hinhDay.attributes.position as THREE.BufferAttribute;
      const g = 2 * nc.phaDongTac;
      const [c, s0] = [Math.cos(nv.rotation.y), Math.sin(nv.rotation.y)];
      for (let i = 0; i <= 24; i += 1) {
        const u = i / 24;
        const lx = -0.33 + 0.66 * u;
        const r = 0.96 * Math.sin(Math.PI * u);
        const ly = 0.95 + r * Math.cos(g);
        const lz = r * Math.sin(g);
        vt.setXYZ(i, nv.position.x + lx * c + lz * s0, nv.position.y + ly - 0.11 * Math.abs(Math.sin(nc.phaDongTac)), nv.position.z - lx * s0 + lz * c);
      }
      vt.needsUpdate = true;
    }
    // ĐÈN XE 18:00 - 06:00: mọi xe tự động (đều có người lái) + xe người chơi đang ngồi; đèn chiếu thật chỉ cho xe người chơi.
    const batDenXe = laGioBatDenXe(nc.gio);
    xeCo.datDen(batDenXe);
    // Đèn xe người chơi (đợt 4 Phase A5): chế độ tự động / cos / pha (phím L bấm nhanh), giữ L = nháy pha; đèn PHANH sáng cả ngày.
    // U3 (g): nháy pha = nút "Passing" / phím J, kéo dài `GIAY_PASSING` (0,4 giây) kể cả khi đèn đang tắt. Máy yếu chỉ vẽ 1-3
    // khung/giây nên 0,4 giây thật có thể LỌT GIỮA hai khung: `passingKhung` bảo đảm nháy được vẽ ít nhất MỘT khung.
    const nhayPha = performance.now() < nc.henPassing || nc.passingKhung > 0;
    if (nc.passingKhung > 0) nc.passingKhung -= 1;
    if (nhayPha) nc.passingDem += 1;
    const den = trangThaiDen(nc.cheDoDen, nhayPha);
    // Trời tối mà đèn xe người chơi còn tắt: nhắc MỘT lần mỗi lượt lên xe.
    if (!dangLai) nc.daNhacDen = false;
    else if (batDenXe && nc.cheDoDen === 'tat' && !nc.daNhacDen && !bay) { nc.daNhacDen = true; bao(t('Trời tối - bật đèn xe bằng phím L hoặc nút Đèn')); }
    const phanhXe = dangLai && dangPhanh({ phanhTay: vao.nhay || dk.phanh, ga: vao.doc, toc: nc.trangThaiXe.toc });
    nc.denHauCuoi = phanhXe;
    for (const k of CAC_LOAI_XE) if (!(nc.goiXe && nc.goiXe.loai === k)) denNguoiChoi[k].dat(k === ptDung && den.bat, k === ptDung && phanhXe);
    const coDenChieu = den.bat && dangLai && nc.muc !== 'thap' && !bay;
    denChieu.den.shadow.autoUpdate = coDenChieu;
    denChieu.dat(coDenChieu ? xe[ptDung as LoaiXe].nhom : null, dangLai ? denNguoiChoi[ptDung as LoaiXe].mui : null, THONG_SO_DEN[den.pha ? 'pha' : 'cos']);
    // AS1 (b) (c): chói đèn pha theo góc nhìn; ngôi thứ nhất không tự lóa (`the-gioi/goc-nhin.ts`).
    datChoiDenXe({ den: denNguoiChoi, cacLoai: CAC_LOAI_XE, dangDi: ptDung, boQua: nc.goiXe?.loai ?? null,
      bat: den.bat, pha: den.pha, thuNhat: goc === 'thu-nhat',
      p: { x: p.x, z: p.z }, cam: { x: may.position.x, z: may.position.z }, huongXe: nc.trangThaiXe.huong });
    // AS1 (a) BÓNG TIẾP XÚC dưới chân (mức Thấp tắt bản đồ bóng nên không có nó vật như trôi).
    if (dung || xemNv) nc.bongCham.an(); else nc.bongCham.dat(p.x, caoMat(p.x, p.z), p.z, Math.max(0, vl.chan() - caoMat(p.x, p.z)), dangLai ? KICH_XE[ptDung as LoaiXe].rong * 0.62 : 0.36);
    // Đồng hồ tốc độ khi lái (mọi góc nhìn).
    // Đợt 5 P3: xe đạp (sức người) không có đồng hồ tốc độ.
    const coDongHo = dangLai && ptDung !== 'xe-dap';
    if (coDongHo !== dongHoToc.hien) { dongHoToc.hien = coDongHo; dongHoTocEl.hidden = !coDongHo; }
    if (coDongHo) {
      // Đợt 9 Q6 (Z12): biển giới hạn của tuyến LUÔN hiện khi đang trên đường (trước: chỉ khi bật "chạy theo biển").
      const bien = nc.gioiHanDang !== null ? String(nc.gioiHanDang) : '';
      const min = nc.toiThieuDang !== null ? String(nc.toiThieuDang) : '';
      if (min !== dongHoToc.min) { dongHoToc.min = min; dhTocMin.textContent = min; dhTocMin.hidden = min === ''; }
      // Biển thấp hơn tốc độ đã đặt: xe chạy theo biển - đồng hồ hiện tốc độ đang THỰC GIỮ.
      const giuChu = nc.giuToc !== null ? String(Math.round(Math.min(sangKmh(nc.giuToc), nc.batGioiHan && nc.gioiHanDang !== null ? nc.gioiHanDang : Infinity))) : '';
      if (bien !== dongHoToc.bien) { dongHoToc.bien = bien; dhTocBien.textContent = bien; dhTocBien.hidden = bien === ''; }
      if (giuChu !== dongHoToc.giu) { dongHoToc.giu = giuChu; dhTocGiu.textContent = giuChu ? `${t('Giữ')} ${giuChu}` : ''; dongHoTocEl.classList.toggle('dang-giu', giuChu !== ''); }
      const kmh = Math.round(Math.abs(nc.trangThaiXe.toc) * 3.6);
      if (kmh !== dongHoToc.kmh) { dongHoToc.kmh = kmh; dhTocSo.textContent = String(kmh); dhTocKim.style.transform = `rotate(${-120 + Math.min(240, (kmh / 120) * 240)}deg)`; }
      const che = den.bat ? (den.pha ? 'pha' : 'cos') : 'tat';
      if (che !== dongHoToc.den) { dongHoToc.den = che; dhTocDen.dataset.den = che; dhTocDen.textContent = che === 'tat' ? '' : che === 'pha' ? 'PHA' : 'COS'; }
    }
    // CÒI (phím Q / nút Còi): chỉ khi đang ngồi xe. Xe đạp là chuông.
    amThanh.datCoi(dangLai && dk.coi && !dung && !bay ? (coBanDap(ptDung) ? 'chuong' : laHaiBanh(ptDung) ? 'xe-may' : 'o-to') : nc.coiNpc && performance.now() < nc.coiNpc.den ? nc.coiNpc.loai : null);
    // Giao diện khi lái: nút Còi thay Nhảy, "Chạy" -> "Chạy nhanh", nút "Đi bộ" (xuống xe), gợi ý phím ở mép trái.
    // U3: lớp `dang-lai` / `dang-bay` / `cho-xe` do MÁY TRẠNG THÁI đặt (ở đầu khung) - đây chỉ còn phần phụ thuộc giao diện.
    const laiGd = ttDk === 'lai';
    if (laiGd !== nc.laiGiaoDien) { nc.laiGiaoDien = laiGd; hoi('#xuong-xe').hidden = !laiGd; }
    datNutNguCanh(laiGd);
    if (nc.cheDoDen !== nc.denDaVe) { nc.denDaVe = nc.cheDoDen; nc.veNutDen(); }
    if (bay !== nc.lopBay) { nc.lopBay = bay; if (!bay) { nc.bayLenCham = false; nc.bayXuongCham = false; } }
    datNutTourDu();
    if (tayCam.coDung) nc.dungTayCam = true; else if (dk.doc || dk.ngang) nc.dungTayCam = false;
    capNhatGoiY(laiGd ? 'lai' : bay ? 'bay' : 'di-bo', chonThietBi({ tayCam: nc.dungTayCam, camUng: vung.classList.contains('cham') }));
    { const a = anhSangLuc(nc.gio); vHuongTroi.set(a.huong[0], a.huong[1], a.huong[2]).normalize(); huongMatTroiThat(nc.gio, vMatTroiThat); troiSao.capNhat(vMatTroiThat, may.position); }
    // Camera DƯỚI mặt nước: sương xanh đục, tầm nhìn 22 m (thấy đá, cá ở đáy) - như lặn thật.
    {
      const mucCam = nuoc.mucTai(may.position.x, may.position.z);
      const duoi = mucCam !== null && may.position.y < mucCam - 0.05;
      if (duoi && canh.fog instanceof THREE.Fog) { canh.fog.color.copy(mauDuoiNuoc); canh.fog.near = 0.5; canh.fog.far = 22; if (canh.background instanceof THREE.Color) canh.background.copy(mauDuoiNuoc); }
    }
    rac.dongBoVatLy(nc.maThung, p.x, p.z, (m, ra) => vl.doVatDong(m, ra), nc.thungVo);
    diaDanh.capNhat(may.position, tamNhanTrenKhong(nc.tenTrenKhong, nc.muc));
    // Cây mô hình thật quanh NGƯỜI CHƠI (không phải quanh camera - camera bay xa thì không cần): Thấp 0, Vừa 70 m, Cao 130 m.
    cay?.datMatDo(THAM_SO[nc.muc].matDoCay);
    cay?.capNhat(may.position, THAM_SO[nc.muc].tamCay, CAY_GAN[nc.muc], nv.position);
    khuDanCu?.capNhat(may.position, THAM_SO[nc.muc].tamCay * 1.8);
    for (const l of theoTam) l.capNhat(may.position, THAM_SO[nc.muc].tamCay);
    congTrinh.capNhat(may.position, Math.max(1500, THAM_SO[nc.muc].tamCay * 3));
    // Độ ướt + mặt ướt; nước bắn dưới chân / bánh xe khi đất ướt.
    nc.doUot = buocUot(nc.doUot, thoiTiet.dang() === 'mua', dt);
    if (Math.abs(nc.doUot - nc.uotDaAp) > 0.02) {
      nc.uotDaAp = nc.doUot;
      for (const v of vatLieuUot) { if (v.mau) v.m.color.copy(v.mau).multiplyScalar(1 - (1 - v.k) * nc.doUot); v.m.roughness = v.nham + (v.nhamUot - v.nham) * nc.doUot; }
    }
    thoiTiet.chiTiet(nc.muc !== 'thap');
    thoiTiet.capNhat(dt, may.position, THAM_SO[nc.muc].tamNhin, { x: nv.position.x, y: nv.position.y, z: nv.position.z, cao: cauHinhNv.cao }, nc.doUot);
    // U1 / TT1: gió tính MỘT lần mỗi khung (`tinhGio` ghi tại chỗ; HUD đọc lại ở nhịp 1 giây); mây thấp CHỈ ở trời quang, mức từ Vừa.
    tinhGio((window as any).__tg ?? 0, thoiTiet.dang(), gioDang);
    mayThap.capNhat(dt, (window as any).__tg ?? 0, may.position, gioDang, caoMat, thoiTiet.dang() === 'quang' && nc.muc !== 'thap', doSangNgay(vMatTroiThat.y));
    if (nc.vomTroi && canh.fog instanceof THREE.Fog && canh.background instanceof THREE.Color) {
      const tt = thoiTiet.dang();
      const tgT = (window as any).__tg ?? 0;
      if (tt === 'mua') nc.lucTanh = null; else if (nc.ttTroiTruoc === 'mua') nc.lucTanh = tgT;
      nc.ttTroiTruoc = tt;
      buocTroi(sTroi, tt, doCauVong(nc.lucTanh === null ? null : tgT - nc.lucTanh, tt, vMatTroiThat.y), dt);
      thamVom.tam.copy(may.position); thamVom.chanTroi.copy(canh.fog.color); thamVom.nen.copy(canh.background); thamVom.matTroi.copy(vMatTroiThat);
      // Trăng: ban đêm đúng hướng nguồn sáng (ánh trăng chiếu cảnh), ban ngày đối diện mặt trời.
      if (vMatTroiThat.y < 0) thamVom.trang.copy(vHuongTroi); else thamVom.trang.copy(vMatTroiThat).negate();
      // U1 (f): đồ họa Thấp -> `heSoMay` = 0 = trời trong (mây là lượt vẽ nhiễu fbm trong bộ tô vòm, đắt nhất trên máy yếu).
      const hsMay = heSoMay(nc.muc);
      // TT1 (a): `lopMay` (lớp mây fbm) chỉ còn ở trời quang / nắng gắt; sương mù + mưa dùng `duc` - vòm phẳng về màu sương cho khớp màu núi.
      thamVom.tg = tgT; thamVom.may = sTroi.may * hsMay; thamVom.lopMay = sTroi.lopMay * hsMay; thamVom.mayToi = sTroi.mayToi * hsMay; thamVom.duc = sTroi.duc; thamVom.choi = sTroi.choi; thamVom.cauVong = sTroi.cauVong;
      thamVom.sao = doSaoHien(vMatTroiThat.y); thamVom.sang = doSangNgay(vMatTroiThat.y); thamVom.phaTrang = phaTrang(Date.now());
      nc.vomTroi.dat(thamVom);
      vlNuoc.datTroi(canh.fog.color);
    }
    if (nc.doUot > 0.15 && !bay && !nc.du && !vl.dangBoi()) {
      const tocBan = dangLai ? Math.abs(nc.trangThaiXe.toc) : Math.hypot(huong.x, huong.z) * (vao.chay ? 6 : 3);
      if (tocBan > 0.5 && Math.random() < dt * Math.min(18, tocBan * 2)) {
        // Hai bánh / hai bàn chân: điểm bắn lùi sau người / xe một chút, lệch trái phải ngẫu nhiên.
        const [fx, fz] = [-Math.sin(nv.rotation.y), -Math.cos(nv.rotation.y)];
        const lui = dangLai ? KICH_XE[ptDung as LoaiXe].dai * 0.35 : 0.1;
        const ngang = dangLai ? KICH_XE[ptDung as LoaiXe].rong * 0.45 : 0.12;
        const ben = Math.random() < 0.5 ? -1 : 1;
        const [bx, bz] = [nv.position.x - fx * lui - fz * ngang * ben, nv.position.z - fz * lui + fx * ngang * ben];
        thoiTiet.ban(bx, caoMat(bx, bz), bz, Math.min(1, tocBan / 12) * nc.doUot);
      }
    }
    // Nắng gắt: phơi nắng lâu đổ mồ hôi, đứng yên thì cử chỉ mệt (lau mồ hôi / thở dốc / nhìn quanh tìm bóng mát); vào bóng thì hồi.
    {
      const nangGat = thoiTiet.dang() === 'nang-gat' && nc.gio > 8 && nc.gio < 17.5;
      let trongBong = false;
      if (nangGat) {
        const vg = vGoc.set(nv.position.x, nv.position.y + cauHinhNv.cao * 0.9, nv.position.z);
        trongBong = vl.tia(vg, vHuongTroi, 60) !== null;
      }
      nc.phoiNang = buocPhoiNang(nc.phoiNang, nangGat && !dangLai && !bay && !nc.du && !vl.dangBoi(), trongBong, dt);
      if (nc.phoiNang > NGUONG_MO_HOI && nvThat) {
        nc.hoiMoHoi -= dt;
        // Đợt 8 P4 (Y19): KHÔNG nhỏ giọt liên tục (người dùng: trông như vòi nước) - thỉnh thoảng một giọt, 6-12 giây một lần.
        if (nc.hoiMoHoi <= 0) { const dau = nvThat.soDo().dau; if (dau) thoiTiet.moHoi(dau.x, dau.y + 0.05, dau.z); nc.hoiMoHoi = 6 + Math.random() * 6; }
      }
      const dungYen = !dangLai && Math.hypot(huong.x, huong.z) < 0.05 && !bay && !nc.du && nc.dongTac === 'khong';
      if (nc.phoiNang > NGUONG_MET && dungYen) {
        nc.henMet += dt;
        // Đứng yên dưới nắng: lần đầu (và cứ mỗi lần thứ hai) là đưa tay LAU TRÁN.
        if (nc.henMet > 4 && !nc.cuChiMetDang) { nc.cuChiMetDang = nc.lanMet % 2 === 0 ? 'lau-mo-hoi' : cuChiMet(nc.lanMet); nc.lanMet += 1; nc.henMet = 0; nc.giayCuChiMet = 0; }
      } else nc.henMet = 0;
      if (nc.cuChiMetDang) { nc.giayCuChiMet += dt; if (nc.giayCuChiMet > 3.2 || !dungYen) nc.cuChiMetDang = null; }
    }
    // Chơi nhúng (P4): KHÔNG người / xe tự động (người dùng chốt).
    if (nc.nguoi) nc.nguoi.nhom.visible = nc.muc !== 'thap' && !nhungChoi;
    xeCo.nhom.visible = nc.muc !== 'thap' && !nhungChoi;
    if (nc.muc !== 'thap' && !nhungChoi) {
      const ns = tatDong ? NGAN_SACH_NGUOI.thap : NGAN_SACH_NGUOI[nc.muc];
      const laiXe = ptDung !== 'di-bo';
      // Đang tham quan tự động / bay tự do thì người tự động không phản ứng với "người chơi".
      const ngChoi = nc.tour || bay ? null : { x: p.x, z: p.z, laiXe, toc: nc.tocNguoiChoi };
      // Chỗ người tự động KHÔNG được đi: nước, LÒNG đường (hè, lối mòn < 4 m thì được), trong nhà.
      // Đợt 5 P4 - KHÔNG XUYÊN TƯỜNG: thêm khuôn viên công trình công cộng (trụ sở, chùa, trường... - bản cũ không chặn) và một TIA dò
      // tường thật (mặt đứng của nhà / công trình / lan can trong vật lý) từ chỗ đứng tới chỗ định bước, cho người trong 70 m.
      nc.nguoi?.capNhat(dt, nv.position, caoMat, (x, z, tx, tz) => {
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
      }, ngChoi, ns.nguoi, ns.that, coVaCham ? matDuoiNpc : undefined, (tatDinhNpc.dongHo = nhieuNguoi.dongHo(), tatDinhNpc));
      const kichNc = laiXe ? KICH_XE[ptDung].dai * 0.42 : 0.4;
      xeCo.capNhat(dt, nv.position, caoMat, [...(nc.nguoi?.vatCan() ?? []), { x: p.x, z: p.z, r: kichNc, la: 'nguoi-choi' }], ns.xe);
    }
    thamCo.capNhat(nv.position, SO_CO[nc.muc], (x, z) => caoTai(d, x, z));
    // Bể trụ THÂN CÂY quanh người chơi: đổi khi đã đi quá 6 m (cả xã có hơn trăm nghìn cây - không dựng vật cản cho tất cả).
    if (coVaCham && (cay || luoiVatCan.so) && Math.hypot(p.x - nc.viTriTru.x, p.z - nc.viTriTru.z) > 6) {
      nc.viTriTru = { x: p.x, z: p.z };
      // Đợt 8 P3 (Y1): cột đèn / cột điện / thùng rác gần nhất (tối đa 16) cũng vào bể trụ - người chơi đi bộ không xuyên cột.
      const cot = luoiVatCan.quanh(p.x, p.z, 40, 16).map((c) => ({ x: c.x, y: caoMat(c.x, c.z) - 0.3, z: c.z, r: c.r, cao: c.r > 0.3 ? 1.3 : 9, ven: true }));
      vl.datTru([...cot, ...(cay?.quanh(p.x, p.z, 45, SO_TRU - cot.length) ?? []).map((c) => ({ x: c.x, y: c.y - 0.5, z: c.z, r: THAN_CAY[c.loai].r * c.tiLe, cao: THAN_CAY[c.loai].cao * c.tiLe + 0.5 }))]);
    }
    // Gần nước: đang bơi = 1; đứng trong tầm 60 m quanh hồ thì nghe nhỏ dần.
    amThanh.capNhat(p.y, vl.dangBoi() ? 1 : dlNuoc.ho.some((h) => Math.hypot(h.tam[0] - p.x, h.tam[1] - p.z) < 160) ? 0.4 : 0, Math.min(1, Math.max(0, (heCao - 1) / 1.1) + (bay && vao.chay && !dung ? 0.25 : 0)));
    if (!nc.nguonDaDat && hoi<HTMLInputElement>('#am-thanh').checked) {
      nc.nguonDaDat = true;
      amThanh2.datNguon(poi.filter((q) => q.loai === 'cho' || (q.loai === 'tin-nguong' && /chùa/i.test(q.ten))).map((q) => ({ loai: q.loai === 'cho' ? 'cho' as const : 'chua' as const, x: q.x, z: q.z })));
      datAmLuong();
    }
    nc.met = buocMet(nc.met, vao.chay && dangDi && ptDung === 'di-bo', dt);
    const nhipBuoc = Math.floor(nc.phaBuoc / Math.PI);
    amThanh2.capNhat(dt, { x: p.x, z: p.z, huong: dk.xoay + Math.PI, buoc: ptDung === 'di-bo' && dangDi && nhipBuoc !== nc.buocTruoc && vl.dangDungDat(), trongNuoc: vl.dangBoi(), laiXe: ptDung === 'di-bo' ? null : ptDung, toc: nc.trangThaiXe.toc, met: nc.met, nhacNen: oNhac.checked });
    nc.buocTruoc = nhipBuoc;

    // Tới gần một địa danh (30 m) thì hiện bảng thông tin.
    // Địa danh có công trình: bảng hiện khi đứng trong / sát khuôn viên (cột mốc nằm giữa nhà, cách cổng hơn 30 m).
    const ctGan = viTriCongTrinh.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < banKinh(c.mau) + 10 && trongKhuonVien(c, p.x, p.z, 10));
    // E2d: đứng trong / sát khung tòa nhà gắn đơn vị cũng hiện bảng (tòa lớn: tâm cách cửa hơn 30 m).
    const gan = poiGanNhat(poi, p.x, p.z, 30) ?? (ctGan ? poi.find((q) => q.ma === ctGan.ma) ?? null : null) ?? trongToaGan(p.x, p.z);
    if (gan !== nc.poiDangHien) {
      nc.poiDangHien = gan;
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

    // CAM1 (b) (d): lắc đầu khi chạy + tour bay vòng + FOV + tâm ngắm (`the-gioi/goc-nhin.ts`).
    sauKhungCamera({ may, goc, tour: Boolean(nc.tour), diBoDat: ptDung === 'di-bo' && !bay && !vl.dangBoi(),
      dangDi, chay: vao.chay, lacBat: nc.oLacDau.checked, tg: (window as any).__tg as number, tourBay: nc.tourBay, tuTheBay,
      tamNgam: nc.tamNgam, hienTam: dk.giuPhai && goc === 'thu-ba' && !nc.tour && !xemNv && !dung,
      datHienTam: (v) => { nc.hienTamNgam = v; },
    });
    nc.quayPhim?.ap(); // camera phim (F2) đè lên camera trò chơi khi đang ghi
    ve.render(canh, may);
    nc.quayPhim?.sauVe(); // B1: chép khung + thủy vân sang canvas ghi phim (cùng tác vụ với lượt vẽ - bộ đệm WebGL còn nguyên)
    nc.benDiDong.sauKhiVe(); // U4 (b): chụp KHUNG CUỐI ngay trong tác vụ vẽ (quay lại từ app khác không thấy màn trắng)
    nc.daVeKhungDau = true;
    // Checkin: hết nửa đầu động tác giơ máy thì chụp; ảnh vào Album (không tải về).
    if (nc.checkinCon > 0) {
      nc.checkinCon -= dt;
      if (!nc.checkinDaChup && nc.checkinCon < DAI_MOT_LUOT['chup-anh'] * 0.55) { nc.checkinDaChup = true; nc.chupAnh = true; nc.anhVaoAlbum = true; nc.flashCon = 0.16; loeManHinh(); }
    }
    // Đèn flash của máy ảnh: sáng gắt 0,16 giây ở tay phải (đèn có sẵn từ lúc khởi động, cường độ 0 - không đổi số đèn của cảnh).
    if (nc.flashCon > 0 || denFlash.intensity > 0) {
      nc.flashCon = Math.max(0, nc.flashCon - dt);
      const tay = nvThat?.soDo().tayPhai;
      if (tay) denFlash.position.copy(tay).add(vFlash.set(-Math.sin(nv.rotation.y) * 0.25, 0.1, -Math.cos(nv.rotation.y) * 0.25));
      denFlash.intensity = nc.flashCon > 0 ? 60 : 0;
    }
    if (nc.chupAnh) {
      nc.chupAnh = false;
      // Khung "Núi Cấm - An Giang" (mục 7.6): chép khung hình sang một canvas 2D rồi vẽ dải chữ ở đáy. Ảnh chỉ nằm ở máy người dùng.
      let nguon: HTMLCanvasElement = khung;
      // Đợt 5 P7: ảnh CHECKIN là GÓC NHÌN THỨ NHẤT của nhân vật - dựng riêng một khung từ mắt nhân vật nhìn theo hướng mặt (ẩn chính
      // nhân vật), chép ngay sang canvas 2D, rồi dựng lại khung của camera trò chơi để màn hình không nháy cảnh khác.
      const fpv = nc.anhVaoAlbum ? document.createElement('canvas').getContext('2d') : null;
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
      const but = coDaiChu || nc.thuyVan?.dangHien() ? document.createElement('canvas').getContext('2d') : null;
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
      if (but) { nc.thuyVan?.veLen(but, but.canvas.width, but.canvas.height); nguon = but.canvas; }
      const vaoAlbum = nc.anhVaoAlbum;
      nc.anhVaoAlbum = false;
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
      const g = gioBuoi(nc.gio);
      if (g.hhmm !== hudToaDo.gio) { hudToaDo.gio = g.hhmm; dhGio.textContent = g.hhmm; dhBuoi.textContent = t(g.buoi); }
    }
    if (hopBanDo.open) banDoLon.ve(p.x, p.z, huongNv);

    nc.khung1s += 1;
    if (bayGio - nc.moc1s >= 1000) {
      const fps = Math.round((nc.khung1s * 1000) / (bayGio - nc.moc1s));
      nc.khung1s = 0;
      nc.moc1s = bayGio;
      const tt = ve.info.render;
      nc.giayChuaGhi += 1;
      if (nc.giayChuaGhi >= 5) { nc.giayChuaGhi = 0; ghiViTri(); }
      // Tự động: máy chậm thì hạ một bậc (chỉ khi trang đang hiện - thẻ nền bị trình duyệt bóp khung hình).
      if (nc.luaChon === 'tu-dong' && document.visibilityState === 'visible') {
        // Đợt 9 Q4: 5 giây ĐẦU (sau màn tải) đo riêng - chậm hẳn thì hạ ngay, không chờ nhiều lượt 4 giây.
        // O2: rút còn 3 giây; sau đó bộ thích ứng v2 (độ phân giải động + mức, hạ / nâng có trễ).
        if (++nc.giayDaChay > 2 && doDau.length < 3) { doDau.push(fps); if (doDau.length === 3) { const m = mucSauDoDau(nc.muc, doDau.reduce((a, b) => a + b, 0) / 3); if (m) { apThayDoi(boTuDong.datMuc(m)); doiCo(); capNhatGhiChu(); } } }
        const tdoi = doDau.length < 3 ? null : boTuDong.ghi(fps);
        if (tdoi) { const doiMuc = tdoi.muc !== nc.muc; apThayDoi(tdoi); if (doiMuc) { doiCo(); capNhatGhiChu(); } }
      }
      // Đợt 9 Q1 (Z16): HUD kiểu trò chơi - ô FPS có đèn màu theo độ mượt + ô độ cao; số tam giác chỉ còn ở chú thích (rê chuột).
      hudFps.textContent = String(fps);
      hudFpsO.dataset.muc = mucFps(fps);
      hudCao.textContent = vl.chan().toFixed(0);
      hudFpsO.title = `${fps} ${t('khung/giây')} · ${tt.triangles.toLocaleString('vi')} ${t('tam giác')}`;
      // U1 (c): chấm MẠNG - độ trễ tới phòng; chưa nối phòng thì chấm xám và "--" (không phải lỗi của người chơi).
      {
        const tre = nhieuNguoi.treMs();
        const mMang = mucMang(tre);
        const sMang = tre === null ? '--' : String(Math.round(tre));
        if (sMang !== hudGhi.mang) { hudGhi.mang = sMang; hudMang.textContent = sMang; }
        if (mMang !== hudGhi.mucMang) {
          hudGhi.mucMang = mMang;
          hudMangO.dataset.muc = mMang;
          hudMangO.title = mMang === 'mat' ? t('Chưa nối phòng nhiều người') : `${t('Độ trễ tới phòng nhiều người')}: ${sMang} ms`;
        }
      }
      // U1 (c): ô GIÓ - tốc độ km/h + mũi tên chỉ hướng gió THỔI TỚI (lõi `loi/gio.ts`; TT1 dùng lại cho mây / cây lắc / dù).
      {
        const sGio = String(kmhGio(gioDang.toc));
        // Mũi tên SVG vẽ chỉ LÊN (hướng -Z của cảnh); hướng thổi tới `huong` quay theo chiều kim đồng hồ trên màn.
        const gocGio = `${Math.round((gioDang.huong * 180) / Math.PI)}deg`;
        if (sGio !== hudGhi.gio) {
          hudGhi.gio = sGio;
          hudGioSo.textContent = sGio;
          hudGioO.title = `${t('Gió')} ${t(tenHuongGio(gioDang.huong))} ${sGio} km/h · ${t('cấp gió')} ${capGio(gioDang.toc)}`;
        }
        if (gocGio !== hudGhi.gocGio) { hudGhi.gocGio = gocGio; hudGioO.style.setProperty('--gio-goc', gocGio); }
      }
      (window as any).__do = {
        // U3: trạng thái điều khiển + đèn xe cho bài thử `dot-u3.mjs`.
        ttDk, pt: ptDung, toc: nc.trangThaiXe.toc, denCheDo: nc.cheDoDen, denBat: den.bat, denPha: den.pha, passingDem: nc.passingDem,
        fps, tamGiac: tt.triangles, luotVe: tt.calls, cao: vl.chan(), x: p.x, z: p.z, dungDat: vl.dangDungDat(), boi: vl.dangBoi(),
        coAnh: Boolean(anh), soHo: dlNuoc.ho.length, soPoi: poi.length, nguonPoi, poiGan: gan?.ten ?? null, muc: nc.muc, luaChon: nc.luaChon,
        kiosk, mauMoi, nvThat: Boolean(nvThat), camera: bay ? 'bay' : goc, goc, cheDoDC: nc.cheDoDC, du: nc.du ? { x: Math.round(nc.du.x * 10) / 10, y: Math.round(nc.du.y * 10) / 10, z: Math.round(nc.du.z * 10) / 10, t: Math.round(nc.du.t * 10) / 10 } : null, kcCam: Math.round(nc.kcCam * 100) / 100, kcMuon: dk.khoangCach, truon, denXe: laGioBatDenXe(nc.gio), coi: ptDung !== 'di-bo' && dk.coi ? (coBanDap(ptDung) ? 'chuong' : laHaiBanh(ptDung) ? 'xe-may' : 'o-to') : null, laiGd: vung.classList.contains('dang-lai'), mayY: may.position.y, may: may.position.toArray().map(Math.round), diemVao: diemVao.nguon, anGd: vung.classList.contains('an-gd'), boCuc: ['xoay', 'cham', 'gon', 'thap'].filter((l) => vung.classList.contains(l)).join(' '), tuChay: dk.tuChay, kichVung: [kichVung.rong, kichVung.cao], ngonNgu: document.documentElement.lang,
        daGhe: docTap(kho, KHOA_DA_GHE).size,
        phuongTien: ptDung, lai: dangLaiDo(), vatCan: vl.soVatCan(), nangMat: Math.round((nv.position.y - vl.chan()) * 100) / 100, trenDuong: matDuong.tren(p.x, p.z), soNhaTho: nhaMauTho.length, thoiTiet: thoiTiet.dang(), tour: nc.tour ? nc.tour.viTri() : null, soNguoi: nc.nguoi?.soNguoi ?? 0, nguoi: nc.nguoi?.soDo() ?? null, xe: xeCo.soDo(), biChanTruoc: nc.biChanTruoc, demVaCham: nc.demVaCham, demCoiNpc: nc.demCoiNpc, chiTay: nc.chiTayDang, tranXe: nc.tranXeY, manhVo: nc.manhVo?.dangBay() ?? 0, tocNguoiChoi: Math.round(nc.tocNguoiChoi * 10) / 10, soNhaMau: khuDanCu?.soNha ?? 0, congTrinh: viTriCongTrinh.map((c) => `${c.mau}:${c.ma}`), soCongTrinh: congTrinh.soCongTrinh, soXe: xeCo.soXe, soCo: thamCo.dangVe(), soLua: ruong.soKhom(), denHau: nc.denHauCuoi, nhieuNguoi: { noi: nhieuNguoi.dangKetNoi(), khac: nguoiKhac.so(), that: nguoiKhac.soThat() }, dongTac: nc.dongTac, diCap: Boolean(nc.diCap), soDen: venDuong.soDen, soCotDien: venDuong.soCot, denCotDangVe: venDuong.dangVe(), soNguoiQuan: nc.quanCho?.soNguoi() ?? 0, soCa: nc.duoiNuoc?.soCa() ?? 0, soThung: rac.soThung, lanSau: Math.round(nc.lanSau * 10) / 10, bong: ve.shadowMap.enabled,
        soHinh: ve.info.memory.geometries, soKetCau: ve.info.memory.textures,
        soCay: cay?.soDaDung() ?? 0, soCayThat: cay?.dangVeThat() ?? 0, soDuong: dlDuong.duong.length, soNha: dlNha.nha.length,
        gio: nc.gio, cheDoGio: nc.cheDoGio, phanTramTai: manTai.daTai(), nhanVat: cauHinhNv, soKhoiNhanVat: nv.children[0]?.children.length ?? 0,
      };
    }
    return true;
  };
  return { vCamThu, nhatKyTuThe, nhatKy, vong };
};
