/**
 * LỚP THẾ GIỚI TĨNH cho 3D nhúng (kế hoạch N3, 21/10/2026 - người dùng: "3D nhúng hiện NGUYÊN VẸN công trình / nhà / cây biên tập
 * viên sửa / thêm ở studio"). Đầu vào = dữ liệu sinh + gói thế giới đã xuất bản + địa danh công khai; đầu ra = một nhóm three.js + hủy.
 *
 * Dựng bằng ĐÚNG các hàm trò chơi và World Editor đang dùng (cùng hình, cùng vị trí - không thể lệch nhau): `apPatch`, `dungNha`,
 * `datCongTrinh` + `dungCongTrinh` (+ `dungHinhSua` cho khuôn viên đã sửa), `dungLopCongTrinhTs`, `lay` / `banSaoMau` (mô hình đặt
 * thêm, >= 40 bản thì InstancedMesh), `dungLopRai`, `dungVung`. Studio KHÔNG chuyển sang mô-đun này: lối vẽ của nó gắn với chọn / tay
 * cầm / trạng thái duyệt từng đối tượng; mô-đun này chỉ ghép các hàm dựng dùng chung ấy theo đúng thứ tự trò chơi làm.
 *
 * Có: nhà OSM + nhà vẽ (cao theo sửa), 9 mẫu công trình công cộng, công trình tham số, mô hình đặt thêm (trừ phương tiện / người /
 * vật chạy theo tuyến), rải cây / đá, nhà mẫu khu dân cư + vườn cây + hàng rào của vùng studio. KHÔNG: xe, người, NPC, cây rừng và
 * nhà ven đường TỰ SINH từ ảnh vệ tinh (không do biên tập viên đặt).
 */
import * as THREE from 'three';
import { caoTai, docTai, type DiaHinh } from '../loi/dia-hinh';
import { apPatch, diTruPatch } from '../loi/the-gioi-patch';
import { chuanBiDuong, taoChiMucDuong } from '../loi/mat-duong';
import { datCongTrinh, trongKhuonVien, type MauCongTrinh } from '../loi/cong-trinh';
import { tuMayChu } from '../loi/dia-danh-may-chu';
import { trongXa, type RanhGioi } from '../loi/ranh-gioi';
import { laMoHinhTinh, VUNG_TINH } from '../loi/nen-nhung';
import { trongDaGiac } from '../loi/kiem-the-gioi';
import type { Poi } from '../loi/poi';
import { dungNha, type Duong, type Nha } from '../the-gioi/duong-nha';
import { dungCongTrinh } from '../the-gioi/cong-trinh';
import { gopPhan, napPhan, type PhanMoHinh } from '../the-gioi/mo-hinh';
import { banSaoMau, datNgoai, khoiTao, lay, tiLeNgoai } from '../tai-nguyen/quan-ly';

export interface DauVaoTheGioiTinh {
  ve: THREE.WebGLRenderer;
  /** Lưới độ cao ĐÃ áp bút địa hình của gói. */
  d: DiaHinh;
  gocUtm: { e: number; n: number };
  ranh: RanhGioi | null;
  nhaGoc: readonly Nha[];
  duongGoc: readonly Duong[];
  /** `data.patch` của `/api/the-gioi` (null = chưa xuất bản -> chỉ dữ liệu sinh + công trình). */
  patch: unknown;
}
export interface DemTheGioiTinh { nha: number; congTrinh: number; congTrinhTs: number; moHinh: number; rai: number; vung: number }
export interface TheGioiTinh { nhom: THREE.Group; dem: DemTheGioiTinh; huy: () => void }

const layJson = async <T>(url: string): Promise<T | null> => {
  try { const r = await fetch(url, { headers: { accept: 'application/json' } }); return r.ok ? ((await r.json()) as T) : null; } catch { return null; }
};
const NGUONG_INST = 40;

