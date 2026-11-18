/** CẢNH SÁT KHU VỰC (Phase 12) + bảng địa danh (yêu thích, chia sẻ, nghe đọc). Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { type NhanVat } from '../the-gioi/nhan-vat';
import { type TrangThaiNv } from '../loi/nhan-vat-that';
import { truocCong } from '../loi/cong-trinh';
import { chuanHoa, type CauHinhNhanVat } from '../loi/nhan-vat';
import { chumHaiNgon, taoBanDoNho } from '../giao-dien/ban-do-nho';
import { DS_KIEU_BAN_DO, NHAN_KIEU_BAN_DO, docKieuBanDo, luuKieuBanDo, type KieuBanDo } from '../loi/ban-do-kieu';
import { chuToaDo, docToaDo, sangLonLat } from '../loi/toa-do';
import { LOAI_CO_CSKV, cauThu } from '../loi/cskv';
import { boCskvTrung } from '../loi/npc-goi';
import { doiYeuThich } from '../loi/so-tay';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiCanhSat = (nc: NguCanh) => {
  const { hoi, kho, ranh, dlNuoc, mt, d, poi, anh, dlDuong, noiDungMayChu, canh, viTriCongTrinh, caoMat, vl, coVaCham, moHop, denNoi, chepLienKet } = nc;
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
  /**
   * ST6g: chỉ số CSKV "cứng" ở trên bị NPC của studio THAY (gói `/api/noi-dung` có công an đứng cùng chỗ). Gói tới SAU khi vào
   * trò chơi nên soát lại 4 lần / giây - rẻ (<= 8 CSKV x vài NPC công an) và không cấp phát khi danh sách không đổi.
   */
  let boCskv = new Set<number>();
  let demBoCskv = 0;
  const cskvBiThay = (dt: number): ReadonlySet<number> => {
    demBoCskv -= dt;
    if (demBoCskv <= 0) { demBoCskv = 0.25; boCskv = boCskvTrung(dsCskv, nc.npcGoi()); }
    return boCskv;
  };
  const hoiThoai = hoi('#hoi-thoai');
  hoi('#hoi-thoai-tiep').addEventListener('click', () => { if (nc.cskvDangNoi) { nc.cskvDangNoi.cau += 1; hoi('#hoi-thoai-chu').textContent = t(cauThu(nc.cskvDangNoi.cau, dlMayChuCskv)); } });
  hoi('#hoi-thoai-dong').addEventListener('click', () => { hoiThoai.hidden = true; if (nc.cskvDangNoi) nc.cskvDangNoi.chao = 99; });
  const dlMayChuCskv = noiDungMayChu.cskv;

  // Bản đồ lớn: bấm vào bản đồ nhỏ để mở; bấm một điểm TRONG xã để dịch chuyển tới đó.
  const hopBanDo = hoi<HTMLDialogElement>('#ban-do-lon');
  const khungLon = hoi<HTMLCanvasElement>('#ban-do-lon-anh');
  // TT1 (c): bản đồ lớn nhận thêm TUYẾN ĐƯỜNG (hiện dần theo mức phóng) và ẢNH VỆ TINH đã nạp sẵn cho mặt đất 3D - không tải thêm tệp nào.
  const banDoLon = taoBanDoNho(khungLon, d, ranh, dlNuoc.ho, poi, true, { duong: dlDuong.duong, anh: (anh?.image as CanvasImageSource | undefined) ?? null });
  const baoBanDo = hoi('#ban-do-lon-bao');
  // Dải nút chọn kiểu nền: dựng từ `loi/ban-do-kieu.ts` (một nguồn nhãn + thứ tự), nhớ lựa chọn giữa các phiên.
  const nutKieu = DS_KIEU_BAN_DO.map((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.kieu = k;
    b.textContent = t(NHAN_KIEU_BAN_DO[k]);
    b.addEventListener('click', () => { datKieuBd(k); luuKieuBanDo(kho, k); });
    return b;
  });
  const dayKieu = hoi('#ban-do-lon-kieu');
  dayKieu.append(...nutKieu);
  const datKieuBd = (k: KieuBanDo) => {
    banDoLon.datKieu(k);
    const dang = banDoLon.kieuDang();
    for (const b of nutKieu) b.setAttribute('aria-pressed', String(b.dataset.kieu === dang));
  };
  datKieuBd(docKieuBanDo(kho));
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
  (window as any).__bdLon = () => ({ k: banDoLon.doPhong(), tam: banDoLon.tuDiemAnh(...giuaAnh()), kieu: banDoLon.kieuDang(), ...banDoLon.soDo() });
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
  nutYeuThich.addEventListener('click', () => { if (nc.poiDangHien) nutYeuThich.setAttribute('aria-pressed', String(doiYeuThich(kho, nc.poiDangHien.ma))); });
  hoi('#dd-chia-se').addEventListener('click', () => { if (nc.poiDangHien) chepLienKet(nc.poiDangHien.x + 4, nc.poiDangHien.z); });
  // Thuyết minh (mục 7.4): trình duyệt tự đọc đoạn giới thiệu - không tệp âm thanh, không gửi gì đi. Chữ vẫn hiện làm phụ đề.
  const nutNghe = hoi('#dd-nghe');
  const coGiong = 'speechSynthesis' in window;
  const dungDoc = () => { if (coGiong) window.speechSynthesis.cancel(); nutNghe.textContent = t('Nghe giới thiệu'); nutNghe.setAttribute('aria-pressed', 'false'); };
  nutNghe.addEventListener('click', () => {
    if (!coGiong || !nc.poiDangHien?.moTa) return;
    if (nutNghe.getAttribute('aria-pressed') === 'true') { dungDoc(); return; }
    const cau = new SpeechSynthesisUtterance(`${nc.poiDangHien.ten}. ${nc.poiDangHien.moTa}`);
    cau.lang = 'vi-VN';
    cau.onend = dungDoc;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(cau);
    nutNghe.textContent = t('Dừng đọc');
    nutNghe.setAttribute('aria-pressed', 'true');
  });
  return { dsCskv, cskvBiThay, hoiThoai, dlMayChuCskv, hopBanDo, banDoLon, moBanDo, nutYeuThich, nutNghe, coGiong, dungDoc };
};
