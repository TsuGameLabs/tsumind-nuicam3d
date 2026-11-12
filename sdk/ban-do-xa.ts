/**
 * SDK BẢN ĐỒ XÃ NÚI CẤM - giao thức nhúng v1 (kế hoạch M, 20/10/2026). TỆP ĐỘC LẬP, không phụ thuộc gì: bên nhúng (từ 12/11/2026 CHỈ
 * studio - `NGUON_NHUNG_NGOAI` của `src/loi/ten-mien.ts` rỗng, web ngoài bị frame-ancestors chặn) CHÉP NGUYÊN tệp này vào mã của mình - KHÔNG tải script từ trang bản đồ
 * (khỏi nới `script-src`). Nguồn gốc: repo `TsuGameLabs/tsudev-ban-do-3d`, `sdk/ban-do-xa.ts`; đổi phá vỡ = giao thức v2 + tệp mới.
 *
 *   const bd = taoBanDoXa(iframe);                 // iframe.src = 'https://ban-do-3d.tsudev.com/nhung' (mở 2D; ?che-do=3d để mở 3D)
 *   const tt = await bd.sanSang;                   // { dsAp, trangThaiRanh: 'TAM' | 'DA_DUYET', ... }
 *   bd.toMau({ 'Ấp An Hòa': 120, 'An Thạnh': 80 }, { mau: ['#fde7e1', '#b9381c'], tieuDe: 'Đã làm sạch', donVi: 'thửa' }); // 5 lớp màu
 *   bd.bayToiAp('an-hoa'); bd.chonAp('an-hoa');
 *   const bo = bd.on('chonAp', (e) => locBang(e.ma));   // bo() để gỡ
 *   bd.huy();                                      // khi gỡ thành phần
 *
 * Tên ấp: nhận MỌI cách viết ("Ấp An Hòa", "AN HOÀ", "an hoa", số thứ tự 1..7) - khung bản đồ tự chuẩn hóa về mã `an-hoa`...
 * Chỉ nhận tin từ `goc` (mặc định https://ban-do-3d.tsudev.com; trong lúc chuyển tên miền bên nhúng truyền `goc` của tên miền đang
 * dùng) và đúng cửa sổ của iframe.
 */
export type MaAp = 'an-hoa' | 'an-thanh' | 'an-loi' | 'thien-tue' | 'vo-dau' | 'tan-thanh' | 'tan-dinh';
export const DANH_MUC_AP: ReadonlyArray<{ ma: MaAp; ten: string; so: number }> = [
  { ma: 'an-hoa', ten: 'An Hòa', so: 1 }, { ma: 'an-thanh', ten: 'An Thạnh', so: 2 }, { ma: 'an-loi', ten: 'An Lợi', so: 3 },
  { ma: 'thien-tue', ten: 'Thiên Tuế', so: 4 }, { ma: 'vo-dau', ten: 'Vồ Đầu', so: 5 }, { ma: 'tan-thanh', ten: 'Tân Thành', so: 6 },
  { ma: 'tan-dinh', ten: 'Tân Định', so: 7 },
];
const boDau = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
/** Cùng luật với khung bản đồ: tên / số / mã ấp -> mã chuẩn, không nhận ra (vd "Toàn xã") -> null. */
export const maAp = (x: unknown): MaAp | null => {
  if (typeof x === 'number') return DANH_MUC_AP.find((a) => a.so === x)?.ma ?? null;
  if (typeof x !== 'string') return null;
  const s = boDau(x).replace(/^ap\s+/, '').replace(/[-_]/g, ' ').trim();
  if (/^\d+$/.test(s)) return DANH_MUC_AP.find((a) => a.so === Number(s))?.ma ?? null;
  return DANH_MUC_AP.find((a) => boDau(a.ten) === s)?.ma ?? null;
};

