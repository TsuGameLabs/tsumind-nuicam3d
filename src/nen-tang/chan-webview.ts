/**
 * NT2 (30/11/2026) - KIỂM THIẾT BỊ TRƯỚC KHI VÀO GAME (ma trận xung đột X8 của kế hoạch native).
 *
 * Vì sao cần: WebView Android phân mảnh nặng, bản < 110 có lỗi driver WebGL2 (bẫy BC-7). Không kiểm thì người chơi gặp
 * TRẮNG MÀN và không biết vì sao - đúng thứ ma trận X8 bắt phải tránh: "chặn sớm với hướng dẫn cập nhật qua Play".
 *
 * Hàm ở đây THUẦN (nhận `KhaNang` đã dò, trả CHỮ để hiển thị) - nơi nào dựng màn hình thì tự vẽ. Làm vậy để phép thử chạy được
 * không cần DOM, và để lớp nền tảng không lấn sang phần giao diện.
 */
import type { KhaNang } from './kha-nang';

export interface KetQuaKiem {
  /** `true` = KHÔNG vào game được, phải hiện màn chặn. */
  chan: boolean;
  tieuDe: string;
  /** Từng lý do, chữ đọc được cho người chơi. */
  dong: string[];
  /** Việc người chơi làm được để chữa (null = không có cách nào, vd máy quá yếu). */
  huongDan: string | null;
}

const DAT: KetQuaKiem = { chan: false, tieuDe: '', dong: [], huongDan: null };

/**
 * Kết quả kiểm. Chặn khi: (a) không có WebGL2 - trò chơi 3D không vẽ được bằng gì khác; (b) máy dưới NGƯỠNG CÔNG BỐ
 * (`hang.dat === false`, lý do đã nằm trong `hang.thieu` của `src/loi/hang-may.ts`).
 */
export const kiemThietBi = (k: KhaNang): KetQuaKiem => {
  if (!k.webgl2) {
    return {
      chan: true,
      tieuDe: 'Thiết bị chưa vẽ được đồ họa 3D',
      dong: ['Trình duyệt / WebView của máy không mở được WebGL2 - trò chơi 3D cần nó để vẽ.'],
      huongDan: k.tinHieu.heDieuHanh === 'android'
        ? 'Mở Google Play, cập nhật "Android System WebView" và Chrome lên bản mới nhất rồi mở lại trò chơi.'
        : 'Cập nhật trình duyệt lên bản mới nhất, hoặc bật tăng tốc đồ họa trong cài đặt trình duyệt.',
    };
  }
  if (!k.hang.dat) {
    return {
      chan: true,
      tieuDe: 'Thiết bị dưới mức tối thiểu',
      dong: k.hang.thieu,
      huongDan: k.hang.thieu.some((x) => /WebView/.test(x))
        ? 'Mở Google Play, cập nhật "Android System WebView" rồi mở lại trò chơi.'
        : null,
    };
  }
  return DAT;
};

/** Một dòng gọn để ghi nhật ký / hiện ở mục "Thông tin máy" (không phải màn chặn). */
export const dongThietBi = (k: KhaNang): string =>
  `${k.tinHieu.heDieuHanh} · hạng ${k.hang.hang} · mức ${k.hang.muc} (chỉ tiêu ${k.hang.fps} fps)`
  + ` · WebGL2 ${k.webgl2 ? 'có' : 'không'}${k.webgpu ? ' · WebGPU có' : ''}${k.ktx2 ? ' · KTX2 bật' : ''}`
  + ` · ${k.soLoi} lõi${k.boNhoGb ? ` · ~${k.boNhoGb} GB` : ''}${k.tinHieu.webView ? ` · WebView ${k.tinHieu.webView}` : ''}`;
