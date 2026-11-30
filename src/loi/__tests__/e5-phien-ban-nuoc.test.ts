/**
 * E5 (29/11/2026). Dòng phase ghi "chốt lại phạm vi khi tới" - rà ra 3 trong 4 hạng mục ĐÃ CÓ (heightmap PNG 16-bit + .pgw ở đợt 9
 * Q14, mực nước hồ ở Q11, tự lưu IndexedDB + hàng đợi gửi duyệt ngoại tuyến ở Q18), nên E5 chỉ làm hai phần còn thiếu thật:
 *   1. THẢ NƯỚC THEO MỰC (`src/loi/tha-nuoc.ts`): vùng ngập tính từ địa hình, có vòng lỗ cho đảo và cờ `tran`.
 *   2. SO SÁNH HAI PHIÊN BẢN + TRƯỚC / SAU theo trường (`demDoi`, `truongDoi` trong `src/loi/phien-ban.ts`) - trước đây chỉ so
 *      được một phiên bản với bản nháp / bản đang dùng, và chỉ thấy tên đối tượng chứ không thấy trường nào đổi.
 */
import { describe, expect, it } from 'vitest';
import { dienTichKyVong, thaNuoc } from '../tha-nuoc';
import { demDoi, soSanhPhienBan, truongDoi, type DoiTuongDoi } from '../phien-ban';

/** Lưới 9 x 9, bước 10 m, gốc (0, 0). `thap` = tập ô (cột, hàng) có cao độ 0; còn lại 10 m. */
const luoi = { x0: 0, z0: 0, buoc: 10, cot: 9, hang: 9 };
const dat = (thap: ReadonlyArray<[number, number]>) => (x: number, z: number) => (thap.some(([c, h]) => c * 10 === x && h * 10 === z) ? 0 : 10);
const o33: Array<[number, number]> = [];
for (let c = 3; c <= 5; c += 1) for (let h = 3; h <= 5; h += 1) o33.push([c, h]);

describe('E5 - thả nước theo mực (TER-09)', () => {
  it('lòng chảo 3 x 3 -> vùng ngập 9 mắt, viền là hình vuông bao đúng, không tràn', () => {
    const r = thaNuoc(dat(o33), luoi, [40, 40], 1);
    expect(r).not.toBeNull();
    expect(r!.soMat).toBe(9);
    expect(r!.dienTich).toBe(900);
    expect(r!.tran).toBe(false);
    expect(r!.lyDo).toBeNull();
    expect(r!.muc).toBe(1);
    expect(r!.lo).toEqual([]);
    const xs = r!.vong.map((p) => p[0]); const zs = r!.vong.map((p) => p[1]);
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([25, 55, 25, 55]);
    expect(r!.vong.length).toBeLessThanOrEqual(6);        // viền vuông đã gọn, không còn bậc thang
    expect(dienTichKyVong(r!.vong)).toBeGreaterThan(0);   // vòng ngoài luôn trả về chiều dương
  });

  it('đảo nhô lên giữa lòng chảo -> một vòng LỖ, diện tích chỉ tính mắt thật sự ngập', () => {
    const vong5 = o33.slice();
    for (let c = 2; c <= 6; c += 1) for (let h = 2; h <= 6; h += 1) if (!vong5.some(([a, b]) => a === c && b === h)) vong5.push([c, h]);
    const khongCoTam = vong5.filter(([c, h]) => !(c === 4 && h === 4));
    const r = thaNuoc(dat(khongCoTam), luoi, [20, 20], 1);
    expect(r).not.toBeNull();
    expect(r!.soMat).toBe(24);
    expect(r!.lo).toHaveLength(1);
    expect(dienTichKyVong(r!.lo[0])).toBeLessThan(0);     // lỗ quay chiều ngược vòng ngoài
  });

  it('điểm thả cao hơn mực -> null (không tạo hồ rỗng)', () => {
    expect(thaNuoc(dat(o33), luoi, [0, 0], 1)).toBeNull();
    expect(thaNuoc(() => 0, { ...luoi, cot: 1 }, [0, 0], 1)).toBeNull();
    expect(thaNuoc(() => 0, luoi, [999, 999], 1)).toBeNull();
  });

  it('nước chạm BIÊN lưới -> tran = true, lyDo = "bien"', () => {
    const r = thaNuoc(() => 0, luoi, [40, 40], 1);
    expect(r!.tran).toBe(true);
    expect(r!.lyDo).toBe('bien');
    expect(r!.soMat).toBe(81);
  });

  it('quá hạn số mắt -> dừng sớm, lyDo = "han" (studio báo đúng nguyên nhân, không gộp với chạm biên)', () => {
    const r = thaNuoc(() => 0, luoi, [40, 40], 1, 10);
    expect(r!.tran).toBe(true);
    expect(r!.lyDo).toBe('han');
    expect(r!.soMat).toBeLessThanOrEqual(11);
  });
});

