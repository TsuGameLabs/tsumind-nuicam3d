import { describe, expect, it } from 'vitest';
import { dinhDangGio, docThongTinMay, dongThuyVanTai, rutGonGpu } from '../thong-tin-may';

const MAN = { w: 390, h: 844, dpr: 3 };
const UA = {
  chromeWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
  edgeWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:144.0) Gecko/20100101 Firefox/144.0',
  safariIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  safariMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Safari/605.1.15',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
  cocCoc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) coc_coc_browser/140.0.200 Chrome/134.0.0.0 Safari/537.36',
  zalo: 'Mozilla/5.0 (Linux; Android 13; RMX3630 Build/TP1A.220905.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/138.0.7204.63 Mobile Safari/537.36 Zalo android/12100714 ZaloTheme/light ZaloLanguage/vn',
  webview: 'Mozilla/5.0 (Linux; Android 12; Pixel 6 Build/SQ3A.220705.004; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36',
  chromeAndroidRutGon: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/141.0.7390.41 Mobile/15E148 Safari/604.1',
};

describe('docThongTinMay - bảng UA', () => {
  const bang: Array<[keyof typeof UA, string, string, string, string]> = [
    ['chromeWin', 'Chrome 141', 'Windows 10/11', 'Máy tính', ''],
    ['edgeWin', 'Edge 141', 'Windows 10/11', 'Máy tính', ''],
    ['firefoxLinux', 'Firefox 144', 'Linux', 'Máy tính', ''],
    ['safariIos', 'Safari 18.5', 'iOS 18.5', 'Điện thoại', 'iPhone'],
    ['safariMac', 'Safari 18.4', 'macOS 10.15', 'Máy tính', ''],
    ['samsung', 'Samsung Internet 27', 'Android 14', 'Điện thoại', 'SM-A546E'],
    ['cocCoc', 'Cốc Cốc 140', 'Windows 10/11', 'Máy tính', ''],
    ['zalo', 'Zalo (trong ứng dụng)', 'Android 13', 'Điện thoại', 'RMX3630'],
    ['webview', 'Android WebView 140', 'Android 12', 'Điện thoại', 'Pixel 6'],
    ['chromeAndroidRutGon', 'Chrome 141', 'Android 10', 'Điện thoại', ''],
    ['ipad', 'Chrome 141', 'iOS 17.6', 'Máy tính bảng', 'iPad'],
  ];
  it.each(bang)('%s', (k, td, hdh, loai, mau) => {
    const tt = docThongTinMay(UA[k], undefined, MAN, null, 'vi-VN', 'Asia/Ho_Chi_Minh');
    expect([tt.trinhDuyet, tt.heDieuHanh, tt.loaiMay, tt.mauMay]).toEqual([td, hdh, loai, mau]);
  });

  it('UA-CH thắng phần đóng băng của UA (Android 15 + mẫu máy, Windows 11, nhãn Edge)', () => {
    const a = docThongTinMay(UA.chromeAndroidRutGon, { mobile: true, model: 'SM-S928B', platform: 'Android', platformVersion: '15.0.0', brands: [{ brand: 'Not)A;Brand', version: '8' }, { brand: 'Chromium', version: '141' }, { brand: 'Google Chrome', version: '141' }] }, MAN, null, 'vi', 'UTC');
    expect([a.heDieuHanh, a.mauMay, a.trinhDuyet]).toEqual(['Android 15', 'SM-S928B', 'Chrome 141']);
    const w = docThongTinMay(UA.edgeWin, { platform: 'Windows', platformVersion: '19.0.0', fullVersionList: [{ brand: 'Microsoft Edge', version: '141.0.3537.71' }] }, MAN, null, 'vi', 'UTC');
    expect([w.heDieuHanh, w.trinhDuyet]).toEqual(['Windows 11', 'Edge 141']);
    expect(docThongTinMay(UA.chromeWin, { platformVersion: '10.0.0' }, MAN, null, 'vi', 'UTC').heDieuHanh).toBe('Windows 10');
  });

  it('màn hình + DPR làm tròn', () => {
    expect(docThongTinMay(UA.chromeWin, undefined, { w: 1366.4, h: 768, dpr: 1.25 }, null, 'vi', 'UTC').man).toBe('1366x768 @1.25');
  });
});

describe('rutGonGpu', () => {
  it.each([
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'NVIDIA GeForce RTX 3060'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Intel UHD Graphics 620'],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'Apple M1'],
    ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'SwiftShader (phần mềm)'],
    ['Adreno (TM) 730', 'Adreno 730'],
    ['Mali-G78', 'Mali-G78'],
    ['Apple GPU', 'Apple GPU'],
    ['', ''],
  ])('%s', (vao, ra) => expect(rutGonGpu(vao)).toBe(ra));
  it('tối đa 40 ký tự', () => expect(rutGonGpu('x'.repeat(90)).length).toBe(40));
});

describe('dongThuyVanTai', () => {
  const gio = new Date(2026, 9, 23, 7, 5, 9);
  it('đủ dòng theo chốt mục 2, chưa có mã -> #----, không IP', () => {
    const tt = docThongTinMay(UA.samsung, undefined, MAN, 'Mali-G68', 'vi-VN', 'Asia/Ho_Chi_Minh');
    const d = dongThuyVanTai(tt, 'v0.14.0 build 261023.abc1234', null, gio);
    expect(d).toEqual([
      'BẢN THỬ KỸ THUẬT', 'v0.14.0 build 261023.abc1234', 'Samsung Internet 27 · Android 14', 'Điện thoại · SM-A546E',
      'Màn hình 390x844 @3', 'GPU Mali-G68', 'vi-VN · Asia/Ho_Chi_Minh', '23/10/2026 07:05:09', 'Mã #----',
    ]);
    expect(dongThuyVanTai(tt, 'v', '#K7Q2-M9XA', gio).at(-1)).toBe('Mã #K7Q2-M9XA');
  });
  it('không GPU thì bỏ dòng GPU; giờ có số 0 đứng đầu', () => {
    const tt = docThongTinMay(UA.chromeWin, undefined, MAN, null, 'vi', '');
    expect(dongThuyVanTai(tt, 'v', null, gio).some((s) => s.startsWith('GPU'))).toBe(false);
    expect(dinhDangGio(new Date(2026, 0, 2, 3, 4, 5))).toBe('02/01/2026 03:04:05');
  });
});
