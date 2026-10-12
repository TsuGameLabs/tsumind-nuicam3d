/**
 * THAM QUAN TỰ ĐỘNG (Giai đoạn 3, mục 2.2 "tuyến tham quan") - phần THUẦN: thứ tự các điểm dừng và đồng hồ của tour.
 * Tuyến mặc định đi qua các địa danh theo thứ tự GẦN NHẤT KẾ TIẾP bắt đầu từ điểm xuất phát (không nhảy qua lại hai đầu xã);
 * tuyến do cán bộ soạn tay sẽ đến từ quản trị ở giai đoạn sau.
 */
import type { Poi } from './poi';

export const GIAY_MOI_DIEM = 9;

/** Xếp thứ tự "hàng xóm gần nhất" từ điểm `batDau`. */
export const xepTuyen = (ds: Poi[], batDau: { x: number; z: number }): Poi[] => {
  const con = [...ds];
  const ra: Poi[] = [];
  let x = batDau.x;
  let z = batDau.z;
  while (con.length) {
    let gan = 0;
    for (let i = 1; i < con.length; i += 1) {
      if (Math.hypot(con[i].x - x, con[i].z - z) < Math.hypot(con[gan].x - x, con[gan].z - z)) gan = i;
    }
    const [p] = con.splice(gan, 1);
    ra.push(p);
    x = p.x;
    z = p.z;
  }
  return ra;
};

export interface Tour {
  /** Tiến đồng hồ. Trả điểm MỚI khi vừa chuyển sang điểm kế (kể cả điểm đầu tiên), `null` nếu chưa đổi; hết tuyến thì `'het'`. */
  buoc: (dt: number) => Poi | 'het' | null;
  viTri: () => { so: number; tong: number };
}

export const taoTour = (tuyen: Poi[], giayMoiDiem = GIAY_MOI_DIEM): Tour => {
  let i = -1;
  let con = 0;
  return {
    viTri: () => ({ so: Math.max(0, i) + 1, tong: tuyen.length }),
    buoc(dt) {
      con -= dt;
      if (con > 0) return null;
      i += 1;
      if (i >= tuyen.length) return 'het';
      con = giayMoiDiem;
      return tuyen[i];
    },
  };
};
