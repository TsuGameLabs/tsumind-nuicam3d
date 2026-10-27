/** CHỌN KHUNG (đợt 9 Q16): Shift + kéo trên bản đồ ở chế độ Chọn. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import { tao } from './dom';
import type { NguCanh } from './ngu-canh';

export const khoiChonKhung = (nc: NguCanh) => {
  // ---- Đợt 9 Q16 (W4.3): CHỌN KHUNG - Shift + kéo trên bản đồ ở chế độ Chọn.
  let khungChon: { x: number; y: number; el: HTMLDivElement; keo: boolean } | null = null;
  nc.ve.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.shiftKey || nc.cc !== 'chon' || nc.kv?.dangSua() || nc.trungDinh(e.clientX, e.clientY)) return;
    nc.dk.enabled = false;
    const el = tao('div', { lop: 'khung-chon', hidden: true });
    nc.khung.append(el);
    khungChon = { x: e.clientX, y: e.clientY, el, keo: false };
  }, { capture: true });
  nc.ve.domElement.addEventListener('pointermove', (e) => {
    if (!khungChon) return;
    const [x0, y0, x1, y1] = [Math.min(khungChon.x, e.clientX), Math.min(khungChon.y, e.clientY), Math.max(khungChon.x, e.clientX), Math.max(khungChon.y, e.clientY)];
    if (x1 - x0 + y1 - y0 < 8) return;
    khungChon.keo = true;
    const r = nc.khung.getBoundingClientRect();
    Object.assign(khungChon.el.style, { left: `${x0 - r.left}px`, top: `${y0 - r.top}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
    khungChon.el.hidden = false;
  });
  nc.ve.domElement.addEventListener('pointerup', (e) => {
    if (!khungChon) return;
    const k = khungChon; khungChon = null; k.el.remove(); nc.dk.enabled = true;
    if (!k.keo) return;
    const hTP = nc.tpBat() && nc.cheDoTP !== 'mat' ? nc.hinhChon() : null;
    if (hTP) {
      // E2b: khung chọn ĐỈNH (chế độ Đỉnh) / cạnh có điểm giữa trong khung (chế độ Cạnh) - cộng vào phần đang chọn.
      const n = hTP.length; const khep = nc.khepChon();
      const pts = nc.cheDoTP === 'dinh' ? hTP.map(([x, z]) => nc.raManHinh(x, nc.cao(x, z) + 2, z))
        : Array.from({ length: BD.soCanh(n, khep) }, (_, i) => { const [a, b] = [hTP[i], hTP[(i + 1) % n]]; const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return nc.raManHinh(x, nc.cao(x, z) + 2, z); });
      const moi = BD.trongKhung(pts, [k.x, k.y, e.clientX, e.clientY]);
      if (nc.cheDoTP === 'dinh') nc.tpDinh = BD.chiSoHopLe(n, [...nc.tpDinh, ...moi]); else nc.tpCanh = BD.chiSoHopLe(BD.soCanh(n, khep), [...nc.tpCanh, ...moi]);
      nc.veChon(); nc.veBangTrai();
      nc.bao(moi.length ? `Đã chọn thêm ${moi.length} ${nc.cheDoTP === 'dinh' ? 'đỉnh' : 'cạnh'} trong khung.` : `Không có ${nc.cheDoTP === 'dinh' ? 'đỉnh' : 'cạnh'} nào trong khung.`);
      return;
    }
    const ids = CN.chonKhung(nc.ds, (x, z) => nc.raManHinh(x, nc.cao(x, z), z), [k.x, k.y, e.clientX, e.clientY], (t) => CN.laOpTao(t) && !nc.khoaDT.has(t.id) && !nc.anDT.has(t.id));
    const cu = nc.idDangChon();
    nc.chonNhieu([...new Set([...cu, ...ids])]);
    nc.bao(ids.length ? `Đã chọn thêm ${ids.length} đối tượng trong khung.` : 'Không có đối tượng nào trong khung.');
  });
};
