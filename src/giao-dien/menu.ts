/**
 * MENU THẢ XUỐNG (đợt 13/10/2026, Phase 7): một nút mở danh sách lựa chọn - phương tiện, góc nhìn, thời tiết. Theo mẫu ARIA "menu
 * button": nút mang `aria-haspopup` + `aria-expanded`; mục là `menuitemradio`. Bàn phím: Enter / Cách / mũi tên xuống mở; mũi tên
 * lên xuống, Home, End đi giữa các mục; Enter chọn; Esc đóng và trả tiêu điểm về nút; Tab đóng.
 * Phím trong menu KHÔNG lọt xuống cửa sổ: mũi tên vốn là phím đi của nhân vật.
 */
export interface MucMenu<T extends string> { ma: T; nhan: string }

export interface Menu<T extends string> {
  /** Cập nhật nhãn nút + dấu chọn theo giá trị hiện tại (gọi khi giá trị đổi bằng đường khác: phím tắt, ô chọn trong Cài đặt). */
  dongBo: () => void;
  dong: () => void;
  dangMo: () => boolean;
}

/** Vị trí mục kế tiếp khi bấm một phím điều hướng; `null` = phím không phải điều hướng. THUẦN (để thử không cần DOM). */
export const mucKe = (phim: string, dang: number, so: number): number | null => {
  if (so <= 0) return null;
  if (phim === 'ArrowDown') return (dang + 1) % so;
  if (phim === 'ArrowUp') return (dang - 1 + so) % so;
  if (phim === 'Home') return 0;
  if (phim === 'End') return so - 1;
  return null;
};

let demMenu = 0;
const cacMenu: Array<{ dong: () => void }> = [];

/**
 * `tuy.khoa(ma)` = mục đang KHOÁ (hiện mờ, bấm không ăn - vd "Bay tự do" lúc đang thả dù). `tuy.nhanNut(gt)` = chữ trên nút khác
 * tên mục (vd nút phương tiện khi đang đi bộ ghi "Chọn phương tiện" - chữ "Đi bộ" đã thuộc về nút chế độ).
 */
export const taoMenu = <T extends string>(
  nut: HTMLElement, muc: Array<MucMenu<T>>, layGiaTri: () => T, chon: (ma: T) => void, tieuDe = '',
  tuy: { khoa?: (ma: T) => boolean; nhanNut?: (gt: T) => string | null } = {},
): Menu<T> => {
  demMenu += 1;
  const nhan = nut.querySelector<HTMLElement>('.nhan') ?? nut;
  const ds = document.createElement('ul');
  ds.className = 'menu';
  ds.id = `menu-${demMenu}`;
  ds.setAttribute('role', 'menu');
  ds.setAttribute('aria-label', nut.getAttribute('title') ?? nhan.textContent ?? '');
  ds.hidden = true;
  // Dòng tiêu đề của menu ("Chọn phương tiện"...): chỉ để nhìn, không phải một mục chọn.
  if (tieuDe) {
    ds.setAttribute('aria-label', tieuDe);
    const td = document.createElement('li');
    td.className = 'menu-td';
    td.setAttribute('role', 'presentation');
    td.textContent = tieuDe;
    ds.append(td);
  }
  nut.setAttribute('aria-haspopup', 'menu');
  nut.setAttribute('aria-expanded', 'false');
  nut.setAttribute('aria-controls', ds.id);
  const nutMuc = muc.map((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.ma = m.ma;
    b.textContent = m.nhan;
    b.tabIndex = -1;
    const li = document.createElement('li');
    li.setAttribute('role', 'none');
    li.append(b);
    ds.append(li);
    return b;
  });
  nut.insertAdjacentElement('afterend', ds);

  const dongBo = () => {
    const gt = layGiaTri();
    nhan.textContent = tuy.nhanNut?.(gt) ?? muc.find((m) => m.ma === gt)?.nhan ?? '';
    for (const b of nutMuc) {
      b.setAttribute('aria-checked', String(b.dataset.ma === gt));
      b.setAttribute('aria-disabled', String(Boolean(tuy.khoa?.(b.dataset.ma as T))));
    }
  };
  const dangMo = () => !ds.hidden;
  const dong = (traTieuDiem = false) => {
    if (ds.hidden) return;
    ds.hidden = true;
    nut.setAttribute('aria-expanded', 'false');
    if (traTieuDiem) nut.focus();
  };
  const mo = () => {
    for (const m of cacMenu) m.dong();
    dongBo();
    ds.hidden = false;
    nut.setAttribute('aria-expanded', 'true');
    (nutMuc.find((b) => b.getAttribute('aria-checked') === 'true') ?? nutMuc[0])?.focus();
  };
  nut.addEventListener('click', () => { if (dangMo()) dong(); else mo(); });
  nut.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); mo(); }
  });
  ds.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[role="menuitemradio"]');
    if (!b?.dataset.ma || b.getAttribute('aria-disabled') === 'true') return;
    chon(b.dataset.ma as T);
    dongBo();
    dong(true);
  });
  ds.addEventListener('keydown', (e) => {
    // Không để phím lọt xuống cửa sổ (mũi tên = đi, X / V = đổi xe / góc nhìn).
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); dong(true); return; }
    if (e.key === 'Tab') { dong(); return; }
    const ke = mucKe(e.key, nutMuc.indexOf(document.activeElement as HTMLButtonElement), nutMuc.length);
    if (ke !== null) { e.preventDefault(); nutMuc[ke].focus(); }
  });
  // Bấm ra ngoài thì đóng. Nghe ở pha BẮT: canvas của cảnh giữ con trỏ khi kéo nên sự kiện có thể không nổi lên tới document.
  document.addEventListener('pointerdown', (e) => { if (dangMo() && !ds.contains(e.target as Node) && !nut.contains(e.target as Node)) dong(); }, true);
  const menu = { dongBo, dong: () => dong(), dangMo };
  cacMenu.push(menu);
  dongBo();
  return menu;
};

/** Có menu nào đang mở không (đang mở thì phím tắt của trò chơi tạm nghỉ). */
export const coMenuMo = (): boolean => cacMenu.some((m) => (m as Menu<string>).dangMo());
