/**
 * Phase SEC3 (15/11/2026): CẢNH BÁO + CHẶN ở studio (thẻ `/an-ninh`). Lõi thuần `src/loi/canh-bao-chan.ts`; máy chủ
 * `workers/api/src/canh-bao.ts` (cảnh báo, Telegram, WAF) + `khach-la.ts` (danh sách chặn, cho phép).
 *
 *  - CẢNH BÁO: banner đỏ + toast GIỮ tới khi xác nhận (xác nhận ghi máy chủ - tắt cho mọi cán bộ), số trên thẻ "An ninh" + `(n) An ninh`
 *    ở tiêu đề trang, âm báo tùy chọn (TẮT mặc định, nhớ theo máy), vùng `aria-live` đọc cảnh báo MỚI. Hỏi máy chủ 60 s / lần.
 *  - NGƯỠNG: 4 mức + cửa sổ phút + thời gian chờ + % tăng + công tắc Telegram; kiểm tại chỗ (ô sai viền đỏ + câu lỗi, nút Lưu khóa).
 *  - DANH SÁCH CHẶN: tìm / lọc loại + trạng thái / sắp xếp / phân trang 25 ở MÁY CHỦ (bộ lọc nằm trên URL `?q=&loai=&tt=...`), chọn nhiều
 *    -> Hủy chặn hàng loạt (lý do bắt buộc), Gia hạn nhanh. Form: kiểm IP / CIDR / quốc gia tại chỗ, nút hạn nhanh, mẫu lý do, ƯỚC TÍNH
 *    ẢNH HƯỞNG trước khi chặn, xác nhận lần hai (mạng rộng / quốc gia / vĩnh viễn) + đăng nhập lại Access khi phiên cũ hơn 5 phút
 *    (bản nháp form giữ trong sessionStorage qua lượt đăng nhập lại).
 *  - DANH SÁCH CHO PHÉP + trạng thái kênh Telegram / WAF.
 */
import {
  cauCanhBao, chuoiLocChan, CO_TRANG_CHAN, docLocChan, docMucChan, HAN_NHANH, kiemChanNham, laLoi, LOAI_CHAN, MAU_LY_DO, NHAN_LOAI_CHAN, NHAN_MAU,
  NHAN_TRANG_THAI_CHAN, tachChoPhep, docChoPhep, tieuDeCoDem, TRANG_THAI_CHAN, trangThaiDong, type DongCanhBao, type DongChanIp, type LocChan,
  type SapChan,
} from '../loi/canh-bao-chan';
import { loiTruongNguong, MIEN_NGUONG, MUC_NGUONG, type NguongAnNinh } from '../loi/an-ninh';
import { nhanMucSuKien } from '../loi/su-kien-an-ninh';
import { lonNhat } from '../loi/mang';
import { nut, tao } from './dom';

type GoiApi = <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;
/** Lỗi API mang mã HTTP (`ma`) + mã lỗi máy chủ (`code`). */
type LoiCo = Error & { ma?: number; code?: string };
export interface NguCanhChan {
  api: GoiApi;
  moHop: (tieuDe: string, than: HTMLElement, luu: (f: HTMLFormElement) => Promise<void>, nhanLuu?: string) => void;
  thongBao: (chu: string, loi?: boolean) => void;
  quyen: { anNinhChan: boolean; anNinhNguong: boolean };
}

const gioVn = (d1: string | null): string => {
  if (!d1) return '';
  const t = Date.parse(`${d1.replace(' ', 'T')}Z`);
  if (!Number.isFinite(t)) return d1;
  const d = new Date(t + 7 * 3_600_000);
  const h = (n: number) => String(n).padStart(2, '0');
  return `${h(d.getUTCDate())}/${h(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${h(d.getUTCHours())}:${h(d.getUTCMinutes())}`;
};
const nhan = (chu: string, ...con: Array<Node | string>) => tao('label', {}, chu, ...con);
const coAria = <T extends HTMLElement>(e: T, ten: string): T => { e.setAttribute('aria-label', ten); return e; };

// ---------------------------------------------------------------- cảnh báo: banner + toast + tiêu đề + âm báo

