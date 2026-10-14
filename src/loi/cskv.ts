/**
 * CẢNH SÁT KHU VỰC (đợt 3 ngày 14/10/2026, Phase 12 - đợt 2 P5.2) - phần THUẦN.
 * CSKV đứng ở cổng trụ sở UBND xã, văn phòng ấp, công an xã (địa danh loại `co-quan` / `cong-an`). Người chơi tới gần thì CSKV chào
 * điều lệnh rồi giữ khoảng cách TRÒ CHUYỆN `KC_TRO_CHUYEN` (người chơi không đi xuyên qua được), hộp hội thoại hiện lần lượt các câu:
 * hướng dẫn thủ tục hành chính, tuyên truyền pháp luật, và dòng "Tính năng này đang được xây dựng và phát triển.".
 * Nội dung mặc định ở đây; quản trị viên thay được ở `quantri./cms/map-3d` (trường `cskv` của `/api/ban-do-3d/public`, Phase 15).
 */
export const KC_TRO_CHUYEN = 1.6;
export const TAM_MO_HOI_THOAI = 3.2;
export const LOAI_CO_CSKV = ['co-quan', 'cong-an'] as const;

export const CAU_MAC_DINH: string[] = [
  'Chào bạn! Tôi là cảnh sát khu vực xã Núi Cấm.',
  'Đăng ký thường trú, tạm trú, khai báo lưu trú: bạn có thể nộp trực tuyến trên Cổng dịch vụ công hoặc ứng dụng VNeID, không cần tới trụ sở.',
  'Làm căn cước: mang theo giấy tờ cũ tới công an xã; trẻ dưới 14 tuổi có thể làm qua VNeID của cha mẹ.',
  'Đi xe máy nhớ đội mũ bảo hiểm cài quai đúng cách. Đã uống rượu bia thì không lái xe.',
  'Cảnh giác lừa đảo qua điện thoại: công an không bao giờ yêu cầu chuyển tiền qua điện thoại.',
  'Tính năng này đang được xây dựng và phát triển.',
];

/** Đẩy người chơi ra ngoài bán kính trò chuyện quanh CSKV (không đi xuyên). Trả vị trí mới hoặc null nếu không phải đẩy. THUẦN. */
export const giuKhoangCach = (p: { x: number; z: number }, c: { x: number; z: number }, kc = KC_TRO_CHUYEN): { x: number; z: number } | null => {
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  const d = Math.hypot(dx, dz);
  if (d >= kc) return null;
  const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [1, 0];
  return { x: c.x + ux * kc, z: c.z + uz * kc };
};

/** Chọn câu nói thứ `k` (vòng lại), bỏ câu rỗng; nội dung từ máy chủ (nếu có) thay mặc định. THUẦN. */
export const cauThu = (k: number, tuMayChu?: readonly string[] | null): string => {
  const ds = (tuMayChu && tuMayChu.filter((c) => c.trim()).length ? tuMayChu : CAU_MAC_DINH).filter((c) => c.trim());
  return ds[((k % ds.length) + ds.length) % ds.length];
};
