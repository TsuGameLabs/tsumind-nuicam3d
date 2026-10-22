/**
 * CHẾ ĐỘ 2D của trang nhúng (kế hoạch N2, 21/10/2026 - MẶC ĐỊNH): MapLibre GL JS (BSD-3, đóng gói vào bản build - không CDN) + nền
 * vector OpenFreeMap `positron` (miễn phí, không khóa, không hạn mức) phủ TOÀN THẾ GIỚI; kéo / phóng tự do từ cả thế giới (mức 1) tới
 * từng nhà (mức 19). Lớp riêng: 7 ấp tô màu (mặc định màu nhận diện nhạt; có số liệu bên nhúng -> màu lớp), viền ấp trắng, ranh xã đỏ,
 * viền vàng ấp đang chọn; nhãn ấp là phần tử DOM (`Marker`) - sắc chữ, bấm được, đọc được bằng trình đọc màn hình.
 *
 * Nguồn nền hỏng (OpenFreeMap không SLA): dùng kiểu nền tối giản tự vẽ (nền + ấp + ranh xã) - không phụ thuộc mạng ngoài.
 * Người dùng chốt 21/10: KHÔNG hiện ghi nguồn trong khung (`attributionControl: false`).
 * Worker MapLibre: Vite đóng gói (`?worker&url`) thành tệp CÙNG NGUỒN -> CSP `worker-src 'self'`, không eval.
 */
import { LngLatBounds, Map as BanDoMl, Marker, setWorkerUrl, type ExpressionSpecification, type StyleSpecification } from 'maplibre-gl';
import type { FeatureCollection } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { diemNhan, DANH_MUC_AP, sangGeoJson, type BanRanhAp, type Diem, type MaAp } from '../loi/ranh-ap';
import { taoBoPhanLoaiLan } from '../loi/lan-chuot';
import { sangCanh, sangLonLat } from '../loi/toa-do';
import { docLanCan, doanRanh } from '../loi/vanh-dai';
import { tronBao, zoomChuaTron } from '../loi/tron-xa';
import { taoNhanDiaDanh } from '../ban-do/nhan-dia-danh';
import type { LopNhung } from '../loi/nhung';
import type { BanDoCheDo, ThamSoCheDo } from './che-do';

setWorkerUrl(urlWorker);

const KIEU_NEN = 'https://tiles.openfreemap.org/styles/positron';
const KIEU_DU_PHONG: StyleSpecification = { version: 8, sources: {}, layers: [{ id: 'nen', type: 'background', paint: { 'background-color': '#eef1f4' } }] };

