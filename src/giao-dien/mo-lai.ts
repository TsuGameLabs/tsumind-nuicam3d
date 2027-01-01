/**
 * HỘP "MỞ LẠI" (LO-0130): đồ họa không khôi phục được hoặc vòng lặp lỗi liền nhiều khung. App không có nút tải lại của trình duyệt nên
 * phải có nút ngay trong trò chơi. Dựng khi cần, chỉ một hộp.
 */
import { t } from '../loi/ngon-ngu';

export const hienMoLai = (vung: HTMLElement, chu: string, truocKhiMo: () => void): void => {
  if (document.getElementById('mo-lai')) return;
  const hop = document.createElement('section');
  hop.id = 'mo-lai';
  hop.setAttribute('role', 'alertdialog');
  hop.setAttribute('aria-labelledby', 'mo-lai-chu');
  const p = document.createElement('p');
  p.id = 'mo-lai-chu';
  p.textContent = t(chu);
  const nut = document.createElement('button');
  nut.type = 'button';
  nut.textContent = t('Mở lại');
  nut.addEventListener('click', () => { truocKhiMo(); window.location.reload(); });
  hop.append(p, nut);
  vung.append(hop);
  nut.focus();
};

export const boMoLai = (): void => document.getElementById('mo-lai')?.remove();
