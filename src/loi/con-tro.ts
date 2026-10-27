/**
 * CON TRỎ CỦA CẢNH TRÒ CHƠI (phase X1, 26/10/2026) - LÕI THUẦN. Bộ con trỏ SVG ở `src/chung/con-tro.css` (lớp `.ct-<tên>`); lớp trò
 * chơi chỉ đổi lớp của `canvas#canh` KHI KẾT QUẢ ĐỔI (không gán `style.cursor` mỗi khung - gây vẽ lại).
 *   - đang kéo xoay camera            -> `nam-chat`
 *   - Góc nhìn thứ nhất, bấm-để-đi được -> `di-toi` (mũi tên + vòng mặt đất: bấm một chỗ là đi tới)
 *   - còn lại                          -> `nam` (kéo được để xoay camera)
 * Thiết bị cảm ứng không có con trỏ - lớp vô hại.
 */
import { DOI_TOI_DA } from './bam-de-di';

export type ConTroCanh = 'nam' | 'nam-chat' | 'di-toi';

/** Dời quá ngưỡng này (px CSS) từ lúc nhấn thì coi là KÉO - cùng ngưỡng phân biệt bấm / kéo của bấm-để-đi. */
export const NGUONG_KEO = DOI_TOI_DA;

export const conTroCanh = (dangKeo: boolean, bamDiDuoc: boolean): ConTroCanh => (dangKeo ? 'nam-chat' : bamDiDuoc ? 'di-toi' : 'nam');

export const daKeo = (dx: number, dy: number): boolean => dx * dx + dy * dy > NGUONG_KEO * NGUONG_KEO;

/** Lớp CSS của một con trỏ cảnh. */
export const lopConTro = (ct: ConTroCanh): string => `ct-${ct}`;
