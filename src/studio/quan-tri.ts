/**
 * TRANG QUẢN TRỊ CỦA STUDIO (đợt 4, Phase C3) - thay cho trang quản trị bản đồ của hệ thống nguồn cũ. Gọi `/api/studio/*` (Pages
 * Function của studio -> Worker `ban-do-3d-api`, kiểm JWT Cloudflare Access + vai trò). Mọi dữ liệu đặt bằng `textContent`, không
 * `innerHTML` - nội dung là do người nhập.
 */
import { docNhanSu, nhanVaiTro, quyenCua, vietNhanSu, type NhanSu, type Quyen, type VaiTro } from '../loi/studio-quyen';
import { noiVao } from '../loi/mang';
import { nhanLoaiSuKien, nhanMucSuKien, tomTatChiTiet, type MucSuKien } from '../loi/su-kien-an-ninh';
import {
  chuCanhBao, chuoiCotTro, MUC_AN_NINH, NGUON_AN_NINH, NHAN_NGUON_AN_NINH, nhanLoaiTheoNguon,
  type CanhBao, type CotGio, type NguongAnNinh, type NguonAnNinh, type TaiKhoan,
} from '../loi/an-ninh';
import { BO_LOC, CO_TRANG, NHAN_BO_LOC, NHAN_CHON, soTrang, taoCsv, thamSoLoc, thoiLuong, TRAN_XUAT, type BoLoc, type KhoaChon, type LocNguoiChoi } from '../loi/nguoi-choi';
import { NHAN_DEVTOOLS, TEN_LOP, type CheDoDevtools } from '../loi/bao-ve';
import { CHAN_MAC_DINH, NHAN_BAC, nhanThoiHan, type CauHinhChan } from '../loi/ma-thiet-bi';
import { nhanCheDo } from '../loi/bao-cao-csp';
import { chuanHoaMa, docCauHinhBaoMat, dongThuyVan, NHAN_TRANG, TRANG_BAO_MAT, type CauHinhBaoMat, type TrangBaoMat } from '../loi/thuy-van';
import { veThuyVan } from '../giao-dien/thuy-van';
import { NEN_TANG, TEN_NEN_TANG, type NenTang } from '../loi/dang-ky';
import { apChuDeDaLuu, ganNutChuDe } from '../chung/chu-de';
import { ghiStudio } from '../chung/studio-ghi';
import { CON_QT, duongCua, khopDuong, NHOM_QT, tieuDeQt, timThe, tuHashCu, type TheQt } from '../loi/dinh-tuyen-studio';
import { bangChuan, type TuyChonBang } from './bang';
import { dongBangTrucTiep, veBangTrucTiep } from './an-ninh-truc-tiep';
import { moChiTiet, tenTep, veSanSang, veXacMinh, xuatCoCanhBao } from './an-ninh-sec4';
import { gioVn } from './bieu-do-cot';
import { taoQuanLyCanhBao, veChanIpSec3, veChoPhep, veKetNoi, veNguongSec3, type NguCanhChan, type QuanLyCanhBao } from './an-ninh-chan';
import { dungFormDong, type VeDacBiet } from './form-dong';
import { veTrangDanhMuc, veTrangLuocDo, type DuLieuLuocDo, type PhuThuocLd } from './luoc-do-trang';
import { veTrangDichVu, veTrangNhanSu, type PhuThuocDv } from './dich-vu-trang';
import { veTrangTaiSan, type PhuThuocTs } from './tai-san-trang';
import { veTrangNd, type PhuThuocNd } from './npc-trang';
import { nhanDanhMuc, type LoaiTaiNguyen } from '../loi/luoc-do-form';

/** SEC4: thời điểm ISO -> 'dd/mm hh:mm' giờ VN (chip mốc biểu đồ). */
const gioVnNgan = (iso: string): string => gioVn(Date.parse(iso) / 1000);

// X1: chủ đề Sáng / Tối đã nhớ - đặt TRƯỚC khi dựng giao diện (giảm nháy màu).
apChuDeDaLuu();
const nutChuDe = document.querySelector<HTMLButtonElement>('#nut-chu-de');
if (nutChuDe) ganNutChuDe(nutChuDe);

declare const __PHIEN_BAN__: string;
const hoi = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null>): HTMLElementTagNameMap[K] => {
  const { lop, ...thuocTinh } = o;
  const e = Object.assign(document.createElement(the), thuocTinh);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null) e.append(c);
  return e;
};

interface PhanHoi<T> { status: 'success' | 'error'; data?: T; message?: string; code?: string }
class LoiApi extends Error { constructor(public ma: number, tb: string, public code?: string) { super(tb); } }
const api = async <T>(duong: string, phuongThuc = 'GET', than?: unknown): Promise<T> => {
  const tt = than === undefined ? undefined : JSON.stringify(than);
  const r = phuongThuc === 'GET' ? await fetch(`/api/studio/${duong}`, { credentials: 'same-origin' }) : await ghiStudio(`/api/studio/${duong}`, phuongThuc, tt);
  let b: PhanHoi<T> | null = null;
  try { b = await r.json(); } catch { /* trang lỗi của Access / Pages */ }
  if (!r.ok || !b || b.status !== 'success') throw new LoiApi(r.status, b?.message ?? `Máy chủ trả lỗi ${r.status}.`, b?.code);
  return b.data as T;
};

interface Toi { email: string; vaiTro: VaiTro[]; chuSoHuu: boolean }
let toi: Toi;
let quyen: Quyen;

// ST7: nhãn loại địa danh / kiểu công trình + form lấy từ LƯỢC ĐỒ & DANH MỤC (D1, trang `/luoc-do`) - không còn dropdown cứng.
let luocDo: DuLieuLuocDo | null = null;
const napLuocDo = async (): Promise<DuLieuLuocDo> => (luocDo = await api<DuLieuLuocDo>('luoc-do'));
const nhanBo = (bo: string): Record<string, string> => nhanDanhMuc(luocDo?.danhMuc.find((b) => b.ma === bo));
const nhanVaiTroDs = (ds: readonly string[]) => ds.map((v) => nhanVaiTro[v as VaiTro] ?? v).join(', ');

// ---------------------------------------------------------------- hộp thoại dùng chung
const hop = hoi<HTMLDialogElement>('#hop');
const moHop = (tieuDe: string, than: HTMLElement, luu: (form: HTMLFormElement) => Promise<void>, nhanLuu = 'Lưu'): void => {
  hoi('#hop-tieu-de').textContent = tieuDe;
  hoi('#hop-than').replaceChildren(than);
  hoi('#hop-loi').textContent = '';
  const nut = hoi<HTMLButtonElement>('#hop-luu');
  nut.textContent = nhanLuu; nut.disabled = false;
  nut.className = /^(Xóa|Gỡ|Khóa|Chặn|Bác)/.test(nhanLuu) ? 'nguy' : 'chinh';
  const form = hoi<HTMLFormElement>('#hop-form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    nut.disabled = true;
    try { await luu(form); hop.close(); thongBao(nhanLuu === 'Lưu' ? 'Đã lưu.' : `${nhanLuu}: xong.`); } catch (er) { hoi('#hop-loi').textContent = (er as Error).message; } finally { nut.disabled = false; }
  };
  hop.showModal();
  (than.querySelector('input, select, textarea') as HTMLElement | null)?.focus();
};
hoi('#hop-huy').addEventListener('click', () => hop.close());

const o = (nhan: string, ten: string, gt: unknown, them: Partial<HTMLInputElement> = {}) =>
  tao('label', {}, nhan, tao('input', { name: ten, value: gt === null || gt === undefined ? '' : String(gt), ...them }));
const chon = (nhan: string, ten: string, gt: string, ds: Record<string, string>) => {
  const s = tao('select', { name: ten });
  for (const [k, v] of Object.entries(ds)) s.append(tao('option', { value: k, textContent: v, selected: k === gt }));
  return tao('label', {}, nhan, s);
};
const tich = (nhan: string, ten: string, gt: boolean) => tao('label', { lop: 'dong' }, tao('input', { type: 'checkbox', name: ten, checked: gt }), nhan);
const vung = (nhan: string, ten: string, gt: string | null, dong = 3) => tao('label', {}, nhan, tao('textarea', { name: ten, rows: dong, value: gt ?? '' }));
const gtForm = (f: HTMLFormElement, ten: string): string => ((f.elements.namedItem(ten) as HTMLInputElement | null)?.value ?? '').trim();
const tichForm = (f: HTMLFormElement, ten: string): boolean => Boolean((f.elements.namedItem(ten) as HTMLInputElement | null)?.checked);
const rongLaNull = (s: string): string | null => (s ? s : null);

// X2: bảng chuẩn dùng chung (`./bang.ts`): sắp xếp theo cột, lọc khi dài, phân trang.
const bang = (cot: string[], dong: Array<Array<Node | string>>, tc?: TuyChonBang): HTMLElement => bangChuan(cot, dong, tc);
const nut = (nhan: string, bam: () => void, lop = '', title = '') => { const b = tao('button', { type: 'button', textContent: nhan, lop }); if (title) b.title = title; b.addEventListener('click', bam); return b; };
const xacNhan = (cau: string, lam: () => Promise<void>, nhanLuu = 'Xác nhận') => moHop('Xác nhận', tao('p', { textContent: cau }), async () => { await lam(); }, nhanLuu);
/** X2: thông báo nổi góc dưới (tự tắt 4 s; lỗi giữ 8 s). */
const thongBao = (chu: string, loi = false): void => {
  const t = tao('div', { lop: `toast${loi ? ' loi' : ''}`, textContent: chu });
  hoi('#toast').append(t);
  setTimeout(() => t.remove(), loi ? 8000 : 4000);
};
/** X2: hàng thẻ KPI (số lớn + nhãn) đầu mỗi khu vực. */
const kpi = (ds: Array<[nhan: string, gt: number | string, mau?: 'xanh' | 'do' | 'vang']>): HTMLElement =>
  tao('div', { lop: 'kpi' }, ...ds.map(([nhan, gt, mau]) => tao('div', { lop: `the-kpi${mau ? ` ${mau}` : ''}` }, tao('strong', { textContent: String(gt) }), tao('span', { textContent: nhan }))));
const coTheSua = () => quyen.sua;

// ---------------------------------------------------------------- Địa danh
interface DiaDanh { ma: string; ten: string; loai: string; viDo: number; kinhDo: number; moTa: string | null; lienKet: string | null; hienThi: number; thuTu: number; anh?: string | null; nhan?: string[]; thuocTinh?: Record<string, unknown> }
/** ST7: điều khiển riêng của trường kiểu 'dac-biet' (ảnh / logo tải R2, nhãn, nhân sự). */
const DAC_BIET: Record<string, VeDacBiet> = {
  anh: (t, gt, doi) => oTepAnh(t.nhan, typeof gt === 'string' ? gt : null, doi, 1280),
  logo: (t, gt, doi) => oTepAnh(t.nhan, typeof gt === 'string' ? gt : null, doi, 512),
  nhan: (t, gt, doi) => { const i = tao('input', { value: Array.isArray(gt) ? gt.join(', ') : '', maxLength: 400 }); i.addEventListener('input', () => doi(i.value.split(',').map((x) => x.trim()).filter(Boolean))); return tao('label', {}, t.nhan, i); },
  nhanSu: (t, gt, doi) => { const a = tao('textarea', { rows: 4, value: vietNhanSu(Array.isArray(gt) ? gt as NhanSu[] : []) }); a.addEventListener('input', () => doi(docNhanSu(a.value))); return tao('label', {}, t.nhan, a); },
};
/** Mở hộp thoại form ĐỘNG theo lược đồ hiện hành của `loai`; `gui` nhận bản ghi đầy đủ (lõi + thuocTinh). */
const moFormDong = (tieuDe: string, loai: Extract<LoaiTaiNguyen, 'dia-danh' | 'don-vi'>, goc: Record<string, unknown> | null, gui: (v: Record<string, unknown>) => Promise<unknown>, dau: HTMLElement | null = null): void => {
  const du = luocDo!;
  const f = dungFormDong(du.luocDo.find((x) => x.loai === loai)!.ld, du.danhMuc, goc ?? {}, { laMoi: !goc, dacBiet: DAC_BIET, tienTo: `qt-${loai}` });
  moHop(tieuDe, tao('div', {}, dau, f.el), async () => { const l = f.kiem(); if (l) throw new Error(l); await gui(f.lay()); await veLai(); });
};
const veDiaDanh = async (khung: HTMLElement) => {
  const [ds] = await Promise.all([api<DiaDanh[]>('dia-danh'), napLuocDo()]);
  const sua = coTheSua();
  const nhanLoai = nhanBo('loai-dia-danh');
  khung.append(
    kpi([['Địa danh', ds.length], ['Đang hiện', ds.filter((d) => d.hienThi).length, 'xanh'], ['Đang ẩn', ds.filter((d) => !d.hienThi).length]]),
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `Địa danh (${ds.length})` }), sua ? nut('Thêm địa danh', () => moFormDong('Thêm địa danh', 'dia-danh', null, (v) => api('dia-danh', 'POST', v))) : null),
    bang(['Tên', 'Loại', 'Tọa độ', 'Hiện', ''], ds.map((d) => [
      d.ten, nhanLoai[d.loai] ?? d.loai, `${d.viDo.toFixed(5)}, ${d.kinhDo.toFixed(5)}`,
      tao('span', { lop: `nhan ${d.hienThi ? 'xanh' : ''}`, textContent: d.hienThi ? 'Hiện' : 'Ẩn' }),
      sua ? tao('div', { lop: 'hang' },
        nut('Sửa', () => moFormDong(`Sửa: ${d.ten}`, 'dia-danh', d as unknown as Record<string, unknown>, (v) => api(`dia-danh/${encodeURIComponent(d.ma)}`, 'PUT', v))),
        nut('Xóa', () => xacNhan(`Xóa địa danh "${d.ten}"? Trò chơi sẽ không còn hiện điểm này.`, async () => { await api(`dia-danh/${encodeURIComponent(d.ma)}`, 'DELETE', {}); await veLai(); }, 'Xóa'), 'nguy'),
      ) : '',
    ])),
  );
};

// ---------------------------------------------------------------- Đơn vị
interface DonVi { ma: string; ten: string; loai: string | null; kieu: string | null; diaChi: string | null; gioLamViec: string | null; viDo: number; kinhDo: number; moTa: string | null; sdt: string | null; hienThi: number; thuTu: number; tenCong?: string | null; logo?: string | null; nhanSu: NhanSu[] }
/**
 * Đợt 9 Q8 (Y8): LOGO trên biển cổng - chọn ảnh, thu về WebP cạnh dài <= `canh` px ngay trong trình duyệt (ảnh điện thoại vài MB
 * thành ~20-60 kB), gửi `/api/studio/tep` (máy chủ kiểm byte đầu, lưu R2), báo khóa trả về qua `doi`. ST7: dùng chung cho ảnh địa danh.
 */
const oTepAnh = (nhan: string, khoa: string | null, doi: (k: string | null) => void, canh: number) => {
  const xem = tao('img', { alt: nhan, width: 64, height: 64, hidden: !khoa, src: khoa ? `/api/tep/${khoa}` : '' } as Partial<HTMLImageElement>);
  const bao = tao('span', { lop: 'tam' });
  const tep = tao('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
  tep.addEventListener('change', async () => {
    const f = tep.files?.[0];
    if (!f) return;
    bao.textContent = 'Đang tải...';
    try {
      const anh = await createImageBitmap(f);
      const k = Math.min(1, canh / Math.max(anh.width, anh.height));
      const cv = tao('canvas', { width: Math.round(anh.width * k), height: Math.round(anh.height * k) });
      cv.getContext('2d')!.drawImage(anh, 0, 0, cv.width, cv.height);
      const duLieu = cv.toDataURL('image/webp', 0.86).split(',')[1];
      const r = await api<{ khoa: string }>('tep', 'POST', { loai: 'image/webp', duLieu });
      doi(r.khoa); xem.src = `/api/tep/${r.khoa}`; xem.hidden = false; bao.textContent = 'Đã tải ảnh.';
    } catch (e) { bao.textContent = `Không tải được: ${(e as Error).message}`; }
  });
  const bo = nut('Bỏ ảnh', () => { doi(null); xem.hidden = true; bao.textContent = ''; });
  return tao('label', {}, nhan, tao('div', { lop: 'hang' }, xem, tep, bo, bao));
};
const CANH_BAO_DON_VI = 'Số điện thoại và nhân sự nhập ở đây HIỆN CÔNG KHAI trong trò chơi khi đơn vị đang hiện. Chỉ nhập số của cơ quan và người đã đồng ý công khai.';
const veDonVi = async (khung: HTMLElement) => {
  const [ds] = await Promise.all([api<DonVi[]>('don-vi'), napLuocDo()]);
  const sua = coTheSua();
  const nhanKieu = nhanBo('kieu-cong-trinh');
  khung.append(
    kpi([['Cơ quan, đơn vị', ds.length], ['Đang hiện', ds.filter((d) => d.hienThi).length, 'xanh'], ['Nhân sự', ds.reduce((t, d) => t + d.nhanSu.length, 0)]]),
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `Cơ quan, đơn vị (${ds.length})` }), sua ? nut('Thêm đơn vị', () => moFormDong('Thêm đơn vị', 'don-vi', null, (v) => api('don-vi', 'POST', v), tao('p', { lop: 'canh-bao', textContent: CANH_BAO_DON_VI }))) : null),
    bang(['Tên', 'Kiểu', 'Địa chỉ', 'SĐT', 'Nhân sự', 'Hiện', ''], ds.map((d) => [
      d.ten, nhanKieu[d.kieu ?? ''] ?? d.kieu ?? '', d.diaChi ?? '', d.sdt ?? '', String(d.nhanSu.length),
      tao('span', { lop: `nhan ${d.hienThi ? 'xanh' : ''}`, textContent: d.hienThi ? 'Hiện' : 'Ẩn' }),
      sua ? tao('div', { lop: 'hang' },
        nut('Sửa', () => moFormDong(`Sửa: ${d.ten}`, 'don-vi', d as unknown as Record<string, unknown>, (v) => api(`don-vi/${encodeURIComponent(d.ma)}`, 'PUT', v), tao('p', { lop: 'canh-bao', textContent: CANH_BAO_DON_VI }))),
        nut('Xóa', () => xacNhan(`Xóa đơn vị "${d.ten}" cùng danh sách nhân sự?`, async () => { await api(`don-vi/${encodeURIComponent(d.ma)}`, 'DELETE', {}); await veLai(); }, 'Xóa'), 'nguy'),
      ) : '',
    ])),
  );
};

