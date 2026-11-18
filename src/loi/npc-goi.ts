/**
 * NPC TỪ GÓI XUẤT BẢN (ST6g, 18/11/2026) - LÕI THUẦN, không three.js / DOM.
 *
 * ST6 (luồng B) đã cho studio soạn NPC và xuất bản gói `/api/noi-dung` kèm `huong` (hướng đứng) + `hoSo` (nhân vật v2 do biên
 * tập viên tạo hình). Trước ST6g trò chơi dựng NPC bằng hình KHỐI với một bộ trang phục đoán theo vai - người chơi thấy NPC
 * của studio khác hẳn thứ biên tập viên vừa tạo. Ở đây là phần thuần của việc dựng đúng:
 *   - `locNpcGoi`: bỏ bản ghi sai (tọa độ không hữu hạn, ngoài vùng chơi, trùng mã), kẹp `huong` về (-pi, pi], suy hồ sơ hiển
 *     thị bằng `hoSoHienThi` của ST6. Gói cũ KHÔNG có `huong` / `hoSo` vẫn chạy (mặc định 0 + hồ sơ tất định theo mã).
 *   - `huongNpc`: đứng theo `huong` của studio, có người tới gần thì QUAY sang người đó (một nguồn cho cả NPC gói và CSKV cứng).
 *   - `mucHienNpc`: mức dựng theo khoảng cách (mô hình thật / hình khối / ẩn) - cùng ngưỡng với CSKV.
 *   - `boCskvTrung`: CSKV "cứng" sinh từ `poi` nào bị NPC của gói THAY (trùng chỗ) - studio là nguồn, không dựng hai người chồng nhau.
 */
import { hoSoHienThi } from './npc-studio';
import { trongVungChoi, type RanhGioi } from './ranh-gioi';
import type { HoSoV2 } from './nhan-vat-v2';
import type { Npc } from './noi-dung';

/** Một NPC đã kiểm, đủ để lớp three.js dựng ngay. */
export interface NpcDung { npc: Npc; hoSo: HoSoV2; huong: number }

/** Góc về (-pi, pi]; không hữu hạn -> 0. THUẦN. */
export const quyHuong = (h: unknown): number => {
  const x = typeof h === 'number' && Number.isFinite(h) ? h : 0;
  return Math.atan2(Math.sin(x), Math.cos(x));
};

/**
 * Lọc danh sách NPC của gói cho trò chơi. Bản ghi sai BỊ BỎ (không làm hỏng cả gói - cùng nếp `docGoiDichVu` của ST8):
 * thiếu mã / tên, tọa độ không hữu hạn hoặc ngoài vùng chơi, mã trùng (giữ bản ghi ĐẦU). THUẦN.
 */
export const locNpcGoi = (ds: unknown, ranh: RanhGioi | null, tran = 200): NpcDung[] => {
  if (!Array.isArray(ds)) return [];
  const ra: NpcDung[] = [];
  const da = new Set<string>();
  for (const v of ds) {
    if (!v || typeof v !== 'object') continue;
    const n = v as Npc;
    if (typeof n.id !== 'string' || !n.id || typeof n.ten !== 'string' || !n.ten) continue;
    if (!Number.isFinite(n.x) || !Number.isFinite(n.z)) continue;
    if (da.has(n.id)) continue;
    if (ranh && !trongVungChoi(ranh, n.x, n.z)) continue;
    da.add(n.id);
    ra.push({ npc: n, hoSo: hoSoHienThi(n), huong: quyHuong(n.huong) });
    if (ra.length >= tran) break;
  }
  return ra;
};

/** Mức dựng theo khoảng cách (m): mô hình thật khi gần, hình khối ở xa, ẩn hẳn ngoài tầm. Cùng ngưỡng với CSKV. */
export const TAM_THAT = 60;
export const TAM_HIEN = 120;
export type MucNpcHien = 'that' | 'khoi' | 'an';
export const mucHienNpc = (kc: number, coMoHinh: boolean): MucNpcHien =>
  (kc > TAM_HIEN ? 'an' : coMoHinh && kc <= TAM_THAT ? 'that' : 'khoi');

/**
 * Hướng thân NPC: có người trong tầm thì quay sang người đó (mượt bằng hệ số `k` của lò xo gọi bên ngoài), không thì giữ
 * `huong` của studio. Trả góc ĐÍCH (quy ước `nv.rotation.y`: mặt nhìn về (-sin h, -cos h) rồi cộng pi như CSKV). THUẦN.
 */
export const huongNpc = (npc: { x: number; z: number }, huong: number, nhin: { x: number; z: number } | null): number =>
  (nhin ? Math.atan2(-(nhin.x - npc.x), -(nhin.z - npc.z)) : huong);

/** Bán kính viên nang va chạm của một NPC đứng (m) - người chơi / xe không đi xuyên qua NPC. */
export const BAN_KINH_NPC = 0.42;
/** Cao viên nang va chạm (m). */
export const CAO_NPC = 1.7;

/**
 * CSKV "cứng" (sinh từ `poi` ở `canh-sat.ts`) nào BỊ THAY bởi NPC của gói: NPC gói có vai `cskv` / `csgt` đứng trong `tam` m.
 * Trả tập CHỈ SỐ của danh sách CSKV cứng cần bỏ - studio là nguồn, không dựng hai người chồng nhau. THUẦN.
 */
export const TAM_THAY_CSKV = 25;
export const boCskvTrung = (cskv: ReadonlyArray<{ x: number; z: number }>, npc: ReadonlyArray<NpcDung>, tam = TAM_THAY_CSKV): Set<number> => {
  const bo = new Set<number>();
  const cong = npc.filter((n) => n.npc.vai === 'cskv' || n.npc.vai === 'csgt');
  if (!cong.length) return bo;
  cskv.forEach((c, i) => { if (cong.some((n) => Math.hypot(n.npc.x - c.x, n.npc.z - c.z) <= tam)) bo.add(i); });
  return bo;
};
