/**
 * MP2 (18/11/2026) - ĐI CHUNG XE: máy trạng thái thuần `src/loi/di-cung.ts`. Phủ MỌI cặp yêu cầu / trả lời / hết hạn / mất
 * kết nối theo kế hoạch 11/11 mục 5 dòng MP2, thêm bảng chỗ ngồi, chỗ rời xe ở lề phải và quyền vật lý của tài xế.
 */
import { describe, expect, it } from 'vitest';
import {
  CAC_YEU_CAU, CHO_HOI, TT_DI_CUNG, type KetQuaDiCung, type MaYeuCau, type SuKienDiCung, type TrangThaiDiCung,
  buocDiCung, cauHoi, choTrong, choTrongPt, choTrongTai, choXe, diemRoiXe, duocGui, duocNhan, giayConLai, maChuXe,
  nhanYeuCau, ptDiCung, quyenVatLy, soChoKhach, viTriCho,
} from '../di-cung';
import { CAC_LOAI_XE, KICH_XE, laHaiBanh, type LoaiXe } from '../phuong-tien';
import { TU_DIEN_EN } from '../tu-dien-en';
import { MA_DI_CUNG, kiemTin } from '../../../workers/phong/src/loc';

/**
 * Mọi lượt chuyển trạng thái mà bài thử này đã chạy - dùng để soát BẢN DỊCH của câu báo (câu báo đi qua biến nên phép thử
 * `giai-doan-3b` quét `t('...')` không thấy). Mỗi lượt `buocDiCung` ở đây đều ghi vào đây.
 */
const QUET_VIEC: KetQuaDiCung[] = [];

/** `buocDiCung` có GHI LẠI kết quả (cho phép soát bản dịch ở cuối tệp). */
const buoc = (tt: TrangThaiDiCung, sk: SuKienDiCung): KetQuaDiCung => { const kq = buocDiCung(tt, sk); QUET_VIEC.push(kq); return kq; };
/** Chạy một chuỗi sự kiện, trả trạng thái cuối + mọi việc đã sinh. */
const chay = (tt0: TrangThaiDiCung, ds: SuKienDiCung[]): KetQuaDiCung => {
  let tt = tt0;
  const viec: KetQuaDiCung['viec'] = [];
  for (const sk of ds) { const kq = buoc(tt, sk); tt = kq.tt; viec.push(...kq.viec); }
  return { tt, viec };
};
const dangLai = (loai: LoaiXe = 'o-to'): TrangThaiDiCung => buoc(TT_DI_CUNG, { k: 'lai', loai }).tt;
/** Mình là khách ngồi chỗ `cho` trên xe của `chu` (qua đường lời MỜI - không tự đặt trạng thái). */
const dangKhach = (chu = 7, loai: LoaiXe = 'o-to', cho = 1): TrangThaiDiCung =>
  chay(TT_DI_CUNG, [{ k: 'nhan', ma: 'moi', id: chu, cho, loai, luc: 0 }, { k: 'dap', ok: true }]).tt;

