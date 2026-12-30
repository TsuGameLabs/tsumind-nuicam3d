/**
 * SBOM CycloneDX 1.5 (phase SEC5, 23/11/2026) - LÕI THUẦN: đọc `package-lock.json` (lockfileVersion 2 / 3) -> danh sách thành phần.
 * Dùng bởi cổng `tools/kiem-tra/chuoi-cung-ung.mjs` (ghi `dist/sbom.cdx.json`) và phép thử `sec5-chuoi-cung-ung`.
 *
 * Vì sao tự sinh thay vì thêm `@cyclonedx/cyclonedx-npm`: SPEC mục 2.3 (0 đồng) + mỗi phụ thuộc mới là một mắt xích chuỗi cung ứng
 * phải tin. Lockfile đã có đủ dữ liệu (tên, phiên bản, `resolved`, `integrity`, `dev`, `license`), không cần mạng, không cần cài thêm.
 *
 * SBOM nằm trong `dist/` (kế hoạch 11/11 dòng SEC5) nên nó CÔNG KHAI cùng bản phát hành. Đánh đổi đã cân: gói trò chơi là mã chạy ở
 * trình duyệt, phiên bản three.js / Rapier đọc được từ chính gói đó; đổi lại ai kiểm toán cũng tự đối chiếu được CVE. Muốn đổi chỗ
 * thì sửa `DUONG_SBOM` ở `tools/kiem-tra/chuoi-cung-ung.mjs` - lõi này không biết đường dẫn.
 */

export interface GoiSbom {
  /** Tên gói npm, kể cả phạm vi (`@scope/ten`). */
  ten: string;
  phienBan: string;
  /** `pkg:npm/...` theo chuẩn Package URL. */
  purl: string;
  /** Chỉ dùng lúc dựng / kiểm thử (không vào bản phát hành). */
  dev: boolean;
  giayPhep?: string;
  /** `sha512-...` của npm. */
  bam?: string;
}

/** Tên gói từ khóa của lockfile (`node_modules/a/node_modules/@b/c` -> `@b/c`); khóa rỗng = gói gốc. */
export const tenTuKhoa = (khoa: string): string => {
  const i = khoa.lastIndexOf('node_modules/');
  return i < 0 ? '' : khoa.slice(i + 'node_modules/'.length);
};

/** `pkg:npm/ten@1.2.3`; phạm vi `@scope/ten` -> `%40scope/ten` (chuẩn purl). */
export const purlNpm = (ten: string, phienBan: string): string =>
  `pkg:npm/${ten.split('/').map((x) => encodeURIComponent(x)).join('/')}@${encodeURIComponent(phienBan)}`;

interface DongLock { version?: unknown; dev?: unknown; devOptional?: unknown; license?: unknown; integrity?: unknown; link?: unknown }

/**
 * Thành phần từ nội dung `package-lock.json` đã JSON.parse. Bỏ gói gốc (nó là `metadata.component`), bỏ liên kết nội bộ (`link: true`)
 * và dòng không có phiên bản. Trùng tên + phiên bản (cùng gói ở nhiều tầng) chỉ giữ MỘT, `dev` = true chỉ khi MỌI nơi đều dev.
 */
export const docGoiTuLock = (tho: unknown): GoiSbom[] => {
  const o = tho && typeof tho === 'object' ? tho as Record<string, unknown> : {};
  const goi = o.packages && typeof o.packages === 'object' ? o.packages as Record<string, DongLock> : null;
  if (!goi) return [];
  const theoKhoa = new Map<string, GoiSbom>();
  for (const [khoa, dong] of Object.entries(goi)) {
    if (!khoa || !dong || typeof dong !== 'object' || dong.link === true) continue;
    const ten = tenTuKhoa(khoa);
    const phienBan = typeof dong.version === 'string' ? dong.version : '';
    if (!ten || !phienBan) continue;
    const dev = dong.dev === true || dong.devOptional === true;
    const cu = theoKhoa.get(`${ten}@${phienBan}`);
    if (cu) { cu.dev = cu.dev && dev; continue; }
    theoKhoa.set(`${ten}@${phienBan}`, {
      ten, phienBan, purl: purlNpm(ten, phienBan), dev,
      ...(typeof dong.license === 'string' ? { giayPhep: dong.license } : {}),
      ...(typeof dong.integrity === 'string' ? { bam: dong.integrity } : {}),
    });
  }
  return [...theoKhoa.values()].sort((a, b) => (a.ten === b.ten ? a.phienBan.localeCompare(b.phienBan) : a.ten.localeCompare(b.ten)));
};

/** `sha512-<base64>` của npm -> mục `hashes` của CycloneDX (bỏ qua dạng lạ). */
const bamCycloneDx = (bam?: string): Array<{ alg: string; content: string }> => {
  const m = /^sha(256|384|512)-([A-Za-z0-9+/=]+)$/.exec(bam ?? '');
  if (!m) return [];
  // CycloneDX đòi HEX; npm lưu base64.
  const b = typeof atob === 'function' ? atob(m[2]) : Buffer.from(m[2], 'base64').toString('binary');
  let hex = '';
  for (let i = 0; i < b.length; i += 1) hex += b.charCodeAt(i).toString(16).padStart(2, '0');
  return [{ alg: `SHA-${m[1]}`, content: hex }];
};

export interface ThamSoSbom {
  ten: string;
  phienBan: string;
  goi: GoiSbom[];
  /** ISO 8601. */
  luc: string;
  /** `urn:uuid:...` (cổng tính từ mã băm của danh sách -> cùng lockfile ra cùng số). */
  soSerial: string;
  /** Tên công cụ sinh (để người kiểm toán biết nguồn). */
  congCu?: string;
}

/** Tài liệu CycloneDX 1.5 (JSON). */
export const taoSbom = (t: ThamSoSbom): Record<string, unknown> => ({
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  serialNumber: t.soSerial,
  version: 1,
  metadata: {
    timestamp: t.luc,
    tools: [{ vendor: 'tsumind', name: t.congCu ?? 'tools/kiem-tra/chuoi-cung-ung.mjs', version: t.phienBan }],
    component: { type: 'application', 'bom-ref': purlNpm(t.ten, t.phienBan), name: t.ten, version: t.phienBan, purl: purlNpm(t.ten, t.phienBan) },
  },
  components: t.goi.map((g) => ({
    type: 'library',
    'bom-ref': g.purl,
    name: g.ten,
    version: g.phienBan,
    purl: g.purl,
    scope: g.dev ? 'excluded' : 'required',
    ...(g.giayPhep ? { licenses: [{ license: { name: g.giayPhep } }] } : {}),
    ...(bamCycloneDx(g.bam).length ? { hashes: bamCycloneDx(g.bam) } : {}),
  })),
});

/** 32 ký tự hex -> `urn:uuid:` đúng dạng RFC 4122 (phiên bản 4, biến thể RFC). */
export const uuidTuHex = (hex: string): string => {
  const h = hex.replace(/[^0-9a-f]/gi, '').toLowerCase().padEnd(32, '0').slice(0, 32).split('');
  h[12] = '4';
  h[16] = '89ab'[parseInt(h[16], 16) % 4];
  const s = h.join('');
  return `urn:uuid:${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
};
