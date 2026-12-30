/**
 * Phase SEC3 (15/11/2026): CẢNH BÁO + CHẶN (= AN3 + SPEC MON-03 / MON-04 / IAM-08) - lõi THUẦN dùng chung Worker api
 * (`workers/api/src/canh-bao.ts`, `khach-la.ts`) và studio (`src/studio/an-ninh-chan.ts`).
 *
 *  - CẢNH BÁO NGƯỠNG: đếm theo mức trong cửa sổ `cuaSo` phút (bảng tổng `an_ninh_tong` khung 5 phút), vượt ngưỡng -> MỘT dòng
 *    `canh_bao_an_ninh` (chống lặp giữa isolate bằng INSERT ... WHERE NOT EXISTS: trong `lamMoi` phút chỉ báo lại khi số tăng >= `tang` %).
 *  - TELEGRAM: tin nhắn KHÔNG chứa IP / mã thiết bị (dịch vụ ngoài) - chỉ mức, số, cửa sổ, quốc gia, email đã che + liên kết studio.
 *  - CHỐNG CHẶN NHẦM: không chặn dải riêng / loopback, IP của chính quản trị đang thao tác, mục trùng DANH SÁCH CHO PHÉP; mạng rộng hơn
 *    /16 (v4) hoặc /48 (v6), chặn quốc gia, chặn vĩnh viễn = xác nhận lần hai + phiên Access <= 5 phút.
 *  - DANH SÁCH CHẶN: lọc / tìm / sắp xếp / phân trang 25 (query URL đối xứng), trạng thái Hiệu lực / Hết hạn / Đã hủy.
 *  - WAF (tùy chọn): danh sách IP đẩy lên Cloudflare IP List (token phạm vi hẹp do người dùng cấp).
 */
import { lucD1, MUC_NGUONG, type CanhBao, type MucNguong, type NguongAnNinh } from './an-ninh';
import { chuanHoaCidr, cidrQuaRong, docCidr, docIp, trongCidr, type Cidr } from './khach-la';

const PHUT = 60_000;

// ---------------------------------------------------------------- cảnh báo ngưỡng

/** Mỗi isolate kiểm ngưỡng tối đa một lần / 30 s, và CHỈ khi vừa ghi sự kiện (không sự kiện = không tốn lượt D1). */
export const KIEM_NGUONG_MS = 30_000;
/** Đầu cửa sổ, làm tròn xuống khung 5 phút (khung đầu có thể đếm dư tối đa 5 phút - an toàn cho cảnh báo). */
export const mocCuaSo = (bayGio: number, cuaSo: number): string => lucD1(Math.floor((bayGio - cuaSo * PHUT) / 300_000) * 300_000);
export const SQL_DEM_CUA_SO = "SELECT muc, SUM(so) AS so FROM an_ninh_tong WHERE buoc = '5p' AND moc >= ?1 GROUP BY muc";

/**
 * Có báo lại không: chưa báo trong `lamMoi` phút -> có; đã báo -> chỉ khi số hiện tại >= số lần trước x (1 + tang %).
 * (Cùng luật với câu SQL của `lenhCanhBaoNguong` - hàm này để studio / phép thử giải thích được.)
 */
export const nenBaoLai = (so: number, truoc: { so: number; luc: number } | null, n: Pick<NguongAnNinh, 'lamMoi' | 'tang'>, bayGio: number): boolean =>
  !truoc || bayGio - truoc.luc >= n.lamMoi * PHUT || so >= truoc.so * (1 + n.tang / 100);