/** Kiểu nền OpenFreeMap; nhãn địa danh ưu tiên tên tiếng Việt. Hỏng / chậm quá 8 giây -> null (dùng kiểu dự phòng). */
const napKieuNen = async (): Promise<StyleSpecification | null> => {
  try {
    const r = await fetch(KIEU_NEN, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const k = (await r.json()) as StyleSpecification;
    for (const l of k.layers) {
      if (l.type !== 'symbol' || !l.layout?.['text-field']) continue;
      const t = JSON.stringify(l.layout['text-field']);
      if (t.includes('name') && !/housenumber|"ref"|\{ref\}/.test(t)) l.layout['text-field'] = ['coalesce', ['get', 'name:vi'], ['get', 'name']];
    }
    return k;
  } catch { return null; }
};

/** Lớp nền liên quan tới cờ `duong` (lớp `nha` chỉ áp cho 3D - nền 2D luôn có nhà như mọi bản đồ web). */
const laLopDuong = (sourceLayer: unknown) => sourceLayer === 'transportation' || sourceLayer === 'transportation_name';

export const taoBanDo2d = async (o: ThamSoCheDo): Promise<BanDoCheDo> => {
  const { khung } = o;
  const doi = (x: number, z: number): Diem => sangLonLat(x, z, o.gocUtm);
  const [kieu, ranhXa] = await Promise.all([
    napKieuNen(),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<{ vong: Diem[][] }>).catch(() => null),
  ]);
  let ban: BanRanhAp = o.ban;
  const geoAp = () => {
    const fc = sangGeoJson(ban, doi, 7) as FeatureCollection;
    for (const f of fc.features) f.properties!.mauGoc = DANH_MUC_AP.find((a) => a.ma === f.properties!.ma)!.mau;
    return fc;
  };
  const vongXa = ranhXa?.vong[0]?.map(([x, z]) => doi(x, z)) ?? [];
  const geoXa: FeatureCollection = { type: 'FeatureCollection', features: vongXa.length ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...vongXa, vongXa[0]]] } }] : [] };
  const baoCua = (ds: Diem[]) => ds.reduce((b, p) => b.extend(p), new LngLatBounds(ds[0], ds[0]));
  /** Chừa cột nút bên phải (40 px + lề) khi căn khung. */
  const LE = { top: 20, bottom: 20, left: 20, right: 64 };
  const baoXa = () => baoCua(vongXa.length ? vongXa : ban.ap.flatMap((a) => a.hinh.flatMap((dg) => dg[0].map(([x, z]) => doi(x, z)))));

  const bd = new BanDoMl({
    container: khung,
    style: kieu ?? KIEU_DU_PHONG,
    bounds: baoXa(),
    fitBoundsOptions: { padding: LE },
    minZoom: 1, maxZoom: 19, maxPitch: 0,
    attributionControl: false, maplibreLogo: false,
    // Phím do vỏ `main.ts` xử lý (một chỗ cho cả hai chế độ); xoay bằng chuột phải vẫn có, nút "B" đưa về hướng Bắc.
    keyboard: false, pitchWithRotate: false, touchPitch: false,
    validateStyle: false, fadeDuration: 150,
    cooperativeGestures: o.cuChi === 'nhung',
    locale: { 'NavigationControl.ZoomIn': 'Phóng to', 'NavigationControl.ZoomOut': 'Thu nhỏ' },
  });
  // Bổ sung 21/10/2026: cảm ứng XOAY được bằng vặn hai ngón (như chuột phải / Ctrl + kéo trên máy tính); nút "B" đưa về hướng Bắc.
  // MapLibre chỉ bắt đầu xoay khi vặn quá ngưỡng (~20 độ với hai ngón cách 14 cm) và BỎ luôn phần đó -> bản đồ tụt sau ngón. Bù một lần lúc
  // bắt đầu xoay (góc tính từ lúc đặt ngón). Vá trên thể hiện của MapLibre 6.13; bản khác không đúng dạng thì để nguyên.
  type Vec = { angleWith: (b: Vec) => number };
  const xoayMl = (bd.touchZoomRotate as unknown as { _touchRotate?: { _move?: (...a: unknown[]) => { bearingDelta?: number } | void; _active?: boolean; _vector?: Vec; _startVector?: Vec } })._touchRotate;
  if (xoayMl && typeof xoayMl._move === 'function') {
    const goc = xoayMl._move.bind(xoayMl);
    xoayMl._move = (...a: unknown[]) => {
      const truoc = xoayMl._active;
      const kq = goc(...a);
      if (kq && !truoc && typeof kq.bearingDelta === 'number' && xoayMl._vector && xoayMl._startVector) kq.bearingDelta = (xoayMl._vector.angleWith(xoayMl._startVector) * 180) / Math.PI;
      return kq;
    };
  }
  if (import.meta.env.DEV) Object.assign(window, { __bd2: bd, __doiLonLat: doi, __ranhXaCanh: () => ranhXa?.vong[0] ?? [] }); // bài thử / gỡ lỗi trên máy dev

  // ---- Cử chỉ (kế hoạch P1.0, 21/10/2026). `nhung` (MẶC ĐỊNH): con lăn LUÔN phóng (Ctrl + lăn / chụm bàn di chuột cũng phóng BẢN ĐỒ -
  // MapLibre preventDefault nên trình duyệt không phóng); cảm ứng dùng `cooperativeGestures` của MapLibre CHỈ cho chạm (một ngón nhường
  // cuộn trang chủ, hai ngón phóng / dời ngay) - con lăn bỏ qua yêu cầu Ctrl; chạm một lần / xong cử chỉ hai ngón -> dời một ngón.
  // `hop-tac` (`?hop-tac=1`, kiểu cũ): con lăn chỉ phóng khi giữ Ctrl / ⌘ hoặc sau khi bấm vào bản đồ.
  let kich = o.cuChi === 'tu-do';
  let loaiTro = 'mouse';
  khung.addEventListener('pointerdown', (e) => { loaiTro = e.pointerType; }, { capture: true });
  const datKichHoat = (b: boolean) => {
    if (o.cuChi === 'tu-do' || b === kich) return;
    kich = b; apKich(); o.doiKichHoat(b);
  };
  function apKich() {
    if (o.cuChi === 'nhung') { if (kich) bd.cooperativeGestures.disable(); else bd.cooperativeGestures.enable(); return; }
    if (kich) { bd.dragPan.enable(); bd.touchZoomRotate.enable(); } else { bd.dragPan.disable(); bd.touchZoomRotate.disable(); }
  }
  if (o.cuChi === 'nhung') {
    bd.cooperativeGestures.isBypassed = () => true;
    // Bàn di chuột (bổ sung 21/10/2026): vuốt hai ngón = DỜI bản đồ như hai ngón trên điện thoại (Alt + vuốt = xoay); con lăn chuột và
    // chụm (Ctrl + lăn) để MapLibre phóng như cũ. Phân loại: `src/loi/lan-chuot.ts`. Pha BẮT: chặn trước bộ phóng của MapLibre.
    const phanLoai = taoBoPhanLoaiLan();
    khung.addEventListener('wheel', (e) => {
      const loai = phanLoai({ deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, ctrlKey: e.ctrlKey, wheelDeltaY: (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY, t: e.timeStamp });
      if (loai !== 'ban-di') return;
      e.preventDefault(); e.stopPropagation();
      if (e.altKey) bd.setBearing(bd.getBearing() + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.3);
      else bd.panBy([e.deltaX, e.deltaY], { animate: false });
    }, { capture: true, passive: false });
    // Safari macOS: chụm / vặn hai ngón trên bàn di chuột là `gesture*` (MapLibre không nghe). iOS gửi kèm touch - MapLibre đã xử lý.
    type CuChiSafari = Event & { scale: number; rotation: number; clientX: number; clientY: number };
    let gs: { z: number; b: number; quanh: [number, number] } | null = null;
    let dangCham = 0;
    khung.addEventListener('touchstart', (e) => { dangCham = e.touches.length; }, { capture: true, passive: true });
    khung.addEventListener('touchend', (e) => { dangCham = e.touches.length; }, { capture: true, passive: true });
    khung.addEventListener('gesturestart', (e) => {
      e.preventDefault();
      if (dangCham) return;
      const g = e as CuChiSafari; const r = khung.getBoundingClientRect();
      const q = bd.unproject([g.clientX - r.left, g.clientY - r.top]);
      gs = { z: bd.getZoom(), b: bd.getBearing(), quanh: [q.lng, q.lat] };
    }, { passive: false });
    khung.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      const g = e as CuChiSafari;
      if (!gs || dangCham || !g.scale) return;
      bd.easeTo({ zoom: gs.z + Math.log2(g.scale), bearing: gs.b - g.rotation, around: gs.quanh, duration: 0 });
    }, { passive: false });
    khung.addEventListener('gestureend', (e) => { e.preventDefault(); gs = null; }, { passive: false });
    apKich();
    // Lời nhắc của MapLibre (lớp phủ tối) ẩn bằng CSS - dùng dòng nhắc chung của khung.
    bd.on('cooperativegestureprevented', (e) => { if (e.gestureType === 'touch_pan') o.nhac('Dùng hai ngón để phóng / dời bản đồ'); });
    let cham: { x: number; y: number; t: number; nhieu: boolean } | null = null;
    let soNgon = 0;
    khung.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      soNgon += 1;
      if (soNgon === 1) cham = { x: e.clientX, y: e.clientY, t: performance.now(), nhieu: false }; else if (cham) cham.nhieu = true;
    }, { capture: true });
    const len = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      soNgon = Math.max(0, soNgon - 1);
      if (soNgon || !cham) return;
      const c = cham; cham = null;
      if (kich || e.type !== 'pointerup') return;
      if (c.nhieu || (Math.hypot(e.clientX - c.x, e.clientY - c.y) < 12 && performance.now() - c.t < 500)) datKichHoat(true);
    };
    khung.addEventListener('pointerup', len, { capture: true });
    khung.addEventListener('pointercancel', len, { capture: true });
    addEventListener('blur', () => datKichHoat(false));
  } else if (o.cuChi === 'hop-tac') {
    apKich();
    khung.addEventListener('wheel', (e) => {
      if (kich || e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      o.nhac('Ctrl + cuộn để phóng bản đồ');
    }, { capture: true });
    let cham: { x: number; y: number; t: number } | null = null;
    khung.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { datKichHoat(true); return; }
      if (!kich) cham = { x: e.clientX, y: e.clientY, t: performance.now() };
    }, { capture: true });
    khung.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse' || kich || !cham) return;
      const go = Math.hypot(e.clientX - cham.x, e.clientY - cham.y) < 12 && performance.now() - cham.t < 500;
      cham = null;
      if (go) datKichHoat(true); else o.nhac('Chạm để điều khiển bản đồ');
    }, { capture: true });
    khung.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') datKichHoat(false); });
    addEventListener('blur', () => datKichHoat(false));
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) datKichHoat(false); });
  }

  // ---- Nhãn ấp (DOM).
  let phu: (ma: MaAp) => string | null = () => null;
  let hienNhan = o.lop['nhan-ap'];
  let chon: MaAp | null = null;
  let nhan: Array<{ ma: MaAp; mk: Marker; el: HTMLButtonElement; phu: HTMLSpanElement }> = [];
  const veNhan = () => {
    for (const n of nhan) n.mk.remove();
    nhan = ban.ap.map((a) => {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'nhan-ap'; el.dataset.ma = a.ma;
      // Kế hoạch U: "AN HÒA" (viết hoa, không chữ "Ấp"); bấm NHÃN mới mở hồ sơ ấp (sự kiện chonAp), bấm vùng chỉ chọn tại chỗ.
      const ten = document.createElement('span'); ten.textContent = a.ten.toLocaleUpperCase('vi');
      el.setAttribute('aria-label', `Ấp ${a.ten} - xem hồ sơ ấp`);
      const p = document.createElement('span'); p.className = 'nhan-ap-phu';
      const s = phu(a.ma); p.textContent = s ?? ''; p.hidden = !s;
      el.append(ten, p);
      el.hidden = !hienNhan;
      el.classList.toggle('chon', a.ma === chon);
      el.addEventListener('click', (e) => { e.stopPropagation(); o.chonAp(a.ma); });
      const [x, z] = diemNhan(a.hinh);
      return { ma: a.ma, el, phu: p, mk: new Marker({ element: el, anchor: 'center' }).setLngLat(doi(x, z)).addTo(bd) };
    });
    zTrong = -1; moTheoZoom();
  };
  // Kế hoạch U: nhãn ấp MỜ DẦN khi thu nhỏ (rõ dần khi phóng vào) - độ mờ nội suy theo mức phóng, CSS chuyển tiếp cho mượt; mờ hẳn thì
  // không nhận bấm.
  let zTrong = -1;
  function moTheoZoom() {
    const z = bd.getZoom();
    const a = Math.max(0, Math.min(1, (z - 10.2) / 1.1));
    if (Math.abs(a - zTrong) < 0.02 && zTrong >= 0) return;
    zTrong = a;
    // Qua API của Marker (nó tự ghi `style.opacity` mỗi lần vẽ - ghi thẳng vào phần tử sẽ bị đè).
    for (const n of nhan) { n.mk.setOpacity(a, a); n.el.style.pointerEvents = a < 0.15 ? 'none' : ''; }
    o.khungChinh.dataset.nhanAp = a.toFixed(2);
  }
  bd.on('zoom', moTheoZoom);

  // ---- Lớp ấp / xã (dưới nhãn địa danh của nền).
  let mau: Partial<Record<MaAp, string>> | null = null;
  let re: MaAp | null = null;
  const hien: Partial<Record<LopNhung, boolean>> = { ...o.lop };
  const apTrangThai = () => {
    if (!bd.getSource('ap')) return;
    for (const a of DANH_MUC_AP) bd.setFeatureState({ source: 'ap', id: a.ma }, { mau: mau?.[a.ma] ?? null, coSo: !!mau?.[a.ma], xam: !!mau && !mau[a.ma], chon: a.ma === chon, re: a.ma === re });
  };
  const apHien = () => {
    const vis = (b: boolean | undefined) => (b === false ? 'none' : 'visible');
    // P1.2: nền (tô) và viền ấp tách riêng; viền ấp đang chọn / rê + lớp bắt chuột `ap-cham` luôn có.
    if (bd.getLayer('ap-to')) bd.setLayoutProperty('ap-to', 'visibility', vis(hien['nen-ap']));
    if (bd.getLayer('ap-vien')) bd.setLayoutProperty('ap-vien', 'visibility', vis(hien['vien-ap']));
    if (bd.getLayer('xa-vien')) bd.setLayoutProperty('xa-vien', 'visibility', vis(hien['ranh-xa']));
    for (const l of bd.getStyle()?.layers ?? []) if ('source-layer' in l && laLopDuong(l['source-layer'])) bd.setLayoutProperty(l.id, 'visibility', vis(hien.duong));
  };
  await new Promise<void>((xong) => { if (bd.loaded()) xong(); else bd.once('load', () => xong()); });
  const truocNhan = bd.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  bd.addSource('ap', { type: 'geojson', data: geoAp(), promoteId: 'ma' });
  bd.addSource('xa', { type: 'geojson', data: geoXa });
  const bat = (k: string): ExpressionSpecification => ['boolean', ['feature-state', k], false];
  // Lớp bắt chuột trong suốt: rê / bấm ấp vẫn được khi người dùng tắt màu nền.
  bd.addLayer({ id: 'ap-cham', type: 'fill', source: 'ap', paint: { 'fill-color': '#000000', 'fill-opacity': 0 } }, truocNhan);
  bd.addLayer({ id: 'ap-to', type: 'fill', source: 'ap', paint: {
    // Có số liệu: ấp có số tô màu lớp, ấp KHÔNG có số xám trung tính (khỏi lẫn với lớp màu); chưa có số liệu: màu nhận diện nhạt.
    'fill-color': ['case', bat('coSo'), ['to-color', ['feature-state', 'mau']], bat('xam'), '#cbd5e1', ['get', 'mauGoc']],
    'fill-opacity': ['case', bat('re'), 0.88, bat('coSo'), 0.76, bat('xam'), 0.45, 0.3],
  } }, truocNhan);
  // T1 (22/10/2026, người dùng): viền ấp đỏ mờ nét đứt (trắng khó thấy trên nền sáng); ranh xã đỏ đặc, đậm hơn.
  bd.addLayer({ id: 'ap-vien', type: 'line', source: 'ap', paint: { 'line-color': '#dc2626', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.2, 15, 2.4], 'line-opacity': 0.6, 'line-dasharray': [2, 1.5] } }, truocNhan);
  bd.addLayer({ id: 'xa-vien', type: 'line', source: 'xa', paint: { 'line-color': '#dc2626', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.2, 15, 3.6] } }, truocNhan);
  bd.addLayer({ id: 'ap-chon', type: 'line', source: 'ap', paint: { 'line-color': ['case', bat('chon'), '#facc15', '#fde68a'], 'line-width': ['case', bat('chon'), 3.5, 2.5], 'line-opacity': ['case', bat('chon'), 1, bat('re'), 0.95, 0] } });
  apTrangThai(); apHien(); veNhan();

  // ---- Xã giáp ranh (R3): ranh nét xám đậm đứt (nền 2D sáng - 3D trên ảnh vệ tinh mới dùng trắng) dưới ranh xã đỏ (đoạn chung bị ranh đỏ che) + tên DOM chữ trắng viền tối, hiện từ mức phóng 10.
  const nhanLc: Marker[] = [];
  const hienLc = () => {
    const b = hien['lan-can'] !== false;
    if (bd.getLayer('lan-can-vien')) bd.setLayoutProperty('lan-can-vien', 'visibility', b ? 'visible' : 'none');
    const du = bd.getZoom() >= 10;
    for (const m of nhanLc) m.getElement().hidden = !b || !du;
  };
  void (async () => {
    try {
      const lc = docLanCan(await (await fetch('/data/lan-can.json')).json());
      if (!lc) return;
      // Bỏ cạnh trên mép hộp vành (sinh ra do cắt) - hộp vành = hộp bao của chính các vòng đã cắt.
      const vo = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
      for (const xa of lc.xa) for (const da of xa.vong) for (const v of da) for (const [x, z] of v) { vo.x0 = Math.min(vo.x0, x); vo.x1 = Math.max(vo.x1, x); vo.z0 = Math.min(vo.z0, z); vo.z1 = Math.max(vo.z1, z); }
      const coordinates: Diem[][] = [];
      for (const xa of lc.xa) for (const da of xa.vong) for (const v of da) {
        const d = doanRanh(v, vo, 1e9);
        for (let i = 0; i < d.length; i += 4) coordinates.push([doi(d[i], d[i + 1]), doi(d[i + 2], d[i + 3])]);
      }
      bd.addSource('lan-can', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates } } });
      bd.addLayer({ id: 'lan-can-vien', type: 'line', source: 'lan-can', paint: { 'line-color': '#334155', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1, 14, 2], 'line-opacity': 0.7, 'line-dasharray': [3, 2] } }, 'xa-vien');
      // Kế hoạch U: KHÔNG tên xã lân cận tự thêm - nền OpenFreeMap đã có tên; chỉ ranh nét đứt.
      hienLc();
      o.khungChinh.dataset.lanCan2d = String(lc.xa.length);
    } catch { /* thiếu dữ liệu xã lân cận: bản đồ vẫn chạy */ }
  })();

  // ---- Rê (chỉ chuột) / bấm.
  bd.on('mousemove', (e) => {
    const ma = (bd.queryRenderedFeatures(e.point, { layers: ['ap-cham'] })[0]?.properties?.ma as MaAp | undefined) ?? null;
    if (ma !== re) { re = ma; apTrangThai(); bd.getCanvas().style.cursor = ma ? 'pointer' : ''; }
    o.reAp(ma, e.originalEvent.clientX, e.originalEvent.clientY);
  });
  bd.getCanvas().addEventListener('mouseleave', () => { if (re) { re = null; apTrangThai(); } o.reAp(null, 0, 0); });
  bd.on('click', (e) => {
    // Chuột bấm luôn chọn; chạm chỉ chọn khi đã kích hoạt (chạm đầu tiên chỉ để kích hoạt / nhường cuộn trang).
    if (!kich && loaiTro !== 'mouse') return;
    // Kế hoạch U (người dùng chốt): bấm VÙNG ấp = chọn TẠI CHỖ (viền vàng + làm mờ ngoài ấp), KHÔNG gửi chonAp -> trang chủ không mở
    // "HỒ SƠ ẤP" (chỉ bấm nhãn tên ấp mới mở). Bấm ngoài các ấp = bỏ chọn.
    datChonCucBo((bd.queryRenderedFeatures(e.point, { layers: ['ap-cham'] })[0]?.properties?.ma as MaAp | undefined) ?? null);
  });

  // ---- Nhãn + cột sáng địa danh (P3) - cùng bộ nhãn DOM với 3D, chiếu bằng MapLibre; đặt lại sau mỗi lần bản đồ vẽ.
  const lopDd = document.createElement('div'); lopDd.className = 'lop-dd'; khung.append(lopDd);
  const nhanDd = taoNhanDiaDanh(lopDd, (x, z, ra) => { const q = bd.project(doi(x, z)); ra.x = q.x; ra.y = q.y; ra.hien = true; }, (ma) => o.bamDiaDanh(ma));
  let henDd = 0;
  bd.on('render', () => { if (henDd) return; henDd = requestAnimationFrame(() => { henDd = 0; const c = bd.getCanvas(); nhanDd.capNhat(c.clientWidth, c.clientHeight); }); });

  // ---- Chọn ấp + MẶT NẠ mờ phần ngoài ấp đang chọn (kế hoạch U): đa giác cả thế giới khoét đúng hình ấp, tô sáng mờ, hiện / ẩn có chuyển tiếp.
  const geoMatNa = (ma: MaAp | null): FeatureCollection => {
    const a = ma ? ban.ap.find((x) => x.ma === ma) : null;
    if (!a) return { type: 'FeatureCollection', features: [] };
    const lo = a.hinh.flatMap((dg) => [dg[0].map(([x, z]) => doi(x, z))]).map((v) => [...v, v[0]]);
    return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]], ...lo] } }] };
  };
  bd.addSource('mat-na', { type: 'geojson', data: geoMatNa(null) });
  bd.addLayer({ id: 'mat-na', type: 'fill', source: 'mat-na', paint: { 'fill-color': '#f8fafc', 'fill-opacity': 0.55, 'fill-opacity-transition': { duration: 300 } } }, 'ap-chon');
  function datChonCucBo(ma: MaAp | null) {
    chon = ma; apTrangThai();
    for (const n of nhan) n.el.classList.toggle('chon', n.ma === ma);
    const mn = geoMatNa(ma);
    (bd.getSource('mat-na') as { setData?: (d: FeatureCollection) => void } | undefined)?.setData?.(mn);
    o.khungChinh.dataset.matNa = String(mn.features.length);
    o.khungChinh.dataset.chon2d = ma ?? '';
  }

  const baoAp = (ma: MaAp) => { const a = ban.ap.find((x) => x.ma === ma); return a ? baoCua(a.hinh.flatMap((dg) => dg[0].map(([x, z]) => doi(x, z)))) : null; };
  return {
    datBan: (b) => {
      ban = b;
      (bd.getSource('ap') as { setData?: (d: FeatureCollection) => void } | undefined)?.setData?.(geoAp());
      apTrangThai(); veNhan();
    },
    datChon: (ma) => datChonCucBo(ma),
    datMau: (m) => { mau = m && Object.keys(m).length ? m : null; apTrangThai(); },
    datPhu: (f) => { phu = f; for (const n of nhan) { const s = f(n.ma); n.phu.textContent = s ?? ''; n.phu.hidden = !s; } },
    datHien: (h) => {
      Object.assign(hien, h); apHien(); hienLc();
      if (h['nhan-ap'] !== undefined) { hienNhan = h['nhan-ap']; for (const n of nhan) n.el.hidden = !hienNhan; }
    },
    xemAp: (ma) => { const b = baoAp(ma); if (b) bd.fitBounds(b, { padding: { ...LE, top: 48, bottom: 48, left: 48 }, maxZoom: 16, duration: 700 }); },
    xemToanXa: () => bd.fitBounds(baoXa(), { padding: LE, duration: 700 }),
    phong: (vao) => (vao ? bd.zoomIn() : bd.zoomOut()),
    dich: (phai, toi) => bd.panBy([phai * 120, -toi * 120]),
    veBac: () => bd.easeTo({ bearing: 0, pitch: 0 }),
    xoay: (doXoay, tucThi) => (tucThi ? bd.setBearing(bd.getBearing() + doXoay) : bd.easeTo({ bearing: bd.getBearing() + doXoay, duration: 200 })),
    layHuong: () => ({ xoay: bd.getBearing(), nghieng: bd.getPitch() }),
    datDiaDanh: (ds) => { nhanDd.datDs(ds.filter((x) => !x.npc)); bd.triggerRepaint(); },
    diemTai: (cx, cy) => { const r = bd.getCanvas().getBoundingClientRect(); const ll = bd.unproject([cx - r.left, cy - r.top]); const [x, z] = sangCanh(ll.lng, ll.lat, o.gocUtm); return { x, z }; },
    bayToiDiem: (x, z) => { bd.flyTo({ center: doi(x, z), zoom: Math.max(bd.getZoom(), 15.5), duration: 900 }); nhanDd.nhay(x, z); },
    xoayTronXa: (doXoay) => {
      const t = tronBao(ranhXa?.vong[0] ?? []);
      if (!t) { bd.easeTo({ bearing: bd.getBearing() + doXoay, duration: 200 }); return; }
      const tam = doi(t.x, t.z);
      const c = bd.getCanvas(); const w = c.clientWidth; const h = c.clientHeight;
      // Đường tròn đã trong khung (lề 6%)? Bán kính theo điểm ảnh ở mức phóng hiện tại.
      const mpp = (40075016.686 * Math.cos((tam[1] * Math.PI) / 180)) / (512 * 2 ** bd.getZoom());
      const p = bd.project(tam); const rPx = t.r / mpp;
      const trong = p.x - rPx >= w * 0.06 && p.x + rPx <= w * 0.94 && p.y - rPx >= h * 0.06 && p.y + rPx <= h * 0.94;
      if (trong) { bd.easeTo({ bearing: bd.getBearing() + doXoay, duration: 200 }); return; }
      const z = Math.min(bd.getZoom(), zoomChuaTron(t.r, tam[1], w, h));
      bd.easeTo({ center: tam, zoom: z, bearing: bd.getBearing() + doXoay, duration: 550 });
    },
    nghieng: () => { /* 2D phẳng: không nghiêng */ },
    layTamNhin: () => { const c = bd.getCenter(); return { kinhDo: c.lng, viDo: c.lat, zoom: bd.getZoom() }; },
    datTamNhin: (t) => bd.jumpTo({ center: [t.kinhDo, t.viDo], zoom: t.zoom }),
    // Đọc ngay trong sự kiện `render` (cùng tác vụ với lượt vẽ) - không cần preserveDrawingBuffer.
    chupAnh: () => new Promise((xong) => { bd.once('render', () => xong(bd.getCanvas().toDataURL('image/png'))); bd.triggerRepaint(); }),
    coGian: () => bd.resize(),
    hien: (b) => { khung.hidden = !b; if (b) bd.resize(); else { datKichHoat(false); if (re) { re = null; apTrangThai(); } } },
    kichHoat: () => kich,
    datKichHoat,
  };
};
