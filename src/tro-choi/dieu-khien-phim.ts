/** PHÍM TẮT (mục 7.1): bảng phím của trò chơi, bỏ qua khi đang gõ / mở hộp thoại. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { coMenuMo } from '../giao-dien/menu';
import { ganDieuKhien } from '../dieu-khien/dieu-khien';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiDieuKhienPhim = (nc: NguCanh) => {
  const { hoi, vung, moHop, moDs, hopHd, doiXe, xuongXe, doiCamera, xongLap, menuDongTac, doiCheDo, anGiaoDien, datGiuToc, doiNacGiu, hopBanDo, moBanDo } = nc;
  // ---- Phím tắt (mục 7.1). Đang gõ trong ô nhập hoặc đang mở một hộp thoại thì không bắt.
  // U2 (11/11/2026): MỘT nguồn - ngăn xếp lớp nổi (`nc.quanLop`) biết mọi hộp / popover đang mở, không còn liệt kê từng hộp.
  const coHopMo = () => nc.quanLop.coMo() || nc.nvSapMo;
  // Mã phím nhận từ `ganDieuKhien` đã chuẩn hóa qua bộ gõ tiếng Việt (Telex gửi "ư" thay cho W...) và chỉ gọi khi phím vừa được
  // bấm (gói lặp của bộ gõ không gọi lại) - đợt 4, Phase A1.
  nc.khiBamPhimTat = (ma, e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (ma === 'Escape' && nc.lap) { xongLap(); return; }
    if (ma === 'Escape' && vung.classList.contains('an-gd')) { anGiaoDien(false); return; }
    if (coHopMo() || coMenuMo()) return;
    if (ma === 'KeyX') doiXe();
    else if (ma === 'KeyV') doiCamera();
    else if (ma === 'KeyB') doiCheDo();
    // NPC1: đứng gần NPC (đi bộ) thì E = trò chuyện; không thì E = xuống xe như cũ.
    else if (ma === 'KeyE') { if (!nc.troChuyenNpc()) xuongXe(); }
    else if (ma === 'KeyG') hoi<HTMLButtonElement>('#dong-tac').click();
    else if (ma === 'KeyT') hoi<HTMLButtonElement>('#cau-mau').click();
    else if (ma === 'KeyF') anGiaoDien(!vung.classList.contains('an-gd'));
    else if (ma === 'KeyM') moBanDo();
    else if (ma === 'KeyH') moHop(hopHd);
    else if (ma === 'KeyC' && nc.phuongTien !== 'di-bo') datGiuToc(nc.giuToc === null);
    // Đợt 8 P4 (Y7): phím Z bật / tắt BÒ (đi bộ).
    else if (ma === 'KeyZ' && nc.phuongTien === 'di-bo' && nc.cheDoDC !== 'bay') { nc.dongTac = nc.dongTac === 'bo' ? 'khong' : 'bo'; nc.phaDongTac = 0; menuDongTac.dongBo(); }
    else if ((ma === 'Equal' || ma === 'NumpadAdd') && nc.phuongTien !== 'di-bo') doiNacGiu(1);
    else if ((ma === 'Minus' || ma === 'NumpadSubtract') && nc.phuongTien !== 'di-bo') doiNacGiu(-1);
    else if (ma === 'Tab') { e.preventDefault(); moDs(); }
  };
  return { coHopMo };
};
