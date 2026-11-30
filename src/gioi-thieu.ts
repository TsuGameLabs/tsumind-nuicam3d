/**
 * TRANG GIỚI THIỆU (`index.html`) - gói riêng, rất nhỏ (trang vẫn là chữ tĩnh cho máy tìm kiếm). Kế hoạch B1 / B2: thủy vân + chống sao chép
 * theo cấu hình "Trang giới thiệu" (nạp trễ lúc trình duyệt rảnh). Kế hoạch G2 (26/10/2026):
 * - Song ngữ TẠI CHỖ: "English version" đổi chữ ngay trên trang (không vào trò chơi, không nạp lại); từ điển tiếng Anh nạp trễ khi cần.
 *   Thứ tự: `?lang=` -> lựa chọn đã lưu (CHUNG khóa với trò chơi, `src/loi/ngon-ngu.ts`) -> tiếng Việt. Nút "Bắt đầu" mang `?lang=` theo.
 * - Dải nền tảng: 7 nút KHOÁ -> hộp "đang nỗ lực" -> biểu mẫu nhận tin (`POST /api/dang-ky-phat-hanh`); nút THẬT "Cài như ứng dụng"
 *   (`beforeinstallprompt`; iOS: hướng dẫn Chia sẻ > Thêm vào MH chính; đã cài thì ẩn).
 * - Hộp = `dialog` gốc (`showModal`: trơ phần còn lại, Esc đóng) + trả tiêu điểm về nút đã mở hộp.
 * Kế hoạch G4 (21/11/2026): bố cục ảnh bìa + lưới thẻ. Thêm MỤC LỤC DÍNH (dựng từ `MUC_TRANG`, tô sáng mục đang xem bằng hàm
 * thuần `mucDangXem`) và THƯ VIỆN ẢNH (lưới ảnh 640 px; bản 1280 px chỉ tải khi mở hộp xem lớn).
 */
import { docNgonNgu, luuNgonNgu, type NgonNgu } from './loi/ngon-ngu';
import { laNenTang, TEN_NEN_TANG, type NenTang } from './loi/dang-ky';
import { anhKe, mucDangXem, MUC_TRANG, THU_VIEN } from './loi/gioi-thieu-muc';

declare const __PHIEN_BAN__: string;
const hoi = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const tuDien = () => import('./loi/gioi-thieu-chu');

// ---------------------------------------------------------------- mục lục dính (G4)
// Mỗi liên kết mang `data-chu` của chính tiêu đề mục -> khối "ngôn ngữ" bên dưới dịch luôn, không chép chữ hai nơi.
const mucLuc = hoi('#muc-luc');
for (const m of MUC_TRANG) {
  const khoi = document.getElementById(m.ma);
  const td = khoi?.querySelector(`[data-chu="${m.khoa}"]`);
  if (!m.mucLuc || !khoi || !td) continue;
  const a = document.createElement('a');
  a.href = `#${m.ma}`;
  a.dataset.chu = m.khoa;
  a.textContent = td.textContent ?? '';
  mucLuc.append(a);
}
const neo = [...mucLuc.querySelectorAll('a')];
mucLuc.hidden = neo.length < 2;
const moc: { ma: string; dinh: number }[] = [];
const doMoc = () => {
  moc.length = 0;
  for (const a of neo) {
    const k = document.getElementById(a.hash.slice(1));
    if (k) moc.push({ ma: k.id, dinh: k.getBoundingClientRect().top + window.scrollY });
  }
};
let choKhung = false;
const toMuc = () => {
  choKhung = false;
  const ma = mucDangXem(moc, window.scrollY, window.innerHeight);
  for (const a of neo) if (a.hash.slice(1) === ma) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
};
if (!mucLuc.hidden) {
  addEventListener('scroll', () => { if (!choKhung) { choKhung = true; requestAnimationFrame(toMuc); } }, { passive: true });
  addEventListener('resize', () => { doMoc(); toMuc(); }, { passive: true });
  // Mở / đóng khối thu gọn làm đổi chiều cao -> đo lại mốc.
  for (const d of document.querySelectorAll('details')) d.addEventListener('toggle', doMoc);
  doMoc();
  toMuc();
}

