/**
 * PHÒNG CHƠI NHIỀU NGƯỜI (đợt 3 ngày 14/10/2026, Phase 16). Một Durable Object cho mỗi ô khu vực 600 m (`tenPhong`), tối đa
 * `TOI_DA` người. Dùng WebSocket HIBERNATION: phòng ngủ khi không ai gửi gì - không tốn thời lượng tính toán.
 * Máy chủ KHÔNG lưu gì xuống đĩa: chỉ chuyển tiếp vị trí / câu mẫu giữa những người cùng phòng; lọc tên; giới hạn 8 tin / giây / người.
 * Đường: GET /phong/<ten-phong> (Upgrade: websocket). Nguồn gốc chỉ nhận gốc trò chơi, bản xem trước Pages và localhost (`src/loi/ten-mien.ts`).
 */
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { duocNoiCau, kiemTin, locHinh, locMaNv, locTen, type HoSoCongKhai } from './loc';
import { docVe, taoMaToCao } from '../../api/src/ve-phong';
import { laNguonTroChoi } from '../../../src/loi/ten-mien';
import type { CsdlGhi } from '../../api/src/csdl';
import { chamYeuCau, ghiSuKien, ipCua, khopChanYeuCau, quocGiaCua } from '../../api/src/khach-la';
import { maChan } from '../../../src/loi/khach-la';
import type { KetNoiTrucTuyen } from '../../../src/loi/nguoi-choi';
import { docVeTram } from '../../api/src/ve-phong';
import { datKenhTrucTiep } from '../../api/src/truc-tiep';
import {
  DONG_TRAM, GIAO_THUC_TRAM, HAN_KET_NOI_TRAM, kiemLoTrucTiep, laNguonTram, TOI_DA_KET_NOI_TRAM, veTuGiaoThuc, type DongTrucTiep,
} from '../../../src/loi/an-ninh-tong-hop';

// PHIEN_KHOA: cùng khóa bí mật với Worker API (đợt 4 Phase G3) - có thì BẮT BUỘC vé phòng hợp lệ, không có thì chạy như trước.
// DB (kế hoạch B3): CÙNG D1 `ban-do-3d` với Worker API - chỉ đọc `chan_ip` (bộ đệm 60 s) + ghi `su_kien_an_ninh`. Thiếu thì bỏ qua.
// SO_DANH (kế hoạch Q1): MỘT Durable Object ghi tên các phòng đang có người - entrypoint `NoiBo` hỏi từng phòng ai đang chơi.
// TRAM (SEC2): MỘT Durable Object (tên cố định `tram`) - kênh WebSocket thời gian thực của thẻ An ninh studio.
interface Env { PHONG: DurableObjectNamespace<PhongChoi>; SO_DANH?: DurableObjectNamespace<SoDanh>; TRAM?: DurableObjectNamespace<TramAnNinh>; PHIEN_KHOA?: string; DB?: D1Database }

const boc = (d: D1Database): CsdlGhi => ({
  tatCa: async <T>(sql: string, ...thamSo: unknown[]) => (await d.prepare(sql).bind(...thamSo).all<T>()).results,
  chayLo: async (lenh) => { await d.batch(lenh.map((l) => d.prepare(l.sql).bind(...l.thamSo))); },
});

/** WebSocket không đọc được mã HTTP: nhận nâng cấp rồi ĐÓNG NGAY với mã 4003 + lý do `chan-ip CB-<n>` để trang hiện "Kết nối bị chặn". */
const dongNgay = (ma: number, lyDo: string, giaoThuc?: string): Response => {
  const [khach, may] = Object.values(new WebSocketPair());
  may.accept();
  may.close(ma, lyDo);
  // Trình duyệt đã xin giao thức con thì phải được trả lại đúng giao thức đó, không thì nó bỏ mã đóng (chỉ thấy 1006).
  return new Response(null, { status: 101, webSocket: khach, ...(giaoThuc ? { headers: { 'Sec-WebSocket-Protocol': giaoThuc } } : {}) });
};
const TOI_DA = 40;
/** Nguồn được mở phòng: `src/loi/ten-mien.ts`. */
const NGUON_DUOC = [{ test: (o: string): boolean => laNguonTroChoi(o) }];

