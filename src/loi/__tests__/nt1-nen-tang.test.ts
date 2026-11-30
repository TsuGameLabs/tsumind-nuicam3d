/**
 * NT1 (30/11/2026) - LỚP NỀN TẢNG + HẠNG MÁY. Kiểm ba thứ:
 *   1. LUẬT PHỤ THUỘC của mục 3.1 kế hoạch native (quét `import` trong mã thật) - hỏng kiến trúc là thấy ngay ở cổng, không
 *      phải lúc dựng vỏ native mới phát hiện.
 *   2. Bảng HẠNG MÁY = đúng mục 6.1 (ngưỡng tối thiểu công bố + chỉ tiêu FPS p95).
 *   3. Hiện thực WEB giữ đúng hành vi hiện tại; hiện thực TAURI chưa có thì NÉM LỖI nói rõ phase, không trả giá trị giả.
 */
import { describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { docBanChromium, tinhKhaNang } from '../../nen-tang/kha-nang';
import { nenTangWeb } from '../../nen-tang/web';
import { nenTangTauri } from '../../nen-tang/tauri';
import { docHangMay, docNenTuUa, RAM_TOI_THIEU_ANDROID, WEBVIEW_TOI_THIEU, type TinHieuMay } from '../hang-may';

const tep = execSync('git ls-files src', { encoding: 'utf8' }).split('\n').filter((f) => /\.ts$/.test(f) && !f.includes('__tests__'));
const doc = (f: string) => readFileSync(f, 'utf8');
/**
 * Bỏ chú thích trước khi quét: luật kiến trúc nói về MÃ, không về văn bản. Chính `nen-tang/kieu.ts` có nhắc `window.__TAURI__`
 * trong chú thích để ghi lại luật - quét cả chú thích thì tự báo đỏ. `//` đứng sau `:` được giữ để không cắt mất URL.
 */
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
const ma = (f: string) => boChuThich(doc(f));
/** Các dòng `import ... from '...'` (tĩnh) và `import('...')` (trễ) của một tệp - chỉ tính mã, không tính chú thích. */
const nguon = (f: string): string[] => [...ma(f).matchAll(/from\s+'([^']+)'|import\('([^']+)'\)/g)].map((m) => m[1] ?? m[2]);

describe('NT1 - luật phụ thuộc (mục 3.1 kế hoạch native)', () => {
  it('quét được mã thật (không phải phép thử rỗng)', () => {
    expect(tep.length).toBeGreaterThan(100);
    expect(tep.filter((f) => f.startsWith('src/nen-tang/')).length).toBeGreaterThanOrEqual(5);
  });

  it('`src/loi/` KHÔNG nhập `src/nen-tang/` - lõi thuần không được biết nền tảng', () => {
    const sai = tep.filter((f) => f.startsWith('src/loi/')).filter((f) => nguon(f).some((x) => /nen-tang/.test(x)));
    expect(sai).toEqual([]);
  });

  it('`src/nen-tang/` KHÔNG nhập three.js - đây là lớp nền tảng, không dựng hình', () => {
    const sai = tep.filter((f) => f.startsWith('src/nen-tang/')).filter((f) => nguon(f).some((x) => x === 'three' || x.startsWith('three/')));
    expect(sai).toEqual([]);
  });

  it('`window.__TAURI__` chỉ xuất hiện trong `src/nen-tang/tauri/`', () => {
    const sai = tep.filter((f) => !f.startsWith('src/nen-tang/tauri/')).filter((f) => /__TAURI__/.test(ma(f)));
    expect(sai).toEqual([]);
  });

  it('`nen-tang/index.ts` nhập `./tauri` CHỈ bằng import() trễ - gói web không được chứa vỏ native', () => {
    const s = ma('src/nen-tang/index.ts');
    expect(s).not.toMatch(/from\s+'\.\/tauri'/);
    expect(s).toMatch(/import\('\.\/tauri'\)/);
    expect(s).toMatch(/__NEN_TANG__/);
  });

  it('ngoài `src/nen-tang/`, không ai nhập thẳng `web/` hay `tauri/` - phải đi qua cửa `index.ts`', () => {
    const sai = tep.filter((f) => !f.startsWith('src/nen-tang/')).filter((f) => nguon(f).some((x) => /nen-tang\/(web|tauri)/.test(x)));
    expect(sai).toEqual([]);
  });

  it('`__NEN_TANG__` được khai trong `vite.config.ts` (bản studio dùng chung khối define đó)', () => {
    const v = doc('vite.config.ts');
    expect(v).toMatch(/__NEN_TANG__:\s*JSON\.stringify/);
    expect(doc('vite.studio.config.ts')).toMatch(/define:\s*g\.define/);
  });
});