// ---------------------------------------------------------------- ngôn ngữ
let nn: NgonNgu = docNgonNgu(window.localStorage ?? null, location.search);
// Chữ gốc tiếng Việt của từng nút, nhớ lúc đổi lần đầu.
const goc = new Map<Element, string>();
const apDung = async (moi: NgonNgu, luu: boolean): Promise<void> => {
  const { CHU_EN, chuDong, lienKetVao } = await tuDien();
  nn = moi;
  for (const e of document.querySelectorAll('[data-chu]')) {
    if (!goc.has(e)) goc.set(e, e.textContent ?? '');
    e.textContent = moi === 'en' ? CHU_EN[e.getAttribute('data-chu') ?? ''] ?? goc.get(e) ?? '' : goc.get(e) ?? '';
  }
  document.documentElement.lang = moi;
  document.title = chuDong('tieuDe', moi);
  document.querySelector('meta[name="description"]')?.setAttribute('content', chuDong('moTa', moi));
  const doi = hoi<HTMLAnchorElement>('#doi-ngon-ngu');
  const khac = moi === 'en' ? 'vi' : 'en';
  doi.textContent = chuDong('doiNgonNgu', moi);
  doi.lang = khac; doi.hreflang = khac; doi.href = `/?lang=${khac}`;
  hoi<HTMLAnchorElement>('#bat-dau').href = lienKetVao(moi);
  hoi<HTMLSelectElement>('#dang-ky select[name="ngonNgu"]').value = moi;
  if (luu) {
    luuNgonNgu(window.localStorage ?? null, moi);
    // URL theo lựa chọn (chia sẻ / nạp lại ra đúng thứ tiếng) - không điều hướng.
    try { const q = new URLSearchParams(location.search); q.set('lang', moi); history.replaceState(null, '', `${location.pathname}?${q}${location.hash}`); } catch { /* trang thử */ }
  }
};
hoi('#doi-ngon-ngu').addEventListener('click', (e) => { e.preventDefault(); void apDung(nn === 'en' ? 'vi' : 'en', true); });
if (nn === 'en') void apDung('en', false);

hoi('#so-ban').textContent = __PHIEN_BAN__;

// ---------------------------------------------------------------- thẻ Điều khiển (mẫu ARIA tabs, kích hoạt tự động)
const the = [...document.querySelectorAll<HTMLButtonElement>('.the-dk [role="tab"]')];
const chonThe = (x: HTMLButtonElement, dua: boolean) => {
  for (const t of the) {
    const dung = t === x;
    t.setAttribute('aria-selected', String(dung));
    t.tabIndex = dung ? 0 : -1;
    hoi(`#${t.getAttribute('aria-controls')}`).hidden = !dung;
  }
  if (dua) x.focus();
};
for (const [i, x] of the.entries()) {
  x.addEventListener('click', () => chonThe(x, false));
  x.addEventListener('keydown', (e) => {
    const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: the.length - 1 }[e.key];
    if (k === undefined) return;
    e.preventDefault();
    chonThe(the[(k + the.length) % the.length], true);
  });
}
// Điện thoại / máy tính bảng: mở sẵn thẻ "Điện thoại".
if (matchMedia('(pointer: coarse)').matches) chonThe(the[1], false);

// ---------------------------------------------------------------- hộp thoại
let moTu: HTMLElement | null = null;
const moHop = (h: HTMLDialogElement) => {
  if (!h.open) moTu = document.activeElement as HTMLElement | null;
  for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) if (d !== h) d.close();
  if (!h.open) h.showModal();
};
for (const h of document.querySelectorAll<HTMLDialogElement>('dialog')) {
  h.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) { moTu?.focus(); moTu = null; } });
  // Bấm ra ngoài khung (vào nền mờ) cũng đóng.
  h.addEventListener('click', (e) => { if (e.target === h) h.close(); });
  for (const b of h.querySelectorAll('[data-dong]')) b.addEventListener('click', () => h.close());
}

