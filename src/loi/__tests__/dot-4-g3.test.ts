/** Đợt 4, Phase G3: vé phòng + mã tố cáo (AES-GCM), tố cáo -> tạm khóa theo ngưỡng, kháng nghị, phòng bắt buộc vé. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { docMaToCao, docVe, taoMaToCao, taoVe } from '../../../workers/api/src/ve-phong';
import { NGUONG_KHOA, xuLyToCao } from '../../../workers/api/src/to-cao';
import { kyCookie } from '../../../workers/api/src/danh-tinh';
import type { CsdlGhi, Lenh } from '../../../workers/api/src/csdl';
import { kiemTin } from '../../../workers/phong/src/loc';

const BI = 'b'.repeat(40);
describe('vé phòng + mã tố cáo', () => {
  it('vé: đọc lại đúng thiết bị; hết hạn / khóa khác / sửa một ký tự -> null; vé không dùng làm mã tố cáo và ngược lại', async () => {
    const ve = await taoVe(BI, 'tb-1', 1000);
    expect(await docVe(BI, ve, 2000)).toBe('tb-1');
    expect(await docVe(BI, ve, 1000 + 600_001)).toBeNull();
    expect(await docVe('c'.repeat(40), ve, 2000)).toBeNull();
    expect(await docVe(BI, `${ve.slice(0, -2)}AA`, 2000)).toBeNull();
    expect(await docMaToCao(BI, ve, 2000)).toBeNull();
    expect(await docVe(BI, await taoMaToCao(BI, 'tb-1', 1000), 2000)).toBeNull();
  });
  it('mã tố cáo: mỗi lần mã hóa ra chuỗi KHÁC (không so khớp được), không chứa mã thiết bị', async () => {
    const a = await taoMaToCao(BI, 'tb-bi-mat'); const b = await taoMaToCao(BI, 'tb-bi-mat');
    expect(a).not.toBe(b);
    expect(a).not.toContain('tb-bi-mat');
    expect(await docMaToCao(BI, a)).toBe('tb-bi-mat');
  });
  it('phòng: tin chào nhận vé (giới hạn độ dài), phòng có khóa thì bắt buộc vé', () => {
    expect(kiemTin(JSON.stringify({ t: 'chao', ten: 'A', hinh: {}, ve: 'abc' }))).toMatchObject({ ve: 'abc' });
    expect(kiemTin(JSON.stringify({ t: 'chao', ten: 'A', hinh: {}, ve: 'x'.repeat(700) }))).not.toHaveProperty('ve');
    const ph = readFileSync('workers/phong/src/index.ts', 'utf8');
    expect(ph).toContain("ws.close(4003, 've khong hop le')");
  });
});

describe('tố cáo -> tạm khóa', () => {
  const csdl = () => {
    const tc: Array<{ to: string; bi: string; ngay: string }> = []; const khoa = new Map<string, string>(); const kn: string[] = [];
    const db: CsdlGhi = {
      tatCa: async (sql: string, ...a: unknown[]) => {
        if (sql.includes('FROM thiet_bi WHERE id')) return [{ khoa: khoa.get(a[0] as string) ?? null, lyDo: null }] as never;
        if (sql.includes('COUNT(DISTINCT nguoi_to)')) return [{ n: new Set(tc.filter((x) => x.bi === a[0]).map((x) => x.to)).size }] as never;
        return [] as never;
      },
      chayLo: async (lo: Lenh[]) => { for (const l of lo) {
        if (l.sql.includes('INTO to_cao') && !tc.some((x) => x.to === l.thamSo[0] && x.bi === l.thamSo[1] && x.ngay === l.thamSo[3])) tc.push({ to: l.thamSo[0] as string, bi: l.thamSo[1] as string, ngay: l.thamSo[3] as string });
        if (l.sql.startsWith('UPDATE thiet_bi SET bi_khoa_den')) khoa.set(l.thamSo[0] as string, '2099-01-01 00:00:00');
        if (l.sql.includes('INTO khang_nghi')) kn.push(l.thamSo[1] as string);
      } },
    };
    return { db, tc, khoa, kn };
  };
  const goi = async (db: CsdlGhi, duong: string, tb: string, body?: unknown, method = 'POST') => xuLyToCao(new Request(`https://ban-do-3d.tsudev.com${duong}`, { method, body: body ? JSON.stringify(body) : undefined, headers: { origin: 'https://ban-do-3d.tsudev.com', cookie: `tb=${await kyCookie(tb, BI)}` } }), db, { PHIEN_KHOA: BI });
  const TB = (n: number) => `thietbi-${String(n).padStart(8, '0')}`;
  it(`>= ${NGUONG_KHOA} người KHÁC NHAU tố cáo thì khóa; một người tố nhiều lần chỉ tính một; không tự tố cáo`, async () => {
    const { db, khoa } = csdl();
    const ma = await taoMaToCao(BI, TB(9));
    expect((await goi(db, '/api/to-cao', TB(9), { ma, lyDo: 'spam' }))!.status).toBe(400);
    for (let i = 0; i < 3; i += 1) await goi(db, '/api/to-cao', TB(1), { ma, lyDo: 'spam' });
    expect(khoa.has(TB(9))).toBe(false);
    await goi(db, '/api/to-cao', TB(2), { ma, lyDo: 'ten-xau' });
    expect(khoa.has(TB(9))).toBe(false);
    await goi(db, '/api/to-cao', TB(3), { ma, lyDo: 'quay-roi' });
    expect(khoa.has(TB(9))).toBe(true);
  });
  it('bị khóa: không được cấp vé (403 + lý do); kháng nghị cần >= 10 chữ và chỉ khi đang khóa', async () => {
    const { db, khoa, kn } = csdl();
    expect((await goi(db, '/api/ve-phong', TB(5), undefined, 'GET'))!.status).toBe(200);
    expect((await goi(db, '/api/khang-nghi', TB(5), { noiDung: 'Tôi không làm gì sai cả mà.' }))!.status).toBe(400);
    khoa.set(TB(5), '2099-01-01 00:00:00');
    expect((await goi(db, '/api/ve-phong', TB(5), undefined, 'GET'))!.status).toBe(403);
    expect((await goi(db, '/api/khang-nghi', TB(5), { noiDung: 'ngắn' }))!.status).toBe(400);
    expect((await goi(db, '/api/khang-nghi', TB(5), { noiDung: 'Tôi không làm gì sai cả mà.' }))!.status).toBe(200);
    expect(kn).toHaveLength(1);
  });
  it('mã tố cáo giả / lý do lạ -> 400', async () => {
    const { db } = csdl();
    expect((await goi(db, '/api/to-cao', TB(1), { ma: 'gia-mao-aaaaaaaaaaaaaaaaaaaaaaaa', lyDo: 'spam' }))!.status).toBe(400);
    expect((await goi(db, '/api/to-cao', TB(1), { ma: await taoMaToCao(BI, TB(2)), lyDo: 'ghet' }))!.status).toBe(400);
  });
});
