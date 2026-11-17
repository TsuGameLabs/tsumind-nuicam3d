/**
 * KHÁCH GIẢ cho `dot-mp1.mjs` (MP1, 16/11/2026): WebSocket Node nói ĐÚNG giao thức của trình duyệt (`src/loi/dong-bo.ts`). Chạy trong
 * worker thread (`chayNhom`): một tiến trình Node giả 20 trình duyệt phải nhận ~7.600 gói / giây ở bài 20 x 20 Hz - một luồng JS không
 * kịp và số trễ đo được là của MÁY THỬ chứ không phải của phòng; chia 4 luồng thì mỗi luồng ~1.900 gói / giây.
 */
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import * as D from '../../src/loi/dong-bo.ts';

// Bắt tay như trình duyệt (nguồn localhost được nhận; đủ dấu hiệu để `chamYeuCau` không coi là phần mềm lạ).
const DAU = {
  Origin: 'http://localhost:3010', 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Accept-Language': 'vi-VN,vi;q=0.9', 'Sec-Fetch-Site': 'same-site', 'Sec-Fetch-Mode': 'websocket',
};
// Chỗ thử: cùng ô phòng 600 m với trang trò chơi (`?x=-1700&z=-960`).
export const X0 = -1700; export const Z0 = -960;
export const TEN_PHONG = `o${Math.floor(X0 / 600)}_${Math.floor(Z0 / 600)}`;

/** Quỹ đạo theo đồng hồ chung (ms). `vong`: bán kính r quanh (cx, cz), 0,4 rad/s, lệch pha theo i. */
export const quyDao = ({ loai = 'vong', i = 0, cx = X0, cz = Z0, r = 10, them = {} }) => (t) => {
  if (loai === 'dung') return { x: cx, z: cz, h: 0, vx: 0, vz: 0, tt: 'dung', pt: 'di-bo', ...them };
  const w = 0.4; const a = (t / 1000) * w + (i * Math.PI * 2) / 20;
  return { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), h: a + Math.PI / 2, vx: -r * w * Math.sin(a), vz: r * w * Math.cos(a), tt: 'di', pt: 'di-bo', ...them };
};

/**
 * Một khách: chào (gt 2 = nhị phân / 1 = JSON cũ), đo đồng hồ bằng ping, ghi gói nhận. `nhip` ms giữa hai gói sau `batDau()` (0 = chỉ
 * gói đầu); `tim` ms = nhịp tim trước `batDau()`. Gói khóa (kèm trạng thái / phương tiện / đèn) ở gói đầu và mỗi 20 gói.
 */
