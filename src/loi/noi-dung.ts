/**
 * NỘI DUNG TRÒ CHƠI: NPC, CÂU HỎI, THƯ VIỆN LUẬT (đợt 4, Phase D5) - THUẦN. Dùng chung cho studio (soạn), Worker (kiểm khi ghi /
 * xuất bản - sau C3) và trò chơi (đọc gói).
 *
 * QUY TRÌNH (Q6 - người dùng chốt: trích luật BẮT BUỘC qua thẩm định pháp lý):
 *   soan --gui--> cho-duyet --duyet--> (gắn luật ? cho-tham-dinh --tham-dinh--> ) da-duyet --xuat-ban--> xuat-ban
 *   mọi bước sau "soan" có thể --tra-lai--> soan;  xuat-ban --go--> luu-tru;  rollback = xuất bản lại một phiên bản cũ đã duyệt.
 * Ba luật cứng (kiểm ở `chuyenTrangThai`, có phép thử):
 *   1. Người soạn KHÔNG tự duyệt / tự thẩm định nội dung của chính mình.
 *   2. Nội dung gắn luật PHẢI qua thẩm định pháp lý bởi người có vai `tham-dinh`.
 *   3. Nội dung gắn một văn bản luật HẾT HIỆU LỰC (hoặc chưa có hiệu lực) vào ngày xuất bản thì KHÔNG xuất bản được.
 */

import type { HoSoV2 } from './nhan-vat-v2';

export type VaiTro = 'quan-tri' | 'bien-tap' | 'tham-dinh' | 'xuat-ban' | 'giam-sat' | 'agent';
export type ChuDe = 'antt' | 'ttatgt' | 'dia-phuong';
export const NHAN_CHU_DE: Record<ChuDe, string> = { antt: 'An ninh trật tự', ttatgt: 'Trật tự an toàn giao thông', 'dia-phuong': 'Địa phương' };

export interface VanBanLuat {
  id: string;
  /** Số hiệu văn bản, vd "168/2024/NĐ-CP". */
  soHieu: string;
  ten: string;
  /** Điều / khoản / điểm, vd "Điều 7 khoản 1 điểm a". */
  dieuKhoan: string;
  /** Trích nguyên văn đoạn áp dụng. */
  trich: string;
  /** Ngày ISO `YYYY-MM-DD`. */
  hieuLucTu: string;
  hieuLucDen: string | null;
  /** Đường dẫn nguồn chính thức (http/https). */
  nguon: string;
}

export interface CauHoi {
  id: string;
  chuDe: ChuDe;
  doKho: 1 | 2 | 3;
  cauHoi: string;
  luaChon: string[];
  /** Chỉ số đáp án đúng trong `luaChon` - KHÔNG đi vào gói gửi máy khách (xem `goiNoiDung`). */
  dapAn: number;
  giaiThich: string;
  luatIds: string[];
}

export type VaiNpc = 'cskv' | 'csgt' | 'truong-ap' | 'huong-dan-vien' | 'nguoi-dan';
export interface NutThoai { id: string; chu: string; tiep: Array<{ nhan: string; den: string }>; cauHoiIds?: string[] }
/**
 * NPC trong gói. ST6 (13/11/2026) thêm hai trường TÙY CHỌN (gói cũ không có - trò chơi phải giữ tương thích): `huong` = góc quay
 * quanh trục đứng (radian, 0 = nhìn về -z như `rotation.y` của three.js), `hoSo` = tạo hình hồ sơ v2 (`chuanHoaV2`).
 */
export interface Npc { id: string; ten: string; vai: VaiNpc; x: number; z: number; thoai: NutThoai[]; luatIds: string[]; huong?: number; hoSo?: HoSoV2 }

