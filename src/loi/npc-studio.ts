/**
 * Phase ST6 (13/11/2026) - NPC STUDIO (gộp ND1 + ND2): NPC, câu hỏi, văn bản luật soạn ở studio, lưu D1 (migration 0029), duyệt theo
 * quy trình `chuyenTrangThai` (`noi-dung.ts`, ba luật cứng), xuất bản vào GÓI NỘI DUNG (`goi_noi_dung`, cùng gói với `taiSan` ST9).
 * THUẦN - dùng chung studio (soạn, chơi thử), Worker (kiểm khi ghi / xuất bản) và trò chơi (ST6g đọc gói).
 *
 * BẢN NHÁP TÁCH BẢN XUẤT BẢN: mỗi bản ghi có `noiDung` (bản đang soạn / duyệt) và `banXuatBan` (ảnh chụp lúc xuất bản - cái người chơi
 * thấy). Sửa một NPC đang chạy trong trò chơi tạo bản nháp mới (về "Đang soạn", phiên bản + 1) mà KHÔNG gỡ bản đang chạy; gói luôn dựng
 * từ `banXuatBan`. Dời / xoay NPC (World Editor) không phải nội dung cần thẩm định - ghi cả hai bản.
 *
 * CÂY HỘI THOẠI: danh sách nút, nút đầu là gốc. Loại nút suy ra từ dữ liệu (không lưu): có câu hỏi = "câu hỏi", >1 lựa chọn = "rẽ
 * nhánh", 1 lựa chọn = "câu nói", 0 lựa chọn = "kết thúc". `kiemCayThoai` chặn: trỏ tới nút không có, nút MỒ CÔI (không đi tới được
 * từ gốc), VÒNG LẶP KHÔNG LỐI RA (từ đó không tới được nút kết thúc); vòng lặp có lối ra chỉ cảnh báo (hỏi lại là kịch bản hợp lệ).
 */
import {
  bamDapAn, chuyenTrangThai, conHieuLuc, DUOC, kiemCauHoi, NHAN_CHU_DE,
  type BanGhi, type CauHoi, type ChuDe, type GoiNoiDung, type HanhDong, type Npc, type NutThoai, type TrangThai, type VaiNpc, type VaiTro, type VanBanLuat,
} from './noi-dung';
import { chuanHoaV2, type HoSoV2 } from './nhan-vat-v2';
import { hoSoNpc } from './nhan-vat-npc';
import { laNgay } from './gia-dich-vu';

export class LoiNoiDung extends Error {}

export const NHAN_VAI_NPC: Record<VaiNpc, string> = {
  cskv: 'Cảnh sát khu vực', csgt: 'Cảnh sát giao thông', 'truong-ap': 'Trưởng ấp', 'huong-dan-vien': 'Hướng dẫn viên', 'nguoi-dan': 'Người dân',
};
export const NHAN_TRANG_THAI: Record<TrangThai, string> = {
  soan: 'Đang soạn', 'cho-duyet': 'Chờ duyệt', 'cho-tham-dinh': 'Chờ thẩm định', 'da-duyet': 'Đã duyệt', 'xuat-ban': 'Đã xuất bản', 'luu-tru': 'Lưu trữ',
};
export const NHAN_HANH_DONG: Record<HanhDong, string> = {
  gui: 'Gửi duyệt', duyet: 'Duyệt', 'tham-dinh': 'Thẩm định đạt', 'xuat-ban': 'Xuất bản', 'tra-lai': 'Trả lại', go: 'Gỡ khỏi trò chơi',
};
export const HANH_DONG = Object.keys(NHAN_HANH_DONG) as HanhDong[];
export const laHanhDong = (x: unknown): x is HanhDong => typeof x === 'string' && x in NHAN_HANH_DONG;

export const LOAI_DUYET = ['npc', 'cau-hoi'] as const;
export type LoaiDuyet = (typeof LOAI_DUYET)[number];
export const laLoaiDuyet = (x: string): x is LoaiDuyet => (LOAI_DUYET as readonly string[]).includes(x);