/** `phong` + `vao` (Q1): tên ô phòng và lúc vào - cho danh sách "đang chơi" của studio (đính kèm sống qua hibernation). */
/** `hs` (NV1): hồ sơ công khai đã lọc (`locHoSo`) - gửi một lần lúc chào + khi đổi, phát kèm `vao` / `chao-mung` / `hinh`. */
interface The { id: number; ten: string; hinh: Record<string, string | number>; tin: number; moc: number; tb?: string; maNv?: string; phong?: string; vao?: number; cau?: number; hs?: HoSoCongKhai }
const LAI_DO_DA = ['da', 'khoa', 'xoa'];
const soDanh = (env: Env) => env.SO_DANH?.get(env.SO_DANH.idFromName('so-danh'));

export class PhongChoi extends DurableObject<Env> {
  private dem = 0;
  async fetch(req: Request): Promise<Response> {
    if (this.ctx.getWebSockets().length >= TOI_DA) return new Response('phong day', { status: 503 });
    const cap = new WebSocketPair();
    const [khach, may] = Object.values(cap);
    this.dem += 1;
    const the: The = { id: Date.now() % 100000 * 100 + (this.dem % 100), ten: `Du khách ${this.dem}`, hinh: {}, tin: 0, moc: Date.now(), phong: new URL(req.url).pathname.slice('/phong/'.length), vao: Date.now() };
    this.ctx.acceptWebSocket(may);
    may.serializeAttachment(the);
    // Người mới nhận danh sách người đang có.
    const bi = this.env.PHIEN_KHOA;
    const dang = await Promise.all(this.ctx.getWebSockets().filter((w) => w !== may).map((w) => w.deserializeAttachment() as The).map(async (t) => ({ id: t.id, ten: t.ten, hinh: t.hinh, ...(t.maNv ? { maNv: t.maNv } : {}), ...(t.hs ? { hs: t.hs } : {}), ...(bi && t.tb ? { ma: await taoMaToCao(bi, t.tb) } : {}) })));
    // `tg` (đợt 9 Q5): giờ máy chủ (ms) - máy khách đo độ lệch đồng hồ, người tự động tất định chạy theo ĐỒNG HỒ CHUNG.
    may.send(JSON.stringify({ t: 'chao-mung', id: the.id, dang, tg: Date.now() }));
    return new Response(null, { status: 101, webSocket: khach });
  }
  private phat(tu: WebSocket, tin: unknown): void {
    const s = JSON.stringify(tin);
    for (const w of this.ctx.getWebSockets()) if (w !== tu) { try { w.send(s); } catch { /* đã đóng */ } }
  }
  async webSocketMessage(ws: WebSocket, tho: string | ArrayBuffer): Promise<void> {
    if (typeof tho !== 'string') return;
    const the = ws.deserializeAttachment() as The;
    const bay = Date.now();
    if (bay - the.moc > 1000) { the.moc = bay; the.tin = 0; }
    the.tin += 1;
    if (the.tin > 8) { ws.serializeAttachment(the); return; }
    const tin = kiemTin(tho);
    if (!tin) return;
    if (tin.t === 'chao') {
      const bi = this.env.PHIEN_KHOA;
      if (bi) {
        // Đợt 4 Phase G3: vé phòng bắt buộc - thiết bị đang bị khóa không được API cấp vé nên không vào được phòng.
        const tb = await docVe(bi, tin.ve);
        if (!tb) { ws.close(4003, 've khong hop le'); return; }
        the.tb = tb;
        // Cùng thiết bị vào lại (mạng chập chờn, hai thẻ): đóng kết nối CŨ - mỗi thiết bị một chỗ trong phòng.
        // ⚠️ Đợt 5 P4 - GỐC RỄ "người chơi ma": đóng phía MÁY CHỦ (hibernation) KHÔNG gọi `webSocketClose`, nên tin `ra` của kết nối cũ
        // không bao giờ được phát - người cùng phòng (và chính thiết bị này qua `chao-mung`) giữ một bóng đứng ở chỗ cũ. Phát `ra` tại đây.
        for (const w of this.ctx.getWebSockets()) {
          if (w === ws) continue;
          const cu = w.deserializeAttachment() as The;
          if (cu.tb !== tb) continue;
          try { w.close(4001, 'thay ket noi'); } catch { /* đã đóng */ }
          this.phat(w, { t: 'ra', id: cu.id });
        }
      }
      the.ten = locTen(tin.ten, the.id % 1000); the.hinh = locHinh(tin.hinh); the.maNv = locMaNv(tin.maNv); the.hs = tin.hs; ws.serializeAttachment(the);
      // Mã tố cáo mã hóa RIÊNG cho từng người nhận (IV ngẫu nhiên) - không lộ, không so khớp được mã thiết bị.
      for (const w of this.ctx.getWebSockets()) if (w !== ws) { try { w.send(JSON.stringify({ t: 'vao', id: the.id, ten: the.ten, hinh: the.hinh, ...(the.maNv ? { maNv: the.maNv } : {}), ...(the.hs ? { hs: the.hs } : {}), ...(bi && the.tb ? { ma: await taoMaToCao(bi, the.tb) } : {}) })); } catch { /* đã đóng */ } }
      ws.send(JSON.stringify({ t: 'ten', ten: the.ten }));
      // Q1: báo sổ danh bạ "phòng này có người" (SAU lời chào; lỗi sổ không được làm hỏng phòng chơi).
      const so = soDanh(this.env);
      if (so && the.phong) { try { await so.dangKy(the.phong); } catch { /* sổ lỗi: studio chỉ thiếu phòng này */ } }
      return;
    }
    if (tin.t === 'hinh') {
      // Đổi nhân vật giữa chừng (đợt 5 P4): lưu rồi phát cho cả phòng - người khác dựng lại đúng nhân vật mới.
      the.hinh = locHinh(tin.hinh); the.maNv = locMaNv(tin.maNv); the.hs = tin.hs; ws.serializeAttachment(the);
      this.phat(ws, { t: 'hinh', id: the.id, hinh: the.hinh, ...(the.maNv ? { maNv: the.maNv } : {}), ...(the.hs ? { hs: the.hs } : {}) });
      return;
    }
    ws.serializeAttachment(the);
    // Đợt 9 Q5 (Z20): xin đi nhờ / trả lời chỉ tới đúng một người trong phòng.
    if (tin.t === 'xin-di' || tin.t === 'tra-loi-di') {
      const s = JSON.stringify({ ...tin, id: the.id });
      for (const w of this.ctx.getWebSockets()) if (w !== ws && (w.deserializeAttachment() as The).id === tin.den) { try { w.send(s); } catch { /* đã đóng */ } }
      return;
    }
    if (tin.t === 'cau') {
      if (!duocNoiCau(the.cau, bay)) return;
      the.cau = bay; ws.serializeAttachment(the);
    }
    this.phat(ws, { ...tin, id: the.id });
  }
  /** Q1 (RPC, chỉ `NoiBo` gọi): kết nối đang mở của phòng. */
  async dsKetNoi(): Promise<KetNoiTrucTuyen[]> {
    return this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN).map((w) => w.deserializeAttachment() as The)
      .map((t) => ({ tb: t.tb ?? null, ten: t.ten, phong: t.phong ?? '', vao: t.vao ?? t.moc }));
  }
  /**
   * Q1 (RPC): studio đá thiết bị khỏi phòng - đóng 4009 `bi-da <da|khoa|xoa>` (trang không nối lại trong phiên đó) và phát `ra` cho
   * người còn lại (đóng phía máy chủ không gọi `webSocketClose` - xem đợt 5 P4 ở trên).
   */
  async da(tb: string[], lyDo: string): Promise<number> {
    const bo = new Set(tb);
    let n = 0;
    for (const w of this.ctx.getWebSockets()) {
      const t = w.deserializeAttachment() as The;
      if (!t.tb || !bo.has(t.tb)) continue;
      try { w.close(4009, `bi-da ${LAI_DO_DA.includes(lyDo) ? lyDo : 'da'}`); } catch { /* đã đóng */ }
      this.phat(w, { t: 'ra', id: t.id });
      n += 1;
    }
    return n;
  }
  async webSocketClose(ws: WebSocket): Promise<void> {
    const the = ws.deserializeAttachment() as The;
    this.phat(ws, { t: 'ra', id: the.id });
  }
  async webSocketError(ws: WebSocket): Promise<void> { await this.webSocketClose(ws); }
}

