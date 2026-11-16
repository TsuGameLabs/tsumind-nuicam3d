/**
 * Phase SEC4 (16/11/2026): phần studio của AN NINH HOÀN THIỆN (= AN4 + MON-02 / MON-06 / DAT-04).
 *  - `moChiTiet`: hộp xem chi tiết một dòng (sự kiện / kiểm toán) - chỉ đọc, JSON đầy đủ đã định dạng.
 *  - `xuatCoCanhBao`: xuất CSV / PNG sau khi người xem xác nhận cảnh báo DỮ LIỆU CÁ NHÂN (IP, mã thiết bị, email - NĐ 13/2023).
 *  - `veSanSang`: bảng tỷ lệ sẵn sàng 24 giờ / 7 / 30 ngày + dải 96 mẫu gần nhất từng mục tiêu (`an-ninh/san-sang`).
 *  - `veXacMinh`: nút xác minh chuỗi niêm phong kiểm toán (+ đối chiếu bản sao R2) và kết quả.
 * Không thư viện; mọi hộp tự gỡ khỏi DOM khi đóng (tab studio mở nhiều giờ không tích phần tử).
 */
import { NHAN_LOI_NIEM, type KetQuaXacMinh, type LoiNiem } from '../loi/niem-phong';
import { NHAN_MUC_TIEU, type MauSanSang, type TomTatMucTieu } from '../loi/san-sang';
import { nut, tao } from './dom';

type GoiApi = <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;

const hopMo = (tieuDe: string, than: HTMLElement, chan: HTMLElement[] = []): HTMLDialogElement => {
  const h = tao('dialog', { lop: 'hop-sec4' });
  h.setAttribute('aria-label', tieuDe);
  const dong = nut('Đóng', () => h.close());
  h.append(tao('h3', { textContent: tieuDe }), than, tao('div', { lop: 'hang cuoi' }, ...chan, dong));
  h.addEventListener('close', () => h.remove());
  document.body.append(h);
  h.showModal();
  dong.focus();
  return h;
};

const dinhJson = (s: string | null): string => {
  if (!s) return '';
  try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
};

/** Chi tiết một dòng: cặp nhãn - giá trị + các khối JSON (định dạng lại, chỉ đọc). */
export const moChiTiet = (tieuDe: string, cap: Array<[string, string]>, khoi: Array<[string, string | null]> = []): void => {
  const dl = tao('dl', { lop: 'chi-tiet' });
  for (const [k, v] of cap) dl.append(tao('dt', { textContent: k }), tao('dd', { textContent: v || '-' }));
  hopMo(tieuDe, tao('div', {}, dl, ...khoi.filter(([, v]) => v).map(([k, v]) => tao('div', {}, tao('h4', { textContent: k }), tao('pre', { lop: 'json', textContent: dinhJson(v) })))));
};

