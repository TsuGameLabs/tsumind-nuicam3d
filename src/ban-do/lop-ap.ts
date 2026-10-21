/**
 * LỚP RANH GIỚI ẤP trên địa hình (kế hoạch M, 20/10/2026) - dùng chung cho trang nhúng `/nhung` và trang studio `/ranh-gioi`.
 *
 * - Tô vùng, đường, nhà được VẼ VÀO ẢNH NỀN của địa hình (canvas ghép trên ảnh vệ tinh): bám đúng mặt đất ở mọi góc
 *   nghiêng, không z-fighting, đổi màu (choropleth) chỉ là vẽ lại canvas - không dựng lại hình học.
 * - Viền là HÌNH HỌC (1 px, sắc ở mọi tầm): viền ấp bám địa hình (nâng 1,5 m), viền ấp đang chọn / đang rê, ranh xã nét đứt, và "rèm" dựng đứng ở 3D (mờ dần lên trên) -
 *   cạnh chung của hai ấp chỉ dựng MỘT lần.
 * Vẽ lại theo SỰ KIỆN (rê / chọn / đổi màu), không theo khung hình.
 */
import * as THREE from 'three';
import type { DiaHinh } from '../loi/dia-hinh';
import { DANH_MUC_AP, thongTinAp, type BanRanhAp, type Diem, type MaAp } from '../loi/ranh-ap';

/**
 * Dữ liệu nền vẽ vào ảnh. `vung` / `tuyen` / `diem` / `khoi` (21/10/2026) đến từ GÓI THẾ GIỚI đã xuất bản ở World Editor
 * (`src/loi/nen-nhung.ts`) - sửa ở studio thì web nhúng thấy theo.
 */
export interface NenPhu {
  ranhXa: Diem[] | null;
  duong: Array<{ diem: Diem[]; rong: number }>;
  nha: Array<{ vong: Diem[] }>;
  vung?: Array<{ kieu: string; vong: Diem[]; lo?: Diem[][] }>;
  tuyen?: Array<{ kieu: string; diem: Diem[]; rong: number }>;
  diem?: Diem[];
  khoi?: Array<{ x: number; z: number; rong: number; sau: number; huong: number }>;
}
const MAU_VUNG: Record<string, [string, number]> = {
  'ruong-lua': ['#9bc25a', 0.3], 'vuon-cay': ['#4f8f3a', 0.35], 'khu-dan-cu': ['#e2c29f', 0.35], 'bai-do': ['#9ca3af', 0.45],
  'hang-rao': ['#8d6e63', 0.2], 'khu-cam': ['#ef4444', 0.25], 'mat-nuoc': ['#3b82c4', 0.85],
};
const NUOC = new Set(['song', 'muong', 'ranh']);
/**
 * `vienAp` = viền ranh giới giữa các ấp (đường + rèm 3D), `nenAp` = màu nền từng ấp vẽ vào ảnh (kế hoạch P1.2, 21/10/2026). `ranhAp`
 * (cũ) = cả hai. Viền ấp đang CHỌN / đang RÊ luôn hiện (là phản hồi thao tác, không phải lớp).
 */
export interface HienLop { ranhAp: boolean; vienAp: boolean; nenAp: boolean; ranhXa: boolean; duong: boolean; nha: boolean }

export interface LopAp {
  /** Ảnh nền đã ghép - gán cho địa hình (`dungDiaHinh(d, lop.anh)`). */
  anh: THREE.CanvasTexture;
  /** Viền + rèm - thêm vào cảnh. */
  nhom: THREE.Group;
  datBan: (b: BanRanhAp) => void;
  datMau: (mau: Partial<Record<MaAp, string>> | null) => void;
  datChon: (ma: MaAp | null) => void;
  datRe: (ma: MaAp | null) => void;
  datHien: (h: Partial<HienLop>) => void;
  datCheDo: (cd: '2d' | '3d') => void;
  /** Tông nền: 'sang' = ảnh vệ tinh nguyên, 'xam' = trộn xám (dễ đọc màu số liệu). */
  datTong: (t: 'sang' | 'xam') => void;
  /** Thay dữ liệu nền (gói thế giới mới / địa hình sửa): vẽ lại ảnh + dựng lại mọi đường bám đất theo độ cao MỚI. */
  datNen: (n: NenPhu) => void;
}

const RONG_ANH = 2560;
const DO_CAO_REM = 45;