describe('NT1 - bảng hạng máy (mục 6.1)', () => {
  const may = (x: Partial<TinHieuMay>): TinHieuMay => ({ heDieuHanh: 'android', webView: 120, ...x });

  it('Android: cờ đầu -> cao / 58 fps, tầm trung -> vừa / 45, tối thiểu -> thấp / 30', () => {
    expect(docHangMay(may({ boNhoGb: 8, soLoi: 8, camUng: true }))).toMatchObject({ hang: 'android-cao', muc: 'cao', fps: 58, dat: true });
    expect(docHangMay(may({ boNhoGb: 6, soLoi: 8, camUng: true }))).toMatchObject({ hang: 'android-pho-thong', muc: 'vua', fps: 45, dat: true });
    expect(docHangMay(may({ boNhoGb: 4, soLoi: 4, camUng: true }))).toMatchObject({ hang: 'android-toi-thieu', muc: 'thap', fps: 30, dat: true });
  });

  it('Windows: 16 GB -> cao / 60 fps, 8 GB -> vừa / 50 fps', () => {
    expect(docHangMay({ heDieuHanh: 'windows', boNhoGb: 16, soLoi: 8 })).toMatchObject({ hang: 'windows-pho-thong', muc: 'cao', fps: 60, dat: true });
    expect(docHangMay({ heDieuHanh: 'windows', boNhoGb: 8, soLoi: 4 })).toMatchObject({ hang: 'windows-toi-thieu', muc: 'vua', fps: 50, dat: true });
  });

  it('máy ít lõi bị hạ về "thấp" dù rổ hạng theo RAM cao hơn (doanMuc của bản web vẫn có tiếng nói)', () => {
    const r = docHangMay(may({ boNhoGb: 8, soLoi: 2, camUng: true }));
    expect(r.muc).toBe('thap');
    expect(r.hang).toBe('android-toi-thieu');
  });

  it('DƯỚI ngưỡng công bố -> dat = false kèm lý do đọc được cho người chơi (ma trận X8)', () => {
    const cu = docHangMay(may({ boNhoGb: 6, soLoi: 8, webView: 105 }));
    expect(cu.dat).toBe(false);
    expect(cu.thieu.join(' ')).toContain(String(WEBVIEW_TOI_THIEU));
    expect(cu.thieu.join(' ')).toMatch(/WebView/);

    const it2 = docHangMay(may({ boNhoGb: 3, soLoi: 8 }));
    expect(it2.dat).toBe(false);
    expect(it2.thieu.join(' ')).toContain(String(RAM_TOI_THIEU_ANDROID));

    expect(docHangMay(may({ boNhoGb: 6, soLoi: 8, gles3: false })).dat).toBe(false);
    expect(docHangMay({ heDieuHanh: 'windows', boNhoGb: 4, soLoi: 4 }).dat).toBe(false);
  });

  it('không biết gì về máy (trình duyệt không khai) -> vẫn chạy được, không chặn ai', () => {
    const r = docHangMay({ heDieuHanh: 'khac' });
    expect(r).toMatchObject({ hang: 'khac', muc: 'vua', fps: 45, dat: true, thieu: [] });
    expect(docHangMay({ heDieuHanh: 'android' }).dat).toBe(true);   // thiếu RAM / WebView: không kết luận là dưới ngưỡng
  });

  it('đọc nền từ UA', () => {
    expect(docNenTuUa('Mozilla/5.0 (Linux; Android 13; K) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile')).toBe('android');
    expect(docNenTuUa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('ios');
    expect(docNenTuUa('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/121.0')).toBe('windows');
    expect(docNenTuUa('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605')).toBe('macos');
    expect(docNenTuUa('Mozilla/5.0 (X11; Linux x86_64) Chrome/120')).toBe('linux');
    expect(docNenTuUa('')).toBe('khac');
  });
});

describe('NT1 - dò khả năng', () => {
  const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 13; K) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36';

  it('số bản Chromium từ UA; không có thì null', () => {
    expect(docBanChromium(UA_ANDROID)).toBe(120);
    expect(docBanChromium('Chromium/98.0')).toBe(98);
    expect(docBanChromium('Mozilla/5.0 (iPhone) Version/17.0 Safari/605')).toBeNull();
    expect(docBanChromium('')).toBeNull();
  });

  it('KTX2: bản WEB luôn TẮT (CSP của Pages), bản TAURI bật khi có WebGL2', () => {
    const mt = { ua: UA_ANDROID, soLoi: 8, boNhoGb: 8, soCham: 5, thuWebGl2: () => true, thuLuu: () => true };
    expect(tinhKhaNang('web', mt).ktx2).toBe(false);
    expect(tinhKhaNang('tauri', mt).ktx2).toBe(true);
    expect(tinhKhaNang('tauri', { ...mt, thuWebGl2: () => false }).ktx2).toBe(false);
  });

  it('gói tín hiệu + hạng máy đi kèm; thiếu thông tin thì có mặc định an toàn', () => {
    const k = tinhKhaNang('tauri', { ua: UA_ANDROID, soLoi: 8, boNhoGb: 8, soCham: 5, dpr: 3, coWebGpu: true, thuWebGl2: () => true, thuLuu: () => false });
    expect(k).toMatchObject({ webgl2: true, webgpu: true, soLoi: 8, boNhoGb: 8, camUng: true, dpr: 3, luuDuoc: false });
    expect(k.tinHieu).toMatchObject({ heDieuHanh: 'android', webView: 120, gles3: true });
    expect(k.hang).toMatchObject({ hang: 'android-cao', fps: 58 });

    const trong = tinhKhaNang('web', {});
    expect(trong).toMatchObject({ webgl2: false, webgpu: false, ktx2: false, soLoi: 4, boNhoGb: null, camUng: false, dpr: 1, luuDuoc: false });
  });
});