export type CheDo = '2d' | '3d';
/** 21/10/2026 (kế hoạch P1.2): `vien-ap` / `nen-ap` tách từ `ranh-ap` (`ranh-ap` = cả hai, vẫn nhận). Ranh xã luôn hiện. */
export type LopNhung = 'ranh-ap' | 'vien-ap' | 'nen-ap' | 'nhan-ap' | 'ranh-xa' | 'duong' | 'nha' | 'lan-can';
/**
 * `kieu` (thêm 21/10/2026, kế hoạch N2 - khung cũ bỏ qua trường này): `lop` (mặc định) = 5 lớp màu rời theo ngắt tự nhiên của số liệu
 * (hoặc 5 khoảng đều khi có cả `tu` + `den`), chú giải từng khoảng; `lien-tuc` = dải màu nội suy liên tục.
 */
export interface ThangMau { mau: string[]; tu?: number; den?: number; donVi?: string; tieuDe?: string; kieu?: 'lop' | 'lien-tuc' }
export interface TrangThaiSanSang { phienBanGiaoThuc: number; trangThaiRanh: 'TAM' | 'DA_DUYET' | string; ngayRanh: string; dsAp: Array<{ ma: MaAp; ten: string; so: number; dienTichHa: number }>; lop?: { vienAp: boolean; nenAp: boolean; lanCan?: boolean } }
export interface SuKienBanDo {
  sanSang: TrangThaiSanSang;
  /** Chỉ bấm ấp ở 2D (từ 21/10/2026 bấm vùng ấp ở 3D không gửi - 3D không mở hồ sơ ấp). */
  chonAp: { ma: MaAp | null; ten: string | null };
  reChuot: { ma: MaAp | null };
  cheDo: { cheDo: CheDo };
  /** Người dùng bật / tắt viền / nền ấp ở nút Lớp trong khung (lựa chọn được nhớ trên máy). */
  lop: { vienAp: boolean; nenAp: boolean; lanCan?: boolean };
  /** P3 (22/10/2026): người dùng bấm nhãn địa danh / trụ sở trong khung (khung tự mở thẻ thông tin). Khung cũ không gửi. */
  chonDiaDanh: { ma: string; ten: string; loai: string };
  /** P4: khung bắt đầu / thôi chế độ chơi (thả nhân vật) - trang chủ có thể tạm ẩn chú giải. */
  choi: { dang: boolean };
  loi: { ma: string; chu: string };
}

export const KENH = 'ban-do-xa';
export const PHIEN_BAN = 1;
export const GOC_MAC_DINH = 'https://ban-do-3d.tsudev.com';

/**
 * URL trang nhúng với cấu hình ban đầu (giống tham số trang `/nhung`). Mặc định 2D (bản đồ nền thế giới) từ 21/10/2026.
 * Cử chỉ mặc định (21/10/2026): lăn chuột / chụm hai ngón trên bản đồ phóng BẢN ĐỒ (không cần Ctrl, trình duyệt không phóng); một ngón
 * chưa chạm vẫn cuộn trang. `hopTac: true` = kiểu cũ (lăn chỉ phóng khi giữ Ctrl). `vienAp` / `nenAp: false` = tắt viền / nền ấp lúc mở.
 * `lanCan: false` (22/10/2026, kế hoạch R3) = tắt tên + ranh các xã giáp ranh lúc mở. `choi: false` (P4) = ẩn nút "Thả nhân vật".
 * `ba: false` (kế hoạch U) = CHỈ bản đồ 2D: khung không tải gì của 3D, `datCheDo('3d')` bị từ chối, không thả nhân vật - mọi trang trừ /ban-do.
 */
