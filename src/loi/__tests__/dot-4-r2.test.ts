/** Đợt 4, Phase R2-R3: pipeline tài nguyên (manifest có hash, Meshopt, KTX2) + AssetManager (hàng đợi, thử lại, tham chiếu). */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { docManifest, duongTaiNguyen, maTaiNguyen, taoDemThamChieu, taoHangDoi, thuLai } from '../tai-nguyen';

const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8'));

describe('manifest + tệp phát hành', () => {
  it('manifest hợp lệ, mỗi mục trỏ tệp CÓ HASH tồn tại; mọi bản thô đều có bản phát hành', () => {
    expect(docManifest(manifest)).not.toBeNull();
    const tho = readdirSync('tai-nguyen-goc/models').filter((f) => f.endsWith('.glb')).map((f) => f.replace('.glb', '')).sort();
    expect(Object.keys(manifest.tep).sort()).toEqual(tho);
    for (const v of Object.values(manifest.tep) as Array<{ duong: string; co: number; coTho: number }>) {
      expect(v.duong).toMatch(/^\/models\/[a-z0-9-]+\.[0-9a-f]{8}\.glb$/);
      expect(existsSync(`public${v.duong}`)).toBe(true);
      expect(v.co).toBeLessThan(v.coTho);
    }
    // Không còn tệp tên trần trong public/models.
    expect(readdirSync('public/models').filter((f) => f.endsWith('.glb') && !/\.[0-9a-f]{8}\.glb$/.test(f))).toEqual([]);
  });
  it('tệp phát hành dùng Meshopt + lượng tử hóa; KHÔNG dùng KTX2 (bộ giải mã Basis cần eval - CSP chặn, trang treo trên production)', () => {
    const doc = (p: string) => { const b = readFileSync(p); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
    const nv = doc(`public${manifest.tep['nhan-vat-nu'].duong}`);
    expect(nv.extensionsRequired).toEqual(expect.arrayContaining(['EXT_meshopt_compression', 'KHR_mesh_quantization']));
    expect(nv.extensionsUsed ?? []).not.toContain('KHR_texture_basisu');
    const csp = readFileSync('public/_headers', 'utf8').split('\n').find((d) => d.trim().startsWith('Content-Security-Policy:')) ?? '';
    expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(csp).not.toContain("'unsafe-eval'");
    const tong = (Object.values(manifest.tep) as Array<{ co: number; coTho: number }>).reduce((a, v) => [a[0] + v.co, a[1] + v.coTho], [0, 0]);
    expect(tong[0] / tong[1]).toBeLessThan(0.6); // giảm >= 40% (nghiệm thu R2)
  });
  it('bộ giải mã Basis ở cùng nguồn (/basis/), không tải từ CDN ngoài', () => {
    expect(existsSync('public/basis/basis_transcoder.js') && existsSync('public/basis/basis_transcoder.wasm')).toBe(true);
    // NT4 (30/11/2026): đường dẫn bộ giải mã chuyển thành hằng `DUONG_BASIS` của `src/nen-tang/do-hoa.ts` (một nguồn cho cả
    // hai nền - bộ giải mã nằm RỜI trong bộ cài native, không vào `tn.pak`). Ý của phép thử không đổi: CÙNG NGUỒN, không CDN.
    expect(readFileSync('src/tai-nguyen/quan-ly.ts', 'utf8')).toContain('setTranscoderPath(DUONG_BASIS)');
    expect(readFileSync('src/nen-tang/do-hoa.ts', 'utf8')).toContain("DUONG_BASIS = '/basis/'");
  });
});

describe('AssetManager - phần thuần', () => {
  it('mã tài nguyên từ đường dẫn cũ / có hash / có tham số', () => {
    expect(maTaiNguyen('/models/xe-may.glb')).toBe('xe-may');
    expect(maTaiNguyen('/models/nhan-vat-nu.glb?v=d3p4')).toBe('nhan-vat-nu');
    expect(maTaiNguyen('/models/cho.112798aa.glb')).toBe('cho');
    expect(maTaiNguyen('o-to')).toBe('o-to');
  });
  it('đường dẫn qua manifest; thiếu manifest thì tên trần', () => {
    expect(duongTaiNguyen(manifest, 'o-to')).toMatch(/^\/models\/o-to\.[0-9a-f]{8}\.glb$/);
    expect(duongTaiNguyen(null, 'o-to')).toBe('/models/o-to.glb');
  });
  it('manifest lạ / độc bị từ chối (đường dẫn ra ngoài /models/, mã lạ)', () => {
    expect(docManifest(null)).toBeNull();
    expect(docManifest({ phienBan: 1, tep: { 'o-to': { duong: 'https://x.com/a.glb' } } })).toBeNull();
    expect(docManifest({ phienBan: 1, tep: { '../x': { duong: '/models/a.glb' } } })).toBeNull();
  });
  it('hàng đợi: không quá 6 việc cùng lúc; ưu tiên cao chạy trước', async () => {
    const h = taoHangDoi(6);
    let dinh = 0;
    let dang = 0;
    const thuTu: number[] = [];
    const viec = (i: number) => () => new Promise<number>((r) => { dang += 1; dinh = Math.max(dinh, dang); thuTu.push(i); setTimeout(() => { dang -= 1; r(i); }, 5); });
    await Promise.all([...Array.from({ length: 10 }, (_, i) => h.them(viec(i), 5)), h.them(viec(99), 1)]);
    expect(dinh).toBe(6);
    expect(thuTu.indexOf(99)).toBeLessThan(7);
  });
  it('thử lại lùi dần: hỏng 2 lần rồi được; hỏng hết trả null', async () => {
    let lan = 0;
    const cho: number[] = [];
    const ngu = async (ms: number) => { cho.push(ms); };
    expect(await thuLai(async () => { lan += 1; if (lan < 3) throw new Error('x'); return 'ok'; }, 3, 400, ngu)).toBe('ok');
    expect(cho).toEqual([400, 800]);
    expect(await thuLai(async () => { throw new Error('x'); }, 2, 10, ngu)).toBeNull();
  });
  it('đếm tham chiếu: chỉ giải phóng khi về 0', () => {
    const het: string[] = [];
    const d = taoDemThamChieu((m) => het.push(m));
    d.lay('a'); d.lay('a'); d.tra('a');
    expect(het).toEqual([]);
    d.tra('a');
    expect(het).toEqual(['a']);
  });
});
