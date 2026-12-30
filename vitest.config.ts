/**
 * Cấu hình RIÊNG cho vitest (phase SEC2-flake, 22/11/2026). `vite.config.ts` vẫn là MỘT nguồn cho phần dựng - tệp này chỉ
 * gộp thêm khối `test`.
 *
 * VÌ SAO: cổng `kiem-tra-phat-hanh` gãy nhiều lượt (18/11, 20/11, 22/11) với `[vitest-worker]: Timeout calling "onTaskUpdate"`
 * ở tệp khác nhau mỗi lần (sec2-an-ninh-truc-tiep, an1-nen-tang-api...), chạy riêng tệp đó thì luôn xanh. Đó KHÔNG phải lỗi mã:
 * kênh RPC worker -> tiến trình chính của vitest có hạn chờ 60 s (`DEFAULT_TIMEOUT` của birpc, không khai báo được qua cấu hình).
 * Máy này 4 lõi, dùng chung với phiên agent khác, lại có nhóm phép thử gọi `python3` + SQLite thật (một tệp 69 s): để vitest mở
 * worker bằng số lõi thì tiến trình CHÍNH bị bỏ đói > 60 s -> RPC hết hạn -> cả TỆP đổ "Unhandled Rejection" dù phép thử đã xanh.
 * Vì vậy chừa lõi cho tiến trình chính thay vì chạy hết công suất.
 */
import { availableParallelism, cpus } from 'node:os';
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import cauHinhVite from './vite.config';

const soLoi = typeof availableParallelism === 'function' ? availableParallelism() : cpus().length;
/** Chừa 2 lõi: một cho tiến trình chính của vitest, một cho python3 / tiến trình con của phép thử. */
export const SO_WORKER = Math.max(1, soLoi - 2);

export default mergeConfig(cauHinhVite, defineConfig({
  test: {
    // `.standards/` là bản sao chỉ đọc: tệp test trong đó là MẪU cho repo khác, không phải phép thử của repo này.
    exclude: [...configDefaults.exclude, '.standards/**'],
    maxWorkers: SO_WORKER,
    minWorkers: 1,
    // beforeAll của nhóm SQLite thật chạy đủ migration và sinh khoá RSA: quá 10 s mặc định khi máy CI đang tải (29/12/2026, 6 tệp trượt,
    // không phép so nào sai).
    hookTimeout: 60_000,
    // Phép dò hình học trên dữ liệu thật mất gần 6 s khi máy tải nặng (30/12/2026), quá 5 s mặc định dù kết quả đúng.
    testTimeout: 30_000,
  },
}));
