/**
 * Phase SEC2: BẢNG AN NINH THỜI GIAN THỰC của studio (thẻ `/an-ninh`). Lõi thuần `src/loi/an-ninh-tong-hop.ts`; biểu đồ
 * `bieu-do-cot.ts` (uPlot nạp trễ); máy chủ `workers/api/src/an-ninh.ts` (tổng hợp, vé) + `TramAnNinh` (`workers/phong`).
 *
 *  KÊNH TRỰC TIẾP: vé 60 s (`POST an-ninh/ve-truc-tiep`) -> WebSocket tới trạm, giao thức con `an-ninh, <vé>`; nhịp tim `ping` 20 s
 *  (không thấy `pong` trong 30 s = đứt); mất kết nối -> nối lại theo backoff 1 -> 30 s + jitter, từ lần lỗi thứ 3 thì đồng thời hỏi REST
 *  mỗi 15 s chỉ lấy phần MỚI (`an-ninh/dong?sau=<con trỏ>`). Ẩn thẻ trình duyệt -> đóng kênh; quay lại -> bù phần lỡ rồi nối lại.
 *  Nút Tạm dừng / Tiếp tục. Trạng thái: Trực tiếp / Đang nối lại / Mất kết nối + giờ cập nhật cuối.
 *  Rời thẻ An ninh (khung bị gỡ khỏi trang) -> kênh tự đóng ở nhịp kế tiếp.
 */
import type { MucSuKien } from '../loi/su-kien-an-ninh';
import { nhanMucSuKien } from '../loi/su-kien-an-ninh';
import { chuoiCotTro, MUC_AN_NINH } from '../loi/an-ninh';
import {
  canHoiDinhKy, canNoi, chuoiBoLoc, chuoiGioVn, chuyenTruc, congTrucTiep, docBoLoc, docGioVn, docTinTram, DONG_TRAM, GIAO_THUC_TRAM,
  HOI_KHI_MAT, KHUNG_NHANH, khoangKhung, MAY_TRUC_DAU, mauKpi, NGUON_TONG, NHAN_BUOC, NHAN_KHUNG, NHAN_NGUON_TONG, NHAN_TRANG_THAI, NHIP_TIM,
  phanTramNguong, treNoiLai, type BoLocBieuDo, type DongTrucTiep, type DuLieuCot, type KhungNhanh, type KpiAnNinh, type MayTruc,
  type NguonTong, type SuKienTruc,
} from '../loi/an-ninh-tong-hop';
import { taoBieuDoCot, gioVn, type ChuoiCot } from './bieu-do-cot';
import { nut, tao } from './dom';
import { taiBlob, tenTep } from './an-ninh-sec4';

type GoiApi = <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;
export interface NguCanhTrucTiep {
  api: GoiApi;
  /** Mỗi lô dòng mới (cũ -> mới) - danh sách "Nhật ký an ninh" chèn lên đầu. */
  khiCoDong: (ds: DongTrucTiep[]) => void;
  /** Bấm mã thiết bị ở bảng top -> lọc nhật ký theo mã đó. */
  locThietBi: (ma: string) => void;
  /** SEC4: bấm một cột biểu đồ -> lọc nhật ký an ninh đúng khoảng [tu, den) của cột (mili giây). */
  locMoc?: (tuMs: number, denMs: number) => void;
  coQuyenNguong: boolean;
}

const CHUOI_MUC: ReadonlyArray<ChuoiCot<MucSuKien>> = [
  { khoa: 'chan', nhan: nhanMucSuKien('chan'), mau: 'var(--do)', hoaVan: 'dac', kyHieu: '■' },
  { khoa: 'khach-la', nhan: nhanMucSuKien('khach-la'), mau: 'var(--vang)', hoaVan: 'cheo', kyHieu: '▲' },
  { khoa: 'nghi', nhan: nhanMucSuKien('nghi'), mau: 'var(--nhan)', hoaVan: 'cham', kyHieu: '●' },
  { khoa: 'thong-tin', nhan: nhanMucSuKien('thong-tin'), mau: 'var(--chu-phu)', hoaVan: 'ngang', kyHieu: '◆' },
];
type Bac = '1' | '2' | '3' | '4';
const CHUOI_BAC: ReadonlyArray<ChuoiCot<Bac>> = [
  { khoa: '1', nhan: 'Bậc 1 (15 phút)', mau: 'var(--chu-phu)', hoaVan: 'ngang', kyHieu: '◆' },
  { khoa: '2', nhan: 'Bậc 2 (1 giờ)', mau: 'var(--nhan)', hoaVan: 'cham', kyHieu: '●' },
  { khoa: '3', nhan: 'Bậc 3 (1 tuần)', mau: 'var(--vang)', hoaVan: 'cheo', kyHieu: '▲' },
  { khoa: '4', nhan: 'Bậc 4 (1 tháng, chỉ quản trị mở)', mau: 'var(--do)', hoaVan: 'dac', kyHieu: '■' },
];