export const khach = (url, { ten, gt = 2, quy, nhip = 50, phong = TEN_PHONG, tim = 0 }) => new Promise((xong, hong) => {
  const ws = new WebSocket(`${url}/phong/${phong}`, { headers: DAU });
  ws.binaryType = 'arraybuffer';
  // MP2: `dc` = tin đi chung xe nhận được (bài thử `dot-mp2.mjs` đọc / gửi qua `guiDc`).
  const k = { ws, id: 0, ten, nhan: [], json: [], tre: [], dc: [], lech: 0, pong: 0, seq: 0, chaoMung: null };
  let hen = null;
  k.quy = typeof quy === 'function' ? quy : quyDao(quy);
  const q = (t) => k.quy(t);
  const guiMot = () => {
    if (ws.readyState !== 1) return;
    const t = Date.now() + k.lech;
    const v = q(t);
    if (gt === 2) {
      k.seq = (k.seq + 1) & 0xffff;
      const g = { seq: k.seq, t, x: v.x, z: v.z, h: v.h ?? 0, vx: v.vx ?? 0, vz: v.vz ?? 0, coi: Boolean(v.coi), phanh: Boolean(v.phanh) };
      if (k.seq === 1 || k.seq % 20 === 0) Object.assign(g, { tt: v.tt ?? 'di', pt: v.pt ?? 'di-bo', den: v.den ?? 0 });
      ws.send(D.maVt(g));
    } else ws.send(JSON.stringify({ t: 'vt', x: v.x, z: v.z, h: Math.atan2(Math.sin(v.h ?? 0), Math.cos(v.h ?? 0)), tt: v.tt ?? 'di', pt: v.pt ?? 'di-bo' }));
  };
  ws.addEventListener('open', () => { ws.send(JSON.stringify({ t: 'chao', ten, hinh: {}, ...(gt === 2 ? { gt: 2 } : {}) })); if (gt === 2) ws.send(D.maPing(Date.now())); });
  ws.addEventListener('message', (e) => {
    const bay = Date.now();
    if (e.data instanceof ArrayBuffer) {
      const loai = D.loaiGoi(e.data);
      if (loai === D.GOI.pong) { const p = D.giaiPong(e.data); if (p) { k.pong += 1; k.lech = p.mayChu + (bay - p.t0) / 2 - bay; } return; }
      const r = D.giaiVtPhat(e.data);
      if (r) { k.nhan.push({ id: r.id, luc: bay, khoa: r.g.tt !== undefined, pt: r.g.pt }); k.tre.push(bay + k.lech - r.g.t); }
      return;
    }
    let m; try { m = JSON.parse(String(e.data)); } catch { return; }
    if (m.t === 'chao-mung') { k.id = m.id; k.chaoMung = m; }
    else if (m.t === 'vt') k.json.push({ id: m.id, luc: bay });
    else if (m.t === 'dc') k.dc.push(m);
    else if (m.t === 'ten') { guiMot(); if (tim) hen = setInterval(guiMot, tim); xong(k); }
  });
  ws.addEventListener('error', () => hong(new Error(`khách ${ten} không nối được`)));
  // Không treo bài thử khi phòng không trả lời lời chào.
  setTimeout(() => hong(new Error(`khách ${ten}: phòng không trả lời chào sau 60 giây`)), 60000).unref();
  k.guiMot = guiMot;
  /** MP2: gửi một tin đi chung xe tới người `den` (phòng chuyển đúng một người). */
  k.guiDc = (tin) => { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'dc', ...tin })); };
  /** MP2: đổi quỹ đạo giữa bài (vd khách giả thành tài xế ô tô đứng yên cho trang xin đi cùng). */
  k.datQuy = (q) => { k.quy = typeof q === 'function' ? q : quyDao(q); };
  // Bắt đầu nhịp gửi SAU khi mọi khách đã nối (nối trong lúc phòng đang chuyển 20 Hz làm bắt tay chậm trên máy dùng chung).
  // `tim` ms: NHỊP TIM trước `batDau` (như người chơi thật đứng chờ - trang xóa người im lặng quá 20 giây).
  k.batDau = () => { if (hen) clearInterval(hen); hen = nhip ? setInterval(guiMot, nhip) : null; return k; };
  k.dong = () => { if (hen) clearInterval(hen); try { ws.close(); } catch { /* bỏ qua */ } };
});

/**
 * Chạy một nhóm khách trong worker thread. `ds` = [{ ten, quy }]. Trả bộ điều khiển: `batDau()`, `xoa()` (xóa số đo), `so()` -> số đo
 * từng khách { id, ten, pong, tre[], nhan, nguon (số người khác đã nhận), khoa (gói kèm trạng thái) }, `dong()`.
 */
export const chayNhom = (url, ds) => new Promise((xong, hong) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { url, ds } });
  const cho = new Map(); let n = 0;
  const hoi = (lenh) => new Promise((r) => { n += 1; cho.set(n, r); w.postMessage({ n, lenh }); });
  w.on('message', (m) => {
    if (m.loai === 'san-sang') xong({ ids: m.ids, batDau: () => hoi('bat-dau'), xoa: () => hoi('xoa'), so: () => hoi('so'), dong: () => hoi('dong').then(() => w.terminate()) });
    else if (m.loai === 'loi') hong(new Error(m.loi));
    else { cho.get(m.n)?.(m.kq); cho.delete(m.n); }
  });
  w.on('error', hong);
});

if (!isMainThread && workerData?.ds) {
  const { url, ds } = workerData;
  try {
    const kh = [];
    for (const d of ds) kh.push(await khach(url, d));
    parentPort.postMessage({ loai: 'san-sang', ids: kh.map((k) => k.id) });
    parentPort.on('message', ({ n, lenh }) => {
      let kq = null;
      if (lenh === 'bat-dau') kh.forEach((k) => k.batDau());
      else if (lenh === 'xoa') for (const k of kh) { k.nhan.length = 0; k.tre.length = 0; }
      else if (lenh === 'so') kq = kh.map((k) => ({ id: k.id, ten: k.ten, pong: k.pong, tre: k.tre, nhan: k.nhan.length, nguon: new Set(k.nhan.map((x) => x.id)).size, khoa: k.nhan.filter((x) => x.khoa).length }));
      else if (lenh === 'dong') kh.forEach((k) => k.dong());
      parentPort.postMessage({ n, kq });
    });
  } catch (e) { parentPort.postMessage({ loai: 'loi', loi: String(e?.message ?? e) }); }
}
