/** Đợt 8 P2 - trò chơi B: viền ranh giới 4 mức, chỗ thả (kẹp ranh + né nhà), mũi tên định vị, Báo sai, trang giới thiệu. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { choTha, coChuCanhBao, diemRanhGanNhat, kepVaoXa, mucVien, mucVienTai, timChoTrong } from '../cho-tha';
import { KC_HIEN, muiTenDinhVi } from '../mui-ten-dinh-vi';
import { trongXa, type RanhGioi } from '../ranh-gioi';
import { docBaoSai, xuLyBaoSai } from '../../../workers/api/src/bao-sai';
import { TRAN_PHUT } from '../../../workers/api/src/gioi-han';
import type { CsdlGhi } from '../../../workers/api/src/csdl';
import { nguonGame } from './nguon-game';

const vuong: RanhGioi = { trangThai: '', nguon: '', giayPhep: '', vong: [[[0, 0], [1000, 0], [1000, 1000], [0, 1000]]] };

describe('viền ranh giới 4 mức (Y15)', () => {
  it('<= 50 m im; 51-100 xanh; 101-150 vàng; >= 151 đỏ', () => {
    expect([0, 50, 51, 100, 101, 150, 151, 199].map(mucVien)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect([0, 1, 2, 3].map((m) => coChuCanhBao(m as 0))).toEqual([false, false, true, true]);
  });
  it('theo tọa độ: trong xã luôn 0', () => {
    expect(mucVienTai(vuong, 500, 500)).toBe(0);
    expect(mucVienTai(vuong, -30, 500)).toBe(0);
    expect(mucVienTai(vuong, -80, 500)).toBe(1);
    expect(mucVienTai(vuong, -120, 500)).toBe(2);
    expect(mucVienTai(vuong, -170, 500)).toBe(3);
  });
  it('CSS: chỉ quầng màu (không viền kẻ inset 0 0 0), 3 màu theo data-muc, chữ nhấp nháy', () => {
    const css = readFileSync('src/tham-quan.css', 'utf8');
    const v = css.slice(css.indexOf('#vien-do {'), css.indexOf('@keyframes vien-do'));
    expect(v).not.toMatch(/inset 0 0 0 \d/);
    expect(v).toContain('#vien-do[data-muc="2"]');
    expect(v).toContain('#vien-do[data-muc="3"]');
    expect(css).toContain('@keyframes chu-nhay');
  });
});

describe('chỗ thả nhân vật (Y18)', () => {
  it('điểm ranh gần nhất + kẹp vào trong xã', () => {
    expect(diemRanhGanNhat(vuong, -50, 300)).toEqual([0, 300]);
    const [x, z] = kepVaoXa(vuong, -500, 300);
    expect(trongXa(vuong, x, z)).toBe(true);
    expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(10); expect(z).toBeCloseTo(300);
    expect(kepVaoXa(vuong, 400, 400)).toEqual([400, 400]);
  });
  it('trúng nhà thì dò vòng xoắn ra chỗ trống gần nhất', () => {
    const nha = (x: number, z: number) => Math.abs(x - 500) < 10 && Math.abs(z - 500) < 10;
    const [x, z] = timChoTrong(500, 500, nha);
    expect(nha(x, z)).toBe(false);
    expect(Math.hypot(x - 500, z - 500)).toBeLessThan(16);
    expect(timChoTrong(100, 100, nha)).toEqual([100, 100]);
  });
  it('choTha = kẹp ranh + né mái (mặt trên cùng cao hơn đất > 1,4 m)', () => {
    const mat = (x: number, z: number) => (Math.abs(x - 5) < 6 && Math.abs(z - 300) < 6 ? 7 : 0);
    const [x, z] = choTha(vuong, -300, 300, mat, () => 0);
    expect(trongXa(vuong, x, z)).toBe(true);
    expect(mat(x, z)).toBe(0);
  });
  it('main.ts: denNoi + điểm vào + vị trí đã lưu đều qua choTha / kẹp; bỏ thông báo "quá 100 m"', () => {
    const m = nguonGame();
    expect(m).toMatch(/const denNoi = \(x0: number, z0: number\) => \{[\s\S]{0,300}choTha\(ranh, x0, z0/);
    expect(m).toContain('daLuu: kepDiem(viTriLuu)');
    expect(m).toContain('const [vx, vz] = choTha(ranh, bx, bz');
    expect(m).not.toContain('Điểm đó cách ranh giới xã quá 100 m.');
  });
});

describe('camera + mũi tên (Y14)', () => {
  it('mũi tên: ẩn khi gần, hiện dần sau KC_HIEN, nảy trong [0, 0,6 tỉ lệ], giảm chuyển động thì không nảy', () => {
    expect(muiTenDinhVi(10, 0).mo).toBe(0);
    expect(muiTenDinhVi(KC_HIEN + 20, 0).mo).toBe(1);
    for (let t = 0; t < 2; t += 0.1) { const s = muiTenDinhVi(100, t); expect(s.nay).toBeGreaterThanOrEqual(0); expect(s.nay).toBeLessThanOrEqual(0.6 * s.tiLe + 1e-9); }
    expect(muiTenDinhVi(100, 0.45, true).nay).toBe(0);
    expect(muiTenDinhVi(200, 0).tiLe).toBeGreaterThan(muiTenDinhVi(50, 0).tiLe);
  });
  it('mở Nhân vật: nhân vật giữ hướng (không huongLucMo = dk.xoay + PI), camera quay vòng rồi mới mở', () => {
    const m = nguonGame();
    expect(m).not.toContain('huongLucMo = dk.xoay + Math.PI');
    expect(m).toContain('huongLucMo = nv.rotation.y;');
    expect(m).toMatch(/xoayMo = \{ tu: dk\.xoay, den: dk\.xoay \+ lech/);
  });
});

describe('Báo sai (Y15)', () => {
  it('kiểm thân yêu cầu', () => {
    expect(docBaoSai({ loai: 'qua-toc-do', lyDo: 'Giới hạn ở đây là 60', x: 1.234, z: -5, tocDo: 55.4, gioiHan: 40 })).toEqual({ loai: 'qua-toc-do', ten: null, lyDo: 'Giới hạn ở đây là 60', x: 1.2, z: -5, tocDo: 55, gioiHan: 40 });
    expect(docBaoSai({ loai: 'xoa-bang', lyDo: 'abcdef', x: 0, z: 0 })).toBeTypeOf('string');
    expect(docBaoSai({ loai: 'khac', lyDo: 'abc', x: 0, z: 0 })).toBeTypeOf('string');
    expect(docBaoSai({ loai: 'khac', lyDo: 'abcdef', x: Infinity, z: 0 })).toBeTypeOf('string');
    expect((docBaoSai({ loai: 'khac', lyDo: 'x'.repeat(900), x: 0, z: 0 }) as { lyDo: string }).lyDo.length).toBe(500);
  });
  it('tuyến: chỉ POST đúng nguồn, ghi D1, có giới hạn tần suất, Pages Function chuyển tuyến', async () => {
    const ghi: unknown[][] = [];
    const db: CsdlGhi = { tatCa: async (_s: string, ...a: unknown[]) => { ghi.push(a); return [{ id: 7 }] as never; }, chayLo: async () => {} };
    const goi = (origin: string, method = 'POST') => xuLyBaoSai(new Request('https://nuicam3d.tsudev.com/api/bao-sai', { method, headers: { origin, 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify({ loai: 'leo-via-he', lyDo: 'Tôi đi dưới lòng đường', x: 1, z: 2 }) : undefined }), db, { PHIEN_KHOA: 'k'.repeat(40) } as never);
    expect((await goi('https://la.example'))!.status).toBe(403);
    expect((await goi('https://nuicam3d.tsudev.com', 'GET'))!.status).toBe(405);
    const r = await goi('https://nuicam3d.tsudev.com');
    expect(r!.status).toBe(201);
    expect(ghi[0]).toEqual([null, 'leo-via-he', null, 'Tôi đi dưới lòng đường', 1, 2, null, null]);
    expect(await xuLyBaoSai(new Request('https://nuicam3d.tsudev.com/api/khac'), db, {} as never)).toBeNull();
    expect(TRAN_PHUT['/api/bao-sai']).toBeDefined();
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).toContain("'bao-sai'");
    expect(readFileSync('workers/api/src/index.ts', 'utf8')).toContain('xuLyBaoSai(req, db, env)');
  });
  it('migration 0009 + studio (tuyến GET / PUT, trang "Góp ý cảnh báo" - U1 đổi chữ từ "Báo sai") + hộp lý do trong trò chơi', () => {
    expect(readFileSync('workers/api/migrations/0009_bao_sai.sql', 'utf8')).toContain('CREATE TABLE bao_sai');
    const st = readFileSync('workers/api/src/studio.ts', 'utf8');
    expect(st).toContain("if (p[0] === 'bao-sai')");
    expect(st).toContain('UPDATE bao_sai SET trang_thai');
    expect(readFileSync('src/studio/quan-tri.ts', 'utf8')).toContain("{ ma: 'bao-sai', nhan: 'Góp ý cảnh báo', ve: veBaoSai");
    const h = readFileSync('tham-quan.html', 'utf8');
    expect(h).toContain('<dialog id="hop-bao-sai"');
    // U1 (11/11/2026) đổi chữ nút thành "Góp ý cảnh báo sai" (id + tuyến + bảng giữ nguyên tên cũ).
    expect(h).toContain('id="nhac-vp-sai">Góp ý cảnh báo sai</button>');
    expect(nguonGame()).toContain("fetch('/api/bao-sai'");
  });
});

describe('trang giới thiệu (Y11)', () => {
  it('"Xin chào Nhà khám phá", 5 nhiệm vụ, điều khoản không sao chép / reup, vẫn noindex, không script', () => {
    const h = readFileSync('index.html', 'utf8');
    expect(h).toContain('Xin chào Nhà khám phá!');
    for (const k of ['Du lịch', 'Trụ sở công vụ', 'phòng cháy, chữa cháy rừng', 'Cứu hộ, cứu nạn', 'Bình dân học vụ số']) expect(h).toContain(k);
    expect(h).toMatch(/không được sao chép[\s\S]{0,80}đăng lại \(reup\)/);
    expect(h).toContain('<meta name="robots" content="noindex, nofollow" />');
    // B1 (23/10/2026) + G2: trang vẫn là chữ tĩnh; chỉ thêm ĐÚNG một gói nhỏ `src/gioi-thieu.ts` (thủy vân, sau này song ngữ).
    // G4: thêm khối dữ liệu có cấu trúc Hỏi đáp (vẫn là DỮ LIỆU, không phải mã chạy).
    expect(h.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, '').replace('<script type="module" src="/src/gioi-thieu.ts"></script>', '')).not.toContain('<script');
    expect(h).not.toMatch(/[\u2013\u2014]/);
  });
});