interface TongHop { loc: BoLocBieuDo; cot: DuLieuCot<MucSuKien>; kpi: KpiAnNinh }
interface ChanTb { cot: DuLieuCot<Bac>; top: Array<{ ma: string; lan: number; bac: number; cuoi: string }> }

const NGUON_DONG: Record<DongTrucTiep['nguon'], NguonTong> = { 'su-kien': 'may-chu', 'tin-hieu': 'may-khach' };
/** Dòng trực tiếp có thuộc bộ lọc biểu đồ không (cùng luật với máy chủ). */
const hopLoc = (l: BoLocBieuDo, x: DongTrucTiep): boolean =>
  l.nguon.includes(NGUON_DONG[x.nguon]) && (!l.muc.length || l.muc.includes(x.muc)) && (!l.loai || l.loai === x.loai)
  && (!l.quocGia || l.quocGia === x.quocGia) && (!l.ip || (/[.:]$/.test(l.ip) ? (x.ip ?? '').startsWith(l.ip) : x.ip === l.ip));
/** Dòng `x` mới hơn con trỏ `luc|nguon|id` (cùng thứ tự với máy chủ: luc, nguon, id). */
const sauConTro = (x: DongTrucTiep, ct: string): boolean => {
  const [luc, nguon, id] = ct.split('|');
  return x.luc !== luc ? x.luc > luc : x.nguon !== nguon ? x.nguon > nguon : x.id > Number(id);
};
const msD1 = (s: string) => Date.parse(`${s.replace(' ', 'T')}Z`);

let huyCu: (() => void) | null = null;

