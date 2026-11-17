/**
 * NHIỀU NGƯỜI CHƠI - phía trình duyệt (đợt 3 ngày 14/10/2026, Phase 16). Máy chủ: `workers/phong` (Durable Objects, gói miễn phí).
 *  - Mỗi ô khu vực 600 m một phòng (`tenPhong`); đi sang ô khác thì đổi phòng.
 *  - MP1 (16/11/2026): vị trí đi bằng GÓI NHỊ PHÂN (`loi/dong-bo.ts`) - 20 Hz khi đi / 10 Hz khi đứng nếu có người ở gần, thưa hơn
 *    khi chỉ có người ở xa / một mình; người khác vẽ từ BỘ ĐỆM NỘI SUY 100 ms + ngoại suy <= 250 ms + làm mượt sai số, theo ĐỒNG HỒ
 *    CHUNG đo bằng ping / pong (vòng trễ = chấm mạng HUD). Xe, đèn, còi, phanh đi kèm gói. Phòng cũ (JSON) vẫn đọc được.
 *  - Trao đổi chỉ bằng CÂU MẪU (chỉ số trong bảng câu) - không có chữ tự gõ (quyết định 13/10).
 *  - Phòng đầy / hết hạn mức / mất mạng: TỰ LUI về chơi một mình, thử lại sau 2 phút - không báo lỗi chặn màn hình.
 */
import { lechDongHo } from '../loi/npc-tat-dinh';
import {
  GIAO_THUC, GOI, KHOANG_KHOA, dangDiChuyen, giaiPong, giaiVtPhat, khoangGui, khoangPing, loaiGoi, maPing, maVt, mucXem, taoBoDem,
  themMauDongHo, themMauVt, veKhung, type BoDemVt, type DiemVe, type GoiVt, type MaDen, type MauDongHo, type MucXem, type TrangThaiVt,
} from '../loi/dong-bo';
import { locHoSo, locTen, tenPhong, type HoSoCongKhai } from '../../workers/phong/src/loc';
import { CAC_YEU_CAU, type KhachNgoi, type MaYeuCau } from '../loi/di-cung';

/** MP2: một tin đi chung xe (thiếu `ok` = lời yêu cầu, có `ok` = lời trả lời). `ds` = khách bàn giao khi đổi tay lái. */
export interface TinDiCungNhan { ma: MaYeuCau; ok?: boolean; cho?: number; loai?: string; ds?: Array<[number, number]> }
/** Danh sách khách -> dạng gọn để gửi qua phòng. */
export const nenKhach = (ds: KhachNgoi[]): Array<[number, number]> => ds.map((k) => [k.id, k.cho]);

/** B3: thân 403 / lý do đóng 4003 của IP bị chặn -> màn "Kết nối bị chặn" (module nạp trễ). */
const hienChan = (tho: unknown): void => { void import('./ket-noi-bi-chan').then((m) => { const tt = m.docThongTinChan(tho); if (tt) m.hienKetNoiBiChan(tt); }); };

export const CAU_MAU_MAC_DINH = ['Xin chào!', 'Rất vui được gặp bạn!', 'Đẹp quá!', 'Cảm ơn bạn!', 'Đi cùng nhé!', 'Hẹn gặp lại!', 'Bạn từ đâu tới?', 'Chụp ảnh chung nhé!'];

export interface NguoiKhac { id: number; ten: string; hinh: Record<string, string | number>; x: number; z: number; h: number; tt: string; pt: string; xt: number; zt: number; ht: number; luc: number; cau: { i: number; luc: number; b?: number } | null; /** Mã tố cáo do phòng cấp (đợt 4 Phase G3), mã hóa - không lộ mã thiết bị. */ ma?: string;
  /** Đợt 5 P4: mã chia sẻ nhân vật v2 (dựng mô hình thật đúng như người đó tạo) + lần đổi hình gần nhất (dựng lại). */ maNv?: string; doiHinh?: number;
  /** NV1: hồ sơ công khai (tuổi, loại hình, quê quán) - đã lọc lại ở máy nhận. */ hs?: HoSoCongKhai;
  /** MP1: bộ đệm nội suy (thiếu = đứng yên ở `x`, `z` - người giả của phép thử), đèn xe, còi, phanh. */ bd?: BoDemVt; den?: MaDen; coi?: boolean; phanh?: boolean }