const KHOA_AM = 'ban-do-3d.studio.amBao';
const docAm = (): boolean => { try { return localStorage.getItem(KHOA_AM) === '1'; } catch { return false; } };
const ghiAm = (b: boolean): void => { try { localStorage.setItem(KHOA_AM, b ? '1' : '0'); } catch { /* chế độ riêng tư */ } };
const kiengBao = (): void => {
  try {
    const C = (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext;
    if (!C) return;
    const ac = new C(); const o = ac.createOscillator(); const g = ac.createGain();
    o.frequency.value = 880; g.gain.setValueAtTime(0.15, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.35);
    o.onended = () => { void ac.close(); };
  } catch { /* trình duyệt chặn âm khi chưa có cử chỉ */ }
};

export interface QuanLyCanhBao { banner: HTMLElement; kiem: () => Promise<void>; khoiDong: () => void; nutAm: () => HTMLElement }
/**
 * `duPhong` chạy khi máy chủ chưa có tuyến cảnh báo (Worker cũ / thiếu migration 0031) - quay về banner tính trực tiếp theo ngưỡng.
 * `datSo` gắn số lên thẻ điều hướng "An ninh".
 */
export const taoQuanLyCanhBao = (ng: NguCanhChan, duPhong: () => Promise<void>, datSo: (n: number) => void): QuanLyCanhBao => {
  const banner = tao('div', { lop: 'canh-bao do', hidden: true });
  banner.setAttribute('role', 'region'); banner.setAttribute('aria-label', 'Cảnh báo an ninh chưa xác nhận');
  const loa = tao('p', { lop: 'an-doc' }); loa.setAttribute('aria-live', 'assertive'); loa.setAttribute('role', 'alert');
  let daThay = Number.POSITIVE_INFINITY; // id lớn nhất đã thấy - lần đầu chỉ ghi nhận, không hú
  const toast = new Map<number, HTMLElement>();
  let coTuyen = true;
  const xacNhan = async (id: number[] | 'het') => {
    try { await ng.api('an-ninh/canh-bao/xac-nhan', 'POST', { id }); await kiem(); } catch (e) { ng.thongBao((e as Error).message, true); }
  };
  const ve = (chua: DongCanhBao[], so: number) => {
    banner.hidden = !chua.length;
    banner.replaceChildren(
      tao('div', { lop: 'hang' }, tao('strong', { textContent: `${so} cảnh báo an ninh chưa xác nhận` }),
        nut('Xem nhật ký', () => { history.pushState(null, '', '/an-ninh/su-kien'); dispatchEvent(new PopStateEvent('popstate')); }),
        nut('Xác nhận tất cả', () => { void xacNhan('het'); })),
      tao('ul', {}, ...chua.slice(0, 5).map((d) => tao('li', {}, `${gioVn(d.luc)} - ${cauCanhBao(d, nhanMucSuKien)} `, nut('Xác nhận', () => { void xacNhan([d.id]); })))),
    );
    // Trang đổi tiêu đề theo thẻ (router) -> luôn tính từ tiêu đề HIỆN TẠI (bỏ tiền tố cũ).
    document.title = tieuDeCoDem(so, document.title);
    datSo(so);
    // Toast GIỮ cho cảnh báo mới, gỡ khi đã được xác nhận (ở đây hoặc bởi cán bộ khác).
    const ids = new Set(chua.map((d) => d.id));
    for (const [id, t] of toast) if (!ids.has(id)) { t.remove(); toast.delete(id); }
    const moi = chua.filter((d) => d.id > daThay);
    for (const d of moi.slice(0, 3)) {
      const t = tao('div', { lop: 'toast loi giu' }, tao('strong', { textContent: 'Cảnh báo an ninh' }), tao('p', { textContent: cauCanhBao(d, nhanMucSuKien) }),
        tao('div', { lop: 'hang' }, nut('Xác nhận', () => { void xacNhan([d.id]); }), nut('Ẩn', () => { t.remove(); toast.delete(d.id); })));
      document.querySelector('#toast')?.append(t);
      toast.set(d.id, t);
    }
    if (moi.length) { loa.textContent = `Cảnh báo an ninh mới: ${moi.map((d) => cauCanhBao(d, nhanMucSuKien)).join(' ')}`; if (docAm()) kiengBao(); }
    daThay = Math.max(daThay === Number.POSITIVE_INFINITY ? 0 : daThay, lonNhat(chua.map((d) => d.id)));
  };
  const kiem = async () => {
    if (!coTuyen) { await duPhong(); return; }
    try {
      const r = await ng.api<{ chua: DongCanhBao[]; soChua: number }>('an-ninh/canh-bao');
      if (daThay === Number.POSITIVE_INFINITY) daThay = Math.max(0, lonNhat(r.chua.map((d) => d.id)));
      ve(r.chua, r.soChua);
    } catch (e) {
      const ma = (e as LoiCo).ma ?? 0;
      if (ma === 404 || ma === 500 || ma === 503) { coTuyen = false; await duPhong(); }
    }
  };
  return {
    banner: tao('div', {}, banner, loa), kiem,
    khoiDong: () => { void kiem(); setInterval(() => { if (!document.hidden) void kiem(); }, 60_000); document.addEventListener('visibilitychange', () => { if (!document.hidden) void kiem(); }); },
    nutAm: () => {
      const c = tao('input', { type: 'checkbox', checked: docAm() });
      c.addEventListener('change', () => { ghiAm(c.checked); if (c.checked) kiengBao(); });
      return tao('label', { lop: 'chip' }, c, 'Âm báo khi có cảnh báo mới (máy này)');
    },
  };
};

// ---------------------------------------------------------------- ngưỡng

const NHAN_TRUONG: Record<keyof typeof MIEN_NGUONG, string> = {
  chan: '', 'khach-la': '', nghi: '', 'thong-tin': '', cuaSo: 'Cửa sổ đếm (phút)', lamMoi: 'Chờ giữa hai lần báo (phút)', tang: 'Báo lại sớm khi tăng (%)',
};
export const veNguongSec3 = (ng: NguCanhChan, n: NguongAnNinh, sauLuu: () => Promise<void>): HTMLElement => {
  const truong = [...MUC_NGUONG].reverse().concat() as Array<keyof typeof MIEN_NGUONG>;
  const tatCa: Array<keyof typeof MIEN_NGUONG> = [...truong, 'cuaSo', 'lamMoi', 'tang'];
  const sua = ng.quyen.anNinhNguong;
  const luu = nut('Lưu ngưỡng', () => { void ghi(); }, 'chinh');
  const bao = tao('span', { lop: 'tam' }); bao.setAttribute('role', 'status');
  const o: Record<string, { i: HTMLInputElement; l: HTMLElement }> = {};
  const kiem = (): boolean => {
    let dung = true;
    for (const k of tatCa) {
      const x = loiTruongNguong(k, o[k].i.value);
      o[k].i.setAttribute('aria-invalid', x ? 'true' : 'false');
      o[k].l.textContent = x ?? '';
      if (x) dung = false;
    }
    luu.disabled = !dung;
    return dung;
  };
  const khung = tao('div', { lop: 'hang' });
  for (const k of tatCa) {
    const { min, max } = MIEN_NGUONG[k];
    const i = tao('input', { type: 'number', min: String(min), max: String(max), step: '1', value: String(n[k]), disabled: !sua, inputMode: 'numeric' });
    const l = tao('span', { lop: 'loi nho', id: `loi-ng-${k}` });
    i.setAttribute('aria-describedby', l.id);
    i.addEventListener('input', kiem);
    o[k] = { i, l };
    khung.append(tao('label', { lop: 'o-nguong' }, NHAN_TRUONG[k] || `${nhanMucSuKien(k)} (0 = tắt)`, i, l));
  }
  const tg = tao('input', { type: 'checkbox', checked: n.telegram, disabled: !sua });
  const ghi = async () => {
    if (!kiem()) return;
    try {
      await ng.api('an-ninh/nguong', 'PUT', { ...Object.fromEntries(tatCa.map((k) => [k, Number(o[k].i.value)])), telegram: tg.checked });
      bao.textContent = 'Đã lưu - thay đổi được ghi vào nhật ký kiểm toán (cũ -> mới).';
      await sauLuu();
    } catch (e) { bao.textContent = (e as Error).message; }
  };
  return tao('div', { lop: 'o' },
    tao('h3', { textContent: 'Ngưỡng cảnh báo' }),
    tao('p', { lop: 'tam', textContent: 'Số sự kiện mỗi mức trong cửa sổ phút. Vượt -> banner đỏ + toast giữ tới khi xác nhận + Telegram (nếu bật). Cùng một mức chỉ báo lại sau thời gian chờ, hoặc sớm hơn khi số tăng từ % đặt ở đây trở lên.' }),
    khung,
    tao('div', { lop: 'hang' }, tao('label', { lop: 'chip' }, tg, 'Gửi Telegram'), sua ? luu : tao('span', { lop: 'tam', textContent: 'Vai trò của bạn không đổi được ngưỡng.' }), bao),
  );
};

// ---------------------------------------------------------------- danh sách chặn

interface TrangChan { ds: DongChanIp[]; tong: number; soTrang: number; loc: LocChan }
interface AnhHuong { muc: string; loai: string; tbTrucTuyen: number; tb24h: number; soPhien: number; soThietBi: number }
const KHOA_NHAP = 'ban-do-3d.studio.nhapChan';

export const veChanIpSec3 = (ng: NguCanhChan, ipCuaBan: () => string | null, choPhep: () => string[], dongBoUrl = true): { phan: HTMLElement[]; dien: (ip: string) => void } => {
  // Bộ lọc nằm trên URL chỉ ở trang An ninh (trang khác dùng lại form có query riêng).
  const sp0 = new URLSearchParams(dongBoUrl ? location.search : '');
  let loc: LocChan = docLocChan(sp0);
  const chon = new Set<number>();
  const vung = tao('div');
  const bao = tao('p', { lop: 'tam' }); bao.setAttribute('role', 'status');
  const hangLoat = tao('div', { lop: 'hang hang-loat', hidden: true });
  const datUrl = () => {
    if (!dongBoUrl) return;
    const q = chuoiLocChan(loc);
    const u = new URL(location.href); u.search = q;
    history.replaceState(history.state, '', u);
  };
  const hoiXacNhan = (tieuDe: string, cau: string[], nhanNut: string, lam: (lyDo: string) => Promise<void>, canLyDo = true) => {
    ng.moHop(tieuDe, tao('div', {}, ...cau.map((c) => tao('p', { textContent: c })),
      canLyDo ? tao('label', {}, 'Lý do (bắt buộc, ghi vào nhật ký kiểm toán)', tao('input', { name: 'lyDo', required: true, minLength: 3, maxLength: 200 })) : ''),
    async (f) => { await lam(((f.elements.namedItem('lyDo') as HTMLInputElement | null)?.value ?? '').trim()); }, nhanNut);
  };
  const huy = (ma: number[]) => hoiXacNhan(`Hủy chặn ${ma.length} quy tắc`, [ma.map((m) => `CB-${m}`).join(', '), 'Người dùng từ các mục này vào lại được trong tối đa 5 giây.'], 'Gỡ chặn', async (lyDo) => {
    const r = await ng.api<{ ma: number[] }>('chan-ip/huy', 'POST', { ma, lyDo });
    bao.textContent = `Đã hủy ${r.ma.length} quy tắc.`; chon.clear(); await nap();
  });
  /** Gửi một thao tác có thể đòi xác nhận lần hai (428) - hỏi rồi gửi lại với `xacNhan: true`. */
  const guiCoXacNhan = async <T>(duong: string, pt: string, than: Record<string, unknown>, sauKhi: (r: T) => Promise<void>, nhap?: () => void): Promise<void> => {
    try { await sauKhi(await ng.api<T>(duong, pt, than)); } catch (e) {
      const l = e as LoiCo;
      if (l.ma === 428 && l.code === 'can-xac-nhan') {
        ng.moHop('Xác nhận lần hai', tao('div', {}, tao('p', { textContent: l.message }),
          tao('label', { lop: 'dong' }, tao('input', { type: 'checkbox', name: 'hieu', required: true }), 'Tôi đã kiểm tra ước tính ảnh hưởng và chịu trách nhiệm với thao tác này.')),
        async () => { await guiCoXacNhan(duong, pt, { ...than, xacNhan: true }, sauKhi, nhap); }, 'Chặn');
        return;
      }
      if (l.ma === 428 && l.code === 'phien-cu') {
        nhap?.();
        ng.moHop('Cần đăng nhập lại', tao('div', {}, tao('p', { textContent: l.message }),
          tao('p', { lop: 'tam', textContent: 'Bấm "Đăng nhập lại": Cloudflare Access đăng xuất phiên hiện tại, bạn đăng nhập lại (mã OTP email) rồi mở lại trang này - nội dung form chặn đã được giữ.' })),
        async () => { location.assign('/cdn-cgi/access/logout'); }, 'Đăng nhập lại');
        return;
      }
      bao.textContent = l.message;
    }
  };
  const giaHan = (d: DongChanIp, gio: number) => guiCoXacNhan(`chan-ip/${d.ma}`, 'PUT', { gio }, async () => { bao.textContent = `Đã gia hạn CB-${d.ma}.`; await nap(); });
  const nutSap = (k: SapChan, chu: string): HTMLElement => {
    const b = tao('button', { type: 'button', lop: 'sap', textContent: chu });
    b.addEventListener('click', () => { loc = { ...loc, sap: k, chieu: loc.sap === k && loc.chieu === 'desc' ? 'asc' : 'desc', trang: 1 }; void nap(); });
    const th = tao('th', { scope: 'col' }, b);
    th.setAttribute('aria-sort', loc.sap === k ? (loc.chieu === 'asc' ? 'ascending' : 'descending') : 'none');
    return th;
  };
  const veHangLoat = () => {
    hangLoat.hidden = !chon.size || !ng.quyen.anNinhChan;
    hangLoat.replaceChildren(tao('span', { textContent: `Đã chọn ${chon.size}` }), nut('Hủy chặn đã chọn', () => huy([...chon]), 'nguy'), nut('Bỏ chọn', () => { chon.clear(); void nap(); }));
  };
  const veBang = (t: TrangChan) => {
    const bay = Date.now();
    const tatCa = tao('input', { type: 'checkbox' }); coAria(tatCa, 'Chọn mọi dòng đang hiệu lực của trang');
    const conHieuLuc = t.ds.filter((d) => trangThaiDong(d, bay) === 'hieu-luc');
    tatCa.checked = conHieuLuc.length > 0 && conHieuLuc.every((d) => chon.has(d.ma));
    tatCa.addEventListener('change', () => { for (const d of conHieuLuc) if (tatCa.checked) chon.add(d.ma); else chon.delete(d.ma); void nap(); });
    const hang = t.ds.map((d) => {
      const tt = trangThaiDong(d, bay);
      const c = tao('input', { type: 'checkbox', checked: chon.has(d.ma), disabled: tt !== 'hieu-luc' });
      coAria(c, `Chọn CB-${d.ma}`);
      c.addEventListener('change', () => { if (c.checked) chon.add(d.ma); else chon.delete(d.ma); veHangLoat(); });
      const giaHanChon = tao('select', {}, tao('option', { value: '', textContent: 'Gia hạn...' }), ...HAN_NHANH.map((h) => tao('option', { value: String(h.gio), textContent: h.nhan })));
      coAria(giaHanChon, `Gia hạn CB-${d.ma} tính từ bây giờ`);
      giaHanChon.addEventListener('change', () => { if (giaHanChon.value !== '') void giaHan(d, Number(giaHanChon.value)); giaHanChon.value = ''; });
      const td = (...x: Array<Node | string>) => tao('td', {}, ...x);
      return tao('tr', {},
        td(ng.quyen.anNinhChan ? c : ''), td(`CB-${d.ma}`), td(d.cidr ?? `Quốc gia ${d.quocGia}`),
        td(`${NHAN_MAU[d.mau ?? ''] ?? '-'}${d.lyDo ? `: ${d.lyDo}` : ''}`),
        tao('td', { lop: 'so' }, String(d.soTuChoi ?? 0)),
        td(d.hetHan ? gioVn(d.hetHan) : 'Vĩnh viễn'),
        td(NHAN_TRANG_THAI_CHAN[tt], tt === 'da-huy' ? tao('div', { lop: 'tam', textContent: `${d.huyBoi ?? ''}: ${d.huyLyDo ?? ''}` }) : ''),
        td(d.boi, tao('div', { lop: 'tam', textContent: gioVn(d.taoLuc) })),
        td(ng.quyen.anNinhChan && tt !== 'da-huy' ? tao('span', { lop: 'hang' }, giaHanChon, tt === 'hieu-luc' ? nut('Hủy', () => huy([d.ma])) : '') : ''),
      );
    });
    const trang = tao('div', { lop: 'hang bang-trang' },
      tao('span', { lop: 'tam', textContent: `${t.tong} quy tắc - trang ${loc.trang} / ${t.soTrang}` }),
      nut('Trước', () => { loc = { ...loc, trang: Math.max(1, loc.trang - 1) }; void nap(); }),
      nut('Sau', () => { loc = { ...loc, trang: Math.min(t.soTrang, loc.trang + 1) }; void nap(); }));
    (trang.children[1] as HTMLButtonElement).disabled = loc.trang <= 1;
    (trang.children[2] as HTMLButtonElement).disabled = loc.trang >= t.soTrang;
    vung.replaceChildren(t.ds.length ? tao('div', { lop: 'cuon-bang' }, tao('table', {},
      tao('thead', {}, tao('tr', {}, tao('th', { scope: 'col' }, ng.quyen.anNinhChan ? tatCa : ''), nutSap('ma', 'Mã'), tao('th', { scope: 'col', textContent: 'IP / mạng / quốc gia' }),
        tao('th', { scope: 'col', textContent: 'Lý do' }), nutSap('tu-choi', 'Lượt bị từ chối'), nutSap('het-han', 'Hết hạn (giờ VN)'), tao('th', { scope: 'col', textContent: 'Trạng thái' }),
        nutSap('tao', 'Người chặn / lúc'), tao('th', { scope: 'col', textContent: 'Thao tác' }))),
      tao('tbody', {}, ...hang))) : tao('p', { lop: 'tam', textContent: 'Không có quy tắc nào khớp bộ lọc.' }), trang);
    veHangLoat();
  };
  const nap = async () => {
    datUrl();
    try {
      const r = await ng.api<TrangChan | DongChanIp[]>(`chan-ip?v=2&${chuoiLocChan({ ...loc })}`);
      // Worker cũ (trước SEC3) trả mảng - hiện nguyên, không phân trang.
      veBang(Array.isArray(r) ? { ds: r.map((d) => ({ ...d, soTuChoi: 0, huyLuc: null })) as DongChanIp[], tong: r.length, soTrang: 1, loc } : r);
    } catch (e) { vung.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };

  // Bộ lọc
  const oTim = coAria(tao('input', { type: 'search', placeholder: 'Tìm IP, mạng, quốc gia, lý do, người chặn, CB-n', value: loc.q, maxLength: 64 }), 'Tìm trong danh sách chặn');
  let hen = 0;
  oTim.addEventListener('input', () => { clearTimeout(hen); hen = window.setTimeout(() => { loc = { ...loc, q: oTim.value.trim(), trang: 1 }; void nap(); }, 300); });
  const chipNhom = <T extends string>(tat: readonly T[], nhanCua: Record<T, string>, dang: () => T[], dat: (x: T[]) => void) => tat.map((k) => {
    const c = tao('input', { type: 'checkbox', checked: dang().includes(k) });
    c.addEventListener('change', () => { const s = new Set(dang()); if (c.checked) s.add(k); else s.delete(k); dat(tat.filter((x) => s.has(x))); loc = { ...loc, trang: 1 }; void nap(); });
    return tao('label', { lop: 'chip' }, c, nhanCua[k]);
  });
  const boLoc = tao('div', { lop: 'hang' }, oTim,
    ...chipNhom(TRANG_THAI_CHAN, NHAN_TRANG_THAI_CHAN, () => loc.trangThai, (x) => { loc.trangThai = x; }),
    ...chipNhom(LOAI_CHAN, NHAN_LOAI_CHAN, () => loc.loai, (x) => { loc.loai = x; }));

  // Form chặn
  const oMuc = coAria(tao('input', { placeholder: '1.2.3.4 / 1.2.3.0/24 / 2001:db8::/48 / CN', maxLength: 64, autocomplete: 'off' }), 'IP, mạng hoặc quốc gia cần chặn');
  const loiMuc = tao('span', { lop: 'loi nho', id: 'loi-muc-chan' }); oMuc.setAttribute('aria-describedby', loiMuc.id);
  let gio = 24;
  const nutHan = HAN_NHANH.map((h) => {
    const b = tao('button', { type: 'button', lop: 'chip', textContent: h.nhan });
    b.setAttribute('aria-pressed', String(h.gio === gio));
    b.addEventListener('click', () => { gio = h.gio; for (const x of nutHan) x.setAttribute('aria-pressed', String(x === b)); kiemForm(); });
    return b;
  });
  const oMau = coAria(tao('select', {}, tao('option', { value: '', textContent: 'Mẫu lý do...' }), ...Object.entries(MAU_LY_DO).map(([k, v]) => tao('option', { value: k, textContent: v }))), 'Mẫu lý do chặn');
  const oLyDo = coAria(tao('input', { placeholder: 'Ghi chú (bắt buộc với mẫu "Khác")', maxLength: 200 }), 'Ghi chú lý do');
  const anhHuong = tao('p', { lop: 'tam' }); anhHuong.setAttribute('aria-live', 'polite');
  const nutChan = nut('Chặn', () => { void chan(); }, 'nguy');
  const kiemForm = (): boolean => {
    const s = oMuc.value.trim();
    let loi = '';
    if (s) {
      const m = docMucChan(s);
      if (laLoi(m)) loi = m.loi;
      else {
        const k = kiemChanNham(m, gio, { ipQuanTri: ipCuaBan(), choPhep: choPhep() });
        if (laLoi(k)) loi = k.loi; else if (k.xacNhan.length) loi = `Cần xác nhận lần hai: ${k.xacNhan.join(' ')}`;
      }
    }
    const cung = !!loi && !loi.startsWith('Cần xác nhận');
    loiMuc.textContent = loi; oMuc.setAttribute('aria-invalid', cung ? 'true' : 'false');
    const mauDung = oMau.value !== '' && (oMau.value !== 'khac' || oLyDo.value.trim().length >= 3);
    nutChan.disabled = !s || cung || !mauDung;
    return !nutChan.disabled;
  };
  let henAh = 0;
  const uocTinh = async () => {
    const m = docMucChan(oMuc.value);
    if (laLoi(m)) { anhHuong.textContent = ''; return; }
    try {
      const x = await ng.api<AnhHuong>(`chan-ip/xem?muc=${encodeURIComponent(oMuc.value.trim())}`);
      anhHuong.textContent = `Ước tính ảnh hưởng: ${x.tbTrucTuyen ?? 0} thiết bị đang chơi (15 phút), ${x.tb24h ?? 0} thiết bị trong 24 giờ, ${x.soThietBi} thiết bị / ${x.soPhien} phiên trong 90 ngày dùng ${m.quocGia ? 'quốc gia' : 'IP / mạng'} này.`;
    } catch (e) { anhHuong.textContent = (e as Error).message; }
  };
  for (const e of [oMuc, oLyDo]) e.addEventListener('input', () => { kiemForm(); clearTimeout(henAh); if (e === oMuc) henAh = window.setTimeout(() => { void uocTinh(); }, 400); });
  oMau.addEventListener('change', kiemForm);
  const giuNhap = () => { try { sessionStorage.setItem(KHOA_NHAP, JSON.stringify({ muc: oMuc.value, gio, mau: oMau.value, lyDo: oLyDo.value })); } catch { /* */ } };
  const chan = async () => {
    if (!kiemForm()) return;
    const than = { muc: oMuc.value.trim(), gio, mau: oMau.value, lyDo: oLyDo.value.trim() };
    await guiCoXacNhan<{ ma: number }>('chan-ip', 'POST', than, async (r) => {
      bao.textContent = `Đã chặn (mã CB-${r.ma}) - có hiệu lực trong tối đa 5 giây.`;
      oMuc.value = ''; oLyDo.value = ''; oMau.value = ''; anhHuong.textContent = '';
      try { sessionStorage.removeItem(KHOA_NHAP); } catch { /* */ }
      kiemForm(); await nap();
    }, giuNhap);
  };
  // Khôi phục bản nháp sau lượt đăng nhập lại Access.
  try {
    const n = JSON.parse(sessionStorage.getItem(KHOA_NHAP) ?? 'null') as { muc: string; gio: number; mau: string; lyDo: string } | null;
    if (n) { oMuc.value = n.muc; gio = n.gio; oMau.value = n.mau; oLyDo.value = n.lyDo; for (const x of nutHan) x.setAttribute('aria-pressed', String(x.textContent === HAN_NHANH.find((h) => h.gio === gio)?.nhan)); bao.textContent = 'Đã khôi phục form chặn - kiểm lại rồi bấm Chặn.'; void uocTinh(); }
  } catch { /* */ }
  kiemForm();
  void nap();
  const phan = [
    tao('h2', { textContent: 'Chặn IP / quốc gia' }),
    tao('p', { lop: 'tam', textContent: `Người chơi từ mục bị chặn thấy màn "Kết nối bị chặn" kèm mã CB-n (không thấy lý do). Một IP thường là NAT chung của cả trường / quán - xem ước tính ảnh hưởng trước. Không chặn được: dải riêng / loopback, IP của chính bạn, mục trong danh sách cho phép. Mạng rộng hơn /16 (IPv6 /48), cả quốc gia, vĩnh viễn: cần xác nhận lần hai + phiên đăng nhập trong 5 phút. Bảng ${CO_TRANG_CHAN} dòng / trang, bộ lọc giữ trên địa chỉ trang.` }),
    ng.quyen.anNinhChan ? tao('div', { lop: 'o' },
      tao('div', { lop: 'hang' }, nhan('Mục chặn', oMuc), tao('span', { lop: 'hang', role: 'group' }, ...nutHan)),
      loiMuc,
      tao('div', { lop: 'hang' }, oMau, oLyDo, nutChan),
      anhHuong) : tao('p', { lop: 'tam', textContent: 'Vai trò của bạn không chặn / gỡ chặn được.' }),
    boLoc, hangLoat, bao, vung,
  ];
  const dien = (ip: string) => { oMuc.value = ip; kiemForm(); void uocTinh(); oMuc.scrollIntoView({ block: 'center' }); oMuc.focus(); };
  return { phan, dien };
};

// ---------------------------------------------------------------- danh sách cho phép + kênh

export const veChoPhep = (ng: NguCanhChan, khiDoi: (ds: string[], ip: string | null) => void): HTMLElement => {
  const o = coAria(tao('textarea', { rows: 4, placeholder: 'Mỗi dòng một IP / CIDR (vd 203.0.113.10, 198.51.100.0/24) - # để ghi chú', disabled: !ng.quyen.anNinhChan }), 'Danh sách cho phép');
  const bao = tao('p', { lop: 'tam' }); bao.setAttribute('role', 'status');
  const ipBan = tao('span', { lop: 'tam' });
  const nap = async () => {
    try {
      const r = await ng.api<{ ds: string[]; ipCuaBan: string | null }>('an-ninh/cho-phep');
      o.value = r.ds.join('\n'); ipBan.textContent = r.ipCuaBan ? `IP của bạn: ${r.ipCuaBan}` : ''; khiDoi(r.ds, r.ipCuaBan);
    } catch { bao.textContent = 'Máy chủ chưa có danh sách cho phép (chờ cập nhật Worker / migration 0031).'; }
  };
  const luu = async () => {
    const ds = tachChoPhep(o.value);
    const r = docChoPhep(ds);
    if (laLoi(r)) { bao.textContent = r.loi; o.setAttribute('aria-invalid', 'true'); return; }
    o.setAttribute('aria-invalid', 'false');
    try { const x = await ng.api<{ ds: string[] }>('an-ninh/cho-phep', 'PUT', { ds: r.ds }); bao.textContent = `Đã lưu ${x.ds.length} mục - hiệu lực trong 5 giây.`; await nap(); } catch (e) { bao.textContent = (e as Error).message; }
  };
  void nap();
  return tao('div', { lop: 'o' },
    tao('h3', { textContent: 'Danh sách cho phép' }),
    tao('p', { lop: 'tam', textContent: 'IP / mạng ở đây KHÔNG BAO GIỜ bị chặn - kể cả chặn tự động theo tần suất (máy văn phòng, mạng của đội thử nghiệm). Không chặn được mục trùng danh sách này.' }),
    o, tao('div', { lop: 'hang' }, ng.quyen.anNinhChan ? nut('Lưu danh sách cho phép', () => { void luu(); }, 'chinh') : '', ipBan), bao);
};

export const veKetNoi = (ng: NguCanhChan, nutAm: HTMLElement): HTMLElement => {
  const vung = tao('div');
  const nap = async () => {
    try {
      const r = await ng.api<{ telegram: { cauHinh: boolean; bat: boolean }; waf: { cauHinh: boolean; trangThai: { luc: string; so: number; loi: string | null } | null } }>('an-ninh/ket-noi');
      const w = r.waf.trangThai;
      vung.replaceChildren(
        tao('p', {}, tao('strong', { textContent: 'Telegram: ' }), r.telegram.cauHinh ? (r.telegram.bat ? 'đã cấu hình, đang bật' : 'đã cấu hình, đang TẮT (công tắc ở Ngưỡng)') : 'chưa cấu hình (bí mật Worker TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID)',
          r.telegram.cauHinh && ng.quyen.anNinhNguong ? nut('Gửi tin thử', () => { void ng.api('an-ninh/ket-noi/thu-telegram', 'POST', {}).then(() => ng.thongBao('Đã gửi tin thử.'), (e: Error) => ng.thongBao(e.message, true)); }) : ''),
        tao('p', {}, tao('strong', { textContent: 'Đẩy luật lên WAF (tùy chọn): ' }),
          r.waf.cauHinh ? (w ? `lần cuối ${gioVn(w.luc)} - ${w.so} mục${w.loi ? ` - LỖI: ${w.loi}` : ''}` : 'đã cấu hình, chưa đẩy lần nào') : 'chưa cấu hình (token phạm vi hẹp - xem hướng dẫn)',
          r.waf.cauHinh && ng.quyen.anNinhChan ? nut('Đồng bộ ngay', () => { void ng.api('an-ninh/ket-noi/dong-bo-waf', 'POST', {}).then(() => { ng.thongBao('Đã đẩy danh sách lên WAF.'); void nap(); }, (e: Error) => ng.thongBao(e.message, true)); }) : ''),
      );
    } catch { vung.replaceChildren(tao('p', { lop: 'tam', textContent: 'Máy chủ chưa có tuyến kênh cảnh báo (chờ cập nhật Worker).' })); }
  };
  void nap();
  return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Kênh cảnh báo' }), vung, nutAm);
};