// ---------------------------------------------------------------- Nội dung trò chơi
const veNoiDung = async (khung: HTMLElement) => {
  const ch = await api<{ cskv: string[]; cauMau: string[] }>('cau-hinh');
  const sua = coTheSua();
  khung.append(tao('h2', { textContent: 'Nội dung trò chơi' }), tao('p', { lop: 'tam', textContent: 'Mỗi dòng một câu (tối đa 30 câu, mỗi câu 300 ký tự). Để trống = trò chơi dùng nội dung mặc định.' }));
  for (const [khoa, nhan, ds] of [['cskv', 'Câu nói của Cảnh sát khu vực', ch.cskv], ['cau_mau', 'Bảng câu mẫu (chat nhanh)', ch.cauMau]] as const) {
    const vb = tao('textarea', { rows: 6, value: ds.join('\n'), disabled: !sua });
    vb.setAttribute('aria-label', nhan);
    const kq = tao('p', { lop: 'tam', role: 'status' } as Partial<HTMLParagraphElement>);
    khung.append(tao('div', { lop: 'o' }, tao('h3', { textContent: nhan }), vb, sua ? tao('div', { lop: 'hang cuoi' }, kq, nut('Lưu', async () => {
      try { const r = await api<{ giaTri: string[] }>(`cau-hinh/${khoa}`, 'PUT', { giaTri: vb.value.split('\n') }); vb.value = r.giaTri.join('\n'); kq.textContent = `Đã lưu ${r.giaTri.length} câu.`; } catch (e) { kq.textContent = (e as Error).message; }
    }, 'chinh')) : null));
  }
};

// ---------------------------------------------------------------- Sao lưu (từ 17/10/2026 studio là nguồn DUY NHẤT - không còn đồng bộ từ hệ thống nguồn cũ)
const taiVe = (ten: string, noiDung: string, kieu = 'application/json') => {
  const a = tao('a', { href: URL.createObjectURL(new Blob([noiDung], { type: kieu })), download: ten });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
const veSaoLuu = async (khung: HTMLElement) => {
  const chonTep = tao('input', { type: 'file', accept: 'application/json,.json' });
  chonTep.setAttribute('aria-label', 'Tệp sao lưu dữ liệu trò chơi');
  const kq = tao('p', { lop: 'tam', role: 'status' } as Partial<HTMLParagraphElement>);
  khung.append(
    tao('h2', { textContent: 'Sao lưu dữ liệu trò chơi' }),
    await (async () => {
      // Đợt 9 Q18 (W7): bản sao lưu TỰ ĐỘNG mỗi ngày ở R2 (giữ 30 bản) - tải về / tạo ngay. Khôi phục: tải tệp rồi dùng ô "Khôi phục" bên dưới.
      let ds: Array<{ khoa: string; co: number; bam?: string | null; kiemLuc?: string | null; kiemBoi?: string | null; kiemKetQua?: string | null }> = [];
      try { ds = await api<typeof ds>('sao-luu'); } catch { /* chưa có quyền / chưa nối R2 */ }
      const ngay = (k: string) => k.replace(/^sao-luu\/|\.json$/g, '');
      return tao('div', { lop: 'o' }, tao('h3', { textContent: `Sao lưu tự động hằng ngày (${ds.length} bản, giữ 30)` }),
        tao('p', { lop: 'tam', textContent: 'SEC4: mỗi bản có mã băm SHA-256 lúc ghi. "Kiểm" = DIỄN TẬP KHÔI PHỤC không đụng dữ liệu thật: máy chủ đọc lại tệp từ R2, băm lại, phân tích và đếm từng phần (nên làm ít nhất mỗi quý - ghi vào nhật ký kiểm toán). Khôi phục thật cả CSDL: Time Travel của D1 (docs/HUONG_DAN_AN_NINH.md).' }),
        ds.length ? bang(['Bản', 'Cỡ', 'Mã băm', 'Kiểm gần nhất', ''], ds.map((x) => {
          const kt = (() => { try { return x.kiemKetQua ? JSON.parse(x.kiemKetQua) as { khop: boolean | null; loi: string[] } : null; } catch { return null; } })();
          const o = tao('span', { textContent: x.kiemLuc ? `${x.kiemLuc} UTC - ${kt?.loi.length ? `LỖI: ${kt.loi[0]}` : 'tốt'}${x.kiemBoi ? ` (${x.kiemBoi})` : ''}` : 'Chưa kiểm' });
          if (kt?.loi.length) o.className = 'loi';
          return [ngay(x.khoa), `${Math.round(x.co / 1024)} kB`, x.bam ? tao('code', { textContent: `${x.bam.slice(0, 12)}…`, title: x.bam }) : '-', o,
            tao('span', { lop: 'hang' }, nut('Kiểm', async () => {
              o.textContent = 'Đang kiểm...';
              try {
                const r = await api<{ khop: boolean | null; loi: string[]; dem: Record<string, number>; co: number }>(`sao-luu/${ngay(x.khoa)}/kiem`, 'POST', {});
                o.className = r.loi.length ? 'loi' : '';
                o.textContent = r.loi.length ? `LỖI: ${r.loi.join(' ')}` : `Tốt${r.khop === null ? ' (bản cũ chưa có mã băm)' : ', mã băm khớp'}: ${Object.entries(r.dem).map(([k, v]) => `${k} ${v}`).join(', ')}.`;
              } catch (e) { o.className = 'loi'; o.textContent = (e as Error).message; }
            }, '', 'Diễn tập khôi phục: đọc lại + băm lại + kiểm cấu trúc'),
            tao('a', { lop: 'nut', href: `/api/studio/sao-luu/${ngay(x.khoa)}`, textContent: 'Tải về', download: `sao-luu-${ngay(x.khoa)}.json` }))];
        })) : tao('p', { lop: 'tam', textContent: 'Chưa có bản nào (cron chạy mỗi 15 phút, tạo một bản mỗi ngày).' }),
        nut('Sao lưu ngay', async () => { await api('sao-luu', 'POST', {}); await veLai(); }),
        // Khôi phục GÓI THẾ GIỚI từ tệp sao lưu (khi D1 mất - bình thường dùng "Dùng lại bản này" ở mục Thế giới).
        (() => {
          const i = tao('input', { type: 'file', accept: 'application/json,.json' });
          i.setAttribute('aria-label', 'Tệp sao lưu hằng ngày');
          i.addEventListener('change', async () => {
            const f = i.files?.[0]; if (!f) return;
            let tho: { theGioi?: { patch?: unknown; so?: number; luc?: string } | null };
            try { tho = JSON.parse(await f.text()); } catch { window.alert('Tệp không phải JSON hợp lệ.'); return; }
            if (!tho.theGioi?.patch) { window.alert('Tệp không có gói thế giới (trường theGioi).'); return; }
            xacNhan(`Xuất bản lại gói thế giới #${tho.theGioi.so ?? '?'} (${tho.theGioi.luc ?? ''}) từ "${f.name}"?`, async () => { await api('the-gioi', 'POST', { patch: tho.theGioi!.patch, ghiChu: `Khôi phục từ sao lưu ${f.name}`, ghiDe: true }); await veLai(); }, 'Xuất bản lại');
          });
          return tao('label', {}, 'Xuất bản lại gói thế giới từ tệp sao lưu', i);
        })());
    })(),
    tao('p', { lop: 'tam', textContent: 'Studio là nơi DUY NHẤT sửa địa danh, đơn vị và câu nói của trò chơi (đã tách hẳn khỏi hệ thống điều hành ngày 17/10/2026). Nên tải một bản sao lưu trước mỗi đợt sửa lớn.' }),
    tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Tải bản sao lưu' }),
      tao('p', { lop: 'tam', textContent: 'Gồm mọi địa danh, đơn vị (cả dòng đang ẩn), nhân sự công khai, câu CSKV và câu mẫu. Gói thế giới có lịch sử riêng ở mục Thế giới.' }),
      nut('Tải tệp sao lưu (.json)', async () => {
        try {
          const d = await api<{ luc: string; diaDanh: unknown[]; donVi: unknown[] }>('xuat');
          taiVe(`sao-luu-studio-3d-${d.luc.slice(0, 10)}.json`, JSON.stringify(d, null, 1));
          kq.textContent = `Đã tải: ${d.diaDanh.length} địa danh, ${d.donVi.length} đơn vị.`;
        } catch (e) { kq.textContent = (e as Error).message; }
      }, 'chinh'),
    ),
    tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Khôi phục từ tệp sao lưu (thay TOÀN BỘ địa danh, đơn vị, câu nói)' }),
      tao('div', { lop: 'hang' }, chonTep, nut('Khôi phục', async () => {
        const f = chonTep.files?.[0];
        if (!f) { kq.textContent = 'Chọn tệp .json trước.'; return; }
        let tho: unknown;
        try { tho = JSON.parse(await f.text()); } catch { kq.textContent = 'Tệp không phải JSON hợp lệ.'; return; }
        xacNhan(`Thay toàn bộ dữ liệu trò chơi bằng tệp "${f.name}"? Nên tải một bản sao lưu hiện tại trước.`, async () => {
          const r = await api<{ diaDanh: number; donVi: number; cskv: number; cauMau: number }>('nhap', 'POST', tho);
          await veLai();
          hoi('#noi-dung').append(tao('p', { lop: 'tam', role: 'status', textContent: `Đã khôi phục ${r.diaDanh} địa danh, ${r.donVi} đơn vị, ${r.cskv} câu CSKV, ${r.cauMau} câu mẫu.` } as Partial<HTMLParagraphElement>));
        }, 'Khôi phục');
      }, 'nguy')),
    ),
    kq,
  );
};

// ---------------------------------------------------------------- Thế giới
const veTheGioi = async (khung: HTMLElement) => {
  const ds = await api<Array<{ bam: string; so?: number | null; luc: string; nguoi: string; ghiChu: string | null; moiNhat: number; co: number }>>('the-gioi');
  khung.append(
    tao('h2', { textContent: 'Gói thế giới (World Editor)' }),
    tao('p', { lop: 'tam', textContent: 'Soạn ở World Editor rồi bấm "Xuất bản" ở đó. Trò chơi đọc gói đang "Đang dùng" (bộ đệm tối đa 5 phút). Quay lại bản cũ = đánh dấu lại, không xóa gì.' }),
    tao('p', {}, tao('a', { lop: 'nut', href: '/studio.html', textContent: 'Mở World Editor' }), ' ', tao('a', { lop: 'nut', href: '/ranh-gioi.html', textContent: 'Ranh giới 7 ấp' })),
    bang(['#', 'Xuất bản lúc (UTC)', 'Người', 'Ghi chú', 'Cỡ', ''], ds.map((g) => [
      g.so ? String(g.so) : '', g.luc, g.nguoi, g.ghiChu ?? '', `${Math.round(g.co / 1024)} kB`,
      g.moiNhat ? tao('span', { lop: 'nhan xanh', textContent: 'Đang dùng' }) : nut('Dùng lại bản này', () => xacNhan(`Đưa trò chơi về gói xuất bản lúc ${g.luc}?`, async () => { await api(`the-gioi/${g.bam}/moi-nhat`, 'POST', {}); await veLai(); })),
    ])),
  );
};

// ---------------------------------------------------------------- Giám sát
const veGiamSat = async (khung: HTMLElement) => {
  const [tc, kn] = await Promise.all([
    api<Array<{ thietBi: string; ten: string | null; soLuot: number; soNguoi: number; lanCuoi: string; lyDo: string; khoaDen: string | null; lyDoKhoa: string | null }>>('to-cao'),
    api<Array<{ id: number; thietBi: string; ten: string | null; noiDung: string; luc: string; trangThai: string; khoaDen: string | null; lyDoKhoa: string | null }>>('khang-nghi'),
  ]);
  const khoa = (tb: string, ten: string | null) => moHop(`Khóa thiết bị: ${ten ?? tb}`, tao('div', {},
    o('Số giờ khóa (1 - 8760)', 'gio', 24, { inputMode: 'numeric', required: true }), o('Lý do (người chơi nhìn thấy)', 'lyDo', '', { required: true, maxLength: 300 }),
  ), async (f) => { await api(`thiet-bi/${encodeURIComponent(tb)}/khoa`, 'PUT', { gio: Number(gtForm(f, 'gio')), lyDo: gtForm(f, 'lyDo') }); await veLai(); }, 'Khóa');
  const moKhoa = (tb: string) => xacNhan('Mở khóa thiết bị này ngay?', async () => { await api(`thiet-bi/${encodeURIComponent(tb)}/khoa`, 'PUT', { gio: 0 }); await veLai(); }, 'Mở khóa');
  khung.append(
    kpi([['Thiết bị bị tố (30 ngày)', tc.length], ['Đang khóa', tc.filter((x) => x.khoaDen).length, 'do'], ['Kháng nghị chờ', kn.filter((x) => x.trangThai === 'cho').length, 'vang']]),
    tao('h2', { textContent: 'Tố cáo 30 ngày qua' }),
    bang(['Thiết bị', 'Lượt / người tố', 'Lý do', 'Gần nhất (UTC)', 'Trạng thái', ''], tc.map((x) => [
      x.ten ?? x.thietBi, `${x.soLuot} / ${x.soNguoi}`, x.lyDo, x.lanCuoi,
      x.khoaDen ? tao('span', { lop: 'nhan do', textContent: `Khóa tới ${x.khoaDen}` }) : 'Bình thường',
      x.khoaDen ? nut('Mở khóa', () => moKhoa(x.thietBi)) : nut('Khóa', () => khoa(x.thietBi, x.ten), 'nguy'),
    ])),
    tao('h2', { textContent: 'Kháng nghị' }),
    bang(['Thiết bị', 'Nội dung', 'Lúc (UTC)', 'Khóa', 'Trạng thái', ''], kn.map((x) => [
      x.ten ?? x.thietBi, x.noiDung, x.luc, x.khoaDen ? `${x.khoaDen} - ${x.lyDoKhoa ?? ''}` : '-',
      x.trangThai === 'cho' ? 'Đang chờ' : x.trangThai === 'chap-nhan' ? 'Đã chấp nhận' : 'Đã bác',
      x.trangThai === 'cho' ? tao('div', { lop: 'hang' },
        nut('Chấp nhận (gỡ khóa)', () => xacNhan('Chấp nhận kháng nghị và gỡ khóa thiết bị?', async () => { await api(`khang-nghi/${x.id}`, 'PUT', { trangThai: 'chap-nhan' }); await veLai(); })),
        nut('Bác', () => xacNhan('Bác kháng nghị (thiết bị vẫn bị khóa tới hạn)?', async () => { await api(`khang-nghi/${x.id}`, 'PUT', { trangThai: 'bac' }); await veLai(); }), 'nguy'),
      ) : '',
    ])),
  );
};