/**
 * Q1: phòng đóng 4009 `bi-da <da|khoa|xoa>` = quản trị studio đưa thiết bị này ra khỏi phòng. Trả lý do (lạ -> 'da'), hoặc null khi
 * không phải mã đó. THUẦN.
 */
export type LyDoBiDa = 'da' | 'khoa' | 'xoa';
export const docBiDa = (ma: number, lyDo: string): LyDoBiDa | null => {
  if (ma !== 4009) return null;
  const l = lyDo.startsWith('bi-da ') ? lyDo.slice(6) : '';
  return l === 'khoa' || l === 'xoa' ? l : 'da';
};
/** Câu báo người chơi; `t` = hàm dịch của trò chơi (câu cố định dịch được, hạn + lý do ghép sau). THUẦN. */
export const cauBiDa = (l: LyDoBiDa, khoa: { den: string; lyDo: string | null } | null, t: (s: string) => string = (s) => s): string => (
  l === 'xoa' ? t('Thiết bị này đã bị quản trị xóa khỏi trò chơi - tải lại trang để chơi tiếp với thiết bị mới.')
    : l === 'khoa' ? `${t('Thiết bị bị tạm khóa phòng chơi nhiều người')}${khoa?.den ? ` (${t('tới')} ${khoa.den} UTC)` : ''}${khoa?.lyDo ? `. ${t('Lý do')}: ${khoa.lyDo}` : ''}. ${t('Bạn vẫn chơi một mình bình thường.')}`
      : `${t('Quản trị đã đưa bạn ra khỏi phòng chơi nhiều người.')} ${t('Bạn vẫn chơi một mình bình thường.')}`);

/** Trạng thái MÌNH gửi mỗi khung (MP1: kèm đèn / còi / phanh khi lái). */
export interface TrangThaiToi { x: number; z: number; h: number; tt: string; pt: string; den?: MaDen; coi?: boolean; phanh?: boolean }
/** Tạo mục người khác (chưa có chỗ = NaN) - một chỗ cho `chao-mung` / `vao` / gói vị trí đến trước lời chào. */
const moiKhac = (id: number, ten: string, hinh: Record<string, string | number>, them: Partial<NguoiKhac> = {}): NguoiKhac => ({
  id, ten, hinh, x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: Date.now(), cau: null, bd: taoBoDem(), den: 0, coi: false, phanh: false, ...them,
});
/** Đặt chỗ đã biết (trạng thái phòng lưu / tin JSON cũ) vào bộ đệm ở mốc `t`. Vận tốc ước từ mẫu trước (JSON không mang vận tốc). */
const datCho = (k: NguoiKhac, t: number, v: Pick<TrangThaiVt, 'x' | 'z' | 'h' | 'tt' | 'pt'> & { den?: MaDen }): void => {
  const truoc = Number.isFinite(k.xt) && k.bd?.n ? k.bd.o[(k.bd.dau + k.bd.n - 1) % k.bd.o.length] : null;
  const dtS = truoc ? Math.max(0.05, (t - truoc.t) / 1000) : 1;
  const vx = truoc && dtS < 2 ? (v.x - truoc.x) / dtS : 0; const vz = truoc && dtS < 2 ? (v.z - truoc.z) / dtS : 0;
  if (k.bd) themMauVt(k.bd, t, v.x, v.z, v.h, vx, vz);
  k.xt = v.x; k.zt = v.z; k.ht = v.h; k.tt = v.tt; k.pt = v.pt; if (v.den !== undefined) k.den = v.den; k.luc = Date.now();
  if (Number.isNaN(k.x)) { k.x = v.x; k.z = v.z; k.h = v.h; }
};

