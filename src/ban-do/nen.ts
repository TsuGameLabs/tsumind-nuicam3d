/**
 * NỀN BẢN ĐỒ dùng chung (kế hoạch M, 20/10/2026): nạp địa hình + ảnh vệ tinh + ranh xã + đường / nhà, dựng cảnh three.js tối giản
 * (không Rapier, không nhân vật, không âm thanh) - cho trang nhúng `/nhung` và trang studio `/ranh-gioi`.
 * Nhãn tên ấp là phần tử DOM đặt theo phép chiếu (sắc chữ, đọc được bằng trình đọc màn hình); vị trí tính lại mỗi khung KHÔNG cấp phát.
 */
import * as THREE from 'three';
import { caoTai, taoDiaHinh, type DiaHinh, type MoTaDiaHinh } from '../loi/dia-hinh';
import { dungCanh, dungDiaHinh, napAnhVeTinh } from '../the-gioi/canh';
import { diemNhan, type BanRanhAp, type Diem, type MaAp } from '../loi/ranh-ap';
import { giaoTiaDiaHinh } from '../loi/tia-dia-hinh';
import type { NenPhu } from './lop-ap';
import type { RanhGioi } from '../loi/ranh-gioi';

export interface TrangThaiTheGioi {
  bam: string | null; soSuaDat: number; boQua: number;
  /** Gói thô đang áp (`data.patch` của `/api/the-gioi`) - lớp thế giới tĩnh 3D (kế hoạch N3) dựng từ đây. */
  patch: unknown;
}
export interface DuLieuNen {
  d: DiaHinh; cao: (x: number, z: number) => number; anh: THREE.Texture | null; nen: NenPhu; gocUtm: { e: number; n: number };
  /** Dữ liệu SINH (OSM trong gói phát hành) + ranh xã đầy đủ - cho lớp thế giới tĩnh 3D (kế hoạch N3). */
  goc: { nha: NhaGoc[]; duong: DuongGoc[]; ranh: RanhGioi | null };
  /** Gói thế giới World Editor đang áp (null = chưa xuất bản / không đọc được - dữ liệu sinh nguyên bản). */
  theGioi: TrangThaiTheGioi;
  /**
   * Hỏi lại `/api/the-gioi` (bỏ qua bộ đệm trình duyệt). Gói ĐỔI -> áp lại lên dữ liệu sinh + độ cao GỐC (`d.cao` đổi tại chỗ), trả
   * nền mới + `doiDat` (có sửa địa hình - người gọi dựng lại lưới đất); không đổi / lỗi mạng -> null.
   */
  kiemTheGioi: () => Promise<{ nen: NenPhu; doiDat: boolean } | null>;
};

export type DuongGoc = { cap: string; rong: number; ten: string | null; diem: Diem[] };
export type NhaGoc = { cao: number; loai: 'nha' | 'chua'; vong: Diem[] };
const docGoi = async (): Promise<{ bam: string | null; patch: unknown } | null> => {
  try {
    const r = await fetch('/api/the-gioi', { cache: 'no-cache', headers: { accept: 'application/json' } });
    if (r.status === 404) return { bam: null, patch: null };
    if (!r.ok) return null;
    const b = await r.json() as { data?: { bam?: string; patch?: unknown } };
    return { bam: b.data?.bam ?? null, patch: b.data?.patch ?? null };
  } catch { return null; }
};

export const napNen = async (): Promise<DuLieuNen> => {
  const [mt, bin, anh, ranh, duong, nha, goi] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    napAnhVeTinh('/data/ve-tinh.webp'),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<RanhGioi>).catch(() => null),
    fetch('/data/duong.json').then((r) => r.json() as Promise<{ duong: DuongGoc[] }>).catch(() => ({ duong: [] as DuongGoc[] })),
    fetch('/data/nha.json').then((r) => r.json() as Promise<{ nha: NhaGoc[] }>).catch(() => ({ nha: [] as NhaGoc[] })),
    docGoi(),
  ]);
  const d = taoDiaHinh(mt, new Int16Array(bin));
  const caoGoc = d.cao.slice();
  const ranhXa = ranh?.vong[0] ?? null;
  const theGioi: TrangThaiTheGioi = { bam: null, soSuaDat: 0, boQua: 0, patch: null };
  /** Áp gói `g` lên dữ liệu SINH (module patch nạp trễ, chỉ khi có gói - giữ gói nhúng nhẹ). Hỏng -> dữ liệu sinh. */
  const ap = async (g: { bam: string | null; patch: unknown } | null): Promise<NenPhu> => {
    d.cao.set(caoGoc);
    theGioi.bam = g?.bam ?? null; theGioi.soSuaDat = 0; theGioi.boQua = 0; theGioi.patch = null;
    if (g?.patch) {
      try {
        const { apGoiLenNen } = await import('../loi/nen-nhung');
        const kq = apGoiLenNen(g.patch, nha.nha, duong.duong, d);
        if (kq) {
          theGioi.soSuaDat = kq.soSuaDat; theGioi.boQua = kq.boQua; theGioi.patch = g.patch;
          return { ranhXa, duong: kq.duong, nha: kq.nha, vung: kq.vung, tuyen: kq.tuyen, diem: kq.diem, khoi: kq.khoi };
        }
      } catch { d.cao.set(caoGoc); }
    }
    theGioi.bam = null;
    return { ranhXa, duong: duong.duong, nha: nha.nha };
  };
  const nen = await ap(goi);
  return {
    d, cao: (x, z) => caoTai(d, x, z), anh, gocUtm: mt.gocUtm, nen, theGioi, goc: { nha: nha.nha, duong: duong.duong, ranh },
    kiemTheGioi: async () => {
      const g = await docGoi();
      if (!g || g.bam === theGioi.bam) return null;
      const datTruoc = theGioi.soSuaDat;
      const moi = await ap(g);
      return { nen: moi, doiDat: datTruoc > 0 || theGioi.soSuaDat > 0 };
    },
  };
};