export type TrangThai = 'soan' | 'cho-duyet' | 'cho-tham-dinh' | 'da-duyet' | 'xuat-ban' | 'luu-tru';
export type HanhDong = 'gui' | 'duyet' | 'tham-dinh' | 'xuat-ban' | 'tra-lai' | 'go';
export interface BanGhi<T> {
  noiDung: T & { luatIds: string[] };
  trangThai: TrangThai;
  phienBan: number;
  nguoiSoan: string;
  nguoiDuyet: string | null;
  nguoiThamDinh: string | null;
  lichSu: Array<{ luc: string; nguoi: string; hanhDong: HanhDong; ghiChu?: string }>;
}

export const DUOC: Record<HanhDong, VaiTro[]> = {
  gui: ['bien-tap', 'agent', 'quan-tri'], duyet: ['bien-tap', 'quan-tri'], 'tham-dinh': ['tham-dinh'],
  'xuat-ban': ['xuat-ban', 'quan-tri'], 'tra-lai': ['bien-tap', 'tham-dinh', 'xuat-ban', 'quan-tri'], go: ['xuat-ban', 'quan-tri'],
};

/** Văn bản có hiệu lực vào ngày `ngay` (ISO). */
export const conHieuLuc = (l: Pick<VanBanLuat, 'hieuLucTu' | 'hieuLucDen'>, ngay: string): boolean => l.hieuLucTu <= ngay && (l.hieuLucDen === null || ngay <= l.hieuLucDen);

export const chuyenTrangThai = <T>(
  bg: BanGhi<T>, hd: HanhDong, nguoi: { id: string; vai: VaiTro }, luat: ReadonlyMap<string, VanBanLuat>, ngay: string, ghiChu?: string,
): { ok: true; bg: BanGhi<T> } | { ok: false; loi: string } => {
  if (!DUOC[hd].includes(nguoi.vai)) return { ok: false, loi: `Vai "${nguoi.vai}" không được ${hd}.` };
  const gan = bg.noiDung.luatIds.length > 0;
  const di = (trangThai: TrangThai, them: Partial<BanGhi<T>> = {}) => ({ ok: true as const, bg: { ...bg, ...them, trangThai, lichSu: [...bg.lichSu, { luc: ngay, nguoi: nguoi.id, hanhDong: hd, ...(ghiChu ? { ghiChu } : {}) }] } });
  switch (hd) {
    case 'gui':
      return bg.trangThai === 'soan' ? di('cho-duyet') : { ok: false, loi: 'Chỉ gửi duyệt được bản đang soạn.' };
    case 'duyet':
      if (bg.trangThai !== 'cho-duyet') return { ok: false, loi: 'Bản không ở trạng thái chờ duyệt.' };
      if (nguoi.id === bg.nguoiSoan) return { ok: false, loi: 'Người soạn không tự duyệt nội dung của mình.' };
      return di(gan ? 'cho-tham-dinh' : 'da-duyet', { nguoiDuyet: nguoi.id });
    case 'tham-dinh':
      if (bg.trangThai !== 'cho-tham-dinh') return { ok: false, loi: 'Bản không ở trạng thái chờ thẩm định.' };
      if (nguoi.id === bg.nguoiSoan) return { ok: false, loi: 'Người soạn không tự thẩm định nội dung của mình.' };
      for (const id of bg.noiDung.luatIds) { const l = luat.get(id); if (!l) return { ok: false, loi: `Không có văn bản luật "${id}" trong thư viện.` }; }
      return di('da-duyet', { nguoiThamDinh: nguoi.id });
    case 'xuat-ban': {
      if (bg.trangThai !== 'da-duyet') return { ok: false, loi: 'Chỉ xuất bản được bản đã duyệt.' };
      if (gan && !bg.nguoiThamDinh) return { ok: false, loi: 'Nội dung gắn luật phải qua thẩm định pháp lý.' };
      for (const id of bg.noiDung.luatIds) {
        const l = luat.get(id);
        if (!l || !conHieuLuc(l, ngay)) return { ok: false, loi: `Văn bản "${l?.soHieu ?? id}" không có hiệu lực vào ${ngay} - không xuất bản được.` };
      }
      return di('xuat-ban');
    }
    case 'tra-lai':
      return bg.trangThai !== 'soan' && bg.trangThai !== 'luu-tru' ? di('soan', { nguoiDuyet: null, nguoiThamDinh: null, phienBan: bg.phienBan + 1 }) : { ok: false, loi: 'Không có gì để trả lại.' };
    case 'go':
      return bg.trangThai === 'xuat-ban' ? di('luu-tru') : { ok: false, loi: 'Chỉ gỡ được bản đang xuất bản.' };
    default:
      return { ok: false, loi: 'Hành động lạ.' };
  }
};