/** Mã câu hỏi / văn bản luật (người soạn đặt - CSV dùng), mã nút thoại, mã NPC (máy chủ sinh `npc-<hex>`). */
export const MA_ND = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const MA_NUT = /^[a-z0-9][a-z0-9-]{0,31}$/;
export const MA_NPC_ST = /^npc-[0-9a-f]{12}$/;
export const TRAN = { nut: 40, tiep: 6, chu: 600, nhan: 80, ten: 60, cauHoiMoiNut: 5, luat: 10, lichSu: 50, moiLoai: 500 } as const;
/** Tọa độ cảnh (m) - rộng hơn vùng chơi, chỉ chặn số vô nghĩa. */
export const BIEN_CANH = 20_000;

// ------------------------------------------------------------------------------------------------ cây hội thoại
export type LoaiNut = 'noi' | 'hoi' | 'nhanh' | 'ket';
export const NHAN_LOAI_NUT: Record<LoaiNut, string> = { noi: 'Câu nói', hoi: 'Câu hỏi', nhanh: 'Rẽ nhánh', ket: 'Kết thúc' };
export const loaiNut = (n: Pick<NutThoai, 'tiep' | 'cauHoiIds'>): LoaiNut =>
  (n.cauHoiIds?.length ? 'hoi' : n.tiep.length > 1 ? 'nhanh' : n.tiep.length ? 'noi' : 'ket');

export interface KetQuaKiem { loi: string[]; canhBao: string[] }

/** Kiểm cây hội thoại. `cauHoiCo` (tùy chọn) = mã câu hỏi đang có - thiếu thì không kiểm tham chiếu câu hỏi. */
export const kiemCayThoai = (thoai: readonly NutThoai[], cauHoiCo?: ReadonlySet<string>): KetQuaKiem => {
  const loi: string[] = []; const canhBao: string[] = [];
  if (!thoai.length) return { loi: ['Cây hội thoại cần ít nhất một nút.'], canhBao };
  if (thoai.length > TRAN.nut) loi.push(`Tối đa ${TRAN.nut} nút thoại.`);
  const theoId = new Map<string, NutThoai>();
  for (const n of thoai) {
    if (!MA_NUT.test(n.id)) loi.push(`Mã nút "${n.id}" không hợp lệ (chữ thường không dấu, số, gạch nối).`);
    else if (theoId.has(n.id)) loi.push(`Hai nút trùng mã "${n.id}".`);
    theoId.set(n.id, n);
  }
  for (const n of thoai) {
    if (!n.chu.trim()) loi.push(`Nút "${n.id}": chưa có lời thoại.`);
    if (n.tiep.length > TRAN.tiep) loi.push(`Nút "${n.id}": tối đa ${TRAN.tiep} lựa chọn.`);
    const nhan = new Set<string>();
    for (const t of n.tiep) {
      if (!t.nhan.trim()) loi.push(`Nút "${n.id}": có lựa chọn chưa có chữ.`);
      else if (nhan.has(t.nhan.trim().toLowerCase())) canhBao.push(`Nút "${n.id}": hai lựa chọn cùng chữ "${t.nhan.trim()}".`);
      nhan.add(t.nhan.trim().toLowerCase());
      if (!theoId.has(t.den)) loi.push(`Nút "${n.id}": lựa chọn "${t.nhan}" trỏ tới nút "${t.den}" không có.`);
    }
    for (const c of n.cauHoiIds ?? []) if (cauHoiCo && !cauHoiCo.has(c)) loi.push(`Nút "${n.id}": câu hỏi "${c}" không có trong ngân hàng.`);
  }
  // Mồ côi: không đi tới được từ gốc (nút đầu).
  const toi = new Set<string>([thoai[0].id]);
  const hang = [thoai[0].id];
  while (hang.length) {
    const n = theoId.get(hang.pop()!);
    for (const t of n?.tiep ?? []) if (theoId.has(t.den) && !toi.has(t.den)) { toi.add(t.den); hang.push(t.den); }
  }
  const moCoi = thoai.filter((n) => !toi.has(n.id)).map((n) => n.id);
  if (moCoi.length) loi.push(`Nút mồ côi (không lựa chọn nào dẫn tới): ${moCoi.join(', ')}.`);
  // Lối ra: nút đi tới được một nút kết thúc (không lựa chọn). Duyệt NGƯỢC từ các nút kết thúc.
  const vao = new Map<string, string[]>();
  for (const n of thoai) for (const t of n.tiep) if (theoId.has(t.den)) vao.set(t.den, [...(vao.get(t.den) ?? []), n.id]);
  const raDuoc = new Set(thoai.filter((n) => !n.tiep.length).map((n) => n.id));
  const h2 = [...raDuoc];
  while (h2.length) for (const a of vao.get(h2.pop()!) ?? []) if (!raDuoc.has(a)) { raDuoc.add(a); h2.push(a); }
  const ket = thoai.filter((n) => toi.has(n.id) && !raDuoc.has(n.id)).map((n) => n.id);
  if (ket.length) loi.push(`Vòng lặp không lối ra (người chơi bị kẹt, không tới được nút kết thúc): ${ket.join(', ')}.`);
  // Vòng lặp CÓ lối ra: chỉ cảnh báo (DFS ba màu trên phần đi tới được).
  const mau = new Map<string, 1 | 2>();
  let coVong = false;
  const dfs = (id: string): void => {
    mau.set(id, 1);
    for (const t of theoId.get(id)?.tiep ?? []) {
      if (!theoId.has(t.den)) continue;
      const m = mau.get(t.den);
      if (m === 1) coVong = true; else if (!m) dfs(t.den);
    }
    mau.set(id, 2);
  };
  dfs(thoai[0].id);
  if (coVong && !ket.length) canhBao.push('Cây có vòng lặp (người chơi quay lại nút trước) - vẫn có lối ra.');
  return { loi, canhBao };
};