export const taoNhieuNguoi = (url: string | null, layTen: () => string, layHinh: () => unknown, layMaNv: () => string | undefined = () => undefined, layHs: () => HoSoCongKhai | undefined = () => undefined) => {
  const khac = new Map<number, NguoiKhac>();
  let ws: WebSocket | null = null;
  let phong = '';
  let nghiToi = 0;
  let loi = 0;
  let toiId = 0;
  let tenDuyet = '';
  // Độ lệch đồng hồ so với máy chủ phòng (ms): đo thô bằng `chao-mung` (đợt 9 Q5), rồi chính xác bằng ping / pong (MP1).
  let lechMs = 0;
  let guiChaoLuc = 0;
  const mauDh: MauDongHo[] = [];
  // Chấm MẠNG trên HUD (U1): vòng trễ ping / pong gần nhất (MP1 đo liên tục). `null` = chưa nối / mất kết nối.
  let treMs: number | null = null;
  // MP1: phòng đã nhận lời chào (tin `ten`) -> mới gửi gói vị trí; trạng thái đã gửi (delta), mốc gói khóa, ping, vận tốc của mình.
  let sanSang = false;
  let seq = 0;
  let guiLuc = 0;
  let khoaLuc = 0;
  let canKhoa = true;
  let pingLuc = 0;
  let muc: MucXem = 'mot-minh';
  const daGui = { tt: '', pt: '', den: -1, coi: false, phanh: false };
  const vanToc = { x: NaN, z: NaN, h: 0, luc: 0, vx: 0, vz: 0, quay: 0 };
  const goi: GoiVt = { seq: 0, t: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0, coi: false, phanh: false };
  const diem: DiemVe = { x: 0, z: 0, h: 0, kieu: 'trong' };
  /** Nơi nghe tin đi nhờ xe / đi chung xe (MP2) / vật bị tông / rời phòng (main.ts gắn). */
  const nghe: {
    xinDi?: (tuId: number) => void; traLoiDi?: (tuId: number, ok: boolean) => void;
    diCung?: (tuId: number, m: TinDiCungNhan) => void; raPhong?: (id: number) => void;
    doVat?: (v: { ma: string; x: number; z: number; vx: number; vz: number; id: number }) => void;
    biDa?: (l: LyDoBiDa, khoa: { den: string; lyDo: string | null } | null) => void;
  } = {};
  /** Thiết bị đang bị tạm khóa phòng chơi (đợt 4 Phase G3) - API từ chối cấp vé. */
  let biKhoa: { den: string; lyDo: string | null } | null = null;
  let dangXinVe = false;
  const layVe = async (): Promise<string | null | 'khoa'> => {
    try {
      const r = await fetch('/api/ve-phong', { credentials: 'same-origin' });
      if (r.status === 403) {
        const j = await r.json().catch(() => null) as { khoa?: { den: string; lyDo: string | null } } | null;
        // B3: IP bị chặn (không phải thiết bị bị khóa) -> màn "Kết nối bị chặn", không thử lại.
        if (r.headers.get('x-chan')) { hienChan(j); return 'khoa'; }
        biKhoa = j?.khoa ?? { den: '', lyDo: null }; return 'khoa';
      }
      return r.ok ? ((await r.json()) as { data?: { ve?: string } }).data?.ve ?? null : null;
    } catch { return null; }
  };
  const datLai = () => { ws = null; treMs = null; sanSang = false; mauDh.length = 0; khac.clear(); };
  const dong = () => { try { ws?.close(); } catch { /* bỏ qua */ } datLai(); };
  const dongHoMs = () => Date.now() + lechMs;
  /** Gói vị trí nhị phân từ phòng (MP1). */
  const nhanVt = (b: ArrayBuffer) => {
    const r = giaiVtPhat(b);
    if (!r || r.id === toiId) return;
    const { id, g } = r;
    let k = khac.get(id);
    if (!k) { k = moiKhac(id, '...', {}, { luc: 0 }); khac.set(id, k); }
    if (k.bd) themMauVt(k.bd, g.t, g.x, g.z, g.h, g.vx, g.vz);
    k.xt = g.x; k.zt = g.z; k.ht = g.h; k.luc = Date.now();
    if (g.tt !== undefined) k.tt = g.tt;
    if (g.pt !== undefined) k.pt = g.pt;
    if (g.den !== undefined) k.den = g.den;
    k.coi = g.coi; k.phanh = g.phanh;
    if (Number.isNaN(k.x)) { k.x = g.x; k.z = g.z; k.h = g.h; }
  };
  const ketNoi = (p: string) => {
    if (!url || Date.now() < nghiToi) return;
    dong();
    phong = p;
    let mo = false;
    // Đang xin vé: CỜ, không phải mốc thời gian - máy chậm xin vé lâu hơn mốc thì từng mở kết nối thứ hai (đo 16/10: thấy chính mình
    // trong danh sách người cùng phòng).
    if (dangXinVe) return;
    dangXinVe = true;
    void layVe().finally(() => { dangXinVe = false; }).then((ve) => {
      // Bị khóa: không vào phòng, chơi một mình (thử lại sau 1 giờ). Không xin được vé (máy dev / API lỗi): vẫn thử - phòng có bật
      // vé bắt buộc sẽ đóng 4003 và lùi như lỗi thường.
      if (ve === 'khoa') { nghiToi = Date.now() + 3600_000; return; }
      if (phong !== p) return;
      try { ws = new WebSocket(`${url}/phong/${p}`); } catch { nghiToi = Date.now() + 120000; return; }
      ws.binaryType = 'arraybuffer';
      nghiToi = 0;
      moKetNoi(ws, ve);
    });
    const moKetNoi = (w: WebSocket, ve: string | null) => {
    w.onopen = () => {
      mo = true; loi = 0; guiChaoLuc = Date.now();
      w.send(JSON.stringify({ t: 'chao', gt: GIAO_THUC, ten: locTen(layTen(), 0), hinh: layHinh(), maNv: layMaNv(), hs: locHoSo(layHs()), ...(ve ? { ve } : {}) }));
      // Ping đầu tiên ngay: đồng hồ chung + chấm mạng có số trước khi gửi vị trí.
      pingLuc = Date.now(); w.send(maPing(pingLuc));
      canKhoa = true;
    };
    w.onmessage = (e) => {
      if (e.data instanceof ArrayBuffer) {
        const loai = loaiGoi(e.data);
        if (loai === GOI.vtPhat) nhanVt(e.data);
        else if (loai === GOI.pong) {
          const p = giaiPong(e.data);
          if (p) { const kq = themMauDongHo(mauDh, { gui: p.t0, nhan: Date.now(), mayChu: p.mayChu }); lechMs = kq.lech; treMs = kq.tre; }
        }
        return;
      }
      let m: any;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      // Đợt 5 P4: KHÔNG BAO GIỜ đưa chính mình vào danh sách người khác (mã của mình, hoặc tin mang mã của mình) - bản cũ chỉ lọc ở
      // `danhSach()`, còn lớp vẽ thì vẽ mọi mục: một hình khối đứng ngay chỗ người chơi.
      if (m.t !== 'chao-mung' && m.t !== 'ten' && m.id === toiId) return;
      if (m.t === 'chao-mung') {
        if (typeof m.tg === 'number' && guiChaoLuc && !mauDh.length) { lechMs = lechDongHo([{ gui: guiChaoLuc, nhan: Date.now(), mayChu: m.tg }]); treMs ??= Date.now() - guiChaoLuc; }
        toiId = m.id; khac.delete(m.id);
        for (const d of m.dang ?? []) {
          if (d.id === m.id) continue;
          const k = moiKhac(d.id, d.ten, d.hinh ?? {}, { maNv: d.maNv, hs: locHoSo(d.hs), ma: d.ma });
          // MP1: phòng lưu chỗ đứng gần nhất - người đứng yên hiện NGAY, không chờ nhịp tim của họ.
          const v = d.vt;
          if (v && typeof v.x === 'number' && typeof v.z === 'number' && typeof v.h === 'number') datCho(k, dongHoMs(), { x: v.x, z: v.z, h: v.h, tt: String(v.tt ?? 'dung'), pt: String(v.pt ?? 'di-bo'), den: v.den === 1 || v.den === 2 ? v.den : 0 });
          khac.set(d.id, k);
        }
      } else if (m.t === 'ten') { tenDuyet = m.ten; sanSang = true; canKhoa = true; guiLuc = 0; }
      else if (m.t === 'hinh') { const k = khac.get(m.id); if (k) { k.hinh = m.hinh ?? {}; k.maNv = m.maNv; k.hs = locHoSo(m.hs); k.doiHinh = Date.now(); } }
      else if (m.t === 'vao') {
        // Gói vị trí có thể tới TRƯỚC lời chào (phòng chuyển song song): giữ bộ đệm đã có, chỉ điền tên / hình.
        const cu = khac.get(m.id);
        const k = cu ?? moiKhac(m.id, m.ten, m.hinh ?? {});
        Object.assign(k, { ten: m.ten, hinh: m.hinh ?? {}, maNv: m.maNv, hs: locHoSo(m.hs), ma: m.ma, luc: Date.now() });
        khac.set(m.id, k);
        // Người mới vào chưa biết trạng thái của mình: gói kế tiếp là gói KHOÁ, gửi ngay.
        canKhoa = true; guiLuc = 0;
      } else if (m.t === 'ra') { khac.delete(m.id); nghe.raPhong?.(m.id); }
      else if (m.t === 'vt') {
        // Máy khách JSON cũ (giữ một bản): không có mốc giờ - đặt theo lúc nhận.
        const k = khac.get(m.id) ?? moiKhac(m.id, '...', {}, { luc: 0 });
        datCho(k, dongHoMs(), { x: m.x, z: m.z, h: m.h, tt: m.tt, pt: m.pt });
        khac.set(m.id, k);
      } else if (m.t === 'cau') { const k = khac.get(m.id); if (k) k.cau = { i: m.i, luc: Date.now(), b: m.b }; }
      else if (m.t === 'xin-di' && khac.has(m.id)) nghe.xinDi?.(m.id);
      else if (m.t === 'tra-loi-di' && khac.has(m.id)) nghe.traLoiDi?.(m.id, m.ok === true);
      // MP2: đi chung xe - một loại tin cho cả sáu thao tác, phòng đã chuyển đúng người nhận.
      else if (m.t === 'dc' && khac.has(m.id) && CAC_YEU_CAU.includes(m.ma)) nghe.diCung?.(m.id, { ma: m.ma, ok: m.ok, cho: m.cho, loai: m.loai, ds: m.ds });
      else if (m.t === 'do-vat' && typeof m.ma === 'string') nghe.doVat?.({ ma: m.ma, x: m.x, z: m.z, vx: m.vx, vz: m.vz, id: m.id });
    };
    w.onclose = (e) => {
      // Kết nối CŨ bị phòng thay (4001) đóng sau khi kết nối mới đã mở: không được xóa kết nối mới.
      if (ws !== w) return;
      datLai();
      // B3: phòng chơi đóng 4003 `chan-ip CB-n` = IP bị chặn -> không thử lại trong phiên này.
      if (e.code === 4003 && e.reason.startsWith('chan-ip ')) { nghiToi = Infinity; hienChan(e.reason); return; }
      // Q1: studio đá khỏi phòng (4009) -> không nối lại trong phiên này; bị khóa thì xin vé một lần để đọc hạn + lý do.
      const da = docBiDa(e.code, e.reason);
      if (da) {
        nghiToi = Infinity;
        if (da === 'khoa') void layVe().then(() => nghe.biDa?.(da, biKhoa)); else nghe.biDa?.(da, null);
        return;
      }
      // Phòng đầy (503 ở máy chủ thành đóng 1006) / lỗi liên tiếp: nghỉ 2 phút rồi mới thử lại - chơi một mình trong lúc đó.
      if (!mo || e.code !== 1000) { loi += 1; if (loi >= 2) nghiToi = Date.now() + 120000; }
    };
    };
  };
  /** Gửi một gói vị trí; trường ít đổi chỉ kèm khi đổi hoặc tới hạn gói khóa (delta theo khung). */
  const guiVt = (w: WebSocket, toi: TrangThaiToi, bay: number) => {
    const khoa = canKhoa || bay - khoaLuc >= KHOANG_KHOA;
    const den = toi.den ?? 0;
    seq = (seq + 1) & 0xffff;
    goi.seq = seq; goi.t = bay + lechMs; goi.x = toi.x; goi.z = toi.z; goi.h = toi.h; goi.vx = vanToc.vx; goi.vz = vanToc.vz;
    goi.coi = Boolean(toi.coi); goi.phanh = Boolean(toi.phanh);
    goi.tt = khoa || toi.tt !== daGui.tt ? toi.tt : undefined;
    goi.pt = khoa || toi.pt !== daGui.pt ? toi.pt : undefined;
    goi.den = khoa || den !== daGui.den ? den : undefined;
    w.send(maVt(goi));
    daGui.tt = toi.tt; daGui.pt = toi.pt; daGui.den = den; daGui.coi = goi.coi; daGui.phanh = goi.phanh;
    guiLuc = bay;
    if (khoa) { khoaLuc = bay; canKhoa = false; }
  };
  return {
    khac,
    dangKetNoi: () => ws?.readyState === WebSocket.OPEN,
    /** U1 + MP1: vòng trễ ping / pong gần nhất tới phòng (ms) cho chấm MẠNG; `null` khi chưa nối phòng / mất kết nối. */
    treMs: () => (ws?.readyState === WebSocket.OPEN ? treMs : null),
    tenCuaToi: () => tenDuyet,
    biKhoa: () => biKhoa,
    /** Người cùng phòng có mã tố cáo (đợt 4 Phase G3). */
    danhSach: () => [...khac.values()].filter((k) => k.id !== toiId).map((k) => ({ id: k.id, ten: k.ten, ma: k.ma })),
    id: () => toiId,
    /** MP1: số đo cho phép thử - mức xem, số gói đã gửi, độ lệch đồng hồ. */
    soDo: () => ({ muc, seq, lechMs, treMs, sanSang }),
    /** Mỗi khung. */
    capNhat(dt: number, toi: TrangThaiToi) {
      if (!url) return;
      const p = tenPhong(toi.x, toi.z);
      if ((p !== phong && !dangXinVe) || (!ws && !dangXinVe && Date.now() >= nghiToi)) ketNoi(p);
      // Nhịp theo GIỜ THẬT (máy yếu 1-3 khung/giây vẫn gửi đúng nhịp); vận tốc của mình đo theo giờ thật để người khác ngoại suy.
      const bay = Date.now();
      if (Number.isFinite(vanToc.x) && bay > vanToc.luc) {
        const dtS = (bay - vanToc.luc) / 1000;
        const k = Math.min(1, dtS / 0.15);
        const nx = (toi.x - vanToc.x) / dtS; const nz = (toi.z - vanToc.z) / dtS;
        // Dịch chuyển tức thời (> 60 m/s): không phải vận tốc.
        if (Math.hypot(nx, nz) < 60) { vanToc.vx += (nx - vanToc.vx) * k; vanToc.vz += (nz - vanToc.vz) * k; } else { vanToc.vx = 0; vanToc.vz = 0; }
        vanToc.quay += (Math.atan2(Math.sin(toi.h - vanToc.h), Math.cos(toi.h - vanToc.h)) / dtS - vanToc.quay) * k;
      }
      vanToc.x = toi.x; vanToc.z = toi.z; vanToc.h = toi.h; vanToc.luc = bay;
      muc = mucXem(toi, khac.values());
      if (ws?.readyState === WebSocket.OPEN) {
        if (bay - pingLuc >= khoangPing(muc)) { pingLuc = bay; ws.send(maPing(bay)); }
        if (sanSang) {
          const doi = toi.tt !== daGui.tt || toi.pt !== daGui.pt || (toi.den ?? 0) !== daGui.den || Boolean(toi.coi) !== daGui.coi || Boolean(toi.phanh) !== daGui.phanh;
          const han = khoangGui(dangDiChuyen(vanToc.vx, vanToc.vz, vanToc.quay), muc);
          // Trạng thái đổi (lên xe, bật đèn, bóp còi...) gửi ngay nhưng không dày hơn 20 Hz.
          if (bay - guiLuc >= han || canKhoa || (doi && bay - guiLuc >= 50)) guiVt(ws, toi, bay);
        }
      }
      const bayChung = bay + lechMs;
      for (const k of khac.values()) {
        // Chưa từng gửi vị trí mà im lặng quá 30 giây (kết nối ma còn trong danh sách phòng): bỏ.
        if (Number.isNaN(k.xt)) { if (bay - k.luc > 30000) khac.delete(k.id); continue; }
        if (k.bd?.n) { veKhung(k.bd, bayChung, dt, diem); k.x = diem.x; k.z = diem.z; k.h = diem.h; }
        // Im lặng quá 20 giây: coi như đã rời đi.
        if (bay - k.luc > 20000) { khac.delete(k.id); nghe.raPhong?.(k.id); }
      }
    },
    /** Đợt 5 P4: nhân vật vừa đổi (bấm Xong ở "Nhân vật của bạn") - báo cả phòng dựng lại. */
    guiHinh() { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'hinh', hinh: layHinh(), maNv: layMaNv(), hs: locHoSo(layHs()) })); },
    nghe,
    /** Đồng hồ CHUNG (giây) - giờ máy + độ lệch đo với phòng (chưa nối phòng: giờ máy). */
    dongHo: () => dongHoMs() / 1000,
    xinDi(den: number) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'xin-di', den })); },
    traLoiDi(den: number, ok: boolean) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'tra-loi-di', den, ok })); },
    /** MP2: gửi một yêu cầu / trả lời đi chung xe tới ĐÚNG một người (phòng không giữ trạng thái chuyến đi). */
    guiDiCung(den: number, m: TinDiCungNhan) {
      if (ws?.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({ t: 'dc', den, ma: m.ma, ...(m.ok === undefined ? {} : { ok: m.ok }), ...(m.cho === undefined ? {} : { cho: m.cho }), ...(m.loai ? { loai: m.loai } : {}), ...(m.ds ? { ds: m.ds } : {}) }));
    },
    guiDoVat(v: { ma: string; x: number; z: number; vx: number; vz: number }) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'do-vat', ma: v.ma, x: Math.round(v.x * 10) / 10, z: Math.round(v.z * 10) / 10, vx: Math.round(v.vx * 10) / 10, vz: Math.round(v.vz * 10) / 10 }));
    },
    noiCau(i: number, b?: number) { ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ t: 'cau', i, ...(b === undefined ? {} : { b }) })); },
  };
};
