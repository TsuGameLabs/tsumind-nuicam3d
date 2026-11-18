/**
 * MỘT NGUỒN cho mọi lớp nổi của trang tham quan (U2, 11/11/2026): hộp thoại `<dialog>` + popover. Luật ở lõi thuần
 * `src/loi/lop-noi.ts`; tệp này chỉ là lớp nối DOM - mở / đóng đúng kiểu (`showModal` hay `show` khi vùng chơi bị quay), kẹp vị trí
 * popover trong `visualViewport` + vùng an toàn, và đồng bộ ngăn xếp khi người chơi đóng hộp bằng Esc / nút Đóng của trình duyệt.
 */
import { NGAN_RONG, dangMo, dongHetLop, dongLop, dongTren, kepLopNoi, locConMo, moLop, tren, type KhungNhin, type KieuLop, type LeAnToan, type LuatLop, type MucLop, type NganLop } from '../loi/lop-noi';

export interface Lop {
  readonly ma: string;
  readonly kieu: KieuLop;
  readonly luat: LuatLop;
  mo: () => void;
  dong: () => void;
  /** Trình duyệt còn đang hiện lớp này? (hộp: `open`; popover: không `hidden`) - dùng để đồng bộ ngăn xếp với DOM thật. */
  conMo: () => boolean;
}

export interface QuanLop {
  /** Đăng ký hộp thoại. Gọi lại với cùng phần tử là vô hại (trả bản đã đăng ký). */
  dangKyHop: (h: HTMLDialogElement, luat?: LuatLop) => void;
  /** Đăng ký popover: phần tử ẩn / hiện bằng `hidden`, vị trí do `kepLopNoi` đặt. `khiMo` / `khiDong` để mượn - trả nội dung. */
  dangKyPop: (el: HTMLElement, neo: () => HTMLElement, ts?: { luat?: LuatLop; canh?: 'phai' | 'trai'; khiMo?: () => void; khiDong?: () => void }) => void;
  mo: (el: HTMLElement) => void;
  /** Chuyển hộp theo chủ ý (Cài đặt -> Hướng dẫn): không tính là "bấm nhanh". */
  doi: (cu: HTMLElement, moi: HTMLElement) => void;
  dong: (el: HTMLElement) => void;
  dongHet: () => void;
  coMo: () => boolean;
  dangMo: (el: HTMLElement) => boolean;
  /** Ngăn xếp đang mở, từ dưới lên (bài thử trình duyệt đọc qua `window.__lop`). */
  ngan: () => readonly MucLop[];
  /** Đặt lại vị trí popover đang mở (resize, cuộn, bàn phím ảo). */
  kepLai: () => void;
}

const le = (): LeAnToan => {
  const s = getComputedStyle(document.documentElement);
  const so = (ten: string) => Number.parseFloat(s.getPropertyValue(ten)) || 0;
  return { tren: so('--at-tren'), phai: so('--at-phai'), duoi: so('--at-duoi'), trai: so('--at-trai') };
};