describe('NT1 - hiện thực web giữ đúng hành vi hiện tại', () => {
  it('tài nguyên là URL công khai cùng origin; đường tuyệt đối / http giữ nguyên', () => {
    expect(nenTangWeb.nen).toBe('web');
    expect(nenTangWeb.tep.trongMay).toBe(false);
    expect(nenTangWeb.tep.duong('models/cay.abc.glb')).toBe('/models/cay.abc.glb');
    expect(nenTangWeb.tep.duong('/data/dia-hinh.bin')).toBe('/data/dia-hinh.bin');
    expect(nenTangWeb.tep.duong('https://x/y.glb')).toBe('https://x/y.glb');
    expect(nenTangWeb.mang.gocApi).toBe('');
  });

  it('kho bị chặn (riêng tư / đầy) thì CHẠY TIẾP, không ném lỗi', () => {
    expect(() => nenTangWeb.luu.doc('ban-do-3d.khong-co')).not.toThrow();
    expect(() => nenTangWeb.luu.xoa('ban-do-3d.khong-co')).not.toThrow();
    expect(typeof nenTangWeb.luu.ghi('ban-do-3d.nt1-thu', '1')).toBe('boolean');
  });

  it('web không có chứng thực nền tảng và không có luồng cập nhật riêng (service worker lo)', async () => {
    await expect(nenTangWeb.chungThuc.the('x')).resolves.toBeNull();
    await expect(nenTangWeb.capNhat.kiem()).resolves.toBeNull();
  });
});

describe('NT1 - hiện thực tauri: chưa làm thì NÉM LỖI nói rõ phase', () => {
  it('đường tài nguyên đi qua giao thức riêng của vỏ', () => {
    expect(nenTangTauri.nen).toBe('tauri');
    expect(nenTangTauri.tep.trongMay).toBe(true);
    // Dạng URL khác nhau theo nền (Windows: http://tg.localhost/) - kiểm kỹ ở `nt3-goi-tai-nguyen.test.ts`.
    expect(nenTangTauri.tep.duong('/models/cay.glb')).toMatch(/\/tn\/models\/cay\.glb$/);
  });

  it('mỗi lối chưa có đều ném lỗi kèm MÃ PHASE - không trả giá trị giả lọt qua phép thử', async () => {
    // `tep.byte` KHÔNG còn ở đây: NT3 đã hiện thực (đọc qua `tg://`) - xem `nt3-goi-tai-nguyen.test.ts`.
    await expect(nenTangTauri.mang.goi('/api/toi')).rejects.toThrow(/NT5/);
    await expect(nenTangTauri.chungThuc.the('x')).rejects.toThrow(/NT5/);
    await expect(nenTangTauri.capNhat.kiem()).rejects.toThrow(/NT6/);
    await expect(nenTangTauri.capNhat.ap()).rejects.toThrow(/NT6/);
  });
});
