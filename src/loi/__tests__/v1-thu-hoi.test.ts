import { GOC_STUDIO } from '../ten-mien';
/** Website ngoài bất kỳ - từ 12/11/2026 không khách nhúng ngoài nào được phép (`NGUON_NHUNG_NGOAI` rỗng). */
const KHACH_NGOAI = 'https://khach-ngoai.example';
import { describe, expect, it } from 'vitest';
import { cho3dTheoNguon, docCauHinhUrl, vietCauHinhUrl } from '../nhung';
import { urlNhung } from '../../../sdk/ban-do-xa';

describe('V1 - thu hồi 3D khỏi bên nhúng', () => {
  it('3d=0: không 3D, không chơi, bỏ qua che-do=3d; ghi URL giữ được', () => {
    const c = docCauHinhUrl(new URLSearchParams('3d=0&che-do=3d'));
    expect(c.ba).toBe(false); expect(c.cheDo).toBe('2d'); expect(c.choi).toBe(false);
    expect(docCauHinhUrl(new URLSearchParams('')).ba).toBe(true);
    expect(vietCauHinhUrl({ ba: false })).toContain('3d=0');
    expect(urlNhung({ ba: false })).toContain('3d=0');
    expect(urlNhung({ cheDo: '3d' })).not.toContain('3d=0');
  });
  it('3D chỉ khi mở trực tiếp hoặc khung của studio / localhost; nguồn lạ / không rõ = 2D', () => {
    expect(cho3dTheoNguon(false, undefined)).toBe(true);
    expect(cho3dTheoNguon(true, 'https://studio-ban-do-3d.tsudev.com')).toBe(true);
    expect(cho3dTheoNguon(true, 'http://localhost:3010')).toBe(true);
    expect(cho3dTheoNguon(true, KHACH_NGOAI)).toBe(false);
    expect(cho3dTheoNguon(true, 'null')).toBe(false);
    expect(cho3dTheoNguon(true, undefined)).toBe(false);
    expect(cho3dTheoNguon(true, 'https://studio-ban-do-3d.tsudev.com.evil.com')).toBe(false);
  });
});