export const taoLopAp = (d: DiaHinh, anhVt: THREE.Texture | null, nen0: NenPhu, cao: (x: number, z: number) => number): LopAp => {
  let nen = nen0;
  const rong = (d.cot - 1) * d.buoc; const dai = (d.hang - 1) * d.buoc;
  const W = RONG_ANH; const H = Math.round((W * dai) / rong);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 16;
  const k = W / rong;
  const sx = (x: number) => (x - d.x0) * k; const sz = (z: number) => (z - d.z0) * k;

  let ban: BanRanhAp | null = null;
  let mauSoLieu: Partial<Record<MaAp, string>> | null = null;
  let chon: MaAp | null = null; let re: MaAp | null = null;
  const hien: HienLop = { ranhAp: true, vienAp: true, nenAp: true, ranhXa: true, duong: true, nha: false };
  let tong: 'sang' | 'xam' = 'sang';
  let cheDo: '2d' | '3d' = '3d';

  const duongVong = (v: readonly Diem[]) => { g.moveTo(sx(v[0][0]), sz(v[0][1])); for (let i = 1; i < v.length; i += 1) g.lineTo(sx(v[i][0]), sz(v[i][1])); g.closePath(); };
  const veLai = () => {
    g.globalAlpha = 1;
    g.fillStyle = '#8a9a7b'; g.fillRect(0, 0, W, H);
    const img = anhVt?.image as CanvasImageSource | undefined;
    if (img) g.drawImage(img, 0, 0, W, H);
    if (tong === 'xam' || mauSoLieu) { g.fillStyle = 'rgba(226,232,240,0.45)'; g.fillRect(0, 0, W, H); }
    for (const v of nen.vung ?? []) {
      const [m, a] = MAU_VUNG[v.kieu] ?? ['#94a3b8', 0.25];
      if (v.vong.length < 3) continue;
      g.globalAlpha = a; g.fillStyle = m; g.beginPath(); duongVong(v.vong); for (const l of v.lo ?? []) if (l.length >= 3) duongVong(l); g.fill('evenodd');
      if (v.kieu === 'hang-rao' || v.kieu === 'khu-cam') { g.globalAlpha = 0.9; g.strokeStyle = m; g.lineWidth = 1.5; g.stroke(); }
    }
    g.globalAlpha = 1;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const t of nen.tuyen ?? []) {
      if (t.diem.length < 2) continue;
      g.strokeStyle = NUOC.has(t.kieu) ? '#3b82c4' : t.kieu === 'day-dien' ? 'rgba(250,204,21,0.8)' : 'rgba(229,231,235,0.85)';
      g.lineWidth = Math.max(1, t.rong * k);
      g.beginPath(); g.moveTo(sx(t.diem[0][0]), sz(t.diem[0][1])); for (let i = 1; i < t.diem.length; i += 1) g.lineTo(sx(t.diem[i][0]), sz(t.diem[i][1])); g.stroke();
    }
    if (hien.nha) {
      g.fillStyle = '#d6c7b8'; for (const n of nen.nha) { g.beginPath(); duongVong(n.vong); g.fill(); }
      // Công trình tham số: khối mặt bằng xoay theo hướng; mô hình đặt thêm: chấm nhỏ.
      g.fillStyle = '#c4b5a5';
      for (const b of nen.khoi ?? []) {
        g.save(); g.translate(sx(b.x), sz(b.z)); g.rotate(-b.huong); g.fillRect((-b.rong / 2) * k, (-b.sau / 2) * k, Math.max(2, b.rong * k), Math.max(2, b.sau * k)); g.restore();
      }
      g.fillStyle = '#334155'; for (const [x, z] of nen.diem ?? []) g.fillRect(sx(x) - 1.5, sz(z) - 1.5, 3, 3);
    }
    if (hien.duong) {
      g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,0.75)';
      for (const r of nen.duong) { if (r.diem.length < 2) continue; g.lineWidth = Math.max(1, r.rong * k); g.beginPath(); g.moveTo(sx(r.diem[0][0]), sz(r.diem[0][1])); for (let i = 1; i < r.diem.length; i += 1) g.lineTo(sx(r.diem[i][0]), sz(r.diem[i][1])); g.stroke(); }
    }
    if (ban && hien.nenAp) {
      for (const a of ban.ap) {
        const so = mauSoLieu?.[a.ma];
        const mau = so ?? (mauSoLieu ? '#cbd5e1' : thongTinAp(a.ma).mau);
        g.fillStyle = mau;
        g.globalAlpha = mauSoLieu ? (a.ma === chon ? 0.85 : 0.68) : a.ma === chon ? 0.5 : a.ma === re ? 0.4 : 0.26;
        g.beginPath(); for (const dg of a.hinh) for (const v of dg) duongVong(v);
        g.fill('evenodd');
      }
      g.globalAlpha = 1;
    }
    // Viền ấp / ranh xã KHÔNG vẽ vào ảnh nền (2560 px cho 17,7 km = 6,9 m mỗi điểm ảnh: nét 4 px rộng 27 m, nhòe khi phóng gần) -
    // chúng là đường HÌNH HỌC 1 px bên dưới, sắc ở mọi tầm.
    tx.needsUpdate = true;
  };

  // ---- Hình học: viền bám địa hình + rèm. Cạnh chung dựng một lần (khóa = hai đầu làm tròn 0,1 m, không phân biệt chiều).
  const nhom = new THREE.Group(); nhom.name = 'lop-ap';
  // T1 (22/10/2026, người dùng): viền ẤP đỏ mờ NÉT ĐỨT (trắng khó thấy trên nền sáng); ranh XÃ đỏ ĐẶC, đậm - phân biệt hai cấp.
  const vlVien = new THREE.LineDashedMaterial({ color: 0xdc2626, transparent: true, opacity: 0.6, dashSize: 25, gapSize: 15 });
  const vlChon = new THREE.LineBasicMaterial({ color: 0xfacc15 });
  const vlRe = new THREE.LineBasicMaterial({ color: 0xfde68a });
  const vlXa = new THREE.LineBasicMaterial({ color: 0xdc2626 });
  const vlRem = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  let vienRe: THREE.LineSegments | null = null;
  // Ranh xã: nét đứt đỏ bám địa hình (dựng lại khi địa hình đổi - `datNen`).
  let vienXa: THREE.LineSegments | null = null;
  const dungXa = () => {
    if (vienXa) { nhom.remove(vienXa); vienXa.geometry.dispose(); vienXa = null; }
    if (!nen.ranhXa) return;
    const v = nen.ranhXa;
    const doan = chiaNhoSom(v.map((p, i) => [p, v[(i + 1) % v.length]] as [Diem, Diem]), 3);
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(doan, 3));
    vienXa = new THREE.LineSegments(h, vlXa); vienXa.renderOrder = 4; vienXa.visible = hien.ranhXa; nhom.add(vienXa);
  };
  dungXa();
  let vien: THREE.LineSegments | null = null; let rem: THREE.Mesh | null = null; let vienChon: THREE.LineSegments | null = null; let remChon: THREE.Mesh | null = null;
  const huy = (o: THREE.Object3D | null) => { if (o) { nhom.remove(o); (o as THREE.Mesh).geometry.dispose(); } };

  /** Các đoạn đã chia nhỏ ~20 m của danh sách cạnh -> [x, y, z] bám đất. */
  const chiaNho = (canh: Array<[Diem, Diem]>, nang: number): number[] => chiaNhoSom(canh, nang);
  function chiaNhoSom(canh: Array<[Diem, Diem]>, nang: number): number[] {
    const ra: number[] = [];
    for (const [a, b] of canh) {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20));
      for (let i = 0; i < n; i += 1) {
        const x0 = a[0] + ((b[0] - a[0]) * i) / n; const z0 = a[1] + ((b[1] - a[1]) * i) / n;
        const x1 = a[0] + ((b[0] - a[0]) * (i + 1)) / n; const z1 = a[1] + ((b[1] - a[1]) * (i + 1)) / n;
        ra.push(x0, cao(x0, z0) + nang, z0, x1, cao(x1, z1) + nang, z1);
      }
    }
    return ra;
  }
  const dungRem = (doan: number[], mau: THREE.Color, h: number, alpha: number): THREE.Mesh => {
    const n = doan.length / 6;
    const pos = new Float32Array(n * 12); const col = new Float32Array(n * 16); const idx = new Uint32Array(n * 6);
    for (let i = 0; i < n; i += 1) {
      const [x0, y0, z0, x1, y1, z1] = [doan[i * 6], doan[i * 6 + 1], doan[i * 6 + 2], doan[i * 6 + 3], doan[i * 6 + 4], doan[i * 6 + 5]];
      pos.set([x0, y0, z0, x1, y1, z1, x1, y1 + h, z1, x0, y0 + h, z0], i * 12);
      for (let j = 0; j < 4; j += 1) col.set([mau.r, mau.g, mau.b, j < 2 ? alpha : 0], i * 16 + j * 4);
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    }
    const hinh = new THREE.BufferGeometry();
    hinh.setAttribute('position', new THREE.BufferAttribute(pos, 3)); hinh.setAttribute('color', new THREE.BufferAttribute(col, 4)); hinh.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(hinh, vlRem); m.renderOrder = 2; return m;
  };
  const canhCua = (ma: MaAp | null): Array<[Diem, Diem]> => {
    const ra: Array<[Diem, Diem]> = []; const daCo = new Set<string>();
    for (const a of ban?.ap ?? []) {
      if (ma && a.ma !== ma) continue;
      for (const dg of a.hinh) for (const v of dg) for (let i = 0; i < v.length; i += 1) {
        const p = v[i]; const q = v[(i + 1) % v.length];
        const k1 = `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`; const k2 = `${Math.round(q[0] * 10)},${Math.round(q[1] * 10)}`;
        const kh = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
        if (daCo.has(kh)) continue;
        daCo.add(kh); ra.push([p, q]);
      }
    }
    return ra;
  };
  const dungHinh = () => {
    huy(vien); huy(rem); vien = null; rem = null;
    if (!ban) return;
    const doan = chiaNho(canhCua(null), 1.5);
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(doan, 3));
    vien = new THREE.LineSegments(h, vlVien); vien.computeLineDistances(); vien.renderOrder = 3; nhom.add(vien);
    rem = dungRem(doan, new THREE.Color('#dc2626'), DO_CAO_REM * 0.5, 0.22); nhom.add(rem);
    dungChon();
  };
  const dungChon = () => {
    huy(vienChon); huy(remChon); vienChon = null; remChon = null;
    if (!ban || !chon) { apHien(); return; }
    const doan = chiaNho(canhCua(chon), 2.5);
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(doan, 3));
    vienChon = new THREE.LineSegments(h, vlChon); vienChon.renderOrder = 4; nhom.add(vienChon);
    remChon = dungRem(doan, new THREE.Color(mauSoLieu?.[chon] ?? thongTinAp(chon).mau), DO_CAO_REM, 0.6); nhom.add(remChon);
    apHien();
  };
  const dungRe = () => {
    huy(vienRe); vienRe = null;
    if (!ban || !re || re === chon) return;
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(chiaNho(canhCua(re), 2), 3));
    vienRe = new THREE.LineSegments(h, vlRe); vienRe.renderOrder = 4; nhom.add(vienRe);
  };
  const apHien = () => {
    if (vienXa) vienXa.visible = hien.ranhXa;
    if (vien) vien.visible = hien.vienAp;
    if (rem) rem.visible = hien.vienAp && cheDo === '3d';
    if (remChon) remChon.visible = cheDo === '3d';
  };

  veLai();
  return {
    anh: tx, nhom,
    datBan: (b) => { ban = b; if (chon && !b.ap.some((a) => a.ma === chon)) chon = null; dungHinh(); veLai(); },
    datMau: (m) => { mauSoLieu = m && Object.keys(m).length ? m : null; veLai(); dungChon(); },
    datChon: (ma) => { if (ma === chon) return; chon = ma; veLai(); dungChon(); dungRe(); },
    datRe: (ma) => { if (ma === re) return; re = ma; veLai(); dungRe(); },
    datHien: (h) => {
      const { ranhAp, ...r } = h;
      if (ranhAp !== undefined) { r.vienAp ??= ranhAp; r.nenAp ??= ranhAp; }
      Object.assign(hien, r); hien.ranhAp = hien.vienAp || hien.nenAp;
      veLai(); apHien();
    },
    datCheDo: (cd) => { cheDo = cd; apHien(); },
    datTong: (t) => { tong = t; veLai(); },
    datNen: (n) => { nen = n; dungXa(); dungHinh(); dungRe(); veLai(); },
  };
};

/** Danh mục mặc định (cho chú giải khi chưa tô số liệu). */
export const chuGiaiMacDinh = (): Array<{ ma: MaAp; ten: string; mau: string }> => DANH_MUC_AP.map((a) => ({ ma: a.ma, ten: a.ten, mau: a.mau }));
