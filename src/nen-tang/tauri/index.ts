/**
 * NT1 (30/11/2026) - HIỆN THỰC TAURI: khung có KIỂU ĐẦY ĐỦ nhưng CHƯA có vỏ native (vỏ dựng ở NT2, giao thức `tg://` + giải mã
 * tài nguyên ở NT3, pin SPKI + Play Integrity ở NT5, bộ cập nhật ký Ed25519 ở NT6).
 *
 * Lối tài nguyên (`tep`) đã làm ở NT3. Mỗi lối CHƯA làm đều NÉM LỖI nói rõ phase sẽ làm, KHÔNG trả giá trị giả: một lối im lặng trả `null` / `''` sẽ lọt qua phép thử
 * rồi hỏng trên máy người chơi. Tệp này KHÔNG vào gói web - `index.ts` chỉ `import()` nó khi `__NEN_TANG__ === 'tauri'`.
 * Đây cũng là NƠI DUY NHẤT được phép đọc `window.__TAURI__` (vitest `nt1-nen-tang.test.ts` kiểm).
 */
import { docNenTuUa } from '../../loi/hang-may';
import { docBanChromium } from '../kha-nang';
import type { CapNhat, ChungThuc, Luu, Mang, NenTang, NguonTep, TinNen } from '../kieu';

declare const __PHIEN_BAN__: string;

const chuaCo = (phase: string, viec: string): never => {
  throw new Error(`Vỏ native chưa có phần "${viec}" - phase ${phase} của docs/ke-hoach/KE_HOACH_NATIVE_29_11.md.`);
};

/**
 * NT3: đường tài nguyên đi qua giao thức riêng của vỏ - Rust đọc khối trong `tn.pak`, giải mã AES-256-GCM rồi trả byte.
 * WebView2 trên Windows KHÔNG nhận lược đồ lạ dạng `tg://`, nó ánh xạ thành `http://<lược đồ>.localhost/` - nên hai nền
 * hai dạng URL. THUẦN để phép thử kiểm được cả hai.
 */
export const duongTg = (ten: string, laWindows: boolean): string => {
  const t = ten.replace(/^\/+/, '');
  return laWindows ? `http://tg.localhost/tn/${t}` : `tg://tn/${t}`;
};

const laWindows = () => (typeof navigator === 'undefined' ? false : /Windows/i.test(navigator.userAgent));

const tep: NguonTep = {
  duong: (ten) => duongTg(ten, laWindows()),
  byte: async (ten) => {
    const r = await fetch(tep.duong(ten));
    if (!r.ok) throw new Error(`Không đọc được tài nguyên "${ten}" từ gói (HTTP ${r.status}).`);
    return new Uint8Array(await r.arrayBuffer());
  },
  trongMay: true,
};

/** NT2: kho của vỏ (không bị chế độ riêng tư của trình duyệt xóa). Tạm thời vẫn là kho của WebView. */
const luu: Luu = {
  doc: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  ghi: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  xoa: (k) => { try { localStorage.removeItem(k); } catch { /* kho bị chặn */ } },
};

/** NT5: lớp HTTP của Rust có pin SPKI theo tập + hạn hết hiệu lực, cấm cleartext. */
const mang: Mang = {
  goi: async (duong) => chuaCo('NT5', `gọi mạng có pin chứng thư (${duong})`),
  gocApi: '',
};

const may: TinNen = {
  nen: 'tauri',
  heDieuHanh: docNenTuUa(typeof navigator === 'undefined' ? '' : navigator.userAgent),
  webView: docBanChromium(typeof navigator === 'undefined' ? '' : navigator.userAgent),
  phienBanUngDung: typeof __PHIEN_BAN__ === 'string' ? __PHIEN_BAN__ : '0.0.0',
};

/** NT5: Android Play Integrity / iOS App Attest -> vé cho Worker kiểm, gắn vào mã thiết bị HMAC của AN-A. */
const chungThuc: ChungThuc = { the: async () => chuaCo('NT5', 'chứng thực nền tảng (Play Integrity / App Attest)') };

/** NT6: manifest + hiện vật ký Ed25519 trên R2, chặn hạ cấp, lùi bản được. */
const capNhat: CapNhat = {
  kiem: async () => chuaCo('NT6', 'kiểm bản cập nhật có ký'),
  ap: async () => chuaCo('NT6', 'áp bản cập nhật'),
};

export const nenTangTauri: NenTang = { nen: 'tauri', tep, luu, mang, may, chungThuc, capNhat };
