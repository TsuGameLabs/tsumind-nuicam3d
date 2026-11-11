/**
 * CHỌN KHUNG (đợt 9 Q16, ST2 b): ở công cụ Chọn, kéo chuột TRÁI trên nền (kể cả trong vùng / ruộng / nhà) = khung chữ nhật chọn đối tượng (thay phần chọn);
 * giữ Shift = thêm vào phần chọn (Shift + kéo bắt đầu được cả trên đối tượng, như cũ); giữ Ctrl / Cmd = bỏ khỏi phần chọn.
 * Ở chế độ thành phần (Đỉnh / Cạnh) khung chọn đỉnh / cạnh theo cùng luật. Kéo bắt đầu trên mô hình = dời mô hình (ST1). Dời bản đồ
 * khi đang ở công cụ Chọn: kéo chuột GIỮA hoặc giữ Space + kéo trái (quy ước Figma / Blender); ngón tay vẫn dời như cũ.
 * Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). Phần thuần: `src/loi/loc-chon-studio.ts`.
 */
import * as THREE from 'three';
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import * as L from '../loi/loc-chon-studio';
import { tao } from './dom';
import type { NguCanh } from './ngu-canh';

export const khoiChonKhung = (nc: NguCanh) => {
  let khungChon: { x: number; y: number; el: HTMLDivElement; keo: boolean; pid: number } | null = null;
  let space = false;
  const laNhap = (e: Event) => { const el = e.target as HTMLElement | null; return Boolean(el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)); };
  window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !laNhap(e)) { space = true; if (nc.troTrenKhung) e.preventDefault(); } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') space = false; });
  window.addEventListener('blur', () => { space = false; });

  /** Có việc khác đang giữ chuột trái (đặt / dán, lấy điểm, gắn, dời, khuôn viên, tay cầm gizmo, đỉnh, ghim) thì không mở khung. */
  const banViecKhac = (e: PointerEvent): boolean => {
    const g = nc.gizmo as unknown as { axis: string | null; object?: THREE.Object3D };
    return Boolean(nc.datDan || nc.layDiem || nc.ganCho || nc.diChuyen || nc.kv?.dangSua() || (g.object && g.axis)
      || nc.trungDinh(e.clientX, e.clientY) || nc.trungGhim(e.clientX, e.clientY));
  };

  /** Con trỏ trên THÂN mô hình kéo được - cùng phép chiếu tia với keo-mo-hinh.ts (lưới `nhomThem`, bỏ bản InstancedMesh / khóa). */
  const trungMoHinh = (e: PointerEvent): boolean => {
    if (!nc.lop.moHinh) return false;
    nc.tia.setFromCamera(nc.ndc(e.clientX, e.clientY), nc.may);
    const t = nc.tia.intersectObjects(nc.nhomThem.children, true)[0];
    const id = t?.object.userData.idsInst ? undefined : (t?.object.userData.idThem as string | undefined);
    return Boolean(id && nc.opCua(id)?.loai === 'them' && !nc.khoaDT.has(id));
  };

  nc.ve.domElement.addEventListener('pointerdown', (e) => {
    // Chuột giữa = dời bản đồ (MapControls mặc định là phóng - bánh xe vẫn phóng). Đặt lại mỗi lần vì đổi 2D / 3D ghi đè `mouseButtons`.
    if (e.button === 1 && nc.kn.cheDo() !== 'mat-dat') nc.dk.mouseButtons = { ...nc.dk.mouseButtons, MIDDLE: THREE.MOUSE.PAN };
    if (e.button !== 0 || e.pointerType === 'touch' || nc.cc !== 'chon' || nc.kn.cheDo() === 'mat-dat' || space || e.altKey || banViecKhac(e)) return;
    if (!e.shiftKey) {
      // Bắt đầu trên MÔ HÌNH kéo được = bộ kéo mô hình (keo-mo-hinh.ts) xử lý. Vùng / ruộng / nhà / đường bên dưới KHÔNG chặn khung (khu đã
      // khoanh vùng phủ gần hết bản đồ - "nền trống" thật hiếm khi có). Ctrl + kéo = khung BỎ chọn (xoay bản đồ: kéo chuột phải).
      if (trungMoHinh(e)) return;
    }
    nc.dk.enabled = false;
    const el = tao('div', { lop: 'khung-chon', hidden: true });
    nc.khung.append(el);
    khungChon = { x: e.clientX, y: e.clientY, el, keo: false, pid: e.pointerId };
    try { nc.ve.domElement.setPointerCapture(e.pointerId); } catch { /* đã nhả */ }
  }, { capture: true });

  nc.ve.domElement.addEventListener('pointermove', (e) => {
    if (!khungChon || e.pointerId !== khungChon.pid) return;
    const [x0, y0, x1, y1] = [Math.min(khungChon.x, e.clientX), Math.min(khungChon.y, e.clientY), Math.max(khungChon.x, e.clientX), Math.max(khungChon.y, e.clientY)];
    if (!khungChon.keo && !L.laKhung(x1 - x0, y1 - y0)) return;
    khungChon.keo = true;
    const r = nc.khung.getBoundingClientRect();
    Object.assign(khungChon.el.style, { left: `${x0 - r.left}px`, top: `${y0 - r.top}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
    khungChon.el.hidden = false;
    khungChon.el.classList.toggle('bot', e.ctrlKey || e.metaKey);
  });

  const ket = (e: PointerEvent, huy: boolean) => {
    if (!khungChon || e.pointerId !== khungChon.pid) return;
    const k = khungChon; khungChon = null; k.el.remove(); nc.dk.enabled = true;
    try { nc.ve.domElement.releasePointerCapture(e.pointerId); } catch { /* đã nhả */ }
    if (huy || !k.keo) return;
    const cd = L.cheDoKhung({ shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey });
    const chu = cd === 'bot' ? 'Đã bỏ' : cd === 'them' ? 'Đã chọn thêm' : 'Đã chọn';
    const hTP = nc.tpBat() && nc.cheDoTP !== 'mat' ? nc.hinhChon() : null;
    if (hTP) {
      // E2b: khung chọn ĐỈNH (chế độ Đỉnh) / cạnh có điểm giữa trong khung (chế độ Cạnh).
      const n = hTP.length; const khep = nc.khepChon();
      const pts = nc.cheDoTP === 'dinh' ? hTP.map(([x, z]) => nc.raManHinh(x, nc.cao(x, z) + 2, z))
        : Array.from({ length: BD.soCanh(n, khep) }, (_, i) => { const [a, b] = [hTP[i], hTP[(i + 1) % n]]; const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return nc.raManHinh(x, nc.cao(x, z) + 2, z); });
      const moi = BD.trongKhung(pts, [k.x, k.y, e.clientX, e.clientY]);
      const gop = (cu: number[], toiDa: number) => BD.chiSoHopLe(toiDa, L.gopChon(cu.map(String), moi.map(String), cd).map(Number));
      if (nc.cheDoTP === 'dinh') nc.tpDinh = gop(nc.tpDinh, n); else nc.tpCanh = gop(nc.tpCanh, BD.soCanh(n, khep));
      nc.veChon(); nc.veBangTrai();
      const ten = nc.cheDoTP === 'dinh' ? 'đỉnh' : 'cạnh';
      nc.bao(moi.length ? `${chu} ${moi.length} ${ten} trong khung.` : `Không có ${ten} nào trong khung.`);
      return;
    }
    const ids = CN.chonKhung(nc.ds, (x, z) => nc.raManHinh(x, nc.cao(x, z), z), [k.x, k.y, e.clientX, e.clientY], (t) => CN.laOpTao(t) && !nc.khoaDT.has(t.id) && !nc.anDT.has(t.id) && !L.anTheoLoai(t, nc.anLoai));
    const kq = L.gopChon(nc.idDangChon(), ids, cd);
    if (kq.length) nc.chonNhieu(kq); else { nc.chonThem = []; nc.datChon(null); }
    nc.bao(ids.length ? `${chu} ${ids.length} đối tượng trong khung (đang chọn ${kq.length}).` : 'Không có đối tượng nào trong khung.');
  };
  nc.ve.domElement.addEventListener('pointerup', (e) => ket(e, false));
  nc.ve.domElement.addEventListener('pointercancel', (e) => ket(e, true));
  // Esc giữa lúc kéo khung: bỏ khung, giữ phần chọn cũ (pha capture - trước bộ phím chung, để Esc không bỏ chọn luôn).
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !khungChon) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const k = khungChon; khungChon = null; k.el.remove(); nc.dk.enabled = true;
    try { nc.ve.domElement.releasePointerCapture(k.pid); } catch { /* đã nhả */ }
    nc.bao('Thôi chọn khung.');
  }, true);
};
