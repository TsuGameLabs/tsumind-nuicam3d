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

// ---------------------------------------------------------------------------------------------------------------------------
// ĐỢT 3 ngày 14/10/2026, Phase 2: GÓC NHÌN và CHẾ ĐỘ là hai trục riêng.
//  - Chế độ: "Đi bộ" (trên mặt đất, có thể lên xe) hoặc "Bay tự do" - MỘT nút riêng.
//  - Góc nhìn: thứ ba / thứ nhất - dùng được cho CẢ hai chế độ.
// Bản lưu cũ ghi `camera: 'bay'` nghĩa là bay tự do + góc nhìn thứ nhất (đúng cách camera bay cũ nhìn).

export type GocNhin = 'thu-ba' | 'thu-nhat';
export type CheDoDiChuyen = 'di-bo' | 'bay';
export const THU_TU_GOC: GocNhin[] = ['thu-ba', 'thu-nhat'];
export const NHAN_CHE_DO: Record<CheDoDiChuyen, string> = { 'di-bo': 'Đi bộ', bay: 'Bay tự do' };

export const tachCheDo = (c: CheDoCamera | undefined | null): { goc: GocNhin; cheDo: CheDoDiChuyen } =>
  (c === 'bay' ? { goc: 'thu-nhat', cheDo: 'bay' } : { goc: c === 'thu-nhat' ? 'thu-nhat' : 'thu-ba', cheDo: 'di-bo' });
/** Gộp lại thành một giá trị để lưu (giữ được bản lưu cũ đọc ngược). */
export const gopCheDo = (goc: GocNhin, cheDo: CheDoDiChuyen): CheDoCamera => (cheDo === 'bay' ? 'bay' : goc);

/**
 * THẢ DÙ: rời chế độ bay ở trên cao thì nhân vật không rơi bịch xuống mà bung dù, hạ xuống `TOC_HA_DU` m/giây, lái ngang được
 * `TOC_NGANG_DU` m/giây theo hướng người chơi muốn. Chạm mặt (`san` = mặt đất / mặt nước / mái nhà dưới chân) là xong.
 */
export const TOC_HA_DU = 4.5;
export const TOC_NGANG_DU = 5;
/** Cao dưới ngần này mét so với mặt dưới chân thì không bung dù - đặt thẳng xuống. */
export const CAO_TOI_THIEU_DU = 3;
/** `nhanh` = "Đáp đất ngay" (đợt 4 Phase A2): hạ `TOC_DAP_NHANH` m/giây, không lái ngang. */
export interface Du { x: number; y: number; z: number; t: number; nhanh?: boolean }
export const TOC_DAP_NHANH = 16;
export const buocDu = (du: Du, huong: { x: number; z: number }, dt: number, san: (x: number, z: number, y: number) => number): { du: Du; chamDat: boolean } => {
  const dai = Math.hypot(huong.x, huong.z);
  const k = du.nhanh ? 0 : dai > 1 ? 1 / dai : 1;
  const x = du.x + huong.x * k * TOC_NGANG_DU * dt;
  const z = du.z + huong.z * k * TOC_NGANG_DU * dt;
  // Hai giây đầu dù mới bung: rơi nhanh rồi chậm dần về tốc độ hạ đều (người chơi thấy dù "phanh" lại).
  const toc = du.nhanh ? TOC_DAP_NHANH : TOC_HA_DU * (1 + 2.5 * Math.max(0, 1 - du.t / 1.2));
  const y = du.y - toc * dt;
  const mat = san(x, z, du.y);
  if (y <= mat) return { du: { ...du, x, y: mat, z, t: du.t + dt }, chamDat: true };
  return { du: { ...du, x, y, z, t: du.t + dt }, chamDat: false };
};

/**
 * CAMERA KHÔNG NHÌN XUYÊN TƯỜNG: `muon` = khoảng cách người chơi đặt (lăn chuột), `cham` = khoảng cách tới vật cản đầu tiên trên
 * tia từ nhân vật tới chỗ camera muốn đứng (null = thoáng). Camera dừng trước vật cản `LE_TUONG` mét. THUẦN.
 */
export const LE_TUONG = 0.3;
export const kcAnToan = (muon: number, cham: number | null): number => (cham === null || cham >= muon ? muon : Math.max(0.45, cham - LE_TUONG));
/** Vào gần (sắp xuyên tường) thì nhảy NGAY; ra xa (đã thoáng) thì lùi dần ~0,4 giây - không giật cục. THUẦN. */
export const lamMuotKc = (dang: number, dich: number, dt: number): number => (dich < dang ? dich : dang + (dich - dang) * Math.min(1, dt * 4));

/**
 * BAY LÙI ở góc nhìn thứ nhất: camera nằm ngay đầu nhân vật nên lùi lại thì thân người lấp đầy màn hình (người dùng báo 14/10:
 * chỉ thấy đầu gối và mông, quần áo nhấp nháy). Hệ số `lui` 0..1 kéo camera ra sau thấy TOÀN THÂN khi đang lùi, về lại khi thôi.
 */
export const KC_BAY_LUI = 5.5;
export const buocLui = (lui: number, doc: number, dt: number): number => {
  const dich = doc < -0.1 ? 1 : 0;
  return lui + (dich - lui) * Math.min(1, dt * 3);
};
