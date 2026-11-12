/**
 * GÓC NHÌN - phần three.js (CAM1, 11/11/2026). Luật ở `src/loi/camera.ts` (thuần); tệp này chỉ là mấy phép đặt camera dùng tới
 * `THREE` và thế giới vật lý, tách khỏi `tro-choi/vong-lap.ts` cho vòng lặp khỏi phình.
 */
import type * as THREE from 'three';
import { BAN_KINH_CAU, FOV_FPS, FOV_TPS, LECH_CAU, bkVongBay, buocKcCam, lacDau, phaiCua, tuTheVongBay, type TuTheBay } from '../loi/camera';
import { doChoi } from '../loi/anh-sang';
import { banKinh, type MauCongTrinh } from '../loi/cong-trinh';

/**
 * CẦU QUÉT (CAM1 c): khoảng cách tới vật cản gần nhất của CHÙM tia lệch quanh trục camera - vật mảnh (cành cây) chỉ trúng một tia
 * nên không tự quyết định được, còn mái hiên thật thì trúng cả chùm. `null` = thoáng. Ghi tạm vào `vQuet` (không cấp phát).
 */
export const quetCauCam = (
  tia: (o: THREE.Vector3Like, h: THREE.Vector3Like, xa: number) => number | null,
  vGoc: THREE.Vector3, vTam: THREE.Vector3, ph: { x: number; z: number }, muon: number, vQuet: THREE.Vector3,
): number | null => {
  let cham: number | null = null;
  for (const [a, b] of LECH_CAU) {
    // Lệch điểm GỐC của tia (không lệch hướng) - đúng hình học của một quả cầu bán kính `BAN_KINH_CAU` quét theo trục.
    vQuet.set(vGoc.x + ph.x * a * BAN_KINH_CAU, vGoc.y + b * BAN_KINH_CAU, vGoc.z + ph.z * a * BAN_KINH_CAU);
    const d = tia(vQuet, vTam, muon);
    if (d !== null && (cham === null || d < cham)) cham = d;
  }
  return cham;
};

export interface SauKhung {
  may: THREE.PerspectiveCamera;
  /** Góc nhìn đang dùng và các cờ của khung. */
  goc: 'thu-ba' | 'thu-nhat';
  tour: boolean;
  /** Đang đi bộ trên mặt đất (được lắc đầu). */
  diBoDat: boolean;
  dangDi: boolean;
  chay: boolean;
  lacBat: boolean;
  tg: number;
  /** Vòng bay của tour (null = chưa có điểm nào). */
  tourBay: { x: number; z: number; caoChan: number; caoDinh: number; bk: number; t: number } | null;
  tuTheBay: TuTheBay;
  /** TÂM NGẮM nhỏ: chỉ hiện khi GIỮ chuột phải ở góc thứ ba (ngắm thẳng phía trước). */
  tamNgam: HTMLElement;
  hienTam: boolean;
  datHienTam: (v: boolean) => void;
}

/**
 * Ba việc đặt SAU khi các nhánh camera đã chạy (CAM1 b, d):
 *  1. LẮC ĐẦU nhẹ khi chạy ở ngôi thứ nhất - chỉ đụng GÓC camera nên không bao giờ đẩy camera vào trong thân;
 *  2. TOUR BAY VÒNG đè lên mọi nhánh (đường bay đã ở trên mọi mái nên không dò va chạm camera);
 *  3. FOV theo góc nhìn (thứ nhất rộng hơn cho đúng tầm mắt người);
 *  4. tâm ngắm nhỏ khi giữ chuột phải ở góc thứ ba.
 */
export const sauKhungCamera = (s: SauKhung): void => {
  if (s.goc === 'thu-nhat' && !s.tour && s.diBoDat) {
    const l = lacDau(s.tg, s.dangDi ? (s.chay ? 1 : 0.55) : 0, s.lacBat);
    if (l.nhun !== 0 || l.nghieng !== 0) { s.may.rotateX(l.nhun); s.may.rotateZ(l.nghieng); }
  }
  if (s.tour && s.tourBay) {
    const b = tuTheVongBay({ x: s.tourBay.x, z: s.tourBay.z }, s.tourBay.caoChan, s.tourBay.caoDinh, s.tourBay.bk, s.tourBay.t, s.tuTheBay);
    s.may.position.set(b.x, b.y, b.z);
    s.may.lookAt(b.nx, b.ny, b.nz);
  }
  const fov = s.goc === 'thu-nhat' && !s.tour ? FOV_FPS : FOV_TPS;
  if (s.may.fov !== fov) { s.may.fov = fov; s.may.updateProjectionMatrix(); }
  if (s.hienTam !== !s.tamNgam.hidden) { s.datHienTam(s.hienTam); s.tamNgam.hidden = !s.hienTam; }
};

