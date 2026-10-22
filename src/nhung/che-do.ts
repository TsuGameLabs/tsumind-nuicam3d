/**
 * HAI CHẾ ĐỘ của trang nhúng (kế hoạch N2, 21/10/2026): 2D = MapLibre + nền OpenFreeMap (`ban-do-2d.ts`, MẶC ĐỊNH), 3D = three.js
 * địa hình + ảnh vệ tinh (`ban-do-3d.ts`). Cả hai nạp TRỄ (`import()`); vỏ `main.ts` giữ giao thức postMessage, nút, chú giải, ô
 * thông tin và chuyển tầm nhìn qua lại (tâm kinh / vĩ độ + mức phóng kiểu web map).
 */
import type { BanRanhAp, MaAp } from '../loi/ranh-ap';
import type { CuChi, LopNhung } from '../loi/nhung';
import type { DiemNhanDd } from '../ban-do/nhan-dia-danh';

export interface TamNhin { kinhDo: number; viDo: number; zoom: number }

export interface ThamSoCheDo {
  /** Phần tử riêng của chế độ (chiếm trọn khung). */
  khung: HTMLElement;
  /** Khung ngoài cùng (#khung) - nơi ghi `data-*` cho bài thử. */
  khungChinh: HTMLElement;
  ban: BanRanhAp;
  gocUtm: { e: number; n: number };
  lop: Record<LopNhung, boolean>;
  cuChi: CuChi;
  nhac: (chu: string) => void;
  doiKichHoat: (b: boolean) => void;
  /** Người dùng bấm vào ấp (hoặc ra ngoài - null). Chỉ 2D gọi (P1.1: 3D không mở hồ sơ ấp). */
  chonAp: (ma: MaAp | null) => void;
  /** Chuột rê trên ấp `ma` tại tọa độ client; null = rời. `chiTen` = ô chỉ ghi tên ấp (3D, không số liệu chi tiết). */
  reAp: (ma: MaAp | null, x: number, y: number, chiTen?: boolean) => void;
  /** Khung có đang trong tầm nhìn của trang chủ không (không thì khỏi vẽ). */
  dangThay: () => boolean;
  /** P3: người dùng bấm nhãn địa danh / NPC `ma`. */
  bamDiaDanh: (ma: string) => void;
}

export interface BanDoCheDo {
  datBan: (b: BanRanhAp) => void;
  datChon: (ma: MaAp | null) => void;
  datMau: (mau: Partial<Record<MaAp, string>> | null) => void;
  datPhu: (f: (ma: MaAp) => string | null) => void;
  datHien: (h: Partial<Record<LopNhung, boolean>>) => void;
  xemAp: (ma: MaAp) => void;
  xemToanXa: () => void;
  /** `vao` = phóng to. */
  phong: (vao: boolean) => void;
  /** Dời theo phím mũi tên: phải / tới (-1..1). */
  dich: (phai: number, toi: number) => void;
  veBac: () => void;
  /** Xoay hướng nhìn thêm `doXoay` độ (dương = như tăng bearing của MapLibre) - phím Shift + trái / phải, nút xoay, kéo la bàn
   * (`tucThi` = không hoạt ảnh, cho kéo liên tục). */
  xoay: (doXoay: number, tucThi?: boolean) => void;
  /** Hướng hiện tại (độ): `xoay` như bearing của MapLibre (0 = Bắc lên trên), `nghieng` (0 = nhìn thẳng xuống) - cho la bàn. */
  layHuong: () => { xoay: number; nghieng: number };
  /** Phím mũi tên GIỮ = trôi mượt (T1, chỉ 3D; 2D dùng hoạt ảnh của MapLibre). `xuong` = keydown. Trả true nếu đã nhận. */
  phim?: (e: KeyboardEvent, xuong: boolean) => boolean;
  /**
   * Nút xoay (T1): nếu khung chưa chứa trọn đường tròn ngoại tiếp ranh xã thì bay mượt về tâm xã, thu nhỏ cho đường tròn lọt khung, xoay
   * thêm `doXoay` độ trong lúc bay - xoay góc nào ranh xã cũng không mất góc; đã chứa trọn thì chỉ xoay.
   */
  xoayTronXa: (doXoay: number) => void;
  /** P3: nhãn + cột sáng địa danh / dấu "?" NPC (tọa độ cảnh). */
  datDiaDanh: (ds: readonly DiemNhanDd[]) => void;
  /** P3: bay tới một điểm (kết quả tìm kiếm / thẻ địa danh) + nháy dấu. */
  bayToiDiem: (x: number, z: number) => void;
  /** P4: đang chơi (true) / về bản đồ (false) - máy yếu gỡ lớp nặng của bản đồ để trò chơi đủ bộ nhớ đồ họa, về thì dựng lại. */
  tamNha?: (b: boolean) => void;
  /** P4: điểm mặt đất (tọa độ cảnh) dưới tọa độ client; ngoài bản đồ -> null. */
  diemTai: (cx: number, cy: number) => { x: number; z: number } | null;
  /** Nghiêng thêm `doNghieng` độ (chỉ 3D) - phím Shift + lên / xuống. */
  nghieng: (doNghieng: number) => void;
  layTamNhin: () => TamNhin;
  datTamNhin: (t: TamNhin) => void;
  chupAnh: () => Promise<string>;
  coGian: () => void;
  /** Hiện / ẩn (ẩn thì ngừng vẽ). */
  hien: (b: boolean) => void;
  kichHoat: () => boolean;
  datKichHoat: (b: boolean) => void;
  /** Nhịp cập nhật theo studio (gói thế giới) - chỉ 3D có. */
  kiemCapNhat?: () => Promise<void>;
}
