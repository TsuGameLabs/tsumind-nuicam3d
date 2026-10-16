/** Đợt 4, Phase E2: chấm lại sự kiện phía máy chủ - đáp án gốc, trần ngày, kẹp tốc độ, mỗi câu một lần, cấp từ XP. */
import { describe, expect, it } from 'vitest';
import { TRAN, capTuXp, chamLo, docLo, type NguCanhCham } from '../../../workers/api/src/so-cai';
import { dauNgayVn } from '../../../workers/api/src/diem';

const T0 = Date.UTC(2026, 9, 16, 3, 0, 0);
const ng = (o: Partial<NguCanhCham> = {}): NguCanhCham => ({ dapAn: new Map([['mu', { dapAn: 0, doKho: 2 }], ['khoa', { dapAn: 1, doKho: 3 }]]), homNay: { thuong: 0, met: 0 }, daTraLoi: new Set(), quangDuongTruoc: null, ...o });
const id = (n: number) => `sukien-${String(n).padStart(4, '0')}`;

describe('đọc lô', () => {
  it('bỏ sự kiện hỏng / tương lai / quá 7 ngày / mã xấu; sắp theo thời gian; trần lô', () => {
    const lo = docLo({ suKien: [
      { id: id(2), loai: 'tra-loi', luc: T0, cauHoi: 'mu', chon: 0 },
      { id: id(1), loai: 'quang-duong', luc: T0 - 1000, met: 200, laiXe: true },
      { id: 'x', loai: 'tra-loi', luc: T0, cauHoi: 'mu', chon: 0 },
      { id: id(3), loai: 'tra-loi', luc: T0 + 3600_000, cauHoi: 'mu', chon: 0 },
      { id: id(4), loai: 'vi-pham', luc: T0 - 8 * 86_400_000, kieu: 'leo-via-he' },
      { id: id(5), loai: 'la', luc: T0 },
    ] }, T0);
    expect(lo.map((x) => x.id)).toEqual([id(1), id(2)]);
    expect(docLo({ suKien: Array.from({ length: 500 }, (_, i) => ({ id: id(i), loai: 'vi-pham', luc: T0, kieu: 'a' })) }, T0)).toHaveLength(TRAN.loSuKien);
  });
});

describe('chấm lại', () => {
  it('đúng: thưởng 10 x độ khó + 5 XP; sai: chỉ XP; câu lạ: không gì cả', () => {
    const bt = chamLo([{ id: id(1), loai: 'tra-loi', luc: T0, cauHoi: 'mu', chon: 0 }, { id: id(2), loai: 'tra-loi', luc: T0, cauHoi: 'khoa', chon: 0 }, { id: id(3), loai: 'tra-loi', luc: T0, cauHoi: 'la', chon: 0 }], ng());
    expect(bt).toEqual([
      { suKien: id(1), loai: 'xp', diem: 5, lyDo: 'tra-loi:mu' }, { suKien: `${id(1)}:t`, loai: 'thuong', diem: 20, lyDo: 'dung:mu' },
      { suKien: id(2), loai: 'xp', diem: 5, lyDo: 'tra-loi:khoa' },
    ]);
  });
  it('mỗi câu chỉ được thưởng MỘT lần (kể cả câu đã trả lời đúng ở lượt trước)', () => {
    const a = chamLo([{ id: id(1), loai: 'tra-loi', luc: T0, cauHoi: 'mu', chon: 0 }, { id: id(2), loai: 'tra-loi', luc: T0, cauHoi: 'mu', chon: 0 }], ng());
    expect(a.filter((b) => b.loai === 'thuong')).toHaveLength(1);
    expect(chamLo([{ id: id(3), loai: 'tra-loi', luc: T0, cauHoi: 'mu', chon: 0 }], ng({ daTraLoi: new Set(['mu']) })).filter((b) => b.loai === 'thuong')).toHaveLength(0);
  });
  it('trần thưởng ngày', () => {
    const bt = chamLo([{ id: id(1), loai: 'tra-loi', luc: T0, cauHoi: 'khoa', chon: 1 }], ng({ homNay: { thuong: TRAN.thuongNgay - 12, met: 0 } }));
    expect(bt.find((b) => b.loai === 'thuong')?.diem).toBe(12);
  });
  it('quãng đường: kẹp theo 35 m/s giữa hai sự kiện + trần 50 km; +2 XP mỗi km; lái xe +1 ý thức mỗi 2 km; ghi số mét đã kẹp', () => {
    const n = ng({ quangDuongTruoc: T0 - 10_000 });
    const bt = chamLo([{ id: id(1), loai: 'quang-duong', luc: T0, met: 5000, laiXe: true }], n);
    expect(bt.find((b) => b.lyDo.startsWith('qd:'))?.lyDo).toBe('qd:350'); // 10 s x 35 m/s
    expect(n.homNay.met).toBe(350);
    const dai = ng({ quangDuongTruoc: T0 - 3600_000, homNay: { thuong: 0, met: 1900 } });
    const b2 = chamLo([{ id: id(2), loai: 'quang-duong', luc: T0, met: 2200, laiXe: true }], dai);
    expect(b2.find((b) => b.loai === 'xp' && b.diem > 0)?.diem).toBe(6); // 1,9 km -> 4,1 km: qua 3 mốc km
    expect(b2.find((b) => b.loai === 'y-thuc')?.diem).toBe(1); // qua mốc 2 km (4 km)
    const tran = ng({ quangDuongTruoc: T0 - 3600_000, homNay: { thuong: 0, met: TRAN.metNgay - 100 } });
    expect(chamLo([{ id: id(3), loai: 'quang-duong', luc: T0, met: 2000, laiXe: false }], tran).find((b) => b.lyDo.startsWith('qd:'))?.lyDo).toBe('qd:100');
  });
  it('vi phạm: -3 ý thức', () => {
    expect(chamLo([{ id: id(1), loai: 'vi-pham', luc: T0, kieu: 'qua-toc-do' }], ng())).toEqual([{ suKien: id(1), loai: 'y-thuc', diem: -3, lyDo: 'vi-pham:qua-toc-do' }]);
  });
});

describe('cấp + ngày', () => {
  it('cấp từ XP', () => {
    expect(capTuXp(0)).toEqual({ cap: 0, conThieu: 50 });
    expect(capTuXp(50).cap).toBe(1);
    expect(capTuXp(149).cap).toBe(1);
    expect(capTuXp(150).cap).toBe(2);
  });
  it('đầu ngày theo giờ Việt Nam', () => {
    expect(new Date(dauNgayVn(Date.UTC(2026, 9, 16, 16, 59))).toISOString()).toBe('2026-10-15T17:00:00.000Z');
    expect(new Date(dauNgayVn(Date.UTC(2026, 9, 16, 17, 1))).toISOString()).toBe('2026-10-16T17:00:00.000Z');
  });
});