export const taoQuanLop = (vung: HTMLElement): QuanLop => {
  /**
   * Khung nhìn trong HỆ TOẠ ĐỘ CỦA VÙNG CHƠI. Điện thoại cầm DỌC: `#vung` được quay 90 độ bằng CSS, nên `getBoundingClientRect` và
   * `visualViewport` (hệ MÀN HÌNH) không dùng được để đặt `left` / `top` (hệ đã quay) - lúc đó lấy đúng khổ vùng chơi. Màn thường:
   * dùng `visualViewport` để bàn phím ảo đẩy khung lên thì popover đi theo.
   */
  const khungNhin = (): KhungNhin => {
    if (vung.classList.contains('xoay')) return { trai: 0, tren: 0, rong: vung.clientWidth, cao: vung.clientHeight };
    const v = window.visualViewport;
    return v ? { trai: v.offsetLeft, tren: v.offsetTop, rong: v.width, cao: v.height } : { trai: 0, tren: 0, rong: window.innerWidth, cao: window.innerHeight };
  };
  /** Ô neo trong hệ của vùng chơi: cộng dồn `offsetLeft` / `offsetTop` tới `#vung` (không qua phép quay CSS). */
  const oNeo = (el: HTMLElement) => {
    let [x, y]: [number, number] = [0, 0];
    for (let n: HTMLElement | null = el; n && n !== vung; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    return { trai: x, tren: y, rong: el.offsetWidth, cao: el.offsetHeight };
  };
  let tt: NganLop = NGAN_RONG;
  const lop = new Map<string, Lop>();
  const el2ma = new WeakMap<HTMLElement, string>();
  const popNeo = new Map<string, () => HTMLElement>();
  const popCanh = new Map<string, 'phai' | 'trai'>();
  let dangLam = false;

  const ma = (el: HTMLElement): string => {
    const m = el2ma.get(el) ?? el.id;
    if (!m) throw new Error('Lớp nổi phải có id');
    return m;
  };
  /** Thi hành kết quả thuần: đóng theo đúng thứ tự trên xuống rồi mở lớp mới. */
  const thiHanh = (kq: { ngan: NganLop; dong: readonly string[]; moRa: boolean }, muc: MucLop | null) => {
    tt = kq.ngan;
    dangLam = true;
    try {
      for (const m of kq.dong) lop.get(m)?.dong();
      if (kq.moRa && muc) lop.get(muc.ma)?.mo();
    } finally { dangLam = false; }
  };

  const kepPop = (m: string) => {
    const el = document.getElementById(m);
    const neo = popNeo.get(m)?.();
    if (!el || !neo) return;
    const v = kepLopNoi(oNeo(neo), { rong: el.offsetWidth, cao: el.offsetHeight }, khungNhin(), le(), 8, popCanh.get(m) ?? 'phai');
    el.style.left = `${Math.round(v.x)}px`;
    el.style.top = `${Math.round(v.y)}px`;
    el.dataset.ben = v.duoi ? 'duoi' : 'tren';
  };

  /**
   * Trước mỗi thao tác: bỏ khỏi ngăn những lớp trình duyệt đã đóng (Esc / nút Đóng / `close()` ở nơi khác). Sự kiện `close` của
   * `<dialog>` phát KHÔNG đồng bộ và trên máy yếu có thể chờ rất lâu sau công việc WebGL, nên không được tin nó một mình.
   */
  const dongBoThat = () => {
    const kq = locConMo(tt, (m) => lop.get(m)?.conMo() ?? false);
    if (kq.ngan !== tt) thiHanh(kq, null);
  };

  const q: QuanLop = {
    dangKyHop: (h, luat = 'doc-quyen') => {
      if (lop.has(h.id)) return;
      el2ma.set(h, h.id);
      lop.set(h.id, {
        ma: h.id, kieu: 'modal', luat,
        mo: () => {
          // Vùng chơi đang bị quay (điện thoại cầm dọc): hộp modal thuộc lớp trên cùng của trình duyệt nên KHÔNG quay theo - mở
          // không modal. Chính vì vậy ngăn xếp này phải tự lo việc không chồng hộp.
          if (!h.open) { if (vung.classList.contains('xoay')) h.show(); else h.showModal(); }
          // Luôn mở từ ĐẦU hộp: trình duyệt dời tiêu điểm tới nút cuối rồi cuộn theo (bản đồ lớn trên điện thoại từng mở ra đã
          // cuộn xuống đáy - lỗi 14/10/2026).
          h.scrollTop = 0;
          for (const c of h.querySelectorAll<HTMLElement>('#nv-bang')) c.scrollTop = 0;
        },
        dong: () => { if (h.open) h.close(); },
        conMo: () => h.open,
      });
      // Người chơi đóng bằng Esc / nút Đóng: ngăn xếp phải biết (nếu chính ngăn xếp vừa đóng thì `dangLam` chặn vòng lặp).
      // `!h.open` (NPC2, 18/11/2026): sự kiện `close` phát KHÔNG đồng bộ, nên lượt ĐÓNG cũ có thể tới SAU khi hộp đó vừa được
      // MỞ LẠI (đo bằng `dot-npc2.mjs`: modal "tông cột" mở rồi tắt ngay sau ~0,5 giây khi mở lại nhanh) - tin DOM thật, bỏ
      // sự kiện cũ đã lỗi thời.
      h.addEventListener('close', () => { if (!dangLam && !h.open) thiHanh(dongLop(tt, h.id), null); });
    },
    dangKyPop: (el, neo, ts = {}) => {
      if (lop.has(el.id)) return;
      el2ma.set(el, el.id);
      popNeo.set(el.id, neo);
      if (ts.canh) popCanh.set(el.id, ts.canh);
      lop.set(el.id, {
        ma: el.id, kieu: 'popover', luat: ts.luat ?? 'doc-quyen',
        mo: () => {
          ts.khiMo?.();
          el.hidden = false;
          // Đo được kích thước thật rồi mới kẹp (phần tử còn `hidden` thì `offsetWidth` = 0).
          kepPop(el.id);
          el.querySelector<HTMLElement>('button, [href], input, select, textarea')?.focus();
        },
        dong: () => { el.hidden = true; ts.khiDong?.(); },
        conMo: () => !el.hidden,
      });
    },
    mo: (el) => { dongBoThat(); const m = lop.get(ma(el)); if (m) thiHanh(moLop(tt, m, performance.now(), true), m); },
    doi: (cu, moi) => {
      dongBoThat();
      thiHanh(dongLop(tt, ma(cu)), null);
      const m = lop.get(ma(moi));
      if (m) thiHanh(moLop(tt, m, performance.now(), false), m);
    },
    dong: (el) => { dongBoThat(); thiHanh(dongLop(tt, ma(el)), null); },
    dongHet: () => { dongBoThat(); thiHanh(dongHetLop(tt), null); },
    coMo: () => { dongBoThat(); return tt.ngan.length > 0; },
    dangMo: (el) => { dongBoThat(); return dangMo(tt, ma(el)); },
    ngan: () => { dongBoThat(); return tt.ngan; },
    kepLai: () => { for (const m of tt.ngan) if (m.kieu === 'popover') kepPop(m.ma); },
  };

  // Esc / bấm ra ngoài: popover và hộp KHÔNG modal (vùng chơi đang quay) không được trình duyệt lo - ngăn xếp tự đóng lớp trên cùng.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    dongBoThat();
    const t = tren(tt);
    if (!t) return;
    const el = document.getElementById(t.ma);
    if (t.kieu === 'popover' || (el instanceof HTMLDialogElement && el.open && !el.matches(':modal'))) { e.preventDefault(); thiHanh(dongTren(tt), null); }
  });
  window.addEventListener('pointerdown', (e) => {
    dongBoThat();
    const t = tren(tt);
    if (!t || t.kieu !== 'popover') return;
    const el = document.getElementById(t.ma);
    const neo = popNeo.get(t.ma)?.();
    const dich = e.target instanceof Node ? e.target : null;
    if (dich && (el?.contains(dich) || neo?.contains(dich))) return;
    thiHanh(dongTren(tt), null);
  }, true);
  for (const sk of ['resize', 'scroll'] as const) window.visualViewport?.addEventListener(sk, () => q.kepLai());
  window.addEventListener('resize', () => q.kepLai());
  return q;
};