export const dungTheGioiTinh = async (v: DauVaoTheGioiTinh): Promise<TheGioiTinh> => {
  const nhom = new THREE.Group();
  nhom.name = 'the-gioi-tinh';
  const dem: DemTheGioiTinh = { nha: 0, congTrinh: 0, congTrinhTs: 0, moHinh: 0, rai: 0, vung: 0 };
  const cao = (x: number, z: number) => caoTai(v.d, x, z);
  const xa = (x: number, z: number) => (v.ranh ? trongXa(v.ranh, x, z) : true);
  const g = v.patch ? diTruPatch(v.patch) : null;
  const tg = g ? apPatch(g.patch, v.nhaGoc as Nha[], v.duongGoc as Duong[]) : null;
  const dsNha = tg?.nha ?? (v.nhaGoc as Nha[]);
  const duong = chuanBiDuong(tg?.duong ?? (v.duongGoc as Duong[]), new Set());
  const matDuong = taoChiMucDuong(duong);

  // Bộ nạp mô hình (Meshopt) + địa danh công khai (vị trí 9 mẫu công trình) + thư viện tài nguyên (khi gói có mã `tn-`) song song.
  const canTn = Boolean(tg?.them.some((t) => t.mo.startsWith('tn-')) || tg?.rai.some((r) => r.mau.some((m) => m.startsWith('tn-'))));
  const [, mayChu, poiTam, tn] = await Promise.all([
    khoiTao(v.ve),
    layJson<unknown>('/api/ban-do-3d/public?kem=don-vi'),
    layJson<{ diem: Poi[] }>('/data/poi.json'),
    canTn ? layJson<{ data?: Array<{ ma: string; tep: string; tiLe?: number; nhom?: string }> }>('/api/tai-nguyen') : Promise.resolve(null),
  ]);
  const dsTn = Array.isArray(tn?.data) ? tn.data : [];
  if (dsTn.length) datNgoai(dsTn);
  const nhomTn = new Map(dsTn.map((x) => [x.ma, x.nhom ?? '']));

  // ---- Công trình công cộng 9 mẫu: đặt như trò chơi (`datCongTrinh`), dời / xoay khuôn viên theo studio, bộ phận đã sửa dựng riêng.
  const tuMay = tuMayChu(mayChu, { goc: v.gocUtm, caoTai: cao, trongXa: xa });
  const poi = tuMay.length ? tuMay : poiTam?.diem ?? [];
  const lanDuong = (x: number, z: number) => { const q = matDuong.gan(x, z, 60); return q && q.kc < q.ngoai / 2 ? { sau: q.ngoai / 2 - q.kc, x: q.x, z: q.z } : null; };
  const { ds: viTri } = datCongTrinh(poi, duong, xa, lanDuong);
  if (tg?.congTrinh.size) for (const c of viTri) { const sc = tg.congTrinh.get(c.ma)?.dich; if (sc) { c.x += sc.dx; c.z += sc.dz; c.huong += sc.xoay; } }
  const trongCongTrinh = (x: number, z: number, le = 3) => viTri.some((c) => c.mau !== 'cong-chao' && trongKhuonVien(c, x, z, le));
  const phan: Partial<Record<MauCongTrinh, PhanMoHinh[]>> = {};
  const hinh: Partial<Record<MauCongTrinh, THREE.BufferGeometry>> = {};
  const can = [...new Set(viTri.map((c) => c.mau))];
  await Promise.all(can.map(async (m) => {
    const p = await napPhan(`/models/${m}.glb`);
    if (!p) return;
    // Tệp gốc: mặt trước +Z của glTF; mô hình trong bản đồ nhìn về -Z (như trò chơi).
    for (const x of p) x.hinh.rotateY(Math.PI);
    phan[m] = p;
    const h = gopPhan(p); if (h) hinh[m] = h;
  }));
  const hinhRieng = new Map<string, THREE.BufferGeometry>();
  if (tg?.congTrinh.size) {
    const sct = await import('../the-gioi/sua-cong-trinh').catch(() => null);
    for (const c of viTri) {
      const sua = tg.congTrinh.get(c.ma); const p = phan[c.mau];
      if (!sua || !p || !sct || !Object.keys(sua.phan).length) continue;
      const h = sct.dungHinhSua(p, sua.phan);
      if (h) hinhRieng.set(c.ma, h);
    }
  }
  const ct = dungCongTrinh(viTri, hinh, cao, hinhRieng);
  const rieng: THREE.BufferGeometry[] = [...Object.values(hinh), ...hinhRieng.values()];
  nhom.add(ct.nhom);
  dem.congTrinh = ct.soCongTrinh;

  // ---- Nhà OSM + nhà vẽ (cao theo sửa): bỏ căn trong khuôn viên công trình / trên lòng đường (như trò chơi).
  const nhaHien = dsNha.filter((n) => {
    const tx = n.vong.reduce((t, p) => t + p[0], 0) / n.vong.length;
    const tz = n.vong.reduce((t, p) => t + p[1], 0) / n.vong.length;
    return !trongCongTrinh(tx, tz) && !matDuong.tren(tx, tz, 1) && !n.vong.some(([x, z]) => matDuong.trongLong(x, z));
  });
  if (nhaHien.length) { const m = dungNha(nhaHien, v.d); rieng.push(m.geometry); nhom.add(m); }
  dem.nha = nhaHien.length;

  // ---- Công trình tham số.
  let vienCtts: Array<Array<[number, number]>> = [];
  if (tg?.congTrinhTs.length) {
    const l = await import('../the-gioi/cong-trinh-ts').then((m) => m.dungLopCongTrinhTs(tg.congTrinhTs, cao)).catch(() => null);
    if (l) { l.nhom.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) rieng.push(m.geometry); }); nhom.add(l.nhom); dem.congTrinhTs = tg.congTrinhTs.length; vienCtts = l.vien as Array<Array<[number, number]>>; }
  }
  const trongCtts = (x: number, z: number) => vienCtts.some((vg) => trongDaGiac(x, z, vg));
  const ganNha = (x: number, z: number, r: number) => nhaHien.some((n) => trongDaGiac(x, z, n.vong) || n.vong.some(([nx, nz]) => Math.hypot(nx - x, nz - z) < r));

  // ---- Mô hình đặt thêm (bỏ phương tiện / người / vật chạy theo tuyến). >= 40 bản cùng mẫu -> InstancedMesh (như trò chơi).
  const them = (tg?.them ?? []).filter((t) => laMoHinhTinh(t, nhomTn));
  const demMo = new Map<string, number>(); for (const t of them) demMo.set(t.mo, (demMo.get(t.mo) ?? 0) + 1);
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const Y = new THREE.Vector3(0, 1, 0); const P = new THREE.Vector3(); const S = new THREE.Vector3();
  await Promise.all([...demMo].map(async ([mo, n]) => {
    const gl = await lay(mo).catch(() => null);
    if (!gl) return;
    const ts = them.filter((t) => t.mo === mo);
    if (n >= NGUONG_INST) {
      const goc = banSaoMau(gl); const g0 = goc.getObjectByName('lod0') ?? goc; goc.updateMatrixWorld(true);
      g0.traverse((x) => {
        const m = x as THREE.Mesh; if (!m.isMesh || m.userData.khongVaCham) return;
        const im = new THREE.InstancedMesh(m.geometry, m.material, ts.length);
        ts.forEach((t, i) => { const k = t.co * tiLeNgoai(mo); im.setMatrixAt(i, M.compose(P.set(t.x, t.y ?? cao(t.x, t.z), t.z), Q.setFromAxisAngle(Y, t.xoay), S.set(k, k, k)).multiply(m.matrixWorld)); });
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
        nhom.add(im);
      });
    } else {
      for (const t of ts) {
        const o = banSaoMau(gl);
        o.position.set(t.x, t.y ?? cao(t.x, t.z), t.z);
        o.rotation.y = t.xoay;
        o.scale.setScalar(t.co * tiLeNgoai(t.mo));
        nhom.add(o);
      }
    }
    dem.moHinh += ts.length;
  }));

  // ---- Rải cây / đá + vùng có vật thể đứng (nhà mẫu khu dân cư, vườn cây, hàng rào).
  const [rai, vung] = await Promise.all([
    tg?.rai.length
      ? import('../the-gioi/rai').then((R) => R.dungLopRai(tg.rai, { caoMat: cao, docTai: (x, z) => docTai(v.d, x, z), trenDuong: (x, z) => matDuong.tren(x, z, 1.5), ganNha: (x, z) => ganNha(x, z, 4) || trongCtts(x, z) }, (ma) => lay(ma))).catch(() => null)
      : null,
    tg?.vung.some((x) => VUNG_TINH.has(x.kieu))
      ? import('../the-gioi/vung').then(async ({ dungVung }) => {
        const l = dungVung(tg.vung.filter((x) => VUNG_TINH.has(x.kieu)), { caoMat: cao, trenDuong: (x, z, le) => matDuong.tren(x, z, le), nha: dsNha });
        await l.xong;
        return l;
      }).catch(() => null)
      : null,
  ]);
  if (rai) { nhom.add(rai.nhom); dem.rai = rai.so; }
  if (vung) { nhom.add(vung.nhom); vung.nhom.traverse((o) => { if ((o as THREE.Mesh).isMesh) dem.vung += 1; }); }

  return {
    nhom, dem,
    // Giải phóng hình học lớp này TỰ dựng (nhà, công trình 9 mẫu + bản sửa, công trình tham số) và bộ đệm thể hiện của InstancedMesh;
    // mô hình .glb dùng chung bộ đệm của `quan-ly` thì giữ (dựng lại sau khi gói đổi lấy lại từ bộ đệm).
    huy: () => {
      nhom.removeFromParent();
      for (const h of rieng) h.dispose();
      nhom.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); });
    },
  };
};
