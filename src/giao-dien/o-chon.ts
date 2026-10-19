/**
 * Ô CHỌN TỰ VẼ (đợt 3 ngày 14/10/2026, Phase 1). Danh sách thả xuống của thẻ `select` gốc do HỆ ĐIỀU HÀNH vẽ, nằm ngoài trang:
 * khi vùng chơi bị quay 90 độ (điện thoại cầm dọc, `#vung.xoay`) nó vẫn hiện theo chiều DỌC và mang giao diện của hệ điều hành
 * (lỗi người dùng báo 14/10 ở ô "Mũ, nón"). Ở đây mỗi `select` được thay bằng một nút + danh sách vẽ BẰNG HTML của trang nên quay
 * theo vùng chơi và cùng một kiểu với menu phương tiện / góc nhìn.
 *
 * Thẻ `select` gốc VẪN Ở ĐÓ (ẩn, không nhận tiêu điểm) và vẫn là nguồn giá trị: mã cũ đọc `.value`, nghe `input` / `change`, phép
 * thử gọi `selectOption` - tất cả chạy y như trước. Gán `.value` bằng mã thì nhãn trên nút tự đổi theo.
 *
 * Danh sách đặt `position: fixed` và nằm TRONG hộp thoại chứa ô chọn: hộp modal ở lớp trên cùng (không quay) thì `fixed` tính theo
 * màn hình; hộp không modal trong vùng chơi đã quay thì `fixed` tính theo chính `#vung` (phần tử có `transform` là khối chứa) -
 * nên tọa độ phải đổi sang hệ của vùng chơi (`veHeVung`).
 */

/** Hộp bao trên MÀN HÌNH -> hộp bao trong hệ của vùng chơi đã quay 90 độ theo chiều kim đồng hồ (`#vung.xoay`). THUẦN. */
export const veHeVung = (
  r: { left: number; top: number; right: number; bottom: number }, rongManHinh: number, xoay: boolean,
): { trai: number; tren: number; rong: number; cao: number } => (xoay
  ? { trai: r.top, tren: rongManHinh - r.right, rong: r.bottom - r.top, cao: r.right - r.left }
  : { trai: r.left, tren: r.top, rong: r.right - r.left, cao: r.bottom - r.top });

/**
 * Chỗ đặt danh sách: dưới ô chọn nếu đủ chỗ, không thì phía trên; luôn nằm gọn trong khung `rongKhung x caoKhung` với lề `le`.
 * THUẦN - phép thử đơn vị khẳng định danh sách không bao giờ vượt khung.
 */
export const datDanhSach = (
  o: { trai: number; tren: number; rong: number; cao: number }, caoDs: number, rongKhung: number, caoKhung: number, le = 8,
): { trai: number; tren: number; rong: number; caoToiDa: number } => {
  const rong = Math.min(Math.max(o.rong, 180), rongKhung - 2 * le);
  const trai = Math.min(Math.max(le, o.trai), rongKhung - le - rong);
  const duoi = caoKhung - le - (o.tren + o.cao + 4);
  const tren = o.tren - 4 - le;
  if (caoDs <= duoi || duoi >= tren) {
    const caoToiDa = Math.max(80, duoi);
    return { trai, tren: Math.min(o.tren + o.cao + 4, caoKhung - le - Math.min(caoDs, caoToiDa)), rong, caoToiDa };
  }
  const caoToiDa = Math.max(80, tren);
  const c = Math.min(caoDs, caoToiDa);
  return { trai, tren: Math.max(le, o.tren - 4 - c), rong, caoToiDa };
};

let dangMo: (() => void) | null = null;

