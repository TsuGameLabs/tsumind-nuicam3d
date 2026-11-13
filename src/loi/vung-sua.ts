/**
 * VÙNG ĐƯỢC SỬA của World Editor - THUẦN (kế hoạch R4, 22/10/2026 - người dùng chốt "vùng lân cận: xem + sửa nhẹ"). Dùng CHUNG cho
 * studio (chặn ngay khi đặt) và Worker `/api/studio/*` (chặn gửi duyệt / xuất bản):
 *   - NGOÀI xã nhưng TRONG vành đai 5 km: chỉ sửa địa hình (đắp / hạ, nét cọ, san nền, lưới nhập), VÙNG, RẢI cây / đá, SƠN đất;
 *   - KHÔNG đặt nhà / đường / công trình / mô hình / hạ tầng / biển báo / hư hỏng ngoài xã (trò chơi chỉ chơi trong xã);
 *   - mọi thao tác ngoài hộp vành đai là vô nghĩa (không có địa hình để vẽ) -> chặn.
 * Đường / hạ tầng TUYẾN chỉ cần CÓ phần trong xã (đường nối ra xã bên là bình thường - gói đang phát hành có sẵn); nhà / mô hình / công
 * trình xét tâm. Worker chỉ xét thao tác MỚI / ĐỔI so với bản đang phát hành (không chặn lại dữ liệu đã duyệt).
 */
import type { ThaoTac } from './the-gioi-patch';
import { trongDaGiac } from './kiem-the-gioi';

type D = [number, number];
export interface HopVung { x0: number; z0: number; x1: number; z1: number }
export interface LoiVung { id: string; loai: string; ly: 'ngoai-xa' | 'ngoai-vanh'; x: number; z: number }

/** Loại thao tác TUYẾN: chỉ cần một phần trong xã. */
const TUYEN: ReadonlySet<string> = new Set(['them-duong', 'ha-tang', 'chen-dinh']);
/** Loại thao tác chỉ được đặt TRONG xã. */
export const CHI_TRONG_XA: ReadonlySet<string> = new Set(['them', 'them-nha', 'them-duong', 'cong-trinh-ts', 'ha-tang', 'bien-bao', 'hu-hong', 'chen-dinh', 'cong-trinh', 'mat-bang', 'vach-ke', 'cau-thang', 'nen-mong']);

/** Mọi điểm hình học của thao tác (vị trí, đường, vòng, góc lưới nhập). */
export const diemCua = (t: ThaoTac): D[] => {
  const o = t as unknown as Record<string, unknown>;
  const ra: D[] = [];
  if (typeof o.x === 'number' && typeof o.z === 'number') ra.push([o.x, o.z]);
  for (const k of ['diem', 'vong', 'tuyen'] as const) {
    const v = o[k];
    if (Array.isArray(v)) { if (v.length === 2 && typeof v[0] === 'number') ra.push(v as unknown as D); else for (const p of v as unknown[]) if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') ra.push([p[0], p[1]]); }
  }
  if (t.loai === 'luoi-cao') ra.push([t.x0, t.z0], [t.x0 + (t.cot - 1) * t.buoc, t.z0 + (t.hang - 1) * t.buoc]);
  return ra;
};

/** Thao tác vi phạm vùng sửa (rỗng = hợp lệ). `le` = dung sai mét quanh ranh xã (điểm vẽ bám đúng ranh). */
export const kiemVungSua = (ds: readonly ThaoTac[], vongXa: readonly D[], hop: HopVung, le = 2): LoiVung[] => {
  const ra: LoiVung[] = [];
  const trongXa = (x: number, z: number) => trongDaGiac(x, z, vongXa) || vongXa.some((p, i) => {
    const q = vongXa[(i + 1) % vongXa.length];
    const dx = q[0] - p[0]; const dz = q[1] - p[1]; const l = dx * dx + dz * dz;
    const k = l ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l)) : 0;
    return Math.hypot(x - p[0] - k * dx, z - p[1] - k * dz) <= le;
  });
  for (const t of ds) {
    const ps = diemCua(t);
    if (!ps.length) continue;
    const ngoaiVanh = ps.find(([x, z]) => x < hop.x0 || x > hop.x1 || z < hop.z0 || z > hop.z1);
    if (ngoaiVanh) { ra.push({ id: t.id, loai: t.loai, ly: 'ngoai-vanh', x: ngoaiVanh[0], z: ngoaiVanh[1] }); continue; }
    if (CHI_TRONG_XA.has(t.loai)) {
      if (TUYEN.has(t.loai)) { if (!ps.some(([x, z]) => trongXa(x, z))) ra.push({ id: t.id, loai: t.loai, ly: 'ngoai-xa', x: ps[0][0], z: ps[0][1] }); continue; }
      const [cx, cz] = ps.length === 1 ? ps[0] : [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];
      if (!trongXa(cx, cz)) ra.push({ id: t.id, loai: t.loai, ly: 'ngoai-xa', x: cx, z: cz });
    }
  }
  return ra;
};

export const chuLoiVung = (l: LoiVung): string => (l.ly === 'ngoai-vanh'
  ? 'Ngoài vành đai 5 km - không có địa hình để sửa.'
  : 'Ngoài xã Núi Cấm chỉ được sửa độ cao, vùng, rải cây / đá, sơn đất - không đặt nhà, đường, công trình, mô hình.');