/**
 * SỔ DANH BẠ PHÒNG (kế hoạch Q1): một Durable Object (tên cố định `so-danh`), lưu `p:<tên phòng>` -> lúc báo gần nhất. Phòng báo mỗi
 * khi có người chào; `NoiBo.trucTuyen` hỏi từng phòng rồi gỡ phòng đã trống (chỉ phòng báo quá 60 s - tránh gỡ phòng đang có người
 * vừa bắt tay mà chưa kịp chào).
 */
export class SoDanh extends DurableObject<Env> {
  async dangKy(phong: string): Promise<void> {
    if (/^o-?\d+_-?\d+$/.test(phong)) await this.ctx.storage.put(`p:${phong}`, Date.now());
  }
  async dsPhong(): Promise<string[]> {
    return [...(await this.ctx.storage.list<number>({ prefix: 'p:', limit: 1000 })).keys()].map((k) => k.slice(2));
  }
  async boTrong(phong: string[]): Promise<void> {
    const truoc = Date.now() - 60_000;
    const cu = await this.ctx.storage.get<number>(phong.map((p) => `p:${p}`));
    const xoa = [...cu].filter(([, luc]) => luc < truoc).map(([k]) => k);
    if (xoa.length) await this.ctx.storage.delete(xoa);
  }
}

