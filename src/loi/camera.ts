/**
 * CHẾ ĐỘ CAMERA (mục 7.1) - phần THUẦN: góc nhìn thứ ba (mặc định) -> thứ nhất -> bay tự do (ngắm toàn cảnh).
 * `huongNhin` là vectơ đơn vị camera đang nhìn, suy từ góc xoay quanh nhân vật và góc ngẩng của bộ điều khiển: camera thứ ba
 * đứng ở `nhân vật + (sin, sinN, cos) * khoảng cách` nên hướng nhìn là chiều NGƯỢC lại.
 */
export type CheDoCamera = 'thu-ba' | 'thu-nhat' | 'bay';
export const THU_TU_CAMERA: CheDoCamera[] = ['thu-ba', 'thu-nhat', 'bay'];
export const NHAN_CAMERA: Record<CheDoCamera, string> = { 'thu-ba': 'Góc nhìn thứ ba', 'thu-nhat': 'Góc nhìn thứ nhất', bay: 'Bay tự do' };

export const cameraKeTiep = (c: CheDoCamera): CheDoCamera => THU_TU_CAMERA[(THU_TU_CAMERA.indexOf(c) + 1) % THU_TU_CAMERA.length];

export const huongNhin = (xoay: number, ngang: number): { x: number; y: number; z: number } => ({
  x: -Math.sin(xoay) * Math.cos(ngang), y: -Math.sin(ngang), z: -Math.cos(xoay) * Math.cos(ngang),
});

/** Một bước của camera bay: tiến / lùi theo hướng nhìn, sang ngang, lên; không chui xuống dưới `san + 2` và không quá 2.500 m. */
export const buocBay = (
  vt: { x: number; y: number; z: number }, xoay: number, ngang: number,
  vao: { ngang: number; doc: number; len: boolean; nhanh: boolean }, dt: number, san: (x: number, z: number) => number,
): { x: number; y: number; z: number } => {
  const f = huongNhin(xoay, ngang);
  const toc = (vao.nhanh ? 160 : 45) * dt;
  const x = vt.x + (f.x * vao.doc + Math.cos(xoay) * vao.ngang) * toc;
  const z = vt.z + (f.z * vao.doc - Math.sin(xoay) * vao.ngang) * toc;
  const y = vt.y + f.y * vao.doc * toc + (vao.len ? toc : 0);
  return { x, z, y: Math.min(2500, Math.max(san(x, z) + 2, y)) };
};

/**
 * Chỗ đặt camera BAY khi người chơi dịch chuyển (chọn địa danh, bấm bản đồ lớn, thoát kẹt): lùi `kc` mét khỏi điểm đến theo đúng
 * góc đang nhìn - điểm đến nằm giữa khung hình - và không thấp hơn `san + 2`. Lỗi 13/10/2026: camera bay giữ vị trí cũ nên mũi
 * tên trên bản đồ nhỏ nhảy tới nơi mà cảnh 3D đứng nguyên.
 */
export const bayToi = (
  dich: { x: number; y: number; z: number }, xoay: number, ngang: number, san: (x: number, z: number) => number, kc = 28,
): { x: number; y: number; z: number } => {
  const f = huongNhin(xoay, ngang);
  const x = dich.x - f.x * kc;
  const z = dich.z - f.z * kc;
  return { x, z, y: Math.min(2500, Math.max(san(x, z) + 2, dich.y + 1 - f.y * kc)) };
};