export const urlNhung = (c: { goc?: string; cheDo?: CheDo; ap?: string; lop?: LopNhung[]; nen?: 'sang' | 'toi'; nut?: boolean; cuonTuDo?: boolean; hopTac?: boolean; vienAp?: boolean; nenAp?: boolean; lanCan?: boolean; choi?: boolean; ba?: boolean } = {}): string => {
  const q = new URLSearchParams();
  if (c.cheDo === '3d') q.set('che-do', '3d');
  const ma = c.ap ? maAp(c.ap) : null; if (ma) q.set('ap', ma);
  if (c.lop) q.set('lop', c.lop.join(','));
  if (c.nen === 'toi') q.set('nen', 'toi');
  if (c.nut === false) q.set('nut', '0');
  if (c.cuonTuDo) q.set('cuon', 'tu-do'); else if (c.hopTac) q.set('hop-tac', '1');
  if (c.vienAp === false) q.set('vien-ap', '0');
  if (c.nenAp === false) q.set('nen-ap', '0');
  if (c.lanCan === false) q.set('lan-can', '0');
  if (c.choi === false) q.set('choi', '0');
  if (c.ba === false) q.set('3d', '0');
  const s = q.toString();
  return `${c.goc ?? GOC_MAC_DINH}/nhung${s ? `?${s}` : ''}`;
};

export interface BanDoXa {
  sanSang: Promise<TrangThaiSanSang>;
  datCheDo: (cd: CheDo) => Promise<void>;
  bayToiAp: (ap: string | number | null) => Promise<void>;
  chonAp: (ap: string | number | null) => Promise<void>;
  /** `giaTri`: khóa là tên / mã ấp bất kỳ; dòng không phải ấp (Toàn xã) tự bị bỏ. */
  toMau: (giaTri: Record<string, number>, thang?: Partial<ThangMau>) => Promise<void>;
  xoaMau: () => Promise<void>;
  datLop: (lop: Partial<Record<LopNhung, boolean>>) => Promise<void>;
  /** Bật / tắt viền ranh ấp và màu nền ấp (ranh xã luôn hiện). */
  datRanhAp: (lop: { vienAp?: boolean; nenAp?: boolean }) => Promise<void>;
  /** Bật / tắt tên + ranh các xã giáp ranh (kế hoạch R3; khung cũ bỏ qua). */
  datLanCan: (b: boolean) => Promise<void>;
  /** P3: tìm (địa danh, trụ sở, ấp, công trình, đường, tọa độ) rồi bay tới kết quả đầu; trả danh sách kết quả. Khung cũ: lỗi lệnh. */
  timKiem: (q: string) => Promise<Array<{ ten: string; loai: string; ma: string }>>;
  /** P4: thả nhân vật tại kinh / vĩ độ (vào chế độ chơi trong khung); `veBanDo` = thoát chơi. Khung cũ: lỗi lệnh. */
  thaNhanVat: (kinhDo: number, viDo: number) => Promise<void>;
  veBanDo: () => Promise<void>;
  xemToanXa: () => Promise<void>;
  /** Ảnh PNG (data URL) của khung nhìn hiện tại - để in / đính vào báo cáo. */
  chupAnh: () => Promise<string>;
  on: <K extends keyof SuKienBanDo>(su: K, f: (e: SuKienBanDo[K]) => void) => () => void;
  huy: () => void;
}