/** Tải một Blob về máy (thu hồi URL sau 1 s). */
export const taiBlob = (ten: string, b: Blob): void => {
  const a = tao('a', { href: URL.createObjectURL(b), download: ten });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/** Tên tệp `<gốc>-YYYYMMDD-HHMM.<đuôi>` theo giờ VN. */
export const tenTep = (goc: string, duoi: string, bayGio = Date.now()): string => {
  const s = new Date(bayGio + 7 * 3_600_000).toISOString();
  return `${goc}-${s.slice(0, 10).replace(/-/g, '')}-${s.slice(11, 16).replace(':', '')}.${duoi}`;
};

/** Xác nhận rồi mới xuất: tệp ra khỏi studio = ra khỏi kiểm soát truy cập + kiểm toán. */
export const xuatCoCanhBao = (moTa: string, coCaNhan: boolean, lam: () => void | Promise<void>): void => {
  const loi = tao('p', { lop: 'loi', role: 'alert' } as Partial<HTMLParagraphElement>);
  const dongY = nut('Tôi hiểu - tải về', () => { void (async () => { try { await lam(); h.close(); } catch (e) { loi.textContent = (e as Error).message; } })(); }, 'chinh');
  const h = hopMo('Xuất dữ liệu ra tệp', tao('div', {},
    tao('p', { textContent: moTa }),
    coCaNhan
      ? tao('p', { lop: 'canh-bao vang', textContent: 'Tệp có DỮ LIỆU CÁ NHÂN (địa chỉ IP, mã thiết bị, email cán bộ). Chỉ lưu trên máy được bảo vệ, không gửi qua kênh công khai, xóa khi hết việc (NĐ 13/2023). Tệp ra khỏi studio không còn kiểm soát truy cập.' })
      : tao('p', { lop: 'tam', textContent: 'Tệp không có IP (vai trò của bạn không xem được IP) nhưng vẫn có thể có mã thiết bị / email cán bộ - giữ kín.' }),
    loi), [dongY]);
};

// ---------------------------------------------------------------- sẵn sàng (MON-06)

const NHAN_TT: Record<MauSanSang['tt'], string> = { tot: 'Tốt', cham: 'Chậm', hong: 'Hỏng' };
const pt = (v: number | null) => (v === null ? '-' : `${v.toFixed(v === 100 ? 0 : 2)} %`);

export const veSanSang = (api: GoiApi): HTMLElement => {
  const vung = tao('div', { lop: 'san-sang' });
  vung.setAttribute('aria-busy', 'true');
  const nap = async () => {
    vung.setAttribute('aria-busy', 'true');
    try {
      const r = await api<{ tomTat: TomTatMucTieu[]; gan: Array<{ muc: string; mau: MauSanSang[] }> }>('an-ninh/san-sang');
      const bangTt = tao('table', { lop: 'bang' },
        tao('thead', {}, tao('tr', {}, ...['Mục tiêu', '24 giờ', '7 ngày', '30 ngày', 'Thiếu mẫu 24 giờ', 'Trung bình 24 giờ', 'Lần cuối (UTC)'].map((t) => tao('th', { textContent: t })))),
        tao('tbody', {}, ...r.tomTat.map((t) => tao('tr', {},
          tao('td', { textContent: NHAN_MUC_TIEU[t.muc] }), tao('td', { textContent: pt(t.tyLe.gio24) }), tao('td', { textContent: pt(t.tyLe.ngay7) }), tao('td', { textContent: pt(t.tyLe.ngay30) }),
          tao('td', { textContent: String(t.thieu24), lop: t.thieu24 > 8 ? 'nhan vang' : '' }),
          tao('td', { textContent: t.msTb24 === null ? '-' : `${t.msTb24} ms` }),
          tao('td', {}, t.cuoi ? tao('span', { lop: `nhan ${t.cuoi.tt === 'hong' ? 'do' : t.cuoi.tt === 'cham' ? 'vang' : ''}`, textContent: `${NHAN_TT[t.cuoi.tt]}${t.cuoi.ma ? ` (${t.cuoi.ma})` : ''}` }) : '-', t.cuoi ? ` ${t.cuoi.luc}` : '')))));
      // Dải mẫu: mỗi ô một lần kiểm (cũ -> mới), có chữ thay thế + ký hiệu (không chỉ màu).
      const dai = r.gan.map((g) => {
        const o = tao('div', { lop: 'dai-mau', role: 'img' });
        const hong = g.mau.filter((x) => x.tt === 'hong').length;
        o.setAttribute('aria-label', `${NHAN_MUC_TIEU[g.muc as keyof typeof NHAN_MUC_TIEU] ?? g.muc}: ${g.mau.length} lần kiểm gần nhất, ${hong} lần hỏng`);
        for (const x of g.mau.slice().reverse()) {
          const c = tao('span', { lop: `o-mau ${x.tt}`, textContent: x.tt === 'hong' ? '×' : x.tt === 'cham' ? '!' : '' });
          c.title = `${x.luc} UTC - ${NHAN_TT[x.tt]}${x.ma ? ` (${x.ma})` : ''}, ${x.ms} ms`;
          o.append(c);
        }
        return tao('div', { lop: 'dai' }, tao('span', { lop: 'tam', textContent: NHAN_MUC_TIEU[g.muc as keyof typeof NHAN_MUC_TIEU] ?? g.muc }), o);
      });
      vung.replaceChildren(bangTt, ...dai);
    } catch (e) { vung.replaceChildren(tao('p', { lop: 'loi' }, `${(e as Error).message} `, nut('Thử lại', () => { void nap(); }))); } finally { vung.setAttribute('aria-busy', 'false'); }
  };
  void nap();
  return tao('div', {},
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Sẵn sàng' }), nut('Tải lại', () => { void nap(); })),
    tao('p', { lop: 'tam', textContent: 'Máy chủ tự kiểm mỗi 30 phút: trang trò chơi, API (qua Pages Function -> Worker -> CSDL) và phòng nhiều người. Hỏng 2 lần liền -> cảnh báo đỏ + Telegram; chạy lại -> báo phục hồi. "Thiếu mẫu" nhiều = chính bộ hẹn giờ của máy chủ không chạy - xem sổ tay ứng phó sự cố.' }),
    vung);
};

// ---------------------------------------------------------------- xác minh chuỗi niêm phong (MON-02)

type KqXm = KetQuaXacMinh & { gioiHan: boolean; banSao: number | null };
export const veXacMinh = (api: GoiApi): HTMLElement => {
  const kq = tao('div', { role: 'status' } as Partial<HTMLDivElement>);
  const chay = async (r2: boolean) => {
    kq.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang băm lại toàn bộ chuỗi...' }));
    try {
      const r = await api<KqXm>(`kiem-toan/xac-minh${r2 ? '?r2=1' : ''}`);
      const tom = `${r.soNiem} niêm, ${r.soDongDaNiem} dòng đã băm lại${r.hetHan ? `, ${r.hetHan} niêm đã hết hạn 365 ngày (bỏ qua)` : ''}, ${r.chuaNiem} dòng chờ niêm (cron 30 phút)${r.banSao !== null ? `, ${r.banSao} bản sao R2 khớp` : ''}${r.gioiHan ? ' - CHỈ xác minh 15 000 dòng đầu (giới hạn một lượt)' : ''}.`;
      kq.replaceChildren(
        tao('p', { lop: `canh-bao ${r.nguyenVen ? 'xanh' : 'do'}`, textContent: r.nguyenVen ? `Nguyên vẹn: ${tom}` : `MẤT TOÀN VẸN: ${tom}` }),
        r.loi.length ? tao('ul', {}, ...r.loi.map((l) => tao('li', { textContent: `Niêm tới #${l.denId}: ${NHAN_LOI_NIEM[l.loai as LoiNiem] ?? l.loai}` }))) : '',
        r.dauChuoi ? tao('p', { lop: 'tam' }, 'Đầu chuỗi (ghi vào sổ tay làm mốc ngoài): ', tao('code', { textContent: `#${r.dauChuoi.denId} ${r.dauChuoi.bam}` }), ` - ${r.dauChuoi.luc} UTC`) : tao('p', { lop: 'tam', textContent: 'Chưa có niêm nào (cron niêm mỗi 30 phút khi có dòng mới).' }),
      );
    } catch (e) { kq.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  return tao('div', { lop: 'xac-minh' },
    tao('div', { lop: 'hang' },
      nut('Xác minh toàn vẹn', () => { void chay(false); }, 'chinh', 'Băm lại mọi dòng kiểm toán đã niêm và so với chuỗi'),
      nut('Xác minh + đối chiếu bản sao R2', () => { void chay(true); }, '', 'Thêm: so 20 niêm mới nhất với bản sao WORM ở R2')),
    kq);
};
