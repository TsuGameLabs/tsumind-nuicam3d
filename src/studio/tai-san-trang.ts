/**
 * ST9 (13/11/2026) - TRANG QUẢN TRỊ "TÀI SẢN & NHIỆM VỤ" (`/tai-san` vật phẩm, `/tai-san/san-pham`, `/tai-san/nhiem-vu`,
 * `/tai-san/xuat-ban`). Lõi `src/loi/tai-san.ts`, tuyến `workers/api/src/tai-san.ts`.
 *
 * Form của cả ba loại sinh từ LƯỢC ĐỒ ST7 (`form-dong.ts`); trường 'dac-biet' có điều khiển riêng ở đây: ảnh (tải R2 - dùng chung
 * trang Địa danh), mô hình 3D (thư viện mô hình), mục Giá dịch vụ ST8, danh hiệu sẵn có, và TRÌNH SOẠN BƯỚC nhiệm vụ (thêm / sắp xếp /
 * xóa bước; tọa độ lấy nhanh từ địa danh). Sửa ở đây CHƯA tới người chơi - thẻ "Xuất bản" ghi tất cả vào gói nội dung.
 */
import {
  BUOC_TOI_DA, LOAI_BUOC, NHAN_LOAI_BUOC, NHAN_TRANG_THAI_LICH, type Buoc, type LoaiBuoc, type LoaiTaiSan, type NhiemVu, type SanPham,
  type TrangThaiLich, type VatPhamTg,
} from '../loi/tai-san';
import { ngayHienThi } from '../loi/gia-dich-vu';
import { nhanDanhMuc, type DuLieuLuocDo } from '../loi/luoc-do-form';
import { dungFormDong, type VeDacBiet } from './form-dong';

export interface PhuThuocTs {
  api: <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;
  moHop: (tieuDe: string, than: HTMLElement, luu: (f: HTMLFormElement) => Promise<void>, nhanLuu?: string) => void;
  thongBao: (chu: string, loi?: boolean) => void;
  bang: (cot: string[], dong: Array<Array<Node | string>>) => HTMLElement;
  kpi: (ds: Array<[nhan: string, gt: number | string, mau?: 'xanh' | 'do' | 'vang']>) => HTMLElement;
  xacNhan: (cau: string, lam: () => Promise<void>, nhanLuu?: string) => void;
  veLai: () => Promise<void>;
  /** Ô tải ảnh của trang Địa danh (R2). */
  anh: VeDacBiet;
  sua: boolean; xuatBan: boolean;
}

const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null | false>): HTMLElementTagNameMap[K] => {
  const { lop, ...tt } = o;
  const e = Object.assign(document.createElement(the), tt);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null && c !== false) e.append(c);
  return e;
};
const nut = (nhan: string, bam: () => void, lop = '') => { const b = tao('button', { type: 'button', textContent: nhan, lop }); b.addEventListener('click', bam); return b; };

type Lich = { trangThai: TrangThaiLich };
type VpDs = VatPhamTg & Lich & { dungBoi: string[] };
type NvDs = NhiemVu & Lich;
interface DuTs {
  homNay: string; vatPham: VpDs[]; sanPham: SanPham[]; nhiemVu: NvDs[];
  danhHieu: Array<{ ma: string; ten: string }>; dichVu: Array<{ ma: string; ten: string; hienThi: boolean }>; moHinh: Array<{ ma: string; ten: string; nhom: string }>;
  xuatBan: { phienBan: number; luc: string; nguoi: string | null } | null;
}
interface DiaDanhGon { ma: string; ten: string; viDo: number; kinhDo: number }

const nhanLich = (t: TrangThaiLich) => tao('span', { lop: `nhan${t === 'dang-bat' ? ' xanh' : t === 'da-tat' ? ' do' : ''}`, textContent: NHAN_TRANG_THAI_LICH[t] });
const chuLich = (m: { batTu: string | null; tatSau: string | null }) => (m.batTu || m.tatSau ? `${m.batTu ? ngayHienThi(m.batTu) : '...'} - ${m.tatSau ? ngayHienThi(m.tatSau) : '...'}` : 'Luôn bật');

