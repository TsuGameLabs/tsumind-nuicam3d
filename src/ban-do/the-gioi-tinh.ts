/**
 * LỚP THẾ GIỚI TĨNH cho 3D nhúng (kế hoạch N3 21/10/2026; kế hoạch P2 22/10/2026 - người dùng chốt "như trò chơi, bỏ thứ di chuyển").
 *
 * P2: dựng bằng CHÍNH mô-đun dựng thế giới của trò chơi (`src/the-gioi/dung-the-gioi.ts` - cùng mã, cùng thứ tự, không thể lệch): hồ /
 * sông + mặt nước, mặt đường + dải phân cách + hạ tầng tuyến + hư hỏng, công trình 9 mẫu (+ khuôn viên đã sửa) + bậc cổng, nhà OSM + nhà
 * vẽ, công trình tham số, mô hình studio đặt thêm, vùng, sơn đất, nhà mẫu ven đường, cây rừng tự sinh, rải cây / đá, ruộng lúa, thảm cỏ,
 * thùng rác, chỗ ngồi quán / sạp chợ, cáp treo, đèn đường + cột điện, bảng tên, biển cổng, biển báo, cột mốc địa danh, khu dân cư, lan
 * can hồ. KHÔNG: người / xe tự động, mô hình studio chạy theo tuyến, phương tiện / người (nhóm thư viện), cá dưới nước.
 *
 * Cập nhật theo NEO = tâm nhìn của bản đồ (trò chơi: nhân vật): cây / nhà / công trình hiện trong tầm theo khoảng cách camera, đèn / bảng tên /
 * lúa / cỏ / rác chỉ khi nhìn gần. Hồ khoét lòng (`khoetLongHo`) đổi độ cao lõi -> `doiDat` báo người gọi dựng lại lưới đất.
 */
import * as THREE from 'three';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';
import { THAM_SO, type MucDoHoa } from '../loi/chat-luong';
import { laMoHinhTinh } from '../loi/nen-nhung';
import type { Poi } from '../loi/poi';
import type { RanhGioi } from '../loi/ranh-gioi';
import type { Duong, Nha } from '../the-gioi/duong-nha';
import type { Ho } from '../loi/nuoc';
import { chuanBiTheGioi, dungTheGioi, type TheGioi } from '../the-gioi/dung-the-gioi';
import { datNgoai, khoiTao } from '../tai-nguyen/quan-ly';

export interface DauVaoTheGioiTinh {
  ve: THREE.WebGLRenderer;
  /** Lưới độ cao ĐÃ áp bút địa hình của gói (bị khoét lòng hồ tại chỗ). */
  d: DiaHinh;
  gocUtm: { e: number; n: number };
  ranh: RanhGioi | null;
  nhaGoc: readonly Nha[];
  duongGoc: readonly Duong[];
  /** `data.patch` của `/api/the-gioi` (null = chưa xuất bản -> thế giới sinh nguyên bản). */
  patch: unknown;
  /** Ảnh vệ tinh GỐC (cây / nhà mẫu đặt theo màu ảnh như trò chơi). */
  anh: THREE.Texture | null;
  muc: MucDoHoa;
}
export interface DemTheGioiTinh { nha: number; congTrinh: number; congTrinhTs: number; moHinh: number; rai: number; vung: number; cay: number; nhaMau: number; den: number; ho: number; duong: number }
export interface TheGioiTinh {
  nhom: THREE.Group; dem: DemTheGioiTinh;
  /** Độ cao lõi đã đổi (khoét lòng hồ) - dựng lại lưới đất. */
  doiDat: boolean;
  /** Mỗi khung có vẽ: `may` = vị trí camera, `tam` = tâm nhìn, `kc` = khoảng cách camera - tâm, `t` = giây. */
  capNhat: (may: THREE.Vector3, tam: THREE.Vector3, kc: number, t: number) => void;
  huy: () => void;
}

const layJson = async <T>(url: string, macDinh: T): Promise<T> => {
  try { const r = await fetch(url, { headers: { accept: 'application/json' } }); return r.ok ? ((await r.json()) as T) : macDinh; } catch { return macDinh; }
};
/** Tầm vẽ cây / nhà xa nhất theo mức đồ họa (bản đồ nhìn từ cao - tầm của trò chơi quá ngắn, cả xã thì quá nặng). */
const TRAN_TAM: Record<MucDoHoa, number> = { thap: 1500, vua: 3200, cao: 5500 };
const SO_CO: Record<MucDoHoa, number> = { thap: 0, vua: 600, cao: 1600 };

