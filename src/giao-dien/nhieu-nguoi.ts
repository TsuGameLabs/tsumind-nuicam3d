/**
 * NHIỀU NGƯỜI CHƠI - phía trình duyệt (đợt 3 ngày 14/10/2026, Phase 16). Máy chủ: `workers/phong` (Durable Objects, gói miễn phí).
 *  - Mỗi ô khu vực 600 m một phòng (`tenPhong`); đi sang ô khác thì đổi phòng.
 *  - Gửi vị trí 3 lần / giây và CHỈ khi đã di chuyển / quay đáng kể; người khác được NỘI SUY mượt giữa hai tin.
 *  - Trao đổi chỉ bằng CÂU MẪU (chỉ số trong bảng câu) - không có chữ tự gõ (quyết định 13/10).
 *  - Phòng đầy / hết hạn mức / mất mạng: TỰ LUI về chơi một mình, thử lại sau 2 phút - không báo lỗi chặn màn hình.
 */
import { lechDongHo } from '../loi/npc-tat-dinh';
import { locHoSo, locTen, tenPhong, type HoSoCongKhai } from '../../workers/phong/src/loc';

/** B3: thân 403 / lý do đóng 4003 của IP bị chặn -> màn "Kết nối bị chặn" (module nạp trễ). */
const hienChan = (tho: unknown): void => { void import('./ket-noi-bi-chan').then((m) => { const tt = m.docThongTinChan(tho); if (tt) m.hienKetNoiBiChan(tt); }); };

export const CAU_MAU_MAC_DINH = ['Xin chào!', 'Rất vui được gặp bạn!', 'Đẹp quá!', 'Cảm ơn bạn!', 'Đi cùng nhé!', 'Hẹn gặp lại!', 'Bạn từ đâu tới?', 'Chụp ảnh chung nhé!'];
export const NHIP_GUI = 1 / 3;

export interface NguoiKhac { id: number; ten: string; hinh: Record<string, string | number>; x: number; z: number; h: number; tt: string; pt: string; xt: number; zt: number; ht: number; luc: number; cau: { i: number; luc: number; b?: number } | null; /** Mã tố cáo do phòng cấp (đợt 4 Phase G3), mã hóa - không lộ mã thiết bị. */ ma?: string;
  /** Đợt 5 P4: mã chia sẻ nhân vật v2 (dựng mô hình thật đúng như người đó tạo) + lần đổi hình gần nhất (dựng lại). */ maNv?: string; doiHinh?: number;
  /** NV1: hồ sơ công khai (tuổi, loại hình, quê quán) - đã lọc lại ở máy nhận. */ hs?: HoSoCongKhai }

/** Có nên gửi vị trí mới không: đủ nhịp VÀ đã đi > 0,25 m hoặc quay > 0,15 rad hoặc đổi trạng thái. THUẦN. */
/**
 * Đợt 9 Q5: đổi PHƯƠNG TIỆN (`pt`, kể cả lên xe người khác) cũng gửi ngay - trước đây lên xe đứng yên thì người khác không biết; và
 * đứng yên vẫn gửi NHỊP SỐNG mỗi `NHIP_SONG` giây - trước đây người đứng yên quá 20 giây bị máy khác coi là đã rời đi (biến mất), người
 * mới vào phòng không bao giờ thấy họ.
 */
export const NHIP_SONG = 5;
export const nenGui = (cu: { x: number; z: number; h: number; tt: string; pt?: string } | null, moi: { x: number; z: number; h: number; tt: string; pt?: string }, tuLan: number): boolean =>
  tuLan >= NHIP_GUI && (!cu || tuLan >= NHIP_SONG || Math.hypot(moi.x - cu.x, moi.z - cu.z) > 0.25 || Math.abs(moi.h - cu.h) > 0.15 || moi.tt !== cu.tt || moi.pt !== cu.pt);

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

/** Nội suy về vị trí đích theo thời gian (bắt kịp trong ~0,35 giây). THUẦN. */
export const noiSuy = (hien: number, dich: number, dt: number): number => hien + (dich - hien) * Math.min(1, dt / 0.35);