// ------------------------------------------------------------------------------------------------ kiểm dữ liệu vào
const chu = (x: unknown, tran: number, ten: string, batBuoc = true): string => {
  const s = typeof x === 'string' ? x.replace(/[ \t]+/g, ' ').replace(/\r\n?/g, '\n').trim() : '';
  if (batBuoc && !s) throw new LoiNoiDung(`Thiếu ${ten}.`);
  if (s.length > tran) throw new LoiNoiDung(`${ten} tối đa ${tran} ký tự.`);
  return s;
};
const dsMa = (x: unknown, re: RegExp, tran: number, ten: string): string[] => {
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x)) throw new LoiNoiDung(`${ten} phải là danh sách.`);
  const ra = [...new Set(x.map((v) => String(v).trim()).filter(Boolean))];
  for (const m of ra) if (!re.test(m)) throw new LoiNoiDung(`${ten}: mã "${m}" không hợp lệ.`);
  if (ra.length > tran) throw new LoiNoiDung(`${ten}: tối đa ${tran}.`);
  return ra;
};
const so = (x: unknown): number | null => {
  if (x === null || x === undefined || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
/** Góc về (-pi, pi], làm tròn 3 chữ số. */
export const chuanGoc = (g: number): number => {
  let a = g % (Math.PI * 2);
  if (a <= -Math.PI) a += Math.PI * 2; else if (a > Math.PI) a -= Math.PI * 2;
  return Math.round(a * 1000) / 1000;
};

/** NPC đang soạn (chưa có mã - mã ở cột D1). Tọa độ cảnh x / z có thể chưa đặt (null) - xuất bản thì bắt buộc. */
export interface NpcNhap { ten: string; vai: VaiNpc; x: number | null; z: number | null; huong: number; hoSo: HoSoV2; thoai: NutThoai[]; luatIds: string[] }

export const kiemViTri = (b: { x?: unknown; z?: unknown; huong?: unknown }): { x: number | null; z: number | null; huong: number } => {
  const x = so(b.x); const z = so(b.z); const h = so(b.huong);
  if (Number.isNaN(x) || Number.isNaN(z) || Number.isNaN(h)) throw new LoiNoiDung('Tọa độ / hướng phải là số.');
  if ((x === null) !== (z === null)) throw new LoiNoiDung('Đặt đủ cả x và z (hoặc bỏ trống cả hai).');
  if (x !== null && (Math.abs(x) > BIEN_CANH || Math.abs(z!) > BIEN_CANH)) throw new LoiNoiDung('Vị trí nằm ngoài bản đồ.');
  return { x: x === null ? null : Math.round(x * 100) / 100, z: z === null ? null : Math.round(z * 100) / 100, huong: chuanGoc(h ?? 0) };
};

export const kiemNpc = (tho: unknown): NpcNhap => {
  const b = (tho && typeof tho === 'object' ? tho : {}) as Record<string, unknown>;
  const ten = chu(b.ten, TRAN.ten, 'tên NPC');
  const vai = String(b.vai ?? '');
  if (!(vai in NHAN_VAI_NPC)) throw new LoiNoiDung('Vai NPC không hợp lệ.');
  if (!Array.isArray(b.thoai)) throw new LoiNoiDung('Cây hội thoại phải là danh sách nút.');
  if (b.thoai.length > TRAN.nut) throw new LoiNoiDung(`Tối đa ${TRAN.nut} nút thoại.`);
  const thoai: NutThoai[] = b.thoai.map((n0, i) => {
    const n = (n0 && typeof n0 === 'object' ? n0 : {}) as Record<string, unknown>;
    const ten2 = `Nút ${i + 1}`;
    const tiep = Array.isArray(n.tiep) ? n.tiep : [];
    if (tiep.length > TRAN.tiep) throw new LoiNoiDung(`${ten2}: tối đa ${TRAN.tiep} lựa chọn.`);
    const cauHoiIds = dsMa(n.cauHoiIds, MA_ND, TRAN.cauHoiMoiNut, `${ten2} - câu hỏi`);
    return {
      id: String(n.id ?? '').trim(),
      chu: chu(n.chu, TRAN.chu, `lời thoại ${ten2.toLowerCase()}`, false),
      tiep: tiep.map((t0) => { const t = (t0 && typeof t0 === 'object' ? t0 : {}) as Record<string, unknown>; return { nhan: chu(t.nhan, TRAN.nhan, `chữ lựa chọn (${ten2.toLowerCase()})`, false), den: String(t.den ?? '').trim() }; }),
      ...(cauHoiIds.length ? { cauHoiIds } : {}),
    };
  });
  return { ten, vai: vai as VaiNpc, ...kiemViTri(b), hoSo: chuanHoaV2(b.hoSo ?? {}), thoai, luatIds: dsMa(b.luatIds, MA_ND, TRAN.luat, 'Văn bản luật') };
};

export const kiemLuat = (tho: unknown, id?: string): VanBanLuat => {
  const b = (tho && typeof tho === 'object' ? tho : {}) as Record<string, unknown>;
  const ma = id ?? String(b.id ?? '').trim();
  if (!MA_ND.test(ma)) throw new LoiNoiDung('Mã văn bản phải là chữ thường không dấu, số, gạch nối (vd nd168-2024-d7).');
  const tu = String(b.hieuLucTu ?? ''); const den = b.hieuLucDen === null || b.hieuLucDen === undefined || b.hieuLucDen === '' ? null : String(b.hieuLucDen);
  if (!laNgay(tu)) throw new LoiNoiDung('Ngày có hiệu lực không hợp lệ.');
  if (den !== null && (!laNgay(den) || den < tu)) throw new LoiNoiDung('Ngày hết hiệu lực phải sau ngày có hiệu lực.');
  const nguon = chu(b.nguon, 500, 'đường dẫn nguồn chính thức');
  if (!/^https?:\/\/[^\s]+$/i.test(nguon)) throw new LoiNoiDung('Nguồn phải là đường dẫn http/https.');
  return {
    id: ma, soHieu: chu(b.soHieu, 60, 'số hiệu'), ten: chu(b.ten, 300, 'tên văn bản'), dieuKhoan: chu(b.dieuKhoan, 120, 'điều khoản', false),
    trich: chu(b.trich, 2000, 'đoạn trích'), hieuLucTu: tu, hieuLucDen: den, nguon,
  };
};

export const kiemCauHoiNhap = (tho: unknown, id?: string): CauHoi => {
  const b = (tho && typeof tho === 'object' ? tho : {}) as Record<string, unknown>;
  const c: CauHoi = {
    id: id ?? String(b.id ?? '').trim(), chuDe: String(b.chuDe ?? '') as ChuDe, doKho: Number(b.doKho) as 1,
    cauHoi: typeof b.cauHoi === 'string' ? b.cauHoi.trim().slice(0, 500) : '',
    luaChon: Array.isArray(b.luaChon) ? b.luaChon.map((x) => String(x ?? '').trim().slice(0, 200)) : [],
    dapAn: Number(b.dapAn), giaiThich: typeof b.giaiThich === 'string' ? b.giaiThich.trim().slice(0, 1000) : '',
    luatIds: dsMa(b.luatIds, MA_ND, TRAN.luat, 'Văn bản luật'),
  };
  const l = kiemCauHoi(c);
  if (l.length) throw new LoiNoiDung(`Câu hỏi: ${l.join('; ')}.`);
  return c;
};

// ------------------------------------------------------------------------------------------------ quy trình duyệt
export type HanhDongLs = HanhDong | 'tao' | 'sua' | 'doi-vi-tri';
export interface LichSuNd { luc: string; nguoi: string; hanhDong: HanhDongLs; ghiChu?: string }
export interface HangDuyet<T> {
  noiDung: T; trangThai: TrangThai; phienBan: number;
  nguoiSoan: string; nguoiDuyet: string | null; nguoiThamDinh: string | null;
  lichSu: LichSuNd[];
  /** Ảnh chụp bản đang chạy trong trò chơi (null = chưa / đã gỡ). */
  banXuatBan: T | null; phienBanXuatBan: number | null;
}
const cat = (ls: LichSuNd[]) => ls.slice(-TRAN.lichSu);

/** Vai dùng cho hành động: vai đầu tiên của người làm có quyền làm hành động đó (người nhiều vai). */
export const vaiCho = (hd: HanhDong, vai: readonly string[]): VaiTro | null => (vai.find((v) => (DUOC[hd] as string[]).includes(v)) as VaiTro | undefined) ?? null;
/** Hành động người có `vai` CÓ THỂ bấm ở trạng thái này (giao diện; máy chủ vẫn kiểm đủ ba luật). */
export const hanhDongCo = (h: Pick<HangDuyet<unknown>, 'trangThai' | 'banXuatBan'>, vai: readonly string[]): HanhDong[] => {
  const theo: Record<TrangThai, HanhDong[]> = {
    soan: ['gui'], 'cho-duyet': ['duyet', 'tra-lai'], 'cho-tham-dinh': ['tham-dinh', 'tra-lai'], 'da-duyet': ['xuat-ban', 'tra-lai'], 'xuat-ban': ['go'], 'luu-tru': [],
  };
  const ds = [...theo[h.trangThai]];
  if (h.banXuatBan && h.trangThai !== 'xuat-ban') ds.push('go');
  return ds.filter((hd) => vaiCho(hd, vai));
};

export const taoHang = <T>(noiDung: T, email: string, ngay: string): HangDuyet<T> => ({
  noiDung, trangThai: 'soan', phienBan: 1, nguoiSoan: email, nguoiDuyet: null, nguoiThamDinh: null,
  lichSu: [{ luc: ngay, nguoi: email, hanhDong: 'tao' }], banXuatBan: null, phienBanXuatBan: null,
});

/** Sửa nội dung: bản đang duyệt / đã duyệt / đang chạy về "Đang soạn", phiên bản + 1, mất các chữ ký duyệt; người sửa thành người soạn. */
export const suaHang = <T>(h: HangDuyet<T>, noiDung: T, email: string, ngay: string): HangDuyet<T> => {
  if (JSON.stringify(noiDung) === JSON.stringify(h.noiDung) && h.trangThai === 'soan') return h;
  const moiBan = h.trangThai !== 'soan';
  return {
    ...h, noiDung, trangThai: 'soan', phienBan: moiBan ? h.phienBan + 1 : h.phienBan, nguoiSoan: email, nguoiDuyet: null, nguoiThamDinh: null,
    lichSu: cat([...h.lichSu, { luc: ngay, nguoi: email, hanhDong: 'sua' }]),
  };
};

/** Dời / xoay NPC: ghi cả bản nháp lẫn bản đang chạy (không phải nội dung cần thẩm định), không đổi trạng thái. */
export const doiViTriHang = (h: HangDuyet<NpcNhap>, vt: { x: number | null; z: number | null; huong: number }, email: string, ngay: string): HangDuyet<NpcNhap> => ({
  ...h, noiDung: { ...h.noiDung, ...vt }, banXuatBan: h.banXuatBan ? { ...h.banXuatBan, ...vt } : null,
  lichSu: cat([...h.lichSu, { luc: ngay, nguoi: email, hanhDong: 'doi-vi-tri' }]),
});

/**
 * Áp một hành động duyệt. `kiemThem` (tùy chọn) chặn thêm theo ngữ cảnh (cây thoại hỏng, câu hỏi chưa xuất bản...) - trả chuỗi lỗi.
 * "Gỡ" cũng dùng được khi bản đang chạy còn mà bản nháp mới đang soạn / duyệt: gỡ bản chạy, giữ bản nháp.
 */
export const apHanhDong = <T extends { luatIds: string[] }>(
  h: HangDuyet<T>, hd: HanhDong, nguoi: { email: string; vaiTro: readonly string[] }, luat: ReadonlyMap<string, VanBanLuat>, ngay: string, ghiChu?: string,
): { ok: true; h: HangDuyet<T> } | { ok: false; loi: string } => {
  const vai = vaiCho(hd, nguoi.vaiTro);
  const gc = ghiChu?.replace(/\s+/g, ' ').trim().slice(0, 300) || undefined;
  if (hd === 'go' && h.trangThai !== 'xuat-ban') {
    if (!h.banXuatBan) return { ok: false, loi: 'Không có bản nào đang chạy trong trò chơi.' };
    if (!vai) return { ok: false, loi: 'Vai trò của bạn không gỡ được (cần Quản trị / Xuất bản).' };
    return { ok: true, h: { ...h, banXuatBan: null, phienBanXuatBan: null, lichSu: cat([...h.lichSu, { luc: ngay, nguoi: nguoi.email, hanhDong: 'go', ...(gc ? { ghiChu: gc } : {}) }]) } };
  }
  const bg = { ...h, nguoiSoan: h.nguoiSoan } as unknown as BanGhi<T>;
  const r = chuyenTrangThai(bg, hd, { id: nguoi.email, vai: vai ?? (nguoi.vaiTro[0] as VaiTro) ?? 'agent' }, luat, ngay, gc);
  if (!r.ok) return r;
  const moi = { ...h, ...(r.bg as unknown as HangDuyet<T>), lichSu: cat(r.bg.lichSu as LichSuNd[]) };
  if (hd === 'xuat-ban') { moi.banXuatBan = h.noiDung; moi.phienBanXuatBan = h.phienBan; }
  if (hd === 'go') { moi.banXuatBan = null; moi.phienBanXuatBan = null; }
  return { ok: true, h: moi };
};

/** Điều kiện riêng của NPC trước khi gửi duyệt / xuất bản (ngoài ba luật cứng). `cauHoiDangChay` = mã câu hỏi có bản đang chạy. */
export const kiemNpcTruoc = (hd: HanhDong, n: NpcNhap, cauHoiCo: ReadonlySet<string>, cauHoiDangChay: ReadonlySet<string>, luatCo: ReadonlySet<string>): string | null => {
  if (hd !== 'gui' && hd !== 'duyet' && hd !== 'xuat-ban') return null;
  const k = kiemCayThoai(n.thoai, cauHoiCo);
  if (k.loi.length) return `Cây hội thoại còn lỗi: ${k.loi.join(' ')}`;
  const thieuLuat = n.luatIds.filter((l) => !luatCo.has(l));
  if (thieuLuat.length) return `Văn bản luật không có trong thư viện: ${thieuLuat.join(', ')}.`;
  if (hd === 'xuat-ban') {
    if (n.x === null || n.z === null) return 'NPC chưa có vị trí - đặt trong World Editor trước khi xuất bản.';
    const chua = [...new Set(n.thoai.flatMap((t) => t.cauHoiIds ?? []))].filter((c) => !cauHoiDangChay.has(c));
    if (chua.length) return `Câu hỏi chưa xuất bản (xuất bản câu hỏi trước): ${chua.join(', ')}.`;
  }
  return null;
};
/** Gỡ / sửa câu hỏi đang được NPC đang chạy dùng thì chặn gỡ (người chơi bấm vào NPC sẽ thiếu câu). */
export const npcDungCauHoi = (idCau: string, npcDangChay: ReadonlyArray<{ id: string; ten: string; thoai: readonly NutThoai[] }>): string[] =>
  npcDangChay.filter((n) => n.thoai.some((t) => t.cauHoiIds?.includes(idCau))).map((n) => n.ten);

// ------------------------------------------------------------------------------------------------ gói
export type CauHoiGoi = Omit<CauHoi, 'dapAn'> & { answerHash: string };
export interface PhanNoiDung { cauHoi: CauHoiGoi[]; npc: Npc[]; luat: VanBanLuat[] }
export interface KetQuaPhan { phan: PhanNoiDung; dapAn: Record<string, { dapAn: number; doKho: number }>; canhBao: string[] }

/** Dựng phần NPC / câu hỏi / luật của gói từ các BẢN ĐANG CHẠY. Chỉ kèm văn bản luật được trỏ tới. */
export const dungPhanNoiDung = (
  cauHoi: readonly CauHoi[], npc: ReadonlyArray<NpcNhap & { id: string }>, luat: readonly VanBanLuat[], muoi: string, ngay: string,
): KetQuaPhan => {
  const canhBao: string[] = [];
  const coCau = new Set(cauHoi.map((c) => c.id));
  const dsNpc: Npc[] = [];
  for (const n of npc) {
    if (n.x === null || n.z === null) { canhBao.push(`NPC "${n.ten}" chưa có vị trí - bỏ khỏi gói.`); continue; }
    const thoai = n.thoai.map((t) => {
      const ids = (t.cauHoiIds ?? []).filter((c) => coCau.has(c));
      if (ids.length !== (t.cauHoiIds ?? []).length) canhBao.push(`NPC "${n.ten}", nút "${t.id}": bỏ câu hỏi chưa xuất bản.`);
      return { id: t.id, chu: t.chu, tiep: t.tiep.map((x) => ({ nhan: x.nhan, den: x.den })), ...(ids.length ? { cauHoiIds: ids } : {}) };
    });
    dsNpc.push({ id: n.id, ten: n.ten, vai: n.vai, x: n.x, z: n.z, huong: n.huong, hoSo: n.hoSo, thoai, luatIds: n.luatIds });
  }
  const can = new Set([...cauHoi.flatMap((c) => c.luatIds), ...dsNpc.flatMap((n) => n.luatIds)]);
  const theoId = new Map(luat.map((l) => [l.id, l]));
  for (const id of can) {
    const l = theoId.get(id);
    if (!l) canhBao.push(`Văn bản luật "${id}" không còn trong thư viện.`);
    else if (!conHieuLuc(l, ngay)) canhBao.push(`Văn bản "${l.soHieu}" không có hiệu lực ngày ${ngay} - gỡ nội dung gắn nó.`);
  }
  const dapAn: KetQuaPhan['dapAn'] = {};
  for (const c of cauHoi) dapAn[c.id] = { dapAn: c.dapAn, doKho: c.doKho };
  return {
    phan: {
      cauHoi: cauHoi.map(({ dapAn: d, ...c }) => ({ ...c, answerHash: bamDapAn(muoi, c.id, d) })),
      npc: dsNpc,
      luat: luat.filter((l) => can.has(l.id)),
    },
    dapAn, canhBao,
  };
};

/** Gộp phần NPC / câu hỏi / luật vào gói nội dung hiện có: GIỮ `taiSan` (ST9) + đáp án `nv:*`; thay phần còn lại. */
export const gopPhanVaoGoi = (cu: { noiDung: string; dapAn: string } | null, phan: PhanNoiDung, dapAnCau: KetQuaPhan['dapAn'], muoi: string, ngay: string): { noiDung: string; dapAn: string } => {
  let nd: Record<string, unknown> = {}; let da: Record<string, unknown> = {};
  try { const x = cu ? JSON.parse(cu.noiDung) : {}; if (x && typeof x === 'object' && !Array.isArray(x)) nd = x; } catch { /* hỏng: dựng mới */ }
  try { const x = cu ? JSON.parse(cu.dapAn) : {}; if (x && typeof x === 'object' && !Array.isArray(x)) da = x; } catch { /* hỏng */ }
  const nv = Object.fromEntries(Object.entries(da).filter(([k]) => k.startsWith('nv:')));
  const moi: Record<string, unknown> = { v: 1, muoi, ngay, cauHoi: phan.cauHoi, npc: phan.npc, luat: phan.luat };
  if (nd.taiSan !== undefined) moi.taiSan = nd.taiSan;
  return { noiDung: JSON.stringify(moi), dapAn: JSON.stringify({ ...dapAnCau, ...nv }) };
};

/** So phần mới với gói đang phục vụ (xem trước): mã thêm / bỏ / đổi. */
export const soPhan = (cuNoiDung: string | null, moi: PhanNoiDung): Record<'cauHoi' | 'npc' | 'luat', { them: number; bo: number; doi: number }> => {
  let cu: Partial<Record<'cauHoi' | 'npc' | 'luat', Array<{ id: string }>>> = {};
  try { cu = cuNoiDung ? JSON.parse(cuNoiDung) : {}; } catch { /* hỏng */ }
  const mot = (a: ReadonlyArray<{ id: string }> | undefined, b: ReadonlyArray<{ id: string }>, boHash = false) => {
    const k = (x: { id: string }) => JSON.stringify(boHash ? { ...x, answerHash: undefined } : x);
    const ma = new Map((Array.isArray(a) ? a : []).map((x) => [x.id, k(x)]));
    const mb = new Map(b.map((x) => [x.id, k(x)]));
    return { them: [...mb.keys()].filter((x) => !ma.has(x)).length, bo: [...ma.keys()].filter((x) => !mb.has(x)).length, doi: [...mb].filter(([x, v]) => ma.has(x) && ma.get(x) !== v).length };
  };
  return { cauHoi: mot(cu.cauHoi, moi.cauHoi, true), npc: mot(cu.npc, moi.npc), luat: mot(cu.luat, moi.luat) };
};

// ------------------------------------------------------------------------------------------------ chơi thử + hiển thị
/** Gói tạm cho "Chơi thử NPC" ở studio: bản nháp NPC + câu hỏi đang soạn (kể cả chưa duyệt), muối cố định. */
export const goiChoiThu = (npc: NpcNhap & { id: string }, cauHoi: readonly CauHoi[], luat: readonly VanBanLuat[]): { goi: GoiNoiDung; npc: Npc } => {
  const dung = new Set(npc.thoai.flatMap((t) => t.cauHoiIds ?? []));
  const ch = cauHoi.filter((c) => dung.has(c.id));
  const n: Npc = { id: npc.id, ten: npc.ten, vai: npc.vai, x: npc.x ?? 0, z: npc.z ?? 0, huong: npc.huong, hoSo: npc.hoSo, thoai: npc.thoai, luatIds: npc.luatIds };
  const can = new Set([...ch.flatMap((c) => c.luatIds), ...npc.luatIds]);
  return {
    goi: { v: 1, muoi: 'choi-thu', ngay: '', cauHoi: ch.map(({ dapAn, ...c }) => ({ ...c, answerHash: bamDapAn('choi-thu', c.id, dapAn) })), npc: [n], luat: luat.filter((l) => can.has(l.id)) },
    npc: n,
  };
};

const bamChuoi = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 997; };
/** Tạo hình để DỰNG một NPC của gói (ST6g): hồ sơ trong gói, gói cũ không có thì sinh tất định theo mã; công an mặc sắc phục. */
export const hoSoHienThi = (n: Pick<Npc, 'id' | 'vai'> & { hoSo?: unknown }): HoSoV2 => {
  const h = n.hoSo && typeof n.hoSo === 'object' ? chuanHoaV2(n.hoSo) : hoSoNpc(bamChuoi(n.id), 7);
  return n.vai === 'cskv' || n.vai === 'csgt' ? { ...h, trangPhuc: 'cskv', ao: 'theo-bo', quan: 'theo-bo' } : h;
};

export const nhanChuDe = (c: string): string => NHAN_CHU_DE[c as ChuDe] ?? c;
