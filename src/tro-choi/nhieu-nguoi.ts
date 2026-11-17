/** NHIỀU NGƯỜI CHƠI: đi nhờ xe (Q5, xin / nhận / xuống), người cùng phòng, mũi tên chỉ hướng. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { caoTai } from '../loi/dia-hinh';
import { dungMuiTenDinhVi } from '../the-gioi/mui-ten-dinh-vi';
import { taoChieuRaDa } from '../the-gioi/chieu-ra-da';
import { choTha } from '../loi/cho-tha';
import { nenToanManHinh } from '../loi/thiet-bi';
import { kieuDo, loaiCuaMa } from '../loi/pha-huy';
import { xuLyXin } from '../loi/di-cung';
import { type MucDoHoa } from '../loi/chat-luong';
import { luoiTuMoHinh } from '../the-gioi/va-cham';
import { taoMenu } from '../giao-dien/menu';
import { ganCuonKhiXoay } from '../giao-dien/cuon-xoay';
import { taoQuanLop } from '../giao-dien/quan-lop';
import { LOP_XE_MINH } from '../loi/anh-sang';
import { gocNha } from '../loi/khu-dan-cu';
import { ganDieuKhien } from '../dieu-khien/dieu-khien';
import { maBong, thoiGianBong } from '../loi/bong-bong';
import { boBongBong, veBongBong } from '../the-gioi/bong-bong';
import { boCuc } from '../loi/bo-cuc';
import { danhDauBong } from '../the-gioi/mat-troi';
import { cauBiDa } from '../giao-dien/nhieu-nguoi';
import { dungNguoiChoiKhac } from '../the-gioi/nguoi-choi-khac';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

/** Hộp CON: mở từ trong một hộp khác nên ĐẨY lên trên, không đóng hộp dưới (đóng hộp dưới thì chúng đóng theo). */
const LUAT_XEP = ['hop-bao-sai', 'xem-anh'];