export const taoNhieuNguoi = (url: string | null, layTen: () => string, layHinh: () => unknown, layMaNv: () => string | undefined = () => undefined, layHs: () => HoSoCongKhai | undefined = () => undefined) => {
  const khac = new Map<number, NguoiKhac>();
  let ws: WebSocket | null = null;
  let phong = '';
  let nghiToi = 0;
  let loi = 0;
  let cuoi: { x: number; z: number; h: number; tt: string; pt: string } | null = null;
  let tuLan = 0;
  let guiLuc = 0;
  let toiId = 0;
  let tenDuyet = '';
  // Đợt 9 Q5: độ lệch đồng hồ so với máy chủ phòng (ms) - mốc gửi lời chào và lúc nhận `chao-mung` (mang giờ máy chủ).
  let lechMs = 0;
  let guiChaoLuc = 0;
  // U1: ĐỘ TRỄ tới phòng (ms) cho chấm MẠNG trên HUD - vòng gửi `chao` -> nhận `chao-mung`, đo MỘT lần mỗi lần nối (giao thức hiện
  // tại chưa có nhịp tim hai chiều; MP1 thay bằng đo liên tục). `null` = chưa nối / mất kết nối.
  let treMs: number | null = null;
  /** Nơi nghe tin đi nhờ xe / vật bị tông (main.ts gắn). */
  const nghe: { xinDi?: (tuId: number) => void; traLoiDi?: (tuId: number, ok: boolean) => void; doVat?: (v: { ma: string; x: number; z: number; vx: number; vz: number; id: number }) => void; biDa?: (l: LyDoBiDa, khoa: { den: string; lyDo: string | null } | null) => void } = {};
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
  const dong = () => { try { ws?.close(); } catch { /* bỏ qua */ } ws = null; treMs = null; khac.clear(); };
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
      nghiToi = 0;
      moKetNoi(ws, ve);
    });
    const moKetNoi = (w: WebSocket, ve: string | null) => {
    w.onopen = () => { mo = true; loi = 0; guiChaoLuc = Date.now(); w.send(JSON.stringify({ t: 'chao', ten: locTen(layTen(), 0), hinh: layHinh(), maNv: layMaNv(), hs: locHoSo(layHs()), ...(ve ? { ve } : {}) })); cuoi = null; };
    w.onmessage = (e) => {
      let m: any;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      // Đợt 5 P4: KHÔNG BAO GIỜ đưa chính mình vào danh sách người khác (mã của mình, hoặc tin mang mã của mình) - bản cũ chỉ lọc ở
      // `danhSach()`, còn lớp vẽ thì vẽ mọi mục: một hình khối đứng ngay chỗ người chơi.
      if (m.t !== 'chao-mung' && m.t !== 'ten' && m.id === toiId) return;
      if (m.t === 'chao-mung') {
        if (guiChaoLuc) treMs = Date.now() - guiChaoLuc;
        if (typeof m.tg === 'number' && guiChaoLuc) lechMs = lechDongHo([{ gui: guiChaoLuc, nhan: Date.now(), mayChu: m.tg }]);
        toiId = m.id; khac.delete(m.id); for (const d of m.dang ?? []) if (d.id !== m.id) khac.set(d.id, { id: d.id, ten: d.ten, hinh: d.hinh ?? {}, maNv: d.maNv, hs: locHoSo(d.hs), x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: Date.now(), cau: null, ma: d.ma }); }
      else if (m.t === 'ten') tenDuyet = m.ten;
      else if (m.t === 'hinh') { const k = khac.get(m.id); if (k) { k.hinh = m.hinh ?? {}; k.maNv = m.maNv; k.hs = locHoSo(m.hs); k.doiHinh = Date.now(); } }
      else if (m.t === 'vao') khac.set(m.id, { id: m.id, ten: m.ten, hinh: m.hinh ?? {}, maNv: m.maNv, hs: locHoSo(m.hs), x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: Date.now(), cau: null, ma: m.ma });
      else if (m.t === 'ra') khac.delete(m.id);
      else if (m.t === 'vt') {
        const k = khac.get(m.id) ?? { id: m.id, ten: '...', hinh: {}, x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: 0, cau: null };
        Object.assign(k, { xt: m.x, zt: m.z, ht: m.h, tt: m.tt, pt: m.pt, luc: Date.now() });
        if (Number.isNaN(k.x)) { k.x = m.x; k.z = m.z; k.h = m.h; }
        khac.set(m.id, k);
      } else if (m.t === 'cau') { const k = khac.get(m.id); if (k) k.cau = { i: m.i, luc: Date.now(), b: m.b }; }
      else if (m.t === 'xin-di' && khac.has(m.id)) nghe.xinDi?.(m.id);
      else if (m.t === 'tra-loi-di' && khac.has(m.id)) nghe.traLoiDi?.(m.id, m.ok === true);
      else if (m.t === 'do-vat' && typeof m.ma === 'string') nghe.doVat?.({ ma: m.ma, x: m.x, z: m.z, vx: m.vx, vz: m.vz, id: m.id });
    };
    w.onclose = (e) => {
      // Kết nối CŨ bị phòng thay (4001) đóng sau khi kết nối mới đã mở: không được xóa kết nối mới.
      if (ws !== w) return;
      ws = null; treMs = null; khac.clear();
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
  return {
    khac,
    dangKetNoi: () => ws?.readyState === WebSocket.OPEN,
    /** U1: độ trễ tới phòng (ms) cho chấm MẠNG; `null` khi chưa nối phòng / mất kết nối. */
    treMs: () => (ws?.readyState === WebSocket.OPEN ? treMs : null),
    tenCuaToi: () => tenDuyet,
    biKhoa: () => biKhoa,
    /** Người cùng phòng có mã tố cáo (đợt 4 Phase G3). */
    danhSach: () => [...khac.values()].filter((k) => k.id !== toiId).map((k) => ({ id: k.id, ten: k.ten, ma: k.ma })),
    id: () => toiId,
    /** Mỗi khung hình. */
    capNhat(dt: number, toi: { x: number; z: number; h: number; tt: string; pt: string }) {
      if (!url) return;
      const p = tenPhong(toi.x, toi.z);
      if ((p !== phong && !dangXinVe) || (!ws && !dangXinVe && Date.now() >= nghiToi)) ketNoi(p);
      // Đợt 9 Q5: nhịp gửi theo GIỜ THẬT (máy nhận xóa người im lặng 20 giây theo giờ thật) - `dt` của trò chơi bị kẹp khi khung
      // hình chậm (máy yếu 1-3 khung/giây: 5 giây trò chơi = gần một phút thật -> người đứng yên biến mất khỏi máy khác).
      tuLan = (Date.now() - guiLuc) / 1000;
      if (ws?.readyState === WebSocket.OPEN && nenGui(cuoi, toi, tuLan)) {
        guiLuc = Date.now();
        ws.send(JSON.stringify({ t: 'vt', x: Math.round(toi.x * 10) / 10, z: Math.round(toi.z * 10) / 10, h: Math.round(toi.h * 100) / 100, tt: toi.tt, pt: toi.pt }));
        cuoi = { ...toi };
        tuLan = 0;
      }
      const bay = Date.now();
      for (const k of khac.values()) {
        // Chưa từng gửi vị trí mà im lặng quá 30 giây (kết nối ma còn trong danh sách phòng): bỏ.
        if (Number.isNaN(k.xt)) { if (bay - k.luc > 30000) khac.delete(k.id); continue; }
        k.x = noiSuy(k.x, k.xt, dt); k.z = noiSuy(k.z, k.zt, dt);
        k.h += Math.atan2(Math.sin(k.ht - k.h), Math.cos(k.ht - k.h)) * Math.min(1, dt / 0.25);
        // Im lặng quá 20 giây: coi như đã rời đi.
        if (bay - k.luc > 20000) khac.delete(k.id);
      }
    },
    /** Đợt 5 P4: nhân vật vừa đổi (bấm Xong ở "Nhân vật của bạn") - báo cả phòng dựng lại. */
    guiHinh() { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'hinh', hinh: layHinh(), maNv: layMaNv(), hs: locHoSo(layHs()) })); },
    nghe,
    /** Đồng hồ CHUNG (giây) - giờ máy + độ lệch đo với phòng (chưa nối phòng: giờ máy). */
    dongHo: () => (Date.now() + lechMs) / 1000,
    xinDi(den: number) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'xin-di', den })); },
    traLoiDi(den: number, ok: boolean) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'tra-loi-di', den, ok })); },
    guiDoVat(v: { ma: string; x: number; z: number; vx: number; vz: number }) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'do-vat', ma: v.ma, x: Math.round(v.x * 10) / 10, z: Math.round(v.z * 10) / 10, vx: Math.round(v.vx * 10) / 10, vz: Math.round(v.vz * 10) / 10 }));
    },
    noiCau(i: number, b?: number) { ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ t: 'cau', i, ...(b === undefined ? {} : { b }) })); },
  };
};
