/**
 * TRANG NHÚNG `3d.xanuicam.vn/nhung` (kế hoạch M, 20/10/2026): bản đồ xã theo 7 ấp, chạy trong iframe của web cùng hệ thống.
 *
 * Kế hoạch N2 (21/10/2026): tệp này là VỎ - giao thức postMessage v1, nút, chú giải, ô thông tin, nhịp cập nhật theo studio. Bản đồ là
 * một trong hai chế độ nạp TRỄ (`che-do.ts`): 2D MapLibre (MẶC ĐỊNH - người dùng chốt "mọi nơi mở 2D") hoặc 3D three.js. Nút 2D / 3D
 * chuyển qua lại, giữ tâm + tầm nhìn; chế độ đã nạp được giữ lại (chuyển lần sau tức thì).
 *
 * Nhận lệnh `postMessage` (giao thức v1, `src/loi/nhung.ts`) CHỈ từ nguồn trong `NGUON_NHUNG`, trả sự kiện về đúng nguồn đó.
 * Số liệu bên nhúng gửi (tô màu) chỉ để vẽ - không lưu, không gửi đi đâu.
 *
 * Khung SẠCH (kế hoạch N1, người dùng chốt 21/10/2026): không dải "ranh TẠM", không dòng ghi nguồn, màn tải chỉ vòng xoay. Trạng thái
 * ranh vẫn gửi qua `sanSang.trangThaiRanh` để bên nhúng tự quyết hiện hay không.
 *
 * Kế hoạch R1 (21/10/2026): LA BÀN thay nút "B" (cả 2D + 3D) - kim chỉ Bắc quay theo hướng nhìn; bấm = về Bắc (3D: + bỏ nghiêng), kéo
 * ngang = xoay, kéo dọc = nghiêng (3D) - cùng chiều kéo camera trò chơi (`tt.xoay -= dx * 0.005`, `ngang90 += dy * 0.004`); hai nút xoay
 * 15 độ, giữ để xoay liên tục. Cho bàn di chuột không có cử chỉ vặn (Windows / Linux / Chrome Mac).
 */
import { chuanLop, docCauHinhUrl, docLenh, docLopLuu, nguonHopLe, NGUON_NHUNG, phongBi, PHIEN_BAN_GIAO_THUC, toMauTheoAp, vietLopLuu, type CheDo, type KetQuaToMau, type LopNhung, type SuKien, type TinLenh } from '../loi/nhung';
import { docBanRanh, thongKe, thongTinAp, type BanRanhAp, type MaAp } from '../loi/ranh-ap';
import type { BanDoCheDo, ThamSoCheDo } from './che-do';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const ch = docCauHinhUrl(new URLSearchParams(location.search));
document.documentElement.dataset.nen = ch.nen;