describe('MP2 - chỗ ngồi trên xe', () => {
  it('số chỗ đúng tên xe; chỗ 0 là tay lái; chỗ 1 trùng ghế khách đợt 9 Q5', () => {
    expect(choXe('o-to')).toHaveLength(7);
    expect(choXe('xe-khach')).toHaveLength(16);
    expect(choXe('xe-dien')).toHaveLength(6);
    expect(choXe('xe-may')).toHaveLength(2);
    for (const loai of CAC_LOAI_XE) {
      const ds = choXe(loai);
      expect(ds[0].lai).toBe(true);
      expect(ds[0].x).toBe(0);
      expect(ds.slice(1).every((c) => !c.lai)).toBe(true);
      expect(soChoKhach(loai)).toBe(ds.length - 1);
      // Mọi chỗ nằm TRONG thân xe (không ai ngồi lơ lửng ngoài xe).
      for (const c of ds) {
        expect(Math.abs(c.x)).toBeLessThanOrEqual(KICH_XE[loai].rong / 2 + 0.01);
        expect(c.z).toBeLessThanOrEqual(KICH_XE[loai].dai * 0.8);
      }
      // Không hai chỗ trùng nhau.
      const kho = new Set(ds.map((c) => `${c.x.toFixed(2)}|${c.z.toFixed(2)}`));
      expect(kho.size).toBe(ds.length);
    }
    expect(laHaiBanh('xe-may')).toBe(true);
    expect(choXe('xe-may')[1].nhan).toBe('Yên sau');
  });
  it('vị trí chỗ quay theo hướng xe; chỗ ngoài khoảng bị kẹp', () => {
    const p = viTriCho({ x: 10, z: 10, h: 0 }, 'o-to', 1);
    expect(p.x).toBeGreaterThan(10); // mũi xe -Z: bên phải tài xế là +X
    const q = viTriCho({ x: 10, z: 10, h: Math.PI / 2 }, 'o-to', 1);
    expect(q.z).toBeLessThan(10);
    expect(viTriCho({ x: 0, z: 0, h: 0 }, 'o-to', 99)).toEqual(viTriCho({ x: 0, z: 0, h: 0 }, 'o-to', 6));
    expect(viTriCho({ x: 0, z: 0, h: 0 }, 'o-to', 0)).toEqual({ x: 0, z: 0, y: choXe('o-to')[0].y });
  });
  it('`pt` mang số chỗ, bản cũ `cung-<mã>` đọc thành chỗ 1', () => {
    expect(ptDiCung(1234567, 4)).toBe('cung-1234567-4');
    expect(maChuXe(ptDiCung(1234567, 4))).toBe(1234567);
    expect(choTrongPt(ptDiCung(1234567, 4))).toBe(4);
    expect(maChuXe('cung-42')).toBe(42);
    expect(choTrongPt('cung-42')).toBe(1);
    expect(maChuXe('o-to')).toBe(null);
    expect(ptDiCung(5, 0)).toBe('cung-5-1');
    // Gói nhị phân MP1 chỉ cho chuỗi [a-z0-9-] <= 20 ký tự.
    expect(ptDiCung(9999999999, 15)).toMatch(/^[a-z0-9-]{1,20}$/);
  });
});

describe('MP2 - rời xe ở lề phải', () => {
  it('luôn ở bên phụ, lùi về sau xe xa dần theo tốc độ, nhanh thì lăn', () => {
    const cham = diemRoiXe({ x: 0, z: 0, h: 0 }, 'o-to', 0);
    expect(cham.x).toBeCloseTo(KICH_XE['o-to'].rong / 2 + 0.75, 5); // bên phải
    expect(cham.z).toBeGreaterThan(0); // sau xe (mũi -Z)
    expect(cham.lan).toBe(false);
    const nhanh = diemRoiXe({ x: 0, z: 0, h: 0 }, 'o-to', 20);
    expect(nhanh.z).toBeGreaterThan(cham.z);
    expect(nhanh.lan).toBe(true);
    expect(diemRoiXe({ x: 0, z: 0, h: 0 }, 'o-to', -20).lan).toBe(true); // lùi nhanh cũng lăn
    // Xe quay 180 độ: lề phải đổi sang -X, phía sau đổi sang -Z.
    const quay = diemRoiXe({ x: 0, z: 0, h: Math.PI }, 'o-to', 0);
    expect(quay.x).toBeLessThan(0);
    expect(quay.z).toBeLessThan(0);
    // Xe càng to thì bước ra càng xa thân xe.
    expect(diemRoiXe({ x: 0, z: 0, h: 0 }, 'xe-khach', 0).x).toBeGreaterThan(cham.x);
  });
});

describe('MP2 - luật gửi / nhận theo vai', () => {
  it('đi bộ chỉ XIN; tài xế chỉ MỜI / nhường lái; khách xin đổi lái / đổi ghế / đề nghị dừng', () => {
    const ngoai = TT_DI_CUNG;
    expect(CAC_YEU_CAU.filter((m) => duocGui(ngoai, m))).toEqual(['xin']);
    expect(CAC_YEU_CAU.filter((m) => duocGui(dangLai(), m))).toEqual(['moi']);
    const lai2 = buoc(dangLai(), { k: 'khach-len', id: 3, cho: 1 }).tt;
    expect(CAC_YEU_CAU.filter((m) => duocGui(lai2, m))).toEqual(['moi', 'doi-lai']);
    expect(CAC_YEU_CAU.filter((m) => duocGui(dangKhach(), m))).toEqual(['doi-lai', 'doi-cho', 'dung']);
  });
  it('đang chờ trả lời thì không gửi thêm (một yêu cầu một lúc)', () => {
    const sau = chay(TT_DI_CUNG, [{ k: 'gui', ma: 'xin', id: 9, luc: 0 }, { k: 'gui', ma: 'xin', id: 10, luc: 100 }]);
    expect(sau.tt.gui?.id).toBe(9);
    expect(sau.viec.filter((v) => v.v === 'gui')).toHaveLength(1);
    expect(sau.viec.some((v) => v.v === 'bao')).toBe(true);
  });
  it('yêu cầu sai vai bị TỪ CHỐI ngay, không hiện hộp', () => {
    const sai: Array<[TrangThaiDiCung, MaYeuCau]> = [
      [TT_DI_CUNG, 'xin'], [TT_DI_CUNG, 'dung'], [TT_DI_CUNG, 'doi-cho'], [dangLai(), 'moi'], [dangLai(), 'doi-lai'],
      [dangKhach(), 'xin'], [dangKhach(), 'dung'], [dangKhach(), 'moi'],
    ];
    for (const [tt, ma] of sai) {
      const kq = buoc(tt, { k: 'nhan', ma, id: 99, luc: 0 });
      expect(duocNhan(tt, ma, 99)).toBe(false);
      expect(kq.tt.den).toBe(null);
      expect(kq.viec).toEqual([{ v: 'dap', den: 99, ma, ok: false, cho: 0, loai: null }]);
    }
  });
  it('hai lời cùng lúc: lời cũ bị từ chối, hộp hiện lời mới', () => {
    const kq = chay(dangLai(), [{ k: 'nhan', ma: 'xin', id: 2, luc: 0 }, { k: 'nhan', ma: 'xin', id: 3, luc: 50 }]);
    expect(kq.tt.den?.id).toBe(3);
    expect(kq.viec).toContainEqual({ v: 'dap', den: 2, ma: 'xin', ok: false, cho: 0, loai: null });
  });
});

