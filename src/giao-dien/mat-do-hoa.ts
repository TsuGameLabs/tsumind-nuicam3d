/**
 * MẤT NGỮ CẢNH ĐỒ HỌA + MÁY SẮP HẾT BỘ NHỚ (tách khỏi `main.ts` 01/01/2027, LO-0130).
 *
 * Mất ngữ cảnh (GPU reset, máy hết bộ nhớ, tab nền lâu trên iOS): three.js tự giữ + khôi phục; ở đây báo người chơi + máy chủ.
 * O2: trả ngữ cảnh thì về Thấp (thường là hết bộ nhớ GPU) - chọn tay cũng hạ trong phiên (không ghi đè lựa chọn đã lưu); mất nhiều
 * lần hoặc chờ lâu thì hiện nút "Mở lại", phiên kế bắt đầu ở Thấp.
 */
import { t } from '../loi/ngon-ngu';
import type { BoThichUng, MucDoHoa, ThayDoi } from '../loi/chat-luong';
import { nenTaiLaiSauMat } from '../loi/thiet-bi';
import { datMoNhe } from '../loi/mo-nhe';
import { boMoLai, hienMoLai } from './mo-lai';
import { LA_APP } from '../nen-tang';

export interface DauVaoMatDoHoa {
  khung: HTMLCanvasElement;
  thongBao: HTMLElement;
  vung: HTMLElement;
  kho: Storage | null;
  boTuDong: BoThichUng;
  muc: () => MucDoHoa;
  baoLoi: (e: unknown) => void;
  /** Áp mức mới và chuyển lựa chọn sang Tự động trong phiên này. */
  haMuc: (d: ThayDoi) => void;
}

/** Trả hàm đọc số lần đã mất ngữ cảnh. */
export const ganMatDoHoa = ({ khung, thongBao, vung, kho, boTuDong, muc, baoLoi, haMuc }: DauVaoMatDoHoa): (() => number) => {
  let soLan = 0;
  let luc = 0;
  let hen = 0;
  const moiMoLai = () => { thongBao.hidden = true; hienMoLai(vung, 'Đồ họa của máy không khôi phục được.', () => datMoNhe(kho)); };
  khung.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    soLan += 1;
    luc = performance.now();
    baoLoi(new Error('WebGL context lost'));
    thongBao.textContent = t('Mất kết nối đồ họa - đang khôi phục...');
    thongBao.hidden = false;
    clearTimeout(hen);
    if (nenTaiLaiSauMat(soLan, 0)) moiMoLai();
    else hen = window.setTimeout(moiMoLai, 10500);
  });
  khung.addEventListener('webglcontextrestored', () => {
    clearTimeout(hen);
    if (nenTaiLaiSauMat(soLan, (performance.now() - luc) / 1000)) { moiMoLai(); return; }
    boMoLai();
    thongBao.hidden = true;
    haMuc(boTuDong.matNguCanh());
  });
  // Android báo máy sắp hết bộ nhớ (`MainActivity.onTrimMemory`): hạ một mức trước khi hệ điều hành giết tiến trình vẽ.
  if (LA_APP) (window as unknown as { __tsuItNho: () => void }).__tsuItNho = () => {
    if (muc() === 'thap') return;
    boTuDong.datTran(muc() === 'cao' ? 'vua' : 'thap');
    haMuc({ ...boTuDong.trangThai(), lyDo: 'ha-muc' });
  };
  return () => soLan;
};