/** Dropdown chọn một mã (trường 'dac-biet'): `ds` = [mã, nhãn]; ô trống = null. */
const chonMa = (nhan: string, gt: unknown, doi: (v: unknown) => void, ds: Array<[string, string]>, nhanRong: string): HTMLElement => {
  const s = tao('select', {});
  s.append(tao('option', { value: '', textContent: nhanRong }));
  for (const [ma, ten] of ds) s.append(tao('option', { value: ma, textContent: ten, selected: ma === gt }));
  // Mã cũ không còn trong danh sách (đã xóa / ẩn) vẫn hiện để không mất âm thầm khi lưu.
  if (typeof gt === 'string' && gt && !ds.some(([ma]) => ma === gt)) s.append(tao('option', { value: gt, textContent: `${gt} (không còn)`, selected: true }));
  s.addEventListener('change', () => doi(s.value || null));
  return tao('label', {}, nhan, s);
};

// ------------------------------------------------------------------------------------------------ trình soạn bước nhiệm vụ
interface BuocTho { loai: LoaiBuoc; moTa: string; viDo: string; kinhDo: string; banKinh: string; npc: string; cauHoi: string; luaChon: string[]; dapAn: number; vatPham: string }
const tuBuoc = (b: Partial<Buoc> & { loai?: string }): BuocTho => {
  const o = b as Record<string, unknown>;
  return {
    loai: (LOAI_BUOC as readonly string[]).includes(String(o.loai)) ? o.loai as LoaiBuoc : 'toi-diem', moTa: String(o.moTa ?? ''),
    viDo: o.viDo === undefined ? '' : String(o.viDo), kinhDo: o.kinhDo === undefined ? '' : String(o.kinhDo), banKinh: String(o.banKinh ?? 20),
    npc: String(o.npc ?? ''), cauHoi: String(o.cauHoi ?? ''), luaChon: [0, 1, 2, 3].map((i) => String((o.luaChon as string[] | undefined)?.[i] ?? '')),
    dapAn: Number(o.dapAn ?? 0), vatPham: String(o.vatPham ?? ''),
  };
};
/** Bản thô -> thân gửi máy chủ (lựa chọn trống bị bỏ, đáp án dời theo). Máy chủ kiểm lại (`kiemBuoc`). */
export const xuatBuoc = (b: BuocTho): Record<string, unknown> => {
  const moTa = b.moTa.trim() || null;
  switch (b.loai) {
    case 'toi-diem': case 'chup-anh': return { loai: b.loai, moTa, viDo: b.viDo, kinhDo: b.kinhDo, banKinh: b.banKinh };
    case 'noi-chuyen': return { loai: b.loai, moTa, npc: b.npc.trim() };
    case 'nhat': return { loai: b.loai, moTa, vatPham: b.vatPham };
    case 'tra-loi': {
      const giu = b.luaChon.map((c, i) => [c.trim(), i] as const).filter(([c]) => c);
      return { loai: b.loai, moTa, cauHoi: b.cauHoi, luaChon: giu.map(([c]) => c), dapAn: giu.findIndex(([, i]) => i === b.dapAn) };
    }
  }
};