describe('MP2 - xin đi cùng (cả hai chiều trả lời)', () => {
  it('xin -> chấp nhận: khách ngồi chỗ trống nhỏ nhất, người xin lên xe', () => {
    const chu = chay(dangLai(), [{ k: 'nhan', ma: 'xin', id: 5, luc: 0 }, { k: 'dap', ok: true }]);
    expect(chu.tt.khach).toEqual([{ id: 5, cho: 1 }]);
    expect(chu.viec).toContainEqual({ v: 'dap', den: 5, ma: 'xin', ok: true, cho: 1, loai: 'o-to' });
    const khach = chay(TT_DI_CUNG, [{ k: 'gui', ma: 'xin', id: 5, luc: 0 }, { k: 'tra-loi', ma: 'xin', id: 5, ok: true, cho: 1, loai: 'o-to' }]);
    expect(khach.tt).toMatchObject({ vai: 'khach', chu: 5, loai: 'o-to', cho: 1, gui: null });
    expect(khach.viec).toContainEqual({ v: 'len-xe', chu: 5, loai: 'o-to', cho: 1 });
  });
  it('xin -> từ chối: không lên xe, có thông báo', () => {
    const kq = chay(TT_DI_CUNG, [{ k: 'gui', ma: 'xin', id: 5, luc: 0 }, { k: 'tra-loi', ma: 'xin', id: 5, ok: false }]);
    expect(kq.tt.vai).toBe('ngoai');
    expect(kq.tt.gui).toBe(null);
    expect(kq.viec.some((v) => v.v === 'bao')).toBe(true);
    expect(kq.viec.some((v) => v.v === 'len-xe')).toBe(false);
  });
  it('công tắc "cho tự lên xe": nhận NGAY không hỏi; hết chỗ thì từ chối kèm lý do', () => {
    const tt = chay(dangLai('xe-may'), [{ k: 'cho-tu-len', bat: true }, { k: 'nhan', ma: 'xin', id: 4, luc: 0 }]);
    expect(tt.tt.den).toBe(null);
    expect(tt.tt.khach).toEqual([{ id: 4, cho: 1 }]);
    expect(tt.viec).toContainEqual({ v: 'dap', den: 4, ma: 'xin', ok: true, cho: 1, loai: 'xe-may' });
    const het = buoc(tt.tt, { k: 'nhan', ma: 'xin', id: 6, luc: 10 });
    expect(het.tt.khach).toHaveLength(1);
    expect(het.viec).toContainEqual({ v: 'dap', den: 6, ma: 'xin', ok: false, cho: 0, loai: 'xe-may' });
  });
  it('hết chỗ thì không MỜI được nữa; chỗ trống là chỗ nhỏ nhất còn lại', () => {
    let tt = dangLai('xe-may');
    expect(choTrong(tt)).toBe(1);
    tt = buoc(tt, { k: 'khach-len', id: 4, cho: 1 }).tt;
    expect(choTrong(tt)).toBe(null);
    expect(duocGui(tt, 'moi')).toBe(false);
    let oto = buoc(dangLai(), { k: 'khach-len', id: 4, cho: 2 }).tt;
    expect(choTrong(oto)).toBe(1);
    oto = buoc(oto, { k: 'khach-len', id: 5, cho: 1 }).tt;
    expect(choTrong(oto)).toBe(3);
  });
});

