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

/**
 * TỐC ĐỘ BAY TỰ DO (m/giây). Đợt 9 Q2 (Z23, người dùng: bay quá nhanh, lệch hẳn với đi / lái): trước đây 45 / 160 m/giây (162 / 576
 * km/h). Nay bay thường 12 m/giây (~ xe máy trong xã), giữ "Chạy nhanh" 36 m/giây (~ ô tô tăng tốc) - ngắm cảnh kịp, ra xa thì dùng bản đồ.
 */
export const TOC_BAY = 12;
export const TOC_BAY_NHANH = 36;
/**
 * Một bước của camera bay: tiến / lùi theo hướng nhìn, sang ngang, lên (`len`, phím cách) / xuống (`xuong`, phím C - H1 26/10); không
 * chui xuống dưới `san + hoToiThieu` (mặc định 2 m; H2: người bay truyền mắt = chân + 0,05 m - hạ sát đất) và không quá 2.500 m.
 */
export const buocBay = (
  vt: { x: number; y: number; z: number }, xoay: number, ngang: number,
  vao: { ngang: number; doc: number; len: boolean; xuong?: boolean; nhanh: boolean }, dt: number, san: (x: number, z: number) => number,
  hoToiThieu = 2,
): { x: number; y: number; z: number } => {
  const f = huongNhin(xoay, ngang);
  const toc = (vao.nhanh ? TOC_BAY_NHANH : TOC_BAY) * dt;
  const x = vt.x + (f.x * vao.doc + Math.cos(xoay) * vao.ngang) * toc;
  const z = vt.z + (f.z * vao.doc - Math.sin(xoay) * vao.ngang) * toc;
  const y = vt.y + f.y * vao.doc * toc + (vao.len ? toc : 0) - (vao.xuong && !vao.len ? toc : 0);
  return { x, z, y: Math.min(2500, Math.max(san(x, z) + hoToiThieu, y)) };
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
/** Loại dù (đợt 4 Phase A4): dù lượn, dù lượn gắn động cơ, động cơ đeo lưng. */
export type LoaiDu = 'luon' | 'dong-co' | 'phan-luc';
export const CAC_LOAI_DU: LoaiDu[] = ['luon', 'dong-co', 'phan-luc'];
export const NHAN_LOAI_DU: Record<LoaiDu, string> = { luon: 'Dù lượn', 'dong-co': 'Dù lượn gắn động cơ', 'phan-luc': 'Động cơ đeo lưng' };
export const docLoaiDu = (v: unknown): LoaiDu => (CAC_LOAI_DU.includes(v as LoaiDu) ? (v as LoaiDu) : 'luon');
/** Tốc độ hạ đều / tốc độ lên khi giữ phím cách / tốc độ ngang (m/giây) của từng loại. */
export const THONG_SO_DU: Record<LoaiDu, { ha: number; len: number; ngang: number }> = {
  luon: { ha: TOC_HA_DU, len: 0, ngang: TOC_NGANG_DU },
  'dong-co': { ha: 1.2, len: 2.6, ngang: 9 },
  'phan-luc': { ha: 2.2, len: 5.5, ngang: 7 },
};
/** `nhanh` = "Đáp đất ngay" (đợt 4 Phase A2): hạ `TOC_DAP_NHANH` m/giây, không lái ngang. `loai` mặc định dù lượn. */
export interface Du { x: number; y: number; z: number; t: number; nhanh?: boolean; loai?: LoaiDu }
export const TOC_DAP_NHANH = 16;
/** Trần độ cao (so với mặt dưới chân) khi giữ phím cách với dù động cơ / động cơ đeo lưng - không bay vô hạn. */
export const TRAN_DU = 220;
export const buocDu = (
  du: Du, huong: { x: number; z: number }, dt: number, san: (x: number, z: number, y: number) => number, len = false,
): { du: Du; chamDat: boolean } => {
  const ts = THONG_SO_DU[du.loai ?? 'luon'];
  const dai = Math.hypot(huong.x, huong.z);
  const k = du.nhanh ? 0 : dai > 1 ? 1 / dai : 1;
  const x = du.x + huong.x * k * ts.ngang * dt;
  const z = du.z + huong.z * k * ts.ngang * dt;
  const mat = san(x, z, du.y);
  // Hai giây đầu dù lượn mới bung: rơi nhanh rồi chậm dần (người chơi thấy dù "phanh" lại). Động cơ thì lên được tới trần.
  const bung = (du.loai ?? 'luon') === 'luon' ? 1 + 2.5 * Math.max(0, 1 - du.t / 1.2) : 1;
  const vy = du.nhanh ? -TOC_DAP_NHANH : len && ts.len > 0 && du.y - mat < TRAN_DU ? ts.len : -ts.ha * bung;
  const y = du.y + vy * dt;
  if (y <= mat) return { du: { ...du, x, y: mat, z, t: du.t + dt }, chamDat: true };
  return { du: { ...du, x, y, z, t: du.t + dt }, chamDat: false };
};

/**
 * CAMERA KHÔNG NHÌN XUYÊN TƯỜNG: `muon` = khoảng cách người chơi đặt (lăn chuột), `cham` = khoảng cách tới vật cản đầu tiên trên
 * tia từ nhân vật tới chỗ camera muốn đứng (null = thoáng). Camera dừng trước vật cản `LE_TUONG` mét. THUẦN.
 */
/*
 * U2 (f) 11/11/2026 - KHOẢNG CÁCH CAMERA người chơi chỉnh được (Cài đặt > Điều khiển). Trước đây lăn chuột thu phóng được tới
 * 400 m: nhân vật thành một điểm, người chơi tưởng mất nhân vật. Nay THANH trong Cài đặt quyết định khoảng mặc định (7 m) và
 * lăn chuột chỉ đi trong đúng khoảng của thanh (3 - 20 m). Các lượt đặt theo KỊCH BẢN (xem dù, bay, dịch chuyển tới địa danh)
 * KHÔNG qua hàm này.
 */
export const KC_CAM_MIN = 3;
export const KC_CAM_MAX = 20;
export const KC_CAM_MAC_DINH = 7;
export const kepKcCam = (kc: number): number => (Number.isFinite(kc) ? Math.min(KC_CAM_MAX, Math.max(KC_CAM_MIN, kc)) : KC_CAM_MAC_DINH);

export const LE_TUONG = 0.3;
export const kcAnToan = (muon: number, cham: number | null): number => (cham === null || cham >= muon ? muon : Math.max(0.45, cham - LE_TUONG));
/** Vào gần (sắp xuyên tường) thì nhảy NGAY; ra xa (đã thoáng) thì lùi dần ~0,4 giây - không giật cục. THUẦN. */
export const lamMuotKc = (dang: number, dich: number, dt: number): number => (dich < dang ? dich : dang + (dich - dang) * Math.min(1, dt * 4));

/*
 * ---- CAM1 (11/11/2026) CAMERA KHÔNG "BƠM" XA-GẦN (kế hoạch mục 4 "Camera"). Người dùng: đi dưới tán cây / cạnh mái hiên thì
 * camera giật vào giật ra liên tục. Gốc: mỗi khung thả MỘT tia từ nhân vật ra chỗ camera; tia trúng một cành mảnh là camera nhảy
 * sát người, khung sau tia lọt qua khe là camera lùi ra - thành dao động. Ba việc chữa:
 *   1. CẦU QUÉT thay một tia: lấy khoảng cách NHỎ NHẤT của một chùm tia lệch quanh trục (bán kính `BAN_KINH_CAU`) - vật mảnh chỉ
 *      trúng một tia nên không còn quyết định một mình, mà mái hiên thật thì trúng cả chùm.
 *   2. TRỄ HAI CHIỀU: vào gần nhanh (`GIAY_VAO`) nhưng KHÔNG tức thời, ra xa chậm (`GIAY_RA`) - hết giật cục.
 *   3. GIỮ CHỖ: chỉ cho lùi ra khi đã thoáng liên tục `GIU_RA` giây. Đây là thứ thật sự cắt dao động: một khung lọt khe không đủ
 *      để camera lùi.
 * Dùng cho CẢ lượt xoay tay (người chơi kéo chuột) - trước đây chỉ làm mượt khi đi.
 */
/** Bán kính chùm tia quét (m) - xấp xỉ một quả cầu quét quanh trục camera. */
export const BAN_KINH_CAU = 0.35;
/** Hằng thời gian vào gần / ra xa (giây) và thời gian phải THOÁNG liên tục trước khi được lùi ra. */
export const GIAY_VAO = 0.08;
export const GIAY_RA = 0.45;
export const GIU_RA = 0.3;
/** Camera không bao giờ lại gần hơn mức này (m) - sát hơn là nhìn vào trong áo. */
export const KC_TOI_THIEU = 1.1;

/** Lệch chùm tia quanh trục nhìn (đơn vị bán kính cầu): tâm + bốn hướng. THUẦN. */
export const LECH_CAU: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

export interface BoKcCam {
  /** Khoảng cách camera đang dùng (m). */
  kc: number;
  /** Số giây đã liên tục THOÁNG tới khoảng muốn. */
  thoang: number;
}
export const taoBoKcCam = (kc: number): BoKcCam => ({ kc, thoang: 0 });

/**
 * Một bước của bộ chống bơm. `muon` = khoảng người chơi đặt; `cham` = khoảng tới vật cản gần nhất của CHÙM tia (null = thoáng).
 * Ghi tại chỗ vào `bo` và trả khoảng cách phải dùng. THUẦN.
 */
export const buocKcCam = (bo: BoKcCam, muon: number, cham: number | null, dt: number): number => {
  const an = Math.max(KC_TOI_THIEU, kcAnToan(muon, cham));
  if (an < bo.kc - 1e-4) {
    // Bị chắn: vào gần nhanh (nhưng vẫn qua lò xo, không nhảy cóc) và đặt lại đồng hồ thoáng.
    bo.thoang = 0;
    bo.kc += (an - bo.kc) * Math.min(1, dt / GIAY_VAO);
    return bo.kc;
  }
  // Đã thoáng hơn chỗ đang đứng: phải thoáng LIÊN TỤC `GIU_RA` giây mới được lùi ra - đây là chỗ cắt dao động.
  bo.thoang += dt;
  if (bo.thoang < GIU_RA) return bo.kc;
  bo.kc += (an - bo.kc) * Math.min(1, dt / GIAY_RA);
  return bo.kc;
};

/*
 * ---- CAM1 (b) GÓC NHÌN THỨ BA KIỂU TPS: camera lệch sang VAI PHẢI `LECH_VAI` mét (nhân vật không che giữa màn hình, ngắm thẳng
 * về phía trước), FOV `FOV_TPS`. Góc nhìn thứ nhất rộng hơn (`FOV_FPS`) cho cảm giác thật của tầm mắt người.
 */
export const LECH_VAI = 0.6;
export const FOV_TPS = 60;
export const FOV_FPS = 75;

/** Vectơ "sang phải" của camera (vuông góc trục nhìn, nằm ngang) từ góc xoay. THUẦN. */
export const phaiCua = (xoay: number): { x: number; z: number } => ({ x: Math.cos(xoay), z: -Math.sin(xoay) });

/*
 * ---- CAM1 (d) TOUR BAY VÒNG: camera bay vòng quanh địa danh ở độ cao >= đỉnh công trình + `BAY_CAO_THEM` m, bán kính theo bao
 * của địa danh. Đường bay đã ở trên mọi mái nên KHÔNG cần dò va chạm camera (trước đây tour đứng dưới đất, camera liên tục bị
 * tường / cây chắn làm hình giật).
 */
export const BAY_CAO_THEM = 25;
export const BAY_BK_TOI_THIEU = 30;
export const BAY_BK_TOI_DA = 90;
/** Một vòng bay mất ngần này giây. */
export const BAY_CHU_KY = 24;

/** Bán kính vòng bay theo bao của địa danh (m) - rộng gấp 2,4 lần bao, kẹp trong 30 - 90 m. THUẦN. */
export const bkVongBay = (banKinhBao: number): number =>
  Math.min(BAY_BK_TOI_DA, Math.max(BAY_BK_TOI_THIEU, (Number.isFinite(banKinhBao) ? banKinhBao : 0) * 2.4));

/**
 * Tư thế camera của tour ở thời điểm `t` giây: đứng trên vòng bán kính `bk` quanh `tam`, cao `caoDinh + BAY_CAO_THEM`, NHÌN vào
 * giữa thân công trình (giữa `caoChan` và `caoDinh`) cho thấy cả mái lẫn sân. Ghi tại chỗ vào `ra`. THUẦN.
 */
export interface TuTheBay { x: number; y: number; z: number; nx: number; ny: number; nz: number }
export const tuTheVongBay = (
  tam: { x: number; z: number }, caoChan: number, caoDinh: number, bk: number, t: number, ra: TuTheBay,
): TuTheBay => {
  const g = (t / BAY_CHU_KY) * Math.PI * 2;
  ra.x = tam.x + Math.cos(g) * bk;
  ra.z = tam.z + Math.sin(g) * bk;
  ra.y = caoDinh + BAY_CAO_THEM;
  ra.nx = tam.x;
  ra.ny = (caoChan + caoDinh) / 2;
  ra.nz = tam.z;
  return ra;
};

/**
 * BAY LÙI ở góc nhìn thứ nhất: camera nằm ngay đầu nhân vật nên lùi lại thì thân người lấp đầy màn hình (người dùng báo 14/10:
 * chỉ thấy đầu gối và mông, quần áo nhấp nháy). Hệ số `lui` 0..1 kéo camera ra sau thấy TOÀN THÂN khi đang lùi, về lại khi thôi.
 */
export const KC_BAY_LUI = 5.5;
export const buocLui = (lui: number, doc: number, dt: number): number => {
  const dich = doc < -0.1 ? 1 : 0;
  return lui + (dich - lui) * Math.min(1, dt * 3);
};

/*
 * ---- CAM1 (b) LẮC ĐẦU NHẸ KHI CHẠY (góc nhìn thứ nhất). Bước chân thật làm tầm mắt nhún lên xuống và nghiêng rất nhẹ; không có
 * nó thì đi bộ ở ngôi thứ nhất trông như trượt trên băng. Tắt được trong Cài đặt (người dễ say chuyển động).
 */
export const LAC_BIEN_DO = 0.016;
export const LAC_NHIP = 8.4;
/** Độ nhún (rad, cộng vào góc ngẩng) và độ nghiêng (rad, cộng vào roll) theo đồng hồ `t` giây và tốc độ đi `toc` (0..1). THUẦN. */
export const lacDau = (t: number, toc: number, bat: boolean): { nhun: number; nghieng: number } => {
  if (!bat || toc <= 0.01) return { nhun: 0, nghieng: 0 };
  const k = Math.min(1, toc);
  return { nhun: Math.sin(t * LAC_NHIP) * LAC_BIEN_DO * k, nghieng: Math.sin(t * LAC_NHIP * 0.5) * LAC_BIEN_DO * 0.9 * k };
};
