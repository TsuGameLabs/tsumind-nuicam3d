/**
 * THÔNG TIN THIẾT BỊ cho THỦY VÂN MÀN TẢI (kế hoạch U1, 23/10/2026) - LÕI THUẦN.
 *  - Đọc chuỗi UA (+ UA Client Hints `getHighEntropyValues` khi trình duyệt Chromium trả về - Promise, hiện dần) -> trình duyệt, hệ
 *    điều hành, loại máy, mẫu máy. UA của Chromium đã RÚT GỌN (Android "K", Windows luôn "NT 10.0", macOS đóng băng 10.15.7) nên số
 *    phiên bản thật của HĐH / mẫu máy chỉ có khi có UA-CH.
 *  - Rút gọn tên GPU kiểu ANGLE ("ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)" -> "NVIDIA GeForce RTX 3060").
 *  - KHÔNG có IP (máy khách không biết, và chủ trương là không hiện IP lên màn hình).
 */

export interface UaData {
  brands?: Array<{ brand: string; version: string }>;
  fullVersionList?: Array<{ brand: string; version: string }>;
  mobile?: boolean;
  model?: string;
  platform?: string;
  platformVersion?: string;
}

export interface ThongTinMay {
  trinhDuyet: string;
  heDieuHanh: string;
  loaiMay: 'Điện thoại' | 'Máy tính bảng' | 'Máy tính';
  mauMay: string;
  man: string;
  gpu: string;
  ngonNgu: string;
  muiGio: string;
}

const so = (re: RegExp, s: string): string | null => re.exec(s)?.[1] ?? null;
const chinh = (v: string): string => v.split('.')[0];

/** Trình duyệt + phiên bản chính. Thứ tự quan trọng: ứng dụng nhúng / nhãn riêng trước Chrome / Safari. */
export const docTrinhDuyet = (ua: string): string => {
  const thu: Array<[RegExp, string]> = [
    [/Zalo(?:Theme)?\/?(\d+)?/i, 'Zalo'],
    [/FBAV\/(\d+)|FBAN\//, 'Facebook'],
    [/Instagram (\d+)/, 'Instagram'],
    [/coc_coc_browser\/(\d+)/, 'Cốc Cốc'],
    [/EdgA?\/(\d+)|EdgiOS\/(\d+)/, 'Edge'],
    [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
    [/(?:OPR|Opera|OPT)\/(\d+)/, 'Opera'],
    [/Firefox\/(\d+)|FxiOS\/(\d+)/, 'Firefox'],
    [/CriOS\/(\d+)/, 'Chrome'],
  ];
  for (const [re, ten] of thu) {
    const m = re.exec(ua);
    if (!m) continue;
    const v = m.slice(1).find(Boolean);
    return ten === 'Zalo' || ten === 'Facebook' || ten === 'Instagram' ? `${ten} (trong ứng dụng)` : v ? `${ten} ${v}` : ten;
  }
  const chrome = so(/Chrome\/(\d+)/, ua);
  if (chrome) return /; wv\)/.test(ua) ? `Android WebView ${chrome}` : `Chrome ${chrome}`;
  const safari = so(/Version\/(\d+(?:\.\d+)?)[\d.]* (?:Mobile\/\S+ )?Safari/, ua);
  if (safari) return `Safari ${safari}`;
  if (/iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua)) return 'WebView iOS';
  return 'Trình duyệt khác';
};

/** HĐH + phiên bản. `uaData.platformVersion` (UA-CH) thắng phần đã đóng băng của UA. */
export const docHeDieuHanh = (ua: string, d?: UaData): string => {
  const pv = d?.platformVersion?.trim();
  if (/iPhone|iPad|iPod/.test(ua)) { const v = so(/OS (\d+(?:_\d+)?)/, ua); return v ? `iOS ${v.replace('_', '.')}` : 'iOS'; }
  if (/Android/.test(ua)) {
    const v = pv ? chinh(pv) : so(/Android (\d+(?:\.\d+)?)/, ua);
    return v ? `Android ${v}` : 'Android';
  }
  if (/Windows/.test(ua)) {
    // UA-CH Windows: platformVersion >= 13 là Windows 11, 1..10 là Windows 10 (tài liệu Microsoft).
    if (pv) return Number(chinh(pv)) >= 13 ? 'Windows 11' : 'Windows 10';
    return /Windows NT 10/.test(ua) ? 'Windows 10/11' : /Windows NT 6\.[123]/.test(ua) ? 'Windows 7/8' : 'Windows';
  }
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/.test(ua)) {
    if (pv) return `macOS ${pv.split('.').slice(0, 2).join('.')}`;
    const v = so(/Mac OS X (\d+[_.]\d+)/, ua);
    return v ? `macOS ${v.replace('_', '.')}` : 'macOS';
  }
  if (/Linux/.test(ua)) return 'Linux';
  return d?.platform?.trim() || 'HĐH khác';
};