/** Một câu (RETURNING id) - chỉ isolate thắng nhận được id và gửi Telegram. */
export const lenhCanhBaoNguong = (c: CanhBao, n: NguongAnNinh, bayGio: number): { sql: string; thamSo: unknown[] } => ({
  sql: `INSERT INTO canh_bao_an_ninh (loai, muc, so, nguong, cua_so, telegram) SELECT 'nguong', ?1, ?2, ?3, ?4, ?5
        WHERE NOT EXISTS (SELECT 1 FROM canh_bao_an_ninh WHERE loai = 'nguong' AND muc = ?1 AND luc > ?6 AND ?2 < so * ?7) RETURNING id`,
  thamSo: [c.muc, c.so, c.nguong, n.cuaSo, n.telegram ? 'cho' : 'tat', lucD1(bayGio - n.lamMoi * PHUT), 1 + n.tang / 100],
});

// SEC4 (0032): 'san-sang' (mất / phục hồi sẵn sàng - MON-06), 'toan-ven' (chuỗi niêm phong kiểm toán hỏng - MON-02).
export const LOAI_CANH_BAO = ['nguong', 'dang-nhap-la', 'cau-hinh', 'san-sang', 'toan-ven'] as const;
export type LoaiCanhBao = (typeof LOAI_CANH_BAO)[number];
export interface DongCanhBao {
  id: number; loai: LoaiCanhBao; muc: MucNguong; so: number; nguong: number; cuaSo: number; chiTiet: string | null;
  telegram: string; luc: string; xacNhanBoi: string | null; xacNhanLuc: string | null;
}

/** Email cán bộ trong tin nhắn ra ngoài: `ng***@tsumind.com`. */
export const anEmail = (e: string): string => {
  const [ten, mien] = e.split('@');
  return mien ? `${ten.slice(0, 2)}***@${mien}` : '***';
};

const NHAN_MUC_TB: Record<MucNguong, string> = { 'thong-tin': 'Thông tin', nghi: 'Đáng ngờ', 'khach-la': 'Khách lạ', chan: 'Bị chặn' };
export const NHAN_HANH_DONG_TB: Record<string, string> = {
  'sua-nguong-an-ninh': 'đổi ngưỡng cảnh báo', 'sua-chan-tu-dong': 'đổi ngưỡng chặn tự động', 'dat-vai-tro': 'đổi vai trò studio',
  'sua-cho-phep-ip': 'sửa danh sách cho phép', 'chan-ip': 'chặn quốc gia / vĩnh viễn', 'sua-han-chan-ip': 'đặt chặn vĩnh viễn',
};

