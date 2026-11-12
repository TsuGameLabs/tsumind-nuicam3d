/**
 * MENU NGỮ CẢNH trên cảnh 3D (U4, 11/11/2026) - lớp nối DOM. Luật ở `loi/menu-ngu-canh.ts`, vị trí do `loi/lop-noi.ts kepLopNoi`
 * kẹp trong khung nhìn (mở sang trái / lên trên khi sát mép). Đăng ký vào ngăn xếp lớp nổi của U2 (`quanLop`) nên không bao giờ
 * chồng hộp thoại.
 *
 * Mở: PC bấm chuột phải MỘT lần (dời < 6 px, giữ < 350 ms - dùng lại `laBam` của `bam-de-di.ts`; giữ chuột phải rồi kéo vẫn xoay
 * camera); cảm ứng chạm GIỮ 500 ms không dời. Đi lại bằng mũi tên, mũi tên phải mở mục con, Esc đóng.
 */
import { GIU_MO_MENU, buocChon, cayMenuNguCanh, type MucMenu, type TinhHinhMenu } from '../loi/menu-ngu-canh';
import { DOI_TOI_DA, GIU_TOI_DA, laBam } from '../loi/bam-de-di';
import type { QuanLop } from './quan-lop';

export interface MenuNguCanh {
  /** Mở tại điểm (toạ độ MÀN HÌNH của sự kiện). */
  mo: (x: number, y: number) => void;
  dong: () => void;
  dangMo: () => boolean;
}

