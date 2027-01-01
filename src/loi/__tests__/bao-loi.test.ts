/** Báo lỗi trò chơi + khởi động an toàn (20/10/2026, sau lỗi production "Maximum call stack size exceeded"). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHU_LOI, chuoiKhoaLoi, docBaoLoi, gonNganXep, nenThuAnToan, phanLoaiLoi, taoBaoLoi, taoBoChanBaoLoi, tomTrinhDuyet } from '../bao-loi';
import { TRAN_DONG, xuLyBaoLoi } from '../../../workers/api/src/bao-loi';
import { TRAN_PHUT } from '../../../workers/api/src/gioi-han';
import type { CsdlGhi } from '../../../workers/api/src/csdl';
import { nguonGame } from './nguon-game';

const UA_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0';
const UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

describe('phân loại + chữ cho người chơi', () => {
  it('đúng loại; chỉ lỗi WebGL thật mới nhắc WebGL', () => {
    expect(phanLoaiLoi('RangeError: Maximum call stack size exceeded')).toBe('du-lieu');
    expect(phanLoaiLoi('Error creating WebGL context.')).toBe('webgl');
    expect(phanLoaiLoi('TypeError: Failed to fetch')).toBe('mang');
    expect(phanLoaiLoi('RangeError: Array buffer allocation failed')).toBe('bo-nho');
    expect(phanLoaiLoi('bí ẩn')).toBe('khac');
    expect(CHU_LOI['du-lieu']).not.toMatch(/WebGL/);
    expect(CHU_LOI.webgl).toMatch(/WebGL 2/);
  });
  it('trình duyệt rút gọn, không dấu vân tay', () => {
    expect(tomTrinhDuyet(UA_WIN)).toBe('Edge 141 / Windows');
    expect(tomTrinhDuyet(UA_IOS)).toBe('Safari 17 / iOS');
    expect(tomTrinhDuyet('Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36')).toBe('Chrome 140 / Android');
  });
  it('ngăn xếp bỏ máy chủ + tham số, có trần', () => {
    expect(gonNganXep('RangeError: x\n    at khoiDong (https://nuicam3d.tsumind.com/assets/tham-quan-C48X.js?v=2:1:5000)')).toBe('RangeError: x\nat khoiDong (/assets/tham-quan-C48X.js:1:5000)');
    expect(gonNganXep('a\n'.repeat(100)).split('\n').length).toBeLessThanOrEqual(25);
  });
});

describe('dựng / kiểm báo cáo', () => {
  it('từ RangeError thật (tràn ngăn xếp)', () => {
    let e: unknown;
    try { [].push(...(new Array(2_000_000).fill(0) as never[])); } catch (x) { e = x; }
    const b = taoBaoLoi(e, { giaiDoan: 'lop-studio', ban: 'tham-quan-C48XAbbl', ua: UA_WIN, anToan: false });
    expect(b.thongDiep).toMatch(/call stack/);
    expect(b.loai).toBe('du-lieu');
    expect(b.trinhDuyet).toBe('Edge 141 / Windows');
    expect(docBaoLoi(JSON.parse(JSON.stringify(b)))).toEqual(b);
  });
  it('chuỗi / đối tượng lạ / vòng tham chiếu không làm hỏng', () => {
    const vong: Record<string, unknown> = {}; vong.a = vong;
    expect(taoBaoLoi('hỏng', { giaiDoan: 'chay', ban: 'b', ua: '', anToan: true }).thongDiep).toBe('hỏng');
    expect(taoBaoLoi(vong, { giaiDoan: 'chay', ban: 'b', ua: '', anToan: true }).thongDiep).toBe('[object Object]');
    expect(taoBaoLoi(null, { giaiDoan: 'chay', ban: 'b', ua: '', anToan: true }).thongDiep).toBe('null');
  });
  it('kiểm thân: thiếu thông điệp / rác -> lỗi; trường lạ bị chuẩn hóa', () => {
    expect(docBaoLoi(null)).toBeTypeOf('string');
    expect(docBaoLoi({ thongDiep: '  ' })).toBeTypeOf('string');
    const b = docBaoLoi({ thongDiep: 'x'.repeat(900), giaiDoan: 'la', loai: 'la', ban: 'a/b<c>', anToan: 'co' }) as Exclude<ReturnType<typeof docBaoLoi>, string>;
    expect(b.thongDiep.length).toBe(300);
    expect(b.giaiDoan).toBe('khac');
    expect(b.ban).toBe('abc');
    expect(b.anToan).toBe(false);
  });
  it('khóa gom bỏ số (cùng lỗi khác tọa độ = một dòng)', () => {
    const a = { thongDiep: 'Lỗi tại 12.5, 7', nganXep: 'at f (/a.js:1:2)', ban: 'b', giaiDoan: 'chay' as const };
    expect(chuoiKhoaLoi(a)).toBe(chuoiKhoaLoi({ ...a, thongDiep: 'Lỗi tại 99, 3' }));
  });
  it('bộ chặn tràn: mỗi khóa một lần, tối đa N', () => {
    const cho = taoBoChanBaoLoi(2);
    expect([cho('a'), cho('a'), cho('b'), cho('c')]).toEqual([true, false, true, false]);
  });
  it('chế độ an toàn: chỉ khi có gói, chưa an toàn, chưa thử, lỗi không phải mạng / WebGL', () => {
    const co = { coGoiTheGioi: true, anToan: false, daThu: false, loai: 'du-lieu' as const };
    expect(nenThuAnToan(co)).toBe(true);
    expect(nenThuAnToan({ ...co, coGoiTheGioi: false })).toBe(false);
    expect(nenThuAnToan({ ...co, anToan: true })).toBe(false);
    expect(nenThuAnToan({ ...co, daThu: true })).toBe(false);
    expect(nenThuAnToan({ ...co, loai: 'mang' })).toBe(false);
    expect(nenThuAnToan({ ...co, loai: 'webgl' })).toBe(false);
  });
});

describe('tuyến Worker POST /api/bao-loi', () => {
  const than = JSON.stringify({ loai: 'du-lieu', thongDiep: 'RangeError: Maximum call stack size exceeded', nganXep: 'at khoiDong (/assets/a.js:1:2)', giaiDoan: 'lop-studio', ban: 'a', trinhDuyet: 'Chrome 141 / Windows', anToan: false, khongChan: false });
  const tao = (dem: number, coSan: boolean) => {
    const sql: string[] = [];
    const db: CsdlGhi = { tatCa: async (s: string) => { sql.push(s); if (s.startsWith('UPDATE')) return (coSan ? [{ so_lan: 4 }] : []) as never; if (s.startsWith('SELECT COUNT')) return [{ n: dem }] as never; return [] as never; }, chayLo: async () => {} };
    return { db, sql };
  };
  const goi = (db: CsdlGhi, origin = 'https://nuicam3d.tsumind.com', method = 'POST', body: string | undefined = than) => xuLyBaoLoi(new Request('https://nuicam3d.tsumind.com/api/bao-loi', { method, headers: { origin, 'content-type': 'application/json' }, body: method === 'POST' ? body : undefined }), db);
  it('nguồn lạ 403, GET 405, thân hỏng 400, tuyến khác null', async () => {
    const { db } = tao(0, false);
    expect((await goi(db, 'https://la.example'))!.status).toBe(403);
    expect((await goi(db, undefined, 'GET'))!.status).toBe(405);
    expect((await goi(db, undefined, 'POST', '{rác'))!.status).toBe(400);
    expect((await goi(db, undefined, 'POST', JSON.stringify({ thongDiep: 'x'.repeat(20_000) })))!.status).toBe(400);
    expect(await xuLyBaoLoi(new Request('https://nuicam3d.tsumind.com/api/khac'), db)).toBeNull();
  });
  it('lỗi mới -> INSERT; lỗi cũ -> chỉ tăng đếm; đầy trần -> bỏ qua', async () => {
    const moi = tao(0, false);
    expect((await goi(moi.db))!.status).toBe(202);
    expect(moi.sql.some((s) => s.includes('INSERT INTO bao_loi'))).toBe(true);
    const cu = tao(0, true);
    const r = await (await goi(cu.db))!.json() as { data: { soLan: number } };
    expect(r.data.soLan).toBe(4);
    expect(cu.sql.some((s) => s.includes('INSERT'))).toBe(false);
    const day = tao(TRAN_DONG, false);
    await goi(day.db);
    expect(day.sql.some((s) => s.includes('INSERT'))).toBe(false);
  });
  it('nối dây: giới hạn tần suất, Pages Function, index, cron, migration, studio, trang quản trị', () => {
    expect(TRAN_PHUT['/api/bao-loi']).toBeDefined();
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).toContain("'bao-loi'");
    const idx = readFileSync('workers/api/src/index.ts', 'utf8');
    expect(idx).toContain('xuLyBaoLoi(req, db)');
    expect(idx).toContain('donBaoLoi(');
    expect(readFileSync('workers/api/migrations/0015_bao_loi.sql', 'utf8')).toContain('CREATE TABLE bao_loi');
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0015_bao_loi.sql');
    expect(readFileSync('workers/api/src/studio.ts', 'utf8')).toContain("if (p[0] === 'bao-loi')");
    expect(readFileSync('src/studio/quan-tri.ts', 'utf8')).toContain("{ ma: 'bao-loi', nhan: 'Lỗi trò chơi'");
  });
});

describe('trò chơi: khởi động an toàn', () => {
  const m = (nguonGame() + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */;
  it('lớp dữ liệu studio cô lập, gói hỏng -> thế giới gốc, chế độ an toàn bỏ gói', () => {
    for (const ten of ['goi-the-gioi', 'sua-dat', 'nuoc-studio', 'dai-phan-cach', 'ha-tang', 'cong-trinh-ts', 'hu-hong', 'mo-hinh-them', 'vung', 'son-dat', 'rai']) expect(m).toContain(`'${ten}'`);
    expect(m).toContain('anToan ? Promise.resolve(null)');
    expect(m).toContain('nenThuAnToan({ coGoiTheGioi, anToan, daThu, loai: b.loai })');
  });
  it('thông báo lỗi không còn đổ cho WebGL; renderer hỏng -> bản đồ 2D', () => {
    expect(m).not.toContain("t('Trình duyệt cần hỗ trợ WebGL 2.')");
    expect(m).toContain('if (!ve0) { moDuPhong(); return; }');
    expect(m).toContain('ganMatDoHoa({');
    expect(readFileSync('src/giao-dien/mat-do-hoa.ts', 'utf8')).toContain("addEventListener('webglcontextlost'");
  });
});