const docJson = (s: string | null): Record<string, unknown> => { try { const v = JSON.parse(s ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };

/** Câu một dòng (banner / toast studio). */
export const cauCanhBao = (d: Pick<DongCanhBao, 'loai' | 'muc' | 'so' | 'nguong' | 'cuaSo' | 'chiTiet'>, nhanMuc: (m: string) => string = (m) => NHAN_MUC_TB[m as MucNguong] ?? m): string => {
  const ct = docJson(d.chiTiet);
  if (d.loai === 'nguong') return `${nhanMuc(d.muc)}: ${d.so} sự kiện trong ${d.cuaSo} phút (ngưỡng ${d.nguong}).`;
  if (d.loai === 'dang-nhap-la') return `Đăng nhập studio từ quốc gia mới (${String(ct.quocGia ?? '?')}): ${String(ct.email ?? '')}.`;
  if (d.loai === 'san-sang') return typeof ct.cau === 'string' ? ct.cau : 'Thay đổi trạng thái sẵn sàng.';
  if (d.loai === 'toan-ven') return `Nhật ký kiểm toán MẤT TOÀN VẸN (${Array.isArray(ct.loi) ? ct.loi.length : 0} niêm lệch) - mở An ninh > Kiểm toán > Xác minh, làm theo sổ tay ứng phó sự cố.`;
  return `Thay đổi nhạy cảm: ${NHAN_HANH_DONG_TB[String(ct.hanhDong)] ?? String(ct.hanhDong ?? '')} bởi ${String(ct.email ?? '')}.`;
};

/** Tin nhắn Telegram (văn bản thuần, không parse_mode - không phải thoát ký tự). Không IP, email đã che. */
export const noiDungTelegram = (d: Pick<DongCanhBao, 'loai' | 'muc' | 'so' | 'nguong' | 'cuaSo' | 'chiTiet' | 'luc'>, gocStudio: string): string => {
  const ct = docJson(d.chiTiet);
  const ra = { ...d, chiTiet: JSON.stringify({ ...ct, email: typeof ct.email === 'string' ? anEmail(ct.email) : ct.email }) };
  const dau = d.loai === 'nguong' ? (d.muc === 'chan' || d.muc === 'khach-la' ? '[KHẨN]' : '[CẢNH BÁO]') : d.loai === 'dang-nhap-la' ? '[ĐĂNG NHẬP LẠ]'
    : d.loai === 'san-sang' ? (d.muc === 'chan' ? '[MẤT SẴN SÀNG]' : '[PHỤC HỒI]') : d.loai === 'toan-ven' ? '[KHẨN - TOÀN VẸN]' : '[THAY ĐỔI]';
  const gio = new Date(Date.parse(`${d.luc.replace(' ', 'T')}Z`) + 7 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ');
  return `${dau} Núi Cấm 3D - ${cauCanhBao(ra)}\nLúc ${gio} (giờ VN).\nXem: ${gocStudio}/an-ninh/su-kien`;
};

// ---------------------------------------------------------------- đăng nhập studio bất thường (IAM-08)

/** Quốc gia mới với tài khoản ĐÃ có lịch sử -> cảnh báo. Lần đầu tiên của tài khoản thì không (chưa có gì để so). */
export const laDangNhapLa = (quocGia: string | null, daCo: readonly string[], soLanTruoc: number): boolean =>
  !!quocGia && soLanTruoc > 0 && !daCo.includes(quocGia);

// ---------------------------------------------------------------- chặn: mục, lý do, chống chặn nhầm

export const MAU_LY_DO = { 'tan-cong': 'Tấn công', 'gian-lan': 'Gian lận', spam: 'Spam', khac: 'Khác' } as const;
export type MauLyDo = keyof typeof MAU_LY_DO;
export const NHAN_MAU: Record<string, string> = { ...MAU_LY_DO, 'tu-dong': 'Tự động' };
export const HAN_NHANH: ReadonlyArray<{ gio: number; nhan: string }> = [
  { gio: 1, nhan: '1 giờ' }, { gio: 24, nhan: '24 giờ' }, { gio: 168, nhan: '7 ngày' }, { gio: 720, nhan: '30 ngày' }, { gio: 0, nhan: 'Vĩnh viễn' },
];
/** Thao tác cần phiên Access mới: số giây tối đa kể từ lúc Access cấp phiên (`iat`). */
export const PHIEN_XAC_NHAN_GIAY = 300;
export const phienConMoi = (iat: number, bayGio: number): boolean => iat > 0 && Math.floor(bayGio / 1000) - iat <= PHIEN_XAC_NHAN_GIAY;

/** Lý do: mẫu bắt buộc; chữ thêm bắt buộc (>= 3 ký tự) khi mẫu "Khác". */
export const docLyDoChan = (mau: unknown, lyDo: unknown): { mau: MauLyDo; lyDo: string | null } | { loi: string } => {
  if (typeof mau !== 'string' || !(mau in MAU_LY_DO)) return { loi: 'Chọn mẫu lý do (Tấn công / Gian lận / Spam / Khác).' };
  const chu = typeof lyDo === 'string' ? lyDo.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  if (mau === 'khac' && chu.length < 3) return { loi: 'Mẫu "Khác" cần ghi lý do (ít nhất 3 ký tự).' };
  return { mau: mau as MauLyDo, lyDo: chu || null };
};

export type LoaiMuc = 'ip' | 'mang' | 'quoc-gia';
export interface MucChan { loai: LoaiMuc; cidr: string | null; quocGia: string | null; c: Cidr | null }

/** ISO 3166-1 alpha-2: hai chữ cái (mã `cf-ipcountry`; `XX` / `T1` của Cloudflare không phải quốc gia). */
const QG = /^[A-Z]{2}$/;
export const docMucChan = (tho: unknown): MucChan | { loi: string } => {
  const s = typeof tho === 'string' ? tho.trim() : '';
  if (!s) return { loi: 'Nhập IP, mạng CIDR hoặc mã quốc gia.' };
  if (/^[A-Za-z]{2}$/.test(s)) {
    const qg = s.toUpperCase();
    if (!QG.test(qg) || qg === 'XX') return { loi: 'Mã quốc gia ISO 3166-1 alpha-2 không hợp lệ.' };
    return { loai: 'quoc-gia', cidr: null, quocGia: qg, c: null };
  }
  const c = docCidr(s);
  if (!c) return { loi: 'Không phải IPv4 / IPv6 / CIDR hợp lệ (vd 1.2.3.4, 1.2.3.0/24, 2001:db8::/48, CN).' };
  if (cidrQuaRong(c)) return { loi: 'Mạng quá rộng (IPv4 nhỏ hơn /8, IPv6 nhỏ hơn /16) - dễ chặn nhầm cả nước.' };
  const don = c.tien === (c.ban === 4 ? 32 : 128);
  return { loai: don ? 'ip' : 'mang', cidr: chuanHoaCidr(s), quocGia: null, c };
};
export const laLoi = <T extends object>(x: T | { loi: string }): x is { loi: string } => typeof (x as { loi?: string }).loi === 'string';

/** Dải riêng / loopback / liên kết cục bộ / CGNAT / đa hướng - không bao giờ là IP người chơi thật qua Cloudflare. */
export const DAI_RIENG = [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.168.0.0/16', '224.0.0.0/4', '240.0.0.0/4',
  '::/127', 'fc00::/7', 'fe80::/10', 'ff00::/8',
].map((x) => docCidr(x)!);

/** Hai mạng giao nhau <=> mạng rộng hơn chứa địa chỉ mạng của mạng hẹp hơn. */
export const giaoNhau = (a: Cidr, b: Cidr): boolean => {
  if (a.ban !== b.ban) return false;
  const [rong, hep] = a.tien <= b.tien ? [a, b] : [b, a];
  return trongCidr({ ban: hep.ban, so: hep.mang }, rong);
};

export interface BoiCanhChan { ipQuanTri: string | null; choPhep: readonly string[] }
/** Lỗi cứng (không cho chặn) hoặc danh sách lý do cần XÁC NHẬN LẦN HAI (rỗng = chặn thẳng). */
export const kiemChanNham = (m: MucChan, gio: number, b: BoiCanhChan): { loi: string } | { xacNhan: string[] } => {
  if (m.quocGia === 'VN') return { loi: 'Không chặn cả Việt Nam - người chơi chính ở đây.' };
  if (m.c) {
    if (DAI_RIENG.some((r) => giaoNhau(r, m.c!))) return { loi: 'Dải mạng riêng / loopback / nội bộ - không phải IP người chơi, chặn vô nghĩa.' };
    const qt = b.ipQuanTri ? docIp(b.ipQuanTri) : null;
    if (qt && trongCidr(qt, m.c)) return { loi: 'Mục này chứa IP của chính bạn - chặn sẽ khóa bạn khỏi trò chơi. Dùng IP / mạng hẹp hơn.' };
    const trung = b.choPhep.find((x) => { const c = docCidr(x); return c ? giaoNhau(c, m.c!) : false; });
    if (trung) return { loi: `Trùng danh sách cho phép (${trung}) - gỡ khỏi danh sách cho phép trước nếu thật sự muốn chặn.` };
  }
  const xacNhan: string[] = [];
  if (m.c && m.c.tien < (m.c.ban === 4 ? 16 : 48)) xacNhan.push(`Mạng rộng (/${m.c.tien}) - có thể chặn cả một nhà mạng / tỉnh.`);
  if (m.loai === 'quoc-gia') xacNhan.push(`Chặn cả quốc gia ${m.quocGia}.`);
  if (gio === 0) xacNhan.push('Chặn VĨNH VIỄN - chỉ gỡ được bằng tay.');
  return { xacNhan };
};

// ---------------------------------------------------------------- danh sách cho phép

export const TRAN_CHO_PHEP = 200;
export const docChoPhep = (x: unknown): { ds: string[] } | { loi: string } => {
  if (!Array.isArray(x)) return { loi: 'Danh sách cho phép là mảng IP / CIDR.' };
  if (x.length > TRAN_CHO_PHEP) return { loi: `Tối đa ${TRAN_CHO_PHEP} mục.` };
  const ds: string[] = [];
  for (const tho of x) {
    const c = typeof tho === 'string' ? docCidr(tho) : null;
    if (!c) return { loi: `Mục không hợp lệ: ${String(tho).slice(0, 60)}` };
    if (cidrQuaRong(c)) return { loi: `Mạng quá rộng: ${String(tho).slice(0, 60)}` };
    const s = chuanHoaCidr(tho)!;
    if (!ds.includes(s)) ds.push(s);
  }
  return { ds };
};
/** Ô nhập nhiều dòng / dấu phẩy -> mảng (dòng trống, chú thích sau `#` bị bỏ). */
export const tachChoPhep = (tho: string): string[] => tho.split(/[\n,]/).map((d) => d.replace(/#.*$/, '').trim()).filter(Boolean);

// ---------------------------------------------------------------- danh sách chặn: lọc / sắp / trang

export const CO_TRANG_CHAN = 25;
export const TRANG_THAI_CHAN = ['hieu-luc', 'het-han', 'da-huy'] as const;
export type TrangThaiChan = (typeof TRANG_THAI_CHAN)[number];
export const NHAN_TRANG_THAI_CHAN: Record<TrangThaiChan, string> = { 'hieu-luc': 'Đang hiệu lực', 'het-han': 'Đã hết hạn', 'da-huy': 'Đã hủy' };
export const LOAI_CHAN = ['ip', 'mang', 'quoc-gia', 'tu-dong'] as const;
export type LoaiChan = (typeof LOAI_CHAN)[number];
export const NHAN_LOAI_CHAN: Record<LoaiChan, string> = { ip: 'IP đơn', mang: 'Mạng CIDR', 'quoc-gia': 'Quốc gia', 'tu-dong': 'Tự động' };
export const SAP_CHAN = ['ma', 'het-han', 'tu-choi', 'tao'] as const;
export type SapChan = (typeof SAP_CHAN)[number];
const COT_SAP: Record<SapChan, string> = { ma: 'ma', 'het-han': "COALESCE(het_han, '9999-12-31 00:00:00')", 'tu-choi': 'so_tu_choi', tao: 'tao_luc' };

export interface LocChan { q: string; loai: LoaiChan[]; trangThai: TrangThaiChan[]; sap: SapChan; chieu: 'asc' | 'desc'; trang: number }
export const LOC_CHAN_DAU: LocChan = { q: '', loai: [], trangThai: ['hieu-luc'], sap: 'ma', chieu: 'desc', trang: 1 };

const ds = <T extends string>(tho: string | null, hopLe: readonly T[]): T[] =>
  [...new Set((tho ?? '').split(',').map((x) => x.trim()).filter((x): x is T => (hopLe as readonly string[]).includes(x)))];

export const docLocChan = (sp: URLSearchParams): LocChan => {
  const q = (sp.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 64);
  const tt = sp.get('tt');
  const sap = sp.get('sap') as SapChan;
  const trang = Number(sp.get('trang'));
  return {
    q, loai: ds(sp.get('loai'), LOAI_CHAN),
    // `tt` vắng = mặc định (đang hiệu lực); `tt=` rỗng = mọi trạng thái.
    trangThai: tt === null ? [...LOC_CHAN_DAU.trangThai] : ds(tt, TRANG_THAI_CHAN),
    sap: (SAP_CHAN as readonly string[]).includes(sap) ? sap : LOC_CHAN_DAU.sap,
    chieu: sp.get('chieu') === 'asc' ? 'asc' : 'desc',
    trang: Number.isInteger(trang) && trang >= 1 && trang <= 10_000 ? trang : 1,
  };
};
/** Ngược của `docLocChan` - chỉ ghi khác mặc định (URL gọn). */
export const chuoiLocChan = (l: LocChan): string => {
  const sp = new URLSearchParams();
  if (l.q) sp.set('q', l.q);
  if (l.loai.length) sp.set('loai', l.loai.join(','));
  if (l.trangThai.join(',') !== LOC_CHAN_DAU.trangThai.join(',')) sp.set('tt', l.trangThai.join(','));
  if (l.sap !== LOC_CHAN_DAU.sap) sp.set('sap', l.sap);
  if (l.chieu !== LOC_CHAN_DAU.chieu) sp.set('chieu', l.chieu);
  if (l.trang !== 1) sp.set('trang', String(l.trang));
  return sp.toString();
};

export const COT_CHAN = `ma, cidr, quoc_gia AS quocGia, het_han AS hetHan, ly_do AS lyDo, mau, boi, tao_luc AS taoLuc, so_tu_choi AS soTuChoi,
  tu_choi_cuoi AS tuChoiCuoi, huy_boi AS huyBoi, huy_ly_do AS huyLyDo, huy_luc AS huyLuc`;

/** Câu trang + câu đếm (cùng điều kiện, tham số đánh số liên tục). `bay` = bây giờ dạng D1. */
export const sqlDsChan = (l: LocChan, bay: string): { sql: string; sqlDem: string; thamSo: unknown[] } => {
  const thamSo: unknown[] = [];
  const them = (v: unknown) => { thamSo.push(v); return `?${thamSo.length}`; };
  const dk: string[] = [];
  if (l.trangThai.length && l.trangThai.length < TRANG_THAI_CHAN.length) {
    // SQLite từ chối tham số thừa: chỉ thêm `bay` khi có trạng thái dùng tới nó.
    const b = l.trangThai.some((t) => t !== 'da-huy') ? them(bay) : '';
    const theo: Record<TrangThaiChan, string> = {
      'hieu-luc': `(huy_luc IS NULL AND (het_han IS NULL OR het_han > ${b}))`,
      'het-han': `(huy_luc IS NULL AND het_han <= ${b})`,
      'da-huy': '(huy_luc IS NOT NULL)',
    };
    dk.push(`(${l.trangThai.map((t) => theo[t]).join(' OR ')})`);
  }
  if (l.loai.length) {
    const theo: Record<LoaiChan, string> = {
      ip: "(cidr IS NOT NULL AND instr(cidr, '/') = 0)", mang: "(instr(cidr, '/') > 0)", 'quoc-gia': '(quoc_gia IS NOT NULL)', 'tu-dong': "(boi = 'tu-dong')",
    };
    dk.push(`(${l.loai.map((t) => theo[t]).join(' OR ')})`);
  }
  if (l.q) {
    const m = /^CB-?(\d{1,12})$/i.exec(l.q);
    if (m) dk.push(`ma = ${them(Number(m[1]))}`);
    else {
      const k = them(`%${l.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
      dk.push(`(cidr LIKE ${k} ESCAPE '\\' OR quoc_gia LIKE ${k} ESCAPE '\\' OR ly_do LIKE ${k} ESCAPE '\\' OR boi LIKE ${k} ESCAPE '\\')`);
    }
  }
  const where = dk.length ? ` WHERE ${dk.join(' AND ')}` : '';
  const chieu = l.chieu === 'asc' ? 'ASC' : 'DESC';
  return {
    sql: `SELECT ${COT_CHAN} FROM chan_ip${where} ORDER BY ${COT_SAP[l.sap]} ${chieu}, ma ${chieu} LIMIT ${CO_TRANG_CHAN} OFFSET ${(l.trang - 1) * CO_TRANG_CHAN}`,
    sqlDem: `SELECT COUNT(*) AS n FROM chan_ip${where}`,
    thamSo,
  };
};

export interface DongChanIp {
  ma: number; cidr: string | null; quocGia: string | null; hetHan: string | null; lyDo: string | null; mau: string | null; boi: string; taoLuc: string;
  soTuChoi: number; tuChoiCuoi: string | null; huyBoi: string | null; huyLyDo: string | null; huyLuc: string | null;
}
export const trangThaiDong = (d: Pick<DongChanIp, 'hetHan' | 'huyLuc'>, bayGio: number): TrangThaiChan => {
  if (d.huyLuc) return 'da-huy';
  if (d.hetHan && Date.parse(`${d.hetHan.replace(' ', 'T')}Z`) <= bayGio) return 'het-han';
  return 'hieu-luc';
};
export const soTrang = (tong: number): number => Math.max(1, Math.ceil(tong / CO_TRANG_CHAN));

// ---------------------------------------------------------------- đếm lượt bị từ chối (gom trong isolate)

export const GOM_TU_CHOI_MS = 30_000;
export interface BoDemTuChoi { them: (ma: number) => void; lay: (bayGio: number) => Array<[number, number]> | null }
/** Đếm trong bộ nhớ; `lay` trả lô cần ghi khi đã >= 30 s từ lần ghi trước (và có gì để ghi), rồi xóa sạch. */
export const taoBoDemTuChoi = (): BoDemTuChoi => {
  const dem = new Map<number, number>();
  let cuoi = 0;
  return {
    them: (ma) => { if (dem.size < 5000 || dem.has(ma)) dem.set(ma, (dem.get(ma) ?? 0) + 1); },
    lay: (bayGio) => {
      if (!dem.size || bayGio - cuoi < GOM_TU_CHOI_MS) return null;
      cuoi = bayGio;
      const lo = [...dem];
      dem.clear();
      return lo;
    },
  };
};

// ---------------------------------------------------------------- WAF (Cloudflare IP List, tùy chọn)

export const TRAN_WAF = 10_000;
/**
 * Mục đẩy lên IP List: IPv4 /8../32, IPv6 /12../64 (giới hạn của Cloudflare Lists). IPv6 hẹp hơn /64 (một máy) KHÔNG đẩy - mở rộng
 * thành /64 là chặn rộng hơn ý quản trị; Worker vẫn chặn mục đó. Quốc gia không đẩy (luật WAF theo quốc gia do người dùng tự đặt).
 */
export const mucWaf = (ds: ReadonlyArray<{ ma: number; cidr: string | null }>): Array<{ ip: string; comment: string }> => {
  const kq: Array<{ ip: string; comment: string }> = [];
  for (const d of ds) {
    const c = d.cidr ? docCidr(d.cidr) : null;
    if (!c || (c.ban === 6 && (c.tien > 64 || c.tien < 12)) || (c.ban === 4 && c.tien < 8)) continue;
    kq.push({ ip: d.cidr!, comment: `CB-${d.ma}` });
    if (kq.length >= TRAN_WAF) break;
  }
  return kq;
};

// ---------------------------------------------------------------- studio: tiêu đề + đếm

/** `(n) An ninh - <tiêu đề gốc>`; n = 0 -> tiêu đề gốc. Gốc bỏ tiền tố cũ (gọi lặp không chồng). */
export const tieuDeCoDem = (n: number, tieuDe: string): string => {
  const goc = tieuDe.replace(/^(\(\d+\+?\) An ninh - )+/, '');
  return n > 0 ? `(${n > 99 ? '99+' : n}) An ninh - ${goc}` : goc;
};
export { MUC_NGUONG };