describe('E5 - so sánh hai phiên bản: đếm + trước / sau theo trường', () => {
  const op = (id: string, cao: number, ten = 'Nhà A') => ({ loai: 'them-nha' as const, id, kieuNha: 'nha' as const, cao, vong: [[0, 0], [1, 0], [1, 1]] as Array<[number, number]>, ten });
  const cu = [op('nha-1', 6), op('nha-2', 4)];
  const moi = [op('nha-1', 9, 'Nhà A mới'), op('nha-3', 3)];

  it('demDoi đếm đúng thêm / sửa / xóa', () => {
    const d = soSanhPhienBan(cu as never, moi as never);
    expect(demDoi(d)).toEqual({ them: 1, sua: 1, xoa: 1 });
    expect(demDoi([])).toEqual({ them: 0, sua: 0, xoa: 0 });
  });

  it('truongDoi chỉ nêu TRƯỜNG đã đổi, kèm giá trị trước và sau', () => {
    const d = soSanhPhienBan(cu as never, moi as never).find((x) => x.kieu === 'sua')!;
    const td = truongDoi(d);
    expect(td.map((x) => x.khoa)).toEqual(['cao', 'ten']);
    expect(td.find((x) => x.khoa === 'cao')).toEqual({ khoa: 'cao', truoc: '6', sau: '9' });
    expect(td.find((x) => x.khoa === 'ten')).toEqual({ khoa: 'ten', truoc: '"Nhà A"', sau: '"Nhà A mới"' });
  });

  it('đối tượng mới / bị xóa: mọi trường hiện một bên, bên kia là null', () => {
    const ds = soSanhPhienBan(cu as never, moi as never);
    const them = truongDoi(ds.find((x) => x.kieu === 'them')!);
    expect(them.every((x) => x.truoc === null && x.sau !== null)).toBe(true);
    const xoa = truongDoi(ds.find((x) => x.kieu === 'xoa')!);
    expect(xoa.every((x) => x.sau === null && x.truoc !== null)).toBe(true);
  });

  it('giá trị quá dài bị cắt; chuỗi không phải đối tượng (nhiều thao tác cùng id) -> mảng rỗng', () => {
    const d: DoiTuongDoi = { ma: 'x', kieu: 'sua', loai: 'them-nha', truoc: JSON.stringify({ v: 'a'.repeat(300) }), sau: JSON.stringify({ v: 'b'.repeat(300) }) };
    const td = truongDoi(d, 20);
    expect(td[0].truoc!.endsWith('...')).toBe(true);
    expect(td[0].truoc!.length).toBe(23);
    expect(truongDoi({ ma: 'y', kieu: 'sua', loai: 'them', truoc: '[{"a":1}]', sau: '[{"a":2}]' })).toEqual([]);
    expect(truongDoi({ ma: 'z', kieu: 'sua', loai: 'them', truoc: 'hong', sau: 'hong2' })).toEqual([]);
  });
});