const veBuoc = (gt: unknown, doi: (v: unknown) => void, vatPham: VpDs[], diaDanh: DiaDanhGon[]): HTMLElement => {
  const ds: BuocTho[] = Array.isArray(gt) ? gt.map((b) => tuBuoc(b as Buoc)) : [];
  const khung = tao('div', { lop: 'ts-buoc', id: 'ts-buoc' });
  const bao = () => doi(ds.map(xuatBuoc));
  const o = (nhan: string, gtri: string, dat: (v: string) => void, id: string, them: Partial<HTMLInputElement> = {}) => {
    const i = tao('input', { value: gtri, id, ...them });
    i.addEventListener('input', () => { dat(i.value); bao(); });
    return tao('label', {}, nhan, i);
  };
  const ve = () => {
    khung.replaceChildren();
    ds.forEach((b, i) => {
      const id = `ts-buoc-${i + 1}`;
      const loai = tao('select', { id: `${id}-loai` });
      for (const l of LOAI_BUOC) loai.append(tao('option', { value: l, textContent: NHAN_LOAI_BUOC[l], selected: l === b.loai }));
      loai.addEventListener('change', () => { b.loai = loai.value as LoaiBuoc; bao(); ve(); });
      const rieng: HTMLElement[] = [];
      if (b.loai === 'toi-diem' || b.loai === 'chup-anh') {
        const lay = tao('select', { id: `${id}-dia-danh` });
        lay.append(tao('option', { value: '', textContent: '(lấy tọa độ từ địa danh)' }));
        for (const d of diaDanh) lay.append(tao('option', { value: d.ma, textContent: d.ten }));
        lay.addEventListener('change', () => { const d = diaDanh.find((x) => x.ma === lay.value); if (d) { b.viDo = String(d.viDo); b.kinhDo = String(d.kinhDo); if (!b.moTa) b.moTa = `${b.loai === 'chup-anh' ? 'Chụp ảnh tại' : 'Đi tới'} ${d.ten}.`; bao(); ve(); } });
        rieng.push(tao('label', {}, 'Địa danh', lay), o('Vĩ độ', b.viDo, (v) => { b.viDo = v; }, `${id}-vi-do`, { inputMode: 'decimal' }), o('Kinh độ', b.kinhDo, (v) => { b.kinhDo = v; }, `${id}-kinh-do`, { inputMode: 'decimal' }), o('Bán kính (m)', b.banKinh, (v) => { b.banKinh = v; }, `${id}-ban-kinh`, { type: 'number', min: '5', max: '500' }));
      } else if (b.loai === 'noi-chuyen') {
        rieng.push(o('Mã NPC (trong World Editor / gói nội dung)', b.npc, (v) => { b.npc = v; }, `${id}-npc`, { maxLength: 60 }));
      } else if (b.loai === 'nhat') {
        const s = tao('select', { id: `${id}-vat-pham` });
        s.append(tao('option', { value: '', textContent: '(chọn vật phẩm)' }));
        for (const v of vatPham) s.append(tao('option', { value: v.ma, textContent: `${v.ten}${v.hienThi ? '' : ' (đang ẩn)'}`, selected: v.ma === b.vatPham }));
        s.addEventListener('change', () => { b.vatPham = s.value; bao(); });
        rieng.push(tao('label', {}, 'Vật phẩm cần nhặt', s));
      } else {
        rieng.push(o('Câu hỏi', b.cauHoi, (v) => { b.cauHoi = v; }, `${id}-cau-hoi`, { maxLength: 300 }));
        const da = tao('select', { id: `${id}-dap-an` });
        b.luaChon.forEach((c, k) => {
          rieng.push(o(`Lựa chọn ${'ABCD'[k]}${k < 2 ? ' *' : ''}`, c, (v) => { b.luaChon[k] = v; }, `${id}-lc-${k}`, { maxLength: 120 }));
          da.append(tao('option', { value: String(k), textContent: 'ABCD'[k], selected: k === b.dapAn }));
        });
        da.addEventListener('change', () => { b.dapAn = Number(da.value); bao(); });
        rieng.push(tao('label', {}, 'Đáp án đúng', da));
      }
      const doiCho = (j: number) => { const [x] = ds.splice(i, 1); ds.splice(j, 0, x); bao(); ve(); };
      khung.append(tao('fieldset', { lop: 'ts-mot-buoc', id },
        tao('legend', { textContent: `Bước ${i + 1}` }),
        tao('label', {}, 'Loại bước', loai),
        o('Lời dẫn cho người chơi (trống = tự sinh)', b.moTa, (v) => { b.moTa = v; }, `${id}-mo-ta`, { maxLength: 200 }),
        ...rieng,
        tao('div', { lop: 'hang' },
          i > 0 ? nut('Lên', () => doiCho(i - 1)) : null,
          i < ds.length - 1 ? nut('Xuống', () => doiCho(i + 1)) : null,
          nut('Xóa bước', () => { ds.splice(i, 1); bao(); ve(); }, 'nguy'),
        ),
      ));
    });
    if (ds.length < BUOC_TOI_DA) khung.append(nut('Thêm bước', () => { ds.push(tuBuoc({})); bao(); ve(); }));
    else khung.append(tao('p', { lop: 'tam', textContent: `Tối đa ${BUOC_TOI_DA} bước.` }));
  };
  ve();
  return tao('div', {}, tao('span', { textContent: 'Các bước (theo thứ tự) *' }), khung);
};

// ------------------------------------------------------------------------------------------------ trang
const DUONG: Record<LoaiTaiSan, string> = { 'vat-pham': 'vat-pham', 'san-pham': 'san-pham', 'nhiem-vu': 'nhiem-vu' };
const TEN_MOI: Record<LoaiTaiSan, string> = { 'vat-pham': 'Thêm vật phẩm', 'san-pham': 'Thêm sản phẩm', 'nhiem-vu': 'Thêm nhiệm vụ' };

