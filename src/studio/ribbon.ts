/**
 * Dựng RIBBON (kế hoạch E1; E1b kiểu Office 27/10/2026) từ danh sách thuần `ribbon-ds.ts` vào `#cong-cu`. Nút công cụ mang `data-cc`,
 * nút thư viện mang `data-nhom` để các bộ nghe sẵn có của `main.ts` gắn được (dựng TRƯỚC khi `main.ts` gắn - kể cả nút trong menu, đã
 * nằm sẵn trong DOM); bảng phụ / phím / lệnh gọi `lam`. Mọi nút mang `data-r` (mã) + `data-the`.
 * E1b: thẻ Tệp mở BACKSTAGE phủ khung; menu sổ xuống + nút tách (vị trí `fixed` nên không bị khung cuộn cắt); THẺ NGỮ CẢNH
 * (`datNguCanh`); thu gọn THÍCH ỨNG theo `ribbon-xep.ts` (>= 768 px không cuộn ngang; hẹp hơn giữ hàng cuộn ngang); nút mở hộp góc
 * nhóm; THANH TRUY CẬP NHANH (Hoàn tác / Làm lại có sẵn của trang + nút ghim thêm, nhớ trên máy); TÌM LỆNH (Alt+Q); KeyTips (nhả
 * Alt); tooltip giàu (tên, mô tả, phím). Thẻ đang mở + thu gọn (Ctrl+F1, bấm đúp tên thẻ) nhớ trên máy.
 */
import { tao } from './dom';
import { bieuTuong } from './bieu-tuong';
import {
  MENU_RIBBON, NHOM_RIBBON, NUT_NHANH, NUT_RIBBON, THE_RIBBON, chuTooltip, dieuKhienNhom, nhomTheoThe, phimHien, timLenh,
  type HanhDongRibbon, type KhiNgu, type MaThe, type MenuRibbon, type NutRibbon,
} from './ribbon-ds';
import { MUC_TOI_DA, ganKeyTip, xepRibbon } from './ribbon-xep';

const KHOA_THE = 'ban-do-3d.studio-ribbon-the';
const KHOA_GON = 'ban-do-3d.studio-ribbon-gon';
const KHOA_NHANH = 'ban-do-3d.studio-ribbon-nhanh';
/** Dưới mốc này ribbon giữ hàng cuộn ngang (điện thoại) thay vì thu gọn nhóm. */
const RONG_THU_GON = 768;
/** Màn thấp hơn (điện thoại ngang) cũng giữ hàng cuộn ngang - khớp `@media (max-height: 500px)` của `studio.css`. */
const CAO_DIEN_THOAI = 500;

export interface Ribbon {
  /** Đánh dấu nút bảng phụ đang mở (nút công cụ do `main.ts` đánh dấu qua `data-cc`). */
  datBang(bang: string | null): void;
  moThe(ma: MaThe): void;
  doiThuGon(): void;
  /** Hiện / ẩn thẻ ngữ cảnh theo phần chọn hiện tại. */
  datNguCanh(khi: ReadonlySet<KhiNgu>): void;
  /** Mở thẻ / Backstage / nhóm thu gọn / menu chứa nút `ma` rồi trả nút (bài thử + chạy lệnh từ ngoài). */
  hien(ma: string): HTMLElement | null;
  /** Xếp lại (thu gọn thích ứng) thẻ đang mở. */
  xep(): void;
}

const laMuc = (e: Element): boolean => /^menuitem/.test(e.getAttribute('role') ?? '');
const thay = (e: HTMLElement): boolean => e.getClientRects().length > 0;

