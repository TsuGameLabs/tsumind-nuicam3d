/**
 * LỚP VÀNH ĐAI 5 KM + XÃ LÂN CẬN cho bản đồ 3D nhúng (kế hoạch R3, 22/10/2026) - nạp TRỄ sau hình đầu tiên (`import()` + `fetch`;
 * `sw.js` giữ bản trong bộ đệm). Chỉ hình, không vật lý:
 *   - địa hình vành (lưới 30 m, ảnh Sentinel-2 20 m) KHOÉT đúng lõi (`daiVanh`), váy che khe khi khác mức chi tiết; mức Thấp lưới thưa x2;
 *   - ranh 7 xã giáp ranh: nét trắng mảnh đứt quãng bám đất (khác ranh xã Núi Cấm luôn đỏ), bỏ đoạn trùng ranh xã;
 *   - tên xã: nhãn DOM chữ TRẮNG viền tối + bóng (`.nhan-lan-can`), ẩn khi ra ngoài khung hoặc bị núi che.
 */
import * as THREE from 'three';
import { caoTai, taoDiaHinh, type DiaHinh } from '../loi/dia-hinh';
import { giaoTiaDiaHinh } from '../loi/tia-dia-hinh';
import { daiVanh, docLanCan, doanRanh, hopLuoi, vanhKhopLoi, type DuLieuLanCan, type MoTaVanh } from '../loi/vanh-dai';
import { dungDiaHinh, napAnhVeTinh } from '../the-gioi/canh';
import type { SuaDat } from '../loi/the-gioi-patch';

export interface VanhDai {
  d: DiaHinh;
  /** Kế hoạch R4: áp lại danh sách sửa địa hình của studio (độ cao GỐC + `ds`) rồi dựng lại lưới vành -> `diaHinh` mới (người gọi thay vào
   * cảnh - nhóm cũ được gỡ + giải phóng, nhóm mới gắn vào CÙNG cha). */
  apSua: (ds: readonly SuaDat[]) => Promise<void>;
  hop: { x0: number; z0: number; x1: number; z1: number };
  cao: (x: number, z: number) => number;
  diaHinh: THREE.Group;
  lanCan: DuLieuLanCan | null;
}

/**
 * Nạp + dựng vành. Không khớp lõi / thiếu tệp -> null (bản đồ lõi vẫn chạy). `suaDat` (R4) = sửa địa hình của gói studio - áp lên lưới
 * vành như lõi (`apSuaDat` nhận lưới bất kỳ): sửa ngoài xã hiện trên vành, mép chung lõi / vành vẫn khớp vì cùng thao tác.
 */
export const napVanhDai = async (loi: DiaHinh, thap: boolean, suaDat: readonly SuaDat[] = []): Promise<VanhDai | null> => {
  const [mt, bin, anh, lc] = await Promise.all([
    fetch('/data/vanh-dai.json').then((r) => (r.ok ? r.json() as Promise<MoTaVanh> : null)),
    fetch('/data/vanh-dai.bin').then((r) => (r.ok ? r.arrayBuffer() : null)),
    napAnhVeTinh('/data/vanh-dai.webp'),
    fetch('/data/lan-can.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  if (!mt || !bin || !vanhKhopLoi(mt, loi)) return null;
  const d = taoDiaHinh(mt, new Int16Array(bin));
  const goc = d.cao.slice();
  const dung = () => dungDiaHinh(d, anh, { vung: daiVanh(mt), buocMin: thap ? 2 : 1, ten: 'vanh-dai' });
  const ap = async (ds: readonly SuaDat[]): Promise<number> => {
    d.cao.set(goc);
    if (!ds.length) return 0;
    const { apSuaDat } = await import('../loi/the-gioi-patch');
    return apSuaDat(d, ds);
  };
  await ap(suaDat).catch(() => d.cao.set(goc));
  const v: VanhDai = {
    d, hop: hopLuoi(mt), cao: (x, z) => caoTai(d, x, z), diaHinh: dung(), lanCan: docLanCan(lc),
    apSua: async () => undefined,
  };
  v.apSua = async (ds) => {
    await ap(ds).catch(() => d.cao.set(goc));
    const cu = v.diaHinh; const cha = cu.parent;
    cu.removeFromParent(); cu.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose?.(); } });
    v.diaHinh = dung(); cha?.add(v.diaHinh);
  };
  return v;
};