/**
 * TRẠM AN NINH (phase SEC2): MỘT Durable Object (tên cố định `tram`) giữ các WebSocket của thẻ An ninh studio, NGỦ ĐÔNG giữa hai lô.
 *  - Bắt tay (ở `fetch` mặc định bên dưới): nguồn = studio, giao thức con `an-ninh, <vé>`; vé do Worker api cấp SAU khi kiểm Access +
 *    quyền xem An ninh (`/api/studio/an-ninh/ve-truc-tiep`, sống 60 s). Thiếu `PHIEN_KHOA` -> 503 (đóng khi lỗi).
 *  - Tối đa 3 kết nối / tài khoản: kết nối thứ 4 bị đóng 4008 (trang không tự nối lại - không giành giật với thẻ đang mở).
 *  - Nhịp tim 20 s: máy khách gửi `ping`, trạm trả `pong` bằng auto-response (KHÔNG đánh thức Durable Object).
 *  - Kết nối sống tối đa 1 giờ: lô kế tiếp đóng 4001 -> trang xin vé mới (kiểm lại vai trò).
 *  - `phat` (RPC từ `NoiBo.dayAnNinh` / Worker phòng): gửi lô cho mọi kết nối còn hạn; trả số kết nối (0 -> bên gửi nghỉ 10 s).
 */