export const veTrangTaiSan = async (khung: HTMLElement, d: PhuThuocTs, con: string): Promise<void> => {
  if (con === 'xuat-ban') return veXuatBan(khung, d);
  const loai: LoaiTaiSan = con === 'san-pham' || con === 'nhiem-vu' ? con : 'vat-pham';
  const [du, ld, diaDanh] = await Promise.all([
    d.api<DuTs>('tai-san'), d.api<DuLieuLuocDo>('luoc-do'),
    loai === 'nhiem-vu' ? d.api<DiaDanhGon[]>('dia-danh').catch(() => [] as DiaDanhGon[]) : Promise.resolve([] as DiaDanhGon[]),
  ]);
  const ldLoai = ld.luocDo.find((x) => x.loai === loai)!.ld;
  const dacBiet: Record<string, VeDacBiet> = {
    anh: d.anh,
    moHinh: (t, gt, doi) => chonMa(t.nhan, gt, doi, du.moHinh.map((m) => [m.ma, `${m.ten} (${m.nhom})`]), '(hộp quà mặc định)'),
    dichVu: (t, gt, doi) => chonMa(t.nhan, gt, doi, du.dichVu.map((m) => [m.ma, `${m.ten}${m.hienThi ? '' : ' (đang ẩn)'}`]), '(không niêm yết giá)'),
    danhHieu: (t, gt, doi) => chonMa(t.nhan, gt, doi, du.danhHieu.map((m) => [m.ma, m.ten]), '(không có)'),
    buoc: (_t, gt, doi) => veBuoc(gt, doi, du.vatPham, diaDanh),
  };
  const moForm = (m: Record<string, unknown> | null) => {
    const f = dungFormDong(ldLoai, ld.danhMuc, m ?? {}, { laMoi: !m, tienTo: `qt-${loai}`, dacBiet });
    d.moHop(m ? `Sửa: ${String(m.ten)}` : TEN_MOI[loai], f.el, async () => {
      const l = f.kiem(); if (l) throw new Error(l);
      await d.api(m ? `tai-san/${DUONG[loai]}/${encodeURIComponent(String(m.ma))}` : `tai-san/${DUONG[loai]}`, m ? 'PUT' : 'POST', f.lay());
      await d.veLai();
    });
  };
  const hanhDong = (m: { ma: string; ten: string }, them: string) => tao('div', { lop: 'hang' },
    d.sua ? nut('Sửa', () => moForm(m as unknown as Record<string, unknown>)) : null,
    d.sua ? nut('Xóa', () => d.xacNhan(`Xóa "${m.ten}"?${them}`, async () => { await d.api(`tai-san/${DUONG[loai]}/${encodeURIComponent(m.ma)}`, 'DELETE', {}); await d.veLai(); }, 'Xóa'), 'nguy') : null,
  );
  const dau = (tieuDe: string, n: number) => tao('div', { lop: 'hang' }, tao('h2', { textContent: `${tieuDe} (${n})` }), d.sua ? nut(TEN_MOI[loai], () => moForm(null)) : null);
  const chuXb = du.xuatBan ? `Gói đang phục vụ: phiên bản ${du.xuatBan.phienBan}, xuất bản ${ngayHienThi(du.xuatBan.luc.slice(0, 10))}${du.xuatBan.nguoi ? ` bởi ${du.xuatBan.nguoi}` : ''}.` : 'Chưa xuất bản lần nào.';
  const ghiChu = tao('p', { lop: 'tam', textContent: `Hôm nay (giờ Việt Nam): ${ngayHienThi(du.homNay)}. Sửa ở đây CHƯA tới người chơi - vào thẻ "Xuất bản" để ghi vào gói nội dung. ${chuXb} Trường của form sửa ở "Lược đồ & Danh mục".` });

  if (loai === 'vat-pham') {
    const ds = du.vatPham;
    khung.append(
      d.kpi([['Vật phẩm', ds.length], ['Đang bật', ds.filter((x) => x.trangThai === 'dang-bat').length, 'xanh'], ['Rơi ngẫu nhiên', ds.filter((x) => x.roiNgauNhien).length], ['Dùng trong nhiệm vụ', ds.filter((x) => x.dungBoi.length).length]]),
      dau('Vật phẩm', ds.length), ghiChu,
      d.bang(['Tên', 'Vị trí', 'Lịch', 'Trạng thái', 'Nhiệm vụ dùng', ''], ds.map((m) => [
        m.ten, m.roiNgauNhien ? `Rơi ${m.soLuong} cái trong ${m.banKinh} m` : `Cố định ${m.viDo.toFixed(5)}, ${m.kinhDo.toFixed(5)}`,
        chuLich(m), nhanLich(m.trangThai), m.dungBoi.join(', '),
        hanhDong(m, m.dungBoi.length ? '' : ' Gói đã xuất bản giữ bản cũ tới lần xuất bản sau.'),
      ])),
    );
    return;
  }
  if (loai === 'san-pham') {
    const ds = du.sanPham;
    const nhanLoai = nhanDanhMuc(ld.danhMuc.find((b) => b.ma === 'loai-san-pham'));
    const tenDv = new Map(du.dichVu.map((x) => [x.ma, x.ten]));
    khung.append(
      d.kpi([['Sản phẩm / dịch vụ', ds.length], ['Đang hiện', ds.filter((x) => x.hienThi).length, 'xanh'], ['OCOP', ds.filter((x) => x.saoOcop).length], ['Có giá (ST8)', ds.filter((x) => x.dichVu).length]]),
      dau('Sản phẩm địa phương', ds.length), ghiChu,
      d.bang(['Tên', 'Loại', 'OCOP', 'Giá', 'Hiện', ''], ds.map((m) => [
        m.ten, nhanLoai[m.loai] ?? m.loai, m.saoOcop ? `${m.saoOcop} sao` : '',
        m.dichVu ? tao('span', { title: 'Giá đang hiệu lực lấy từ trang Giá dịch vụ' }, `theo "${tenDv.get(m.dichVu) ?? `${m.dichVu} (không còn)`}"`) : tao('span', { lop: 'tam', textContent: 'Không niêm yết' }),
        tao('span', { lop: `nhan ${m.hienThi ? 'xanh' : ''}`, textContent: m.hienThi ? 'Hiện' : 'Ẩn' }),
        hanhDong(m, ''),
      ])),
    );
    return;
  }
  const ds = du.nhiemVu;
  const tenDh = new Map(du.danhHieu.map((x) => [x.ma, x.ten]));
  khung.append(
    d.kpi([['Nhiệm vụ', ds.length], ['Đang bật', ds.filter((x) => x.trangThai === 'dang-bat').length, 'xanh'], ['Chờ lịch', ds.filter((x) => x.trangThai === 'chua-bat').length], ['Có danh hiệu', ds.filter((x) => x.danhHieu).length]]),
    dau('Nhiệm vụ', ds.length), ghiChu,
    d.bang(['Tên', 'Các bước', 'Phần thưởng', 'Lịch', 'Trạng thái', ''], ds.map((m) => [
      m.ten, `${m.buoc.length}: ${m.buoc.map((b) => NHAN_LOAI_BUOC[b.loai] ?? b.loai).join(' > ')}`,
      [m.thuongDiem ? `${m.thuongDiem} điểm` : '', m.thuongXp ? `${m.thuongXp} XP` : '', m.danhHieu ? `danh hiệu "${tenDh.get(m.danhHieu) ?? m.danhHieu}"` : ''].filter(Boolean).join(', ') || 'Không có',
      chuLich(m), nhanLich(m.trangThai), hanhDong(m, ''),
    ])),
  );
};