export interface CamThuBa {
  may: THREE.PerspectiveCamera;
  /** Chỗ nhân vật (tâm thân) và chiều cao nâng tầm nhìn khi treo dù. */
  p: { x: number; y: number; z: number };
  nangDu: number;
  xoay: number;
  ngang90: number;
  /** Khoảng người chơi đặt; `xemNv` = đang mở hộp "Nhân vật của bạn" (không lệch vai, không dò va chạm). */
  muon: number;
  xemNv: boolean;
  lechVai: number;
  dt: number;
  bo: import('../loi/camera').BoKcCam;
  tia: (o: THREE.Vector3Like, h: THREE.Vector3Like, xa: number) => number | null;
  sanTai: (x: number, z: number) => number;
  vGoc: THREE.Vector3;
  vTam: THREE.Vector3;
  vQuet: THREE.Vector3;
}

/**
 * GÓC THỨ BA, KHÔNG NHÌN XUYÊN TƯỜNG (CAM1 b, c): camera lệch sang VAI PHẢI `lechVai` m, khoảng cách qua CẦU QUÉT +
 * `buocKcCam` (trễ hai chiều, phải thoáng liên tục mới lùi ra - hết "bơm" xa-gần). Trả khoảng cách camera đang dùng.
 */
export const datCameraThuBa = (s: CamThuBa): number => {
  s.vTam.set(Math.sin(s.xoay) * Math.cos(s.ngang90), Math.sin(s.ngang90), Math.cos(s.xoay) * Math.cos(s.ngang90));
  const ph = phaiCua(s.xoay);
  s.vGoc.set(s.p.x + ph.x * s.lechVai, s.p.y + 0.6 + s.nangDu, s.p.z + ph.z * s.lechVai);
  const cham = quetCauCam(s.tia, s.vGoc, s.vTam, ph, s.muon, s.vQuet);
  const kc = s.xemNv ? s.muon : buocKcCam(s.bo, s.muon, cham, s.dt);
  const cx = s.vGoc.x + s.vTam.x * kc;
  const cz = s.vGoc.z + s.vTam.z * kc;
  s.may.position.set(cx, Math.max(s.sanTai(cx, cz) + 0.6, s.vGoc.y + s.vTam.y * kc), cz);
  s.may.lookAt(s.p.x + ph.x * s.lechVai, s.p.y + 0.5 + s.nangDu, s.p.z + ph.z * s.lechVai);
  return kc;
};

/**
 * CAM1 (d): lập VÒNG BAY quanh một địa danh. Đỉnh công trình đo bằng tia thả từ trên xuống (`matDuoi`); bán kính theo bao của
 * công trình gần nhất trong 45 m (`bkVongBay`). Gọi MỘT lần mỗi lần tour sang điểm mới.
 */
export const lapVongBay = (
  q: { x: number; z: number },
  caoMat: (x: number, z: number) => number,
  matDuoi: (x: number, z: number, y: number) => number,
  congTrinh: ReadonlyArray<{ x: number; z: number; mau: MauCongTrinh }>,
): { x: number; z: number; caoChan: number; caoDinh: number; bk: number; t: number } => {
  const caoChan = caoMat(q.x, q.z);
  const dinh = Math.max(caoChan, matDuoi(q.x, q.z, caoChan + 160));
  const gan = congTrinh.reduce<{ bk: number; kc: number } | null>((g, c) => {
    const kc = Math.hypot(c.x - q.x, c.z - q.z);
    return kc < 45 && (!g || kc < g.kc) ? { bk: banKinh(c.mau), kc } : g;
  }, null);
  return { x: q.x, z: q.z, caoChan, caoDinh: dinh, bk: bkVongBay(gan?.bk ?? 0), t: 0 };
};

export interface ChoiDenXe {
  /** Đèn của từng loại xe người chơi (`denNguoiChoi`). */
  den: Record<string, { choi: (muc: number, phaXa: boolean) => void }>;
  cacLoai: readonly string[];
  /** Loại đang đi; `null` lúc đang có hoạt cảnh gọi xe loại đó. */
  dangDi: string;
  boQua: string | null;
  bat: boolean;
  pha: boolean;
  thuNhat: boolean;
  /** Chỗ nhân vật và chỗ camera (để tính góc nhìn so với trục đèn) + hướng mũi xe. */
  p: { x: number; z: number };
  cam: { x: number; z: number };
  huongXe: number;
}

/**
 * AS1 (b) (c): CHÓI đèn pha theo GÓC NHÌN - nhìn thẳng vào mặt đèn mới lóa, đứng chéo thì gần như không; pha lóa hơn cos.
 * Ngôi thứ NHẤT trên CHÍNH xe mình: tắt hẳn chói (không tự lóa vào mắt mình).
 */
export const datChoiDenXe = (s: ChoiDenXe): void => {
  for (const k of s.cacLoai) {
    if (k === s.boQua) continue;
    const d = s.den[k];
    if (!d) continue;
    if (k !== s.dangDi || !s.bat) { d.choi(0, false); continue; }
    if (s.thuNhat) { d.choi(0, s.pha); continue; }
    const hx = -Math.sin(s.huongXe);
    const hz = -Math.cos(s.huongXe);
    const dx = s.p.x - s.cam.x;
    const dz = s.p.z - s.cam.z;
    const L = Math.hypot(dx, dz) || 1;
    d.choi(doChoi(-((dx / L) * hx + (dz / L) * hz), s.pha), s.pha);
  }
};
