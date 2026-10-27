/**
 * TÁCH MỘT KHỐI của closure `khoiDong` (src/studio/main.ts) ra module riêng - phase T1 (27/10/2026). Không đổi hành vi: mọi biến
 * closure khối dùng (khai NGOÀI khối) thành `nc.<tên>` (getter; `let` có thêm setter - gán trong module vẫn đổi biến của main), các
 * tên khai TRONG khối mà phần còn lại dùng được module trả về và main gỡ ra đúng chỗ cũ (thứ tự chạy giữ nguyên).
 *   node tools/kiem-tra/tach-khoi.cjs <dòng đầu> <dòng cuối> <tệp module không đuôi> <tên hàm> "<mô tả một dòng>"
 * Kiểu của `nc` sinh vào `src/studio/ngu-canh.ts` (checker in kiểu). Dòng phải trùng ranh câu lệnh cấp 1 của `khoiDong`.
 * `let` khai trong khối mà ngoài khối dùng: công cụ DỪNG - dời khai báo ra main trước rồi chạy lại. Kiểu main không nhập (vd
 * `KhungNhin`): thêm `import type` tay vào ngu-canh.ts TRƯỚC dòng `// @nhap` (vùng sau dòng đó công cụ sinh lại).
 */
const ts = require(process.cwd() + '/node_modules/typescript');
const fs = require('fs');
const path = require('path');

const MAIN = path.resolve('src/studio/main.ts');
const NC = path.resolve('src/studio/ngu-canh.ts');
const [A, B] = process.argv.slice(2, 4).map(Number);
const tenTep = process.argv[4]; const tenHam = process.argv[5]; const moTa = process.argv[6] ?? '';
if (!A || !B || !tenTep || !tenHam) { console.error('thiếu tham số'); process.exit(2); }

const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile('tsconfig.json', ts.sys.readFile).config, ts.sys, process.cwd());
const prog = ts.createProgram([MAIN], cfg.options);
const ck = prog.getTypeChecker();
const sf = prog.getSourceFile(MAIN);
const src = sf.text;
const dongCua = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;

let kd;
const tim = (n) => { if (ts.isVariableDeclaration(n) && n.name.getText() === 'khoiDong') kd = n.initializer; else ts.forEachChild(n, tim); };
tim(sf);
const than = kd.body;

// Khai báo cấp 1 của khoiDong: symbol -> thông tin.
const khai = new Map();
const ghiTen = (bn, laLet, dong, kieuViet) => {
  if (ts.isIdentifier(bn)) khai.set(ck.getSymbolAtLocation(bn), { ten: bn.text, laLet, dong, kieuViet, nut: bn });
  else for (const e of bn.elements ?? []) if (e.name) ghiTen(e.name, laLet, dong, null);
};
for (const s of than.statements) {
  const dong = dongCua(s.getStart());
  if (ts.isVariableStatement(s)) {
    const laLet = !(s.declarationList.flags & ts.NodeFlags.Const);
    for (const d of s.declarationList.declarations) ghiTen(d.name, laLet, dong, d.type ? d.type.getText() : null);
  } else if (ts.isFunctionDeclaration(s) && s.name) khai.set(ck.getSymbolAtLocation(s.name), { ten: s.name.text, laLet: false, dong, kieuViet: null, nut: s.name });
}

const cau = than.statements.filter((s) => dongCua(s.getStart()) >= A && dongCua(s.getEnd()) <= B);
if (!cau.length) { console.error('không có câu lệnh trong khoảng'); process.exit(2); }
const pos0 = cau[0].getFullStart(); const pos1 = cau[cau.length - 1].getEnd();
const trong = (p) => p >= pos0 && p < pos1;
for (const s of than.statements) {
  const a = s.getStart(); const b = s.getEnd();
  if ((a < pos0 && b > pos0) || (a < pos1 && b > pos1)) { console.error('khoảng cắt ngang câu lệnh dòng', dongCua(a)); process.exit(2); }
}

const symCua = (id) => {
  const p = id.parent;
  if (ts.isShorthandPropertyAssignment(p) && p.name === id) return ck.getShorthandAssignmentValueSymbol(p);
  return ck.getSymbolAtLocation(id);
};
const laTenThuocTinh = (id) => {
  const p = id.parent;
  return (ts.isPropertyAccessExpression(p) && p.name === id) || (ts.isPropertyAssignment(p) && p.name === id)
    || (ts.isMethodDeclaration(p) && p.name === id) || (ts.isPropertySignature(p) && p.name === id) || (ts.isQualifiedName(p) && p.right === id)
    || (ts.isBindingElement(p) && p.propertyName === id) || (ts.isGetAccessor(p) && p.name === id) || (ts.isSetAccessor(p) && p.name === id);
};

