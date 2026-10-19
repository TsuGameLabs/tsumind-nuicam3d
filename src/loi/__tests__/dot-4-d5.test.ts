/** Đợt 4, Phase D5: quy trình nội dung (ba luật cứng Q6), câu hỏi + CSV đúng dòng lỗi, gói nội dung không lộ đáp án. */
import { describe, expect, it } from 'vitest';
import { chamTam, chuyenTrangThai, conHieuLuc, goiNoiDung, kiemCauHoi, nhapCsvCauHoi, xuatCsvCauHoi, type BanGhi, type CauHoi, type VanBanLuat } from '../noi-dung';

const LUAT = new Map<string, VanBanLuat>([
  ['nd168-d7', { id: 'nd168-d7', soHieu: '168/2024/NĐ-CP', ten: 'Xử phạt vi phạm giao thông', dieuKhoan: 'Điều 7', trich: '...', hieuLucTu: '2025-01-01', hieuLucDen: null, nguon: 'https://vbpl.vn/x' }],
  ['cu', { id: 'cu', soHieu: '100/2019/NĐ-CP', ten: 'Cũ', dieuKhoan: 'Điều 5', trich: '...', hieuLucTu: '2020-01-01', hieuLucDen: '2024-12-31', nguon: 'https://vbpl.vn/y' }],
]);
const CH: CauHoi = { id: 'ch-1', chuDe: 'ttatgt', doKho: 1, cauHoi: 'Đi xe máy có phải đội mũ bảo hiểm?', luaChon: ['Có', 'Không'], dapAn: 0, giaiThich: 'Bắt buộc theo luật.', luatIds: [] };
const bg = (luatIds: string[] = []): BanGhi<CauHoi> => ({ noiDung: { ...CH, luatIds }, trangThai: 'soan', phienBan: 1, nguoiSoan: 'an', nguoiDuyet: null, nguoiThamDinh: null, lichSu: [] });
const AN = { id: 'an', vai: 'bien-tap' as const }; const BINH = { id: 'binh', vai: 'bien-tap' as const };
const TD = { id: 'tam', vai: 'tham-dinh' as const }; const XB = { id: 'xuan', vai: 'xuat-ban' as const };
const NGAY = '2026-10-16';
const buoc = (b: BanGhi<CauHoi>, ...ds: Array<[Parameters<typeof chuyenTrangThai>[1], { id: string; vai: 'bien-tap' | 'tham-dinh' | 'xuat-ban' }]>) => {
  let x = b;
  for (const [hd, ng] of ds) { const r = chuyenTrangThai(x, hd, ng, LUAT, NGAY); if (!r.ok) return r; x = r.bg; }
  return { ok: true as const, bg: x };
};

describe('quy trình - ba luật cứng', () => {
  it('không gắn luật: soạn -> gửi -> duyệt (người khác) -> xuất bản; có lịch sử', () => {
    const r = buoc(bg(), ['gui', AN], ['duyet', BINH], ['xuat-ban', XB]);
    expect(r.ok && r.bg.trangThai).toBe('xuat-ban');
    expect(r.ok && r.bg.lichSu.map((l) => l.hanhDong)).toEqual(['gui', 'duyet', 'xuat-ban']);
  });
  it('luật 1: người soạn không tự duyệt / tự thẩm định', () => {
    const r = buoc(bg(), ['gui', AN], ['duyet', AN]);
    expect(!r.ok && r.loi).toMatch(/không tự duyệt/);
    const t = buoc(bg(['nd168-d7']), ['gui', AN], ['duyet', BINH], ['tham-dinh', { id: 'an', vai: 'tham-dinh' }]);
    expect(!t.ok && t.loi).toMatch(/không tự thẩm định/);
  });
  it('luật 2: gắn luật thì duyệt xong phải qua thẩm định; chỉ vai tham-dinh thẩm định được', () => {
    const r = buoc(bg(['nd168-d7']), ['gui', AN], ['duyet', BINH]);
    expect(r.ok && r.bg.trangThai).toBe('cho-tham-dinh');
    const x = buoc(bg(['nd168-d7']), ['gui', AN], ['duyet', BINH], ['tham-dinh', XB]);
    expect(!x.ok && x.loi).toMatch(/không được tham-dinh/);
    const ok = buoc(bg(['nd168-d7']), ['gui', AN], ['duyet', BINH], ['tham-dinh', TD], ['xuat-ban', XB]);
    expect(ok.ok && ok.bg.trangThai).toBe('xuat-ban');
  });
  it('luật 3: luật hết hiệu lực vào ngày xuất bản -> không xuất bản được', () => {
    const r = buoc(bg(['cu']), ['gui', AN], ['duyet', BINH], ['tham-dinh', TD], ['xuat-ban', XB]);
    expect(!r.ok && r.loi).toMatch(/100\/2019.*không có hiệu lực/);
    expect(conHieuLuc(LUAT.get('cu')!, '2024-12-31')).toBe(true);
    expect(conHieuLuc(LUAT.get('cu')!, '2025-01-01')).toBe(false);
  });
  it('trả lại -> về soạn, tăng phiên bản, xóa người duyệt; gỡ bản đang xuất bản', () => {
    const r = buoc(bg(), ['gui', AN], ['duyet', BINH], ['tra-lai', XB]);
    expect(r.ok && [r.bg.trangThai, r.bg.phienBan, r.bg.nguoiDuyet]).toEqual(['soan', 2, null]);
    const g = buoc(bg(), ['gui', AN], ['duyet', BINH], ['xuat-ban', XB], ['go', XB]);
    expect(g.ok && g.bg.trangThai).toBe('luu-tru');
  });
});

