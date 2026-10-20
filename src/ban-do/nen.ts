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

export interface DuLieuNen { d: DiaHinh; cao: (x: number, z: number) => number; anh: THREE.Texture | null; nen: NenPhu; gocUtm: { e: number; n: number } }

export const napNen = async (): Promise<DuLieuNen> => {
  const [mt, bin, anh, ranh, duong, nha] = await Promise.all([
    fetch('/data/dia-hinh.json').then((r) => r.json() as Promise<MoTaDiaHinh>),
    fetch('/data/dia-hinh.bin').then((r) => r.arrayBuffer()),
    napAnhVeTinh('/data/ve-tinh.webp'),
    fetch('/data/ranh-gioi.json').then((r) => r.json() as Promise<{ vong: Diem[][] }>).catch(() => null),
    fetch('/data/duong.json').then((r) => r.json() as Promise<{ duong: Array<{ diem: Diem[]; rong: number }> }>).catch(() => ({ duong: [] })),
    fetch('/data/nha.json').then((r) => r.json() as Promise<{ nha: Array<{ vong: Diem[] }> }>).catch(() => ({ nha: [] })),
  ]);
  const d = taoDiaHinh(mt, new Int16Array(bin));
  return { d, cao: (x, z) => caoTai(d, x, z), anh, gocUtm: mt.gocUtm, nen: { ranhXa: ranh?.vong[0] ?? null, duong: duong.duong, nha: nha.nha } };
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

export const taoNhanAp = (lop: HTMLElement, may: THREE.PerspectiveCamera, ve: HTMLCanvasElement, cao: (x: number, z: number) => number, bam: (ma: MaAp) => void): NhanAp => {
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
        const ten = document.createElement('span'); ten.textContent = `Ấp ${a.ten}`;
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
