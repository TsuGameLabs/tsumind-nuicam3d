/** BÀN PHÍM: phím tắt của World Editor (bảng đổi phím riêng, giữ phím, lối tắt công cụ / thành phần / dán). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import * as TS from './trinh-sua';
import { tao } from './dom';
import { kho, type CongCu } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiBanPhim = (nc: NguCanh) => {
  // ================================================================ bàn phím
  const phimGiu = new Set<string>();
  addEventListener('keyup', (e) => { phimGiu.delete(e.key.toLowerCase()); nc.kn.nhanPhim(e, false); });
  addEventListener('blur', () => phimGiu.clear());
  // Đợt 9 Q16 (W4.4): ĐỔI PHÍM - phím gốc -> phím người dùng chọn (nhớ trên máy).
  const PHIM_DOI: Array<[string, string]> = [['v', 'Chọn'], ['1', 'Điểm'], ['2', 'Đường'], ['3', 'Vùng'], ['4', 'Nhà'], ['5', 'Mô hình'], ['6', 'Địa hình'], ['7', 'Hạ tầng'], ['8', 'Hư hỏng'], ['9', 'Công trình'], ['0', 'Rải cây'], ['u', 'Đo đạc'], ['m', 'Di chuyển'], ['q', 'Vuông góc'], ['f', 'Bay tới'], ['x', 'Bắt lưới'], ['d', '2D / 3D'], ['g', 'Nhìn mặt đất'], ['n', 'Về hướng Bắc'], ['o', 'Bảng Cây đối tượng'], ['k', 'Bảng Góc nhìn']];
  const phimRieng: Record<string, string> = (() => { try { return JSON.parse(kho?.getItem('ban-do-3d.studio-phim') ?? '{}') as Record<string, string>; } catch { return {}; } })();
  const luuPhim = () => { try { kho?.setItem('ban-do-3d.studio-phim', JSON.stringify(phimRieng)); } catch { /* riêng tư */ } };
  addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || nc.hop.open) { if (e.key === 'Escape' && el !== document.body) el.blur(); return; }
    const k0 = e.key.toLowerCase();
    // Phím đã đổi: dịch về phím gốc; phím gốc đã nhường cho phím khác thì bỏ qua.
    // Ctrl + phím KHÔNG đi qua bảng đổi phím (đổi phím công cụ sang c / v từng làm Ctrl+C / Ctrl+V câm).
    const ctrl = e.ctrlKey || e.metaKey;
    const goc = ctrl ? undefined : Object.entries(phimRieng).find(([, v]) => v === k0)?.[0];
    const k = ctrl ? k0 : (goc ?? (phimRieng[k0] ? '' : k0));
    if (nc.datDan && k0 === 'escape') { nc.thoatDatDan(); nc.bao('Thôi dán.'); return; }
    if (nc.layDiem && k0 === 'escape') { nc.thoiLayDiem(); nc.bao('Thôi lấy điểm.'); return; }
    if (nc.ganCho && k0 === 'escape') { nc.thoiGan(); nc.bao('Thôi gắn tòa nhà.'); return; }
    // R = xoay bóng 90 độ theo kim đồng hồ (cùng chiều Xoay quanh điểm), Shift+R ngược lại.
    if (nc.datDan && !ctrl && k0 === 'r') { nc.datDan.quay += e.shiftKey ? 1 : -1; nc.veBong(); nc.goiYDan(); return; }
    if (ctrl && k0 === 'd') { e.preventDefault(); const ids = nc.idDangChon(); if (ids.length) { const r = CN.nhanBan(nc.ds, ids); nc.apLenh(r.ds); nc.chonNhieu(r.moi); nc.bao(`Đã nhân bản ${ids.length} đối tượng (lệch 5 m).`); } return; }
    if (e.altKey && /^[1-9]$/.test(k0)) { e.preventDefault(); try { const g = (JSON.parse(kho?.getItem('ban-do-3d.studio-goc-nhin') ?? '[]') as Array<{ m: number[]; t: number[] }>)[Number(k0) - 1]; if (g) { nc.may.position.fromArray(g.m); nc.dk.target.fromArray(g.t); nc.dk.update(); } } catch { /* bỏ qua */ } return; }
    if (ctrl && k === 'z') { e.preventDefault(); if (e.shiftKey) nc.lamLai(); else nc.hoanTac(); return; }
    if (ctrl && k === 'y') { e.preventDefault(); nc.lamLai(); return; }
    if (ctrl && k === 's') { e.preventDefault(); nc.moXuatBan(); return; }
    if ((ctrl && k === 'f') || k === '/') { e.preventDefault(); nc.oTim.focus(); return; }
    if (ctrl && k === 'a' && nc.tpBat() && nc.cheDoTP === 'dinh') { e.preventDefault(); nc.tpDinh = nc.hinhChon()!.map((_, i) => i); nc.veChon(); nc.veBangTrai(); return; }
    if (ctrl && k !== 'c' && k !== 'v') return;
    if (nc.kn.cheDo() === 'mat-dat') {
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); phimGiu.add(k); return; }
      if (k === 'escape' || k === 'g') { nc.kn.datCheDo('3d'); nc.capNhatCheDo(); return; }
    }
    if (ctrl && k === 'c') { nc.saoChep(); return; }
    if (ctrl && k === 'v') { e.preventDefault(); nc.dan(); return; }
    if (k === 'escape' && document.body.classList.contains('an-giao-dien')) { document.body.classList.remove('an-giao-dien'); return; }
    if (k === 'escape') {
      if (nc.diChuyen) { nc.diChuyen = null; nc.huy(nc.nhomVe); nc.capNhatGoiY(); return; }
      if (nc.kv?.dangSua()) { if (nc.kv.phanChon()) nc.kv.chonPhan(null); else nc.kv.thoatSua(); return; }
      if (nc.cc === 'do' && nc.diemDo.length) { nc.diemDo = []; nc.veDo(); nc.veBangTrai(); return; }
      if (nc.tpBat()) { if (nc.cheDoTP !== 'mat' && (nc.tpDinh.length || nc.tpCanh.length)) { nc.tpDinh = []; nc.tpCanh = []; nc.veChon(); nc.veBangTrai(); } else nc.datTP(null); return; }
      nc.tuyChon.veCho = null;
      if (nc.dangVe.length) nc.huyVe(); else if (nc.chon) nc.datChon(null); else if (nc.bangPhai) nc.moBangPhai(null); else nc.datCongCu('chon');
      return;
    }
    if (nc.kv?.dangSua() && (k === 'w' || k === 'e' || k === 'r')) { nc.kv.datTayCam(k === 'w' ? 'translate' : k === 'e' ? 'rotate' : 'scale'); nc.veBangTrai(); return; }
    if (k === 'm') { nc.batDauDiChuyen(); return; }
    if (k === 'x') { nc.doiBatLuoi(); nc.bao(nc.batLuoi ? 'Bắt lưới: BẬT (1 m, 15 độ, 0,1 lần)' : 'Bắt lưới: tắt'); return; }
    if (k === 'enter' && nc.dangVe.length) { nc.xongVe(); return; }
    if (k === 'backspace' && nc.cc === 'do' && nc.diemDo.length) { e.preventDefault(); nc.diemDo.pop(); nc.veDo(); nc.veBangTrai(); return; }
    if (k === 'backspace' && nc.dangVe.length) { e.preventDefault(); nc.dangVe.pop(); nc.dangVeBat.pop(); nc.veDangVe(); nc.capNhatGoiY(); return; }
    if ((k === 'delete' || k === 'backspace') && nc.chon) {
      e.preventDefault();
      if (nc.tpBat()) { nc.xoaTP(); return; }
      if (nc.xoaDoanChon() || nc.xoaDinhChon()) return;
      if (nc.chon.kieu === 'tao' || nc.chon.kieu === 'nha-sinh' || nc.chon.kieu === 'duong-sinh') { nc.apLenh(TS.xoaDoiTuong(nc.ds, nc.chon.id)); nc.datChon(null); }
      return;
    }
    // E2b: NGỮ CẢNH thành phần (công cụ Chọn + một hình) - 1 / 2 / 3 = đỉnh / cạnh / mặt; ngoài đó vẫn là công cụ vẽ.
    const PHIM_TP: Record<string, BD.CheDoTP> = { 1: 'dinh', 2: 'canh', 3: 'mat' };
    if (PHIM_TP[k] && nc.coTP()) { nc.datTP(PHIM_TP[k]); return; }
    const congCu: Record<string, CongCu> = { v: 'chon', 1: 'diem', 2: 'duong', 3: 'vung', 4: 'nha', 5: 'mo-hinh', 6: 'dia-hinh', 7: 'ha-tang', 8: 'hu-hong', 9: 'cong-trinh', 0: 'rai', u: 'do' };
    if (congCu[k]) { nc.datCongCu(congCu[k]); return; }
    const coMoHinh = nc.chon?.kieu === 'tao' && nc.opCua(nc.chon.id)?.loai === 'them';
    if (coMoHinh && (k === 'w' || k === 'e' || k === 'r')) { nc.datGizmo(k === 'w' ? 'translate' : k === 'e' ? 'rotate' : 'scale'); nc.veBangTrai(); return; }
    if (k === 'q') { nc.vuongGocChon(); return; }
    if (k === 'f' && nc.chon) { const p = nc.viTriCua(nc.chon); if (p) nc.kn.bayToi(p[0], p[1], 160); return; }
    if (k === 'n') { nc.kn.veBac(); return; }
    if (k === 'd') { nc.kn.datCheDo(nc.kn.cheDo() === '2d' ? '3d' : '2d'); nc.capNhatCheDo(); return; }
    if (k === 'g') { nc.kn.datCheDo('mat-dat'); nc.capNhatCheDo(); return; }
    if (k === '+' || k === '=') { nc.kn.phong(0.7); return; }
    if (k === '-' || k === '_') { nc.kn.phong(1.4); return; }
    // T1: mũi tên GIỮ = trôi mượt có tăng / hãm tốc (Shift: xoay / nghiêng) - thay bước nhảy 12% mỗi lần bấm.
    if (k.startsWith('arrow')) { e.preventDefault(); nc.kn.nhanPhim(e, true); return; }
    const bang: Record<string, string> = { b: 'nen', l: 'du-lieu', i: 'van-de', c: 'thay-doi', h: 'lich-su', '?': 'phim', o: 'cay', k: 'goc-nhin' };
    if (bang[k] && k !== '?') { nc.moBangPhai(bang[k]); return; }
    if (bang[e.key]) nc.moBangPhai(bang[e.key]);
  });
  return { phimGiu, PHIM_DOI, phimRieng, luuPhim };
};