export const veBangTrucTiep = (nc: NguCanhTrucTiep): HTMLElement => {
  huyCu?.();
  let loc = docBoLoc(new URLSearchParams(location.search), Date.now());
  let tong: TongHop | null = null;
  let tb: ChanTb | null = null;

  // ------------------------------------------------ trạng thái kênh
  const cham = tao('span', { lop: 'tt-cham' });
  const chuTt = tao('span', {});
  const capNhat = tao('span', { lop: 'tam' });
  const nutDung = nut('Tạm dừng', () => { chuyen(may.nguoiDung ? 'tiep-tuc' : 'tam-dung'); });
  const thanhTt = tao('div', { lop: 'hang tt-truc' }, tao('span', { lop: 'tt-nhan', role: 'status' }, cham, chuTt), capNhat, nutDung);
  thanhTt.setAttribute('aria-live', 'polite');

  // ------------------------------------------------ bộ lọc
  const nutKhung = new Map<KhungNhanh, HTMLButtonElement>();
  const oTu = tao('input', { type: 'datetime-local' }); oTu.setAttribute('aria-label', 'Từ (giờ VN)');
  const oDen = tao('input', { type: 'datetime-local' }); oDen.setAttribute('aria-label', 'Đến (giờ VN)');
  const tuyChinh = tao('span', { lop: 'hang' }, oTu, oDen, nut('Áp dụng', () => {
    const tu = docGioVn(oTu.value); const den = docGioVn(oDen.value);
    if (tu !== null && den !== null && tu < den) doiLoc({ ...loc, khung: 'tuy-chinh', tu, den });
  }));
  const chipNguon = NGUON_TONG.map((n) => { const c = tao('input', { type: 'checkbox', value: n }); return { n, c, el: tao('label', { lop: 'chip' }, c, NHAN_NGUON_TONG[n]) }; });
  const oChu = (nhan: string, ph: string, max: number) => { const i = tao('input', { type: 'text', placeholder: ph, maxLength: max }); i.setAttribute('aria-label', nhan); return i; };
  const oLoai = oChu('Lọc loại sự kiện', 'Loại (khach-la...)', 60);
  const oQg = oChu('Lọc quốc gia (2 chữ)', 'Quốc gia (VN)', 2);
  const oIp = oChu('Lọc IP', 'IP (113.161. = tiền tố)', 64);
  const ghiO = () => {
    for (const [k, b] of nutKhung) b.setAttribute('aria-pressed', String(k === loc.khung));
    tuyChinh.hidden = loc.khung !== 'tuy-chinh';
    oTu.value = chuoiGioVn(loc.tu); oDen.value = chuoiGioVn(loc.den);
    for (const x of chipNguon) x.c.checked = loc.nguon.includes(x.n);
    oLoai.value = loc.loai ?? ''; oQg.value = loc.quocGia ?? ''; oIp.value = loc.ip ?? '';
  };
  const docO = (): BoLocBieuDo => docBoLoc(new URLSearchParams(chuoiBoLoc({
    ...loc, nguon: chipNguon.filter((x) => x.c.checked).map((x) => x.n), loai: oLoai.value.trim() || null, quocGia: oQg.value.trim().toUpperCase() || null, ip: oIp.value.trim() || null,
  })), Date.now());
  const doiLoc = (l: BoLocBieuDo) => {
    loc = l;
    const q = chuoiBoLoc(l);
    history.replaceState(history.state, '', `${location.pathname}${q ? `?${q}` : ''}${location.hash}`);
    ghiO();
    void napHet();
  };
  for (const k of KHUNG_NHANH) {
    const b = nut(NHAN_KHUNG[k], () => {
      if (k === 'tuy-chinh') { loc = { ...loc, khung: 'tuy-chinh' }; ghiO(); return; }
      doiLoc({ ...docO(), khung: k, ...khoangKhung(k, Date.now()) });
    });
    nutKhung.set(k, b);
  }
  for (const x of chipNguon) x.c.addEventListener('change', () => { if (chipNguon.some((y) => y.c.checked)) doiLoc(docO()); else x.c.checked = true; });
  const thanhLoc = tao('div', { lop: 'loc-truc' },
    tao('div', { lop: 'hang', role: 'group' }, ...nutKhung.values()), tuyChinh,
    tao('div', { lop: 'hang' }, ...chipNguon.map((x) => x.el), oLoai, oQg, oIp,
      nut('Lọc', () => doiLoc(docO()), 'chinh'),
      nut('Bỏ lọc', () => doiLoc(docBoLoc(new URLSearchParams(), Date.now())))),
  );
  for (const i of [oLoai, oQg, oIp]) i.addEventListener('keydown', (e) => { if (e.key === 'Enter') doiLoc(docO()); });

  // ------------------------------------------------ KPI
  const vungKpi = tao('div', { lop: 'kpi' });
  const veKpi = () => {
    if (!tong) return;
    const k = tong.kpi;
    const the = (nhan: string, so: number, mau: string, phu = '') => {
      const d = tao('div', { lop: `the-kpi ${mau}` }, tao('strong', { textContent: String(so) }), tao('span', { textContent: nhan }), phu ? tao('span', { lop: 'tam', textContent: phu }) : '');
      return d;
    };
    const muc = (m: 'chan' | 'khach-la' | 'nghi') => {
      const so = k.dem60[m] ?? 0; const ng = k.nguong[m];
      const pt = phanTramNguong(so, ng);
      return the(`${nhanMucSuKien(m)} - 60 phút`, so, mauKpi(so, ng), pt === null ? 'Ngưỡng: tắt' : `${pt}% ngưỡng ${ng}`);
    };
    vungKpi.replaceChildren(muc('chan'), muc('khach-la'), muc('nghi'),
      the('IP / quốc gia đang chặn', k.ipDangChan, k.ipDangChan ? 'vang' : ''), the('Mã thiết bị đang chặn', k.maDangChan, k.maDangChan ? 'vang' : ''),
      the('Lượt bị chặn - 24 giờ', k.chan24h, ''));
  };

  // ------------------------------------------------ biểu đồ
  const bdSuKien = taoBieuDoCot<MucSuKien>({
    ten: 'Biểu đồ sự kiện', chuoi: CHUOI_MUC, thuLai: () => { void napTong(); }, khiChonMoc: nc.locMoc,
    nguong: () => (tong && tong.kpi.nguong.chan > 0 ? { so: tong.kpi.nguong.chan, nhan: 'Ngưỡng bị chặn' } : null),
  });
  const bdTb = taoBieuDoCot<Bac>({ ten: 'Biểu đồ chặn theo mã thiết bị', chuoi: CHUOI_BAC, thuLai: () => { void napTb(); }, khiChonMoc: nc.locMoc });
  // SEC4: xuất PNG (biểu đồ chỉ có số đếm theo mốc - không dữ liệu cá nhân, không cần hộp cảnh báo).
  const nutPng = (bd: { xuatPng: (t: string) => Promise<Blob | null> }, td: HTMLElement, goc0: string) => nut('Tải PNG', () => {
    void bd.xuatPng(td.textContent ?? goc0).then((b) => { if (b) taiBlob(tenTep(goc0, 'png'), b); });
  }, '', 'Lưu biểu đồ thành ảnh PNG (kèm tiêu đề, chú giải, giờ xuất)');
  const tdSuKien = tao('h3', {});
  const tdTb = tao('h3', {});
  const vungTop = tao('div', {});
  const veTop = () => {
    if (!tb) return;
    vungTop.replaceChildren(tb.top.length
      ? tao('table', { lop: 'bang' },
        tao('thead', {}, tao('tr', {}, ...['Mã thiết bị', 'Số lần vi phạm', 'Bậc cao nhất', 'Lần cuối (giờ VN)'].map((t) => tao('th', { textContent: t })))),
        tao('tbody', {}, ...tb.top.map((r) => tao('tr', {},
          tao('td', {}, nut(r.ma, () => nc.locThietBi(r.ma), 'ma-ngan', 'Lọc nhật ký an ninh theo mã này')),
          tao('td', { textContent: String(r.lan) }), tao('td', { textContent: String(r.bac) }), tao('td', { textContent: gioVn(msD1(r.cuoi) / 1000) })))))
      : tao('p', { lop: 'tam', textContent: 'Không có mã thiết bị nào vi phạm trong khoảng này.' }));
  };
  const tieuDe = () => {
    const b = tong?.cot.buoc ?? 'gio';
    const khoang = loc.khung === 'tuy-chinh' ? `${gioVn(loc.tu / 1000)} - ${gioVn(loc.den / 1000)}` : NHAN_KHUNG[loc.khung];
    tdSuKien.textContent = `Sự kiện an ninh theo ${NHAN_BUOC[b]} - ${khoang}`;
    tdTb.textContent = `Chặn theo mã thiết bị (vi phạm tần suất, theo bậc) - ${khoang}`;
  };
  let soTai = 0;
  const napTong = async () => {
    const lan = ++soTai;
    bdSuKien.dangTai();
    try {
      const r = await nc.api<TongHop>(`an-ninh/tong-hop?${chuoiBoLoc(loc)}`);
      if (lan !== soTai) return;
      tong = r; loc = { ...loc, tu: r.loc.tu, den: r.loc.den };
      tieuDe(); veKpi();
      await bdSuKien.dat(r.cot);
    } catch (e) { bdSuKien.loi((e as Error).message); }
  };
  const napTb = async () => {
    bdTb.dangTai();
    try {
      const q = new URLSearchParams(chuoiBoLoc({ ...loc, nguon: [...NGUON_TONG], muc: [], loai: null, quocGia: null, ip: null }));
      tb = await nc.api<ChanTb>(`an-ninh/chan-tb?${q}`);
      veTop();
      await bdTb.dat(tb.cot);
    } catch (e) { bdTb.loi((e as Error).message); }
  };
  const napHet = async () => { await Promise.all([napTong(), napTb()]); };

  // ------------------------------------------------ kênh trực tiếp
  let may: MayTruc = { ...MAY_TRUC_DAU };
  let ws: WebSocket | null = null;
  let henNoi: ReturnType<typeof setTimeout> | null = null;
  let henHoi: ReturnType<typeof setInterval> | null = null;
  let henTim: ReturnType<typeof setInterval> | null = null;
  let henBu: ReturnType<typeof setTimeout> | null = null;
  let thayCuoi = 0;
  let conTro: string | null = null;
  const daThay = new Set<string>();
  let daHuy = false;

  const goc = tao('div', { lop: 'an-ninh-truc' });
  const veTt = () => {
    chuTt.textContent = NHAN_TRANG_THAI[may.tt];
    cham.dataset.tt = may.tt;
    nutDung.textContent = may.nguoiDung ? 'Tiếp tục' : 'Tạm dừng';
    nutDung.setAttribute('aria-pressed', String(may.nguoiDung));
  };
  const daCapNhat = () => { capNhat.textContent = `Cập nhật lúc ${new Date().toLocaleTimeString('vi-VN', { hour12: false })}`; };

  const nhanDong = (ds: DongTrucTiep[]) => {
    const moi = ds.filter((x) => { const k = `${x.nguon}|${x.id}`; if (daThay.has(k)) return false; if (daThay.size > 4000) daThay.clear(); daThay.add(k); return true; });
    if (!moi.length) return;
    const cuoi = moi[moi.length - 1];
    if (!conTro || sauConTro(cuoi, conTro)) conTro = chuoiCotTro({ luc: cuoi.luc, nguon: cuoi.nguon, id: cuoi.id });
    const cuon = loc.khung !== 'tuy-chinh';
    let doiSk = false; let doiTb = false;
    const gioTruoc = Date.now() - 3_600_000;
    for (const x of moi) {
      const t = msD1(x.luc);
      if (tong && hopLoc(loc, x) && congTrucTiep(tong.cot, x.muc, t, cuon)) doiSk = true;
      if (tong && t >= gioTruoc && (MUC_AN_NINH as readonly string[]).includes(x.muc)) tong.kpi.dem60[x.muc] = (tong.kpi.dem60[x.muc] ?? 0) + 1;
      if (tb && x.loai === 'chan-thiet-bi' && x.chiTiet) {
        try { const b = String((JSON.parse(x.chiTiet) as { bac?: number }).bac ?? ''); if (congTrucTiep(tb.cot, b as Bac, t, cuon)) doiTb = true; } catch { /* chi tiết lạ */ }
      }
    }
    if (doiSk) bdSuKien.veLai();
    if (doiTb) bdTb.veLai();
    veKpi();
    nc.khiCoDong(moi);
  };

  /** REST: chỉ dòng mới hơn con trỏ (cũ -> mới), tối đa 5 trang một lượt. */
  const hoiMoi = async () => {
    if (!conTro) return;
    for (let i = 0; i < 5; i += 1) {
      const r = await nc.api<{ ds: DongTrucTiep[] }>(`an-ninh/dong?nguon=su-kien,tin-hieu&sau=${encodeURIComponent(conTro)}`);
      nhanDong(r.ds.filter((x) => x.nguon === 'su-kien' || x.nguon === 'tin-hieu'));
      daCapNhat();
      if (r.ds.length < 100) break;
    }
  };
  const datConTroDau = async () => {
    try {
      const r = await nc.api<{ ds: DongTrucTiep[] }>('an-ninh/dong?nguon=su-kien,tin-hieu');
      const d = r.ds[0];
      conTro = d ? chuoiCotTro({ luc: d.luc, nguon: d.nguon, id: d.id }) : chuoiCotTro({ luc: new Date(Date.now() - 60_000).toISOString().slice(0, 19).replace('T', ' '), nguon: 'su-kien', id: 0 });
      for (const x of r.ds) daThay.add(`${x.nguon}|${x.id}`);
    } catch { /* thử lại khi hỏi */ }
  };

  const dungHen = () => {
    if (henNoi) clearTimeout(henNoi); if (henTim) clearInterval(henTim); if (henBu) clearTimeout(henBu);
    henNoi = null; henTim = null; henBu = null;
  };
  const dongWs = () => {
    const w = ws; ws = null;
    if (w) { w.onclose = null; w.onmessage = null; w.onerror = null; try { w.close(1000, 'dong'); } catch { /* đã đóng */ } }
  };
  const henHoiDinhKy = () => {
    if (canHoiDinhKy(may) && !henHoi) henHoi = setInterval(() => { if (!goc.isConnected) { huy(); return; } void hoiMoi().catch(() => undefined); }, HOI_KHI_MAT);
    if (!canHoiDinhKy(may) && henHoi) { clearInterval(henHoi); henHoi = null; }
  };
  function chuyen(e: SuKienTruc) {
    const truoc = may;
    may = chuyenTruc(may, e);
    veTt(); henHoiDinhKy();
    if (!canNoi(may)) { dungHen(); dongWs(); return; }
    // Vừa từ tạm dừng / ẩn quay lại: bù phần lỡ rồi nối lại.
    if (!canNoi(truoc) && canNoi(may)) { void hoiMoi().catch(() => undefined); void noi(); }
  }
  const henNoiLai = (ngay = false) => {
    if (daHuy || !canNoi(may) || henNoi) return;
    const cho = ngay ? 0 : treNoiLai(Math.max(0, may.lanLoi - 1), Math.random());
    henNoi = setTimeout(() => { henNoi = null; void noi(); }, cho);
  };
  async function noi() {
    if (daHuy || !canNoi(may) || ws) return;
    if (!goc.isConnected && thayCuoi) { huy(); return; }
    let ve: { ve: string; url: string };
    try { ve = await nc.api<{ ve: string; url: string }>('an-ninh/ve-truc-tiep', 'POST', {}); } catch { chuyen('dong'); henNoiLai(); return; }
    if (daHuy || !canNoi(may) || ws) return;
    let w: WebSocket;
    try { w = new WebSocket(ve.url, [GIAO_THUC_TRAM, ve.ve]); } catch { chuyen('dong'); henNoiLai(); return; }
    ws = w;
    w.onopen = () => {
      thayCuoi = Date.now();
      chuyen('mo'); daCapNhat();
      henTim = setInterval(() => {
        if (!goc.isConnected) { huy(); return; }
        if (Date.now() - thayCuoi > NHIP_TIM + 10_000) { try { w.close(4000, 'mat-nhip'); } catch { /* đã đóng */ } return; }
        try { w.send('ping'); } catch { /* đã đóng */ }
      }, NHIP_TIM);
      // Worker gửi nghỉ đẩy tối đa 10 s khi chưa ai xem -> một lượt hỏi bù sau 12 s.
      henBu = setTimeout(() => { void hoiMoi().catch(() => undefined); }, 12_000);
    };
    w.onmessage = (ev) => {
      thayCuoi = Date.now();
      if (ev.data === 'pong') return;
      const t = docTinTram(ev.data);
      if (t?.t === 'su-kien') { nhanDong(t.ds); daCapNhat(); }
    };
    w.onclose = (ev) => {
      if (ws !== w) return;
      ws = null; dungHen();
      if (ev.code === DONG_TRAM.quaGioiHan) { chuyen('qua-gioi-han'); return; }
      if (ev.code === DONG_TRAM.hetHan) { henNoiLai(true); return; }
      chuyen('dong'); henNoiLai();
    };
  }

  const khiAn = () => { chuyen(document.hidden ? 'an' : 'hien'); };
  function huy() {
    if (daHuy) return;
    daHuy = true;
    dungHen(); dongWs();
    if (henHoi) clearInterval(henHoi);
    document.removeEventListener('visibilitychange', khiAn);
    bdSuKien.huy(); bdTb.huy();
    if (huyCu === huy) huyCu = null;
  }
  huyCu = huy;
  document.addEventListener('visibilitychange', khiAn);

  goc.append(
    thanhTt, thanhLoc, vungKpi,
    tao('div', { lop: 'o rong' }, tao('div', { lop: 'hang' }, tdSuKien, nutPng(bdSuKien, tdSuKien, 'bieu-do-su-kien')), bdSuKien.el,
      tao('p', { lop: 'tam', textContent: 'Kéo chọn trên biểu đồ để phóng to, bấm đúp để về toàn khoảng. Bấm một cột để lọc Nhật ký an ninh đúng mốc đó. Bấm mục chú giải để ẩn / hiện (trục dọc tự co).' })),
    tao('div', { lop: 'o rong', id: 'an-ninh-chan-tb-bieu-do' }, tao('div', { lop: 'hang' }, tdTb, nutPng(bdTb, tdTb, 'bieu-do-chan-thiet-bi')), bdTb.el, tao('h3', { textContent: '10 mã thiết bị vi phạm nhiều nhất' }), vungTop),
  );
  ghiO(); veTt(); tieuDe();
  void napHet();
  void datConTroDau().then(() => { if (document.hidden) chuyen('an'); else void noi(); });
  return goc;
};

/** Rời thẻ An ninh: đóng kênh ngay (không chờ nhịp kế). */
export const dongBangTrucTiep = (): void => { huyCu?.(); };