/** Thay lưới đất (sau khi `d.cao` đổi) - giải phóng hình học cũ. */
export const thayDiaHinh = (canh: THREE.Scene, cu: THREE.Group, d: DiaHinh, anh: THREE.Texture): THREE.Group => {
  canh.remove(cu);
  // Vật liệu riêng mỗi lần dựng - giải phóng; ảnh nền DÙNG CHUNG thì giữ.
  cu.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); });
  const moi = dungDiaHinh(d, anh);
  canh.add(moi);
  return moi;
};

export const dungCanhNen = (d: DiaHinh, anh: THREE.Texture): { canh: THREE.Scene; diaHinh: THREE.Group } => {
  const { canh } = dungCanh();
  canh.fog = new THREE.Fog(new THREE.Color('#bcd6ea'), 12000, 30000);
  canh.background = new THREE.Color('#bcd6ea');
  const diaHinh = dungDiaHinh(d, anh);
  canh.add(diaHinh);
  return { canh, diaHinh };
};

/** Điểm mặt đất dưới con trỏ (tọa độ client) - qua lưới độ cao, không raycast tam giác. */
export const taoBoChiDat = (may: THREE.PerspectiveCamera, ve: HTMLCanvasElement, cao: (x: number, z: number) => number) => {
  const nd = new THREE.Vector2(); const tia = new THREE.Raycaster(); const ra = { x: 0, y: 0, z: 0 };
  return (cx: number, cy: number): { x: number; y: number; z: number } | null => {
    const r = ve.getBoundingClientRect();
    nd.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    tia.setFromCamera(nd, may);
    const o = tia.ray.origin; const h = tia.ray.direction;
    return giaoTiaDiaHinh(o.x, o.y, o.z, h.x, h.y, h.z, cao, ra) ? ra : null;
  };
};

export interface NhanAp { datBan: (b: BanRanhAp) => void; capNhat: () => void; datChon: (ma: MaAp | null) => void; datHien: (b: boolean) => void; datPhu: (f: (ma: MaAp) => string | null) => void }

/** `tenHien` = chữ hiện trên nhãn (mặc định "Ấp <tên>"; bản đồ nhúng - kế hoạch U - dùng tên VIẾT HOA không chữ "Ấp"). */
export const taoNhanAp = (lop: HTMLElement, may: THREE.PerspectiveCamera, ve: HTMLCanvasElement, cao: (x: number, z: number) => number, bam: (ma: MaAp) => void, tenHien: (ten: string) => string = (t) => `Ấp ${t}`): NhanAp => {
  let ds: Array<{ ma: MaAp; x: number; y: number; z: number; el: HTMLButtonElement; phu: HTMLSpanElement }> = [];
  const v = new THREE.Vector3();
  // Chỉ đặt lại vị trí khi camera / cỡ khung đổi - đứng yên thì không đụng DOM, không tạo chuỗi mới.
  const truoc = new THREE.Matrix4(); let wTruoc = 0; let hTruoc = 0; let ban = true;
  let hien = true;
  let phu: (ma: MaAp) => string | null = () => null;
  return {
    datBan: (b) => {
      for (const n of ds) n.el.remove();
      ds = b.ap.map((a) => {
        const [x, z] = diemNhan(a.hinh);
        const el = document.createElement('button');
        el.type = 'button'; el.className = 'nhan-ap'; el.dataset.ma = a.ma;
        const ten = document.createElement('span'); ten.textContent = tenHien(a.ten);
        el.setAttribute('aria-label', `Ấp ${a.ten}`);
        const p = document.createElement('span'); p.className = 'nhan-ap-phu';
        el.append(ten, p);
        el.addEventListener('click', (e) => { e.stopPropagation(); bam(a.ma); });
        lop.append(el);
        return { ma: a.ma, x, y: cao(x, z) + 30, z, el, phu: p };
      });
      ban = true;
      for (const n of ds) { const s = phu(n.ma); n.phu.textContent = s ?? ''; n.phu.hidden = !s; }
    },
    datPhu: (f) => { phu = f; for (const n of ds) { const s = f(n.ma); n.phu.textContent = s ?? ''; n.phu.hidden = !s; } },
    datChon: (ma) => { for (const n of ds) n.el.classList.toggle('chon', n.ma === ma); },
    datHien: (b) => { hien = b; ban = true; for (const n of ds) n.el.hidden = !b; },
    capNhat: () => {
      if (!hien) return;
      const w = ve.clientWidth; const h = ve.clientHeight;
      if (!ban && w === wTruoc && h === hTruoc && truoc.equals(may.matrixWorld)) return;
      truoc.copy(may.matrixWorld); wTruoc = w; hTruoc = h; ban = false;
      for (const n of ds) {
        v.set(n.x, n.y, n.z).project(may);
        const tren = v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1;
        n.el.style.visibility = tren ? 'visible' : 'hidden';
        if (tren) n.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
      }
    },
  };
};