interface TheTram { email: string; qt: boolean; het: number }
export class TramAnNinh extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(req: Request): Promise<Response> {
    const email = req.headers.get('x-tram-email') ?? '';
    const qt = req.headers.get('x-tram-qt') === '1';
    const [khach, may] = Object.values(new WebSocketPair());
    const dau = { status: 101, webSocket: khach, headers: { 'Sec-WebSocket-Protocol': GIAO_THUC_TRAM } };
    if (this.ctx.getWebSockets(email).length >= TOI_DA_KET_NOI_TRAM) {
      may.accept();
      may.close(DONG_TRAM.quaGioiHan, 'qua-gioi-han');
      return new Response(null, dau);
    }
    this.ctx.acceptWebSocket(may, [email]);
    may.serializeAttachment({ email, qt, het: Date.now() + HAN_KET_NOI_TRAM } satisfies TheTram);
    may.send(JSON.stringify({ t: 'chao', tg: Date.now() }));
    return new Response(null, dau);
  }
  async phat(ds: DongTrucTiep[]): Promise<number> {
    const lo = kiemLoTrucTiep(ds);
    const bay = Date.now();
    let n = 0;
    const s = lo.length ? JSON.stringify({ t: 'su-kien', ds: lo }) : '';
    for (const w of this.ctx.getWebSockets()) {
      const t = w.deserializeAttachment() as TheTram | null;
      if (!t || t.het < bay) { try { w.close(DONG_TRAM.hetHan, 'het-han'); } catch { /* đã đóng */ } continue; }
      n += 1;
      if (s) { try { w.send(s); } catch { /* đã đóng */ } }
    }
    return n;
  }
  async webSocketMessage(): Promise<void> { /* trạm chỉ phát; `ping` đã có auto-response */ }
  async webSocketClose(ws: WebSocket, ma: number): Promise<void> { try { ws.close(ma === 1005 ? 1000 : ma, 'dong'); } catch { /* đã đóng */ } }
  async webSocketError(): Promise<void> { /* hibernation tự gỡ */ }
}
const tram = (env: Env) => env.TRAM?.get(env.TRAM.idFromName('tram'));

/**
 * ENTRYPOINT NỘI BỘ (kế hoạch Q1) cho Worker api qua Service Binding (`workers/api/wrangler.toml` `[[services]] entrypoint = "NoiBo"`).
 * Entrypoint có tên KHÔNG có đường vào từ Internet (`fetch` công khai bên dưới không đụng tới nó) - chỉ Worker được bind gọi được.
 * Hợp đồng: `PhongNoiBo` trong `workers/api/src/nguoi-choi.ts`.
 */
export class NoiBo extends WorkerEntrypoint<Env> {
  private phong(ten: string) { return this.env.PHONG.get(this.env.PHONG.idFromName(ten)); }
  async trucTuyen(): Promise<KetNoiTrucTuyen[]> {
    const so = soDanh(this.env);
    if (!so) return [];
    const kq = await Promise.all((await so.dsPhong()).map(async (ten) => {
      try { return { ten, ds: await this.phong(ten).dsKetNoi() }; } catch { return { ten, ds: null }; }
    }));
    const trong = kq.filter((k) => k.ds && !k.ds.length).map((k) => k.ten);
    if (trong.length) this.ctx.waitUntil(Promise.resolve(so.boTrong(trong)).catch(() => undefined));
    return kq.flatMap((k) => (k.ds ?? []).map((x) => ({ ...x, phong: k.ten })));
  }
  /** SEC2: Worker api đẩy lô sự kiện an ninh (đã gom 2 s) -> trạm phát cho studio. Trả số kết nối đang xem. */
  async dayAnNinh(ds: DongTrucTiep[]): Promise<number> {
    const t = tram(this.env);
    return t ? t.phat(kiemLoTrucTiep(ds)) : 0;
  }
  async da(tb: string[], lyDo: string): Promise<number> {
    const so = soDanh(this.env);
    const ma = (Array.isArray(tb) ? tb : []).filter((x) => typeof x === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(x)).slice(0, 200);
    if (!so || !ma.length) return 0;
    const n = await Promise.all((await so.dsPhong()).map(async (ten) => { try { return await this.phong(ten).da(ma, lyDo); } catch { return 0; } }));
    return n.reduce((a, b) => a + b, 0);
  }
}

