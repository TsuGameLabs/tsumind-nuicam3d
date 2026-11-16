/**
 * Phase SEC2: BIỂU ĐỒ CỘT XẾP CHỒNG của thẻ An ninh (uPlot, NẠP TRỄ - chỉ tải khi mở thẻ An ninh). Lõi số liệu thuần ở
 * `src/loi/an-ninh-tong-hop.ts` (`chongCot`, `tongTheoKhoa`); tệp này chỉ dựng hình + tương tác.
 *
 *  - Cột xếp chồng: uPlot không có chồng sẵn -> vẽ chuỗi CỘNG DỒN từ đỉnh xuống đáy (cột lớn vẽ trước, cột nhỏ đè lên).
 *  - Không chỉ dùng màu: mỗi chuỗi một HOA VĂN (đặc / sọc chéo / chấm / sọc ngang) + ký hiệu riêng ở chú giải và tooltip.
 *  - Chú giải tự dựng (nút bật / tắt, `aria-pressed`): ẩn chuỗi -> tính lại chồng -> trục Y tự co theo phần còn hiện.
 *  - Tooltip: giờ VN + đủ mọi chuỗi + tổng. Đường ngưỡng nét đứt (ngưỡng / 60 phút quy theo độ dài khung). Kéo chọn = thu phóng,
 *    nút "Đặt lại" / bấm đúp = về toàn khoảng. Trục giờ Asia/Ho_Chi_Minh.
 *  - Trạng thái: khung xương khi tải, "Không có sự kiện" khi rỗng, lỗi + "Thử lại". Hiện dần 300 ms (tắt khi giảm chuyển động).
 */
import { chongCot, DO_DAI_BUOC, tongTheoKhoa, type DuLieuCot } from '../loi/an-ninh-tong-hop';
import { nut, tao } from './dom';

import type uPlotLop from 'uplot';

type UPlotNs = typeof uPlotLop;
type UPlot = uPlotLop;
let napUplot: Promise<UPlotNs> | null = null;
const layUplot = (): Promise<UPlotNs> => {
  napUplot ??= Promise.all([import('uplot'), import('uplot/dist/uPlot.min.css')]).then(([m]) => m.default);
  return napUplot;
};

export type HoaVan = 'dac' | 'cheo' | 'cham' | 'ngang';
export interface ChuoiCot<K extends string> { khoa: K; nhan: string; mau: string; hoaVan: HoaVan; kyHieu: string }
export interface TuyChonCot<K extends string> {
  ten: string;
  /** Thứ tự DƯỚI -> TRÊN. */
  chuoi: ReadonlyArray<ChuoiCot<K>>;
  /** Ngưỡng / 60 phút (vẽ quy theo độ dài khung); 0 / vắng = không vẽ. */
  nguong?: () => { so: number; nhan: string } | null;
  thuLai: () => void;
  /** SEC4: bấm (không kéo) vào một cột -> khoảng [tu, den) của cột đó, mili giây. */
  khiChonMoc?: (tuMs: number, denMs: number) => void;
}
export interface BieuDoCot<K extends string> {
  el: HTMLElement;
  dangTai: () => void;
  loi: (thongBao: string) => void;
  dat: (d: DuLieuCot<K>) => Promise<void>;
  /** Dữ liệu đã đổi tại chỗ (sự kiện trực tiếp) - vẽ lại, giữ khoảng đang thu phóng nếu có. */
  veLai: () => void;
  huy: () => void;
  /** SEC4: ảnh PNG (nền trang + tiêu đề + chú giải chữ + khoảng) - null khi chưa vẽ. */
  xuatPng: (tieuDe: string) => Promise<Blob | null>;
}

const mauCss = (v: string): string => {
  const m = /^var\((--[\w-]+)\)$/.exec(v);
  return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || '#888' : v;
};