describe('MP2 - mời đi cùng', () => {
  it('tài xế mời -> khách nhận: hai bên khớp chỗ', () => {
    const chu = chay(dangLai(), [{ k: 'gui', ma: 'moi', id: 8, luc: 0 }, { k: 'tra-loi', ma: 'moi', id: 8, ok: true, cho: 1 }]);
    expect(chu.viec[0]).toEqual({ v: 'gui', den: 8, ma: 'moi', cho: 1, loai: 'o-to' });
    expect(chu.tt.khach).toEqual([{ id: 8, cho: 1 }]);
    const khach = chay(TT_DI_CUNG, [{ k: 'nhan', ma: 'moi', id: 2, cho: 3, loai: 'o-to', luc: 0 }, { k: 'dap', ok: true }]);
    expect(khach.tt).toMatchObject({ vai: 'khach', chu: 2, cho: 3, loai: 'o-to' });
    expect(khach.viec).toContainEqual({ v: 'len-xe', chu: 2, loai: 'o-to', cho: 3 });
  });
  it('mời bị từ chối / lời mời thiếu loại xe thì không ai lên xe', () => {
    const chu = chay(dangLai(), [{ k: 'gui', ma: 'moi', id: 8, luc: 0 }, { k: 'tra-loi', ma: 'moi', id: 8, ok: false }]);
    expect(chu.tt.khach).toEqual([]);
    const xau = chay(TT_DI_CUNG, [{ k: 'nhan', ma: 'moi', id: 2, cho: 1, loai: null, luc: 0 }, { k: 'dap', ok: true }]);
    expect(xau.tt.vai).toBe('ngoai');
    expect(xau.viec).toContainEqual({ v: 'dap', den: 2, ma: 'moi', ok: false, cho: 0, loai: null });
  });
  it('khách tự từ chối lời mời', () => {
    const kq = chay(TT_DI_CUNG, [{ k: 'nhan', ma: 'moi', id: 2, cho: 1, loai: 'o-to', luc: 0 }, { k: 'dap', ok: false }]);
    expect(kq.tt.vai).toBe('ngoai');
    expect(kq.tt.den).toBe(null);
    expect(kq.viec).toContainEqual({ v: 'dap', den: 2, ma: 'moi', ok: false, cho: 1, loai: null });
  });
});

describe('MP2 - đổi tay lái (quyền vật lý)', () => {
  it('khách xin đổi, tài xế đồng ý: hai bên đổi vai, chỗ của khách thành chỗ tài xế cũ', () => {
    // Phía TÀI XẾ (có thêm một khách khác ở hàng 2 - người đó vẫn là khách của xe).
    const lai = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }, { k: 'khach-len', id: 6, cho: 2 }, { k: 'nhan', ma: 'doi-lai', id: 5, cho: 1, luc: 0 }, { k: 'dap', ok: true }]);
    expect(lai.tt).toMatchObject({ vai: 'khach', chu: 5, cho: 1, loai: 'o-to', khach: [] });
    expect(lai.viec).toContainEqual({ v: 'dap', den: 5, ma: 'doi-lai', ok: true, cho: 1, loai: 'o-to', ds: [{ id: 6, cho: 2 }] });
    expect(lai.viec).toContainEqual({ v: 'nhuong-lai', chu: 5, cho: 1 });
    // Phía KHÁCH: nhận lái, tài xế cũ thành khách ở chỗ mình vừa rời.
    const khach = chay(dangKhach(7, 'o-to', 1), [{ k: 'gui', ma: 'doi-lai', id: 7, luc: 0 }, { k: 'tra-loi', ma: 'doi-lai', id: 7, ok: true, cho: 1, ds: [{ id: 6, cho: 2 }] }]);
    expect(khach.tt).toMatchObject({ vai: 'lai', loai: 'o-to', chu: null, cho: 0 });
    expect(khach.tt.khach).toEqual([{ id: 6, cho: 2 }, { id: 7, cho: 1 }]);
    expect(khach.viec).toContainEqual({ v: 'nhan-lai', loai: 'o-to', chu: 7 });
    expect(quyenVatLy(khach.tt)).toBe(true);
    expect(quyenVatLy(lai.tt)).toBe(false);
  });
  it('tài xế mời khách lái, khách đồng ý: khách thành tài xế, tài xế cũ ngồi ghế của khách', () => {
    const lai = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 2 }, { k: 'gui', ma: 'doi-lai', id: 5, luc: 0 }, { k: 'tra-loi', ma: 'doi-lai', id: 5, ok: true, cho: 2 }]);
    expect(lai.tt).toMatchObject({ vai: 'khach', chu: 5, cho: 2 });
    expect(lai.viec).toContainEqual({ v: 'nhuong-lai', chu: 5, cho: 2 });
    const khach = chay(dangKhach(7, 'o-to', 2), [{ k: 'nhan', ma: 'doi-lai', id: 7, cho: 0, loai: 'o-to', luc: 0 }, { k: 'dap', ok: true }]);
    expect(khach.tt).toMatchObject({ vai: 'lai', loai: 'o-to', khach: [{ id: 7, cho: 2 }] });
    expect(khach.viec).toContainEqual({ v: 'nhan-lai', loai: 'o-to', chu: 7 });
  });
  it('đổi lái bị từ chối: ai nấy giữ vai cũ', () => {
    const kq = chay(dangKhach(), [{ k: 'gui', ma: 'doi-lai', id: 7, luc: 0 }, { k: 'tra-loi', ma: 'doi-lai', id: 7, ok: false }]);
    expect(kq.tt).toMatchObject({ vai: 'khach', chu: 7, gui: null });
    const chu = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }, { k: 'nhan', ma: 'doi-lai', id: 5, cho: 1, luc: 0 }, { k: 'dap', ok: false }]);
    expect(chu.tt).toMatchObject({ vai: 'lai', den: null });
    expect(chu.tt.khach).toEqual([{ id: 5, cho: 1 }]);
  });
  it('người xin đổi lái KHÔNG ở trên xe thì tài xế không nhường được', () => {
    const chu = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }, { k: 'nhan', ma: 'doi-lai', id: 9, cho: 1, luc: 0 }]);
    expect(chu.tt.den).toBe(null);
    expect(chu.viec).toContainEqual({ v: 'dap', den: 9, ma: 'doi-lai', ok: false, cho: 0, loai: null });
  });
});

