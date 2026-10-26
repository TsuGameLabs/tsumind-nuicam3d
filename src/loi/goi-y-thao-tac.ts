/**
 * GỢI Ý THAO TÁC (kế hoạch nâng cấp 26/10, phase H1): chip mờ cạnh đồng hồ tốc độ / đáy màn - nói ngắn cách điều khiển ĐÚNG trạng thái
 * đang chơi (đi bộ / lái xe / bay) và ĐÚNG thiết bị đang dùng (bàn phím / cảm ứng / tay cầm). Nút "?" bật / tắt (nhớ theo máy); chưa
 * bấm "?" lần nào thì mỗi trạng thái tự ẩn sau `SO_LAN_TU_AN` lần dùng. THUẦN (không DOM) - lớp giao diện ở `main.ts`.
 * Phím lấy đúng bảng phím của trò chơi: `dieu-khien/dieu-khien.ts` (Space nhảy / lên, C trườn / xuống khi bay / giữ tốc độ khi lái),
 * `main.ts` (B bay, V góc nhìn, X phương tiện, E xuống xe), `loi/tay-cam.ts` (A nhảy, B / RT chạy).
 */
export type TrangThaiGoiY = 'di-bo' | 'lai' | 'bay';
export type ThietBiGoiY = 'phim' | 'cam-ung' | 'tay-cam';
export const TRANG_THAI_GOI_Y: readonly TrangThaiGoiY[] = ['di-bo', 'lai', 'bay'];
export const KHOA_GOI_Y = 'ban-do-3d.goi-y-thao-tac';
export const SO_LAN_TU_AN = 3;

const BANG: Record<TrangThaiGoiY, Record<ThietBiGoiY, readonly string[]>> = {
  'di-bo': {
    phim: ['W A S D / mũi tên: đi', 'Shift: chạy', 'Space: nhảy', 'kéo chuột: xoay', 'B: bay', 'góc thứ nhất: bấm mặt đất để đi tới'],
    'cam-ung': ['Cần trái: đi', 'kéo màn hình: xoay', 'nút Nhảy', 'góc thứ nhất: chạm mặt đất để đi tới'],
    'tay-cam': ['Cần trái: đi', 'cần phải: xoay', 'A: nhảy', 'RT: chạy'],
  },
  lai: {
    phim: ['W / ↑: tăng ga', 'S / ↓: phanh, lùi', 'A D: bẻ lái', 'Space: phanh tay', 'C: giữ tốc độ'],
    'cam-ung': ['Giữ Ga / đẩy cần lên: tăng tốc', 'Phanh / kéo cần xuống: giảm', 'chạm đồng hồ: giữ tốc độ'],
    'tay-cam': ['Cần trái lên: tăng ga', 'xuống: phanh', 'A: phanh tay', 'RT: tăng tốc'],
  },
  bay: {
    phim: ['W / ↑: bay theo hướng nhìn', 'Space: lên', 'C: xuống', 'Shift: nhanh', 'B: thả dù', 'góc thứ nhất: bấm để bay tới'],
    'cam-ung': ['Đẩy cần: bay theo hướng nhìn', 'giữ ▲: lên', 'giữ ▼: hạ sát đất', 'góc thứ nhất: chạm để bay tới'],
    'tay-cam': ['Cần trái: bay theo hướng nhìn', 'A: lên', 'RT: nhanh'],
  },
};

/** Các ý gợi ý (đã ngắn gọn, nối bằng " · " khi hiện) cho trạng thái + thiết bị. THUẦN. */
export const goiYThaoTac = (tt: TrangThaiGoiY, tb: ThietBiGoiY): readonly string[] => BANG[tt][tb];

/**
 * Thiết bị đang điều khiển: tay cầm vừa dùng thắng; rồi màn cảm ứng (bố cục `cham`); còn lại bàn phím. THUẦN.
 */
export const chonThietBi = (o: { tayCam: boolean; camUng: boolean }): ThietBiGoiY => (o.tayCam ? 'tay-cam' : o.camUng ? 'cam-ung' : 'phim');

/** `bat`: null = chưa bấm "?" (theo số lần), true / false = người chơi đã chọn. `dem` = số lượt đã thấy gợi ý mỗi trạng thái. */
export interface KhoGoiY { bat: boolean | null; dem: Record<TrangThaiGoiY, number> }

/** Đọc chuỗi đã lưu; sai dạng thì về mặc định (chưa chọn, đếm 0). THUẦN. */
export const docKhoGoiY = (tho: unknown): KhoGoiY => {
  let o: unknown = tho;
  if (typeof tho === 'string') { try { o = JSON.parse(tho); } catch { o = null; } }
  const r = o && typeof o === 'object' ? (o as Record<string, unknown>) : {};
  const demTho = r.dem && typeof r.dem === 'object' ? (r.dem as Record<string, unknown>) : {};
  const dem = { 'di-bo': 0, lai: 0, bay: 0 };
  for (const k of TRANG_THAI_GOI_Y) {
    const v = demTho[k];
    dem[k] = typeof v === 'number' && Number.isFinite(v) ? Math.min(SO_LAN_TU_AN, Math.max(0, Math.floor(v))) : 0;
  }
  return { bat: typeof r.bat === 'boolean' ? r.bat : null, dem };
};

/** Có hiện gợi ý cho trạng thái này không. THUẦN. */
export const nenHienGoiY = (k: KhoGoiY, tt: TrangThaiGoiY): boolean => (k.bat === null ? k.dem[tt] < SO_LAN_TU_AN : k.bat);

/** Một lượt dùng trạng thái `tt` (vào lái / vào bay / bắt đầu đi bộ) - chỉ đếm khi chưa chọn bằng "?". THUẦN (trả bản mới). */
export const demLuot = (k: KhoGoiY, tt: TrangThaiGoiY): KhoGoiY =>
  (k.bat !== null || k.dem[tt] >= SO_LAN_TU_AN ? k : { ...k, dem: { ...k.dem, [tt]: k.dem[tt] + 1 } });

/** Bấm "?": đang hiện thì tắt hẳn, đang ẩn thì bật hẳn (không còn tự ẩn). THUẦN. */
export const bamGoiY = (k: KhoGoiY, tt: TrangThaiGoiY): KhoGoiY => ({ ...k, bat: !nenHienGoiY(k, tt) });
