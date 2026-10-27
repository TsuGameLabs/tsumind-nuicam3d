/** BAY (bật / thôi bay, hoạt cảnh lắp U5 / H2, dù) + ĐỘNG TÁC TẠI CHỖ (Phase 5). Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { HO_BAY_CAT_CANH } from '../loi/dap-dat';
import { datNutBieuTuong, ganHoatAnhNut, svgBieuTuong } from '../giao-dien/bieu-tuong';
import { taoMenu } from '../giao-dien/menu';
import { CAO_TOI_THIEU_DU, NHAN_CHE_DO, type CheDoDiChuyen } from '../loi/camera';
import { CLIP_VAO, DONG_TAC, tuTheCua, type MaDongTac } from '../loi/dong-tac';
import { t } from '../loi/ngon-ngu';
import { khungLap } from '../loi/lap-chong-chong';
import type { NguCanh } from './ngu-canh';

export const khoiBay = (nc: NguCanh) => {
  const { hoi, kho, nuoc, canh, vl, vung, dk, bao, viTriBay, nghiengBay, giamCdCam, menuXe, xuongXe, loiBayXe, dongBayXe } = nc;
  const batBay = () => {
    if (nc.du) { bao(t('Đang thả dù - chờ chạm đất rồi mới bay lại được.')); return; }
    if (nc.cheDoDC === 'bay') return;
    if (nc.phuongTien !== 'di-bo' || nc.diCung) {
      loiBayXe.hidden = false;
      clearTimeout(nc.henBayXe); nc.henBayXe = window.setTimeout(dongBayXe, 8000);
      return;
    }
    dongBayXe();
    // U5 (23/10/2026): HOẠT CẢNH LẮP CHONG CHÓNG (~4 giây, `loi/lap-chong-chong.ts`) trước khi bay. Bấm lại B / phím đi / Esc / cần điều
    // khiển = lắp xong ngay. Chong chóng chưa nạp (nạp trễ) hoặc đang tham quan tự động thì bay ngay như cũ.
    if (nc.lap) { xongLap(); return; }
    xuongXe();
    if (nc.chongChong && !nc.tour) { batDauLap(); return; }
    batBayNgay(0);
  };
  /** Vào chế độ bay (sau hoạt cảnh). `nang` = độ cao hoạt cảnh đã nâng người lên (m). */
  const batBayNgay = (nang: number) => {
    const q = vl.viTri();
    // Bắt đầu ở đúng chỗ đang đứng (mắt), chong chóng kéo lên 1 m trong ~1 giây (xem phần kẹp độ cao trong `vong`).
    viTriBay.set(q.x, vl.chan() + nc.cauHinhNv.cao * 0.93 + nang, q.z);
    nghiengBay[0] = 0; nghiengBay[1] = 0;
    nc.sanHoBay = HO_BAY_CAT_CANH;
    nc.cheDoDC = 'bay';
    // Camera hơi cao sau lưng: thấy lưng + đầu người bay (đợt 4 Phase A4), vẫn kéo xoay 360 độ được. Chỉ nâng góc DỌC - hướng NGANG
    // `dk.xoay` giữ nguyên (U3: giữ hướng camera đang nhìn, thân tự xoay về).
    dk.ngang90 = Math.max(dk.ngang90, 0.45);
  };
  // ---- U5: trạng thái hoạt cảnh lắp. H2 (26/10): KHÔNG còn camera bay vòng / tạm chuyển thứ ba - thứ ba camera đứng yên, thứ nhất ở
  // nguyên trong mắt (cúi nhìn tay, `kLap.matNgang`). Người chơi khác (phòng) thấy nhân vật đứng rồi bay - không đồng bộ từng khung.
  const batDauLap = () => {
    nc.lap = { t: 0, giam: giamCdCam, xoay0: dk.xoay, ngang0: dk.ngang90, gocTruoc: nc.gocNhin };
    nc.kLap = khungLap(0, { cao: nc.cauHinhNv.cao, giam: nc.lap.giam });
  };
  /** Thứ nhất: trả góc nhìn lúc bấm (hoạt cảnh đã cúi / ngước mắt). Thứ ba: camera của người chơi, không đụng. */
  const traMatLap = (l: NonNullable<typeof nc.lap>) => { if (l.gocTruoc === 'thu-nhat' && nc.gocNhin === 'thu-nhat') { dk.xoay = l.xoay0; dk.ngang90 = l.ngang0; } };
  /** Kết thúc hoạt cảnh (hết giờ hoặc bỏ qua): bay ngay từ trạng thái cuối. */
  const xongLap = () => {
    if (!nc.lap) return;
    const l = nc.lap;
    const nang = nc.kLap?.nang ?? 0;
    nc.lap = null; nc.kLap = null;
    traMatLap(l);
    nc.chongChong?.datCanh(null);
    batBayNgay(nang);
    menuCheDo.dongBo();
  };
  (window as any).__lap = () => (nc.lap && nc.kLap ? { t: nc.lap.t, tl: nc.kLap.t, giam: nc.lap.giam, muGan: nc.kLap.muGan, canhLap: nc.kLap.canhLap, matNgang: nc.kLap.matNgang, matTron: nc.kLap.matTron, nang: nc.kLap.nang, goc: nc.gocNhin } : null);
  /** Thôi bay. `thaDu` = bung dù hạ xuống từ chỗ đang bay; không thì đặt thẳng xuống mặt dưới chân. */
  const roiBay = (thaDu = true) => {
    if (nc.cheDoDC !== 'bay') return;
    nc.cheDoDC = 'di-bo';
    const [x, z] = [viTriBay.x, viTriBay.z];
    const yChan = viTriBay.y - nc.cauHinhNv.cao * 0.93;
    const mat = Math.max(vl.matDuoi(x, z, yChan), nuoc.mucTai(x, z) ?? -Infinity);
    if (!thaDu || yChan - mat < CAO_TOI_THIEU_DU) { vl.dichChuyen(x, mat, z); nc.du = null; }
    else nc.du = { x, y: yChan, z, t: 0, loai: nc.loaiDu };
  };
  const menuCheDo = taoMenu<CheDoDiChuyen>(hoi('#doi-che-do'), (['di-bo', 'bay'] as CheDoDiChuyen[]).map((ma) => ({ ma, nhan: t(NHAN_CHE_DO[ma]) })),
    () => nc.cheDoDC, (ma) => { if (ma === 'bay') batBay(); else roiBay(); menuXe.dongBo(); }, t('Chọn chế độ'),
    { khoa: (ma) => ma === 'bay' && nc.du !== null, nhanNut: (gt) => (gt === 'bay' ? t('Thả dù') : null) });
  // ---- ĐỘNG TÁC TẠI CHỖ (đợt 3 ngày 14/10/2026, Phase 5): chọn ở menu; làm tới khi đụng vào điều khiển. Chọn thì xuống xe / thôi bay.
  // Đợt 9 Q2 (Z29): pha chuyển tiếp 0..1 của động tác nằm / ngồi (`loi/dong-tac.ts`). `raTu` = động tác đang ĐỨNG DẬY (tua ngược,
  // người chưa đi được); `choSau` = động tác vừa chọn, bắt đầu khi đã đứng dậy xong.
  /** Thôi động tác đang làm: động tác có chuyển tiếp thì đứng dậy từ từ (tua ngược từ pha hiện tại). */
  const thoiDongTacNay = () => {
    if (nc.dongTac !== 'khong' && CLIP_VAO[tuTheCua(nc.dongTac)] && nc.kVao > 0) nc.raTu = nc.dongTac;
    nc.dongTac = 'khong';
  };
  const chonDongTac = (ma: MaDongTac | 'khong') => {
    nc.huyLap();
    if (ma === nc.dongTac) return;
    const dangNam = nc.dongTac !== 'khong' && Boolean(CLIP_VAO[tuTheCua(nc.dongTac)]) && nc.kVao > 0;
    thoiDongTacNay();
    if (ma === 'khong') return;
    if (dangNam || nc.raTu) nc.choSau = ma; else { nc.dongTac = ma; nc.phaDongTac = 0; nc.kVao = 0; }
    xuongXe(); if (nc.cheDoDC === 'bay') { roiBay(false); menuCheDo.dongBo(); }
  };
  const menuDongTac = taoMenu<MaDongTac | 'khong'>(hoi('#dong-tac'), [{ ma: 'khong' as const, nhan: t('Thôi động tác') }, ...DONG_TAC.map((d) => ({ ma: d.ma, nhan: t(d.nhan) }))],
    () => nc.dongTac, chonDongTac, t('Chọn động tác'),
    { nhanNut: (gt) => (gt === 'khong' ? t('Động tác') : null) });
  // Dây nhảy: một đường cong 24 đỉnh nối hai tay, quay quanh trục ngang của người (vẽ lại mỗi khung khi đang nhảy dây).
  const hinhDay = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3));
  const day = new THREE.Line(hinhDay, new THREE.LineBasicMaterial({ color: '#e11d48' }));
  day.visible = false;
  day.frustumCulled = false;
  canh.add(day);
  const doiCheDo = () => { if (nc.cheDoDC === 'bay') roiBay(); else batBay(); menuCheDo.dongBo(); menuXe.dongBo(); };
  // Kiểu lái trên màn cảm ứng: cần điều khiển (mặc định) hoặc nút mũi tên + chân ga / chân phanh. Nhớ trên thiết bị này.
  const chonKieuLai = hoi<HTMLSelectElement>('#kieu-lai');
  try { chonKieuLai.value = kho?.getItem('ban-do-3d.kieu-lai') === 'nut' ? 'nut' : 'can'; } catch { /* riêng tư */ }
  const apKieuLai = () => vung.classList.toggle('lai-nut', chonKieuLai.value === 'nut');
  chonKieuLai.addEventListener('change', () => { apKieuLai(); nc.veMinhHoaTre(); try { kho?.setItem('ban-do-3d.kieu-lai', chonKieuLai.value); } catch { /* riêng tư */ } });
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
  return { traMatLap, xongLap, roiBay, menuCheDo, thoiDongTacNay, chonDongTac, menuDongTac, hinhDay, day, doiCheDo, chonKieuLai, nutChay, nutNhay };
};