describe('MP2 - đổi ghế', () => {
  it('ghế TRỐNG: đổi ngay, không cần ai đồng ý; ghế có người / ghế lái thì không', () => {
    const kq = buoc(dangKhach(7, 'o-to', 1), { k: 'doi-cho', cho: 4 });
    expect(kq.tt.cho).toBe(4);
    const kin = buoc(dangKhach(7, 'o-to', 1), { k: 'doi-cho', cho: 4, dsKhach: [{ id: 3, cho: 4 }] });
    expect(kin.tt.cho).toBe(1);
    expect(buoc(dangKhach(7, 'o-to', 1), { k: 'doi-cho', cho: 0 }).tt.cho).toBe(1);
    expect(buoc(dangKhach(7, 'o-to', 1), { k: 'doi-cho', cho: 9 }).tt.cho).toBe(1);
    expect(buoc(dangLai(), { k: 'doi-cho', cho: 1 }).tt.cho).toBe(0);
    expect(choTrongTai(dangKhach(7, 'o-to', 1), 2, [])).toBe(true);
    expect(choTrongTai(dangKhach(7, 'o-to', 1), 1, [])).toBe(false);
  });
  it('ghế có người: hai khách đổi chỗ cho nhau', () => {
    // Người GỬI đang ở chỗ 1, xin đổi với người ngồi chỗ 3.
    const gui = chay(dangKhach(7, 'o-to', 1), [{ k: 'gui', ma: 'doi-cho', id: 5, luc: 0 }, { k: 'tra-loi', ma: 'doi-cho', id: 5, ok: true, cho: 3 }]);
    expect(gui.viec[0]).toEqual({ v: 'gui', den: 5, ma: 'doi-cho', cho: 1, loai: null }); // người nhận tự biết loại xe
    expect(gui.tt.cho).toBe(3);
    // Người NHẬN đang ở chỗ 3, nhận lời của người chỗ 1.
    const nhan = chay(dangKhach(7, 'o-to', 3), [{ k: 'nhan', ma: 'doi-cho', id: 5, cho: 1, luc: 0 }, { k: 'dap', ok: true }]);
    expect(nhan.viec).toContainEqual({ v: 'dap', den: 5, ma: 'doi-cho', ok: true, cho: 3, loai: 'o-to' });
    expect(nhan.tt.cho).toBe(1);
  });
  it('đổi ghế bị từ chối thì giữ ghế cũ', () => {
    const kq = chay(dangKhach(7, 'o-to', 1), [{ k: 'gui', ma: 'doi-cho', id: 5, luc: 0 }, { k: 'tra-loi', ma: 'doi-cho', id: 5, ok: false }]);
    expect(kq.tt.cho).toBe(1);
  });
});