/** Bắt tay trạm An ninh: nguồn studio + vé hợp lệ -> chuyển vào Durable Object kèm email / cờ quản trị (header nội bộ ĐẶT LẠI ở đây). */
const moTram = async (req: Request, env: Env): Promise<Response> => {
  if (req.headers.get('Upgrade') !== 'websocket') return new Response('can websocket', { status: 426 });
  if (!env.PHIEN_KHOA || !env.TRAM) return new Response('tram chua san sang', { status: 503 });
  if (!laNguonTram(req.headers.get('Origin'))) return new Response('nguon khong duoc phep', { status: 403 });
  const ve = await docVeTram(env.PHIEN_KHOA, veTuGiaoThuc(req.headers.get('Sec-WebSocket-Protocol')));
  if (!ve) return dongNgay(DONG_TRAM.tuChoi, 've-khong-hop-le', GIAO_THUC_TRAM);
  const h = new Headers(req.headers);
  h.set('x-tram-email', ve.email); h.set('x-tram-qt', ve.quanTri ? '1' : '0');
  return env.TRAM.get(env.TRAM.idFromName('tram')).fetch(new Request(req.url, { method: 'GET', headers: h }));
};

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    // SEC2: sự kiện chặn do CHÍNH Worker này ghi cũng tới trạm (gom 2 s, gọi thẳng Durable Object).
    const t0 = tram(env);
    datKenhTrucTiep(t0 ? (ds) => t0.phat(ds) : null);
    if (url.pathname === '/tram-an-ninh') return moTram(req, env);
    const m = url.pathname.match(/^\/phong\/(o-?\d+_-?\d+)$/);
    if (!m) return new Response('khong co', { status: 404 });
    const ws = req.headers.get('Upgrade') === 'websocket';
    // Kế hoạch B3: IP / quốc gia bị chặn (bảng `chan_ip`, bộ đệm 60 s trong isolate) - kiểm TRƯỚC mọi thứ khác.
    const db = env.DB ? boc(env.DB) : null;
    const ip = ipCua(req); const qg = quocGiaCua(req); const ua = req.headers.get('user-agent');
    const tuyen = `${req.method} /phong`;
    if (db) {
      const k = await khopChanYeuCau(req, db);
      if (k) {
        ctx.waitUntil(ghiSuKien(db, { loai: 'ip-bi-chan', muc: 'chan', ip, quocGia: qg, tuyen, ua, chiTiet: { quyTac: maChan(k.ma) } }));
        return ws ? dongNgay(4003, `chan-ip ${maChan(k.ma)}`) : new Response('ket noi bi chan', { status: 403 });
      }
    }
    if (!ws) return new Response('can websocket', { status: 426 });
    const nguon = req.headers.get('Origin') ?? '';
    // WebSocket từ trang trò chơi sang workers.dev luôn `cross-site` -> không tính dấu hiệu chéo trang. Phần mềm / terminal: từ chối.
    const c = chamYeuCau(req, true);
    const nguonLa = !NGUON_DUOC.some((r) => r.test(nguon));
    // Chỉ ghi khi CHẮC (nguồn lạ / khách lạ): Safari có thể thiếu Sec-Fetch + Accept-Language ở bắt tay WebSocket (= 2 điểm "nghi").
    if (db && (nguonLa || c.muc === 'khach-la')) ctx.waitUntil(ghiSuKien(db, { loai: nguonLa ? 'phong-nguon-la' : 'phong-khach-la', muc: nguonLa && c.muc === 'sach' ? 'nghi' : c.muc, ip, quocGia: qg, tuyen, ua, chiTiet: { diem: c.diem, lyDo: c.lyDo, nguon: nguon.slice(0, 80) } }));
    if (nguonLa) return new Response('nguon khong duoc phep', { status: 403 });
    if (c.muc === 'khach-la') return new Response('chi nhan tu tro choi tren trinh duyet', { status: 403 });
    return env.PHONG.get(env.PHONG.idFromName(m[1])).fetch(req);
  },
};
