/** GIAO DIỆN: bảng địa danh, đơn vị tại điểm, bản đồ nhỏ, gợi ý theo trạng thái. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { caoTai } from '../loi/dia-hinh';
import { trongVungChoi } from '../loi/ranh-gioi';
import { dungDichDen } from '../the-gioi/dich-den';
import { taoTimDuong, KICH_LUOI } from '../loi/tim-duong';
import { laBam, taoTheoDuong } from '../loi/bam-de-di';
import { conTroCanh, daKeo, lopConTro, type ConTroCanh } from '../loi/con-tro';
import { coChuCanhBao, type MucVien } from '../loi/cho-tha';
import { type Poi } from '../loi/poi';
import { thongTinDonVi } from '../loi/dia-danh-may-chu';
import { taoBanDoNho } from '../giao-dien/ban-do-nho';
import { t } from '../loi/ngon-ngu';
import { KHOA_GOI_Y, bamGoiY, demLuot, docKhoGoiY, goiYThaoTac, nenHienGoiY, type ThietBiGoiY, type TrangThaiGoiY } from '../loi/goi-y-thao-tac';
import type { NguCanh } from './ngu-canh';

export const khoiBangDiaDanh = (nc: NguCanh) => {
  const { hoi, kho, ranh, dlNuoc, d, nguonPoi, poi, nuoc, khung, canh, vl, raDa, may, vung, moHop } = nc;
  // ---- Giao diện: bảng địa danh, danh sách dịch chuyển nhanh, bản đồ nhỏ.
  const hud = hoi('#hud');
  const [hudFpsO, hudFps, hudCao] = [hoi('#hud .hud-fps'), hoi('#hud .hud-fps .hud-so'), hoi('#hud .hud-cao .hud-so')];
  // U1 (c): chấm MẠNG (độ trễ tới phòng) + ô GIÓ (km/h + mũi tên hướng). `gio` ở đây là GIÓ, không phải giờ (`nc.gio`).
  const [hudMangO, hudMang] = [hoi('#hud .hud-mang'), hoi('#hud .hud-mang .hud-so')];
  const [hudGioO, hudGioSo] = [hoi<HTMLElement>('#hud .hud-gio'), hoi('#hud .hud-gio .hud-so')];
  /** Số đã ghi lên HUD lần trước - chỉ chạm DOM khi đổi. */
  const hudGhi = { mang: '', mucMang: '', gio: '', gocGio: '' };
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
  const hudToaDo = { ll: '', xz: '', gio: '', oGio: '', nhanGio: '' };
  const [dongHoTocEl, dhTocSo, dhTocKim, dhTocDen] = [hoi('#dong-ho-toc'), hoi('#dong-ho-toc .dht-so'), hoi('#dong-ho-toc .dht-kim'), hoi('#dong-ho-toc .dht-den')];
  const dongHoToc = { hien: false, kmh: -1, den: '', bien: '-', giu: '-', min: '-' };
  const [dhTocBien, dhTocGiu, dhTocMin] = [hoi('#dong-ho-toc .dht-bien'), hoi('#dong-ho-toc .dht-giu'), hoi('#dong-ho-toc .dht-min')];
  // H1 (26/10/2026) - GỢI Ý THAO TÁC (`loi/goi-y-thao-tac.ts`): chip mờ ở đáy giữa (trên đồng hồ tốc độ khi lái), đổi theo trạng thái
  // + thiết bị; nút "?" bật / tắt (nhớ theo máy). Chỉ ghi DOM khi trạng thái / thiết bị / bật tắt đổi - không cấp phát mỗi khung.
  const chipGoiY = hoi('#chip-goi-y');
  const nutGoiY = hoi<HTMLButtonElement>('#nut-goi-y');
  let khoGoiY = docKhoGoiY((() => { try { return kho?.getItem(KHOA_GOI_Y); } catch { return null; } })());
  const goiYDang: { tt: TrangThaiGoiY | null; tb: ThietBiGoiY | null; hien: boolean } = { tt: null, tb: null, hien: false };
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
  let yRefBamDi = 0;
  const camBamDi = (x: number, z: number): boolean => vl.camTai(x, z, yRefBamDi);
  const hetGioTim = (): boolean => performance.now() > nc.hanTim;
  const vBam = new THREE.Vector3();
  const vDichCuoi = new THREE.Vector3();
  const bayToiRa = { x: 0, z: 0 };
  const xoaDuongCham = () => dichDen.datDuong(0, 0, timDuong.diem, 0, sanTai);
  const huyBamDi = () => { nc.bamDi = null; xoaDuongCham(); };
  const khoiTim = (b: NonNullable<typeof nc.bamDi>) => {
    const q = vl.viTri();
    yRefBamDi = vl.chan();
    timDuong.batDau(q.x, q.z, b.x, b.z);
    b.xa = Math.hypot(b.x - q.x, b.z - q.z) > KICH_LUOI / 2 - 3;
    b.pha = 'tim';
    xoaDuongCham();
  };
  // CAM1 (a) 11/11/2026 - ĐẢO H3: bấm / chạm để đi CHỈ ở Góc nhìn thứ BA. Ở thứ nhất người chơi không thấy chân mình nên bấm
  // xuống đất là đoán mò; ở thứ ba thấy rõ chỗ sẽ tới (xem QUYET_DINH.md).
  const bamDiDuoc = (): boolean =>
    nc.gocNhin === 'thu-ba' && !nc.tour && !nc.coHopMo() && !nc.cheDoAnh && !nc.lap && !nc.du && nc.phuongTien === 'di-bo' && !vl.dangBoi() && !nc.diCung && !nc.diCap;
  const batDauBamDi = (x: number, y: number, z: number): boolean => {
    if (!bamDiDuoc()) return false;
    const bay = nc.cheDoDC === 'bay';
    if (!trongVungChoi(ranh, x, z)) return false;
    // Lớp nạp trễ (nhà, công trình) chưa được vá vòng ra-đa thì vá ngay (chỉ vật liệu mới).
    raDa.va(canh);
    nc.bamDi = { x, y, z, pha: bay ? 'bay' : 'tim', bay, xa: false, lap: 0 };
    if (!bay) khoiTim(nc.bamDi);
    return true;
  };
  const khiBamCanh = (cx: number, cy: number) => {
    const rc = vung.getBoundingClientRect();
    const xoay = vung.classList.contains('xoay');
    const u = xoay ? cy - rc.top : cx - rc.left;
    const v = xoay ? rc.right - cx : cy - rc.top;
    vBam.set((u / Math.max(1, khung.clientWidth)) * 2 - 1, 1 - (v / Math.max(1, khung.clientHeight)) * 2, 0.5).unproject(may).sub(may.position).normalize();
    const kc = vl.tia(may.position, vBam, 1500);
    // NPC1 (b): trúng NPC (trước vật cản đầu tiên) thì mở hội thoại, không đi tới - cả Góc nhìn thứ nhất lẫn thứ ba.
    if (nc.bamTrungNpc(may.position, vBam, kc ?? 1500)) return;
    if (kc === null) return;
    const x = may.position.x + vBam.x * kc;
    const z = may.position.z + vBam.z * kc;
    batDauBamDi(x, Math.max(may.position.y + vBam.y * kc, sanTai(x, z)), z);
  };
  {
    // Phân biệt BẤM với KÉO xoay (`laBam`): chạm hai ngón (thu phóng) không tính; chỉ bấm THẲNG lên cảnh 3D (không trúng nút / HUD).
    const ngonBam = new Map<number, { x: number; y: number; t: number }>();
    let nhieuNgon = false;
    // X1: con trỏ của cảnh (`loi/con-tro.ts`) - tay nắm / nắm chặt khi kéo / mũi tên + vòng khi bấm-để-đi được. Chỉ chuột; chỉ đổi lớp
    // khi kết quả đổi (rê chuột không chạm DOM). Trạng thái trò chơi (ngồi xe, mở hộp...) đổi thì lần rê kế tiếp tự cập nhật.
    let ctDang: ConTroCanh = 'nam'; // `tham-quan.html` đặt sẵn lớp ct-nam cho canvas#canh
    let keoChuot = false;
    // Lúc kéo, `dieu-khien.ts` bắt con trỏ (setPointerCapture) về `#vung` -> trình duyệt vẽ con trỏ của `#vung`, nên lớp nắm chặt
    // đặt lên CẢ `#vung` trong lúc kéo (bỏ ngay khi thả - không để tay nắm tràn sang HUD).
    const datKeo = (keo: boolean) => { keoChuot = keo; vung.classList.toggle(lopConTro('nam-chat'), keo); datConTro(); };
    const datConTro = () => {
      const ct = conTroCanh(keoChuot, bamDiDuoc());
      if (ct === ctDang) return;
      khung.classList.remove(lopConTro(ctDang));
      khung.classList.add(lopConTro(ct));
      ctDang = ct;
    };
    // KHÔNG gọi datConTro() ở đây: getter `nc.gocNhin` đọc biến của main chưa khởi tạo (TDZ) - lần rê chuột đầu tiên tự đặt lớp.
    vung.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const a = ngonBam.get(e.pointerId);
      if (a) { if (!keoChuot && daKeo(e.clientX - a.x, e.clientY - a.y)) datKeo(true); } else if (e.target === khung) datConTro();
    });
    vung.addEventListener('pointerdown', (e) => {
      if (!(e.target instanceof HTMLCanvasElement) || e.target.id !== 'canh' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      ngonBam.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      if (ngonBam.size > 1) nhieuNgon = true;
    });
    const nhaBam = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && keoChuot) datKeo(false);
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
  (window as any).__bamDi = () => (nc.bamDi ? { pha: nc.bamDi.pha, x: nc.bamDi.x, z: nc.bamDi.z, so: timDuong.soDiem(), do: timDuong.soDo(), mo: timDuong.soMo(), chiSo: theoDuong.chiSo } : null);
  return { hud, hudFps, hudFpsO, hudCao, hudMangO, hudMang, hudGioO, hudGioSo, hudGhi, datCanhBaoRanh, bang, bangTen, bangLoai, bangMoTa, bangLienKet, bangAnh, bangNhan, veDonVi, moTenDiaDanh, trangThai, banDo, tdLl, tdXz, dhGio, dhBuoi, hudToaDo, dongHoTocEl, dhTocSo, dhTocKim, dhTocDen, dongHoToc, dhTocMin, dhTocBien, dhTocGiu, capNhatGoiY, hop, ds, oTim, dongDaGhe, bao, sanTai, dichDen, timDuong, theoDuong, camBamDi, hetGioTim, vDichCuoi, bayToiRa, huyBamDi, khoiTim };
};