/** Đổi một thẻ `select` thành ô chọn tự vẽ. `vung` = phần tử vùng chơi (để biết đang quay hay không). */
export const nangCapOChon = (chon: HTMLSelectElement, vung: HTMLElement): void => {
  if (chon.dataset.tuVe) return;
  chon.dataset.tuVe = '1';
  const nut = document.createElement('button');
  nut.type = 'button';
  nut.className = 'o-chon';
  nut.id = `${chon.id}-nut`;
  nut.setAttribute('aria-haspopup', 'listbox');
  nut.setAttribute('aria-expanded', 'false');
  const chu = document.createElement('span');
  chu.className = 'o-chon-chu';
  nut.append(chu);
  nut.insertAdjacentHTML('beforeend', '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>');
  // Nhãn `<label for>` chỉ sang NÚT (phần tử nhận tiêu điểm); thẻ `select` lui về làm kho giá trị.
  for (const nhan of document.querySelectorAll<HTMLLabelElement>(`label[for="${chon.id}"]`)) {
    nhan.htmlFor = nut.id;
    if (!nhan.id) nhan.id = `${chon.id}-nhan`;
    nut.setAttribute('aria-labelledby', `${nhan.id} ${nut.id}`);
  }
  chon.classList.add('an-chu');
  chon.tabIndex = -1;
  chon.setAttribute('aria-hidden', 'true');
  chon.after(nut);

  const veNhan = () => { chu.textContent = chon.selectedOptions[0]?.textContent ?? ''; };
  // Mã gán `.value` / `.selectedIndex` không phát sự kiện nào - bọc đúng hai thuộc tính đó trên CHÍNH phần tử này.
  for (const ten of ['value', 'selectedIndex'] as const) {
    const mo = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, ten);
    if (!mo?.set || !mo.get) continue;
    Object.defineProperty(chon, ten, { configurable: true, get() { return mo.get?.call(this); }, set(v) { mo.set?.call(this, v); veNhan(); } });
  }
  chon.addEventListener('change', veNhan);
  chon.addEventListener('input', veNhan);
  veNhan();
  // Ô gốc bị khóa (`disabled`, vd ô áo / quần khi mặc bộ toàn thân - đợt 4 Phase B4) thì nút tự vẽ cũng khóa.
  const dongBoKhoa = () => { nut.disabled = chon.disabled; };
  new MutationObserver(dongBoKhoa).observe(chon, { attributes: true, attributeFilter: ['disabled'] });
  dongBoKhoa();

  const ds = document.createElement('ul');
  ds.className = 'menu ds-chon';
  ds.setAttribute('role', 'listbox');
  ds.tabIndex = -1;
  ds.hidden = true;
  const chua = chon.closest('dialog') ?? vung;
  chua.append(ds);

  let muc: HTMLLIElement[] = [];
  const chonMuc = (i: number) => {
    if (i < 0 || i >= chon.options.length) return;
    const doi = chon.selectedIndex !== i;
    chon.selectedIndex = i;
    if (doi) {
      chon.dispatchEvent(new Event('input', { bubbles: true }));
      chon.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  const dong = (traTieuDiem: boolean) => {
    if (ds.hidden) return;
    ds.hidden = true;
    nut.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', ngoai, true);
    if (dangMo === dongNgoai) dangMo = null;
    if (traTieuDiem) nut.focus();
  };
  const dongNgoai = () => dong(false);
  const ngoai = (e: PointerEvent) => { if (!ds.contains(e.target as Node) && !nut.contains(e.target as Node)) dong(false); };
  const sang = (i: number) => {
    muc.forEach((m, k) => m.classList.toggle('sang', k === i));
    muc[i]?.scrollIntoView({ block: 'nearest' });
    if (muc[i]) ds.setAttribute('aria-activedescendant', muc[i].id);
  };
  let dangSang = 0;
  const mo = () => {
    dangMo?.();
    dangMo = dongNgoai;
    muc = [...chon.options].map((op, i) => {
      const li = document.createElement('li');
      li.id = `${chon.id}-muc-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === chon.selectedIndex));
      li.textContent = op.textContent;
      li.addEventListener('click', () => { chonMuc(i); dong(true); });
      return li;
    });
    ds.replaceChildren(...muc);
    ds.hidden = false;
    nut.setAttribute('aria-expanded', 'true');
    const xoay = vung.classList.contains('xoay') && !(chua instanceof HTMLDialogElement && chua.matches(':modal'));
    const o = veHeVung(nut.getBoundingClientRect(), window.innerWidth, xoay);
    const [rongK, caoK] = xoay ? [vung.clientWidth, vung.clientHeight] : [window.innerWidth, window.innerHeight];
    ds.style.maxHeight = '';
    const vt = datDanhSach(o, ds.scrollHeight, rongK, caoK);
    Object.assign(ds.style, { left: `${vt.trai}px`, top: `${vt.tren}px`, width: `${vt.rong}px`, maxHeight: `${vt.caoToiDa}px` });
    dangSang = Math.max(0, chon.selectedIndex);
    sang(dangSang);
    ds.focus({ preventScroll: true });
    document.addEventListener('pointerdown', ngoai, true);
  };
  nut.addEventListener('click', () => (ds.hidden ? mo() : dong(true)));
  nut.addEventListener('keydown', (e) => {
    if (ds.hidden && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); mo(); }
  });
  ds.addEventListener('keydown', (e) => {
    // Esc chỉ đóng danh sách, không đóng luôn hộp thoại chứa nó.
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dong(true); return; }
    if (e.key === 'Tab') { dong(false); return; }
    const n = muc.length;
    const ke = e.key === 'ArrowDown' ? (dangSang + 1) % n : e.key === 'ArrowUp' ? (dangSang - 1 + n) % n
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (ke !== null) { e.preventDefault(); e.stopPropagation(); dangSang = ke; sang(ke); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); chonMuc(dangSang); dong(true); }
  });
  // Hộp thoại đóng / cuộn: danh sách đặt theo tọa độ cố định nên phải đóng theo.
  chua.addEventListener('close', () => dong(false));
  chon.closest('dialog, #nv-bang')?.addEventListener('scroll', () => dong(false), { passive: true });
  window.addEventListener('resize', () => dong(false));
};

/** Nâng cấp mọi `select` trong `goc`. */
export const nangCapMoiOChon = (goc: ParentNode, vung: HTMLElement): void => {
  for (const s of goc.querySelectorAll<HTMLSelectElement>('select')) nangCapOChon(s, vung);
};