// ---- Kiểm câu hỏi + CSV.
const MA = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const kiemCauHoi = (c: Partial<CauHoi>): string[] => {
  const loi: string[] = [];
  if (!c.id || !MA.test(c.id)) loi.push('mã câu hỏi phải là chữ thường không dấu, số, gạch nối');
  if (!c.chuDe || !(c.chuDe in NHAN_CHU_DE)) loi.push('chủ đề phải là antt / ttatgt / dia-phuong');
  if (![1, 2, 3].includes(Number(c.doKho))) loi.push('độ khó phải là 1, 2 hoặc 3');
  if (!c.cauHoi || c.cauHoi.trim().length < 5) loi.push('câu hỏi quá ngắn');
  if (!Array.isArray(c.luaChon) || c.luaChon.length < 2 || c.luaChon.length > 6 || c.luaChon.some((x) => !x?.trim())) loi.push('cần 2-6 lựa chọn, không để trống');
  else if (new Set(c.luaChon.map((x) => x.trim().toLowerCase())).size !== c.luaChon.length) loi.push('hai lựa chọn trùng nhau');
  if (!Number.isInteger(c.dapAn) || c.dapAn! < 0 || c.dapAn! >= (c.luaChon?.length ?? 0)) loi.push('đáp án không trỏ vào lựa chọn nào');
  if (!c.giaiThich || c.giaiThich.trim().length < 5) loi.push('thiếu giải thích');
  return loi;
};

/** Tách một dòng CSV (RFC 4180: nháy kép, nháy kép đôi trong ô, dấu phẩy trong ô). */
const tachDong = (s: string): string[] => {
  const ra: string[] = []; let o = ''; let nhay = false;
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (nhay) { if (c === '"' && s[i + 1] === '"') { o += '"'; i += 1; } else if (c === '"') nhay = false; else o += c; }
    else if (c === '"') nhay = true; else if (c === ',') { ra.push(o); o = ''; } else o += c;
  }
  ra.push(o);
  return ra;
};
export const COT_CSV = ['ma', 'chu_de', 'do_kho', 'cau_hoi', 'a', 'b', 'c', 'd', 'dap_an', 'giai_thich', 'luat'] as const;

