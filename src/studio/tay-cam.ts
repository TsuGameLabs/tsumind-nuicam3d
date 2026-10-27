/** TAY CẦM 2D của phần chọn thành phần (E2b): ô giữa = dời, vòng = xoay quanh tâm các đỉnh chọn (lớp DOM trên canvas). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import * as BD from '../loi/bien-doi-hinh';
import { type Diem } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import type { NguCanh } from './ngu-canh';

export const khoiTayCam = (nc: NguCanh) => {
  // ---- E2b: TAY CẦM 2D của phần chọn thành phần - ô vuông giữa = dời, vòng = xoay quanh tâm các đỉnh chọn. Lớp DOM trên canvas (bộ
  // nghe canvas không nhận sự kiện của nó); xem trước bằng nét trắng (đỏ = sẽ tự cắt), thả = một bước hoàn tác.
  nc.datViTriGizmoTP = () => {
    if (!nc.tamTP) return;
    const s2 = nc.raManHinh(nc.tamTP[0], nc.cao(nc.tamTP[0], nc.tamTP[1]) + 2, nc.tamTP[1]);
    if (!s2) { nc.gizmoTP.style.visibility = 'hidden'; return; }
    const r = nc.khung.getBoundingClientRect();
    nc.gizmoTP.style.visibility = '';
    nc.gizmoTP.style.transform = `translate(${s2[0] - r.left}px, ${s2[1] - r.top}px)`;
  };
  let keoTP: { kieu: 'doi' | 'xoay'; hinh: Diem[]; chiSo: number[]; tam: Diem; tu: Diem } | null = null;
  const ketTP = (k: NonNullable<typeof keoTP>, p: THREE.Vector3): BD.KetQuaTP => {
    if (k.kieu === 'doi') return BD.dichDinh(k.hinh, k.chiSo, nc.lechLuoi(p.x - k.tu[0]), nc.lechLuoi(p.z - k.tu[1]), nc.khepChon());
    let g = Math.atan2(p.z - k.tam[1], p.x - k.tam[0]) - Math.atan2(k.tu[1] - k.tam[1], k.tu[0] - k.tam[0]);
    if (nc.batLuoi) g = Math.round(g / (Math.PI / 12)) * (Math.PI / 12);
    return BD.xoayDinh(k.hinh, k.chiSo, g, nc.khepChon(), k.tam);
  };
  for (const [lop, kieu] of [['.tp-doi', 'doi'], ['.tp-xoay', 'xoay']] as const) {
    const el = nc.gizmoTP.querySelector<HTMLElement>(lop)!;
    el.addEventListener('pointerdown', (e) => {
      const h = nc.hinhChon(); const p = nc.diemDat(e.clientX, e.clientY);
      if (e.button !== 0 || !h || !nc.tamTP || !p) return;
      e.preventDefault(); e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      keoTP = { kieu, hinh: [...h], chiSo: nc.dinhTP(), tam: nc.tamTP, tu: [p.x, p.z] };
    });
    el.addEventListener('pointermove', (e) => {
      const p = keoTP ? nc.diemDat(e.clientX, e.clientY) : null;
      if (!keoTP || !p) return;
      const r = ketTP(keoTP, p);
      nc.huy(nc.nhomVe); nc.nhomVe.add(nc.net(r.hinh ?? keoTP.hinh, r.loi ? '#f43f5e' : '#f8fafc', nc.khepChon(), 2.5));
    });
    const tha = (e: PointerEvent) => {
      const k = keoTP; keoTP = null; nc.huy(nc.nhomVe);
      const p = k ? nc.diemDat(e.clientX, e.clientY) : null;
      if (!k || !p || e.type === 'pointercancel') return;
      const r = ketTP(k, p);
      if (!r.hinh) { nc.bao(`Không ${kieu === 'doi' ? 'dời' : 'xoay'} được: ${r.loi}.`); return; }
      if (JSON.stringify(r.hinh) !== JSON.stringify(k.hinh)) nc.apLenh(TS.thayHinh(nc.ds, nc.chon!.id, r.hinh));
    };
    el.addEventListener('pointerup', tha);
    el.addEventListener('pointercancel', tha);
  }
};
