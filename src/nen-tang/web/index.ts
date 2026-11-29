/**
 * NT1 (30/11/2026) - HIỆN THỰC WEB của lớp nền tảng: ĐÚNG hành vi hiện tại của trò chơi / studio, không thêm không bớt.
 * Mọi thứ ở đây là thứ repo đang làm sẵn (fetch cùng origin, `localStorage` bọc try, service worker lo cập nhật) - gom lại một
 * chỗ để bản native (NT2+) thay từng mảnh mà phần còn lại của mã không phải sửa.
 */
import { docNenTuUa } from '../../loi/hang-may';
import { docBanChromium } from '../kha-nang';
import type { CapNhat, ChungThuc, Luu, Mang, NenTang, NguonTep, TinNen } from '../kieu';

declare const __PHIEN_BAN__: string;

/** Web: tài nguyên là URL công khai có mã băm, Pages / CDN phục vụ - KHÔNG đưa qua Function (đốt hạn mức free). */
const tep: NguonTep = {
  duong: (ten) => (ten.startsWith('/') || /^https?:/.test(ten) ? ten : `/${ten}`),
  byte: async (ten) => {
    const r = await fetch(tep.duong(ten));
    if (!r.ok) throw new Error(`Không tải được ${ten} (HTTP ${r.status}).`);
    return new Uint8Array(await r.arrayBuffer());
  },
  trongMay: false,
};

/** `localStorage` bọc try như `src/studio/chung.ts` - chế độ riêng tư / kho đầy thì CHẠY TIẾP, không ném lỗi. */
const luu: Luu = {
  doc: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  ghi: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  xoa: (k) => { try { localStorage.removeItem(k); } catch { /* riêng tư */ } },
};

const mang: Mang = { goi: (d, o) => fetch(d, o), gocApi: '' };

const may: TinNen = {
  nen: 'web',
  heDieuHanh: docNenTuUa(typeof navigator === 'undefined' ? '' : navigator.userAgent),
  webView: docBanChromium(typeof navigator === 'undefined' ? '' : navigator.userAgent),
  phienBanUngDung: typeof __PHIEN_BAN__ === 'string' ? __PHIEN_BAN__ : '0.0.0',
};

/** Web KHÔNG có chứng thực nền tảng. Mã thiết bị HMAC của AN-A là cơ chế KHÁC, vẫn chạy bình thường. */
const chungThuc: ChungThuc = { the: async () => null };

/** Web: service worker (`public/sw.js`) đã lo bản mới -> không có luồng cập nhật riêng; `ap` chỉ tải lại trang. */
const capNhat: CapNhat = {
  kiem: async () => null,
  ap: async () => { if (typeof location !== 'undefined') location.reload(); },
};

export const nenTangWeb: NenTang = { nen: 'web', tep, luu, mang, may, chungThuc, capNhat };