describe('MP2 - đề nghị dừng', () => {
  it('khách đề nghị, tài xế đồng ý: xe nhận lệnh dừng; khách xuống thì xóa lệnh', () => {
    const chu = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }, { k: 'nhan', ma: 'dung', id: 5, luc: 0 }, { k: 'dap', ok: true }]);
    expect(chu.tt.dungCho).toBe(5);
    expect(chu.viec).toContainEqual({ v: 'dung-xe', id: 5 });
    expect(buoc(chu.tt, { k: 'khach-ra', id: 5 }).tt.dungCho).toBe(null);
    expect(buoc(chu.tt, { k: 'mat', id: 5 }).tt.dungCho).toBe(null);
  });
  it('tài xế từ chối: khách được báo, xe không dừng', () => {
    const chu = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }, { k: 'nhan', ma: 'dung', id: 5, luc: 0 }, { k: 'dap', ok: false }]);
    expect(chu.tt.dungCho).toBe(null);
    const khach = chay(dangKhach(), [{ k: 'gui', ma: 'dung', id: 7, luc: 0 }, { k: 'tra-loi', ma: 'dung', id: 7, ok: false }]);
    expect(khach.viec).toContainEqual({ v: 'bao', chu: 'chưa dừng xe được', ten: 7 });
    const ok = chay(dangKhach(), [{ k: 'gui', ma: 'dung', id: 7, luc: 0 }, { k: 'tra-loi', ma: 'dung', id: 7, ok: true }]);
    expect(ok.viec).toContainEqual({ v: 'bao', chu: 'sẽ dừng xe', ten: 7 });
    expect(ok.tt.vai).toBe('khach');
  });
});

describe('MP2 - rời xe ngay', () => {
  it('khách rời xe khi xe đang chạy thì NHẢY xuống, xe đứng thì bước xuống', () => {
    const chay1 = buoc(dangKhach(), { k: 'xuong', dangChay: true });
    expect(chay1.viec).toContainEqual({ v: 'roi-xe', nhay: true });
    expect(chay1.tt).toMatchObject({ vai: 'ngoai', chu: null, cho: 0 });
    expect(buoc(dangKhach(), { k: 'xuong' }).viec).toContainEqual({ v: 'roi-xe', nhay: false });
    // Tài xế xuống xe: không có việc `roi-xe` (vật lý xe là của chính mình), trạng thái về ngoài xe.
    const lai = buoc(dangLai(), { k: 'xuong' });
    expect(lai.viec.some((v) => v.v === 'roi-xe')).toBe(false);
    expect(lai.tt.vai).toBe('ngoai');
  });
  it('rời xe / lên xe của mình xóa mọi yêu cầu đang treo', () => {
    const treo = chay(dangKhach(), [{ k: 'gui', ma: 'dung', id: 7, luc: 0 }, { k: 'nhan', ma: 'doi-cho', id: 5, cho: 2, luc: 0 }]);
    expect(treo.tt.gui).not.toBe(null);
    expect(treo.tt.den).not.toBe(null);
    const ra = buoc(treo.tt, { k: 'xuong' });
    expect(ra.tt.gui).toBe(null);
    expect(ra.tt.den).toBe(null);
    expect(ra.viec).toContainEqual({ v: 'dap', den: 5, ma: 'doi-cho', ok: false, cho: 2, loai: null });
    const tuLai = buoc(treo.tt, { k: 'lai', loai: 'xe-may' });
    expect(tuLai.tt).toMatchObject({ vai: 'lai', loai: 'xe-may', gui: null, den: null, khach: [] });
  });
  it('công tắc "cho tự lên xe" GIỮ qua mọi lượt đổi vai (cài đặt của người chơi)', () => {
    const tt = chay(TT_DI_CUNG, [{ k: 'cho-tu-len', bat: true }, { k: 'lai', loai: 'o-to' }, { k: 'xuong' }]);
    expect(tt.tt.choTuLen).toBe(true);
  });
});