export const khoiNhieuNguoi = (nc: NguCanh) => {
  const { KHOA_TU_XOAY, hoi, kho, ranh, tg, d, ctLop, ve, canh, choVaCham, nhaMau, kichNha, congTrinh, luoiNhaOsm, hinhDuongVl, hinhBacVl, hinhPcVl, hinhHtVl, caoMat, boNv, boXe, themVatDo, thamSo, bx, bz, tuDaLuu, vl, coVaCham, cauMau, nhieuNguoi } = nc;
  // ---- ĐI NHỜ XE (đợt 9 Q5, Z20 - `loi/di-cung.ts`): `diCung` = đang ngồi xe của người chơi khác; `xinDang` = đã xin, chờ trả lời.
  const nutXinDi = hoi<HTMLButtonElement>('#xin-di');
  const loiXinDi = hoi('#loi-xin-di');
  const oChoDiCung = hoi<HTMLInputElement>('#cho-di-cung');
  try { oChoDiCung.checked = kho?.getItem('ban-do-3d.cho-di-cung') === '1'; } catch { /* riêng tư */ }
  oChoDiCung.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.cho-di-cung', oChoDiCung.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  // Chủ xe của một người đang đi cùng (vẽ người khách ở ghế khách): chính mình hoặc người cùng phòng. Tạo một lần.
  const toiLaChu = { x: 0, z: 0, h: 0, pt: 'di-bo' };
  const timChuXe = (id: number) => {
    if (id === nhieuNguoi.id()) { toiLaChu.x = nc.nv.position.x; toiLaChu.z = nc.nv.position.z; toiLaChu.h = nc.nv.rotation.y; toiLaChu.pt = nc.phuongTien; return toiLaChu; }
    return nhieuNguoi.khac.get(id) ?? null;
  };
  const tenKhac = (id: number) => nhieuNguoi.khac.get(id)?.ten ?? t('Người chơi');
  nutXinDi.addEventListener('click', () => {
    if (nc.ganXin === null) return;
    nhieuNguoi.xinDi(nc.ganXin);
    nc.xinDang = { id: nc.ganXin, luc: performance.now() };
    nutXinDi.hidden = true;
    nc.bao(`${t('Đã xin đi cùng')} ${tenKhac(nc.ganXin)} - ${t('chờ trả lời...')}`);
  });
  const traLoiXin = (ok: boolean) => { if (!nc.xinDen) return; nhieuNguoi.traLoiDi(nc.xinDen.id, ok); nc.xinDen = null; loiXinDi.hidden = true; };
  hoi('#xin-di-co').addEventListener('click', () => traLoiXin(true));
  hoi('#xin-di-khong').addEventListener('click', () => traLoiXin(false));
  nhieuNguoi.nghe.xinDi = (tuId) => {
    const kq = xuLyXin(nc.phuongTien !== 'di-bo', oChoDiCung.checked);
    if (kq !== 'hoi') { nhieuNguoi.traLoiDi(tuId, kq === 'nhan'); if (kq === 'nhan') nc.bao(`${tenKhac(tuId)} ${t('đã lên xe cùng bạn')}`); return; }
    if (nc.xinDen) nhieuNguoi.traLoiDi(nc.xinDen.id, false);
    nc.xinDen = { id: tuId, luc: performance.now() };
    hoi('#loi-xin-di-chu').textContent = `${tenKhac(tuId)} ${t('xin đi cùng')}`;
    loiXinDi.hidden = false;
  };
  // Q1: quản trị đá khỏi phòng / khóa / xóa thiết bị -> báo lý do (thông báo dài hơn mặc định để kịp đọc).
  nhieuNguoi.nghe.biDa = (l, khoa) => { nc.bao(cauBiDa(l, khoa, t)); };
  // Đợt 9 Q6 (Z24): người cùng phòng tông đổ một vật -> máy này vẽ đúng vật đó văng / cong rồi tổ công nhân dựng lại.
  nhieuNguoi.nghe.doVat = (m) => {
    const loai = loaiCuaMa(m.ma);
    if (!loai || nc.phaHuy?.dangDo(m.ma)) return;
    const kieu = kieuDo(loai, Math.hypot(m.vx, m.vz));
    if (kieu !== 'rung') themVatDo({ ma: m.ma, loai, kieu, x0: m.x, z0: m.z, vx: m.vx, vz: m.vz, t0: nhieuNguoi.dongHo() });
  };
  nhieuNguoi.nghe.traLoiDi = (tuId, ok) => {
    if (!nc.xinDang || nc.xinDang.id !== tuId) return;
    nc.xinDang = null;
    if (!ok) { nc.bao(`${tenKhac(tuId)} ${t('đã từ chối')}`); return; }
    if (nc.phuongTien !== 'di-bo') nc.xuongXe();
    if (nc.cheDoDC === 'bay') nc.roiBay(false);
    nc.diCung = { id: tuId, ten: tenKhac(tuId) };
    nc.bao(`${t('Đang đi cùng')} ${nc.diCung.ten} - ${t('bấm Đi bộ (E) để xuống xe')}`);
  };
  /** Thôi đi cùng: bước xuống bên phải xe (người khách ngồi ghế phụ / yên sau). */
  const xuongDiCung = (baoLyDo?: string) => {
    if (!nc.diCung) return;
    const k = nhieuNguoi.khac.get(nc.diCung.id);
    nc.diCung = null;
    if (k && Number.isFinite(k.x)) nc.denNoi(k.x + Math.cos(k.h) * 2, k.z - Math.sin(k.h) * 2);
    if (baoLyDo) nc.bao(baoLyDo);
  };
  const NGAN_SACH_KHAC: Record<MucDoHoa, { so: number; tam: number }> = { thap: { so: 0, tam: 0 }, vua: { so: 6, tam: 90 }, cao: { so: 12, tam: 150 } };
  const nguoiKhac = dungNguoiChoiKhac(cauMau, {
    taoThat: boNv ? (c) => boNv.tao(c) : undefined, boXe: (boXe ?? null) as import('../the-gioi/mo-hinh-xe').BoXe | null,
    nganSach: () => NGAN_SACH_KHAC[nc.muc], khiDung: (o) => danhDauBong(o, true, false),
    // MP1: người gần bóp còi -> dùng kênh còi sẵn có của âm thanh (như còi NPC), giữ 0,2 giây sau gói cuối.
    khiCoi: (loai) => { nc.coiNpc = { loai, den: performance.now() + 200 }; },
  });
  canh.add(nguoiKhac.nhom);
  // Đợt 8 P1: chọn câu là bong bóng hiện NGAY trên đầu mình (không chờ phòng chơi) - kiểu / màu chọn ở thẻ "Câu chào" của modal
  // Nhân vật, gửi kèm mã kiểu để người khác thấy đúng như mình thấy.
  const muiTen = dungMuiTenDinhVi();
  canh.add(muiTen.nhom);
  (window as any).__muiTen = () => ({ p: muiTen.nhom.position.toArray(), hien: muiTen.nhom.visible });
  // H2: vòng ra-đa điểm đáp CHIẾU lên bề mặt (vá vật liệu, không thêm lượt vẽ) - thay hai vòng phẳng vẽ đè của đợt 8.
  const raDa = taoChieuRaDa();
  raDa.va(canh);
  const vMuiTen = new THREE.Vector3();
  const muiTenDap = hoi('#mui-ten-dap');
  const vDap = new THREE.Vector3();
  const menuCau = taoMenu<string>(hoi('#cau-mau'), cauMau().map((c, i) => ({ ma: String(i), nhan: t(c) })), () => '', (ma) => {
    nhieuNguoi.noiCau(Number(ma), maBong(nc.dangBong, nc.giayBong));
    const chu = t(cauMau()[Number(ma)] ?? '');
    if (nc.bongToi) { canh.remove(nc.bongToi.s); boBongBong(nc.bongToi.s); }
    const s = veBongBong(chu, nc.dangBong);
    canh.add(s);
    nc.bongToi = { s, luc: -1, song: thoiGianBong(chu, nc.giayBong) };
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
    /*
     * VL1 (11/11/2026) - THÙNG RÁC LÀ VẬT ĐỘNG: trước đây thùng không có vật cản vật lý nào (người / xe đi xuyên) và lượt bị tông
     * chỉ là quỹ đạo gõ tay. Nay mỗi thùng là một hộp ĐỘNG có CCD: đứng yên thì CHẶN người / xe, bị tông thì văng và dội tiếp vào
     * tường / thùng khác. Lượt tông vẫn phát tin `do-vat` qua phòng nên mọi máy hất cùng một xung lực ở cùng thời điểm trò chơi;
     * tư thế nằm cuối có thể lệch vài centimet giữa các máy - thùng rác là vật trang trí, chấp nhận được.
     */
    nc.maThung = nc.thungRac.map((t) => vl.themVatDong({
      x: t.x, y: caoMat(t.x, t.z) + 0.43, z: t.z, nuaX: 0.27, nuaY: 0.43, nuaZ: 0.27, huong: t.huong, khoiLuong: 11,
    }));
    nc.themVaCham = (o) => vl.themLuoi(...luoiTuMoHinh(o));
    nc.themVaChamHop = (h) => vl.themHop(h);
    nc.themVaChamTru = (t) => vl.themTruTinh(t);
    for (const o of choVaCham.splice(0)) nc.themVaCham(o);
    for (const h of nc.choHop.splice(0)) vl.themHop(h);
    for (const t of nc.choTru.splice(0)) vl.themTruTinh(t);
    // Đợt 8 P2 (Y18): điểm vào chọn TRƯỚC khi có vật cản - trúng nhà (mặt trên cùng là mái / sàn) thì dò ra chỗ trống gần nhất.
    const [vx, vz] = choTha(ranh, bx, bz, (a, b) => vl.matDuoi(a, b, caoTai(d, a, b) + 80), (a, b) => caoTai(d, a, b));
    if (vx !== bx || vz !== bz) vl.dichChuyen(vx, caoTai(d, vx, vz), vz);
  }

  const may = new THREE.PerspectiveCamera(60, 1, 0.3, 30000);
  may.layers.enable(LOP_XE_MINH); // AS1 (c): camera phải thấy lớp riêng của thân xe người chơi
  const vung = hoi('#vung');
  ganCuonKhiXoay(vung);
  // Phím L (đợt 4 Phase A5): bấm nhanh (< 300 ms) đổi đèn, giữ là nháy pha - đo bằng SỰ KIỆN nhấn / nhả, không đo theo khung
  // hình (máy 1-3 khung/giây thì cả nhấn lẫn nhả lọt giữa hai khung).
  const dk = ganDieuKhien(vung, () => vung.classList.contains('xoay'), (ma, e) => { if (ma === 'KeyL') { nc.giuDenTu = performance.now(); nc.khiBamL(); } else if (ma === 'KeyK') nc.khiBamK(); else if (ma === 'KeyJ') nc.khiBamJ(); nc.khiBamPhimTat(ma, e); }, undefined, (ma) => { if (ma === 'KeyL') nc.khiNhaL(); });
  // Nhìn về phía TÂY (núi Cấm) lúc bắt đầu: camera đứng phía đông của nhân vật.
  dk.xoay = tuDaLuu ? tuDaLuu.xoay : Math.PI / 2;
  if (tuDaLuu) nc.nv.rotation.y = tuDaLuu.huong;
  // BỐ CỤC THEO THIẾT BỊ (`loi/bo-cuc.ts`): bốn lớp trên `#vung` + quay 90 độ khi điện thoại cầm dọc. `?xoay=0` tắt (phép thử).
  const kichVung = { rong: window.innerWidth, cao: window.innerHeight };
  const doiCo = () => {
    const bc = boCuc({ rong: window.innerWidth, cao: window.innerHeight, camUng: window.matchMedia('(pointer: coarse)').matches, tuXoay: nc.tuXoay });
    for (const lop of ['xoay', 'cham', 'gon', 'thap'] as const) vung.classList.toggle(lop, bc[lop]);
    vung.classList.toggle('may-tinh', bc.mayTinh);
    vung.style.width = bc.xoay ? `${bc.rong}px` : '';
    vung.style.height = bc.xoay ? `${bc.cao}px` : '';
    const w = bc.rong;
    const h = bc.cao;
    kichVung.rong = w; kichVung.cao = h;
    ve.setSize(w, h, false);
    may.aspect = w / h;
    may.updateProjectionMatrix();
    // Đợt 9 Q4 (Z26) - HẾT CHỚP khi xoay máy: `setSize` xóa canvas, khung kế tiếp mới vẽ lại -> một khung trống. Vẽ lại NGAY.
    if (nc.daVeKhungDau) ve.render(canh, may);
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
  /**
   * U2 (11/11/2026): MỌI hộp thoại đi qua ngăn xếp lớp nổi (`loi/lop-noi.ts` + `giao-dien/quan-lop.ts`) - mở hộp mới thì hộp cũ tự
   * đóng, bấm nhanh hai nút không ra hai hộp chồng nhau. Hộp con ("Góp ý cảnh báo sai", "Xem ảnh") đăng ký luật `xep`.
   */
  const quanLop = taoQuanLop(vung);
  for (const h of document.querySelectorAll<HTMLDialogElement>('dialog')) quanLop.dangKyHop(h, LUAT_XEP.includes(h.id) ? 'xep' : 'doc-quyen');
  const moHop = (h: HTMLDialogElement) => quanLop.mo(h);
  return { nutXinDi, timChuXe, tenKhac, traLoiXin, xuongDiCung, nguoiKhac, muiTen, raDa, vMuiTen, muiTenDap, vDap, may, vung, dk, kichVung, doiCo, moHop, quanLop };
};