/** Ô 8x8 tô nền màu chuỗi + nét hoa văn (màu nền trang) - phân biệt được khi in đen trắng / mù màu. */
const taoHoaVan = (mau: string, hv: HoaVan, nen: string): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 8;
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = mau; g.fillRect(0, 0, 8, 8);
  g.strokeStyle = nen; g.fillStyle = nen; g.lineWidth = 1.5;
  if (hv === 'cheo') { g.beginPath(); g.moveTo(-1, 9); g.lineTo(9, -1); g.moveTo(-1, 1); g.lineTo(1, -1); g.moveTo(7, 9); g.lineTo(9, 7); g.stroke(); }
  if (hv === 'cham') { g.beginPath(); g.arc(4, 4, 1.4, 0, Math.PI * 2); g.fill(); }
  if (hv === 'ngang') { g.fillRect(0, 3, 8, 1.5); }
  return c;
};

const DINH_DANG = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
export const gioVn = (giay: number): string => DINH_DANG.format(new Date(giay * 1000));

export const taoBieuDoCot = <K extends string>(o: TuyChonCot<K>): BieuDoCot<K> => {
  const hien = new Set<K>(o.chuoi.map((c) => c.khoa));
  const nenVe = tao('div', { lop: 'bd-ve' });
  const trangThai = tao('div', { lop: 'bd-trang-thai' });
  const chuGiai = tao('div', { lop: 'bd-chu-giai', role: 'group' });
  chuGiai.setAttribute('aria-label', `Chú giải ${o.ten} - bấm để ẩn / hiện`);
  const datLai = nut('Đặt lại thu phóng', () => { if (u && d) u.setScale('x', { min: d.moc[0], max: d.moc[d.moc.length - 1] + DO_DAI_BUOC[d.buoc] / 1000 }); }, '', 'Về toàn khoảng (hoặc bấm đúp vào biểu đồ)');
  datLai.hidden = true;
  const goc = tao('div', { lop: 'bd' }, tao('div', { lop: 'hang bd-dau' }, chuGiai, datLai), nenVe, trangThai);
  goc.setAttribute('aria-busy', 'false');
  let u: UPlot | null = null;
  let d: DuLieuCot<K> | null = null;
  let quan: ResizeObserver | null = null;
  const nutChu = new Map<K, { b: HTMLButtonElement; so: HTMLElement }>();
  const tip = tao('div', { lop: 'bd-tip', hidden: true });
  tip.setAttribute('role', 'status');

  const veChuGiai = () => {
    if (nutChu.size) return;
    const nen = mauCss('var(--nen)');
    for (const c of o.chuoi) {
      const mau = taoHoaVan(mauCss(c.mau), c.hoaVan, nen);
      mau.className = 'bd-o-mau';
      const so = tao('span', { lop: 'tam' });
      const b = tao('button', { type: 'button', lop: 'bd-muc' }, mau, tao('span', { textContent: `${c.kyHieu} ${c.nhan}` }), so);
      b.setAttribute('aria-pressed', 'true');
      b.addEventListener('click', () => {
        if (hien.has(c.khoa)) { if (hien.size > 1) hien.delete(c.khoa); } else hien.add(c.khoa);
        b.setAttribute('aria-pressed', String(hien.has(c.khoa)));
        b.classList.toggle('tat', !hien.has(c.khoa));
        apDuLieu();
      });
      nutChu.set(c.khoa, { b, so });
      chuGiai.append(b);
    }
  };

  /** uPlot data: [x, chồng trên cùng, ..., chồng dưới cùng] (vẽ từ cột cao nhất xuống). */
  const duLieuU = (): Array<number[]> => {
    if (!d) return [[]];
    const c = chongCot(d, o.chuoi.map((x) => x.khoa), hien);
    return [d.moc, ...c.chong.slice().reverse()];
  };
  const apDuLieu = () => {
    if (!u || !d) return;
    const x = u.scales.x;
    const dangPhong = datLai.hidden === false && x.min != null && x.max != null;
    u.setData(duLieuU() as never, !dangPhong);
    const tong = tongTheoKhoa(d, o.chuoi.map((c) => c.khoa));
    for (const [k, v] of nutChu) v.so.textContent = ` ${tong[k]}`;
    const tat = !Object.values<number>(tong).some((n) => n > 0);
    trangThai.replaceChildren(tat ? tao('p', { lop: 'tam bd-rong', textContent: 'Không có sự kiện trong khoảng này.' }) : '');
  };

  const dung = async () => {
    const U = await layUplot();
    if (!d) return;
    const nen = mauCss('var(--nen)');
    const chu = mauCss('var(--chu-phu)');
    const vien = mauCss('var(--vien)');
    const thuTuVe = o.chuoi.slice().reverse();
    const thanh = U.paths.bars!({ size: [0.86, 40], align: 1 });
    const rong = Math.max(280, nenVe.clientWidth || 600);
    u = new U({
      width: rong, height: 220,
      tzDate: (ts: number) => U.tzDate(new Date(ts * 1e3), 'Asia/Ho_Chi_Minh'),
      legend: { show: false },
      cursor: { drag: { x: true, y: false, setScale: true }, points: { show: false } },
      scales: { x: { time: true }, y: { range: (_u: UPlot, _min: number, max: number): [number, number] => [0, Math.max(1, Math.ceil(max * 1.1))] } },
      axes: [
        { stroke: chu, grid: { stroke: vien, width: 1 }, ticks: { stroke: vien } },
        { stroke: chu, grid: { stroke: vien, width: 1 }, ticks: { stroke: vien }, size: 44, values: (_u: UPlot, v: number[]) => v.map((n) => (Number.isInteger(n) ? String(n) : '')) },
      ],
      series: [
        {},
        ...thuTuVe.map((c) => {
          const hv = taoHoaVan(mauCss(c.mau), c.hoaVan, nen);
          return { label: c.nhan, paths: thanh, points: { show: false }, stroke: mauCss(c.mau), width: 1, fill: (uu: UPlot) => uu.ctx.createPattern(hv, 'repeat') ?? mauCss(c.mau) };
        }),
      ],
      hooks: {
        draw: [(uu: UPlot) => {
          const n = o.nguong?.();
          if (!n || n.so <= 0 || !d) return;
          const y = n.so * (DO_DAI_BUOC[d.buoc] / 3_600_000);
          const py = uu.valToPos(y, 'y', true);
          if (py < uu.bbox.top) return;
          const g = uu.ctx;
          g.save(); g.strokeStyle = mauCss('var(--do)'); g.setLineDash([6, 4]); g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(uu.bbox.left, py); g.lineTo(uu.bbox.left + uu.bbox.width, py); g.stroke();
          g.fillStyle = mauCss('var(--do)'); g.font = '11px system-ui, sans-serif'; g.textAlign = 'right';
          g.fillText(`${n.nhan} ${Number.isInteger(y) ? y : y.toFixed(1)} / ${d.buoc === '5p' ? '5 phút' : d.buoc === 'gio' ? 'giờ' : 'ngày'}`, uu.bbox.left + uu.bbox.width - 4, py - 4);
          g.restore();
        }],
        setCursor: [(uu: UPlot) => {
          const i = uu.cursor.idx;
          if (i == null || !d || uu.cursor.left == null || uu.cursor.left < 0) { tip.hidden = true; return; }
          const dong = o.chuoi.map((c) => tao('div', {}, `${c.kyHieu} ${c.nhan}: `, tao('strong', { textContent: String(d!.so[c.khoa][i] ?? 0) }), hien.has(c.khoa) ? '' : ' (ẩn)'));
          const tong = o.chuoi.reduce((t, c) => t + (d!.so[c.khoa][i] ?? 0), 0);
          tip.replaceChildren(tao('div', { lop: 'tam', textContent: `${gioVn(d.moc[i])} (${d.buoc === '5p' ? '5 phút' : d.buoc === 'gio' ? '1 giờ' : '1 ngày'})` }), ...dong, tao('div', {}, 'Tổng: ', tao('strong', { textContent: String(tong) })));
          tip.hidden = false;
          const trai = uu.cursor.left + 14;
          tip.style.left = `${Math.min(trai, uu.over.clientWidth - 170)}px`;
          tip.style.top = `${Math.max(0, (uu.cursor.top ?? 0) - 10)}px`;
        }],
        setScale: [(uu: UPlot, k: string) => {
          if (k !== 'x' || !d) return;
          const dau = d.moc[0]; const cuoi = d.moc[d.moc.length - 1] + DO_DAI_BUOC[d.buoc] / 1000;
          datLai.hidden = !((uu.scales.x.min ?? dau) > dau + 1 || (uu.scales.x.max ?? cuoi) < cuoi - 1);
        }],
      },
    }, duLieuU() as never, nenVe);
    u.over.append(tip);
    u.over.addEventListener('mouseleave', () => { tip.hidden = true; });
    // SEC4: bấm một cột (nhấn - nhả cùng chỗ, không phải kéo thu phóng) -> lọc nhật ký đúng mốc đó.
    let xuong: number | null = null;
    u.over.addEventListener('mousedown', (e) => { xuong = e.clientX; });
    u.over.addEventListener('click', (e) => {
      const keo = xuong !== null && Math.abs(e.clientX - xuong) > 4;
      xuong = null;
      if (keo || !o.khiChonMoc || !u || !d) return;
      const i = u.cursor.idx;
      if (i == null) return;
      const tu = d.moc[i] * 1000;
      o.khiChonMoc(tu, tu + DO_DAI_BUOC[d.buoc]);
    });
    if (o.khiChonMoc) u.over.title = 'Bấm một cột để lọc nhật ký theo mốc đó; kéo ngang để thu phóng';
    quan = new ResizeObserver(() => { if (u) u.setSize({ width: Math.max(280, nenVe.clientWidth), height: 220 }); });
    quan.observe(nenVe);
    requestAnimationFrame(() => goc.classList.add('bd-hien'));
  };

  return {
    el: goc,
    dangTai: () => {
      goc.setAttribute('aria-busy', 'true');
      if (!u) { const x = tao('div', { lop: 'bd-xuong' }); x.setAttribute('aria-hidden', 'true'); trangThai.replaceChildren(x, tao('span', { lop: 'an-doc', textContent: `Đang tải ${o.ten.toLowerCase()}...` })); }
    },
    loi: (tb) => {
      goc.setAttribute('aria-busy', 'false');
      trangThai.replaceChildren(tao('p', { lop: 'loi' }, `Không tải được ${o.ten.toLowerCase()}: ${tb} `, nut('Thử lại', o.thuLai)));
    },
    dat: async (moi) => {
      d = moi;
      veChuGiai();
      try {
        if (!u) { trangThai.replaceChildren(); await dung(); }
        apDuLieu();
        datLai.hidden = true;
      } finally { goc.setAttribute('aria-busy', 'false'); }
    },
    veLai: () => apDuLieu(),
    huy: () => { quan?.disconnect(); u?.destroy(); u = null; },
    xuatPng: async (tieuDe) => {
      if (!u || !d) return null;
      const nguon = u.ctx.canvas;
      const tl = nguon.width / Math.max(1, u.width);
      const dongChu = [tieuDe, o.chuoi.filter((c) => hien.has(c.khoa)).map((c) => `${c.kyHieu} ${c.nhan}`).join('   '),
        `Xuất lúc ${gioVn(Date.now() / 1000)} (giờ VN) - Núi Cấm 3D studio`];
      const dem = Math.round(18 * tl);
      const c = document.createElement('canvas');
      c.width = nguon.width + 2 * dem; c.height = nguon.height + dem * (dongChu.length + 2);
      const g = c.getContext('2d');
      if (!g) return null;
      g.fillStyle = mauCss('var(--nen)'); g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = mauCss('var(--chu)'); g.textBaseline = 'top';
      dongChu.forEach((t, i) => { g.font = `${i === 0 ? '600 ' : ''}${Math.round((i === 0 ? 14 : 12) * tl)}px system-ui, sans-serif`; g.fillText(t, dem, dem * (i + 0.6)); });
      g.drawImage(nguon, dem, dem * (dongChu.length + 1));
      return new Promise((r) => { c.toBlob((b) => r(b), 'image/png'); });
    },
  };
};