// ------------------------------------------------------------------------------------------------ xuất bản
interface XemTruoc {
  bamGoc: string | null; hienTai: { phienBan: number; luc: string; nguoi: string | null } | null; phienBanMoi: number;
  dem: { vatPham: number; sanPham: number; nhiemVu: number };
  so: Record<'vatPham' | 'sanPham' | 'nhiemVu', { them: number; bo: number; doi: number }>;
  loi: string[]; canhBao: string[];
}
const veXuatBan = async (khung: HTMLElement, d: PhuThuocTs): Promise<void> => {
  const [x, ls] = await Promise.all([
    d.api<XemTruoc>('tai-san/xuat-ban'),
    d.api<Array<{ bam: string; luc: string; nguoi: string; moiNhat: number; phienBan: number | null }>>('tai-san/lich-su').catch(() => []),
  ]);
  const coDoi = Object.values(x.so).some((s) => s.them || s.bo || s.doi);
  const ghi = tao('textarea', { rows: 2, maxLength: 300, id: 'ts-ghi-chu', placeholder: 'vd: Thêm nhiệm vụ "Hành hương Núi Cấm" dịp lễ hội.' });
  ghi.setAttribute('aria-label', 'Ghi chú lần xuất bản');
  const xb = nut(`Xuất bản phiên bản ${x.phienBanMoi} vào gói nội dung`, () => {
    xb.disabled = true;
    d.api<{ phienBan: number }>('tai-san/xuat-ban', 'POST', { bamGoc: x.bamGoc, ghiChu: ghi.value })
      .then(async (r) => { d.thongBao(`Đã xuất bản phiên bản ${r.phienBan} - người chơi thấy sau tối đa 5 phút.`); await d.veLai(); })
      .catch((e) => { d.thongBao((e as Error).message, true); xb.disabled = false; });
  }, 'chinh');
  xb.id = 'ts-xuat-ban';
  xb.disabled = x.loi.length > 0;
  const NHAN = { vatPham: 'Vật phẩm', sanPham: 'Sản phẩm địa phương', nhiemVu: 'Nhiệm vụ' } as const;
  const them = (...ds: Array<HTMLElement | null>) => khung.append(...ds.filter((e): e is HTMLElement => e !== null));
  them(
    d.kpi([['Vật phẩm trong gói', x.dem.vatPham], ['Sản phẩm', x.dem.sanPham], ['Nhiệm vụ', x.dem.nhiemVu], ['Lỗi chặn', x.loi.length, x.loi.length ? 'do' : 'xanh'], ['Cảnh báo', x.canhBao.length, x.canhBao.length ? 'vang' : undefined]]),
    tao('h2', { textContent: 'Xuất bản vào gói nội dung' }),
    tao('p', { lop: 'tam', textContent: `${x.hienTai ? `Đang phục vụ: phiên bản ${x.hienTai.phienBan} (${ngayHienThi(x.hienTai.luc.slice(0, 10))}${x.hienTai.nguoi ? `, ${x.hienTai.nguoi}` : ''}).` : 'Gói chưa có phần tài sản.'} Gói chỉ gồm bản ghi đang HIỆN và chưa hết lịch; bản ghi lịch tương lai đi kèm, trò chơi tự bật đúng ngày. NPC / câu hỏi / văn bản luật đang có trong gói được giữ nguyên.` }),
    d.bang(['Loại', 'Thêm', 'Bỏ', 'Đổi'], (Object.keys(NHAN) as Array<keyof typeof NHAN>).map((k) => [NHAN[k], String(x.so[k].them), String(x.so[k].bo), String(x.so[k].doi)])),
    x.loi.length ? tao('div', { id: 'ts-loi' }, tao('h3', { textContent: 'Lỗi phải sửa trước khi xuất bản' }), ...x.loi.map((l) => tao('p', { lop: 'nhan do', textContent: l }))) : null,
    x.canhBao.length ? tao('div', { id: 'ts-canh-bao' }, tao('h3', { textContent: 'Cảnh báo' }), ...x.canhBao.map((l) => tao('p', { lop: 'tam', textContent: l }))) : null,
    !coDoi && x.hienTai ? tao('p', { lop: 'tam', textContent: 'Không có thay đổi so với gói đang phục vụ.' }) : null,
    d.xuatBan ? tao('div', { lop: 'o' }, tao('label', {}, 'Ghi chú (nhật ký)', ghi), tao('div', { lop: 'hang cuoi' }, xb)) : tao('p', { lop: 'tam', textContent: 'Vai trò của bạn chỉ xem - cần vai Quản trị hoặc Xuất bản để xuất bản.' }),
    tao('h3', { textContent: 'Lịch sử gói nội dung' }),
    ls.length ? d.bang(['Phiên bản tài sản', 'Lúc', 'Người', 'Đang phục vụ'], ls.map((g) => [g.phienBan === null ? '(không có)' : String(g.phienBan), g.luc, g.nguoi, g.moiNhat ? 'Có' : ''])) : tao('p', { lop: 'tam', textContent: 'Chưa có gói nào.' }),
  );
};
