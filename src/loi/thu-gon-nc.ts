/**
 * THU GỌN TÊN TRƯỜNG NGỮ CẢNH lúc dựng (phase T2, 27/10/2026). `src/main.ts` tách ra `src/tro-choi/*` dùng chung biến qua đối tượng
 * getter `nc` (`tro-choi/ngu-canh.ts`). Tên thuộc tính KHÔNG được esbuild rút gọn như biến closure cũ -> gói khởi động +11 kB gzip.
 * Plugin Vite (chỉ `build`) gọi hàm này cho main + module: đổi MỌI tên trường `NguCanh` thành tên ngắn ở đúng ba dạng mã do
 * `tools/kiem-tra/tach-khoi.cjs` sinh: `nc.ten`, `const { a, b } = nc;`, `get ten() / set ten(v)` trong đối tượng `nc` của main, và
 * cặp TRẢ VỀ của module: `return { a, b };` cuối hàm `khoiX` <-> `const { a, b } = [await ]khoiX(nc);` ở main.
 * Máy dev giữ tên đọc được. Không có `nc[...]` / `Object.keys(nc)` - truy cập động sẽ hỏng (`kiemTruyCap` báo).
 */

/** Tên trường của interface `NguCanh` (mỗi dòng `  [readonly ]ten[?]: ...`). */
export const tenTruongNguCanh = (ma: string): string[] => {
  const than = ma.slice(ma.indexOf('export interface NguCanh'));
  return [...than.matchAll(/^ {2}(?:readonly )?([A-Za-z_$][\w$]*)\??:/gm)].map((m) => m[1]);
};

const CHU = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Tên module TRẢ VỀ (`return { a, b };` ngay trước dấu đóng hàm `khoiX`) - cũng vào bảng thu gọn. */
export const tenTraVe = (ma: string): string[] => [...ma.matchAll(/^ {2}return \{ ([^}]*) \};\n\};\s*$/gm)].flatMap((m) => m[1].split(', '));

/** Tên ngắn thứ i: a..Z, rồi aa, ab... (chỉ chữ cái - hợp lệ ở mọi vị trí tên thuộc tính). */
export const tenNgan = (i: number): string => {
  let s = '';
  let n = i;
  do { s = CHU[n % CHU.length] + s; n = Math.floor(n / CHU.length) - 1; } while (n >= 0);
  return s;
};

/** Bảng tên -> tên ngắn, theo thứ tự chữ cái (bản dựng lặp lại được). */
export const bangThuGon = (ten: string[]): Map<string, string> => new Map([...new Set(ten)].sort().map((t, i) => [t, tenNgan(i)]));

/** Đổi tên trong một tệp. Ném lỗi khi gặp `nc.<tên>` không có trong bảng (lệch với ngu-canh.ts). */
export const thuGonNc = (ma: string, bang: Map<string, string>): string => {
  const doi = (t: string): string => {
    const n = bang.get(t);
    if (!n) throw new Error(`thu-gon-nc: trường nc.${t} không có trong NguCanh`);
    return n;
  };
  const cap = (ds: string): string => ds.split(', ').map((p) => {
    const [k, ...bd] = p.split(': ');
    return `${doi(k)}: ${bd.length ? bd.join(': ') : k}`;
  }).join(', ');
  return ma
    .replace(/^( {2}return \{ )([^}]*)( \};\n\};\s*)$/gm, (_, a: string, ds: string, b: string) => a + cap(ds) + b)
    .replace(/(const \{ )([^}]*)( \} = (?:await )?khoi[A-Z][\w$]*\(nc\);)/g, (_, a: string, ds: string, b: string) => a + cap(ds) + b)
    .replace(/(?<![\w$.])nc\.([A-Za-z_$][\w$]*)/g, (_, t: string) => `nc.${doi(t)}`)
    .replace(/(const \{ )([^}]*)( \} = nc;)/g, (_, a: string, ds: string, b: string) => a + cap(ds) + b)
    .replace(/(const nc: NguCanh = \{\n)([\s\S]*?)( {4}\/\/ @nc-ket-thuc)/, (_, a: string, than: string, b: string) => a
      + than.replace(/\b(get|set) ([A-Za-z_$][\w$]*)\(/g, (_2, g: string, t: string) => `${g} ${doi(t)}(`) + b);
};