export const dungTheGioiTinh = async (v: DauVaoTheGioiTinh): Promise<TheGioiTinh> => {
  if (!v.ranh) throw new Error('Thiếu ranh xã.');
  const ranh = v.ranh;
  const nhom = new THREE.Group();
  nhom.name = 'the-gioi-tinh';
  await khoiTao(v.ve).catch(() => undefined);
  const tgMod = v.patch ? await import('../loi/the-gioi-patch').catch(() => null) : null;
  const g = tgMod && v.patch ? tgMod.diTruPatch(v.patch) : null;
  const tg = tgMod && g ? tgMod.apPatch(g.patch, v.nhaGoc as Nha[], v.duongGoc as Duong[]) : null;
  const canTn = Boolean(tg?.them.some((t) => t.mo.startsWith('tn-')) || tg?.rai.some((r) => r.mau.some((m) => m.startsWith('tn-'))));
  const [dlNuoc, dlPoi, dlMayChu, dlCapTreo, tn] = await Promise.all([
    layJson<{ ho: Ho[] }>('/data/nuoc.json', { ho: [] }),
    layJson<{ diem: Poi[] }>('/data/poi.json', { diem: [] }),
    layJson<unknown>('/api/ban-do-3d/public?kem=don-vi', null),
    layJson<{ diem: Array<{ x: number; z: number; loai: string; ten: string | null }> }>('/data/cap-treo.json', { diem: [] }),
    canTn ? layJson<{ data?: Array<{ ma: string; tep: string; tiLe?: number; nhom?: string }> } | null>('/api/tai-nguyen', null) : Promise.resolve(null),
  ]);
  const dsTn = Array.isArray(tn?.data) ? tn.data : [];
  if (dsTn.length) datNgoai(dsTn);
  const nhomTn = new Map(dsTn.map((x) => [x.ma, x.nhom ?? '']));
  // Lớp hỏng: bỏ lớp đó (bản đồ vẫn chạy), không báo máy chủ (bản đồ nhúng không gửi lỗi).
  const thuLop = <T>(_ten: string, fn: () => T, macDinh: T): T => { try { return fn(); } catch { return macDinh; } };
  const baoLop = () => undefined;
  const caoTruoc = v.d.cao.slice();
  const dlDuongTho = { duong: tg?.duong ?? (v.duongGoc as Duong[]) };
  const dau = { d: v.d, mt: v.d, ranh, tg, tgMod, dlNuoc, dlDuongTho, dlPoi, dlMayChu, thuLop, baoLop };
  const cb = await chuanBiTheGioi(dau);
  let soThem = 0;
  const W: TheGioi = await dungTheGioi({
    ...dau, cb, canh: nhom, anh: v.anh, dlNha: { nha: tg?.nha ?? (v.nhaGoc as Nha[]) }, dlCapTreo, muc: v.muc, mauMoi: true, dong: false,
    giuThem: (t) => laMoHinhTinh(t, nhomTn), vaCham: () => { soThem += 1; }, ranhDo: false,
  });
  // ST5g: cỏ rải của studio - bản đồ không có vật lý nên ô cấm chỉ lọc theo hình (như bản xem trước của studio).
  W.dungCoKc(null);
  let doiDat = false;
  for (let i = 0; i < caoTruoc.length; i += 1) if (caoTruoc[i] !== v.d.cao[i]) { doiDat = true; break; }
  const caoMat = W.caoMat;
  const cao = (x: number, z: number) => caoTai(v.d, x, z);
  W.venDuong.datDen(false);
  const dem: DemTheGioiTinh = {
    nha: W.nhaOsm.length, congTrinh: W.congTrinh.soCongTrinh, congTrinhTs: tg?.congTrinhTs.length ?? 0, moHinh: 0, rai: 0, vung: 0,
    cay: W.cay?.tongCay ?? 0, nhaMau: W.nhaMau.length, den: W.venDuong.soDo().den.length, ho: dlNuoc.ho.length, duong: cb.dlDuong.duong.length,
  };
  const docDem = () => { dem.moHinh = soThem + W.soThemInst(); dem.rai = W.soRai(); dem.vung = W.soVatVung(); };
  docDem();
  let tTruocDem = 0;
  return {
    nhom, dem, doiDat,
    capNhat: (may, tam, kc, t) => {
      const tamCay = Math.min(Math.max(THAM_SO[v.muc].tamCay, kc * 1.4), TRAN_TAM[v.muc]);
      W.cay?.capNhat(tam, tamCay, 0, tam);
      W.khuDanCu?.capNhat(tam, tamCay * 1.8);
      for (const l of W.theoTam) l.capNhat(tam, tamCay);
      W.congTrinh.capNhat(tam, Math.max(1500, tamCay * 3));
      W.diaDanh.capNhat(may, THAM_SO[v.muc].tamNhan + kc);
      const gan = kc < 1200;
      W.venDuong.ganCho(tam.x, tam.z, gan ? Math.min(900, 250 + kc * 0.6) : 0);
      for (const l of W.lanCan) l.nhom.visible = gan && Math.hypot(l.x - tam.x, l.z - tam.z) < l.r + 600;

      W.ruong.capNhat(tam, kc < 700 ? 38 : 0, caoMat);
      W.rac.capNhat(tam, kc < 500 ? 70 : 0, W.camRac);
      W.thamCo.capNhat(tam, kc < 450 ? SO_CO[v.muc] : 0, cao);
      W.vlNuoc.capNhat(t);
      W.capTreo?.capNhat(t);
      if (t - tTruocDem > 2) { tTruocDem = t; docDem(); }
    },
    // Hình học .glb dùng chung bộ đệm của `quan-ly` (bản sao chia hình) - chỉ gỡ khỏi cảnh + bộ đệm thể hiện của InstancedMesh.
    huy: () => { nhom.removeFromParent(); nhom.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); },
  };
};