describe('câu hỏi + CSV', () => {
  it('kiểm câu hỏi', () => {
    expect(kiemCauHoi(CH)).toEqual([]);
    expect(kiemCauHoi({ ...CH, luaChon: ['Có', 'có'], dapAn: 5 }).join('|')).toMatch(/trùng.*\|.*đáp án/);
  });
  it('nhập CSV: báo ĐÚNG số dòng tệp, dòng đúng vẫn nhận; ô có dấu phẩy / nháy kép', () => {
    const csv = [
      'ma,chu_de,do_kho,cau_hoi,a,b,c,d,dap_an,giai_thich,luat',
      'ch-1,ttatgt,1,"Đội mũ, đúng không?",Có,Không,,,A,"Luật nói ""bắt buộc"".",nd168-d7',
      'ch-2,abc,1,Câu hỏi hai?,Có,Không,,,B,Giải thích đủ dài,',
      '',
      'ch-1,antt,2,Câu trùng mã?,X,Y,,,A,Giải thích đủ dài,',
      'ch-4,antt,9,Câu bốn đây?,X,Y,Z,,E,Giải thích đủ dài,',
    ].join('\n');
    const r = nhapCsvCauHoi(csv);
    expect(r.cauHoi.map((c) => c.id)).toEqual(['ch-1']);
    expect(r.cauHoi[0]).toMatchObject({ cauHoi: 'Đội mũ, đúng không?', giaiThich: 'Luật nói "bắt buộc".', luatIds: ['nd168-d7'] });
    expect(r.loi.map((l) => l.dong)).toEqual([3, 5, 6]);
    expect(r.loi[1].loi).toMatch(/trùng/);
    expect(r.loi[2].loi).toMatch(/độ khó.*đáp án/);
  });
  it('xuất rồi nhập lại y nguyên; thiếu cột thì báo dòng 1', () => {
    expect(nhapCsvCauHoi(xuatCsvCauHoi([{ ...CH, cauHoi: 'Có "nháy", dấu phẩy?' }])).cauHoi[0].cauHoi).toBe('Có "nháy", dấu phẩy?');
    expect(nhapCsvCauHoi('ma,cau_hoi\nx,y').loi[0]).toMatchObject({ dong: 1 });
  });
});

describe('gói nội dung', () => {
  it('chỉ bản đã xuất bản, KHÔNG có đáp án thô, chấm tạm bằng answerHash, chỉ kèm luật được trỏ', () => {
    const xb = buoc(bg(['nd168-d7']), ['gui', AN], ['duyet', BINH], ['tham-dinh', TD], ['xuat-ban', XB]);
    const goi = goiNoiDung([xb.ok ? xb.bg : bg(), { ...bg(), noiDung: { ...CH, id: 'nhap' } }], [], LUAT, NGAY, 'muoi-1');
    expect(goi.cauHoi.map((c) => c.id)).toEqual(['ch-1']);
    expect('dapAn' in goi.cauHoi[0]).toBe(false);
    expect(chamTam(goi, goi.cauHoi[0], 0)).toBe(true);
    expect(chamTam(goi, goi.cauHoi[0], 1)).toBe(false);
    expect(goi.luat.map((l) => l.id)).toEqual(['nd168-d7']);
  });
});