/** Nhập CSV câu hỏi. Lỗi báo ĐÚNG SỐ DÒNG của tệp (dòng 1 = tiêu đề). Dòng lỗi bị bỏ, dòng đúng vẫn nhận. */
export const nhapCsvCauHoi = (csv: string): { cauHoi: CauHoi[]; loi: Array<{ dong: number; loi: string }> } => {
  const dong = csv.replace(/^﻿/, '').split(/\r?\n/);
  const tieuDe = tachDong(dong[0] ?? '').map((x) => x.trim().toLowerCase());
  const thieu = COT_CSV.filter((c) => !tieuDe.includes(c));
  if (thieu.length) return { cauHoi: [], loi: [{ dong: 1, loi: `thiếu cột: ${thieu.join(', ')}` }] };
  const cot = (r: string[], c: (typeof COT_CSV)[number]) => (r[tieuDe.indexOf(c)] ?? '').trim();
  const cauHoi: CauHoi[] = []; const loi: Array<{ dong: number; loi: string }> = []; const daCo = new Set<string>();
  dong.slice(1).forEach((s, i) => {
    if (!s.trim()) return;
    const r = tachDong(s); const so = i + 2;
    const luaChon = (['a', 'b', 'c', 'd'] as const).map((k) => cot(r, k)).filter(Boolean);
    const da = cot(r, 'dap_an').toUpperCase();
    const c: CauHoi = {
      id: cot(r, 'ma'), chuDe: cot(r, 'chu_de') as ChuDe, doKho: Number(cot(r, 'do_kho')) as 1, cauHoi: cot(r, 'cau_hoi'), luaChon,
      dapAn: /^[A-D]$/.test(da) ? da.charCodeAt(0) - 65 : -1, giaiThich: cot(r, 'giai_thich'), luatIds: cot(r, 'luat').split(/[;|]/).map((x) => x.trim()).filter(Boolean),
    };
    const l = kiemCauHoi(c);
    if (daCo.has(c.id)) l.push(`mã "${c.id}" trùng dòng trước`);
    if (l.length) { loi.push({ dong: so, loi: l.join('; ') }); return; }
    daCo.add(c.id); cauHoi.push(c);
  });
  return { cauHoi, loi };
};

const oCsv = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export const xuatCsvCauHoi = (ds: readonly CauHoi[]): string =>
  [COT_CSV.join(','), ...ds.map((c) => [c.id, c.chuDe, String(c.doKho), c.cauHoi, c.luaChon[0] ?? '', c.luaChon[1] ?? '', c.luaChon[2] ?? '', c.luaChon[3] ?? '', String.fromCharCode(65 + c.dapAn), c.giaiThich, c.luatIds.join(';')].map(oCsv).join(','))].join('\n');

// ---- Gói nội dung gửi máy khách.
/**
 * `answerHash`: máy khách tự chấm khi OFFLINE bằng cách băm lựa chọn của người chơi và so - không có đáp án thô trong gói. Đây là
 * CHE MẮT (4 lựa chọn thì thử là ra), không phải bảo mật: điểm chỉ được công nhận khi Worker CHẤM LẠI từ bản gốc (E2).
 */
export const bamDapAn = (muoi: string, idCau: string, chiSo: number): string => {
  const s = `${muoi}:${idCau}:${chiSo}`;
  let a = 2166136261; let b = 5381;
  for (let i = 0; i < s.length; i += 1) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
};

export interface GoiNoiDung {
  v: 1; muoi: string; ngay: string;
  cauHoi: Array<Omit<CauHoi, 'dapAn'> & { answerHash: string }>;
  npc: Npc[];
  luat: VanBanLuat[];
}

/** Đóng gói CHỈ những bản đã xuất bản; chỉ kèm văn bản luật được trỏ tới. */
export const goiNoiDung = (cauHoi: ReadonlyArray<BanGhi<CauHoi>>, npc: ReadonlyArray<BanGhi<Npc>>, luat: ReadonlyMap<string, VanBanLuat>, ngay: string, muoi: string): GoiNoiDung => {
  const ch = cauHoi.filter((b) => b.trangThai === 'xuat-ban').map((b) => b.noiDung);
  const np = npc.filter((b) => b.trangThai === 'xuat-ban').map((b) => b.noiDung);
  const can = new Set([...ch, ...np].flatMap((x) => x.luatIds));
  return {
    v: 1, muoi, ngay,
    cauHoi: ch.map(({ dapAn, ...c }) => ({ ...c, answerHash: bamDapAn(muoi, c.id, dapAn) })),
    npc: np,
    luat: [...luat.values()].filter((l) => can.has(l.id)),
  };
};

/** Máy khách chấm tạm (offline). */
export const chamTam = (goi: Pick<GoiNoiDung, 'muoi'>, c: { id: string; answerHash: string }, chon: number): boolean => bamDapAn(goi.muoi, c.id, chon) === c.answerHash;