// Kế hoạch P1.0: trình duyệt KHÔNG phóng / cuộn trang chủ theo cử chỉ trên bản đồ (chế độ `nhung` mặc định). Sự kiện chạm / lăn trong
// iframe đi vào tài liệu của iframe nên chặn ở đây là đủ; một ngón chưa kích hoạt vẫn cuộn trang chủ (touch-action pan-y của bản đồ).
if (ch.cuChi === 'nhung') {
  const chanNhieuNgon = (e: TouchEvent) => { if (e.touches.length >= 2 && e.cancelable) e.preventDefault(); };
  document.addEventListener('touchstart', chanNhieuNgon, { passive: false });
  document.addEventListener('touchmove', chanNhieuNgon, { passive: false });
  // Safari iOS: chụm sinh `gesture*` riêng.
  for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  // Con lăn trên chú giải / nút (ngoài bản đồ): không cuộn trang chủ, Ctrl + lăn không phóng trình duyệt.
  document.addEventListener('wheel', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
const KHOA_LOP = 'nhung-lop-ap';
const docLuu = () => { try { return docLopLuu(localStorage.getItem(KHOA_LOP)); } catch { return {}; } };
const ghiLuu = (l: Partial<Record<LopNhung, boolean>>) => { try { localStorage.setItem(KHOA_LOP, vietLopLuu(l)); } catch { /* khung bị chặn lưu trữ: chỉ nhớ trong phiên */ } };

/** Nguồn bên nhúng đã nói chuyện với mình; trước đó gửi `sanSang` tới mọi nguồn được phép (sai nguồn thì trình duyệt tự bỏ). */
let nguonChu: string | null = null;
const gui = (s: SuKien) => {
  if (window.parent === window) return;
  const tin = phongBi(s);
  if (nguonChu) { window.parent.postMessage(tin, nguonChu); return; }
  const ds = [...NGUON_NHUNG];
  const to = (location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins?.[0];
  if (to && nguonHopLe(to) && !ds.includes(to)) ds.push(to);
  for (const o of ds) window.parent.postMessage(tin, o);
};

/** Ranh ấp đang công bố + mã băm (để biết khi studio công bố bản mới). `hoiLai` = bỏ qua bộ đệm trình duyệt. */
const docRanh = async (hoiLai = false): Promise<{ bam: string; ban: BanRanhAp }> => {
  try {
    const r = await fetch('/api/ban-do/v1/ap/canh', { headers: { accept: 'application/json' }, ...(hoiLai ? { cache: 'no-cache' as RequestCache } : {}) });
    if (r.ok) { const x = ((await r.json()) as { data?: { bam?: string; ban?: unknown } }).data; const b = docBanRanh(x?.ban); if (b) return { bam: x?.bam ?? '', ban: b }; }
  } catch { /* lùi về bản trong gói */ }
  const b = docBanRanh(await (await fetch('/data/ranh-ap.json')).json());
  if (!b) throw new Error('Không đọc được ranh giới ấp.');
  return { bam: 'goi-osm', ban: b };
};
/** Nhịp hỏi lại gói thế giới + ranh ấp (chỉ khi khung đang hiện): sửa ở studio tới web nhúng trong vài phút, không cần tải lại trang. */
const NHIP_CAP_NHAT_MS = 3 * 60_000;

const khoiDong = async () => {
  const [ranh0, moTa] = await Promise.all([docRanh(), fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<{ gocUtm: { e: number; n: number } }>)]);
  let ban = ranh0.ban; let bamRanh = ranh0.bam;
  const khung = $<HTMLDivElement>('khung');
  const tai = $<HTMLDivElement>('tai');
  const goiY = $<HTMLDivElement>('goi-y');
  let henGoiY = 0;
  const nhac = (chu: string) => { goiY.textContent = chu; goiY.hidden = false; clearTimeout(henGoiY); henGoiY = window.setTimeout(() => { goiY.hidden = true; }, 2200); };
  const thoi = $<HTMLButtonElement>('thoi');
  let thay = true;
  new IntersectionObserver((ds) => { thay = ds.some((x) => x.isIntersecting); }).observe(khung);

  let tk = thongKe(ban);
  let giaTri: Partial<Record<MaAp, number>> = {};
  let donVi = '';
  let mauHienTai: KetQuaToMau | null = null;
  const dinhDang = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const phu = (ma: MaAp) => (giaTri[ma] !== undefined ? `${dinhDang(giaTri[ma]!)}${donVi ? ` ${donVi}` : ''}` : null);
  // Lựa chọn viền / nền ấp người dùng đã lưu thắng cấu hình URL của trang chủ; lệnh `datLop` lúc chạy thắng cả hai.
  const hienLop = { ...ch.lop };
  Object.assign(hienLop, chuanLop(docLuu(), hienLop));

  // ---- Chọn / rê (chung hai chế độ).
  let chon: MaAp | null = null;
  const oTt = $<HTMLDivElement>('o-thong-tin');
  let re: MaAp | null = null;
  const reAp = (ma: MaAp | null, x: number, y: number, chiTen = false) => {
    if (ma !== re) { re = ma; gui({ su: 'reChuot', ma }); }
    if (!ma) { oTt.hidden = true; return; }
    const t = tk.find((v) => v.ma === ma)!;
    const g = phu(ma);
    oTt.textContent = chiTen ? `Ấp ${t.ten}` : `Ấp ${t.ten} · ${dinhDang(t.dienTichHa)} ha${g ? ` · ${g}` : ''}`;
    const r = khung.getBoundingClientRect();
    oTt.style.transform = `translate(${x - r.left + 14}px, ${y - r.top + 14}px)`;
    oTt.hidden = false;
  };

  // ---- Hai chế độ (nạp trễ, giữ lại khi đã nạp).
  const da: Partial<Record<CheDo, BanDoCheDo>> = {};
  const dangNap: Partial<Record<CheDo, Promise<BanDoCheDo>>> = {};
  let cd: CheDo = ch.cheDo;
  const hienTai = () => da[cd]!;
  const thamSo = (vung: HTMLElement): ThamSoCheDo => ({
    khung: vung, khungChinh: khung, ban, gocUtm: moTa.gocUtm, lop: hienLop, cuChi: ch.cuChi, nhac,
    doiKichHoat: (b) => { khung.dataset.kichHoat = b ? '1' : ''; thoi.hidden = !b || !matchMedia('(pointer: coarse)').matches; },
    chonAp: (ma) => chonAp(ma, true), reAp, dangThay: () => thay,
  });
  const nap = (c: CheDo): Promise<BanDoCheDo> => {
    if (da[c]) return Promise.resolve(da[c]!);
    dangNap[c] ??= (async () => {
      const vung = $<HTMLDivElement>(`lop-${c}`);
      vung.hidden = false;
      let b: BanDoCheDo;
      try { b = c === '2d' ? await (await import('./ban-do-2d')).taoBanDo2d(thamSo(vung)) : await (await import('./ban-do-3d')).taoBanDo3d(thamSo(vung)); } catch (x) { vung.hidden = true; throw x; }
      // Đồng bộ trạng thái vỏ đã có (lệnh bên nhúng tới trước khi chế độ này nạp xong).
      b.datBan(ban); b.datChon(chon); b.datHien(hienLop); b.datPhu(phu); b.datMau(mauHienTai?.mau ?? null);
      da[c] = b;
      return b;
    })().finally(() => { delete dangNap[c]; });
    return dangNap[c]!;
  };

  function chonAp(ma: MaAp | null, tuNguoiDung: boolean) {
    chon = ma;
    for (const b of Object.values(da)) b.datChon(ma);
    khung.dataset.chon = ma ?? '';
    khung.setAttribute('aria-label', ma ? `Bản đồ xã Núi Cấm - đang chọn ấp ${thongTinAp(ma).ten}` : 'Bản đồ xã Núi Cấm theo 7 ấp');
    if (tuNguoiDung) gui({ su: 'chonAp', ma, ten: ma ? thongTinAp(ma).ten : null });
  }
  const xemAp = (ma: MaAp | null) => { if (ma) hienTai().xemAp(ma); else hienTai().xemToanXa(); };

  const nutCd = $<HTMLButtonElement>('nut-che-do');
  khung.dataset.cheDo = cd;
  let dangDoi: Promise<void> = Promise.resolve();
  const datCheDo = (moi: CheDo, bao = true): Promise<void> => {
    dangDoi = dangDoi.then(async () => {
      if (moi === cd && da[moi]) return;
      const cu = da[cd];
      const tn = cu?.layTamNhin();
      if (!da[moi]) tai.hidden = false;
      try {
        const b = await nap(moi);
        cu?.hien(false); oTt.hidden = true;
        b.hien(true);
        if (tn) b.datTamNhin(tn);
        cd = moi;
        khung.dataset.cheDo = cd;
        nutCd.textContent = cd === '2d' ? '3D' : '2D';
        if (bao) gui({ su: 'cheDo', cheDo: cd });
      } catch { nhac('Không mở được chế độ này.'); } finally { tai.hidden = true; }
    });
    return dangDoi;
  };

  // ---- Nút Lớp (P1.2): hai công tắc viền / nền ấp, áp cả 2D + 3D, nhớ trên máy.
  const nutLop = $<HTMLButtonElement>('nut-lop');
  const bangLop = $<HTMLDivElement>('bang-lop');
  const oVien = $<HTMLInputElement>('lop-vien-ap');
  const oNen = $<HTMLInputElement>('lop-nen-ap');
  const oLanCan = $<HTMLInputElement>('lop-lan-can');
  const veBangLop = () => { oVien.checked = hienLop['vien-ap']; oNen.checked = hienLop['nen-ap']; oLanCan.checked = hienLop['lan-can']; khung.dataset.lanCan = hienLop['lan-can'] ? '1' : '0'; khung.dataset.vienAp = hienLop['vien-ap'] ? '1' : '0'; khung.dataset.nenAp = hienLop['nen-ap'] ? '1' : '0'; };
  const moBangLop = (b: boolean) => { bangLop.hidden = !b; nutLop.setAttribute('aria-expanded', String(b)); };
  /** Đặt cờ lớp (đã / chưa chuẩn hóa) cho mọi chế độ; chú giải số liệu ẩn theo nền ấp. */
  const apLop = (h: Partial<Record<LopNhung, boolean>>) => {
    const c = chuanLop(h, hienLop);
    Object.assign(hienLop, c);
    moiCheDo((b) => b.datHien(c));
    veBangLop(); hienChuGiai();
  };
  const doiLopNguoiDung = () => {
    apLop({ 'vien-ap': oVien.checked, 'nen-ap': oNen.checked, 'lan-can': oLanCan.checked });
    ghiLuu(hienLop);
    gui({ su: 'lop', vienAp: hienLop['vien-ap'], nenAp: hienLop['nen-ap'], lanCan: hienLop['lan-can'] });
  };
  oVien.addEventListener('change', doiLopNguoiDung);
  oLanCan.addEventListener('change', doiLopNguoiDung);
  oNen.addEventListener('change', doiLopNguoiDung);
  nutLop.addEventListener('click', (e) => { e.stopPropagation(); moBangLop(bangLop.hidden); });
  document.addEventListener('pointerdown', (e) => { if (!bangLop.hidden && !bangLop.contains(e.target as Node) && e.target !== nutLop && !nutLop.contains(e.target as Node)) moBangLop(false); });
  bangLop.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { moBangLop(false); nutLop.focus(); } });
  veBangLop();

  // ---- Nút, phím.
  thoi.addEventListener('click', (e) => { e.stopPropagation(); hienTai().datKichHoat(false); });
  $('nut').hidden = !ch.nut;
  $('nut').addEventListener('click', (e) => {
    const l = (e.target as HTMLElement).closest('button')?.dataset.lenh;
    if (l === 'phong-to') hienTai().phong(true);
    else if (l === 'thu-nho') hienTai().phong(false);
    else if (l === 'che-do') void datCheDo(cd === '2d' ? '3d' : '2d');
    else if (l === 'toan-xa') hienTai().xemToanXa();
    else if (l === 'toan-man') {
      const tl = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
      const k = khung as HTMLElement & { webkitRequestFullscreen?: () => void };
      if (document.fullscreenElement || tl.webkitFullscreenElement) { if (document.exitFullscreen) void document.exitFullscreen().catch(() => undefined); else tl.webkitExitFullscreen?.(); }
      else if (k.requestFullscreen) void k.requestFullscreen().catch(() => nhac('Trang chủ chưa cho phép toàn màn hình.'));
      else if (k.webkitRequestFullscreen) k.webkitRequestFullscreen();
      else nhac('Trình duyệt không hỗ trợ toàn màn hình.');
    }
  });
  // ---- Nút toàn màn hình (T1): đổi TÊN + BIỂU TƯỢNG theo trạng thái thật (kể cả thoát bằng Esc / cử chỉ hệ thống).
  const nutToanMan = $<HTMLButtonElement>('nut-toan-man');
  const HINH_VAO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  const HINH_RA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  const capNhatToanMan = () => {
    const dang = Boolean(document.fullscreenElement ?? (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement);
    const ten = dang ? 'Thu nhỏ màn hình' : 'Toàn màn hình';
    nutToanMan.innerHTML = dang ? HINH_RA : HINH_VAO;
    nutToanMan.title = ten; nutToanMan.setAttribute('aria-label', ten); nutToanMan.setAttribute('aria-pressed', String(dang));
    khung.dataset.toanMan = dang ? '1' : '0';
  };
  document.addEventListener('fullscreenchange', capNhatToanMan);
  document.addEventListener('webkitfullscreenchange', capNhatToanMan);
  capNhatToanMan();

  // ---- La bàn + nút xoay (R1).
  const nhomLaBan = $<HTMLDivElement>('la-ban-nhom');
  nhomLaBan.hidden = !ch.nut;
  const laBan = $<HTMLButtonElement>('la-ban');
  const kim = document.getElementById('kim') as unknown as SVGElement;
  let huongVe = NaN;
  const veLaBan = () => {
    requestAnimationFrame(veLaBan);
    const b = da[cd]; if (!b) return;
    const h = b.layHuong();
    if (Math.abs(h.xoay - huongVe) < 0.1) return;
    huongVe = h.xoay;
    kim.style.transform = `rotate(${-h.xoay}deg)`;
    khung.dataset.huong = h.xoay.toFixed(1);
  };
  requestAnimationFrame(veLaBan);
  // Kéo la bàn: ngang -> xoay (kéo sang phải = cảnh quay như kéo cảnh sang phải trong trò chơi), dọc -> nghiêng (lên = nghiêng thêm).
  let keoLb: { id: number; x: number; y: number; di: boolean } | null = null;
  laBan.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); e.preventDefault();
    keoLb = { id: e.pointerId, x: e.clientX, y: e.clientY, di: false };
    laBan.setPointerCapture(e.pointerId);
  });
  laBan.addEventListener('pointermove', (e) => {
    if (!keoLb || e.pointerId !== keoLb.id) return;
    e.stopPropagation();
    const dx = e.clientX - keoLb.x; const dy = e.clientY - keoLb.y;
    if (!keoLb.di && Math.hypot(dx, dy) < 4) return;
    keoLb.di = true; keoLb.x = e.clientX; keoLb.y = e.clientY;
    const b = hienTai();
    if (dx) b.xoay((dx * 0.005 * 180) / Math.PI, true);
    if (dy) b.nghieng((-dy * 0.004 * 180) / Math.PI);
  });
  const thaLb = (e: PointerEvent) => {
    if (!keoLb || e.pointerId !== keoLb.id) return;
    e.stopPropagation();
    const di = keoLb.di; keoLb = null;
    if (e.type === 'pointerup' && !di) hienTai().veBac();
  };
  laBan.addEventListener('pointerup', thaLb);
  laBan.addEventListener('pointercancel', thaLb);
  // Bàn phím (Enter / Space): click không kèm con trỏ.
  laBan.addEventListener('click', (e) => { e.stopPropagation(); if (e.detail === 0) hienTai().veBac(); });
  laBan.addEventListener('keydown', (e) => {
    // Mũi tên trên la bàn: trái / phải xoay, lên / xuống nghiêng.
    const b = hienTai(); const k = e.key;
    if (k === 'ArrowLeft') b.xoay(-15); else if (k === 'ArrowRight') b.xoay(15); else if (k === 'ArrowUp') b.nghieng(5); else if (k === 'ArrowDown') b.nghieng(-5); else return;
    e.preventDefault(); e.stopPropagation();
  });
  // Nút xoay: bấm = 15 độ (T1: kèm tự thu về toàn xã); giữ quá 600 ms = xoay liên tục 60 độ / giây tới khi nhả.
  for (const nut of Array.from(nhomLaBan.querySelectorAll<HTMLButtonElement>('.nut-xoay'))) {
    const buocDo = Number(nut.dataset.xoay);
    let giu = 0; let hen = 0; let tTruoc = 0;
    // Theo ĐỒNG HỒ (không theo số khung): máy chậm vẫn xoay đủ góc; nhả tay thì bù phần thời gian từ khung cuối.
    const quay = (t: number) => { const dt = Math.min(0.5, Math.max(0, (t - tTruoc) / 1000)); tTruoc = t; if (dt) hienTai().xoay(Math.sign(buocDo) * 60 * dt, true); };
    const lien = (t: number) => { quay(t); giu = requestAnimationFrame(lien); };
    const dung = () => { clearTimeout(hen); if (giu) quay(performance.now()); cancelAnimationFrame(giu); hen = 0; giu = 0; };
    nut.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.button !== 0) return;
      // T1: bấm nút xoay -> tự thu về toàn xã (nếu chưa trọn trong khung) rồi xoay: ranh xã không mất góc ở mọi góc xoay.
      hienTai().xoayTronXa(buocDo);
      dung();
      // 600 ms: để hoạt ảnh thu về toàn xã (T1) chạy xong trước khi xoay liên tục.
      hen = window.setTimeout(() => { tTruoc = performance.now(); giu = requestAnimationFrame(lien); }, 600);
    });
    for (const s of ['pointerup', 'pointerleave', 'pointercancel'] as const) nut.addEventListener(s, dung);
    nut.addEventListener('click', (e) => { e.stopPropagation(); if (e.detail === 0) hienTai().xoayTronXa(buocDo); });
  }

  // T1: 3D - mũi tên giữ = trôi mượt (Shift: xoay / nghiêng); nhả là hãm mềm.
  khung.addEventListener('keyup', (e) => { if (hienTai().phim?.(e, false)) e.preventDefault(); });
  khung.addEventListener('keydown', (e) => {
    const k = e.key; const b = hienTai();
    if (b.phim?.(e, true)) { e.preventDefault(); return; }
    // Shift + mũi tên: xoay (trái / phải) và nghiêng (lên / xuống, 3D) - cùng phím với MapLibre / Google Maps.
    if (e.shiftKey && k === 'ArrowLeft') b.xoay(-15); else if (e.shiftKey && k === 'ArrowRight') b.xoay(15); else if (e.shiftKey && k === 'ArrowUp') b.nghieng(5); else if (e.shiftKey && k === 'ArrowDown') b.nghieng(-5);
    else if (k === 'ArrowLeft') b.dich(-1, 0); else if (k === 'ArrowRight') b.dich(1, 0); else if (k === 'ArrowUp') b.dich(0, 1); else if (k === 'ArrowDown') b.dich(0, -1);
    else if (k === '+' || k === '=') b.phong(true); else if (k === '-' || k === '_') b.phong(false);
    else if (k === 'Escape') chonAp(null, true);
    else return;
    e.preventDefault();
  });

  // ---- Chú giải tô màu: chia lớp (mặc định, như bản đồ chuyên đề) hoặc dải liên tục.
  const chuGiai = $<HTMLDivElement>('chu-giai');
  let coChuGiai = false;
  // Tắt màu nền ấp thì bảng chú giải số liệu ẩn theo (màu không còn trên bản đồ).
  function hienChuGiai() { chuGiai.hidden = !coChuGiai || !hienLop['nen-ap']; }
  const veChuGiai = (tieuDe: string | undefined, kq: KetQuaToMau | null) => {
    chuGiai.replaceChildren();
    coChuGiai = false;
    if (!kq) { hienChuGiai(); return; }
    if (tieuDe) { const t = document.createElement('div'); t.className = 'chu-giai-tieu-de'; t.textContent = tieuDe; chuGiai.append(t); }
    const dv = donVi ? ` ${donVi}` : '';
    if (kq.lop) {
      if (!kq.lop.length) { coChuGiai = !!tieuDe; hienChuGiai(); return; }
      const ds = document.createElement('ul'); ds.className = 'chu-giai-lop';
      for (const l of [...kq.lop].reverse()) {
        const d = document.createElement('li');
        const o = document.createElement('span'); o.className = 'chu-giai-o'; o.style.background = l.mau;
        const c = document.createElement('span'); c.textContent = l.tu === l.den ? `${dinhDang(l.den)}${dv}` : `${dinhDang(l.tu)} - ${dinhDang(l.den)}${dv}`;
        d.append(o, c); ds.append(d);
      }
      chuGiai.append(ds); coChuGiai = true; hienChuGiai();
      return;
    }
    const ds = kq.chuGiai;
    const thanh = document.createElement('div'); thanh.className = 'chu-giai-thanh';
    thanh.style.background = `linear-gradient(90deg, ${ds.map((x) => x.mau).join(', ')})`;
    const so = document.createElement('div'); so.className = 'chu-giai-so';
    const a = document.createElement('span'); a.textContent = dinhDang(ds[0].giaTri);
    const b = document.createElement('span'); b.textContent = `${dinhDang(ds[ds.length - 1].giaTri)}${dv}`;
    so.append(a, b);
    chuGiai.append(thanh, so); coChuGiai = true; hienChuGiai();
  };

  // ---- Lệnh từ bên nhúng.
  const traLoi = (nguon: string, id: number | undefined, ok: boolean, them: { duLieu?: string; loi?: string } = {}) => { if (id !== undefined) window.parent.postMessage(phongBi({ su: 'traLoi', id, ok, ...them }), nguon); };
  const sanSang = (): SuKien => ({ su: 'sanSang', phienBanGiaoThuc: PHIEN_BAN_GIAO_THUC, trangThaiRanh: ban.trangThai, ngayRanh: ban.ngay, dsAp: tk.map((t) => ({ ma: t.ma, ten: t.ten, so: t.so, dienTichHa: t.dienTichHa })), lop: { vienAp: hienLop['vien-ap'], nenAp: hienLop['nen-ap'], lanCan: hienLop['lan-can'] } });
  const moiCheDo = (f: (b: BanDoCheDo) => void) => { for (const b of Object.values(da)) f(b); };
  const xuLyLenh = async (l: TinLenh, nguon: string) => {
    switch (l.lenh) {
      case 'chao': gui(sanSang()); break;
      case 'datCheDo': await datCheDo(l.cheDo, false); break;
      case 'bayToiAp': xemAp(l.ma); break;
      case 'chonAp': chonAp(l.ma, false); break;
      case 'toMau': {
        giaTri = l.giaTri; donVi = l.thang.donVi ?? '';
        mauHienTai = toMauTheoAp(l.giaTri, l.thang);
        moiCheDo((b) => { b.datMau(mauHienTai!.mau); b.datPhu(phu); });
        veChuGiai(l.thang.tieuDe, mauHienTai);
        break;
      }
      case 'xoaMau': giaTri = {}; donVi = ''; mauHienTai = null; moiCheDo((b) => { b.datMau(null); b.datPhu(phu); }); veChuGiai(undefined, null); break;
      case 'datLop': apLop(l.lop); break;
      case 'xemToanXa': hienTai().xemToanXa(); break;
      case 'chupAnh':
        try { traLoi(nguon, l.id, true, { duLieu: await hienTai().chupAnh() }); } catch { traLoi(nguon, l.id, false, { loi: 'Không chụp được ảnh.' }); }
        return;
      default: break;
    }
    traLoi(nguon, l.id, true);
  };

  // ---- Chế độ đầu (2D hỏng - vd WebGL / nền lỗi - thì lùi sang 3D).
  try { await nap(cd); } catch (x) { if (cd === '3d') throw x; cd = '3d'; await nap(cd); }
  khung.dataset.cheDo = cd;
  nutCd.textContent = cd === '2d' ? '3D' : '2D';
  new ResizeObserver(() => hienTai().coGian()).observe(khung);
  if (ch.ap) { chonAp(ch.ap, false); xemAp(ch.ap); } else if (cd === '3d') hienTai().xemToanXa();
  // Nghe lệnh SAU khi chế độ đầu sẵn sàng: `chao` sớm hơn thì bên nhúng tưởng đã sẵn sàng khi chưa có bản đồ (SDK hỏi lại mỗi 1,5 giây).
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !nguonHopLe(e.origin)) return;
    const l = docLenh(e.data);
    if (!l) { if (e.data && (e.data as { kenh?: string }).kenh === 'ban-do-xa') window.parent.postMessage(phongBi({ su: 'loi', ma: 'lenh-sai', chu: 'Lệnh không hợp lệ hoặc sai phiên bản giao thức.' }), e.origin); return; }
    nguonChu = e.origin;
    void xuLyLenh(l, e.origin);
  });

  // ---- Cập nhật theo studio (21/10/2026): ranh ấp công bố mới + gói thế giới World Editor xuất bản mới -> vẽ lại TẠI CHỖ (giữ khung
  // nhìn, ấp đang chọn, màu số liệu bên nhúng đã gửi). Bên nhúng nhận `sanSang` mới (dsAp / trạng thái ranh có thể đổi).
  let dangKiem = false;
  const kiemCapNhat = async () => {
    if (dangKiem || !thay || document.hidden) return;
    dangKiem = true;
    try {
      const r = await docRanh(true);
      if (r.bam !== bamRanh) {
        bamRanh = r.bam; ban = r.ban; tk = thongKe(ban);
        moiCheDo((b) => { b.datBan(ban); b.datChon(chon); });
        gui(sanSang());
      }
      await da['3d']?.kiemCapNhat?.();
    } catch { /* mạng hỏng: thử lại nhịp sau */ } finally { dangKiem = false; }
  };
  window.setInterval(() => void kiemCapNhat(), NHIP_CAP_NHAT_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void kiemCapNhat(); });
  tai.hidden = true;
  khung.dataset.sanSang = '1';
  gui(sanSang());
};

khoiDong().catch(() => {
  $('tai').textContent = 'Không tải được bản đồ.';
  gui({ su: 'loi', ma: 'khoi-dong', chu: 'Không tải được bản đồ.' });
});
