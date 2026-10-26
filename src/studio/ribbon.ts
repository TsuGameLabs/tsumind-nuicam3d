/**
 * Dựng RIBBON (kế hoạch E1) từ danh sách thuần `ribbon-ds.ts` vào `#cong-cu`. Nút công cụ mang `data-cc`, nút thư viện mang
 * `data-nhom` để các bộ nghe sẵn có của `main.ts` gắn được (dựng TRƯỚC khi `main.ts` gắn); bảng phụ / phím / lệnh gọi `lam`.
 * Thẻ đang mở + thu gọn (Ctrl+F1, bấm đúp tên thẻ) nhớ trên máy. Điện thoại: thẻ và nhóm cuộn ngang.
 */
import { tao } from './dom';
import { THE_RIBBON, chuTooltip, nhomTheoThe, type HanhDongRibbon, type MaThe, type NutRibbon } from './ribbon-ds';

const KHOA_THE = 'ban-do-3d.studio-ribbon-the';
const KHOA_GON = 'ban-do-3d.studio-ribbon-gon';

export interface Ribbon {
  /** Đánh dấu nút bảng phụ đang mở (nút công cụ do `main.ts` đánh dấu qua `data-cc`). */
  datBang(bang: string | null): void;
  moThe(ma: MaThe): void;
  doiThuGon(): void;
}

export const dungRibbon = (goc: HTMLElement, lam: (h: HanhDongRibbon, b: NutRibbon) => void, doiPhim: (goc: string) => string, kho: Storage | null): Ribbon => {
  const doc = (k: string) => { try { return kho?.getItem(k) ?? null; } catch { return null; } };
  const ghi = (k: string, v: string) => { try { kho?.setItem(k, v); } catch { /* riêng tư */ } };
  const dsThe = tao('div', { lop: 'rb-the' });
  dsThe.setAttribute('role', 'tablist');
  dsThe.setAttribute('aria-label', 'Thẻ ribbon');
  const than = tao('div', { lop: 'rb-than' });
  const nutBang: HTMLButtonElement[] = [];
  const theNut = new Map<MaThe, HTMLButtonElement>();
  const theKhung = new Map<MaThe, HTMLElement>();
  for (const t of THE_RIBBON) {
    const bt = tao('button', { type: 'button', textContent: t.nhan, id: `rb-the-${t.ma}`, title: 'Bấm đúp hoặc Ctrl+F1: thu gọn / mở ribbon' });
    bt.setAttribute('role', 'tab');
    bt.setAttribute('aria-controls', `rb-${t.ma}`);
    bt.addEventListener('click', () => { if (goc.classList.contains('gon')) doiThuGon(); moThe(t.ma); });
    bt.addEventListener('dblclick', () => doiThuGon());
    theNut.set(t.ma, bt);
    const k = tao('div', { lop: 'rb-khung', id: `rb-${t.ma}` });
    k.setAttribute('role', 'tabpanel');
    k.setAttribute('aria-labelledby', bt.id);
    for (const g of nhomTheoThe(t.ma)) {
      const dsNut = tao('div', { lop: 'rb-nut' });
      for (const b of g.nut) {
        const e = tao('button', { type: 'button', textContent: b.nhan, lop: b.lon ? 'lon' : '' });
        e.dataset.r = b.ma;
        if ('cc' in b.lam) e.dataset.cc = b.lam.cc;
        else if ('nhom' in b.lam) e.dataset.nhom = b.lam.nhom;
        else {
          if ('bang' in b.lam) { e.dataset.rBang = b.lam.bang; nutBang.push(e); }
          const h = b.lam;
          e.addEventListener('click', () => lam(h, b));
        }
        e.title = chuTooltip(b);
        // Tooltip theo phím đang dùng (người dùng đổi được phím ở bảng Phím tắt).
        e.addEventListener('pointerenter', () => { e.title = chuTooltip(b, doiPhim); });
        dsNut.append(e);
      }
      k.append(tao('section', { lop: 'rb-nhom' }, dsNut, tao('span', { lop: 'rb-nhan', textContent: g.nhom })));
    }
    theKhung.set(t.ma, k);
    dsThe.append(bt);
    than.append(k);
  }
  goc.replaceChildren(dsThe, than);
  goc.setAttribute('role', 'region');
  goc.setAttribute('aria-label', 'Ribbon công cụ');

  function moThe(ma: MaThe): void {
    for (const [m, b] of theNut) { b.setAttribute('aria-selected', String(m === ma)); b.tabIndex = m === ma ? 0 : -1; theKhung.get(m)!.hidden = m !== ma; }
    ghi(KHOA_THE, ma);
  }
  function doiThuGon(): void {
    const gon = goc.classList.toggle('gon');
    ghi(KHOA_GON, gon ? '1' : '0');
    dispatchEvent(new Event('resize'));
  }
  // Phím mũi tên giữa các thẻ (mẫu tablist).
  dsThe.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    ev.preventDefault();
    const i = THE_RIBBON.findIndex((t) => theNut.get(t.ma) === document.activeElement);
    const j = (i + (ev.key === 'ArrowRight' ? 1 : -1) + THE_RIBBON.length) % THE_RIBBON.length;
    moThe(THE_RIBBON[j].ma);
    theNut.get(THE_RIBBON[j].ma)!.focus();
  });
  addEventListener('keydown', (ev) => { if (ev.key === 'F1' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); doiThuGon(); } });
  const daLuu = doc(KHOA_THE) as MaThe | null;
  moThe(daLuu && theNut.has(daLuu) ? daLuu : 've');
  if (doc(KHOA_GON) === '1') goc.classList.add('gon');
  return {
    datBang: (bang) => { for (const b of nutBang) b.setAttribute('aria-pressed', String(b.dataset.rBang === bang)); },
    moThe, doiThuGon,
  };
};

