/**
 * E6 (30/11/2026) - CHÍNH XÁC KIỂU AUTOCAD. Rà trước khi làm: bắt điểm nâng cao 7 loại + bật / tắt từng loại ĐÃ CÓ từ đợt 9 Q16
 * (`batDiem` / `LoaiBam`), căn / phân bố ĐÃ CÓ từ E2 (`phanBoDeu`), offset ĐƯỜNG có `lechDuong` / `duongSongSong`. Phần thiếu thật
 * và được kiểm ở đây: ô nhập số động (`docNhapSo`) + chia đoạn đều (`chiaDoan` / `chenDiemChia`). OFFSET KHÔNG làm lại: đường đã có
 * `duongSongSong` / `lechDuong`, vùng đã có `demVung` (buffer Minkowski của `vung-hinh.ts`, xử lý cả lỗ - tốt hơn vát nhọn tự viết).
 */
import { describe, expect, it } from 'vitest';
import { chenDiemChia, chiaDoan, docNhapSo, vectoHuong } from '../hinh-hoc-cad';
import type { Diem } from '../hinh-hoc-duong';

describe('E6 - ô nhập số động (docNhapSo)', () => {
  const truoc: Diem = [100, 200];

  it('hướng theo `huongDo`: 0 = Bắc (-z), 90 = Đông (+x), 180 = Nam, 270 = Tây', () => {
    const g = (d: Diem) => [Math.round(d[0]) + 0, Math.round(d[1]) + 0];   // `+ 0` bỏ -0 cho toEqual
    expect(g(vectoHuong(0))).toEqual([0, -1]);
    expect(g(vectoHuong(90))).toEqual([1, 0]);
    expect(g(vectoHuong(180))).toEqual([0, 1]);
    expect(g(vectoHuong(270))).toEqual([-1, 0]);
  });

  it('`1200,-350` = TỌA ĐỘ TUYỆT ĐỐI (không cần điểm trước)', () => {
    expect(docNhapSo('1200,-350')).toEqual({ diem: [1200, -350], dang: 'tuyet-doi' });
    expect(docNhapSo(' 1200 , -350 ')).toEqual({ diem: [1200, -350], dang: 'tuyet-doi' });
  });

  it('`@30,-10` = TƯƠNG ĐỐI so với điểm trước; thiếu điểm trước -> null', () => {
    expect(docNhapSo('@30,-10', { truoc })).toEqual({ diem: [130, 190], dang: 'tuong-doi' });
    expect(docNhapSo('@30,-10')).toBeNull();
  });

  it('`35<90` = CỰC (dài + góc) từ điểm trước; `@35<90` cũng vậy', () => {
    expect(docNhapSo('35<90', { truoc })).toEqual({ diem: [135, 200], dang: 'cuc' });
    expect(docNhapSo('@35<180', { truoc })).toEqual({ diem: [100, 235], dang: 'cuc' });
    expect(docNhapSo('35<90')).toBeNull();
  });

  it('một số trần = CHIỀU DÀI theo hướng con trỏ đang chỉ; thiếu `huong` -> null', () => {
    expect(docNhapSo('40', { truoc, huong: 90 })).toEqual({ diem: [140, 200], dang: 'dai' });
    expect(docNhapSo('12.5', { truoc, huong: 0 })).toEqual({ diem: [100, 187.5], dang: 'dai' });
    expect(docNhapSo('40', { truoc })).toBeNull();
  });

  it('chuỗi rác -> null (không bao giờ ra NaN lọt vào bản nháp)', () => {
    for (const x of ['', '  ', 'abc', '1,2,3', '1<2<3', '@', '1,', ',1', '1..2', '--5', '1,a']) expect(docNhapSo(x, { truoc, huong: 45 })).toBeNull();
  });
});

describe('E6 - chia đoạn đều (chiaDoan)', () => {
  const thang: Diem[] = [[0, 0], [100, 0]];
  const gap: Diem[] = [[0, 0], [60, 0], [60, 40]];   // dài 100

  it('N phần bằng nhau -> N-1 điểm chia, không gồm hai đầu', () => {
    expect(chiaDoan(thang, { phan: 4 })).toEqual([[25, 0], [50, 0], [75, 0]]);
    expect(chiaDoan(thang, { phan: 2 })).toEqual([[50, 0]]);
  });

  it('mỗi d mét -> điểm tại d, 2d, ... và KHÔNG có điểm trùng đầu cuối', () => {
    expect(chiaDoan(thang, { moi: 25 })).toEqual([[25, 0], [50, 0], [75, 0]]);
    expect(chiaDoan(thang, { moi: 100 })).toEqual([]);
    expect(chiaDoan(thang, { moi: 30 })).toEqual([[30, 0], [60, 0], [90, 0]]);
  });

  it('tuyến gấp khúc: điểm chia bám theo quãng đường, qua cả khúc gấp', () => {
    // Dài 60 + 40 = 100: nửa đường nằm giữa đoạn thẳng đầu, 3/4 nằm trên khúc đứng.
    expect(chiaDoan(gap, { phan: 2 })).toEqual([[50, 0]]);
    expect(chiaDoan(gap, { phan: 4 })).toEqual([[25, 0], [50, 0], [60, 15]]);
  });

  it('đầu vào vô lý -> mảng rỗng (không treo, không sinh triệu điểm)', () => {
    expect(chiaDoan([[0, 0]], { phan: 3 })).toEqual([]);
    expect(chiaDoan(thang, { phan: 1 })).toEqual([]);
    expect(chiaDoan(thang, { phan: 5000 })).toEqual([]);
    expect(chiaDoan(thang, { moi: 0 })).toEqual([]);
    expect(chiaDoan(thang, { moi: -5 })).toEqual([]);
    expect(chiaDoan(thang, { moi: 0.01 })).toEqual([]);
    expect(chiaDoan([[0, 0], [0, 0]], { phan: 2 })).toEqual([]);
  });
});

describe('E6 - chèn điểm chia vào tuyến (chenDiemChia)', () => {
  const thang: Diem[] = [[0, 0], [100, 0]];
  const gap: Diem[] = [[0, 0], [60, 0], [60, 40]];

  it('giữ nguyên hai đầu và mọi đỉnh gốc, chỉ THÊM điểm chia vào đúng chỗ', () => {
    expect(chenDiemChia(thang, { phan: 4 })).toEqual([[0, 0], [25, 0], [50, 0], [75, 0], [100, 0]]);
    expect(chenDiemChia(gap, { phan: 4 })).toEqual([[0, 0], [25, 0], [50, 0], [60, 0], [60, 15], [60, 40]]);
  });

  it('mốc trùng ĐỈNH GỐC thì bỏ, không sinh đỉnh trùng', () => {
    expect(chenDiemChia(gap, { moi: 20 })).toEqual([[0, 0], [20, 0], [40, 0], [60, 0], [60, 20], [60, 40]]);
    expect(chenDiemChia(gap, { phan: 2 })).toEqual([[0, 0], [50, 0], [60, 0], [60, 40]]);
  });

  it('đầu vào vô lý -> trả nguyên tuyến (không làm hỏng hình đang có)', () => {
    expect(chenDiemChia(thang, { phan: 1 })).toEqual(thang);
    expect(chenDiemChia(thang, { moi: 0 })).toEqual(thang);
    expect(chenDiemChia(thang, { phan: 5000 })).toEqual(thang);
    expect(chenDiemChia([[5, 5]], { phan: 3 })).toEqual([[5, 5]]);
  });
});