// ---------------------------------------------------------------- Góp ý cảnh báo sai (đợt 8 P2; U1 đổi chữ, tuyến giữ bao-sai)
const NHAN_LOAI_VP: Record<string, string> = { 'leo-via-he': 'Lên vỉa hè', 'qua-toc-do': 'Quá tốc độ', 'nguoc-chieu': 'Ngược chiều', khac: 'Khác' };
const NHAN_TT_BS: Record<string, string> = { cho: 'Đang chờ', 'da-xu-ly': 'Đã xử lý', 'bo-qua': 'Bỏ qua' };
let locBaoSai = 'cho';
const veBaoSai = async (khung: HTMLElement) => {
  const ds = await api<Array<{ id: number; loai: string; ten: string | null; lyDo: string; x: number; z: number; tocDo: number | null; gioiHan: number | null; luc: string; trangThai: string; ghiChu: string | null; nguoiXuLy: string | null }>>(`bao-sai${locBaoSai ? `?trangThai=${locBaoSai}` : ''}`);
  const loc = tao('select', { 'aria-label': 'Lọc theo trạng thái' } as Partial<HTMLSelectElement>);
  for (const [k, v] of Object.entries({ cho: 'Đang chờ', 'da-xu-ly': 'Đã xử lý', 'bo-qua': 'Bỏ qua', '': 'Tất cả' })) loc.append(tao('option', { value: k, textContent: v, selected: k === locBaoSai }));
  loc.addEventListener('change', () => { locBaoSai = loc.value; void veLai(); });
  const xuLy = (x: (typeof ds)[number], tt: string) => moHop(`${NHAN_TT_BS[tt]}: góp ý #${x.id}`, tao('div', {},
    tao('p', { textContent: `${NHAN_LOAI_VP[x.loai] ?? x.loai}${x.ten ? ` - ${x.ten}` : ''}: "${x.lyDo}"` }),
    vung('Ghi chú (vd: đã sửa giới hạn tốc độ đoạn này ở World Editor)', 'ghiChu', x.ghiChu, 3),
  ), async (f) => { await api(`bao-sai/${x.id}`, 'PUT', { trangThai: tt, ghiChu: gtForm(f, 'ghiChu') }); await veLai(); }, NHAN_TT_BS[tt]);
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Người chơi góp ý cảnh báo sai' }), loc),
    tao('p', { lop: 'tam', textContent: 'Khi trò chơi nhắc vi phạm (lên vỉa hè, quá tốc độ, ngược chiều) mà người chơi thấy sai, họ bấm "Góp ý" và nhập lý do. Tọa độ x / z là tọa độ cảnh - mở World Editor, gõ vào ô tìm tọa độ để tới đúng chỗ rồi sửa đường / giới hạn tốc độ.' }),
    bang(['#', 'Loại', 'Đường', 'Lý do', 'Tọa độ / tốc độ', 'Lúc (UTC)', 'Trạng thái', ''], ds.map((x) => [
      String(x.id), NHAN_LOAI_VP[x.loai] ?? x.loai, x.ten ?? '-', x.lyDo,
      `x ${Math.round(x.x)} z ${Math.round(x.z)}${x.tocDo !== null ? ` · ${x.tocDo}/${x.gioiHan ?? '?'} km/h` : ''}`, x.luc,
      `${NHAN_TT_BS[x.trangThai] ?? x.trangThai}${x.nguoiXuLy ? ` (${x.nguoiXuLy})` : ''}${x.ghiChu ? ` - ${x.ghiChu}` : ''}`,
      x.trangThai === 'cho' ? tao('div', { lop: 'hang' }, nut('Đã xử lý', () => xuLy(x, 'da-xu-ly')), nut('Bỏ qua', () => xuLy(x, 'bo-qua'), 'nguy'))
        : nut('Mở lại', () => xacNhan(`Đưa góp ý #${x.id} về "Đang chờ"?`, async () => { await api(`bao-sai/${x.id}`, 'PUT', { trangThai: 'cho', ghiChu: x.ghiChu }); await veLai(); }, 'Mở lại')),
    ])),
  );
};

// ---------------------------------------------------------------- Lỗi trò chơi (20/10/2026)
const NHAN_TT_BL: Record<string, string> = { moi: 'Mới', 'da-sua': 'Đã sửa', 'bo-qua': 'Bỏ qua' };
const NHAN_LOAI_BL: Record<string, string> = { webgl: 'WebGL', mang: 'Mạng', 'bo-nho': 'Bộ nhớ', 'du-lieu': 'Dữ liệu / mã', khac: 'Khác' };
const veBaoLoi = async (khung: HTMLElement) => {
  const ds = await api<Array<{ khoa: string; loai: string; thongDiep: string; nganXep: string; giaiDoan: string; ban: string; trinhDuyet: string; anToan: number; khongChan: number; soLan: number; lanDau: string; lanCuoi: string; trangThai: string }>>('bao-loi');
  const doi = (x: (typeof ds)[number], tt: string) => async () => { await api(`bao-loi/${x.khoa}`, 'PUT', { trangThai: tt }); await veLai(); };
  khung.append(
    tao('h2', { textContent: 'Lỗi người chơi gặp' }),
    tao('p', { lop: 'tam', textContent: 'Trò chơi tự gửi về đây khi không khởi động được, khi một lớp dữ liệu studio hỏng (trò chơi vẫn chạy, bỏ lớp đó) hoặc khi có lỗi chưa bắt. Cùng lỗi gom một dòng. Không có dữ liệu cá nhân (không IP, không thiết bị). "An toàn" = lỗi xảy ra cả khi đã bỏ gói thế giới. Lỗi đã sửa mà lặp lại sẽ tự về "Mới".' }),
    bang(['Lần cuối (UTC)', 'Số lần', 'Loại', 'Giai đoạn', 'Thông điệp', 'Phiên bản / trình duyệt', 'Trạng thái', ''], ds.map((x) => [
      x.lanCuoi, String(x.soLan), `${NHAN_LOAI_BL[x.loai] ?? x.loai}${x.khongChan ? ' (không chặn)' : ''}${x.anToan ? ' (an toàn)' : ''}`, x.giaiDoan,
      tao('details', {}, tao('summary', { textContent: x.thongDiep }), tao('pre', { textContent: x.nganXep || '(không có ngăn xếp)' })),
      `${x.ban} · ${x.trinhDuyet}`, NHAN_TT_BL[x.trangThai] ?? x.trangThai,
      x.trangThai === 'moi' ? tao('div', { lop: 'hang' }, nut('Đã sửa', doi(x, 'da-sua')), nut('Bỏ qua', doi(x, 'bo-qua'), 'nguy')) : nut('Mở lại', doi(x, 'moi')),
    ])),
  );
};

// ---------------------------------------------------------------- Nhận tin phát hành (kế hoạch G2): biểu mẫu ở trang giới thiệu
const veDangKy = async (khung: HTMLElement) => {
  const d = await api<{ ds: Array<{ id: number; email: string; ten: string; nenTang: NenTang[]; ngonNgu: string; taoLuc: string; suaLuc: string }>; dem: Record<NenTang, number> }>('dang-ky-phat-hanh');
  const tenDs = (ds: readonly NenTang[]) => ds.map((n) => TEN_NEN_TANG[n]).join(', ');
  const daBao = (n: NenTang) => xacNhan(`Đã gửi thư báo phát hành ${TEN_NEN_TANG[n]} cho ${d.dem[n]} người? Nền tảng này sẽ được gỡ khỏi mọi đăng ký; ai không còn nền tảng nào thì bị xóa khỏi danh sách.`, async () => { await api('dang-ky-phat-hanh/da-bao', 'POST', { nenTang: n }); await veLai(); }, 'Đã báo');
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `Nhận tin phát hành (${d.ds.length})` }),
      nut('Xuất CSV', () => taiVe(`nhan-tin-phat-hanh-${new Date().toISOString().slice(0, 10)}.csv`,
        taoCsv([['email', 'Email'], ['ten', 'Tên gọi'], ['nt', 'Nền tảng'], ['ngonNgu', 'Ngôn ngữ'], ['taoLuc', 'Đăng ký (UTC)'], ['suaLuc', 'Lần cuối (UTC)']], d.ds.map((x) => ({ ...x, nt: tenDs(x.nenTang) }))), 'text/csv;charset=utf-8'))),
    tao('p', { lop: 'tam', textContent: 'Email người chơi để lại ở trang giới thiệu (nút nền tảng đang khóa). Dữ liệu cá nhân: chỉ dùng để báo phát hành, không gửi thư tiếp thị, tệp CSV chỉ lưu trên máy cơ quan. Gửi thư xong thì bấm "Đã báo" của nền tảng đó. Dòng không đăng ký lại sau 12 tháng tự xóa.' }),
    tao('div', { lop: 'hang' }, ...NEN_TANG.map((n) => nut(`${TEN_NEN_TANG[n]}: ${d.dem[n]} - Đã báo`, () => { if (d.dem[n]) daBao(n); }))),
    bang(['Email', 'Tên gọi', 'Nền tảng', 'Ngôn ngữ', 'Lần cuối (UTC)', ''], d.ds.map((x) => [
      x.email, x.ten || '-', tenDs(x.nenTang), x.ngonNgu === 'en' ? 'English' : 'Tiếng Việt', x.suaLuc,
      nut('Xóa', () => xacNhan(`Xóa đăng ký của ${x.email}?`, async () => { await api(`dang-ky-phat-hanh/${x.id}`, 'DELETE', {}); await veLai(); }, 'Xóa'), 'nguy'),
    ])),
  );
};