describe('MP2 - hết hạn 15 giây', () => {
  it('yêu cầu mình gửi hết hạn: thôi chờ, có thông báo', () => {
    const kq = chay(TT_DI_CUNG, [{ k: 'gui', ma: 'xin', id: 5, luc: 1000 }, { k: 'nhip', luc: 1000 + CHO_HOI * 1000 }, { k: 'nhip', luc: 1001 + CHO_HOI * 1000 }]);
    expect(kq.tt.gui).toBe(null);
    expect(kq.viec).toContainEqual({ v: 'bao', chu: 'Chưa có trả lời - thử lại sau.' });
  });
  it('yêu cầu tới hết hạn: TỰ TỪ CHỐI (người gửi nhận được trả lời, không treo)', () => {
    const kq = chay(dangLai(), [{ k: 'nhan', ma: 'xin', id: 5, luc: 0 }, { k: 'nhip', luc: CHO_HOI * 1000 - 1 }, { k: 'nhip', luc: CHO_HOI * 1000 + 1 }]);
    expect(kq.tt.den).toBe(null);
    expect(kq.viec).toContainEqual({ v: 'dap', den: 5, ma: 'xin', ok: false, cho: 0, loai: null });
    expect(kq.tt.khach).toEqual([]);
  });
  it('trả lời tới SAU khi hết hạn thì bỏ (không lên xe muộn)', () => {
    const kq = chay(TT_DI_CUNG, [{ k: 'gui', ma: 'xin', id: 5, luc: 0 }, { k: 'nhip', luc: CHO_HOI * 1000 + 10 }, { k: 'tra-loi', ma: 'xin', id: 5, ok: true, cho: 1, loai: 'o-to' }]);
    expect(kq.tt.vai).toBe('ngoai');
    expect(kq.viec.some((v) => v.v === 'len-xe')).toBe(false);
  });
  it('trả lời lệch người / lệch loại yêu cầu thì bỏ', () => {
    const tt = buoc(TT_DI_CUNG, { k: 'gui', ma: 'xin', id: 5, luc: 0 }).tt;
    expect(buoc(tt, { k: 'tra-loi', ma: 'xin', id: 6, ok: true, cho: 1, loai: 'o-to' }).tt.gui?.id).toBe(5);
    expect(buoc(tt, { k: 'tra-loi', ma: 'moi', id: 5, ok: true }).tt.gui?.id).toBe(5);
    expect(buoc(TT_DI_CUNG, { k: 'dap', ok: true }).tt).toEqual(TT_DI_CUNG);
  });
  it('đếm ngược hiện đúng số giây còn lại', () => {
    const y = { ma: 'xin' as MaYeuCau, id: 1, cho: 0, loai: null, luc: 2000 };
    expect(giayConLai(y, 2000)).toBe(CHO_HOI);
    expect(giayConLai(y, 2000 + 1500)).toBe(CHO_HOI - 1);
    expect(giayConLai(y, 2000 + CHO_HOI * 1000)).toBe(0);
    expect(giayConLai(y, 9e9)).toBe(0);
    expect(giayConLai(null, 0)).toBe(0);
  });
});

describe('MP2 - mất kết nối', () => {
  it('tài xế rời phòng: khách xuống xe tại chỗ, có báo lý do', () => {
    const kq = buoc(dangKhach(7), { k: 'mat', id: 7 });
    expect(kq.tt).toMatchObject({ vai: 'ngoai', chu: null, loai: null });
    expect(kq.viec).toContainEqual({ v: 'roi-xe', nhay: false });
    expect(kq.viec).toContainEqual({ v: 'bao', chu: 'đã rời phòng chơi - bạn xuống xe', ten: 7 });
  });
  it('khách rời phòng: tài xế bỏ khách khỏi danh sách, chỗ đó trống lại', () => {
    const tt = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }, { k: 'khach-len', id: 6, cho: 2 }]).tt;
    const kq = buoc(tt, { k: 'mat', id: 5 });
    expect(kq.tt.khach).toEqual([{ id: 6, cho: 2 }]);
    expect(choTrong(kq.tt)).toBe(1);
  });
  it('người đang chờ mình trả lời rời phòng: bỏ hộp, không gửi trả lời vào hư không', () => {
    const tt = buoc(dangLai(), { k: 'nhan', ma: 'xin', id: 5, luc: 0 }).tt;
    const kq = buoc(tt, { k: 'mat', id: 5 });
    expect(kq.tt.den).toBe(null);
    expect(kq.viec.some((v) => v.v === 'dap')).toBe(false);
  });
  it('người mình đang chờ trả lời rời phòng: thôi chờ + báo', () => {
    const tt = buoc(TT_DI_CUNG, { k: 'gui', ma: 'xin', id: 5, luc: 0 }).tt;
    const kq = buoc(tt, { k: 'mat', id: 5 });
    expect(kq.tt.gui).toBe(null);
    expect(kq.viec).toContainEqual({ v: 'bao', chu: 'đã rời phòng chơi', ten: 5 });
  });
  it('người lạ rời phòng thì không đổi gì', () => {
    const tt = chay(dangLai(), [{ k: 'khach-len', id: 5, cho: 1 }]).tt;
    expect(buoc(tt, { k: 'mat', id: 999 }).tt).toEqual(tt);
    expect(buoc(tt, { k: 'khach-ra', id: 999 }).tt).toEqual(tt);
  });
});

