/**
 * Phase SEC5 (23/11/2026): CHUỖI CUNG ỨNG + KIỂM THỬ (SPEC-SEC-2026-V2 mục 3.7 INF-04/06/07, mục 9).
 * Lõi SBOM + cổng `chuoi-cung-ung.mjs` + kịch bản quét tay. Tuyến bẫy ở `sec5-tuyen-bay.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { docGoiTuLock, purlNpm, taoSbom, tenTuKhoa, uuidTuHex } from '../sbom';

const congCu = JSON.parse(readFileSync('tools/kiem-tra/cong-cu.json', 'utf8'));

describe('lõi SBOM: đọc package-lock.json', () => {
  const lock = {
    lockfileVersion: 3,
    packages: {
      '': { name: 'goc', version: '1.0.0' },
      'node_modules/three': { version: '0.170.0', license: 'MIT', integrity: 'sha512-FSA=' },
      'node_modules/@dimforge/rapier3d-compat': { version: '0.14.0', license: 'Apache-2.0' },
      'node_modules/vite': { version: '5.4.0', dev: true },
      'node_modules/a/node_modules/three': { version: '0.170.0', dev: true },
      'node_modules/lien-ket-noi-bo': { resolved: 'x', link: true },
      'node_modules/khong-phien-ban': { license: 'MIT' },
    },
  };
  it('bỏ gói gốc, liên kết nội bộ và dòng không có phiên bản; sắp theo tên', () => {
    const ds = docGoiTuLock(lock);
    expect(ds.map((g) => g.ten)).toEqual(['@dimforge/rapier3d-compat', 'three', 'vite']);
  });
  it('cùng gói ở nhiều tầng chỉ một thành phần; `dev` chỉ khi MỌI nơi đều dev', () => {
    const ds = docGoiTuLock(lock);
    expect(ds.filter((g) => g.ten === 'three')).toHaveLength(1);
    expect(ds.find((g) => g.ten === 'three')?.dev).toBe(false);
    expect(ds.find((g) => g.ten === 'vite')?.dev).toBe(true);
  });
  it('tên gói từ khóa lockfile (kể cả gói lồng trong gói khác)', () => {
    expect(tenTuKhoa('node_modules/a/node_modules/@b/c')).toBe('@b/c');
    expect(tenTuKhoa('node_modules/three')).toBe('three');
    expect(tenTuKhoa('')).toBe('');
  });
  it('purl: phạm vi @scope mã hóa %40 theo chuẩn Package URL', () => {
    expect(purlNpm('three', '0.170.0')).toBe('pkg:npm/three@0.170.0');
    expect(purlNpm('@dimforge/rapier3d-compat', '0.14.0')).toBe('pkg:npm/%40dimforge/rapier3d-compat@0.14.0');
  });
  it('lockfile v1 (không có `packages`) / rác -> mảng rỗng, không ném', () => {
    expect(docGoiTuLock({ dependencies: { three: { version: '1' } } })).toEqual([]);
    expect(docGoiTuLock(null)).toEqual([]);
    expect(docGoiTuLock('x')).toEqual([]);
  });
});

describe('lõi SBOM: tài liệu CycloneDX 1.5', () => {
  const ds = docGoiTuLock({ packages: { '': { version: '1' }, 'node_modules/three': { version: '0.170.0', license: 'MIT', integrity: 'sha512-FSA=' }, 'node_modules/vite': { version: '5.4.0', dev: true } } });
  const sbom = taoSbom({ ten: 'tsudev-nuicam3d', phienBan: '0.82.0', goi: ds, luc: '2026-11-23T10:00:00.000Z', soSerial: uuidTuHex('a'.repeat(32)) });
  it('khung tài liệu đúng chuẩn (bomFormat / specVersion / serialNumber / metadata.component)', () => {
    expect(sbom).toMatchObject({ bomFormat: 'CycloneDX', specVersion: '1.5', version: 1 });
    expect(String(sbom.serialNumber)).toMatch(/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect((sbom.metadata as { component: { name: string; purl: string } }).component).toMatchObject({ name: 'tsudev-nuicam3d', purl: 'pkg:npm/tsudev-nuicam3d@0.82.0' });
  });
  it('gói chỉ dùng lúc dựng mang scope `excluded`; gói vào bản phát hành `required`', () => {
    const c = sbom.components as Array<{ name: string; scope: string; hashes?: Array<{ alg: string; content: string }> }>;
    expect(c.find((x) => x.name === 'vite')?.scope).toBe('excluded');
    expect(c.find((x) => x.name === 'three')?.scope).toBe('required');
  });
  it('integrity `sha512-<base64>` của npm -> hashes HEX của CycloneDX', () => {
    const c = sbom.components as Array<{ name: string; hashes?: Array<{ alg: string; content: string }> }>;
    expect(c.find((x) => x.name === 'three')?.hashes).toEqual([{ alg: 'SHA-512', content: '1520' }]);
    expect(c.find((x) => x.name === 'vite')?.hashes).toBeUndefined();
  });
  it('cùng lockfile -> cùng serialNumber (đối chiếu được giữa hai lượt dựng)', () => {
    const bam = (g: typeof ds) => uuidTuHex(createHash('sha256').update(g.map((x) => x.purl).join('\n')).digest('hex'));
    expect(bam(ds)).toBe(bam(docGoiTuLock({ packages: { 'node_modules/three': { version: '0.170.0' }, 'node_modules/vite': { version: '5.4.0', dev: true } } })));
  });
});

describe('cổng chuỗi cung ứng (INF-04 / INF-06)', () => {
  it('nằm trong `npm run kiem-tra-phat-hanh` và có lệnh riêng cho quét tay', () => {
    const p = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(p.scripts['kiem-tra-phat-hanh']).toContain('tools/kiem-tra/chuoi-cung-ung.mjs');
    expect(p.scripts.sast).toContain('tools/kiem-tra/sast-semgrep.mjs');
    expect(p.scripts.dast).toContain('tools/kiem-tra/dast-zap.mjs');
  });
  it('gitleaks ghim phiên bản + mã băm Ở MỘT NGUỒN, trùng với CI', () => {
    const ci = readFileSync('.github/workflows/standards.yml', 'utf8');
    expect(ci).toContain(`GITLEAKS_VERSION: '${congCu.gitleaks.phienBan}'`);
    expect(ci).toContain(`GITLEAKS_SHA256: '${congCu.gitleaks.shaTarball}'`);
    expect(congCu.gitleaks.shaNhiPhan.linux_x64).toMatch(/^[0-9a-f]{64}$/);
  });
  it('cấu hình quét cây làm việc chỉ BỎ thư mục không phải mã nguồn (vẫn quét src / workers / functions / migration)', () => {
    const t = readFileSync('tools/kiem-tra/gitleaks-cay-lam-viec.toml', 'utf8');
    expect(t).toContain('useDefault = true');
    for (const thu of ['node_modules/', 'dist/', 'tai-nguyen-goc/']) expect(t).toContain(thu);
    for (const thu of ['^src/', '^workers/', '^functions/', 'migrations']) expect(t).not.toContain(thu);
  });
  it('cổng chạy được và ĐẠT trên cây làm việc hiện tại (SBOM ghi ra, thiếu công cụ tùy chọn chỉ cảnh báo)', () => {
    const ra = execFileSync('node', ['tools/kiem-tra/chuoi-cung-ung.mjs'], { encoding: 'utf8' });
    expect(ra).toMatch(/CHUỖI CUNG ỨNG ĐẠT/);
    expect(ra).toMatch(/SBOM CycloneDX 1\.5 -> dist\/sbom\.cdx\.json/);
    const sbom = JSON.parse(readFileSync('dist/sbom.cdx.json', 'utf8'));
    expect(sbom.bomFormat).toBe('CycloneDX');
    expect(sbom.components.length).toBeGreaterThan(50);
    expect(sbom.components.some((c: { name: string }) => c.name === 'three')).toBe(true);
  }, 120_000);
  it('luật SAST riêng của repo chạy được KHÔNG MẠNG (không `--config auto`, không p/ registry mặc định)', () => {
    const js = readFileSync('tools/kiem-tra/sast-semgrep.mjs', 'utf8');
    expect(js).toContain('tools/kiem-tra/semgrep-nuicam3d.yml');
    expect(js).not.toContain('--config auto');
    const yml = readFileSync('tools/kiem-tra/semgrep-nuicam3d.yml', 'utf8');
    for (const id of ['csp-eval', 'sql-noi-chuoi', 'trai-mang-vao-doi-so', 'import-meta-env-tran-trong-loi']) expect(yml).toContain(`id: ${id}`);
  });
  it('DAST từ chối quét production (ZAP spider sẽ tự kích hoạt bộ chặn của chính trò chơi)', () => {
    for (const dich of ['https://nuicam3d.tsumind.com/', 'https://studio-nuicam3d.tsumind.com/', 'https://nuicam3d.tsudev.com/']) {
      let ma = 0;
      let ra = '';
      try { ra = execFileSync('node', ['tools/kiem-tra/dast-zap.mjs', dich], { encoding: 'utf8' }); } catch (e) { ma = 1; ra = String((e as { stdout?: string }).stdout ?? ''); }
      expect(ma, dich).toBe(1);
      expect(ra, dich).toMatch(/KHÔNG quét production/);
    }
  }, 30_000);
  it('báo cáo nghiệm thu theo SPEC mục 9 có đủ 10 hạng mục', () => {
    const d = 'docs/20261123-SEC5-bao-cao-nghiem-thu-SPEC-muc-9.md';
    expect(existsSync(d)).toBe(true);
    const md = readFileSync(d, 'utf8');
    for (let i = 1; i <= 10; i += 1) expect(md).toMatch(new RegExp(`^\\| ${i} \\|`, 'm'));
  });
});