const vao = new Map(); // ten -> info
const ra = new Map();
const sua = []; // [pos, end, chu]
let coAwait = false;
const duyet = (n, laTrong, laHam) => {
  if (laTrong && !laHam && ts.isAwaitExpression(n)) coAwait = true;
  if (ts.isIdentifier(n) && !laTenThuocTinh(n)) {
    const sy = symCua(n); const k = sy && khai.get(sy);
    if (k && k.nut !== n) {
      const kTrong = trong(k.nut.getStart());
      if (laTrong && !kTrong) {
        vao.set(k.ten, k);
        const p = n.parent;
        sua.push(ts.isShorthandPropertyAssignment(p) ? [n.getStart(), n.getEnd(), `${n.text}: nc.${n.text}`] : [n.getStart(), n.getEnd(), `nc.${n.text}`]);
      } else if (!laTrong && kTrong) ra.set(k.ten, k);
    }
  }
  const ham = laHam || ts.isFunctionLike(n);
  ts.forEachChild(n, (c) => duyet(c, laTrong || trong(c.getStart()), ham));
};
for (const s of than.statements) duyet(s, trong(s.getStart()), false);

const raLet = [...ra.values()].filter((k) => k.laLet);
if (raLet.length) { console.error('DỪNG - let khai trong khối mà ngoài khối dùng:', raLet.map((k) => k.ten).join(', ')); process.exit(3); }

// Thân khối đã đổi tên.
let khoi = src.slice(pos0, pos1);
for (const [a, b, c] of sua.sort((x, y) => y[0] - x[0])) khoi = khoi.slice(0, a - pos0) + c + khoi.slice(b - pos0);
khoi = khoi.replace(/^\n+/, '');

// Kiểu các trường nc mới.
const ncCu = fs.existsSync(NC) ? fs.readFileSync(NC, 'utf8') : '';
const daCo = new Set([...ncCu.matchAll(/^  (?:readonly )?([A-Za-z_$][\w$]*)[?]?:/gm)].map((m) => m[1]));
const kieuCua = (k) => {
  if (k.kieuViet) return k.kieuViet;
  const t = ck.getTypeAtLocation(k.nut);
  return ck.typeToString(t, sf, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope | ts.TypeFormatFlags.WriteArrowStyleSignature);
};
const moi = [...vao.values()].filter((k) => !daCo.has(k.ten)).sort((x, y) => x.dong - y.dong);
const dongNc = moi.map((k) => `  ${k.laLet ? '' : 'readonly '}${k.ten}: ${kieuCua(k)};`);

// Ghi ngu-canh.ts: chèn trường trước dấu đóng interface.
const DAU_NC = `/**\n * NGỮ CẢNH của World Editor (phase T1, 27/10/2026): mọi biến của closure \`khoiDong\` (src/studio/main.ts) mà một module tách ra dùng.\n * main.ts dựng MỘT đối tượng getter (+ setter cho \`let\`) - module đọc / gán qua \`nc.<tên>\` như biến closure cũ. Trường sinh bởi\n * \`tools/kiem-tra/tach-khoi.cjs\`; sửa tay được (đổi kiểu cho gọn) miễn tsc xanh.\n */\n// @nhap\n\nexport interface NguCanh {\n}\n`;
let nc = ncCu || DAU_NC;
if (dongNc.length) nc = nc.replace(/\n}\n$/, `\n${dongNc.join('\n')}\n}\n`);

