/**
 * NHIỀU NGƯỜI CHƠI - phía trình duyệt (đợt 3 ngày 14/10/2026, Phase 16). Máy chủ: `workers/phong` (Durable Objects, gói miễn phí).
 *  - Mỗi ô khu vực 600 m một phòng (`tenPhong`); đi sang ô khác thì đổi phòng.
 *  - Gửi vị trí 3 lần / giây và CHỈ khi đã di chuyển / quay đáng kể; người khác được NỘI SUY mượt giữa hai tin.
 *  - Trao đổi chỉ bằng CÂU MẪU (chỉ số trong bảng câu) - không có chữ tự gõ (quyết định 13/10).
 *  - Phòng đầy / hết hạn mức / mất mạng: TỰ LUI về chơi một mình, thử lại sau 2 phút - không báo lỗi chặn màn hình.
 */
import { locTen, tenPhong } from '../../workers/phong/src/loc';

export const CAU_MAU_MAC_DINH = ['Xin chào!', 'Rất vui được gặp bạn!', 'Đẹp quá!', 'Cảm ơn bạn!', 'Đi cùng nhé!', 'Hẹn gặp lại!', 'Bạn từ đâu tới?', 'Chụp ảnh chung nhé!'];
export const NHIP_GUI = 1 / 3;

export interface NguoiKhac { id: number; ten: string; hinh: Record<string, string | number>; x: number; z: number; h: number; tt: string; pt: string; xt: number; zt: number; ht: number; luc: number; cau: { i: number; luc: number } | null }

/** Có nên gửi vị trí mới không: đủ nhịp VÀ đã đi > 0,25 m hoặc quay > 0,15 rad hoặc đổi trạng thái. THUẦN. */
export const nenGui = (cu: { x: number; z: number; h: number; tt: string } | null, moi: { x: number; z: number; h: number; tt: string }, tuLan: number): boolean =>
  tuLan >= NHIP_GUI && (!cu || Math.hypot(moi.x - cu.x, moi.z - cu.z) > 0.25 || Math.abs(moi.h - cu.h) > 0.15 || moi.tt !== cu.tt);

/** Nội suy về vị trí đích theo thời gian (bắt kịp trong ~0,35 giây). THUẦN. */
export const noiSuy = (hien: number, dich: number, dt: number): number => hien + (dich - hien) * Math.min(1, dt / 0.35);

export const taoNhieuNguoi = (url: string | null, layTen: () => string, layHinh: () => unknown) => {
  const khac = new Map<number, NguoiKhac>();
  let ws: WebSocket | null = null;
  let phong = '';
  let nghiToi = 0;
  let loi = 0;
  let cuoi: { x: number; z: number; h: number; tt: string } | null = null;
  let tuLan = 0;
  let toiId = 0;
  let tenDuyet = '';
  const dong = () => { try { ws?.close(); } catch { /* bỏ qua */ } ws = null; khac.clear(); };
  const ketNoi = (p: string) => {
    if (!url || Date.now() < nghiToi) return;
    dong();
    phong = p;
    let mo = false;
    try { ws = new WebSocket(`${url}/phong/${p}`); } catch { nghiToi = Date.now() + 120000; return; }
    ws.onopen = () => { mo = true; loi = 0; ws?.send(JSON.stringify({ t: 'chao', ten: locTen(layTen(), 0), hinh: layHinh() })); cuoi = null; };
    ws.onmessage = (e) => {
      let m: any;
      try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.t === 'chao-mung') { toiId = m.id; for (const d of m.dang ?? []) khac.set(d.id, { id: d.id, ten: d.ten, hinh: d.hinh ?? {}, x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: Date.now(), cau: null }); }
      else if (m.t === 'ten') tenDuyet = m.ten;
      else if (m.t === 'vao') khac.set(m.id, { id: m.id, ten: m.ten, hinh: m.hinh ?? {}, x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: Date.now(), cau: null });
      else if (m.t === 'ra') khac.delete(m.id);
      else if (m.t === 'vt') {
        const k = khac.get(m.id) ?? { id: m.id, ten: '...', hinh: {}, x: NaN, z: NaN, h: 0, tt: 'dung', pt: 'di-bo', xt: NaN, zt: NaN, ht: 0, luc: 0, cau: null };
        Object.assign(k, { xt: m.x, zt: m.z, ht: m.h, tt: m.tt, pt: m.pt, luc: Date.now() });
        if (Number.isNaN(k.x)) { k.x = m.x; k.z = m.z; k.h = m.h; }
        khac.set(m.id, k);
      } else if (m.t === 'cau') { const k = khac.get(m.id); if (k) k.cau = { i: m.i, luc: Date.now() }; }
    };
    ws.onclose = (e) => {
      ws = null; khac.clear();
      // Phòng đầy (503 ở máy chủ thành đóng 1006) / lỗi liên tiếp: nghỉ 2 phút rồi mới thử lại - chơi một mình trong lúc đó.
      if (!mo || e.code !== 1000) { loi += 1; if (loi >= 2) nghiToi = Date.now() + 120000; }
    };
  };
  return {
    khac,
    dangKetNoi: () => ws?.readyState === WebSocket.OPEN,
    tenCuaToi: () => tenDuyet,
    id: () => toiId,
    /** Mỗi khung hình. */
    capNhat(dt: number, toi: { x: number; z: number; h: number; tt: string; pt: string }) {
      if (!url) return;
      const p = tenPhong(toi.x, toi.z);
      if (p !== phong || (!ws && Date.now() >= nghiToi)) ketNoi(p);
      tuLan += dt;
      if (ws?.readyState === WebSocket.OPEN && nenGui(cuoi, toi, tuLan)) {
        ws.send(JSON.stringify({ t: 'vt', x: Math.round(toi.x * 10) / 10, z: Math.round(toi.z * 10) / 10, h: Math.round(toi.h * 100) / 100, tt: toi.tt, pt: toi.pt }));
        cuoi = { ...toi };
        tuLan = 0;
      }
      const bay = Date.now();
      for (const k of khac.values()) {
        if (Number.isNaN(k.xt)) continue;
        k.x = noiSuy(k.x, k.xt, dt); k.z = noiSuy(k.z, k.zt, dt);
        k.h += Math.atan2(Math.sin(k.ht - k.h), Math.cos(k.ht - k.h)) * Math.min(1, dt / 0.25);
        // Im lặng quá 20 giây: coi như đã rời đi.
        if (bay - k.luc > 20000) khac.delete(k.id);
      }
    },
    noiCau(i: number) { ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ t: 'cau', i })); },
  };
};