const hopNt = hoi<HTMLDialogElement>('#hop-nen-tang');
const hopDk = hoi<HTMLDialogElement>('#hop-dang-ky');
const form = hoi<HTMLFormElement>('#dang-ky');
const tt = hoi('#dk-tt');
let dangChon: NenTang = 'windows';
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-nen-tang]')) {
  b.addEventListener('click', () => {
    const n = b.dataset.nenTang;
    if (!laNenTang(n)) return;
    dangChon = n;
    hoi('#hnt-ten').textContent = TEN_NEN_TANG[n];
    moHop(hopNt);
  });
}
hoi('#hnt-dang-ky').addEventListener('click', () => {
  for (const o of form.querySelectorAll<HTMLInputElement>('input[name="nenTang"]')) if (o.value === dangChon) o.checked = true;
  tt.textContent = ''; tt.className = 'trang-thai';
  moHop(hopDk);
  form.querySelector<HTMLInputElement>('input[name="email"]')?.focus();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const [{ chuDong }, { docDangKy }] = await Promise.all([tuDien(), import('./loi/dang-ky')]);
  const f = new FormData(form);
  const than = {
    email: String(f.get('email') ?? ''), ten: String(f.get('ten') ?? ''), nenTang: f.getAll('nenTang').map(String),
    ngonNgu: String(f.get('ngonNgu') ?? nn), dongY: f.get('dongY') === 'on', web: String(f.get('web') ?? ''),
  };
  const bao = (chu: string, loai: 'loi' | 'tot' | '') => { tt.textContent = chu; tt.className = `trang-thai ${loai}`; };
  const kiem = docDangKy(than);
  if (typeof kiem === 'string') { bao(chuDong(kiem, nn), 'loi'); return; }
  const nut = hoi<HTMLButtonElement>('#dk-gui');
  nut.disabled = true;
  bao(chuDong('dangGui', nn), '');
  try {
    const r = await fetch('/api/dang-ky-phat-hanh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(than), credentials: 'same-origin' });
    if (r.ok) { bao(chuDong('daNhan', nn), 'tot'); form.reset(); hoi<HTMLSelectElement>('#dang-ky select[name="ngonNgu"]').value = nn; }
    else if (r.status === 429) bao(chuDong('loiNhanh', nn), 'loi');
    // Chỉ lỗi kiểm dạng (400) mới hiện chữ của máy chủ; mã khác (Worker cũ, 503...) -> câu chung.
    else { let m = ''; if (r.status === 400) try { m = ((await r.json()) as { message?: string }).message ?? ''; } catch { /* trang lỗi */ } bao(m ? chuDong(m, nn) : chuDong('loiMang', nn), 'loi'); }
  } catch { bao(chuDong('loiMang', nn), 'loi'); }
  nut.disabled = false;
});

// ---------------------------------------------------------------- Cài như ứng dụng (PWA)
interface SuKienCai extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const oCai = hoi('#o-cai');
const daCai = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let hoiCai: SuKienCai | null = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); hoiCai = e as SuKienCai; oCai.hidden = daCai(); });
addEventListener('appinstalled', () => { hoiCai = null; oCai.hidden = true; });
if (ios && !daCai()) oCai.hidden = false;
hoi('#cai-pwa').addEventListener('click', async () => {
  if (hoiCai) { const h = hoiCai; hoiCai = null; await h.prompt(); if ((await h.userChoice).outcome === 'accepted') oCai.hidden = true; return; }
  if (ios) moHop(hoi<HTMLDialogElement>('#hop-ios'));
});

// ---------------------------------------------------------------- thư viện ảnh (G4)
// Vite băm tên tệp ảnh: lấy đường dẫn thật qua glob (chỉ là chuỗi URL, không kéo byte ảnh vào gói).
const ANH_LON: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('./anh/gioi-thieu/*.webp', { eager: true, query: '?url', import: 'default' }))
    .map(([d, u]) => [d.slice(d.lastIndexOf('/') + 1, -'.webp'.length), u]),
);
const hopAnh = hoi<HTMLDialogElement>('#hop-anh');
const haAnh = hoi<HTMLImageElement>('#ha-anh');
const nutAnh = [...document.querySelectorAll<HTMLButtonElement>('#luoi-anh [data-anh]')];
let iAnh = 0;
const xemAnh = (i: number) => {
  iAnh = anhKe(i, 0, THU_VIEN.length);
  haAnh.src = ANH_LON[THU_VIEN[iAnh].ten] ?? '';
  // Chú thích lấy ngay từ thẻ trong lưới -> theo đúng ngôn ngữ đang hiện.
  hoi('#ha-chu').textContent = nutAnh[iAnh]?.querySelector('span')?.textContent ?? '';
  moHop(hopAnh);
};
for (const [i, b] of nutAnh.entries()) b.addEventListener('click', () => xemAnh(i));
hoi('#ha-truoc').addEventListener('click', () => xemAnh(anhKe(iAnh, -1, THU_VIEN.length)));
hoi('#ha-sau').addEventListener('click', () => xemAnh(anhKe(iAnh, 1, THU_VIEN.length)));
hopAnh.addEventListener('keydown', (e) => {
  const buoc = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (buoc === undefined) return;
  e.preventDefault();
  xemAnh(anhKe(iAnh, buoc, THU_VIEN.length));
});

// Khối "Mới trong bản này": số hiệu bản + lối tắt sang biểu mẫu nhận tin.
hoi('#moi-ban').textContent = __PHIEN_BAN__.split(' ')[0];
hoi('#moi-nhan-tin').addEventListener('click', () => {
  tt.textContent = ''; tt.className = 'trang-thai';
  moHop(hopDk);
  form.querySelector<HTMLInputElement>('input[name="email"]')?.focus();
});

// ---------------------------------------------------------------- bảo vệ (B1 / B2)
const gan = () => {
  void import('./bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: 'gioi-thieu', phienBan: __PHIEN_BAN__, nguon: m.nguonCongKhai('gioi-thieu'), guiTinHieu: true })).catch(() => undefined);
};
if (typeof requestIdleCallback === 'function') requestIdleCallback(gan, { timeout: 3000 }); else setTimeout(gan, 1500);