describe('MP2 - phòng chơi lọc tin `dc`', () => {
  it('nhận tin đúng dạng; trường CÓ MẶT mà sai thì bỏ CẢ tin', () => {
    const ok = (o: unknown) => kiemTin(JSON.stringify(o));
    expect(ok({ t: 'dc', den: 7, ma: 'xin' })).toEqual({ t: 'dc', den: 7, ma: 'xin' });
    expect(ok({ t: 'dc', den: 7, ma: 'moi', cho: 3, loai: 'o-to' })).toEqual({ t: 'dc', den: 7, ma: 'moi', cho: 3, loai: 'o-to' });
    expect(ok({ t: 'dc', den: 7, ma: 'doi-lai', ok: true, cho: 0, ds: [[9, 2]] })).toEqual({ t: 'dc', den: 7, ma: 'doi-lai', ok: true, cho: 0, ds: [[9, 2]] });
    for (const ma of CAC_YEU_CAU) expect(ok({ t: 'dc', den: 7, ma })).toBeTruthy();
    // `ok: 'co'` gỡ đi sẽ biến lời TRẢ LỜI thành lời YÊU CẦU; `cho: 99` gỡ đi thành lời xin ghế mặc định - bỏ cả tin.
    expect(ok({ t: 'dc', den: 7, ma: 'xin', ok: 'co' })).toBe(null);
    expect(ok({ t: 'dc', den: 7, ma: 'xin', cho: 99 })).toBe(null);
    expect(ok({ t: 'dc', den: 7, ma: 'xin', cho: -1 })).toBe(null);
    expect(ok({ t: 'dc', den: 7, ma: 'xin', loai: '<script>' })).toBe(null);
    expect(ok({ t: 'dc', den: 7, ma: 'xin', ds: [[0, 0]] })).toBe(null);
    expect(ok({ t: 'dc', den: 7, ma: 'xin', ds: Array.from({ length: 17 }, () => [1, 1]) })).toBe(null);
    expect(ok({ t: 'dc', den: 7, ma: 'pha-xe' })).toBe(null);
    expect(ok({ t: 'dc', ma: 'xin' })).toBe(null);
    expect(ok({ t: 'dc', den: 0, ma: 'xin' })).toBe(null);
  });
  it('mã yêu cầu của lõi và của phòng là CÙNG một bảng', () => {
    expect([...MA_DI_CUNG]).toEqual(CAC_YEU_CAU);
  });
});

describe('MP2 - nhãn hiển thị', () => {
  it('mỗi yêu cầu có câu hỏi + nhãn nút riêng', () => {
    const hoi = CAC_YEU_CAU.map(cauHoi);
    expect(new Set(hoi).size).toBe(CAC_YEU_CAU.length);
    expect(new Set(CAC_YEU_CAU.map(nhanYeuCau)).size).toBe(CAC_YEU_CAU.length);
    // Gạch nối CHỈ ASCII (AGENTS.md mục 7.1) - viết mã ký tự để chính tệp này không mang gạch dài.
    const GACH_DAI = /[\u2013\u2014]/;
    expect(hoi.every((c) => c.length > 0 && !GACH_DAI.test(c))).toBe(true);
  });
  it('mọi chữ dịch qua BIẾN (câu hỏi, nhãn nút, tên chỗ, câu báo của máy trạng thái) đều có bản dịch', () => {
    const cauBao = [...new Set(QUET_VIEC.flatMap((kq) => kq.viec.filter((v) => v.v === 'bao').map((v) => (v as { chu: string }).chu)))];
    const tenCho = [...new Set(CAC_LOAI_XE.flatMap((l) => choXe(l).map((c) => c.nhan)))];
    const thieu = [...CAC_YEU_CAU.map(cauHoi), ...CAC_YEU_CAU.map(nhanYeuCau), ...tenCho, ...cauBao].filter((x) => !(x in TU_DIEN_EN));
    expect(thieu).toEqual([]);
  });
  it('mọi tên chỗ chỉ dùng gạch nối ASCII và không có gạch dài', () => {
    for (const l of CAC_LOAI_XE) for (const c of choXe(l)) expect(c.nhan).not.toMatch(/[\u2013\u2014]/);
  });
});
