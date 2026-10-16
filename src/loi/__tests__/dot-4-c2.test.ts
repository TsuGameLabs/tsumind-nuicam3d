/** Đợt 4, Phase C2: cron đồng bộ bản công khai từ máy chủ UBND vào D1 - ba luật an toàn. */
import { describe, expect, it } from 'vitest';
import { dongBo, docPhanHoiCu, loGhi, maBam, type CsdlGhi, type Lenh } from '../../../workers/api/src/dong-bo';

const PH = {
  status: 'success',
  data: {
    diaDanh: [
      { ma: 'a', ten: 'Chùa', loai: 'chua', viDo: 10.5, kinhDo: 105, moTa: null, lienKet: 'https://x.vn/a' },
      { ma: 'a', ten: 'Trùng mã', loai: 'chua', viDo: 10.5, kinhDo: 105 },
      { ma: 'b', ten: 'Hỏng toạ độ', loai: 'chua', viDo: 'x', kinhDo: 105 },
      { ma: 'c', ten: 'Liên kết độc', loai: 'cho', viDo: 10.4, kinhDo: 105.1, lienKet: 'javascript:alert(1)' },
    ],
    donVi: [{ ma: 'dv-1', ten: 'UBND', kieu: 'tru-so', viDo: 10.48, kinhDo: 105.02, sdt: null, nhanSu: [{ hoTen: 'A', chucVu: 'CT', sdt: null }, { hoTen: '' }] }],
    cskv: ['Chào'],
  },
};

const csdlGia = (ch: Record<string, string> = {}) => {
  const lo: Lenh[][] = [];
  const db: CsdlGhi = {
    tatCa: async () => Object.entries(ch).map(([khoa, giaTri]) => ({ khoa, giaTri })) as never,
    chayLo: async (l) => { lo.push(l); },
  };
  return { db, lo };
};

describe('đọc phản hồi máy chủ cũ', () => {
  it('bỏ dòng hỏng / trùng mã / liên kết không phải http(s); giữ nhân sự có tên', () => {
    const d = docPhanHoiCu(PH)!;
    expect(d.diaDanh.map((x) => x.ma)).toEqual(['a', 'c']);
    expect(d.diaDanh[1].lienKet).toBeNull();
    expect(d.donVi[0].nhanSu).toEqual([{ hoTen: 'A', chucVu: 'CT', sdt: null }]);
    expect(d.cskv).toEqual(['Chào']);
    expect(d.cauMau).toBeNull();
  });
  it('luật 1: sai hình dạng / không có địa danh hợp lệ -> null', () => {
    for (const x of [null, {}, { data: [] }, { data: { diaDanh: [] } }, { data: { diaDanh: [{ ma: 'x' }] } }, 'html']) expect(docPhanHoiCu(x)).toBeNull();
  });
  it('mã băm ổn định, đổi khi dữ liệu đổi', () => {
    const d = docPhanHoiCu(PH)!;
    expect(maBam(d)).toBe(maBam(docPhanHoiCu(PH)!));
    expect(maBam({ ...d, cskv: ['Khác'] })).not.toBe(maBam(d));
  });
});

describe('một lượt đồng bộ', () => {
  it('ghi MỘT lô: xoá + chèn, thứ tự theo máy chủ cũ, cấu hình vắng thì xoá khoá, có nhật ký', async () => {
    const { db, lo } = csdlGia();
    expect(await dongBo(db, async () => PH)).toBe('da-ghi');
    expect(lo).toHaveLength(1);
    const sql = lo[0].map((l) => l.sql);
    expect(sql.slice(0, 3)).toEqual(['DELETE FROM nhan_su', 'DELETE FROM don_vi', 'DELETE FROM dia_danh']);
    expect(sql.filter((s) => s.startsWith('INSERT INTO dia_danh'))).toHaveLength(2);
    expect(lo[0].find((l) => l.sql.startsWith('INSERT INTO dia_danh') && l.thamSo[0] === 'c')?.thamSo[7]).toBe(10);
    expect(lo[0].some((l) => l.sql.startsWith('DELETE FROM cau_hinh') && l.thamSo[0] === 'cau_mau')).toBe(true);
    expect(sql.at(-1)).toContain('INSERT INTO nhat_ky');
  });
  it('luật 1: máy chủ cũ lỗi / trả rác -> KHÔNG ghi gì', async () => {
    for (const lay of [async () => { throw new Error('502'); }, async () => ({ data: { diaDanh: [] } })]) {
      const { db, lo } = csdlGia();
      expect(await dongBo(db, lay)).toBe('hong');
      expect(lo).toHaveLength(0);
    }
  });
  it('luật 2: công tắc tắt -> dừng, không cả gọi máy chủ cũ', async () => {
    const { db, lo } = csdlGia({ dong_bo_tu_ubnd: '0' });
    let goi = 0;
    expect(await dongBo(db, async () => { goi += 1; return PH; })).toBe('tat');
    expect(goi + lo.length).toBe(0);
  });
  it('luật 3: không đổi -> không ghi', async () => {
    const { db, lo } = csdlGia({ dong_bo_bam: maBam(docPhanHoiCu(PH)!) });
    expect(await dongBo(db, async () => PH)).toBe('khong-doi');
    expect(lo).toHaveLength(0);
  });
  it('lô ghi lưu mã băm mới', () => {
    const d = docPhanHoiCu(PH)!;
    expect(loGhi(d, 'h1').some((l) => l.thamSo[0] === 'dong_bo_bam' && l.thamSo[1] === 'h1')).toBe(true);
  });
});