export const docLoaiMay = (ua: string, d?: UaData): ThongTinMay['loaiMay'] => {
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) return 'Máy tính bảng';
  if (d?.mobile || /iPhone|iPod|Mobile|Android/.test(ua)) return 'Điện thoại';
  return 'Máy tính';
};

/** Mẫu máy: UA-CH `model`, hoặc tên trong UA Android chưa rút gọn ("; SM-A546E Build/"), iPhone / iPad. Không rõ -> "". */
export const docMauMay = (ua: string, d?: UaData): string => {
  const m = d?.model?.trim();
  if (m) return m.slice(0, 40);
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  const a = so(/Android [\d.]+; (?:[a-z]{2}[-_][a-z]{2}; )?([^;)]+?)(?: Build\/|\))/i, ua);
  return a && a !== 'K' && !/^wv$/i.test(a) ? a.trim().slice(0, 40) : '';
};

/** Rút gọn tên GPU (ANGLE / Adreno / Mali / Apple / SwiftShader), tối đa 40 ký tự. */
export const rutGonGpu = (tho: string | null | undefined): string => {
  let s = (tho ?? '').trim();
  if (!s) return '';
  if (/SwiftShader/i.test(s)) return 'SwiftShader (phần mềm)';
  const angle = /^ANGLE \((.*)\)$/.exec(s);
  if (angle) {
    const phan = angle[1].split(', ');
    s = (phan.length >= 2 ? phan[1] : phan[0]).replace(/^ANGLE Metal Renderer: /, '');
  }
  s = s.replace(/\((?:TM|R)\)|™|®/gi, '').replace(/\(0x[0-9a-f]+\)/gi, '').replace(/\s(?:Direct3D|OpenGL|Vulkan|Metal)\S*.*$/i, '')
    .replace(/\s+vs_\d.*$/, '').replace(/\s+/g, ' ').trim();
  return s.slice(0, 40);
};

export const docThongTinMay = (
  ua: string, d: UaData | undefined, man: { w: number; h: number; dpr: number }, gpu: string | null | undefined, ngonNgu: string, muiGio: string,
): ThongTinMay => {
  // UA-CH `fullVersionList` cho Edge / Opera / Chrome đúng nhãn hơn UA (Brave ẩn mình là Chrome - chấp nhận).
  let trinhDuyet = docTrinhDuyet(ua);
  const nhan = (d?.fullVersionList ?? d?.brands ?? []).find((b) => !/Not.?A.?Brand|Chromium/i.test(b.brand));
  if (nhan && /^(Chrome|Edge|Opera) /.test(trinhDuyet)) {
    const ten = nhan.brand.replace(/^Google /, '').replace(/^Microsoft /, '');
    trinhDuyet = `${ten} ${chinh(nhan.version)}`;
  }
  const dpr = Math.round(man.dpr * 100) / 100;
  return {
    trinhDuyet, heDieuHanh: docHeDieuHanh(ua, d), loaiMay: docLoaiMay(ua, d), mauMay: docMauMay(ua, d),
    man: `${Math.round(man.w)}x${Math.round(man.h)} @${dpr}`, gpu: rutGonGpu(gpu), ngonNgu: ngonNgu.slice(0, 20), muiGio: muiGio.slice(0, 40),
  };
};

const hai = (n: number): string => String(n).padStart(2, '0');
/** "23/10/2026 07:05:09" theo giờ máy. */
export const dinhDangGio = (d: Date): string =>
  `${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()} ${hai(d.getHours())}:${hai(d.getMinutes())}:${hai(d.getSeconds())}`;

/** Các dòng của khối thông tin góc màn tải. `ma` = mã đã định dạng (`#K7Q2-M9XA`) hoặc null -> `#----`. */
export const dongThuyVanTai = (tt: ThongTinMay, phienBan: string, ma: string | null, gio: Date): string[] => [
  'BẢN THỬ KỸ THUẬT',
  phienBan.trim(),
  `${tt.trinhDuyet} · ${tt.heDieuHanh}`,
  tt.mauMay ? `${tt.loaiMay} · ${tt.mauMay}` : tt.loaiMay,
  `Màn hình ${tt.man}`,
  ...(tt.gpu ? [`GPU ${tt.gpu}`] : []),
  [tt.ngonNgu, tt.muiGio].filter(Boolean).join(' · '),
  dinhDangGio(gio),
  `Mã ${ma ?? '#----'}`,
].filter(Boolean);
