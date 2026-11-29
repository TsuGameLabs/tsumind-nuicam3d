/** BÀN PHÍM: phím tắt của World Editor (bảng đổi phím riêng, giữ phím, lối tắt công cụ / thành phần / dán). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { anBanThe } from '../loi/tai-nguyen-sinh';
import * as CN from '../loi/chon-nhieu';
import * as L from '../loi/loc-chon-studio';
import * as BD from '../loi/bien-doi-hinh';
import * as TS from './trinh-sua';
import { tao } from './dom';
import { viecEsc } from '../loi/giao-dien-studio';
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
    // ST1: mọi hộp thoại modal đang mở (Đặt mô hình 3D, Nhập mô hình, Xuất bản...) chặn phím tắt - Esc của hộp do trình duyệt đóng.
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || nc.hop.open || document.querySelector('dialog[open]')) { if (e.key === 'Escape' && el !== document.body && !el.closest('dialog')) el.blur(); return; }
    const k0 = e.key.toLowerCase();
    if (k0 === 'escape' && !e.ctrlKey && !e.metaKey) { if (!nc.npcWe.huyDat()) escape(); return; }
    // Phím đã đổi: dịch về phím gốc; phím gốc đã nhường cho phím khác thì bỏ qua.
    // Ctrl + phím KHÔNG đi qua bảng đổi phím (đổi phím công cụ sang c / v từng làm Ctrl+C / Ctrl+V câm).
    const ctrl = e.ctrlKey || e.metaKey;
    const goc = ctrl ? undefined : Object.entries(phimRieng).find(([, v]) => v === k0)?.[0];
    const k = ctrl ? k0 : (goc ?? (phimRieng[k0] ? '' : k0));
    // E6: đang vẽ mà gõ SỐ / @ / . / - thì mở Ô NHẬP SỐ ĐỘNG (kiểu AutoCAD) chứ không đổi công cụ.
    if (nc.nhapSo.go(e)) return;
    // R = xoay bóng 90 độ theo kim đồng hồ (cùng chiều Xoay quanh điểm), Shift+R ngược lại.
    if (nc.datDan && !ctrl && k0 === 'r') { nc.datDan.quay += e.shiftKey ? 1 : -1; nc.veBong(); nc.goiYDan(); return; }
    if (ctrl && k0 === 'd') { e.preventDefault(); const ids = nc.idDangChon(); if (ids.length) { const r = CN.nhanBan(nc.ds, ids); nc.apLenh(r.ds); nc.chonNhieu(r.moi); nc.bao(`Đã nhân bản ${ids.length} đối tượng (lệch 5 m).`); } return; }
    if (e.altKey && /^[1-9]$/.test(k0)) { e.preventDefault(); try { const g = (JSON.parse(kho?.getItem('ban-do-3d.studio-goc-nhin') ?? '[]') as Array<{ m: number[]; t: number[] }>)[Number(k0) - 1]; if (g) { nc.may.position.fromArray(g.m); nc.dk.target.fromArray(g.t); nc.dk.update(); } } catch { /* bỏ qua */ } return; }
    if (ctrl && k === 'z') { e.preventDefault(); if (e.shiftKey) nc.lamLai(); else nc.hoanTac(); return; }
    if (ctrl && k === 'y') { e.preventDefault(); nc.lamLai(); return; }
    if (ctrl && k === 's') { e.preventDefault(); nc.moXuatBan(); return; }
    if ((ctrl && k === 'f') || k === '/') { e.preventDefault(); nc.oTim.focus(); return; }
    // ST2 (c): Ctrl+A khi đang sửa MỘT hình (tuyến đường, hạ tầng, nhà, vùng vẽ mới) = chọn MỌI nút (tự vào chế độ Đỉnh).
    if (ctrl && k === 'a' && nc.coTP()) {
      e.preventDefault();
      if (!nc.tpBat() || nc.cheDoTP !== 'dinh') nc.datTP('dinh');
      nc.tpDinh = L.tatCaNut(nc.hinhChon()?.length ?? 0); nc.veChon(); nc.veBangTrai();
      nc.bao(`Đã chọn ${nc.tpDinh.length} nút - kéo một nút để dời cả nhóm; Ctrl + bấm nút để bỏ, Shift + bấm để thêm.`);
      return;
    }
    if (ctrl && k !== 'c' && k !== 'v') return;
    if (nc.kn.cheDo() === 'mat-dat') {
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); phimGiu.add(k); return; }
      if (k === 'g') { nc.kn.datCheDo('3d'); nc.capNhatCheDo(); return; }
    }
    if (ctrl && k === 'c') { nc.saoChep(); return; }
    if (ctrl && k === 'v') { e.preventDefault(); nc.dan(); return; }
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
      // ST2 (b): chọn nhiều (khung / Shift) -> Delete xóa cả nhóm, một bước hoàn tác.
      const ids = nc.idDangChon();
      if (nc.chonThem.length && ids.length > 1) { let r = nc.ds; for (const id of ids) r = TS.xoaDoiTuong(r, id); nc.apLenh(r); nc.chonThem = []; nc.datChon(null); nc.bao(`Đã xóa ${ids.length} đối tượng (Ctrl+Z để hoàn tác).`); return; }
      // ST10: bản thể sinh từ mã -> ẩn (patch `an`), chọn vẫn giữ để bảng hiện "Hiện lại".
      if (nc.chon.kieu === 'ban-the') { nc.apLenh(anBanThe(nc.ds, nc.chon.id)); nc.veBangTrai(); return; }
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
  /** ST1 (d): Esc hủy MỘT việc theo thứ tự chung `viecEsc` (src/loi/giao-dien-studio.ts) - việc đang dở trước, rồi bỏ chọn. */
  const huyKeoDinh = () => {
    const k = nc.keo;
    if (!k) return;
    nc.keo = null; nc.dk.enabled = true; nc.khung.classList.remove('keo'); nc.huy(nc.nhomVe); nc.veBat(null);
    if (k.kieu === 'ghim') nc.veGhim(); else { nc.veChon(); nc.veBangTrai(); }
  };
  const escape = () => {
    const v = viecEsc({
      dangKeo: Boolean(nc.keo) || nc.dangKeoMH(), datDan: Boolean(nc.datDan), layDiem: Boolean(nc.layDiem), ganCho: Boolean(nc.ganCho),
      matDat: nc.kn.cheDo() === 'mat-dat', anGiaoDien: document.body.classList.contains('an-giao-dien'), diChuyen: Boolean(nc.diChuyen),
      khuonVien: Boolean(nc.kv?.dangSua()), doDo: nc.cc === 'do' && nc.diemDo.length > 0, thanhPhan: nc.tpBat(), dangVe: nc.dangVe.length > 0,
      datMau: nc.cc === 'mo-hinh' && Boolean(nc.moDangChon), coChon: Boolean(nc.chon), bangPhai: Boolean(nc.bangPhai), congCuKhacChon: nc.cc !== 'chon',
    });
    switch (v) {
      case 'huy-keo': if (!nc.huyKeoMH()) huyKeoDinh(); nc.bao('Thôi kéo - trả về chỗ cũ.'); break;
      case 'thoi-dan': nc.thoatDatDan(); nc.bao('Thôi dán.'); break;
      case 'thoi-lay-diem': nc.thoiLayDiem(); nc.bao('Thôi lấy điểm.'); break;
      case 'thoi-gan': nc.thoiGan(); nc.bao('Thôi gắn tòa nhà.'); break;
      case 'thoat-mat-dat': nc.kn.datCheDo('3d'); nc.capNhatCheDo(); break;
      case 'hien-giao-dien': document.body.classList.remove('an-giao-dien'); break;
      case 'huy-di-chuyen': nc.diChuyen = null; nc.huy(nc.nhomVe); nc.capNhatGoiY(); break;
      case 'khuon-vien': if (nc.kv?.phanChon()) nc.kv.chonPhan(null); else nc.kv?.thoatSua(); break;
      case 'xoa-do': nc.diemDo = []; nc.veDo(); nc.veBangTrai(); break;
      case 'thanh-phan': if (nc.cheDoTP !== 'mat' && (nc.tpDinh.length || nc.tpCanh.length)) { nc.tpDinh = []; nc.tpCanh = []; nc.veChon(); nc.veBangTrai(); } else nc.datTP(null); break;
      case 'huy-ve': nc.tuyChon.veCho = null; nc.huyVe(); break;
      case 'bo-mau': nc.moDangChon = null; nc.veBangTrai(); nc.capNhatGoiY(); nc.bao('Thôi đặt mẫu (Esc lần nữa: về công cụ Chọn).'); break;
      case 'bo-chon': nc.tuyChon.veCho = null; nc.chonThem = []; nc.datChon(null); break;
      case 'dong-bang': nc.moBangPhai(null); break;
      case 've-chon': nc.datCongCu('chon'); break;
      default: break;
    }
  };
  return { phimGiu, PHIM_DOI, phimRieng, luuPhim };
};
