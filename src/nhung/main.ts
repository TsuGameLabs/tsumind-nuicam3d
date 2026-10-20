/**
 * TRANG NHÚNG `3d.xanuicam.vn/nhung` (kế hoạch M, 20/10/2026): bản đồ địa hình 3D của xã theo 7 ấp, chạy trong iframe của web cùng hệ
 * thống. Điều khiển GIỐNG STUDIO (cùng `src/ban-do/khung-nhin.ts`): kéo trái dời, kéo phải / Ctrl + kéo xoay, cuộn phóng theo con trỏ,
 * hai ngón dời + phóng; thêm cử chỉ hợp tác để trang chủ vẫn cuộn được.
 *
 * Nhận lệnh `postMessage` (giao thức v1, `src/loi/nhung.ts`) CHỈ từ nguồn trong `NGUON_NHUNG`, trả sự kiện về đúng nguồn đó.
 * Số liệu bên nhúng gửi (tô màu) chỉ để vẽ - không lưu, không gửi đi đâu.
 */
import { taoKhungNhin } from '../ban-do/khung-nhin';
import { taoLopAp } from '../ban-do/lop-ap';
import { dungCanhNen, napNen, taoBoChiDat, taoNhanAp, thayDiaHinh } from '../ban-do/nen';
import { apTai, diemNhan, docBanRanh, hopBao, thongKe, thongTinAp, type BanRanhAp, type MaAp } from '../loi/ranh-ap';
import { docCauHinhUrl, docLenh, nguonHopLe, NGUON_NHUNG, phongBi, PHIEN_BAN_GIAO_THUC, toMauTheoAp, type SuKien, type TinLenh } from '../loi/nhung';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const ch = docCauHinhUrl(new URLSearchParams(location.search));
document.documentElement.dataset.nen = ch.nen;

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
  const [nenDl, ranh0] = await Promise.all([napNen(), docRanh()]);
  const { d, cao, anh, nen } = nenDl;
  let ban = ranh0.ban; let bamRanh = ranh0.bam;
  const khung = $<HTMLDivElement>('khung');
  const goiY = $<HTMLDivElement>('goi-y');
  let henGoiY = 0;
  const nhac = (chu: string) => { goiY.textContent = chu; goiY.hidden = false; clearTimeout(henGoiY); henGoiY = window.setTimeout(() => { goiY.hidden = true; }, 2200); };
  const thoi = $<HTMLButtonElement>('thoi');
  const bao = hopBao(ban.ap.flatMap((a) => a.hinh));
  const tam = { x: (bao[0] + bao[2]) / 2, z: (bao[1] + bao[3]) / 2 };
  const kn = taoKhungNhin(khung, cao, tam, { hopTac: ch.cuChiHopTac, nhac, doiKichHoat: (b) => { khung.dataset.kichHoat = b ? '1' : ''; thoi.hidden = !b || !matchMedia('(pointer: coarse)').matches; } });
  kn.ve.setPixelRatio(Math.min(1.5, devicePixelRatio));
  thoi.addEventListener('click', (e) => { e.stopPropagation(); kn.datKichHoat(false); });

  const lop = taoLopAp(d, anh, nen, cao);
  const { canh, diaHinh: diaHinh0 } = dungCanhNen(d, lop.anh);
  let diaHinh = diaHinh0;
  canh.add(lop.nhom);
  lop.datBan(ban);
  lop.datHien({ ranhAp: ch.lop['ranh-ap'], ranhXa: ch.lop['ranh-xa'], duong: ch.lop.duong, nha: ch.lop.nha });

  let tk = thongKe(ban);
  let giaTri: Partial<Record<MaAp, number>> = {};
  let donVi = '';
  const dinhDang = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const nhan = taoNhanAp($('nhan'), kn.may, kn.ve.domElement, cao, (ma) => chonAp(ma, true));
  nhan.datBan(ban);
  nhan.datHien(ch.lop['nhan-ap']);

  // ---- Chọn / rê.
  let chon: MaAp | null = null;
  const chonAp = (ma: MaAp | null, tuNguoiDung: boolean) => {
    chon = ma; lop.datChon(ma); nhan.datChon(ma);
    khung.dataset.chon = ma ?? '';
    khung.setAttribute('aria-label', ma ? `Bản đồ xã Núi Cấm - đang chọn ấp ${thongTinAp(ma).ten}` : 'Bản đồ địa hình 3D xã Núi Cấm theo 7 ấp');
    if (tuNguoiDung) gui({ su: 'chonAp', ma, ten: ma ? thongTinAp(ma).ten : null });
  };
  const xemAp = (ma: MaAp | null) => {
    if (!ma) { xemToanXa(); return; }
    const a = ban.ap.find((x) => x.ma === ma); if (!a) return;
    const [x0, z0, x1, z1] = hopBao(a.hinh); const [x, z] = diemNhan(a.hinh);
    kn.bayToi(x, z, Math.max(1500, Math.hypot(x1 - x0, z1 - z0) * 1.3));
  };
  const xemToanXa = () => kn.bayToi(tam.x, tam.z, Math.hypot(bao[2] - bao[0], bao[3] - bao[1]) * 0.85);

  const chiDat = taoBoChiDat(kn.may, kn.ve.domElement, cao);
  const oTt = $<HTMLDivElement>('o-thong-tin');
  let re: MaAp | null = null;
  let henRe = 0;
  kn.ve.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    cancelAnimationFrame(henRe);
    henRe = requestAnimationFrame(() => {
      const p = chiDat(e.clientX, e.clientY);
      const ma = p ? apTai(ban, p.x, p.z) : null;
      if (ma !== re) { re = ma; lop.datRe(ma); gui({ su: 'reChuot', ma }); }
      if (!ma) { oTt.hidden = true; kn.ve.domElement.style.cursor = ''; return; }
      kn.ve.domElement.style.cursor = 'pointer';
      const t = tk.find((x) => x.ma === ma)!;
      const g = giaTri[ma];
      oTt.textContent = `Ấp ${t.ten} · ${dinhDang(t.dienTichHa)} ha${g !== undefined ? ` · ${dinhDang(g)}${donVi ? ` ${donVi}` : ''}` : ''}`;
      const r = khung.getBoundingClientRect();
      oTt.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
      oTt.hidden = false;
    });
  });
  kn.ve.domElement.addEventListener('pointerleave', () => { oTt.hidden = true; if (re) { re = null; lop.datRe(null); gui({ su: 'reChuot', ma: null }); } });
  // Bấm (không kéo) = chọn ấp.
  let xuong: { x: number; y: number } | null = null;
  kn.ve.domElement.addEventListener('pointerdown', (e) => { xuong = { x: e.clientX, y: e.clientY }; });
  kn.ve.domElement.addEventListener('pointerup', (e) => {
    if (!xuong || Math.hypot(e.clientX - xuong.x, e.clientY - xuong.y) > 5 || e.button !== 0) return;
    xuong = null;
    if (!kn.kichHoat()) return;
    const p = chiDat(e.clientX, e.clientY);
    chonAp(p ? apTai(ban, p.x, p.z) : null, true);
  });

  // ---- Chế độ, nút, phím.
  const nutCd = $<HTMLButtonElement>('nut-che-do');
  const datCheDo = (cd: '2d' | '3d', bao2 = true) => { kn.datCheDo(cd); lop.datCheDo(cd); nutCd.textContent = cd === '2d' ? '3D' : '2D'; if (bao2) gui({ su: 'cheDo', cheDo: cd }); };
  $('nut').hidden = !ch.nut;
  $('nut').addEventListener('click', (e) => {
    const l = (e.target as HTMLElement).closest('button')?.dataset.lenh;
    if (l === 'phong-to') kn.phong(0.7);
    else if (l === 'thu-nho') kn.phong(1.4);
    else if (l === 'che-do') datCheDo(kn.cheDo() === '2d' ? '3d' : '2d');
    else if (l === 'bac') kn.veBac();
    else if (l === 'toan-xa') xemToanXa();
    else if (l === 'toan-man') { if (document.fullscreenElement) void document.exitFullscreen(); else void khung.requestFullscreen?.().catch(() => nhac('Trang chủ chưa cho phép toàn màn hình (thuộc tính allow="fullscreen" của iframe).')); }
  });
  khung.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft') kn.dich(-1, 0); else if (k === 'ArrowRight') kn.dich(1, 0); else if (k === 'ArrowUp') kn.dich(0, 1); else if (k === 'ArrowDown') kn.dich(0, -1);
    else if (k === '+' || k === '=') kn.phong(0.8); else if (k === '-' || k === '_') kn.phong(1.25);
    else if (k === 'Escape') chonAp(null, true);
    else return;
    e.preventDefault();
  });

  // ---- Chú giải tô màu.
  const chuGiai = $<HTMLDivElement>('chu-giai');
  const veChuGiai = (tieuDe: string | undefined, ds: Array<{ mau: string; giaTri: number }> | null) => {
    chuGiai.replaceChildren();
    if (!ds) { chuGiai.hidden = true; return; }
    if (tieuDe) { const t = document.createElement('div'); t.className = 'chu-giai-tieu-de'; t.textContent = tieuDe; chuGiai.append(t); }
    const thanh = document.createElement('div'); thanh.className = 'chu-giai-thanh';
    thanh.style.background = `linear-gradient(90deg, ${ds.map((x) => x.mau).join(', ')})`;
    const so = document.createElement('div'); so.className = 'chu-giai-so';
    const a = document.createElement('span'); a.textContent = dinhDang(ds[0].giaTri);
    const b = document.createElement('span'); b.textContent = `${dinhDang(ds[ds.length - 1].giaTri)}${donVi ? ` ${donVi}` : ''}`;
    so.append(a, b);
    chuGiai.append(thanh, so); chuGiai.hidden = false;
  };

  // ---- Dấu TẠM (người dùng chốt 20/10: hiện ranh TẠM kèm dấu "chưa duyệt").
  $('dau-tam').hidden = ban.trangThai === 'DA_DUYET';

  // ---- Lệnh từ bên nhúng.
  const traLoi = (nguon: string, id: number | undefined, ok: boolean, them: { duLieu?: string; loi?: string } = {}) => { if (id !== undefined) window.parent.postMessage(phongBi({ su: 'traLoi', id, ok, ...them }), nguon); };
  const sanSang = (): SuKien => ({ su: 'sanSang', phienBanGiaoThuc: PHIEN_BAN_GIAO_THUC, trangThaiRanh: ban.trangThai, ngayRanh: ban.ngay, dsAp: tk.map((t) => ({ ma: t.ma, ten: t.ten, so: t.so, dienTichHa: t.dienTichHa })) });
  let chupCho: { nguon: string; id: number | undefined } | null = null;
  const xuLyLenh = (l: TinLenh, nguon: string) => {
    switch (l.lenh) {
      case 'chao': gui(sanSang()); break;
      case 'datCheDo': datCheDo(l.cheDo, false); break;
      case 'bayToiAp': xemAp(l.ma); break;
      case 'chonAp': chonAp(l.ma, false); break;
      case 'toMau': {
        giaTri = l.giaTri; donVi = l.thang.donVi ?? '';
        const kq = toMauTheoAp(l.giaTri, l.thang);
        lop.datMau(kq.mau);
        veChuGiai(l.thang.tieuDe, kq.chuGiai);
        nhan.datPhu((ma) => (giaTri[ma] !== undefined ? `${dinhDang(giaTri[ma]!)}${donVi ? ` ${donVi}` : ''}` : null));
        break;
      }
      case 'xoaMau': giaTri = {}; donVi = ''; lop.datMau(null); veChuGiai(undefined, null); nhan.datPhu(() => null); break;
      case 'datLop': {
        const h = l.lop;
        lop.datHien({ ...(h['ranh-ap'] !== undefined && { ranhAp: h['ranh-ap'] }), ...(h['ranh-xa'] !== undefined && { ranhXa: h['ranh-xa'] }), ...(h.duong !== undefined && { duong: h.duong }), ...(h.nha !== undefined && { nha: h.nha }) });
        if (h['nhan-ap'] !== undefined) nhan.datHien(h['nhan-ap']);
        break;
      }
      case 'xemToanXa': xemToanXa(); break;
      case 'chupAnh': chupCho = { nguon, id: l.id }; return;
      default: break;
    }
    traLoi(nguon, l.id, true);
  };
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !nguonHopLe(e.origin)) return;
    const l = docLenh(e.data);
    if (!l) { if (e.data && (e.data as { kenh?: string }).kenh === 'ban-do-xa') window.parent.postMessage(phongBi({ su: 'loi', ma: 'lenh-sai', chu: 'Lệnh không hợp lệ hoặc sai phiên bản giao thức.' }), e.origin); return; }
    nguonChu = e.origin;
    xuLyLenh(l, e.origin);
  });

  // ---- Vòng vẽ: chỉ khi khung đang trong tầm nhìn (IntersectionObserver đo theo cửa sổ của trang CHỦ).
  let thay = true;
  new IntersectionObserver((ds) => { thay = ds.some((x) => x.isIntersecting); }).observe(khung);
  const coGian = () => kn.coGian();
  new ResizeObserver(coGian).observe(khung);
  coGian();
  datCheDo(ch.cheDo, false);
  if (ch.ap) { chonAp(ch.ap, false); xemAp(ch.ap); } else xemToanXa();
  let truoc = performance.now();
  const vong = (t: number) => {
    requestAnimationFrame(vong);
    const dt = Math.min(0.1, (t - truoc) / 1000); truoc = t;
    if (!thay && !chupCho) return;
    kn.buoc(dt);
    kn.ve.render(canh, kn.may);
    nhan.capNhat();
    if (chupCho) {
      // Đọc ngay sau khi vẽ, cùng tác vụ (không cần preserveDrawingBuffer).
      const { nguon, id } = chupCho; chupCho = null;
      try { traLoi(nguon, id, true, { duLieu: kn.ve.domElement.toDataURL('image/png') }); } catch { traLoi(nguon, id, false, { loi: 'Không chụp được ảnh.' }); }
    }
  };
  requestAnimationFrame(vong);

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
        lop.datBan(ban); nhan.datBan(ban); nhan.datChon(chon);
        $('dau-tam').hidden = ban.trangThai === 'DA_DUYET';
        gui(sanSang());
      }
      const g = await nenDl.kiemTheGioi();
      if (g) {
        if (g.doiDat) diaHinh = thayDiaHinh(canh, diaHinh, d, lop.anh);
        lop.datNen(g.nen); lop.datBan(ban); nhan.datBan(ban); nhan.datChon(chon);
        khung.dataset.theGioi = nenDl.theGioi.bam ?? '';
      }
    } catch { /* mạng hỏng: thử lại nhịp sau */ } finally { dangKiem = false; }
  };
  window.setInterval(() => void kiemCapNhat(), NHIP_CAP_NHAT_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void kiemCapNhat(); });
  khung.dataset.theGioi = nenDl.theGioi.bam ?? '';
  $('tai').hidden = true;
  khung.dataset.sanSang = '1';
  gui(sanSang());
};

khoiDong().catch(() => {
  $('tai').textContent = 'Không tải được bản đồ. Tải lại trang để thử lại.';
  gui({ su: 'loi', ma: 'khoi-dong', chu: 'Không tải được bản đồ.' });
});
