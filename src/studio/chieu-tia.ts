/** CHIẾU, TIA, HIT-TEST: điểm đất dưới con trỏ, ra màn hình, đối tượng trúng tia. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { chieuLenDoan, trongDaGiac, type Diem } from '../loi/kiem-the-gioi';
import { trungHinhVk } from '../loi/vach-ke-mat';
import { tao } from './dom';
import { type Chon, type DuongHien } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiChieuTia = (nc: NguCanh) => {
  // ================================================================ chiếu, tia, hit-test
  const tia = new THREE.Raycaster();
  const chuot = new THREE.Vector2();
  const ndc = (cx: number, cy: number) => { const r = nc.ve.domElement.getBoundingClientRect(); chuot.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); return chuot; };
  const diemDat = (cx: number, cy: number): THREE.Vector3 | null => { tia.setFromCamera(ndc(cx, cy), nc.may); return tia.intersectObjects(nc.vanhStudio ? [nc.diaHinh, nc.vanhStudio.diaHinh] : [nc.diaHinh], true)[0]?.point ?? null; };
  const raManHinh = (x: number, y: number, z: number): [number, number] | null => {
    const v = new THREE.Vector3(x, y, z).project(nc.may);
    if (v.z > 1) return null;
    const r = nc.ve.domElement.getBoundingClientRect();
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
  };
  const gan = (cx: number, cy: number, x: number, z: number, px = 10) => { const s = raManHinh(x, nc.cao(x, z) + 2, z); return s ? Math.hypot(s[0] - cx, s[1] - cy) <= px : false; };
  const kcManHinhDoan = (cx: number, cy: number, a: Diem, b: Diem): number => {
    const sa = raManHinh(a[0], nc.cao(a[0], a[1]), a[1]); const sb = raManHinh(b[0], nc.cao(b[0], b[1]), b[1]);
    return sa && sb ? chieuLenDoan([cx, cy], sa, sb).kc : Infinity;
  };
  const trungDinh = (cx: number, cy: number): { kieu: 'dinh' | 'giua'; i: number } | null => {
    const h = nc.hinhChon();
    if (!h) return null;
    for (let i = 0; i < h.length; i += 1) if (gan(cx, cy, h[i][0], h[i][1], 9)) return { kieu: 'dinh', i };
    const khep = nc.khepChon();
    for (let i = 0; i < h.length - (khep ? 0 : 1); i += 1) { const a = h[i]; const b = h[(i + 1) % h.length]; if (gan(cx, cy, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 7)) return { kieu: 'giua', i }; }
    return null;
  };
  const trungGhim = (cx: number, cy: number): string | null => {
    let tot: string | null = null; let kc = 12;
    for (const [k, p] of nc.ghimViTri) { if (nc.ghimGom.has(k)) continue; const s = raManHinh(p.x, p.y, p.z); if (!s) continue; const l = Math.hypot(s[0] - cx, s[1] - cy); if (l < kc) { kc = l; tot = k; } }
    return tot;
  };
  /** Đối tượng dưới con trỏ, ưu tiên như iD: ghim > mô hình > đường mới > nhà mới > nhà sinh > vùng > đường sinh > nét địa hình. */
  // Đợt 9 Q16 (W4.4 lớp): khóa CẢ LỚP - đối tượng thuộc lớp đó không chọn được trên bản đồ.
  const khoaLop = new Set<string>();
  const lopCua = (c: NonNullable<Chon>): string => { if (c.kieu === 'duong-sinh') return 'duong'; if (c.kieu === 'nha-sinh') return 'nha'; const t = nc.opCua(c.id); return !t ? '' : t.loai === 'them-duong' ? 'duong' : t.loai === 'them-nha' || t.loai === 'cong-trinh-ts' || t.loai === 'nen-mong' ? 'nha' : t.loai === 'vung' || t.loai === 'mat-bang' || t.loai === 'co-rai' ? 'vung' : t.loai === 'cau-thang' ? 'haTang' : t.loai === 'vach-ke' ? 'duong' : t.loai === 'them' ? 'moHinh' : t.loai === 'ha-tang' || t.loai === 'hu-hong' ? 'haTang' : ''; };
  const nhat = (cx: number, cy: number, p: THREE.Vector3 | null): Chon => { const c0 = nhat0(cx, cy, p); return c0 && (nc.khoaDT.has(c0.id) || khoaLop.has(lopCua(c0))) ? null : c0; };
  const nhat0 = (cx: number, cy: number, p: THREE.Vector3 | null): Chon => {
    const g = trungGhim(cx, cy);
    if (g) return g.startsWith('npc:') ? { kieu: 'npc', id: g.slice(4) } : { kieu: g.startsWith('dd:') ? 'dia-danh' : 'don-vi', id: g.slice(3) };
    tia.setFromCamera(ndc(cx, cy), nc.may);
    if (nc.lop.moHinh) { const m = tia.intersectObjects(nc.nhomThem.children, true)[0]; if (m) { const ids = m.object.userData.idsInst as string[] | undefined; const id = ids && m.instanceId !== undefined ? ids[m.instanceId] : m.object.userData.idThem as string; if (id) return { kieu: 'tao', id }; } }
    // ST10: điểm đánh dấu bản thể sinh từ mã (chỉ khi đã bật loại ở bảng Lớp).
    { const b = nc.banThe.trung(tia); if (b) return { kieu: 'ban-the', id: b }; }
    if (!p) return null;
    // ST4: vạch kẻ (trên mặt đường / bãi xe) trước đường và mặt bằng - gần nét điểm vẽ (9 px) hoặc trúng hình vạch.
    if (nc.lop.duong) {
      for (const t of [...nc.ds].reverse()) {
        if (t.loai !== 'vach-ke') continue;
        const v = t.kieu === 'dao' ? [...t.diem, t.diem[0]] : t.diem;
        for (let i = 1; i < v.length; i += 1) if (kcManHinhDoan(cx, cy, v[i - 1], v[i]) < 9) return { kieu: 'tao', id: t.id };
        if (trungHinhVk(t, p.x, p.z)) return { kieu: 'tao', id: t.id };
      }
    }
    let duongTot: DuongHien | null = null;
    if (nc.lop.duong) {
      let kc = 9;
      for (const x of nc.duongHien) for (let i = 1; i < x.d.diem.length; i += 1) { const l = kcManHinhDoan(cx, cy, x.d.diem[i - 1], x.d.diem[i]); if (l < kc || (x.moi && l <= kc + 1)) { kc = l; duongTot = x; } }
      if (duongTot?.moi) return { kieu: 'tao', id: duongTot.id };
    }
    if (nc.lop.nha) for (const [id, v] of [...nc.vienCtts].reverse()) if (trongDaGiac(p.x, p.z, v)) return { kieu: 'tao', id };
    // ST5: cầu thang (trong nửa bề rộng quanh tuyến) và nền móng (trong đa giác) đứng trên nhà sinh / vùng.
    if (nc.lop.haTang) {
      for (const t of [...nc.ds].reverse()) {
        if (t.loai !== 'cau-thang') continue;
        for (let i = 1; i < t.diem.length; i += 1) { const [a, b] = [t.diem[i - 1], t.diem[i]]; if (chieuLenDoan([p.x, p.z], a, b).kc <= t.rong / 2 + 0.3) return { kieu: 'tao', id: t.id }; }
      }
    }
    if (nc.lop.nha) { const m = [...nc.ds].reverse().find((t) => t.loai === 'nen-mong' && trongDaGiac(p.x, p.z, t.vong)); if (m) return { kieu: 'tao', id: m.id }; }
    const nhaMoiTai = nc.lop.nha ? nc.nhaHien.find((x) => x.moi && trongDaGiac(p.x, p.z, x.n.vong)) : undefined;
    if (nhaMoiTai) return { kieu: 'tao', id: nhaMoiTai.id };
    const ct = nc.lop.congTrinh ? nc.kv?.trung(p.x, p.z) : null;
    if (ct) return { kieu: 'cong-trinh', id: ct };
    if (nc.lop.nha) {
      const n = nc.nhaHien.find((x) => trongDaGiac(p.x, p.z, x.n.vong));
      if (n) return { kieu: n.moi ? 'tao' : 'nha-sinh', id: n.id };
    }
    if (nc.lop.vung) { const m = [...nc.ds].reverse().find((t) => t.loai === 'mat-bang' && trongDaGiac(p.x, p.z, t.vong)); if (m) return { kieu: 'tao', id: m.id }; }
    if (nc.lop.vung) { const v = [...nc.ds].reverse().find((t) => t.loai === 'vung' && trongDaGiac(p.x, p.z, t.vong)); if (v) return { kieu: 'tao', id: v.id }; }
    { const b = [...nc.ds].reverse().find((t) => t.loai === 'bien-bao' && Math.hypot(t.x - p.x, t.z - p.z) < 2.5); if (b) return { kieu: 'tao', id: b.id }; }
    if (nc.lop.haTang) {
      const hh = [...nc.ds].reverse().find((t) => t.loai === 'hu-hong' && Math.hypot(t.x - p.x, t.z - p.z) < Math.max(1.5, t.r + 0.5));
      if (hh) return { kieu: 'tao', id: hh.id };
      let tot: string | null = null; let kc = 9;
      for (const t of nc.ds) if (t.loai === 'ha-tang') for (let i = 1; i < t.diem.length; i += 1) { const l = kcManHinhDoan(cx, cy, t.diem[i - 1], t.diem[i]); if (l < kc) { kc = l; tot = t.id; } }
      if (tot) return { kieu: 'tao', id: tot };
    }
    if (duongTot) return { kieu: 'duong-sinh', id: duongTot.id };
    if (nc.lop.net) { const n = nc.ds.find((t) => t.loai === 'do-cao' && Math.hypot(t.x - p.x, t.z - p.z) < t.banKinh * 0.25); if (n) return { kieu: 'tao', id: n.id }; }
    // ST5: nét cỏ rải - chỉ khi không trúng gì khác (thảm cỏ phủ rộng, không chặn chọn vật bên trên).
    if (nc.lop.vung) {
      for (const t of [...nc.ds].reverse()) {
        if (t.loai !== 'co-rai') continue;
        for (let i = 0; i < t.diem.length; i += 1) { const a = t.diem[Math.max(0, i - 1)]; const b = t.diem[i]; if (chieuLenDoan([p.x, p.z], a, b).kc <= t.banKinh) return { kieu: 'tao', id: t.id }; }
      }
    }
    if (nc.lop.nuoc) { const h = nc.dlHo.ho.find((x) => trongDaGiac(p.x, p.z, x.vong)); if (h) return { kieu: 'ho', id: `ho:${h.osm}` }; }
    return null;
  };
  return { tia, ndc, diemDat, raManHinh, gan, kcManHinhDoan, trungDinh, trungGhim, khoaLop, nhat };
};