export const taoBanDoXa = (iframe: HTMLIFrameElement, goc = GOC_MAC_DINH, hetGioMs = 15000): BanDoXa => {
  let id = 0;
  const cho = new Map<number, { xong: (v: unknown) => void; hong: (e: Error) => void; hen: number }>();
  const ngheTheo = new Map<string, Set<(e: never) => void>>();
  let daSan: TrangThaiSanSang | null = null;
  let mo: (t: TrangThaiSanSang) => void = () => {};
  const sanSang = new Promise<TrangThaiSanSang>((x) => { mo = x; });

  const gui = (lenh: string, them: Record<string, unknown> = {}): Promise<unknown> => sanSang.then(() => new Promise((xong, hong) => {
    id += 1;
    const so = id;
    const hen = window.setTimeout(() => { cho.delete(so); hong(new Error(`Bản đồ không trả lời lệnh ${lenh}.`)); }, hetGioMs);
    cho.set(so, { xong, hong, hen });
    iframe.contentWindow?.postMessage({ kenh: KENH, v: PHIEN_BAN, id: so, lenh, ...them }, goc);
  }));
  const nghe = (e: MessageEvent) => {
    if (e.origin !== goc || e.source !== iframe.contentWindow) return;
    const d = e.data as { kenh?: string; v?: number; su?: string; id?: number; ok?: boolean; duLieu?: string; loi?: string } & Record<string, unknown>;
    if (!d || d.kenh !== KENH || d.v !== PHIEN_BAN || typeof d.su !== 'string') return;
    if (d.su === 'traLoi' && typeof d.id === 'number') {
      const c = cho.get(d.id); if (!c) return;
      cho.delete(d.id); clearTimeout(c.hen);
      if (d.ok) c.xong(d.duLieu); else c.hong(new Error(d.loi ?? 'Lỗi bản đồ.'));
      return;
    }
    const { kenh: _k, v: _v, su, ...thanTin } = d;
    if (su === 'sanSang') {
      // Khung trả `sanSang` cho mỗi lần `chao` còn trên đường bay - chỉ báo lại khi nội dung đổi (khung nạp lại, ranh mới công bố).
      if (daSan && JSON.stringify(daSan) === JSON.stringify(thanTin)) return;
      daSan = thanTin as unknown as TrangThaiSanSang; mo(daSan);
    }
    for (const f of ngheTheo.get(su) ?? []) f(thanTin as never);
  };
  window.addEventListener('message', nghe);
  // Khung có thể đã sẵn sàng TRƯỚC khi SDK nghe -> hỏi lại khi iframe nạp xong (và ngay bây giờ).
  const chao = () => { if (!daSan) iframe.contentWindow?.postMessage({ kenh: KENH, v: PHIEN_BAN, lenh: 'chao' }, goc); };
  iframe.addEventListener('load', chao);
  const henChao = window.setInterval(() => { if (daSan) clearInterval(henChao); else chao(); }, 1500);

  const chuanAp = (ap: string | number | null) => (ap === null ? null : maAp(ap));
  return {
    sanSang,
    datCheDo: async (cheDo) => { await gui('datCheDo', { cheDo }); },
    bayToiAp: async (ap) => { await gui('bayToiAp', { ma: chuanAp(ap) }); },
    chonAp: async (ap) => { await gui('chonAp', { ma: chuanAp(ap) }); },
    toMau: async (giaTri, thang = {}) => { await gui('toMau', { giaTri, thang: { mau: ['#fde7e1', '#b9381c'], ...thang } }); },
    xoaMau: async () => { await gui('xoaMau'); },
    datLop: async (lop) => { await gui('datLop', { lop }); },
    datRanhAp: async (l) => { await gui('datLop', { ...(l.vienAp !== undefined && { vienAp: l.vienAp }), ...(l.nenAp !== undefined && { nenAp: l.nenAp }) }); },
    datLanCan: async (b) => { await gui('datLop', { lanCan: b }); },
    thaNhanVat: async (kinhDo, viDo) => { await gui('thaNhanVat', { kinhDo, viDo }); },
    veBanDo: async () => { await gui('veBanDo'); },
    timKiem: async (q) => { const r = await gui('timKiem', { q }); try { return JSON.parse(String(r ?? '[]')); } catch { return []; } },
    xemToanXa: async () => { await gui('xemToanXa'); },
    chupAnh: async () => String(await gui('chupAnh')),
    on: (su, f) => { const s = ngheTheo.get(su) ?? new Set(); s.add(f as never); ngheTheo.set(su, s); if (su === 'sanSang' && daSan) (f as (e: TrangThaiSanSang) => void)(daSan); return () => { s.delete(f as never); }; },
    huy: () => {
      window.removeEventListener('message', nghe); iframe.removeEventListener('load', chao); clearInterval(henChao);
      for (const c of cho.values()) { clearTimeout(c.hen); c.hong(new Error('Đã gỡ bản đồ.')); }
      cho.clear(); ngheTheo.clear();
    },
  };
};