export const dungRibbon = (
  goc: HTMLElement, lam: (h: HanhDongRibbon, b: NutRibbon) => void, doiPhim: (goc: string) => string, kho: Storage | null,
  trangThai: (h: HanhDongRibbon) => boolean | null = () => null,
): Ribbon => {
  const doc = (k: string) => { try { return kho?.getItem(k) ?? null; } catch { return null; } };
  const ghi = (k: string, v: string) => { try { kho?.setItem(k, v); } catch { /* riêng tư */ } };
  const nutTheoMa = new Map<string, NutRibbon>(NUT_RIBBON.map((b) => [b.ma, b]));
  const chay = (ma: string) => goc.querySelector<HTMLElement>(`[data-r="${ma}"]`)?.click();

  // ---- TOOLTIP GIÀU: một phần tử dùng chung, hiện sau 450 ms rê chuột.
  const goiY = tao('div', { lop: 'rb-goi-y', hidden: true });
  goiY.setAttribute('role', 'tooltip');
  let henGoiY = 0;
  const anGoiY = () => { clearTimeout(henGoiY); goiY.hidden = true; };
  const ganGoiY = (e: HTMLElement, b: NutRibbon, nhan = b.nhan) => {
    // Lúc dựng chưa có bảng đổi phím của `main.ts` (khai báo sau) - ghi phím gốc, đổi theo phím đang dùng khi rê chuột.
    const capNhat = () => { e.dataset.tip = chuTooltip(b, doiPhim); };
    e.dataset.tip = chuTooltip(b);
    e.addEventListener('pointerenter', () => {
      capNhat();
      clearTimeout(henGoiY);
      henGoiY = window.setTimeout(() => {
        const p = phimHien(b, doiPhim);
        goiY.replaceChildren(tao('strong', { textContent: nhan }), tao('span', { textContent: b.mo }), p ? tao('kbd', { textContent: p }) : '');
        goiY.hidden = false;
        const r = e.getBoundingClientRect();
        goiY.style.left = `${Math.max(4, Math.min(r.left, innerWidth - goiY.offsetWidth - 4))}px`;
        goiY.style.top = `${r.bottom + 6 + goiY.offsetHeight > innerHeight ? r.top - goiY.offsetHeight - 6 : r.bottom + 6}px`;
      }, 450);
    });
    e.addEventListener('pointerleave', anGoiY);
    e.addEventListener('pointerdown', anGoiY);
  };

  // ---- POPUP (menu, nhóm thu gọn): ngăn xếp - mở menu TRONG nhóm thu gọn giữ nhóm; bấm ngoài / Esc đóng.
  interface Popup { el: HTMLElement; mo: HTMLElement; dong: () => void }
  const chongPop: Popup[] = [];
  const datViTri = (el: HTMLElement, neo: HTMLElement) => {
    const r = neo.getBoundingClientRect();
    el.style.left = '0px'; el.style.top = `${r.bottom + 2}px`; el.style.maxHeight = `${Math.max(120, innerHeight - r.bottom - 10)}px`;
    el.style.left = `${Math.max(4, Math.min(r.left, innerWidth - el.offsetWidth - 4))}px`;
  };
  const dongPop = (den = 0, traFocus = false) => {
    while (chongPop.length > den) {
      const p = chongPop.pop()!;
      p.dong();
      p.mo.setAttribute('aria-expanded', 'false');
      if (traFocus && chongPop.length === den) p.mo.focus();
    }
  };
  const moPop = (el: HTMLElement, mo: HTMLElement, hien: () => void, dong: () => void, quaPhim: boolean) => {
    const i = chongPop.findIndex((p) => p.el === el);
    if (i >= 0) { dongPop(i, true); return; }
    // Giữ các popup chứa nút mở (menu trong nhóm thu gọn); đóng phần còn lại.
    let giu = 0;
    while (giu < chongPop.length && chongPop[giu].el.contains(mo)) giu += 1;
    dongPop(giu);
    hien();
    datViTri(el, mo);
    mo.setAttribute('aria-expanded', 'true');
    chongPop.push({ el, mo, dong });
    if (quaPhim) el.querySelector<HTMLElement>('[role^="menuitem"], button')?.focus();
  };
  document.addEventListener('pointerdown', (ev) => {
    const t = ev.target as Node;
    let i = chongPop.length;
    while (i > 0 && !chongPop[i - 1].el.contains(t) && !chongPop[i - 1].mo.contains(t)) i -= 1;
    if (i < chongPop.length) dongPop(i);
  }, true);
  const capNhatTich = (m: HTMLElement) => {
    for (const e of m.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')) { const b = nutTheoMa.get(e.dataset.r ?? ''); if (b) e.setAttribute('aria-checked', String(trangThai(b.lam) === true)); }
    for (const k of m.querySelectorAll<HTMLElement>('[role="menuitem"] > kbd')) { const b = nutTheoMa.get((k.parentElement as HTMLElement).dataset.r ?? ''); if (b) k.textContent = phimHien(b, doiPhim); }
  };

  // ---- NÚT
  const nutBang: HTMLElement[] = [];
  const taoNut = (b: NutRibbon, kieu: 'nut' | 'muc' | 'bs'): HTMLButtonElement => {
    const lon = kieu === 'bs' || (kieu === 'nut' && Boolean(b.lon));
    const e = tao('button', { type: 'button', lop: lon ? 'lon' : '' });
    e.dataset.r = b.ma;
    e.dataset.the = b.the;
    e.append(b.bieuTuong ? bieuTuong(b.bieuTuong, lon ? 32 : 20) : tao('span', { lop: 'bt bt-trong' }), tao('span', { lop: 'rb-chu', textContent: b.nhan }));
    if (kieu === 'muc') {
      e.tabIndex = -1;
      e.setAttribute('role', 'lop' in b.lam ? 'menuitemcheckbox' : 'menuitem');
      const p = phimHien(b);
      if (p) e.append(tao('kbd', { textContent: p }));
    }
    if ('cc' in b.lam) e.dataset.cc = b.lam.cc;
    else if ('nhom' in b.lam) e.dataset.nhom = b.lam.nhom;
    else {
      if ('bang' in b.lam) { e.dataset.rBang = b.lam.bang; if (kieu !== 'muc') nutBang.push(e); }
      const h = b.lam;
      e.addEventListener('click', () => {
        if (kieu === 'bs') dongBs();
        lam(h, b);
        const m = e.closest<HTMLElement>('.rb-menu');
        if (m && 'lop' in h) capNhatTich(m);
      });
    }
    // Mục menu (trừ ô tích) xong việc thì đóng mọi popup - kể cả mục công cụ do `main.ts` xử lý qua `data-cc`.
    if (kieu === 'muc' && !('lop' in b.lam)) e.addEventListener('click', () => dongPop(0));
    ganGoiY(e, b);
    return e;
  };
  const taoMenu = (m: MenuRibbon, muc: NutRibbon[]): HTMLElement => {
    const vo = tao('div', { lop: `rb-dk kieu-${m.kieu}${m.lon ? ' lon' : ''}` });
    const pop = tao('div', { lop: 'rb-menu', id: `rbm-${m.ma}`, hidden: true });
    pop.setAttribute('role', 'menu');
    pop.setAttribute('aria-label', m.nhan);
    for (const b of muc) pop.append(taoNut(b, 'muc'));
    const bt = () => bieuTuong(m.bieuTuong, m.lon ? 32 : 20);
    const mo = tao('button', { type: 'button', lop: 'rb-mui' });
    mo.setAttribute('aria-haspopup', 'menu');
    mo.setAttribute('aria-expanded', 'false');
    mo.setAttribute('aria-controls', pop.id);
    mo.dataset.rMenu = m.ma;
    const goiYMenu: NutRibbon = { ma: m.ma, nhan: m.nhan, the: m.the, nhom: m.nhom, mo: m.mo, lam: { nut: '' } };
    if (m.kieu === 'tach') {
      const d = muc.find((x) => x.ma === m.macDinh) ?? muc[0];
      const thanTach = tao('button', { type: 'button', lop: 'rb-mac' }, bt(), tao('span', { lop: 'rb-chu', textContent: m.nhan }));
      thanTach.dataset.rMac = d.ma;
      if ('cc' in d.lam) thanTach.dataset.cc = d.lam.cc;
      else if ('nhom' in d.lam) thanTach.dataset.nhom = d.lam.nhom;
      else {
        if ('bang' in d.lam) { thanTach.dataset.rBang = d.lam.bang; nutBang.push(thanTach); }
        thanTach.addEventListener('click', () => chay(d.ma));
      }
      ganGoiY(thanTach, d, m.nhan);
      mo.setAttribute('aria-label', `${m.nhan}: thêm lựa chọn`);
      mo.append(tao('span', { lop: 'caret', textContent: '▾' }));
      vo.append(thanTach, mo);
    } else {
      mo.append(bt(), tao('span', { lop: 'rb-chu', textContent: m.nhan }), tao('span', { lop: 'caret', textContent: '▾' }));
      vo.append(mo);
    }
    ganGoiY(mo, goiYMenu);
    mo.addEventListener('click', (ev) => moPop(pop, mo, () => { pop.hidden = false; capNhatTich(pop); }, () => { pop.hidden = true; }, ev.detail === 0));
    mo.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowDown' && pop.hidden) { ev.preventDefault(); mo.click(); } });
    pop.addEventListener('keydown', (ev) => {
      const ds = [...pop.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
      const i = ds.indexOf(document.activeElement as HTMLElement);
      const j = ev.key === 'ArrowDown' ? i + 1 : ev.key === 'ArrowUp' ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? ds.length - 1 : null;
      if (j !== null) { ev.preventDefault(); ds[(j + ds.length) % ds.length]?.focus(); } else if (ev.key === 'Tab') dongPop(0);
    });
    vo.append(pop);
    return vo;
  };

  // ---- THẺ + KHUNG
  const dau = tao('div', { lop: 'rb-dau' });
  const dsThe = tao('div', { lop: 'rb-the' });
  dsThe.setAttribute('role', 'tablist');
  dsThe.setAttribute('aria-label', 'Thẻ ribbon');
  const than = tao('div', { lop: 'rb-than' });
  const theNut = new Map<MaThe, HTMLButtonElement>();
  const theKhung = new Map<MaThe, HTMLElement>();
  const nutTep = tao('button', { type: 'button', lop: 'rb-tep', id: 'rb-the-tep', textContent: 'Tệp', title: 'Tệp: mở / nhập, xuất, xuất bản, phiên bản, phím tắt...' });
  nutTep.setAttribute('aria-haspopup', 'dialog');
  nutTep.dataset.ktTen = 'Tệp';
  for (const t of THE_RIBBON) {
    if (t.ma === 'tep') continue;
    const bt = tao('button', { type: 'button', textContent: t.nhan, id: `rb-the-${t.ma}`, title: `${t.nhan} - bấm đúp hoặc Ctrl+F1: thu gọn / mở ribbon`, lop: t.ngu ? 'ngu' : '' });
    bt.setAttribute('role', 'tab');
    bt.setAttribute('aria-controls', `rb-${t.ma}`);
    if (t.ngu) bt.hidden = true;
    bt.addEventListener('click', () => { if (goc.classList.contains('gon')) doiThuGon(); moThe(t.ma); });
    bt.addEventListener('dblclick', () => doiThuGon());
    theNut.set(t.ma, bt);
    const k = tao('div', { lop: 'rb-khung', id: `rb-${t.ma}` });
    k.setAttribute('role', 'tabpanel');
    k.setAttribute('aria-labelledby', bt.id);
    for (const g of nhomTheoThe(t.ma)) {
      const dsNut = tao('div', { lop: 'rb-nut' });
      for (const x of dieuKhienNhom(g.nut)) dsNut.append('nut' in x ? taoNut(x.nut, 'nut') : taoMenu(x.menu, x.muc));
      const nhom = NHOM_RIBBON[`${t.ma}/${g.nhom}`];
      const chan = tao('div', { lop: 'rb-chan' }, tao('span', { lop: 'rb-nhan', textContent: g.nhom }));
      if (nhom?.hop) {
        const hop = nhom.hop;
        const h = tao('button', { type: 'button', lop: 'rb-hop', title: `Mở tùy chọn ${g.nhom.toLowerCase()}` }, bieuTuong('mo-hop', 12));
        h.setAttribute('aria-label', `Mở tùy chọn nhóm ${g.nhom}`);
        h.addEventListener('click', () => lam(hop, { ma: `hop-${g.nhom}`, nhan: g.nhom, the: t.ma, nhom: g.nhom, mo: '', lam: hop }));
        chan.append(h);
      }
      const dau0 = g.nut.find((b) => b.bieuTuong && !b.trong) ?? g.nut[0];
      const gon = tao('button', { type: 'button', lop: 'rb-gon lon' }, bieuTuong(MENU_RIBBON.find((m) => m.ma === dau0.trong)?.bieuTuong ?? dau0.bieuTuong ?? 'nhom', 32),
        tao('span', { lop: 'rb-chu', textContent: g.nhom }), tao('span', { lop: 'caret', textContent: '▾' }));
      gon.setAttribute('aria-haspopup', 'true');
      gon.setAttribute('aria-expanded', 'false');
      const sec = tao('section', { lop: 'rb-nhom' }, gon, dsNut, chan);
      sec.dataset.uu = String(nhom?.uuTien ?? 5);
      sec.dataset.muc = '0';
      sec.setAttribute('aria-label', g.nhom);
      gon.addEventListener('click', (ev) => moPop(dsNut, gon, () => sec.classList.add('noi'), () => { sec.classList.remove('noi'); dsNut.style.cssText = ''; }, ev.detail === 0));
      k.append(sec);
    }
    theKhung.set(t.ma, k);
    dsThe.append(bt);
    than.append(k);
  }
  // Mũi tên trái / phải giữa các điều khiển của thẻ đang mở.
  than.addEventListener('keydown', (ev) => {
    if ((ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') || laMuc(ev.target as Element)) return;
    const k = theKhung.get(theMo);
    if (!k) return;
    const ds = [...k.querySelectorAll<HTMLElement>('button')].filter((e) => thay(e) && !e.closest('.rb-menu'));
    const i = ds.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    ev.preventDefault();
    ds[(i + (ev.key === 'ArrowRight' ? 1 : -1) + ds.length) % ds.length].focus();
  });

  // ---- BACKSTAGE (thẻ Tệp)
  const bs = tao('div', { lop: 'rb-bs', id: 'rb-tep', hidden: true });
  bs.setAttribute('role', 'dialog');
  bs.setAttribute('aria-modal', 'true');
  bs.setAttribute('aria-label', 'Tệp');
  const bsMo = tao('p', { lop: 'tam', textContent: 'Chọn một mục bên trái.' });
  bsMo.setAttribute('aria-live', 'polite');
  const bsTin = tao('p', { lop: 'tam' });
  const nutVe = tao('button', { type: 'button', lop: 'rb-bs-ve' }, bieuTuong('quan-tri', 20), tao('span', { lop: 'rb-chu', textContent: 'Quay lại bản đồ' }));
  nutVe.addEventListener('click', () => dongBs());
  const bsTrai = tao('nav', { lop: 'rb-bs-trai' }, nutVe);
  for (const b of NUT_RIBBON) if (b.the === 'tep') {
    const e = taoNut(b, 'bs');
    const ke = () => { bsMo.textContent = chuTooltip(b, doiPhim); };
    e.addEventListener('focus', ke); e.addEventListener('pointerenter', ke);
    bsTrai.append(e);
  }
  bs.append(bsTrai, tao('div', { lop: 'rb-bs-phai' }, tao('h2', { textContent: 'World Editor - Núi Cấm 3D Studio' }), bsMo, bsTin,
    tao('p', { lop: 'tam', textContent: 'Phím: nhả Alt = KeyTips (chữ trên thẻ / nút), Alt+Q = tìm lệnh, Ctrl+F1 = thu gọn ribbon, Esc = đóng.' })));
  let focusTruocBs: HTMLElement | null = null;
  function moBs(): void {
    dongPop(0);
    focusTruocBs = document.activeElement as HTMLElement | null;
    const so = document.getElementById('so-thay-doi')?.textContent?.trim() || '0';
    bsTin.textContent = `Thay đổi chưa xuất bản: ${so}.`;
    bs.hidden = false;
    nutTep.setAttribute('aria-expanded', 'true');
    bsTrai.querySelector<HTMLElement>('[data-r]')?.focus();
  }
  function dongBs(): void {
    if (bs.hidden) return;
    bs.hidden = true;
    nutTep.setAttribute('aria-expanded', 'false');
    if (focusTruocBs?.isConnected) focusTruocBs.focus();
  }
  nutTep.addEventListener('click', () => (bs.hidden ? moBs() : dongBs()));
  bs.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    const ds = [...bsTrai.querySelectorAll<HTMLElement>('button')];
    const i = ds.indexOf(document.activeElement as HTMLElement);
    ev.preventDefault();
    ds[(i + (ev.key === 'ArrowDown' ? 1 : -1) + ds.length) % ds.length].focus();
  });

  // ---- THANH TRUY CẬP NHANH: Hoàn tác / Làm lại (nút có id sẵn của trang, `main.ts` gắn việc) + nút ghim thêm.
  const nhanh = tao('div', { lop: 'rb-nhanh' });
  nhanh.setAttribute('role', 'toolbar');
  nhanh.setAttribute('aria-label', 'Thanh truy cập nhanh');
  for (const [id, bt] of [['hoan-tac', 'hoan-tac'], ['lam-lai', 'lam-lai']] as const) {
    const e = document.getElementById(id);
    if (!e) continue;
    e.dataset.ktTen = e.textContent?.trim() ?? id;
    e.setAttribute('aria-label', e.dataset.ktTen);
    e.replaceChildren(bieuTuong(bt, 20));
    e.classList.add('rb-q');
    nhanh.append(e);
  }
  const ghim = tao('span', { lop: 'rb-ghim' });
  const dsGhim = (): string[] => { try { const v = JSON.parse(doc(KHOA_NHANH) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => NUT_NHANH.includes(x as string)) : []; } catch { return []; } };
  const veGhim = () => {
    ghim.replaceChildren(...dsGhim().map((ma) => {
      const b = nutTheoMa.get(ma)!;
      const e = tao('button', { type: 'button', lop: 'rb-q' }, bieuTuong(b.bieuTuong ?? 'nhom', 20));
      e.dataset.q = ma;
      e.dataset.ktTen = b.nhan;
      e.setAttribute('aria-label', b.nhan);
      e.addEventListener('click', () => chay(ma));
      ganGoiY(e, b);
      return e;
    }));
  };
  const tuyBien = tao('div', { lop: 'rb-menu', id: 'rbm-nhanh', hidden: true });
  tuyBien.setAttribute('role', 'menu');
  tuyBien.setAttribute('aria-label', 'Tùy biến thanh truy cập nhanh');
  for (const ma of NUT_NHANH) {
    const b = nutTheoMa.get(ma)!;
    const e = tao('button', { type: 'button', tabIndex: -1 }, bieuTuong(b.bieuTuong ?? 'nhom', 20), tao('span', { lop: 'rb-chu', textContent: b.nhan }));
    e.setAttribute('role', 'menuitemcheckbox');
    e.dataset.qMa = ma;
    e.addEventListener('click', () => {
      const ds = dsGhim();
      ghi(KHOA_NHANH, JSON.stringify(ds.includes(ma) ? ds.filter((x) => x !== ma) : [...ds, ma]));
      veGhim(); tichTuyBien();
    });
    tuyBien.append(e);
  }
  const tichTuyBien = () => { const ds = dsGhim(); for (const e of tuyBien.querySelectorAll<HTMLElement>('[data-q-ma]')) e.setAttribute('aria-checked', String(ds.includes(e.dataset.qMa!))); };
  const nutTuyBien = tao('button', { type: 'button', lop: 'rb-q rb-tuy-bien', title: 'Tùy biến thanh truy cập nhanh' }, bieuTuong('tuy-bien', 16));
  nutTuyBien.setAttribute('aria-label', 'Tùy biến thanh truy cập nhanh');
  nutTuyBien.setAttribute('aria-haspopup', 'menu');
  nutTuyBien.setAttribute('aria-expanded', 'false');
  nutTuyBien.addEventListener('click', (ev) => moPop(tuyBien, nutTuyBien, () => { tuyBien.hidden = false; tichTuyBien(); }, () => { tuyBien.hidden = true; }, ev.detail === 0));
  tuyBien.addEventListener('keydown', (ev) => {
    const ds = [...tuyBien.querySelectorAll<HTMLElement>('button')];
    const i = ds.indexOf(document.activeElement as HTMLElement);
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); ds[(i + (ev.key === 'ArrowDown' ? 1 : -1) + ds.length) % ds.length].focus(); }
  });
  nhanh.append(ghim, nutTuyBien, tuyBien);
  veGhim();

  // ---- TÌM LỆNH (Alt+Q): ô nổi + danh sách, Enter chạy lệnh đang chọn.
  const nutTim = tao('button', { type: 'button', lop: 'rb-tim-mo', title: 'Tìm lệnh (Alt+Q)' }, bieuTuong('tim', 16), tao('span', { lop: 'rb-chu', textContent: 'Tìm lệnh' }), tao('kbd', { textContent: 'Alt+Q' }));
  nutTim.setAttribute('aria-haspopup', 'dialog');
  nutTim.dataset.ktTen = 'Q';
  const oTim = tao('input', { type: 'search', placeholder: 'Tìm lệnh: lật, cầu, lớp...', autocomplete: 'off' });
  oTim.setAttribute('role', 'combobox');
  oTim.setAttribute('aria-label', 'Tìm lệnh ribbon');
  oTim.setAttribute('aria-controls', 'rb-tim-kq');
  oTim.setAttribute('aria-expanded', 'false');
  const kqTim = tao('ul', { id: 'rb-tim-kq' });
  kqTim.setAttribute('role', 'listbox');
  const hopTim = tao('div', { lop: 'rb-tim', hidden: true }, oTim, kqTim);
  let dsKq: NutRibbon[] = [];
  let iKq = 0;
  const tenThe = new Map<MaThe, string>(THE_RIBBON.map((t) => [t.ma, t.nhan]));
  const coThe = (the: MaThe) => the === 'tep' || !theNut.get(the)?.hidden;
  const veKq = () => {
    dsKq = timLenh(oTim.value, coThe);
    iKq = 0;
    kqTim.replaceChildren(...dsKq.map((b, i) => {
      const li = tao('li', { id: `rb-kq-${i}` }, b.bieuTuong ? bieuTuong(b.bieuTuong, 16) : tao('span', { lop: 'bt bt-trong' }),
        tao('span', { lop: 'rb-chu', textContent: b.nhan }), tao('small', { textContent: `${tenThe.get(b.the)} › ${b.nhom}` }), phimHien(b, doiPhim) ? tao('kbd', { textContent: phimHien(b, doiPhim)! }) : '');
      li.setAttribute('role', 'option');
      li.dataset.r2 = b.ma;
      li.addEventListener('pointerdown', (ev) => { ev.preventDefault(); chonKq(i); });
      return li;
    }));
    if (oTim.value.trim() && !dsKq.length) kqTim.append(tao('li', { lop: 'tam', textContent: 'Không có lệnh khớp.' }));
    danhDauKq();
  };
  const danhDauKq = () => {
    kqTim.querySelectorAll('li[role="option"]').forEach((li, i) => li.setAttribute('aria-selected', String(i === iKq)));
    oTim.setAttribute('aria-activedescendant', dsKq.length ? `rb-kq-${iKq}` : '');
    oTim.setAttribute('aria-expanded', String(dsKq.length > 0));
  };
  const moTim = () => {
    dongPop(0); dongBs();
    hopTim.hidden = false;
    const r = nutTim.getBoundingClientRect();
    hopTim.style.top = `${r.bottom + 4}px`;
    hopTim.style.left = `${Math.max(4, Math.min(r.right - hopTim.offsetWidth, innerWidth - hopTim.offsetWidth - 4))}px`;
    oTim.focus(); oTim.select(); veKq();
  };
  const dongTim = () => { hopTim.hidden = true; };
  const chonKq = (i: number) => { const b = dsKq[i]; dongTim(); if (b) { oTim.value = ''; const e = hien(b.ma); e?.click(); } };
  nutTim.addEventListener('click', () => (hopTim.hidden ? moTim() : dongTim()));
  oTim.addEventListener('input', veKq);
  oTim.addEventListener('blur', () => setTimeout(() => { if (!hopTim.contains(document.activeElement)) dongTim(); }, 120));
  oTim.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (dsKq.length) { iKq = (iKq + (ev.key === 'ArrowDown' ? 1 : -1) + dsKq.length) % dsKq.length; danhDauKq(); } }
    else if (ev.key === 'Enter') { ev.preventDefault(); chonKq(iKq); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); dongTim(); nutTim.focus(); }
  });

  dau.append(nhanh, nutTep, dsThe, nutTim);
  goc.replaceChildren(dau, than, bs, hopTim, goiY);
  goc.setAttribute('role', 'region');
  goc.setAttribute('aria-label', 'Ribbon công cụ');

  // ---- THU GỌN THÍCH ỨNG
  const rongDo = new WeakMap<HTMLElement, number[]>();
  let henXep = 0;
  function xep(): void {
    const k = theKhung.get(theMo);
    if (!k || k.hidden || goc.classList.contains('gon')) return;
    const ds = [...k.querySelectorAll<HTMLElement>(':scope > .rb-nhom')];
    if (innerWidth < RONG_THU_GON || innerHeight <= CAO_DIEN_THOAI) { for (const s of ds) s.dataset.muc = '0'; return; }
    // Đo lại (lần đầu mở thẻ) phải đóng popup; xếp lại từ bộ đệm thì giữ menu đang mở (ResizeObserver gọi sau mỗi lần mở thẻ).
    if (ds.some((s) => !rongDo.get(s)?.[0])) dongPop(0);
    const nhom = ds.map((s) => {
      let r = rongDo.get(s);
      if (!r || !r[0]) {
        r = [];
        for (let m = 0; m <= MUC_TOI_DA; m += 1) { s.dataset.muc = String(m); r.push(s.getBoundingClientRect().width); }
        rongDo.set(s, r);
      }
      return { uuTien: Number(s.dataset.uu), rong: r };
    });
    const muc = xepRibbon(than.clientWidth - 2, nhom);
    ds.forEach((s, i) => {
      if (s.dataset.muc === String(muc[i])) return;
      const j = chongPop.findIndex((p) => s.contains(p.el));
      if (j >= 0) dongPop(j);
      s.dataset.muc = String(muc[i]);
    });
  }
  const henXepLai = () => { cancelAnimationFrame(henXep); henXep = requestAnimationFrame(xep); };
  new ResizeObserver(henXepLai).observe(than);
  void document.fonts?.ready.then(() => { for (const k of theKhung.values()) for (const s of k.querySelectorAll<HTMLElement>('.rb-nhom')) rongDo.delete(s); henXepLai(); });

  let theMo: MaThe = 've';
  let theThuong: MaThe = 've';
  function moThe(ma: MaThe): void {
    if (ma === 'tep') { moBs(); return; }
    dongPop(0);
    for (const [m, b] of theNut) { b.setAttribute('aria-selected', String(m === ma)); b.tabIndex = m === ma ? 0 : -1; theKhung.get(m)!.hidden = m !== ma; }
    theMo = ma;
    if (!THE_RIBBON.find((t) => t.ma === ma)?.ngu) { theThuong = ma; ghi(KHOA_THE, ma); }
    xep();
  }
  function doiThuGon(): void {
    const gon = goc.classList.toggle('gon');
    ghi(KHOA_GON, gon ? '1' : '0');
    dispatchEvent(new Event('resize'));
    if (!gon) xep();
  }
  const datNguCanh = (khi: ReadonlySet<KhiNgu>) => {
    let doi = false;
    for (const t of THE_RIBBON) {
      if (!t.ngu) continue;
      const b = theNut.get(t.ma)!;
      const an = !khi.has(t.ngu);
      if (b.hidden !== an) { b.hidden = an; doi = true; }
    }
    if (theNut.get(theMo)?.hidden) moThe(theThuong);
    if (doi) henXepLai();
  };
  // Phím mũi tên giữa các thẻ (mẫu tablist).
  dsThe.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    ev.preventDefault();
    const ds = [...theNut.entries()].filter(([, b]) => !b.hidden);
    const i = ds.findIndex(([, b]) => b === document.activeElement);
    const [ma, b] = ds[(i + (ev.key === 'ArrowRight' ? 1 : -1) + ds.length) % ds.length];
    moThe(ma);
    b.focus();
  });

  // ---- KeyTips: nhả Alt (không kèm phím / chuột nào) hiện chữ trên thẻ; gõ chữ = bấm; Esc lùi một bậc.
  let altSach = false;
  let ktDs: HTMLElement[] | null = null;
  let ktGo = '';
  const ktLui: Array<() => HTMLElement[]> = [];
  const tenKt = (e: HTMLElement) => e.dataset.ktTen ?? e.querySelector('.rb-chu')?.textContent ?? e.textContent ?? '';
  const boKt = () => { for (const e of goc.querySelectorAll<HTMLElement>('[data-kt]')) delete e.dataset.kt; };
  const datKt = (ds: HTMLElement[]) => {
    boKt();
    const q = ds.filter((e) => e.classList.contains('rb-q'));
    const con = ds.filter((e) => !e.classList.contains('rb-q'));
    q.forEach((e, i) => { if (i < 9) e.dataset.kt = String(i + 1); });
    const ma = ganKeyTip(con.map(tenKt), q.slice(0, 9).map((_, i) => String(i + 1)));
    con.forEach((e, i) => { e.dataset.kt = ma[i]; });
    ktDs = ds.filter((e) => e.dataset.kt);
    ktGo = '';
    goc.classList.add('kt');
  };
  const thoatKt = () => { boKt(); ktDs = null; ktLui.length = 0; goc.classList.remove('kt'); };
  const phamThe = () => [...nhanh.querySelectorAll<HTMLElement>('.rb-q')].filter(thay).concat(nutTep, [...theNut.values()].filter((b) => !b.hidden), nutTim);
  const phamTrong = (k: HTMLElement) => [...k.querySelectorAll<HTMLElement>('button')].filter((e) => thay(e) && !e.classList.contains('rb-mui') && !e.classList.contains('rb-hop') && (!e.closest('.rb-menu') || k.classList.contains('rb-menu')));
  const kichKt = (e: HTMLElement) => {
    const truoc = chongPop.length;
    e.click();
    const laThe = e.getAttribute('role') === 'tab';
    if (e === nutTep) { ktLui.push(phamThe); datKt(phamTrong(bsTrai)); return; }
    if (laThe) { ktLui.push(phamThe); datKt(phamTrong(theKhung.get(theMo)!)); return; }
    if (chongPop.length > truoc) { const p = chongPop[chongPop.length - 1].el; const cu = ktDs!; ktLui.push(() => cu); datKt(phamTrong(p)); return; }
    thoatKt();
  };
  addEventListener('keydown', (ev) => {
    if (ktDs) {
      if (ev.key === 'Alt' || ev.key === 'Shift') return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (ev.key === 'Escape') { const lui = ktLui.pop(); if (lui) { if (chongPop.length) dongPop(chongPop.length - 1); else dongBs(); datKt(lui()); } else thoatKt(); return; }
      if (!/^[a-z0-9]$/i.test(ev.key)) { thoatKt(); return; }
      ktGo += ev.key.toUpperCase();
      const e = ktDs.find((x) => x.dataset.kt === ktGo);
      if (e) kichKt(e);
      else if (!ktDs.some((x) => x.dataset.kt!.startsWith(ktGo))) ktGo = '';
      return;
    }
    if (ev.key === 'Alt') { altSach = !ev.repeat; return; }
    altSach = false;
    if (ev.altKey && !ev.ctrlKey && (ev.key === 'q' || ev.key === 'Q' || ev.code === 'KeyQ')) { ev.preventDefault(); ev.stopImmediatePropagation(); moTim(); return; }
    if (ev.key === 'F1' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); doiThuGon(); return; }
    if (ev.key === 'Escape') {
      if (chongPop.length) { ev.stopImmediatePropagation(); dongPop(chongPop.length - 1, true); }
      else if (!bs.hidden) { ev.stopImmediatePropagation(); dongBs(); }
    }
  }, true);
  addEventListener('keyup', (ev) => {
    if (ev.key !== 'Alt') return;
    if (altSach) { ev.preventDefault(); if (ktDs) thoatKt(); else { dongPop(0); if (!bs.hidden) { ktLui.push(phamThe); datKt(phamTrong(bsTrai)); } else datKt(phamThe()); } }
    altSach = false;
  }, true);
  addEventListener('pointerdown', () => { altSach = false; if (ktDs) thoatKt(); }, true);
  addEventListener('blur', () => { altSach = false; if (ktDs) thoatKt(); });

  /** Mở chỗ chứa nút `ma` (Backstage / thẻ / nhóm thu gọn / menu). */
  function hien(ma: string): HTMLElement | null {
    const e = goc.querySelector<HTMLElement>(`[data-r="${ma}"]`);
    if (!e) return null;
    const the = e.dataset.the as MaThe;
    if (the === 'tep') { if (bs.hidden) moBs(); return e; }
    dongBs();
    if (goc.classList.contains('gon')) doiThuGon();
    if (theMo !== the) moThe(the);
    dongPop(0);
    const sec = e.closest<HTMLElement>('.rb-nhom');
    if (sec?.dataset.muc === String(MUC_TOI_DA)) sec.querySelector<HTMLElement>('.rb-gon')!.click();
    const m = e.closest<HTMLElement>('.rb-menu');
    if (m) goc.querySelector<HTMLElement>(`[aria-controls="${m.id}"]`)!.click();
    return e;
  }

  const daLuu = doc(KHOA_THE) as MaThe | null;
  moThe(daLuu && theNut.has(daLuu) && !THE_RIBBON.find((t) => t.ma === daLuu)?.ngu ? daLuu : 've');
  if (doc(KHOA_GON) === '1') goc.classList.add('gon');
  return {
    datBang: (bang) => { for (const b of nutBang) b.setAttribute('aria-pressed', String(b.dataset.rBang === bang)); },
    moThe, doiThuGon, datNguCanh, hien, xep,
  };
};