// Nhập (import) của main: chép những tên module / ngu-canh dùng tới.
const nhapMain = sf.statements.filter(ts.isImportDeclaration);
const locNhap = (than2) => {
  const ra2 = [];
  for (const im of nhapMain) {
    const nguon = im.moduleSpecifier.text;
    // Nhập do chính công cụ thêm vào main (ngữ cảnh, hàm khoi* của module khác) không chép sang module.
    if (nguon === './ngu-canh' || /^import \{ khoi[A-Z][\w$]* \} from '\.\/[\w-]+';$/.test(im.getText())) continue;
    const cl = im.importClause; if (!cl) continue;
    // Tên đứng riêng (không phải `.ten` thuộc tính); `...ten` (trải) vẫn tính là dùng.
    const dung = (t) => new RegExp(`(?<![\\w$])(?:(?<=\\.\\.\\.)|(?<!\\.))${t.replace(/\$/g, '\\$')}(?![\\w$])`).test(than2);
    if (cl.namedBindings && ts.isNamespaceImport(cl.namedBindings)) { if (dung(cl.namedBindings.name.text)) ra2.push(`import ${cl.isTypeOnly ? 'type ' : ''}* as ${cl.namedBindings.name.text} from '${nguon}';`); continue; }
    const ten = [];
    if (cl.namedBindings) for (const e of cl.namedBindings.elements) if (dung(e.name.text)) ten.push(e.getText());
    const mac = cl.name && dung(cl.name.text) ? cl.name.text : null;
    if (!ten.length && !mac) continue;
    ra2.push(`import ${cl.isTypeOnly ? 'type ' : ''}${mac ?? ''}${mac && ten.length ? ', ' : ''}${ten.length ? `{ ${ten.join(', ')} }` : ''} from '${nguon}';`);
  }
  return ra2;
};
const thanNc = nc.slice(nc.indexOf('export interface'));
const nhapNc = locNhap(thanNc).map((d) => (d.startsWith('import type') || d.includes('* as') ? d : d.replace(/^import \{/, 'import type {'))).map((d) => d.replace(/^import (?!type )/, 'import type ').replace(/([{,] )type /g, '$1'));
nc = nc.replace(/\/\/ @nhap\n[\s\S]*?\nexport interface/, `// @nhap\n${nhapNc.join('\n')}\n\nexport interface`);
fs.writeFileSync(NC, nc);

const tenRa = [...ra.values()].sort((x, y) => x.dong - y.dong).map((k) => k.ten);
const thanMod = `export const ${tenHam} = ${coAwait ? 'async ' : ''}(nc: NguCanh) => {\n${khoi}\n${tenRa.length ? `  return { ${tenRa.join(', ')} };\n` : ''}};\n`;
const nhapMod = locNhap(thanMod);
const tepMod = path.resolve(`src/studio/${tenTep}.ts`);
fs.writeFileSync(tepMod, `/** ${moTa} Tách từ closure \`khoiDong\` của main.ts (phase T1) - biến dùng chung qua \`nc\` (ngu-canh.ts). */\n${nhapMod.join('\n')}\nimport type { NguCanh } from './ngu-canh';\n\n${thanMod}`);

// Sửa main: thay khối bằng lời gọi; thêm getter vào đối tượng nc; thêm import.
const goi = `${tenRa.length ? `const { ${tenRa.join(', ')} } = ` : ''}${coAwait ? 'await ' : ''}${tenHam}(nc);`;
let m = src.slice(0, pos0) + `\n  ${goi}` + src.slice(pos1);
const getter = moi.map((k) => (k.laLet ? `    get ${k.ten}() { return ${k.ten}; }, set ${k.ten}(v) { ${k.ten} = v; },` : `    get ${k.ten}() { return ${k.ten}; },`));
if (!m.includes('// @nc-ket-thuc')) {
  // Dựng đối tượng nc ngay đầu khoiDong (getter đọc trễ - không chạm TDZ trước lúc module chạy).
  m = m.replace('const khoiDong = async (): Promise<void> => {\n', `const khoiDong = async (): Promise<void> => {\n  // Phase T1: ngữ cảnh cho các module tách ra (xem ngu-canh.ts).\n  const nc: NguCanh = {\n    // @nc-ket-thuc\n  };\n`);
}
if (getter.length) m = m.replace('    // @nc-ket-thuc', `${getter.join('\n')}\n    // @nc-ket-thuc`);
const nhapMoi = `import { ${tenHam} } from './${tenTep}';\n`;
if (!m.includes("import type { NguCanh } from './ngu-canh';")) m = m.replace("declare const __PHIEN_BAN__", `import type { NguCanh } from './ngu-canh';\ndeclare const __PHIEN_BAN__`);
m = m.replace("import type { NguCanh } from './ngu-canh';\n", `import type { NguCanh } from './ngu-canh';\n${nhapMoi}`);
fs.writeFileSync(MAIN, m);
console.log(`${tenTep}: ${cau.length} câu lệnh, dòng ${A}-${B}; vào ${vao.size} (mới ${moi.length}), ra ${tenRa.length}: ${tenRa.join(' ')}${coAwait ? ' [async]' : ''}`);