// ---------------------------------------------------------------- Bảo mật (kế hoạch B1): thủy vân + tra mã truy vết
const veBaoMat = async (khung: HTMLElement) => {
  const ch = docCauHinhBaoMat(await api<unknown>('cau-hinh/bao-mat'));
  const tv = { ...ch.thuyVan };
  // B2: lớp chống sao chép / DevTools theo từng trang - lưu CÙNG nút với thủy vân (một khóa D1 `bao_mat`).
  const bv = structuredClone(ch.baoVe);
  const sua = quyen.quanTri;
  const xem = tao('canvas', { width: 640, height: 360, lop: 'xem-thuy-van' } as Partial<HTMLCanvasElement>);
  xem.setAttribute('aria-label', 'Xem trước thủy vân');
  const veXem = () => {
    const g = xem.getContext('2d'); if (!g) return;
    const nen = g.createLinearGradient(0, 0, 0, xem.height); nen.addColorStop(0, '#7fb2e5'); nen.addColorStop(0.55, '#cfe3c0'); nen.addColorStop(1, '#4d7a3a');
    g.fillStyle = nen; g.fillRect(0, 0, xem.width, xem.height);
    if (tv.cheDo === 'tat') { g.fillStyle = 'rgba(15,23,42,0.7)'; g.font = '600 18px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Thủy vân đang TẮT', xem.width / 2, xem.height / 2); return; }
    veThuyVan(g, xem.width, xem.height, tv, dongThuyVan(tv, __PHIEN_BAN__, 'K7Q2M9XA'), 0.6);
  };
  const doi = <K extends keyof typeof tv>(k: K, v: (typeof tv)[K]) => { tv[k] = v; veXem(); };
  const chonO = (nhan: string, gt: string, ds: Record<string, string>, f: (v: string) => void) => {
    const sl = tao('select', { disabled: !sua });
    for (const [k, v] of Object.entries(ds)) sl.append(tao('option', { value: k, textContent: v, selected: k === gt }));
    sl.addEventListener('change', () => f(sl.value));
    return tao('label', {}, nhan, sl);
  };
  const truot = (nhan: string, min: number, max: number, gt: number, donVi: string, f: (v: number) => void) => {
    const chu = tao('span', { textContent: `${nhan}: ${gt}${donVi}` });
    const r = tao('input', { type: 'range', min: String(min), max: String(max), step: '1', value: String(gt), disabled: !sua });
    r.addEventListener('input', () => { chu.textContent = `${nhan}: ${r.value}${donVi}`; f(Number(r.value)); });
    return tao('label', {}, chu, r);
  };
  const dong1 = tao('input', { value: tv.dong1, maxLength: 60, disabled: !sua });
  dong1.addEventListener('input', () => doi('dong1', dong1.value || 'BẢN THỬ KỸ THUẬT'));
  const trang = tao('fieldset', {}, tao('legend', { textContent: 'Trang áp dụng' }), ...TRANG_BAO_MAT.map((k) => {
    const c = tao('input', { type: 'checkbox', checked: tv.trang.includes(k), disabled: !sua });
    c.addEventListener('change', () => doi('trang', TRANG_BAO_MAT.filter((x) => (x === k ? c.checked : tv.trang.includes(x))) as TrangBaoMat[]));
    return tao('label', { lop: 'dong' }, c, NHAN_TRANG[k]);
  }));
  const bao = tao('p', { lop: 'tam' });
  const bao2 = tao('p', { lop: 'tam' });
  const luuTatCa = async () => {
    try {
      const moi = await api<CauHinhBaoMat>('cau-hinh/bao-mat', 'PUT', { giaTri: { ...ch, thuyVan: tv, baoVe: bv } });
      Object.assign(tv, moi.thuyVan); Object.assign(bv, moi.baoVe);
      bao.textContent = bao2.textContent = 'Đã lưu. Người chơi thấy thay đổi sau khi tải lại trang (bộ đệm tối đa 60 giây).'; veXem();
    } catch (e) { bao.textContent = bao2.textContent = (e as Error).message; }
  };
  const nutLuu = () => (sua ? nut('Lưu cấu hình', () => { void luuTatCa(); }, 'chinh') : tao('span', { lop: 'tam', textContent: 'Chỉ Quản trị sửa được cấu hình.' }));
  const luu = nutLuu();
  const bangBaoVe = bang(['Trang', ...TEN_LOP.map(([, n]) => n), 'Công cụ nhà phát triển'], TRANG_BAO_MAT.map((k) => [
    NHAN_TRANG[k],
    ...TEN_LOP.map(([lop, n]) => {
      const c = tao('input', { type: 'checkbox', checked: bv[k][lop], disabled: !sua });
      c.setAttribute('aria-label', `${n} - ${NHAN_TRANG[k]}`);
      c.addEventListener('change', () => { bv[k][lop] = c.checked; });
      return c;
    }),
    (() => {
      const sl = tao('select', { disabled: !sua });
      sl.setAttribute('aria-label', `Công cụ nhà phát triển - ${NHAN_TRANG[k]}`);
      for (const [v, n] of Object.entries(NHAN_DEVTOOLS)) sl.append(tao('option', { value: v, textContent: n, selected: v === bv[k].devtools }));
      sl.addEventListener('change', () => { bv[k].devtools = sl.value as CheDoDevtools; });
      return sl;
    })(),
  ]), { sapXep: false });
  // Tra mã truy vết.
  const oMa = tao('input', { placeholder: '#K7Q2-M9XA', maxLength: 14 });
  oMa.setAttribute('aria-label', 'Mã thủy vân');
  const kq = tao('div');
  const tra = async () => {
    const ma = chuanHoaMa(oMa.value);
    if (!ma) { kq.replaceChildren(tao('p', { lop: 'loi', textContent: 'Mã gồm 8 ký tự chữ / số (vd #K7Q2-M9XA).' })); return; }
    try {
      const r = await api<Record<string, string | number | null>>(`truy-vet/${ma}`);
      const dong = (n: string, v: unknown) => [n, v === null || v === undefined || v === '' ? '-' : String(v)];
      kq.replaceChildren(bang(['Trường', 'Giá trị'], [
        dong('Mã', `#${ma.slice(0, 4)}-${ma.slice(4)}`), dong('Lúc tạo (UTC)', r.taoLuc), dong('Trang', NHAN_TRANG[r.trang as TrangBaoMat] ?? r.trang),
        dong('Thiết bị', r.thietBi ? `${r.tenThietBi ?? ''} (${r.thietBi})` : null), dong('Thiết bị: lần cuối / số phiên', r.thietBi ? `${r.lanCuoi ?? '-'} / ${r.soPhien}` : null),
        dong('Đang bị khóa tới', r.khoaDen), dong('Tài khoản', r.taiKhoan ? `${r.tenTaiKhoan ?? ''} (${r.taiKhoan})` : null),
        dong('IP', r.ip), dong('Quốc gia / nhà mạng', `${r.quocGia ?? '-'} / ${r.asn ?? '-'}`), dong('Trình duyệt / HĐH', `${r.trinhDuyet ?? '-'} / ${r.heDieuHanh ?? '-'}`), dong('User-Agent', r.ua),
      ]));
    } catch (e) { kq.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  oMa.addEventListener('keydown', (e) => { if (e.key === 'Enter') void tra(); });
  khung.append(
    tao('h2', { textContent: 'Thủy vân' }),
    tao('p', { lop: 'tam', textContent: 'Thủy vân vẽ trên màn hình người chơi và IN vào ảnh / phim của chế độ Ảnh, Phim. Dòng 3 là MÃ TRUY VẾT của phiên chơi - nhìn thấy ảnh / video lan truyền thì tra mã ở dưới để biết thiết bị, IP, trình duyệt. Tự động: chỉ hiện cho thiết bị có tín hiệu công cụ nhà phát triển / phần mềm tự động 7 ngày qua.' }),
    tao('div', { lop: 'luoi-2 bao-mat' },
      tao('div', {},
        chonO('Chế độ', tv.cheDo, { tat: 'Tắt', bat: 'Bật', 'tu-dong': 'Tự động' }, (v) => doi('cheDo', v as typeof tv.cheDo)),
        chonO('Kiểu', tv.kieu, { lap: 'Lặp chéo toàn màn', giua: 'Một dòng lớn giữa màn' }, (v) => doi('kieu', v as typeof tv.kieu)),
        truot('Độ mờ', 3, 30, tv.doMo, ' %', (v) => doi('doMo', v)),
        truot('Góc nghiêng', -45, 45, tv.goc, '°', (v) => doi('goc', v)),
        tao('label', {}, 'Dòng 1', dong1),
        trang,
        luu, bao,
      ),
      tao('div', {}, xem),
    ),
    tao('h2', { textContent: 'Chống sao chép + công cụ nhà phát triển' }),
    tao('p', { lop: 'tam', textContent: 'Bật / tắt từng lớp theo từng trang. Ô nhập (chat, tìm kiếm, biểu mẫu) luôn gõ / chép được. Không có bảo vệ tuyệt đối: menu trình duyệt, view-source:, curl vẫn xem được mã - các lớp này làm tốn công và để lại dấu vết. Phát hiện công cụ nhà phát triển là ƯỚC ĐOÁN (không đo trên điện thoại / máy tính bảng): "Chỉ ghi tín hiệu" gửi tín hiệu + bật thủy vân Tự động cho thiết bị đó; "Ghi + màn đen" thêm màn đen dừng trò chơi tới khi đóng. Nhiều người chơi báo màn đen nhầm thì chuyển về "Chỉ ghi tín hiệu" - không cần phát hành lại.' }),
    bangBaoVe,
    tao('div', { lop: 'hang' }, nutLuu(), bao2),
    tao('h2', { textContent: 'Tra mã thủy vân' }),
    quyen.giamSat ? tao('div', { lop: 'hang' }, oMa, nut('Tra', () => { void tra(); })) : tao('p', { lop: 'tam', textContent: 'Chỉ Quản trị / Giám sát tra được mã.' }),
    kq,
  );
  // Q2: chặn IP + nhật ký an ninh chuyển sang thẻ "An ninh".
  if (quyen.anNinhXem) khung.append(tao('p', { lop: 'tam' }, 'Chặn IP / quốc gia và nhật ký an ninh: ', nut('Mở thẻ An ninh', () => { dangMo = 'an-ninh'; void veLai(); })));
  veXem();
};

// SEC3: danh sách chặn IP / CIDR / quốc gia (tìm / lọc / sắp / trang ở máy chủ, chống chặn nhầm) - `an-ninh-chan.ts`.
const nguCanhChan = (): NguCanhChan => ({ api, moHop, thongBao, quyen: { anNinhChan: quyen.anNinhChan, anNinhNguong: quyen.anNinhNguong } });
let choPhepHienTai: string[] = []; let ipCuaBan: string | null = null;

// AN-A: chặn theo MÃ THIẾT BỊ (leo thang tự động 15 phút -> 1 giờ -> 7 ngày -> 30 ngày) + chặn tay + mở khóa có lý do (kiểm toán).
interface DongChanTb { ma: string; muc: number; hetHan: string; chiQuanTri: number; lyDo: string | null; boi: string; taoLuc: string; capNhatLuc: string; moBoi: string | null; moLyDo: string | null; moLuc: string | null }
interface ChiTietChanTb { ma: string; chan: DongChanTb | null; viPham: Array<{ id: number; loai: string; dem: number; muc: number; ip: string | null; luc: string }>; phien: Array<{ maPhien: string; ip: string | null; quocGia: string | null; trinhDuyet: string | null; heDieuHanh: string | null; trang: string; taoLuc: string }> }
const NHAN_VI_PHAM: Record<string, string> = { api: 'Request API', trang: 'Tải trang', ip: 'Theo IP', tay: 'Chặn tay' };
const veChanThietBi = (): HTMLElement[] => {
  const vung = tao('div');
  const bao = tao('p', { lop: 'tam' });
  bao.setAttribute('role', 'status');
  const conHan = (d: DongChanTb) => Date.parse(`${d.hetHan.replace(' ', 'T')}Z`) > Date.now();
  const hienMa = (ma: string) => `#${ma.slice(0, 4)}-${ma.slice(4)}`;
  const moKhoa = (d: DongChanTb) => moHop(`Mở chặn ${hienMa(d.ma)}`, tao('div', {},
    tao('p', { lop: 'tam', textContent: `${NHAN_BAC[d.muc] ?? `Bậc ${d.muc}`} - hết hạn ${d.hetHan} UTC. Lý do mở ghi vào nhật ký kiểm toán.` }),
    o('Lý do mở khóa', 'lyDo', '', { required: true, minLength: 3, maxLength: 200 })),
  async (f) => { await api(`chan-thiet-bi/${d.ma}/mo`, 'POST', { lyDo: gtForm(f, 'lyDo') }); bao.textContent = `Đã mở chặn ${hienMa(d.ma)}. Worker áp dụng trong tối đa 30 giây.`; await nap(); }, 'Mở chặn');
  const xem = async (ma: string) => {
    try {
      const x = await api<ChiTietChanTb>(`chan-thiet-bi/${encodeURIComponent(ma)}`);
      moHop(`Mã thiết bị ${hienMa(x.ma)}`, tao('div', {},
        tao('p', { textContent: x.chan ? `${NHAN_BAC[x.chan.muc] ?? ''} - ${conHan(x.chan) ? `chặn tới ${x.chan.hetHan} UTC` : 'đã hết hạn / đã mở'}${x.chan.moBoi ? ` (mở bởi ${x.chan.moBoi}: ${x.chan.moLyDo ?? ''})` : ''}` : 'Chưa từng bị chặn.' }),
        tao('h3', { textContent: 'Vi phạm (50 gần nhất)' }),
        x.viPham.length ? bang(['Lúc (UTC)', 'Loại', 'Số / phút', 'Bậc', 'IP'], x.viPham.map((v) => [v.luc, NHAN_VI_PHAM[v.loai] ?? v.loai, String(v.dem), String(v.muc), v.ip ?? '-'])) : tao('p', { lop: 'tam', textContent: 'Không có.' }),
        tao('h3', { textContent: 'Phiên chơi (20 gần nhất)' }),
        x.phien.length ? bang(['Lúc (UTC)', 'Trang', 'Trình duyệt', 'HĐH', 'Quốc gia', 'IP'], x.phien.map((p) => [p.taoLuc, p.trang, p.trinhDuyet ?? '', p.heDieuHanh ?? '', p.quocGia ?? '', p.ip ?? '-'])) : tao('p', { lop: 'tam', textContent: 'Không có.' })),
      async () => {}, 'Đóng');
    } catch (e) { bao.textContent = (e as Error).message; }
  };
  const nap = async () => {
    try {
      const ds = await api<DongChanTb[]>('chan-thiet-bi');
      vung.replaceChildren(ds.length ? bang(['Mã thiết bị', 'Bậc', 'Hết hạn (UTC)', 'Lý do', 'Bởi', ''], ds.map((d) => [
        hienMa(d.ma), NHAN_BAC[d.muc] ?? String(d.muc), `${d.hetHan}${conHan(d) ? '' : d.moBoi ? ' (đã mở)' : ' (đã hết)'}`, d.lyDo ?? '', d.boi === 'tu-dong' ? 'Tự động' : d.boi,
        tao('span', { lop: 'hang' }, nut('Chi tiết', () => { void xem(d.ma); }),
          quyen.anNinhChan && conHan(d) && (!d.chiQuanTri || quyen.quanTri) ? nut('Mở chặn', () => moKhoa(d)) : null),
      ])) : tao('p', { lop: 'tam', textContent: 'Không có thiết bị nào bị chặn trong 7 ngày qua.' }));
    } catch (e) { vung.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  // Chặn tay.
  const oMa = tao('input', { placeholder: '#K7Q2-M9XA', maxLength: 12 });
  oMa.setAttribute('aria-label', 'Mã thiết bị cần chặn');
  const oGio = tao('input', { type: 'number', min: '1', max: '8760', value: '24' });
  oGio.setAttribute('aria-label', 'Hạn chặn (giờ)');
  const oLyDo = tao('input', { placeholder: 'Lý do (bắt buộc, vào kiểm toán)', maxLength: 200 });
  oLyDo.setAttribute('aria-label', 'Lý do chặn');
  const chanTay = async () => {
    const ma = chuanHoaMa(oMa.value);
    if (!ma) { bao.textContent = 'Mã thiết bị gồm 8 ký tự (vd #K7Q2-M9XA).'; return; }
    if (!window.confirm(`Chặn ${hienMa(ma)} trong ${oGio.value} giờ?`)) return;
    try {
      await api('chan-thiet-bi', 'POST', { ma, gio: Number(oGio.value), lyDo: oLyDo.value });
      bao.textContent = `Đã chặn ${hienMa(ma)}. Worker áp dụng trong tối đa 30 giây.`;
      oMa.value = ''; oLyDo.value = '';
      await nap();
    } catch (e) { bao.textContent = (e as Error).message; }
  };
  const oTra = tao('input', { placeholder: 'Tra mã #XXXX-XXXX', maxLength: 12 });
  oTra.setAttribute('aria-label', 'Tra mã thiết bị');
  // Ngưỡng tự động.
  const cauHinh = tao('div', { lop: 'o' });
  const veCauHinh = (ch: CauHinhChan) => {
    const dis = !quyen.anNinhNguong;
    const so = (nhan: string, gt: number, min: number, max: number) => { const i = tao('input', { type: 'number', min: String(min), max: String(max), value: String(gt), disabled: dis }); i.setAttribute('aria-label', nhan); return { i, l: tao('label', {}, nhan, i) }; };
    const bat = tao('input', { type: 'checkbox', checked: ch.bat, disabled: dis });
    const api0 = so('Request API / phút / mã', ch.apiPhut, 30, 100000);
    const trang = so('Lượt tải trang / phút / mã', ch.trangPhut, 5, 10000);
    const heSo = so('Theo IP khi vượt (lần ngưỡng)', ch.heSoIp, 2, 1000);
    const lan3 = so('Số lần / 24 giờ lên bậc 3', ch.lanBac3, 2, 100);
    const rui = so('Điểm rủi ro coi là cao (0-100)', ch.nguongRuiRo, 1, 100);
    // AN-B: chữ ký URL của tuyến động (gói thế giới, danh mục, địa danh).
    const kyBat = tao('input', { type: 'checkbox', checked: ch.kyBatBuoc, disabled: dis });
    const kySai = so('Chữ ký sai / phút thì tính vi phạm', ch.kySaiPhut, 3, 1000);
    const phut = ch.phut.map((p, i) => so(`Bậc ${i + 1} (phút)`, p, 1, 527040));
    const kq = tao('span', { lop: 'tam' });
    cauHinh.replaceChildren(
      tao('h3', { textContent: 'Chặn tự động' }),
      tao('p', { lop: 'tam', textContent: `Hiện tại: bậc 1 ${nhanThoiHan(ch.phut[0])}, tái phạm trong 24 giờ ${nhanThoiHan(ch.phut[1])}, từ lần thứ ${ch.lanBac3} trong 24 giờ ${nhanThoiHan(ch.phut[2])}, tái phạm sau bậc 3 ${nhanThoiHan(ch.phut[3])} (chỉ Quản trị mở sớm). Đếm theo mã thiết bị; theo IP chỉ khi một IP vượt ${ch.heSoIp} lần ngưỡng.` }),
      tao('div', { lop: 'hang' }, tao('label', {}, bat, ' Bật chặn tự động (tắt: chỉ ghi vi phạm)'), api0.l, trang.l, heSo.l, lan3.l, rui.l),
      tao('div', { lop: 'hang' }, ...phut.map((x) => x.l)),
      tao('div', { lop: 'hang' }, tao('label', {}, kyBat, ' Bắt buộc chữ ký URL (tắt: yêu cầu THIẾU chữ ký vẫn được trả; chữ ký SAI luôn bị từ chối)'), kySai.l),
      quyen.anNinhNguong ? tao('div', { lop: 'hang' }, nut('Lưu ngưỡng chặn', () => {
        const moi: CauHinhChan = { bat: bat.checked, apiPhut: Number(api0.i.value), trangPhut: Number(trang.i.value), heSoIp: Number(heSo.i.value), phut: phut.map((x) => Number(x.i.value)) as CauHinhChan['phut'], lanBac3: Number(lan3.i.value), nguongRuiRo: Number(rui.i.value), kyBatBuoc: kyBat.checked, kySaiPhut: Number(kySai.i.value) };
        void api<CauHinhChan>('chan-thiet-bi/cau-hinh', 'PUT', moi).then((c) => { veCauHinh(c); kq.textContent = 'Đã lưu. Worker áp dụng trong tối đa 60 giây.'; }, (e: Error) => { kq.textContent = e.message; });
      }, 'chinh'), nut('Mặc định', () => veCauHinh(CHAN_MAC_DINH)), kq) : tao('p', { lop: 'tam', textContent: 'Vai trò của bạn không đổi được ngưỡng chặn.' }),
    );
  };
  void api<CauHinhChan>('chan-thiet-bi/cau-hinh').then(veCauHinh, (e: Error) => { cauHinh.replaceChildren(tao('p', { lop: 'loi', textContent: e.message })); });
  void nap();
  return [
    tao('h2', { textContent: 'Chặn theo mã thiết bị' }),
    tao('p', { lop: 'tam', textContent: 'Mã thiết bị (#XXXX-XXXX) là mã máy chủ tính từ đặc điểm phần cứng chung giữa các trình duyệt + mạng đang dùng - cùng mã hiện trên thủy vân và trang chặn của người chơi. Thiết bị gửi quá nhiều request / lượt tải trang bị chặn tự động theo bậc. Người chơi khiếu nại kèm mã: tra ở đây, mở chặn kèm lý do.' }),
    cauHinh,
    tao('div', { lop: 'hang' }, oTra, nut('Tra', () => { const m = chuanHoaMa(oTra.value); if (m) void xem(m); else bao.textContent = 'Mã thiết bị gồm 8 ký tự.'; })),
    quyen.anNinhChan ? tao('div', { lop: 'hang' }, oMa, tao('label', {}, 'Giờ', oGio), oLyDo, nut('Chặn', () => { void chanTay(); }, 'chinh')) : tao('p', { lop: 'tam', textContent: 'Vai trò của bạn không chặn / mở chặn được.' }),
    bao, vung,
  ];
};

// ---------------------------------------------------------------- An ninh (kế hoạch Q2)
// Gộp 4 nguồn ở máy chủ (`/api/studio/an-ninh/dong`, lõi `src/loi/an-ninh.ts`): sự kiện máy chủ, tín hiệu máy khách, đăng nhập studio
// (chỉ Quản trị thấy - IP của cán bộ), thao tác an ninh của cán bộ. Biểu đồ SVG tự vẽ, không thư viện. Banner đỏ đầu trang khi 60 phút
// qua vượt ngưỡng (`cau_hinh` nguong_an_ninh) - kiểm khi mở studio + 5 phút một lần.
interface DongAnNinh { nguon: NguonAnNinh; id: number; loai: string; muc: string; ip: string | null; quocGia: string | null; thietBi: string | null; chiTiet: string | null; ai: string | null; luc: string }
interface ThongKeAnNinh { cot: CotGio[]; dem60: Record<string, number>; nguong: NguongAnNinh; canhBao: CanhBao[] }
const bannerAnNinh = tao('p', { lop: 'canh-bao do', hidden: true });
bannerAnNinh.setAttribute('role', 'alert');
const apCanhBao = (tk: ThongKeAnNinh) => {
  const chu = chuCanhBao(tk.canhBao, nhanMucSuKien);
  bannerAnNinh.replaceChildren(chu, chu ? tao('span', {}, ' ', nut('Xem', () => { diToi('/an-ninh/su-kien'); })) : '');
  bannerAnNinh.hidden = !chu;
  const so = hoi('#the').querySelector<HTMLElement>('a[data-ma="an-ninh"] .so');
  if (so) { const n = tk.canhBao.reduce((t, c) => t + c.so, 0); so.textContent = n ? String(n) : ''; so.hidden = !n; }
};
let qlCanhBao: QuanLyCanhBao | null = null;
const kiemCanhBao = async () => { try { apCanhBao(await api<ThongKeAnNinh>('an-ninh/thong-ke')); } catch { /* studio vẫn dùng được */ } };

/** SEC2: bảng trực tiếp chèn dòng mới lên đầu + lọc theo mã thiết bị từ bảng top (gán khi dựng `veDongAnNinh`). */
interface NoiDongAnNinh { chen?: (ds: DongAnNinh[]) => void; locTb?: (ma: string) => void; locMoc?: (tuMs: number, denMs: number) => void }
const veDongAnNinh = (dienIp: (ip: string) => void, noi: NoiDongAnNinh = {}): HTMLElement => {
  const ds: DongAnNinh[] = [];
  let tiep: string | null = null;
  const vung0 = tao('div');
  const them = tao('p');
  const chip = NGUON_AN_NINH.filter((n) => quyen.quanTri || n !== 'dang-nhap').map((n) => {
    const c = tao('input', { type: 'checkbox', checked: true, value: n });
    return { n, c, nhan: tao('label', { lop: 'chip' }, c, NHAN_NGUON_AN_NINH[n]) };
  });
  const mucChon = tao('select');
  mucChon.setAttribute('aria-label', 'Mức');
  mucChon.append(tao('option', { value: '', textContent: 'Mọi mức' }), ...MUC_AN_NINH.map((m) => tao('option', { value: m, textContent: nhanMucSuKien(m) })));
  const oChu = (nhan: string, ph: string, kieu = 'text') => { const i = tao('input', { type: kieu, placeholder: ph, maxLength: 64 }); i.setAttribute('aria-label', nhan); return i; };
  const oIp = oChu('Lọc IP', 'IP (113.161. = tiền tố)'); const oTb = oChu('Lọc thiết bị', 'Mã thiết bị'); const oLoai = oChu('Lọc loại', 'Mã loại (khach-la...)');
  const oTu = oChu('Từ ngày', '', 'date'); const oDen = oChu('Đến ngày (không gồm)', '', 'date');
  // SEC4: bấm một cột biểu đồ -> lọc ĐÚNG mốc đó (thời điểm ISO, thắng ô ngày); bỏ bằng chip "x" hoặc Bỏ lọc.
  let moc: { tu: string; den: string } | null = null;
  const chipMoc = tao('span', { lop: 'hang', hidden: true });
  const datMoc = (m: typeof moc) => {
    moc = m;
    chipMoc.hidden = !m;
    chipMoc.replaceChildren(m ? tao('span', { lop: 'chip', textContent: `Mốc biểu đồ: ${gioVnNgan(m.tu)} - ${gioVnNgan(m.den)} (giờ VN)` }) : '', m ? nut('Bỏ mốc', () => { datMoc(null); void nap(true); }, '', 'Bỏ lọc theo mốc biểu đồ') : '');
  };
  const thamSo = () => {
    const q = new URLSearchParams();
    const n = chip.filter((x) => x.c.checked).map((x) => x.n);
    if (n.length && n.length < chip.length) q.set('nguon', n.join(','));
    for (const [k, v] of [['muc', mucChon.value], ['ip', oIp.value.trim()], ['tb', oTb.value.trim()], ['loai', oLoai.value.trim()], ['tu', moc?.tu ?? oTu.value], ['den', moc?.den ?? oDen.value]] as const) if (v) q.set(k, v);
    return q;
  };
  const xemChiTiet = (x: DongAnNinh) => moChiTiet(`Sự kiện an ninh #${x.id}`, [
    ['Lúc (UTC)', x.luc], ['Nguồn', NHAN_NGUON_AN_NINH[x.nguon] ?? x.nguon], ['Mức', nhanMucSuKien(x.muc)], ['Loại', `${nhanLoaiTheoNguon(x.nguon, x.loai, nhanLoaiSuKien)} (${x.loai})`],
    ['IP', x.ip ?? (quyen.quanTri ? '-' : 'Ẩn (chỉ Quản trị xem IP)')], ['Quốc gia', x.quocGia ?? '-'], ['Mã thiết bị', x.thietBi ?? '-'], ['Người', x.ai ?? '-'],
  ], [['Chi tiết', x.chiTiet]]);
  const xuatCsv = () => xuatCoCanhBao(`Xuất ${ds.length} dòng đang hiện (theo bộ lọc hiện tại, tối đa 500 - bấm "Xem cũ hơn" để thêm) ra CSV.`, quyen.quanTri, () => {
    taiVe(tenTep('su-kien-an-ninh', 'csv'), taoCsv([['luc', 'Lúc (UTC)'], ['nguon', 'Nguồn'], ['muc', 'Mức'], ['loai', 'Loại'], ['ip', 'IP'], ['quocGia', 'Quốc gia'], ['thietBi', 'Mã thiết bị'], ['ai', 'Người'], ['chiTiet', 'Chi tiết']],
      ds.map((x) => ({ ...x }))), 'text/csv;charset=utf-8');
  });
  const ve = () => {
    vung0.replaceChildren(bang(['Lúc (UTC)', 'Nguồn', 'Mức', 'Loại', 'IP / quốc gia', 'Thiết bị', 'Người / chi tiết', ''], ds.map((x) => {
      const ct = x.nguon === 'dang-nhap' ? (x.chiTiet ?? '') : tomTatChiTiet(x.chiTiet);
      const chiTiet = tao('span', { textContent: `${x.ai ? `${x.ai}${ct ? ' - ' : ''}` : ''}${ct.length > 80 ? `${ct.slice(0, 80)}…` : ct}` });
      if (ct.length > 80) chiTiet.title = ct;
      return [
        x.luc, NHAN_NGUON_AN_NINH[x.nguon] ?? x.nguon, tao('span', { lop: `nhan ${x.muc === 'chan' || x.muc === 'khach-la' ? 'do' : ''}`, textContent: nhanMucSuKien(x.muc) }),
        nhanLoaiTheoNguon(x.nguon, x.loai, nhanLoaiSuKien), `${x.ip ?? '-'} / ${x.quocGia ?? '-'}`,
        x.thietBi ? nut(x.thietBi.slice(0, 8), () => { oTb.value = x.thietBi!; void nap(true); }, 'ma-ngan') : '-', chiTiet,
        tao('span', { lop: 'hang' }, nut('Chi tiết', () => xemChiTiet(x), '', 'Xem đầy đủ dòng này'), quyen.anNinhChan && x.ip && x.nguon !== 'dang-nhap' ? nut('Chặn IP này', () => dienIp(x.ip!)) : ''),
      ];
    }), { co: 0 }));
    them.replaceChildren(tiep ? nut('Xem cũ hơn', () => { void nap(false); }) : tao('span', { lop: 'tam', textContent: ds.length ? 'Hết (giữ 90 ngày).' : '' }));
  };
  const nap = async (moi: boolean) => {
    try {
      const q = thamSo();
      if (!moi && tiep) q.set('truoc', tiep);
      const r = await api<{ ds: DongAnNinh[]; tiep: string | null }>(`an-ninh/dong?${q}`);
      if (moi) ds.length = 0;
      noiVao(ds, r.ds);
      tiep = r.tiep;
      ve();
    } catch (e) { vung0.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  for (const x of chip) x.c.addEventListener('change', () => { void nap(true); });
  mucChon.addEventListener('change', () => { void nap(true); });
  // SEC2: dòng trực tiếp chỉ chèn khi danh sách đang xem "mới nhất" theo cùng nguồn / mức và KHÔNG lọc chi tiết (không thì người
  // xem đang tra cứu - giữ nguyên, bấm Lọc để tải lại).
  noi.chen = (moi) => {
    const q = thamSo();
    if (['ip', 'tb', 'loai', 'tu', 'den'].some((k) => q.has(k))) return;
    const n = new Set(chip.filter((x) => x.c.checked).map((x) => x.n));
    const hop = moi.filter((x) => n.has(x.nguon) && (!mucChon.value || mucChon.value === x.muc));
    if (!hop.length) return;
    const cu = ds.splice(0, ds.length);
    noiVao(ds, hop.slice().reverse()); noiVao(ds, cu);
    if (ds.length > 500) { ds.length = 500; tiep = chuoiCotTro(ds[499]); }
    ve();
  };
  noi.locTb = (ma) => { oTb.value = ma; void nap(true); vung0.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  noi.locMoc = (tu, den) => { datMoc({ tu: new Date(tu).toISOString(), den: new Date(den).toISOString() }); void nap(true); vung0.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  void nap(true);
  return tao('div', {},
    tao('h2', { textContent: 'Nhật ký an ninh' }),
    tao('p', { lop: 'tam', textContent: 'Mặc định 7 ngày gần nhất. Bấm mã thiết bị để lọc theo thiết bị đó, bấm một cột biểu đồ để lọc đúng mốc đó, "Chi tiết" để xem đầy đủ. Cùng IP + loại + tuyến (máy chủ) chỉ ghi một lần mỗi 10 phút; giữ 90 ngày. IP chỉ Quản trị thấy.' }),
    tao('div', { lop: 'hang loc-nc' }, ...chip.map((x) => x.nhan)),
    tao('div', { lop: 'loc-chon' }, mucChon, oIp, oTb, oLoai, oTu, oDen),
    chipMoc,
    tao('div', { lop: 'hang' }, nut('Lọc', () => { void nap(true); }, 'chinh'), nut('Bỏ lọc', () => {
      for (const x of chip) x.c.checked = true;
      mucChon.value = ''; for (const i of [oIp, oTb, oLoai, oTu, oDen]) i.value = '';
      datMoc(null);
      void nap(true);
    }), nut('Tải CSV', xuatCsv, '', 'Xuất các dòng đang hiện ra CSV')),
    vung0, them,
  );
};

// AN1: NHẬT KÝ KIỂM TOÁN (chỉ đọc - API không có tuyến sửa / xóa). IP / trình duyệt của người thao tác chỉ Quản trị thấy (máy chủ che).
interface DongKiemToan { id: number; luc: string; email: string; hanhDong: string; doiTuong: string | null; truoc: string | null; sau: string | null; ip: string | null; ua: string | null }
const NHAN_KIEM_TOAN: Record<string, string> = {
  'chan-ip': 'Chặn', 'sua-han-chan-ip': 'Sửa hạn chặn', 'go-chan-ip': 'Gỡ chặn', 'sua-nguong-an-ninh': 'Đổi ngưỡng', 'dat-vai-tro': 'Đặt vai trò', 'chan-thiet-bi': 'Chặn thiết bị',
  'mo-chan-thiet-bi': 'Mở chặn thiết bị', 'sua-chan-tu-dong': 'Đổi ngưỡng chặn tự động', 'sua-cho-phep-ip': 'Sửa danh sách cho phép', 'thu-hoi-lien-ket': 'Thu hồi liên kết',
  'tao-ve-thao-tac': 'Tạo vé thao tác', 'kiem-sao-luu': 'Kiểm bản sao lưu', 'xuat-ban-noi-dung': 'Xuất bản nội dung', 'xuat-ban-luoc-do': 'Xuất bản lược đồ', 'xuat-ban-tai-san': 'Xuất bản tài sản',
};
const veKiemToan = (): HTMLElement => {
  const vung = tao('div');
  const them = tao('p');
  const oEmail = tao('input', { type: 'email', placeholder: 'Lọc theo email', maxLength: 200 });
  oEmail.setAttribute('aria-label', 'Lọc kiểm toán theo email');
  const oHd = tao('select', {}, tao('option', { value: '', textContent: 'Mọi hành động' }), ...Object.entries(NHAN_KIEM_TOAN).map(([v, n]) => tao('option', { value: v, textContent: n })));
  oHd.setAttribute('aria-label', 'Lọc kiểm toán theo hành động');
  // SEC4: khoảng ngày (giờ VN, "đến" không gồm) + tìm chữ trong đối tượng / trước / sau.
  const oTu = tao('input', { type: 'date' }); oTu.setAttribute('aria-label', 'Kiểm toán từ ngày');
  const oDen = tao('input', { type: 'date' }); oDen.setAttribute('aria-label', 'Kiểm toán đến ngày (không gồm)');
  const oQ = tao('input', { type: 'search', placeholder: 'Tìm trong đối tượng / giá trị', maxLength: 100 }); oQ.setAttribute('aria-label', 'Tìm trong nhật ký kiểm toán');
  const ds: DongKiemToan[] = [];
  const gon = (x: string | null) => (x ? (x.length > 160 ? `${x.slice(0, 160)}...` : x) : '');
  const nap = async (tiep: number | null) => {
    const q = new URLSearchParams();
    if (tiep) q.set('truoc', String(tiep));
    if (oEmail.value.trim()) q.set('email', oEmail.value.trim());
    if (oHd.value) q.set('hanhDong', oHd.value);
    if (oTu.value) q.set('tu', oTu.value);
    if (oDen.value) q.set('den', oDen.value);
    if (oQ.value.trim()) q.set('q', oQ.value.trim());
    try {
      const r = await api<{ ds: DongKiemToan[]; tiep: number | null }>(`kiem-toan${q.toString() ? `?${q.toString()}` : ''}`);
      if (!tiep) ds.length = 0;
      noiVao(ds, r.ds);
      vung.replaceChildren(ds.length ? bang(['Lúc (UTC)', 'Người', 'Hành động', 'Đối tượng', 'Trước', 'Sau', ...(quyen.quanTri ? ['IP', 'Trình duyệt'] : []), ''], ds.map((d) => [
        d.luc, d.email, NHAN_KIEM_TOAN[d.hanhDong] ?? d.hanhDong, d.doiTuong ?? '', gon(d.truoc), gon(d.sau), ...(quyen.quanTri ? [d.ip ?? '', gon(d.ua)] : []),
        nut('Chi tiết', () => moChiTiet(`Kiểm toán #${d.id}`, [['Lúc (UTC)', d.luc], ['Người', d.email], ['Hành động', `${NHAN_KIEM_TOAN[d.hanhDong] ?? d.hanhDong} (${d.hanhDong})`], ['Đối tượng', d.doiTuong ?? '-'],
          ...(quyen.quanTri ? [['IP', d.ip ?? '-'], ['Trình duyệt', d.ua ?? '-']] as Array<[string, string]> : [])], [['Trước', d.truoc], ['Sau', d.sau]]), '', 'Xem đầy đủ giá trị trước / sau'),
      ])) : tao('p', { lop: 'tam', textContent: 'Không có dòng nào khớp.' }));
      them.replaceChildren(r.tiep ? nut('Xem cũ hơn', () => { void nap(r.tiep); }) : '');
    } catch (e) { vung.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  oQ.addEventListener('keydown', (e) => { if (e.key === 'Enter') void nap(null); });
  void nap(null);
  return tao('div', { lop: 'o' },
    tao('h3', { textContent: 'Nhật ký kiểm toán' }),
    tao('p', { lop: 'tam', textContent: 'Chặn, gỡ chặn, sửa hạn, đổi ngưỡng, đặt vai trò, xuất bản... - kèm giá trị trước / sau. Chỉ thêm, không sửa / xóa được; giữ 365 ngày. Mỗi 30 phút máy chủ NIÊM PHONG các dòng mới bằng chuỗi băm SHA-256 + bản sao không sửa được ở R2 - "Xác minh toàn vẹn" băm lại để phát hiện dòng bị sửa / xóa ngay cả khi kẻ xấu có quyền vào CSDL.' }),
    veXacMinh(api),
    tao('div', { lop: 'hang' }, oEmail, oHd, oTu, oDen, oQ, nut('Lọc', () => { void nap(null); }, 'chinh'), nut('Tải CSV', () => xuatCoCanhBao(`Xuất ${ds.length} dòng kiểm toán đang hiện ra CSV.`, quyen.quanTri, () => {
      taiVe(tenTep('kiem-toan', 'csv'), taoCsv([['id', 'Mã'], ['luc', 'Lúc (UTC)'], ['email', 'Người'], ['hanhDong', 'Hành động'], ['doiTuong', 'Đối tượng'], ['truoc', 'Trước'], ['sau', 'Sau'], ['ip', 'IP'], ['ua', 'Trình duyệt']], ds.map((d) => ({ ...d }))), 'text/csv;charset=utf-8');
    }), '', 'Xuất các dòng đang hiện ra CSV')),
    vung, them,
  );
};

// ---------------------------------------------------------------- Phase AN-B: liên kết ký
interface DongLienKet { ma: string; loai: string; duLieu: string; maTb: string | null; boi: string | null; hetHan: string; taoLuc: string; luotMo: number; dungLuc: string | null; thuHoiLuc: string | null; thuHoiBoi: string | null; thuHoiLyDo: string | null; conHan: boolean }
const veLienKet = (): HTMLElement[] => {
  const vung = tao('div');
  const bao = tao('p', { lop: 'tam' });
  bao.setAttribute('role', 'status');
  const moTa = (d: DongLienKet): string => {
    try {
      const o = JSON.parse(d.duLieu) as Record<string, unknown>;
      return d.loai === 'vi-tri' ? `x ${String(o.x)}, z ${String(o.z)}` : `${String(o.hanhDong)}${o.doiTuong ? ` - ${String(o.doiTuong)}` : ''}`;
    } catch { return ''; }
  };
  const trangThai = (d: DongLienKet): string => (d.thuHoiLuc ? `Đã thu hồi (${d.thuHoiBoi === 'thiet-bi' ? 'người tạo' : d.thuHoiBoi ?? ''}${d.thuHoiLyDo ? `: ${d.thuHoiLyDo}` : ''})` : d.dungLuc ? `Đã dùng ${d.dungLuc}` : d.conHan ? 'Còn hiệu lực' : 'Hết hạn');
  const thuHoi = (d: DongLienKet) => moHop(`Thu hồi liên kết ${d.ma.slice(0, 8)}...`, tao('div', {},
    tao('p', { lop: 'tam', textContent: 'Người mở liên kết này sau khi thu hồi sẽ bắt đầu ở chỗ mặc định. Lý do ghi vào nhật ký kiểm toán.' }),
    o('Lý do thu hồi', 'lyDo', '', { required: true, minLength: 3, maxLength: 200 })),
  async (f) => { await api(`lien-ket/${d.ma}/thu-hoi`, 'POST', { lyDo: gtForm(f, 'lyDo') }); bao.textContent = 'Đã thu hồi.'; await nap(); }, 'Thu hồi');
  const nap = async () => {
    try {
      const ds = await api<DongLienKet[]>('lien-ket');
      vung.replaceChildren(ds.length ? bang(['Mã', 'Loại', 'Nội dung', 'Tạo (UTC)', 'Hết hạn (UTC)', 'Lượt mở', 'Thiết bị / bởi', 'Trạng thái', ''], ds.map((d) => [
        `${d.ma.slice(0, 8)}...`, d.loai === 'vi-tri' ? 'Vị trí / mời phòng' : 'Thao tác một lần', moTa(d), d.taoLuc, d.hetHan, String(d.luotMo),
        d.maTb ? `#${d.maTb.slice(0, 4)}-${d.maTb.slice(4)}` : d.boi ?? '-', trangThai(d),
        quyen.anNinhChan && d.conHan ? nut('Thu hồi', () => thuHoi(d)) : '',
      ])) : tao('p', { lop: 'tam', textContent: 'Chưa có liên kết nào.' }));
    } catch (e) { vung.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  void nap();
  return [
    tao('h2', { textContent: 'Liên kết ký' }),
    tao('p', { lop: 'tam', textContent: 'Liên kết chia sẻ vị trí của người chơi (cũng là liên kết mời vào phòng chơi ở chỗ đó) và vé thao tác một lần của studio: mã ngẫu nhiên 128 bit + chữ ký máy chủ + hạn, không làm giả được. Thu hồi = liên kết ngừng hoạt động ngay. Gói thế giới / danh mục / địa danh của trò chơi cũng chỉ trả cho yêu cầu mang chữ ký 10 phút (bật / tắt ở "Chặn tự động" phía trên).' }),
    bao, vung,
  ];
};

// ---------------------------------------------------------------- Phase SEC1: báo cáo CSP / Trusted Types
interface DongBaoCaoCsp { cheDo: string; chiThi: string; chan: string; trang: string; tep: string; dong: number; mau: string; soLan: number; lanDau: string; lanCuoi: string }
const veBaoCaoCsp = (): HTMLElement[] => {
  const vung = tao('div');
  const nap = async () => {
    try {
      const ds = await api<DongBaoCaoCsp[]>('bao-cao-csp');
      vung.replaceChildren(ds.length ? bang(['Chế độ', 'Chỉ thị', 'Bị chặn', 'Trang', 'Tệp : dòng', 'Mẫu', 'Số lần', 'Lần đầu (UTC)', 'Lần cuối (UTC)'], ds.map((d) => [
        nhanCheDo(d.cheDo), d.chiThi, d.chan, d.trang, d.tep ? `${d.tep}${d.dong ? `:${d.dong}` : ''}` : '-', d.mau || '-', String(d.soLan), d.lanDau, d.lanCuoi,
      ])) : tao('p', { lop: 'tam', textContent: 'Chưa có báo cáo nào.' }));
    } catch (e) { vung.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  void nap();
  return [
    tao('h2', { textContent: 'Báo cáo CSP' }),
    tao('p', { lop: 'tam', textContent: 'Vi phạm chính sách nội dung (CSP) mà trình duyệt người chơi gửi về: "Đang chặn" = trình duyệt đã chặn thật (cần xem ngay - có thể là mã lạ chèn vào trang hoặc tài nguyên mới quên khai báo); "Theo dõi" = Trusted Types chế độ chỉ báo, CHƯA chặn - dùng để dọn các chỗ gán HTML thô trước khi bật chặn. Lấy mẫu 10 % lượt tải trang trò chơi, mọi trang studio; gom theo kiểu, không lưu IP. Kiểu không lặp lại sau 30 ngày tự xóa.' }),
    tao('div', { lop: 'hang' }, nut('Tải lại', () => { void nap(); })),
    vung,
  ];
};

const veAnNinh = async (khung: HTMLElement) => {
  const tk = await api<ThongKeAnNinh>('an-ninh/thong-ke');
  if (!qlCanhBao) apCanhBao(tk);
  const ci = veChanIpSec3(nguCanhChan(), () => ipCuaBan, () => choPhepHienTai);
  const noiDong: NoiDongAnNinh = {};
  // X2: thẻ con `/an-ninh/<con>` = cùng trang, cuộn tới phần đó (AN2-AN4 tách thành trang riêng).
  const phan = (id: string, ...con: HTMLElement[]) => { const d = tao('div', { lop: 'rong', id: `an-ninh-${id}` }, ...con); return d; };
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'An ninh' }), nut('Tải lại', () => { void veLai(); })),
    theCon('an-ninh'),
    // SEC2: KPI + biểu đồ + kênh trực tiếp (`an-ninh-truc-tiep.ts`, uPlot nạp trễ).
    veBangTrucTiep({ api, khiCoDong: (ds) => noiDong.chen?.(ds), locThietBi: (ma) => noiDong.locTb?.(ma), locMoc: (tu, den) => noiDong.locMoc?.(tu, den), coQuyenNguong: quyen.anNinhNguong }),
    phan('nguong', veNguongSec3(nguCanhChan(), tk.nguong, () => qlCanhBao?.kiem() ?? kiemCanhBao()), veKetNoi(nguCanhChan(), qlCanhBao?.nutAm() ?? tao('span'))),
    phan('chan-ip', ...ci.phan, veChoPhep(nguCanhChan(), (ds, ip) => { choPhepHienTai = ds; ipCuaBan = ip; })), phan('chan-thiet-bi', ...veChanThietBi()), phan('lien-ket', ...veLienKet()), phan('csp', ...veBaoCaoCsp()), phan('su-kien', veDongAnNinh(ci.dien, noiDong)), phan('kiem-toan', veKiemToan()), phan('san-sang', veSanSang(api)),
  );
};

// ---------------------------------------------------------------- Tài khoản studio (kế hoạch Q2)
const veTaiKhoan = async (khung: HTMLElement) => {
  const ds = await api<TaiKhoan[]>('tai-khoan');
  const ct = tao('div', { lop: 'chi-tiet-nc' });
  const xemChiTiet = async (email: string) => {
    try {
      const d = await api<{ email: string; dangNhap: Array<{ ip: string | null; quocGia: string | null; ua: string | null; ngay: string; luc: string; lanCuoi: string; soLan: number }>; thaoTac: Array<{ luc: string; hanhDong: string; doiTuong: string | null; chiTiet: string | null }> }>(`tai-khoan/${encodeURIComponent(email)}`);
      ct.replaceChildren(
        tao('div', { lop: 'hang' }, tao('h2', { textContent: `Tài khoản: ${d.email}` }), nut('Đóng', () => ct.replaceChildren())),
        tao('h3', { textContent: 'Đăng nhập (một dòng / IP / ngày VN, 90 ngày)' }),
        bang(['Ngày (VN)', 'Lần đầu (UTC)', 'Lần cuối (UTC)', 'Số lượt', 'IP / quốc gia', 'User-Agent'], d.dangNhap.map((x) => [x.ngay, x.luc, x.lanCuoi, String(x.soLan), `${x.ip ?? '-'} / ${x.quocGia ?? '-'}`, x.ua ?? ''])),
        tao('h3', { textContent: '50 thao tác gần nhất' }),
        bang(['Lúc (UTC)', 'Hành động', 'Đối tượng', 'Chi tiết'], d.thaoTac.map((x) => [x.luc, x.hanhDong, x.doiTuong ?? '', tao('pre', { textContent: x.chiTiet ?? '' })])),
      );
      ct.scrollIntoView({ block: 'start' });
    } catch (e) { ct.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Tài khoản studio' }), nut('Tải lại', () => { void veLai(); })),
    tao('p', { lop: 'tam', textContent: 'Ghi khi mở studio: lần đầu mỗi ngày mỗi IP, lần cuối cập nhật tối đa 10 phút một lần; giữ 90 ngày. Thu hồi vai trò có hiệu lực ngay ở yêu cầu kế tiếp (phiên Cloudflare Access vẫn còn nhưng mọi thao tác bị từ chối). Chủ sở hữu đặt bằng biến STUDIO_CHU - không thu hồi ở đây.' }),
    bang(['Email', 'Vai trò', 'Lần đầu (UTC)', 'Lần cuối (UTC)', 'Số ngày', 'Số IP', 'IP cuối', 'Thao tác', ''], ds.map((t) => {
      const ip = tao('span', { textContent: `${t.ipCuoi ?? '-'} / ${t.quocGiaCuoi ?? '-'}` });
      if (t.uaCuoi) ip.title = t.uaCuoi;
      return [
        t.email, t.vaiTro.length ? nhanVaiTroDs(t.vaiTro) : tao('span', { lop: 'an', textContent: t.chuSoHuu ? 'Chủ sở hữu (Quản trị)' : 'Không còn vai trò' }),
        t.lanDau ?? '-', t.lanCuoi ?? 'Chưa mở studio', String(t.soNgay), String(t.soIp), ip, `${t.soThaoTac}${t.thaoTacCuoi ? ` (cuối ${t.thaoTacCuoi})` : ''}`,
        tao('span', { lop: 'hang' }, nut('Chi tiết', () => { void xemChiTiet(t.email); }),
          t.vaiTro.length && !t.chuSoHuu && t.email !== toi.email ? nut('Thu hồi vai trò', () => xacNhan(`Thu hồi MỌI vai trò của ${t.email}? Người đó không thao tác được nữa cho tới khi được cấp lại.`, async () => { await api(`nguoi-dung/${encodeURIComponent(t.email)}`, 'PUT', { vaiTro: [] }); await veLai(); }, 'Thu hồi'), 'nguy') : null),
      ];
    })),
    ct,
  );
};

// ---------------------------------------------------------------- Người chơi & thiết bị (kế hoạch Q1)
// Lọc + phân trang PHÍA MÁY CHỦ (`/api/studio/nguoi-choi`); "đang chơi" từ Worker phòng qua Service Binding. IP thô là dữ liệu cá nhân -
// chỉ Quản trị / Giám sát mở được thẻ này; xem chi tiết một thiết bị được ghi nhật ký.
interface TrucTuyenNc { phong: string; ten: string; vao: number; soKetNoi: number }
interface DongNc {
  ma: string; ten: string; taoLuc: string; lanCuoi: string; ipCuoi: string | null; quocGia: string | null; heDieuHanh: string | null; trinhDuyet: string | null;
  phienBan: string | null; xoaLuc: string | null; khoaDen: string | null; lyDoKhoa: string | null; taiKhoan: string | null; tenTaiKhoan: string | null; nhaCungCap: string | null;
  soToCao: number; soCungIp: number; soNghi: number; online: TrucTuyenNc | null;
}
interface TrangNc { tong: number; trang: number; co: number; ds: DongNc[]; chon: Array<{ k: KhoaChon; v: string; n: number }>; trucTuyen: { coPhong: boolean; soThietBi: number; khach: number } }
interface ChiTietNc extends DongNc {
  ua: string | null; tkTaoLuc: string | null; coPhong: boolean;
  truyCap: Array<{ ngay: string; ip: string | null; ipBam: string; quocGia: string | null; asn: string | null; heDieuHanh: string | null; trinhDuyet: string | null; phienBan: string | null; soLan: number; dauLuc: string; luc: string }>;
  cungIp: Array<{ ma: string; ten: string; lanCuoi: string }>;
  toCao: Array<{ nguoiTo: string; lyDo: string; luc: string }>;
  khangNghi: Array<{ id: number; noiDung: string; luc: string; trangThai: string }>;
  tinHieu: Array<{ loai: string; chiTiet: string | null; luc: string }>;
  truyVet: Array<{ ma: string; trang: string; ip: string | null; quocGia: string | null; heDieuHanh: string | null; trinhDuyet: string | null; taoLuc: string }>;
  suKien: Array<{ id: number; loai: string; muc: string; ip: string | null; tuyen: string | null; luc: string }>;
  nhatKy: Array<{ id: number; luc: string; nguoi: string; hanhDong: string; chiTiet: string | null }>;
}
// Bộ lọc giữ qua các lần vẽ lại (thao tác xong -> vẽ lại đúng trang đang xem).
let locNc: LocNguoiChoi = { q: '', loc: [], chon: {}, trang: 1, co: 50 };
const COT_CSV: Array<[string, string]> = [
  ['ma', 'Mã thiết bị'], ['ten', 'Tên thiết bị'], ['trangThai', 'Trạng thái'], ['phong', 'Phòng'], ['tenTaiKhoan', 'Tài khoản'], ['nhaCungCap', 'Đăng nhập'],
  ['ipCuoi', 'IP cuối'], ['quocGia', 'Quốc gia'], ['heDieuHanh', 'Hệ điều hành'], ['trinhDuyet', 'Trình duyệt'], ['phienBan', 'Phiên bản'],
  ['taoLuc', 'Tạo lúc (UTC)'], ['lanCuoi', 'Lần cuối (UTC)'], ['khoaDen', 'Khóa tới (UTC)'], ['lyDoKhoa', 'Lý do khóa'], ['soToCao', 'Người tố cáo 30 ngày'],
  ['soCungIp', 'Thiết bị cùng IP'], ['soNghi', 'Tín hiệu DevTools 30 ngày'],
];
const maNgan = (ma: string) => tao('span', { lop: 'ma-ngan', textContent: `${ma.slice(0, 8)}…`, title: ma });
const nhanTrangThai = (d: DongNc): HTMLElement => tao('div', { lop: 'hang' },
  d.xoaLuc ? tao('span', { lop: 'nhan', textContent: 'Đã xóa' }) : null,
  d.online ? tao('span', { lop: 'nhan xanh', textContent: `Đang chơi · ${d.online.phong} · ${thoiLuong(Date.now() - d.online.vao)}` }) : null,
  d.khoaDen ? tao('span', { lop: 'nhan do', textContent: `Khóa tới ${d.khoaDen}`, title: d.lyDoKhoa ?? '' }) : null,
  !d.xoaLuc && !d.online && !d.khoaDen ? tao('span', { lop: 'tam', textContent: 'Không trực tuyến' }) : null,
);
const coNc = (d: DongNc): string => [d.soToCao ? `${d.soToCao} tố cáo` : '', d.soCungIp ? `${d.soCungIp} cùng IP` : '', d.soNghi ? `${d.soNghi} nghi DevTools` : ''].filter(Boolean).join(' · ') || '-';

const veNguoiChoi = async (khung: HTMLElement) => {
  const chanIp = veChanIpSec3(nguCanhChan(), () => ipCuaBan, () => choPhepHienTai, false);
  const vungDs = tao('div', { lop: 'ds-nc' });
  const vungChiTiet = tao('div', { lop: 'chi-tiet-nc' });
  const bao = tao('p', { lop: 'tam', role: 'status' } as Partial<HTMLParagraphElement>);
  const daChon = new Set<string>();
  let trang: TrangNc | null = null;

  // ---- bộ lọc
  const oTim = tao('input', { type: 'search', placeholder: 'Tên thiết bị / tài khoản, mã thiết bị, hoặc IP', maxLength: 80, value: locNc.q });
  oTim.setAttribute('aria-label', 'Tìm người chơi');
  const chip = BO_LOC.map((b) => {
    const x = tao('input', { type: 'checkbox', checked: locNc.loc.includes(b) });
    x.dataset.loc = b;
    return tao('label', { lop: 'chip' }, x, NHAN_BO_LOC[b]);
  });
  const hopChon = (Object.keys(NHAN_CHON) as KhoaChon[]).map((k) => { const s = tao('select'); s.dataset.k = k; s.setAttribute('aria-label', NHAN_CHON[k]); return s; });
  const oCo = tao('select');
  oCo.setAttribute('aria-label', 'Số dòng mỗi trang');
  for (const c of CO_TRANG) oCo.append(tao('option', { value: String(c), textContent: `${c} / trang`, selected: c === locNc.co }));
  const docLoc = (trangMoi = 1): LocNguoiChoi => ({
    q: oTim.value.trim(),
    loc: chip.map((l) => l.querySelector('input')!).filter((x) => x.checked).map((x) => x.dataset.loc as BoLoc),
    chon: Object.fromEntries(hopChon.filter((s) => s.value).map((s) => [s.dataset.k, s.value])),
    trang: trangMoi, co: Number(oCo.value),
  });

  // ---- thao tác hàng loạt
  const thanhHangLoat = tao('div', { lop: 'hang hang-loat' });
  const hangLoat = async (viec: string, them: Record<string, unknown> = {}) => {
    const r = await api<{ so: number; daDong?: number | null }>('nguoi-choi/hang-loat', 'POST', { ma: [...daChon], viec, ...them });
    bao.textContent = `Đã ${({ khoa: 'khóa', 'mo-khoa': 'mở khóa', da: 'đá khỏi phòng', xoa: 'xóa' } as Record<string, string>)[viec]} ${r.so} thiết bị${r.daDong ? ` (đóng ${r.daDong} kết nối phòng chơi)` : ''}.`;
    daChon.clear();
    await nap(locNc.trang);
  };
  const veThanh = () => {
    thanhHangLoat.hidden = !daChon.size;
    thanhHangLoat.replaceChildren(...[
      tao('b', { textContent: `Đã chọn ${daChon.size}` }),
      nut('Khóa...', () => moHop(`Khóa ${daChon.size} thiết bị`, tao('div', {},
        o('Số giờ khóa (1 - 8760)', 'gio', 24, { inputMode: 'numeric', required: true }), o('Lý do (người chơi nhìn thấy)', 'lyDo', '', { required: true, maxLength: 300 }),
        tao('p', { lop: 'tam', textContent: 'Thiết bị đang trong phòng chơi bị đưa ra ngay và thấy lý do.' }),
      ), async (f) => { await hangLoat('khoa', { gio: Number(gtForm(f, 'gio')), lyDo: gtForm(f, 'lyDo') }); }, 'Khóa'), 'nguy'),
      nut('Mở khóa', () => xacNhan(`Mở khóa ${daChon.size} thiết bị?`, () => hangLoat('mo-khoa'), 'Mở khóa')),
      nut('Đá khỏi phòng', () => xacNhan(`Đưa ${daChon.size} thiết bị ra khỏi phòng chơi nhiều người? (Họ vẫn chơi một mình; tải lại trang thì vào lại được - muốn chặn hẳn thì Khóa.)`, () => hangLoat('da'), 'Đá khỏi phòng')),
      quyen.quanTri ? nut('Xóa...', () => xacNhan(`XÓA ${daChon.size} thiết bị? Tên, tài khoản liên kết, lịch sử IP, tín hiệu, kháng nghị bị dọn; mã truy vết / sự kiện mất IP. Không hoàn tác được.`, () => hangLoat('xoa'), 'Xóa'), 'nguy') : null,
      nut('Bỏ chọn', () => { daChon.clear(); veBang(); }),
    ].filter((x): x is HTMLElement => x !== null));
  };

  // ---- bảng
  const veBang = () => {
    if (!trang) return;
    const t = trang;
    const tick = (d: DongNc) => {
      const x = tao('input', { type: 'checkbox', checked: daChon.has(d.ma), disabled: Boolean(d.xoaLuc) });
      x.setAttribute('aria-label', `Chọn ${d.ten}`);
      x.addEventListener('change', () => { if (x.checked) daChon.add(d.ma); else daChon.delete(d.ma); veThanh(); });
      return x;
    };
    const tongTrang = soTrang(t.tong, t.co);
    vungDs.replaceChildren(
      tao('p', { lop: 'tam', textContent: `${t.tong} thiết bị khớp bộ lọc · trang ${t.trang} / ${tongTrang}` }),
      bang(['', 'Thiết bị', 'Trạng thái', 'Tài khoản', 'IP / quốc gia', 'HĐH / trình duyệt', 'Phiên bản', 'Lần cuối (UTC)', 'Cờ', ''], t.ds.map((d) => [
        tick(d), tao('div', {}, tao('div', { textContent: d.ten }), maNgan(d.ma)), nhanTrangThai(d),
        d.taiKhoan ? `${d.tenTaiKhoan ?? ''} (${d.nhaCungCap ?? 'tài khoản'})` : 'Khách',
        `${d.ipCuoi ?? '-'} / ${d.quocGia ?? '-'}`, `${d.heDieuHanh ?? '-'} / ${d.trinhDuyet ?? '-'}`, d.phienBan ?? '-', d.lanCuoi, coNc(d),
        nut('Chi tiết', () => { void veChiTiet(d.ma); }),
      ]), { co: 0 }),
      tao('div', { lop: 'hang cuoi' },
        nut('Chọn cả trang', () => { for (const d of t.ds) if (!d.xoaLuc) daChon.add(d.ma); veBang(); }),
        Object.assign(nut('‹ Trước', () => { void nap(t.trang - 1); }), { disabled: t.trang <= 1 }),
        tao('span', { lop: 'tam', textContent: `Trang ${t.trang} / ${tongTrang}` }),
        Object.assign(nut('Sau ›', () => { void nap(t.trang + 1); }), { disabled: t.trang >= tongTrang }),
      ),
    );
    veThanh();
  };
  const nap = async (trangMoi = 1) => {
    locNc = { ...docLoc(trangMoi) };
    try {
      trang = await api<TrangNc>(`nguoi-choi?${thamSoLoc(locNc)}`);
      // Hộp chọn: giá trị thật từ máy chủ, giữ lựa chọn đang có.
      for (const s of hopChon) {
        const k = s.dataset.k as KhoaChon; const dang = locNc.chon[k] ?? '';
        s.replaceChildren(tao('option', { value: '', textContent: `${NHAN_CHON[k]}: tất cả` }), ...trang.chon.filter((c) => c.k === k).map((c) => tao('option', { value: c.v, textContent: `${c.v} (${c.n})`, selected: c.v === dang })));
        if (dang && s.value !== dang) s.append(tao('option', { value: dang, textContent: dang, selected: true }));
      }
      const tt = trang.trucTuyen;
      demOnline.textContent = tt.coPhong ? `Đang chơi: ${tt.soThietBi} thiết bị${tt.khach ? ` + ${tt.khach} kết nối chưa định danh` : ''}` : 'Chưa nối Worker phòng chơi - không biết ai đang chơi';
      demOnline.className = tt.coPhong ? 'nhan xanh' : 'nhan do';
      veBang();
    } catch (e) { vungDs.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  const demOnline = tao('span', { lop: 'nhan' });

  // ---- CSV (tối đa TRAN_XUAT dòng, đúng bộ lọc đang xem)
  const xuatCsv = () => xacNhan(`Xuất CSV tối đa ${TRAN_XUAT} thiết bị theo bộ lọc đang xem? Tệp chứa IP THÔ (dữ liệu cá nhân): chỉ lưu trên máy cơ quan, không gửi qua mạng xã hội, xóa khi xong việc. Lượt xuất được ghi nhật ký.`, async () => {
    const r = await api<{ tong: number; ds: DongNc[] }>(`nguoi-choi?${thamSoLoc({ ...docLoc(1), trang: 1 })}&xuat=1`);
    const dong = r.ds.map((d) => ({ ...d, trangThai: d.xoaLuc ? 'Đã xóa' : d.online ? 'Đang chơi' : d.khoaDen ? 'Đang khóa' : '', phong: d.online?.phong ?? '' }));
    taiVe(`nguoi-choi-${new Date().toISOString().slice(0, 10)}.csv`, taoCsv(COT_CSV, dong), 'text/csv;charset=utf-8');
    bao.textContent = `Đã xuất ${dong.length} / ${r.tong} thiết bị${r.tong > dong.length ? ` (cắt ở ${TRAN_XUAT} - lọc bớt để xuất phần còn lại)` : ''}.`;
  }, 'Xuất CSV');

  // ---- chi tiết một thiết bị
  const veChiTiet = async (ma: string) => {
    vungChiTiet.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang tải...' }));
    try {
      const d = await api<ChiTietNc>(`nguoi-choi/${encodeURIComponent(ma)}`);
      const lamXong = async () => { await veChiTiet(ma); await nap(locNc.trang); };
      const tt = (nhan: string, gt: Node | string | null) => [tao('dt', { textContent: nhan }), tao('dd', {}, gt ?? '-')];
      const thaoTac = d.xoaLuc ? tao('p', { lop: 'tam', textContent: `Thiết bị đã bị xóa lúc ${d.xoaLuc} (UTC).` }) : tao('div', { lop: 'hang' },
        nut('Sửa tên', () => moHop('Sửa tên thiết bị', tao('div', {}, o('Tên thiết bị (2 - 40 ký tự, cùng bộ lọc từ cấm của trò chơi)', 'ten', d.ten, { required: true, maxLength: 40 })),
          async (f) => { await api(`nguoi-choi/${encodeURIComponent(ma)}/ten`, 'PUT', { ten: gtForm(f, 'ten') }); await lamXong(); })),
        d.khoaDen
          ? nut('Mở khóa', () => xacNhan('Mở khóa thiết bị này ngay?', async () => { await api(`thiet-bi/${encodeURIComponent(ma)}/khoa`, 'PUT', { gio: 0 }); await lamXong(); }, 'Mở khóa'))
          : nut('Khóa có hạn...', () => moHop(`Khóa thiết bị: ${d.ten}`, tao('div', {},
            o('Số giờ khóa (1 - 8760)', 'gio', 24, { inputMode: 'numeric', required: true }), o('Lý do (người chơi nhìn thấy)', 'lyDo', '', { required: true, maxLength: 300 }),
          ), async (f) => { await api(`thiet-bi/${encodeURIComponent(ma)}/khoa`, 'PUT', { gio: Number(gtForm(f, 'gio')), lyDo: gtForm(f, 'lyDo') }); await lamXong(); }, 'Khóa'), 'nguy'),
        d.online ? nut('Đá khỏi phòng', () => xacNhan(`Đưa "${d.ten}" ra khỏi phòng ${d.online!.phong}?`, async () => { const r = await api<{ daDong: number | null }>(`nguoi-choi/${encodeURIComponent(ma)}/da`, 'POST', {}); bao.textContent = `Đã đóng ${r.daDong ?? 0} kết nối.`; await lamXong(); }, 'Đá khỏi phòng')) : null,
        quyen.anNinhChan && d.ipCuoi ? nut('Chặn IP của nó', () => chanIp.dien(d.ipCuoi!)) : null,
        quyen.quanTri ? nut('Xóa thiết bị...', () => xacNhan(`XÓA "${d.ten}"? Tên, tài khoản liên kết, lịch sử IP, tín hiệu, kháng nghị bị dọn; mã truy vết / sự kiện mất IP; đang chơi thì bị đưa ra. Người chơi tải lại trang sẽ thành thiết bị MỚI. Không hoàn tác được.`, async () => { await api(`nguoi-choi/${encodeURIComponent(ma)}`, 'DELETE'); await lamXong(); }, 'Xóa'), 'nguy') : null,
      );
      vungChiTiet.replaceChildren(
        tao('div', { lop: 'hang' }, tao('h2', { textContent: `Thiết bị: ${d.ten}` }), nut('Đóng', () => vungChiTiet.replaceChildren())),
        tao('dl', { lop: 'tt-nc' },
          ...tt('Mã thiết bị', tao('code', { textContent: d.ma })), ...tt('Trạng thái', nhanTrangThai(d)),
          ...tt('Tài khoản', d.taiKhoan ? `${d.tenTaiKhoan ?? ''} - ${d.nhaCungCap ?? ''} (${d.taiKhoan}, tạo ${d.tkTaoLuc ?? '?'})` : 'Khách (chưa đăng nhập)'),
          ...tt('Tạo / lần cuối (UTC)', `${d.taoLuc} / ${d.lanCuoi}`), ...tt('IP cuối / quốc gia', `${d.ipCuoi ?? '-'} / ${d.quocGia ?? '-'}`),
          ...tt('HĐH / trình duyệt / phiên bản', `${d.heDieuHanh ?? '-'} / ${d.trinhDuyet ?? '-'} / ${d.phienBan ?? '-'}`), ...tt('User-Agent lúc tạo', d.ua),
          ...tt('Khóa', d.khoaDen ? `tới ${d.khoaDen} - ${d.lyDoKhoa ?? ''}` : 'Không'),
          ...tt('Phòng chơi', d.coPhong ? (d.online ? `${d.online.phong}, ${thoiLuong(Date.now() - d.online.vao)}${d.online.soKetNoi > 1 ? ` (${d.online.soKetNoi} kết nối)` : ''}` : 'Không trực tuyến') : 'Không hỏi được Worker phòng'),
        ),
        thaoTac,
        tao('h3', { textContent: 'Lịch sử truy cập (gộp theo ngày giờ VN + IP; IP thô xóa sau 90 ngày)' }),
        bang(['Ngày', 'IP / quốc gia / nhà mạng', 'HĐH / trình duyệt', 'Phiên bản', 'Số lần', 'Đầu / cuối (UTC)'], d.truyCap.map((x) => [
          x.ngay, `${x.ip ?? `(đã xóa, băm ${x.ipBam})`} / ${x.quocGia ?? '-'} / ${x.asn ?? '-'}`, `${x.heDieuHanh ?? '-'} / ${x.trinhDuyet ?? '-'}`, x.phienBan ?? '-', String(x.soLan), `${x.dauLuc} / ${x.luc}`,
        ])),
        tao('h3', { textContent: 'Thiết bị khác cùng IP cuối' }),
        bang(['Thiết bị', 'Lần cuối (UTC)', ''], d.cungIp.map((x) => [x.ten, x.lanCuoi, nut('Xem', () => { void veChiTiet(x.ma); })])),
        tao('h3', { textContent: 'Bị tố cáo' }),
        bang(['Lúc (UTC)', 'Lý do', 'Người tố (mã)'], d.toCao.map((x) => [x.luc, x.lyDo, maNgan(x.nguoiTo)])),
        tao('h3', { textContent: 'Kháng nghị' }),
        bang(['Lúc (UTC)', 'Nội dung', 'Trạng thái'], d.khangNghi.map((x) => [x.luc, x.noiDung, x.trangThai])),
        tao('h3', { textContent: 'Tín hiệu bất thường từ trình duyệt' }),
        bang(['Lúc (UTC)', 'Loại', 'Chi tiết'], d.tinHieu.map((x) => [x.luc, x.loai, tao('pre', { textContent: x.chiTiet ?? '' })])),
        tao('h3', { textContent: 'Mã truy vết (mỗi phiên chơi)' }),
        bang(['Mã', 'Trang', 'IP / quốc gia', 'HĐH / trình duyệt', 'Lúc (UTC)'], d.truyVet.map((x) => [`#${x.ma.slice(0, 4)}-${x.ma.slice(4)}`, x.trang, `${x.ip ?? '-'} / ${x.quocGia ?? '-'}`, `${x.heDieuHanh ?? '-'} / ${x.trinhDuyet ?? '-'}`, x.taoLuc])),
        tao('h3', { textContent: 'Sự kiện an ninh' }),
        bang(['Lúc (UTC)', 'Mức', 'Loại', 'IP', 'Tuyến'], d.suKien.map((x) => [x.luc, nhanMucSuKien(x.muc), nhanLoaiSuKien(x.loai), x.ip ?? '-', x.tuyen ?? ''])),
        tao('h3', { textContent: 'Nhật ký quản trị về thiết bị này' }),
        bang(['Lúc (UTC)', 'Người', 'Hành động', 'Chi tiết'], d.nhatKy.map((x) => [x.luc, x.nguoi, x.hanhDong, tao('pre', { textContent: x.chiTiet ?? '' })])),
      );
      vungChiTiet.scrollIntoView({ block: 'start' });
    } catch (e) { vungChiTiet.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };

  oTim.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); void nap(1); } });
  for (const l of chip) l.querySelector('input')!.addEventListener('change', () => { void nap(1); });
  for (const s of [...hopChon, oCo]) s.addEventListener('change', () => { void nap(1); });
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Người chơi & thiết bị' }), demOnline,
      nut('Tải lại', () => { void nap(locNc.trang); }), nut('Xuất CSV', xuatCsv)),
    tao('p', { lop: 'tam', textContent: 'Mỗi thiết bị là một trình duyệt (mã ngẫu nhiên trong cookie); đăng nhập Google gắn thiết bị vào tài khoản. "Đang chơi" = đang trong phòng chơi nhiều người (chơi một mình không hiện). IP / quốc gia / nhà mạng ghi mỗi lần mở trò chơi hoặc vào phòng, gộp theo ngày; IP thô xóa sau 90 ngày (tìm theo IP vẫn được nhờ bản băm). Email Google KHÔNG được lưu (trò chơi chỉ xin quyền tên hiển thị) - tìm theo tên tài khoản.' }),
    tao('div', { lop: 'hang' }, oTim, nut('Tìm', () => { void nap(1); }, 'chinh')),
    tao('div', { lop: 'hang loc-nc' }, ...chip),
    tao('div', { lop: 'loc-chon' }, ...hopChon, oCo),
    bao, thanhHangLoat, vungDs, vungChiTiet,
    ...chanIp.phan,
  );
  await nap(locNc.trang);
};

// ---------------------------------------------------------------- Nhật ký
const veNhatKy = async (khung: HTMLElement) => {
  const ds: Array<{ id: number; luc: string; nguoi: string; hanhDong: string; doiTuong: string | null; chiTiet: string | null }> = [];
  const vung0 = tao('div');
  const them = tao('p');
  const nap = async () => {
    const moi = await api<typeof ds>(`nhat-ky${ds.length ? `?truoc=${ds[ds.length - 1].id}` : ''}`);
    noiVao(ds, moi);
    vung0.replaceChildren(bang(['Lúc (UTC)', 'Người', 'Hành động', 'Đối tượng', 'Chi tiết'], ds.map((x) => [x.luc, x.nguoi, x.hanhDong, x.doiTuong ?? '', tao('pre', { textContent: x.chiTiet ?? '' })]), { co: 0 }));
    them.replaceChildren(moi.length === 100 ? nut('Xem cũ hơn', () => { void nap(); }) : tao('span', { lop: 'tam', textContent: 'Hết nhật ký.' }));
  };
  khung.append(tao('h2', { textContent: 'Nhật ký quản trị (chỉ thêm, không sửa / xóa được)' }), vung0, them);
  await nap();
};

// ---------------------------------------------------------------- Người dùng
const veNguoiDung = async (khung: HTMLElement) => {
  const d = await api<{ chuSoHuu: string[]; nguoiDung: Array<{ email: string; vaiTro: VaiTro[] }> }>('nguoi-dung');
  // Đợt 9 Q18: PHẠM VI khu vực (giao ở World Editor - bảng vùng, "Giao phạm vi").
  const pv = await api<Array<{ email: string; vong: unknown[]; ghiChu: string | null }>>('pham-vi').catch(() => []);
  const formVaiTro = (email: string | null, co: readonly VaiTro[]) => tao('div', {},
    email ? tao('p', { textContent: email }) : o('Email (đúng email đăng nhập Cloudflare Access)', 'email', '', { type: 'email', required: true }),
    ...(Object.keys(nhanVaiTro) as VaiTro[]).map((v) => tich(nhanVaiTro[v], `vt-${v}`, co.includes(v))),
    tao('p', { lop: 'tam', textContent: 'Người đó còn phải có trong danh sách email của ứng dụng Cloudflare Access thì mới mở được studio.' }),
  );
  const luu = (email: string | null) => async (f: HTMLFormElement) => {
    const e = email ?? gtForm(f, 'email');
    await api(`nguoi-dung/${encodeURIComponent(e)}`, 'PUT', { vaiTro: (Object.keys(nhanVaiTro) as VaiTro[]).filter((v) => tichForm(f, `vt-${v}`)) });
    await veLai();
  };
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Người dùng studio' }), nut('Cấp vai trò cho email mới', () => moHop('Cấp vai trò', formVaiTro(null, []), luu(null)))),
    tao('p', { lop: 'tam', textContent: `Chủ sở hữu (luôn là Quản trị, đặt bằng biến STUDIO_CHU của Worker): ${d.chuSoHuu.join(', ') || '(chưa đặt)'}` }),
    bang(['Email', 'Vai trò', 'Phạm vi', ''], d.nguoiDung.map((n) => [n.email, nhanVaiTroDs(n.vaiTro), (() => { const x = pv.find((q) => q.email === n.email); return x ? tao('span', {}, `${x.ghiChu ?? 'Khu vực'} (${x.vong.length} đỉnh) `, nut('Bỏ', () => xacNhan(`Bỏ phạm vi của ${n.email}? (được sửa toàn xã)`, async () => { await api(`pham-vi/${encodeURIComponent(n.email)}`, 'DELETE', {}); await veLai(); }, 'Bỏ'))) : 'Toàn xã'; })(), tao('div', { lop: 'hang' },
      nut('Đổi vai trò', () => moHop(`Vai trò: ${n.email}`, formVaiTro(n.email, n.vaiTro), luu(n.email))),
      nut('Gỡ hết', () => xacNhan(`Gỡ mọi vai trò của ${n.email}?`, async () => { await api(`nguoi-dung/${encodeURIComponent(n.email)}`, 'PUT', { vaiTro: [] }); await veLai(); }, 'Gỡ'), 'nguy'),
    )])),
  );
};

// ---------------------------------------------------------------- khung trang
/** ST7: phụ thuộc của trang "Lược đồ & Danh mục" (`luoc-do-trang.ts`). */
const PT_LD: PhuThuocLd = { api, moHop, thongBao, bang: (cot, dong) => bang(cot, dong) };
/** ST8: phụ thuộc của trang "Giá dịch vụ" (`dich-vu-trang.ts`) - quyền sửa đọc lúc vẽ. */
const ptDv = (): PhuThuocDv => ({ api, moHop, thongBao, bang: (cot, dong) => bang(cot, dong), kpi, xacNhan, veLai, sua: coTheSua() });
/** ST9: phụ thuộc của trang "Tài sản & Nhiệm vụ" (`tai-san-trang.ts`) - ô ảnh dùng chung trang Địa danh. */
const ptTs = (): PhuThuocTs => ({ api, moHop, thongBao, bang: (cot, dong) => bang(cot, dong), kpi, xacNhan, veLai, anh: DAC_BIET.anh, sua: coTheSua(), xuatBan: quyen.xuatBan });
/** ST6: phụ thuộc của trang NPC / câu hỏi / luật (`npc-trang.ts`) - quyền đọc từ máy chủ trong dữ liệu trang. */
const ptNd = (): PhuThuocNd => ({ api, moHop, thongBao, bang: (cot, dong) => bang(cot, dong), kpi, veLai });
const MUC: Array<{ ma: string; nhan: string; ve: (k: HTMLElement) => Promise<void>; duoc: () => boolean }> = [
  { ma: 'dia-danh', nhan: 'Địa danh', ve: veDiaDanh, duoc: () => true },
  { ma: 'don-vi', nhan: 'Cơ quan, đơn vị', ve: veDonVi, duoc: () => true },
  { ma: 'noi-dung', nhan: 'Nội dung trò chơi', ve: (k) => { k.append(theCon('noi-dung')); return dangCon ? veTrangNd(k, ptNd(), dangCon) : veNoiDung(k); }, duoc: () => true },
  { ma: 'dich-vu', nhan: 'Giá dịch vụ', ve: (k) => { k.append(theCon('dich-vu')); return dangCon === 'nhan-su' ? veTrangNhanSu(k, ptDv()) : veTrangDichVu(k, ptDv()); }, duoc: () => true },
  { ma: 'tai-san', nhan: 'Tài sản & Nhiệm vụ', ve: (k) => { k.append(theCon('tai-san')); return veTrangTaiSan(k, ptTs(), dangCon); }, duoc: () => true },
  { ma: 'sao-luu', nhan: 'Sao lưu', ve: veSaoLuu, duoc: () => quyen.quanTri },
  { ma: 'the-gioi', nhan: 'Thế giới', ve: veTheGioi, duoc: () => quyen.xuatBan },
  { ma: 'luoc-do', nhan: 'Lược đồ & Danh mục', ve: (k) => (dangCon === 'danh-muc' ? veTrangDanhMuc(k, PT_LD) : veTrangLuocDo(k, PT_LD)), duoc: () => quyen.quanTri },
  { ma: 'bao-sai', nhan: 'Góp ý cảnh báo', ve: veBaoSai, duoc: () => quyen.sua || quyen.giamSat },
  { ma: 'bao-loi', nhan: 'Lỗi trò chơi', ve: veBaoLoi, duoc: () => quyen.giamSat },
  { ma: 'dang-ky', nhan: 'Nhận tin phát hành', ve: veDangKy, duoc: () => quyen.quanTri },
  { ma: 'giam-sat', nhan: 'Giám sát', ve: veGiamSat, duoc: () => quyen.giamSat },
  { ma: 'nguoi-choi', nhan: 'Người chơi', ve: veNguoiChoi, duoc: () => quyen.giamSat },
  { ma: 'bao-mat', nhan: 'Bảo mật', ve: veBaoMat, duoc: () => quyen.quanTri || quyen.giamSat },
  { ma: 'an-ninh', nhan: 'An ninh', ve: veAnNinh, duoc: () => quyen.anNinhXem },
  { ma: 'nhat-ky', nhan: 'Nhật ký', ve: veNhatKy, duoc: () => quyen.giamSat },
  { ma: 'nguoi-dung', nhan: 'Người dùng', ve: veNguoiDung, duoc: () => quyen.quanTri },
  { ma: 'tai-khoan', nhan: 'Tài khoản studio', ve: veTaiKhoan, duoc: () => quyen.quanTri },
];
// X2: history routing - `/<the>` (+ `/<the>/<con>`), lõi `loi/dinh-tuyen-studio.ts`; máy chủ trả quan-tri.html cho đường đã liệt kê.
let dangMo = '';
let dangCon = '';
const mucCua = (ma: string) => MUC.find((m) => m.ma === ma && m.duoc());
const theCon = (ma: TheQt): HTMLElement => {
  const ds = CON_QT[ma] ?? {};
  const lk = (con: string, nhan: string) => {
    const a = tao('a', { href: duongCua(ma, con), textContent: nhan });
    if (con === dangCon) a.setAttribute('aria-current', 'page');
    return a;
  };
  return tao('nav', { lop: 'the-con' }, lk('', 'Tổng quan'), ...Object.entries(ds).map(([c, n]) => lk(c, n)));
};
const veLai = async (): Promise<void> => {
  // SEC2: rời / vẽ lại thẻ An ninh -> đóng kênh trực tiếp cũ ngay (veAnNinh mở kênh mới).
  dongBangTrucTiep();
  const muc = mucCua(dangMo) ?? MUC[0];
  if (muc.ma !== dangMo) dangCon = '';
  dangMo = muc.ma;
  for (const a of hoi('#the').querySelectorAll<HTMLAnchorElement>('a[data-ma]')) {
    if (a.dataset.ma === muc.ma) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const nhanCon = CON_QT[muc.ma as TheQt]?.[dangCon] ?? '';
  document.title = tieuDeQt(muc.nhan, nhanCon);
  hoi('#tieu-de-muc').textContent = [NHOM_QT.find((n) => n.the.includes(muc.ma as TheQt))?.nhan, muc.nhan, nhanCon].filter(Boolean).join(' › ');
  hoi('#canh-bao').hidden = true;
  const khung = tao('div');
  try { await muc.ve(khung); } catch (e) { khung.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  hoi('#noi-dung').replaceChildren(khung);
  if (dangCon) document.getElementById(`${muc.ma}-${dangCon}`)?.scrollIntoView({ block: 'start' });
  // Thẻ không có quyền / đường gốc: giữ đường gốc; còn lại đưa thanh địa chỉ về đúng thẻ đang hiện.
  const t = khopDuong(location.pathname);
  if (t?.ma && (t.ma !== muc.ma || t.con !== dangCon)) try { history.replaceState(null, '', duongCua(muc.ma, dangCon)); } catch { /* trang thử */ }
};
/** Áp đường dẫn hiện tại (lúc mở trang, Back / Forward). Đường lạ (chỉ gặp ở máy dev - Pages trả 404 trước) -> báo 404 trong trang. */
const theoDuong = async (): Promise<void> => {
  const t = khopDuong(location.pathname);
  if (!t) {
    document.title = tieuDeQt('Không tìm thấy');
    hoi('#noi-dung').replaceChildren(tao('div', {}, tao('h2', { textContent: 'Không tìm thấy (404)' }), tao('p', { lop: 'tam', textContent: 'Không có mục quản trị ở đường dẫn này.' })));
    return;
  }
  dangMo = t.ma; dangCon = t.con;
  await veLai();
};
const diToi = (duong: string, doiFocus = false): void => {
  if (duong !== location.pathname) history.pushState(null, '', duong);
  dongThanhBen();
  void theoDuong().then(() => { if (doiFocus) hoi('#noi-dung').focus({ preventScroll: true }); });
  if (!dangCon) scrollTo(0, 0);
};
const thanhBen = hoi('#thanh-ben');
const nutMenu = hoi<HTMLButtonElement>('#nut-menu');
const HEP = matchMedia('(max-width: 767px)');
const KHOA_THU_GON = 'nc3d-qt-thu-gon';
const datThanhBen = (mo: boolean) => {
  document.body.classList.toggle('thu-gon', !mo);
  nutMenu.setAttribute('aria-expanded', String(mo));
};
const dongThanhBen = () => { if (HEP.matches) datThanhBen(false); };
nutMenu.addEventListener('click', () => {
  const mo = document.body.classList.contains('thu-gon');
  datThanhBen(mo);
  if (!HEP.matches) try { localStorage.setItem(KHOA_THU_GON, mo ? '0' : '1'); } catch { /* chế độ riêng tư */ }
});
const apThanhBen = () => { let thuGon = false; try { thuGon = localStorage.getItem(KHOA_THU_GON) === '1'; } catch { /* */ } datThanhBen(!HEP.matches && !thuGon); };
apThanhBen();
HEP.addEventListener('change', apThanhBen);
// Ngăn kéo (< 768 px): bấm lớp mờ phủ ngoài thanh bên thì đóng.
hoi('.vung-chinh').addEventListener('click', (e) => { if (e.target === e.currentTarget) dongThanhBen(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && HEP.matches && !document.body.classList.contains('thu-gon')) datThanhBen(false); });
// Bấm liên kết nội bộ tới thẻ quản trị: đổi đường không nạp lại trang (Ctrl / giữa chuột: để trình duyệt mở tab mới).
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || a.target || a.origin !== location.origin || !khopDuong(a.pathname)) return;
  e.preventDefault();
  diToi(a.pathname, true);
});
addEventListener('popstate', () => { void theoDuong(); });

const ganTim = () => {
  const o = hoi<HTMLInputElement>('#tim-muc');
  const ds = MUC.filter((m) => m.duoc());
  hoi('#ds-muc').replaceChildren(...ds.map((m) => tao('option', { value: m.nhan })));
  hoi<HTMLFormElement>('#tim').addEventListener('submit', (e) => {
    e.preventDefault();
    const m = timThe(ds, o.value);
    if (!m) { thongBao(`Không có mục "${o.value}".`, true); return; }
    o.value = ''; o.blur();
    diToi(duongCua(m.ma), true);
  });
  // Phím "/" ở ngoài ô nhập -> ô tìm.
  addEventListener('keydown', (e) => {
    const dich = e.target as HTMLElement;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(dich.tagName) && !dich.isContentEditable) { e.preventDefault(); o.focus(); }
  });
};

const khoiDong = async () => {
  // Dấu trang cũ `/#the-gioi` -> `/the-gioi` (không thêm mục lịch sử).
  const cu = tuHashCu(location.hash);
  if (cu) try { history.replaceState(null, '', cu); } catch { /* trang thử */ }
  try { toi = await api<Toi>('toi'); } catch (e) {
    const ma = e instanceof LoiApi ? e.ma : 0;
    hoi('#ai').textContent = ma === 401 ? 'Chưa đăng nhập - tải lại trang để qua màn đăng nhập Cloudflare Access.' : (e as Error).message;
    hoi('#noi-dung').replaceChildren(tao('p', { lop: 'loi', textContent: hoi('#ai').textContent }));
    return;
  }
  quyen = quyenCua(toi.vaiTro);
  hoi('#ai').textContent = toi.email;
  hoi('#vai-tro').textContent = nhanVaiTroDs(toi.vaiTro);
  hoi('#chu-cai').textContent = toi.email.slice(0, 1).toUpperCase();
  const the = hoi('#the');
  for (const n of NHOM_QT) {
    const ds = n.the.map((ma) => mucCua(ma)).filter((m): m is (typeof MUC)[number] => Boolean(m));
    if (!ds.length) continue;
    const nhom = tao('details', { lop: 'nhom', open: true }, tao('summary', { textContent: n.nhan }));
    for (const m of ds) {
      const a = tao('a', { href: duongCua(m.ma) }, tao('span', { textContent: m.nhan }), m.ma === 'an-ninh' ? tao('span', { lop: 'so', hidden: true }) : null);
      a.dataset.ma = m.ma;
      nhom.append(a);
    }
    the.append(nhom);
  }
  ganTim();
  // Q2: banner đỏ khi vượt ngưỡng an ninh (60 phút) - kiểm ngay + 5 phút một lần.
  // SEC3: cảnh báo lưu ở máy chủ, giữ tới khi xác nhận (banner + toast + tiêu đề + âm báo) - Worker cũ thì quay về banner Q2.
  if (quyen.anNinhXem) {
    hoi('#canh-bao').before(bannerAnNinh);
    qlCanhBao = taoQuanLyCanhBao(nguCanhChan(), kiemCanhBao, (n) => {
      const so = hoi('#the').querySelector<HTMLElement>('a[data-ma="an-ninh"] .so');
      if (so) { so.textContent = n ? String(n) : ''; so.hidden = !n; }
    });
    bannerAnNinh.before(qlCanhBao.banner);
    qlCanhBao.khoiDong();
  }
  await theoDuong();
};
void khoiDong();
// Kế hoạch B1: thủy vân trên studio (khi quản trị chọn trang "Studio") - cùng cấu hình với trò chơi.
setTimeout(() => { void import('../bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: 'studio', phienBan: __PHIEN_BAN__, nguon: m.nguonStudio() })).catch(() => undefined); }, 1500);