/** Khoảng cách từ (x, z) tới đường gấp khúc kín `v` (mét). */
const cachVong = (v: Array<[number, number]>, x: number, z: number): number => {
  let m = Infinity;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) {
    const [ax, az] = v[j]; const [bx, bz] = v[i];
    const dx = bx - ax; const dz = bz - az; const l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return m;
};

/** Ranh xã lân cận: MỘT `LineSegments` nét đứt, bám đất (+4 m), bỏ đoạn cách ranh xã chính < 60 m. */
export const dungRanhLanCan = (lc: DuLieuLanCan, hop: VanhDai['hop'], cao: (x: number, z: number) => number, ranhXa: Array<[number, number]> | null): THREE.LineSegments => {
  const vt: number[] = [];
  const boQua = ranhXa ? (x: number, z: number) => cachVong(ranhXa, x, z) < 60 : undefined;
  for (const xa of lc.xa) for (const da of xa.vong) for (const v of da) {
    const d = doanRanh(v, hop, 60, boQua);
    for (let i = 0; i < d.length; i += 2) vt.push(d[i], cao(d[i], d[i + 1]) + 4, d[i + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  const l = new THREE.LineSegments(g, new THREE.LineDashedMaterial({ color: 0xf8fafc, dashSize: 40, gapSize: 25, transparent: true, opacity: 0.85, fog: true }));
  l.computeLineDistances();
  l.name = 'ranh-lan-can';
  l.renderOrder = 2;
  return l;
};

export interface NhanLanCan { capNhat: () => void; datHien: (b: boolean) => void; huy: () => void }

/** Nhãn tên xã lân cận (DOM): đặt theo phép chiếu, chỉ tính lại khi camera / cỡ khung đổi; bị núi che thì ẩn. */
export const taoNhanLanCan = (lop: HTMLElement, may: THREE.PerspectiveCamera, ve: HTMLCanvasElement, cao: (x: number, z: number) => number, lc: DuLieuLanCan): NhanLanCan => {
  const v = new THREE.Vector3(); const truoc = new THREE.Matrix4(); const ra = { x: 0, y: 0, z: 0 };
  let wTruoc = 0; let hTruoc = 0; let hien = true; let ban = true;
  const ds = lc.xa.map((x) => {
    const el = document.createElement('div');
    el.className = 'nhan-lan-can'; el.textContent = x.ten; el.dataset.osm = String(x.osm);
    lop.append(el);
    return { el, x: x.nhan[0], y: cao(x.nhan[0], x.nhan[1]) + 40, z: x.nhan[1] };
  });
  return {
    datHien: (b) => { hien = b; ban = true; for (const n of ds) n.el.hidden = !b; },
    huy: () => { for (const n of ds) n.el.remove(); },
    capNhat: () => {
      if (!hien) return;
      const w = ve.clientWidth; const h = ve.clientHeight;
      if (!ban && w === wTruoc && h === hTruoc && truoc.equals(may.matrixWorld)) return;
      truoc.copy(may.matrixWorld); wTruoc = w; hTruoc = h; ban = false;
      const o = may.position;
      for (const n of ds) {
        v.set(n.x, n.y, n.z).project(may);
        let tren = v.z < 1 && v.x > -1.05 && v.x < 1.05 && v.y > -1.05 && v.y < 1.05;
        if (tren) {
          // Núi che: tia từ camera tới nhãn chạm đất trước nhãn (> 80 m).
          const dx = n.x - o.x; const dy = n.y - o.y; const dz = n.z - o.z; const l = Math.hypot(dx, dy, dz);
          if (giaoTiaDiaHinh(o.x, o.y, o.z, dx / l, dy / l, dz / l, cao, ra, l) && Math.hypot(ra.x - o.x, ra.y - o.y, ra.z - o.z) < l - 80) tren = false;
        }
        n.el.style.visibility = tren ? 'visible' : 'hidden';
        if (tren) n.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
      }
    },
  };
};