export const ganMenuNguCanh = (
  vung: HTMLElement,
  quanLop: QuanLop,
  tinhHinh: () => TinhHinhMenu,
  lam: (ma: string, maCon?: string) => void,
  dich: (s: string) => string,
  bao: (chu: string) => void,
): MenuNguCanh => {
  const el = document.createElement('div');
  el.id = 'menu-nc';
  el.className = 'pop menu-nc';
  el.setAttribute('role', 'menu');
  el.hidden = true;
  vung.append(el);
  // Ô NEO rộng 0: `kepLopNoi` coi điểm bấm là ô neo nên menu mở ngay tại đó, lật lên / sang trái khi sát mép.
  const neo = document.createElement('span');
  neo.id = 'menu-nc-neo';
  neo.setAttribute('aria-hidden', 'true');
  vung.append(neo);
  // `canh: 'trai'` = mở SANG PHẢI từ điểm bấm (menu ngữ cảnh), khác popover ô giờ vốn căn mép phải.
  quanLop.dangKyPop(el, () => neo, { canh: 'trai', khiDong: () => { chon = -1; moCon = null; } });

  let ds: MucMenu[] = [];
  let chon = -1;
  let moCon: string | null = null;

  const ve = () => {
    el.textContent = '';
    ds.forEach((m, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', m.con ? 'menuitem' : 'menuitem');
      b.dataset.ma = m.ma;
      b.disabled = Boolean(m.tat);
      b.className = i === chon ? 'dang-chon' : '';
      if (m.con) b.setAttribute('aria-haspopup', 'menu');
      const nhan = document.createElement('span');
      nhan.textContent = dich(m.nhan);
      b.append(nhan);
      if (m.con) {
        const mui = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        mui.setAttribute('class', 'bt mui-con');
        mui.setAttribute('viewBox', '0 0 24 24');
        mui.setAttribute('aria-hidden', 'true');
        mui.innerHTML = '<path d="m9 6 6 6-6 6"/>';
        b.append(mui);
      }
      if (m.tat && m.viSao) b.title = dich(m.viSao);
      b.addEventListener('click', () => bam(m));
      el.append(b);
      if (m.con && moCon === m.ma) {
        const o = document.createElement('div');
        o.className = 'menu-nc-con';
        o.setAttribute('role', 'menu');
        for (const c of m.con) {
          const cb = document.createElement('button');
          cb.type = 'button';
          cb.setAttribute('role', 'menuitem');
          cb.textContent = dich(c.nhan);
          cb.addEventListener('click', () => { quanLop.dong(el); lam(m.ma, c.ma); });
          o.append(cb);
        }
        el.append(o);
      }
    });
  };

  const bam = (m: MucMenu) => {
    if (m.tat) { if (m.viSao) bao(dich(m.viSao)); return; }
    if (m.con) { moCon = moCon === m.ma ? null : m.ma; ve(); quanLop.kepLai(); return; }
    quanLop.dong(el);
    lam(m.ma);
  };

  const mo = (x: number, y: number) => {
    ds = cayMenuNguCanh(tinhHinh());
    chon = -1;
    moCon = null;
    // Ô neo 0 x 0 đặt tại điểm bấm, tính theo hệ của vùng chơi (điện thoại cầm dọc quay 90 độ: dùng offset chứ không dùng toạ độ màn).
    const o = vung.getBoundingClientRect();
    neo.style.left = `${x - o.left}px`;
    neo.style.top = `${y - o.top}px`;
    ve();
    quanLop.mo(el);
  };

  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      chon = buocChon(ds, chon, e.key === 'ArrowDown' ? 1 : -1);
      ve();
      el.querySelector<HTMLElement>('button.dang-chon')?.focus();
    } else if (e.key === 'ArrowRight') {
      const m = ds[chon];
      if (m?.con && !m.tat) { e.preventDefault(); moCon = m.ma; ve(); quanLop.kepLai(); el.querySelector<HTMLElement>('.menu-nc-con button')?.focus(); }
    } else if (e.key === 'ArrowLeft') {
      if (moCon) { e.preventDefault(); moCon = null; ve(); quanLop.kepLai(); el.querySelector<HTMLElement>('button.dang-chon')?.focus(); }
    } else if (e.key === 'Enter' || e.key === ' ') {
      const m = ds[chon];
      if (m) { e.preventDefault(); bam(m); }
    }
  });

  // ---- MỞ: chuột phải (PC) - chỉ khi KHÔNG kéo; giữ chuột phải + kéo là xoay camera như cũ.
  let phai: { x: number; y: number; t: number } | null = null;
  vung.addEventListener('pointerdown', (e) => {
    if (e.button === 2 && e.target instanceof HTMLCanvasElement && e.target.id === 'canh') phai = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  vung.addEventListener('pointerup', (e) => {
    if (e.button !== 2 || !phai) return;
    const p = phai;
    phai = null;
    if (laBam(e.clientX - p.x, e.clientY - p.y, performance.now() - p.t, 1)) mo(e.clientX, e.clientY);
  });
  // ---- MỞ: cảm ứng chạm GIỮ 500 ms không dời.
  let giu: { id: number; x: number; y: number; hen: number } | null = null;
  const thoiGiu = () => { if (giu) { window.clearTimeout(giu.hen); giu = null; } };
  vung.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !(e.target instanceof HTMLCanvasElement) || e.target.id !== 'canh') return;
    thoiGiu();
    const [x, y] = [e.clientX, e.clientY];
    giu = { id: e.pointerId, x, y, hen: window.setTimeout(() => { giu = null; mo(x, y); navigator.vibrate?.(12); }, GIU_MO_MENU) };
  });
  vung.addEventListener('pointermove', (e) => {
    if (!giu || giu.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > DOI_TOI_DA) thoiGiu();
  });
  for (const t of ['pointerup', 'pointercancel'] as const) vung.addEventListener(t, thoiGiu);

  return { mo, dong: () => quanLop.dong(el), dangMo: () => quanLop.dangMo(el) };
};
/** Dùng lại hằng của `bam-de-di.ts` để khỏi lệch ngưỡng giữa "bấm để đi" và menu ngữ cảnh. */
export const NGUONG_MENU = { doi: DOI_TOI_DA, giu: GIU_TOI_DA, giuCham: GIU_MO_MENU };
