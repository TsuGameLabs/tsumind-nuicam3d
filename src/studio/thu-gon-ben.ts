/**
 * ST1 (a) NÚT "Thu gọn" / "Mở rộng" NẰM NGOÀI MÉP SIDEBAR - cả bảng thuộc tính (`#trai`) lẫn bảng phụ (`#phai`). Nút là tab dọc dính
 * vào mép trong (phía bản đồ) của bảng; bảng thu gọn thì tab ở lại mép bản đồ với chữ "Mở rộng". Màn hẹp (<= 900 px, bảng thuộc tính
 * nằm dưới bản đồ): tab ngang ở mép trên bảng; bảng phụ là lớp phủ có nút đóng riêng nên không có tab. Vị trí tính lại theo
 * ResizeObserver / MutationObserver (đồng bộ, không chờ khung hình). Trạng thái bảng thuộc tính nhớ trên máy (khóa cũ X3 giữ nguyên).
 */
import { chuThuGon } from '../loi/giao-dien-studio';
import { bieuTuong } from './bieu-tuong';
import { hoi, tao } from './dom';
import { kho } from './chung';

const KHOA_TRAI = 'ban-do-3d.studio-thu-gon';
const HEP = '(max-width: 900px)';

export const khoiThuGonBen = (coGian: () => void) => {
  const than = hoi('.than');
  const trai = hoi('#trai');
  const phai = hoi('#phai');
  const hep = matchMedia(HEP);
  const taoTab = (id: string, bang: HTMLElement, ten: string) => {
    const b = tao('button', { type: 'button', id, lop: 'tab-ben' });
    b.dataset.ben = bang.id; // KHÔNG `data-bang`: bộ nghe `[data-bang]` của bảng phụ sẽ bắt nhầm.
    b.addEventListener('click', () => dat(bang, !bang.classList.contains('thu-gon')));
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    const ve = () => {
      const t = bang.classList.contains('thu-gon');
      const c = chuThuGon(t, ten);
      // Mũi tên chỉ hướng bảng sẽ đi: thu gọn = về phía mép màn (phải / xuống), mở rộng = ngược lại.
      b.replaceChildren(bieuTuong(hep.matches ? (t ? 'mui-len' : 'mui-xuong') : (t ? 'mui-trai' : 'mui-phai'), 14), tao('span', { lop: 'tab-chu', textContent: c.chu }));
      b.title = c.nhan;
      b.setAttribute('aria-label', c.nhan);
      b.setAttribute('aria-expanded', String(!t));
    };
    return { b, ve };
  };
  const tt = taoTab('tab-trai', trai, 'bảng thuộc tính');
  const tp = taoTab('tab-phai', phai, 'bảng phụ');
  than.append(tt.b, tp.b);

  const datViTri = () => {
    tt.ve(); tp.ve();
    const W = than.clientWidth; const H = than.clientHeight;
    const traiThu = trai.classList.contains('thu-gon');
    if (hep.matches) {
      tp.b.hidden = true;
      tt.b.classList.add('ngang');
      const top = traiThu ? H : trai.offsetTop;
      Object.assign(tt.b.style, { left: `${Math.round(W / 2 - tt.b.offsetWidth / 2)}px`, top: `${Math.round(top - tt.b.offsetHeight)}px` });
      return;
    }
    tt.b.classList.remove('ngang');
    const mepTrai = traiThu ? W : trai.offsetLeft;
    Object.assign(tt.b.style, { left: `${Math.round(mepTrai - tt.b.offsetWidth)}px`, top: `${Math.round(H * 0.32)}px` });
    tp.b.hidden = phai.hidden;
    if (!phai.hidden) {
      const mepPhai = phai.classList.contains('thu-gon') ? mepTrai : phai.offsetLeft;
      Object.assign(tp.b.style, { left: `${Math.round(mepPhai - tp.b.offsetWidth)}px`, top: `${Math.round(H * 0.32 + tt.b.offsetHeight + 8)}px` });
    }
  };
  // Tính ĐỒNG BỘ trong callback quan sát (không chờ khung hình: máy không card đồ họa 1-3 khung/giây làm tab lệch cả giây).
  const henViTri = () => datViTri();

  function dat(bang: HTMLElement, v: boolean): void {
    bang.classList.toggle('thu-gon', v);
    if (bang === trai) { try { kho?.setItem(KHOA_TRAI, v ? '1' : '0'); } catch { /* riêng tư */ } }
    datViTri();
    requestAnimationFrame(coGian);
  }
  try { if (kho?.getItem(KHOA_TRAI) === '1') trai.classList.add('thu-gon'); } catch { /* riêng tư */ }
  const ro = new ResizeObserver(henViTri);
  for (const e of [than, trai, phai]) ro.observe(e);
  const mo = new MutationObserver(henViTri);
  for (const e of [trai, phai]) mo.observe(e, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
  hep.addEventListener('change', henViTri);
  datViTri();
  return {
    /** Lệnh ribbon "Thuộc tính" (thẻ Xem). */
    doiTrai: () => dat(trai, !trai.classList.contains('thu-gon')),
    /** Mở một bảng phụ mới thì bảng phụ hiện đầy đủ. */
    moPhai: () => { if (phai.classList.contains('thu-gon')) dat(phai, false); },
  };
};
