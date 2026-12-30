/**
 * Từ 12/11/2026 (chuẩn hoá TsuMIND) `AGENTS.md` là NGUỒN DUY NHẤT (Phần A trỏ `.standards/`, Phần B riêng repo); `CLAUDE.md` chỉ
 * trỏ về nó (`@AGENTS.md`). Cổng phát hành kiểm: CLAUDE.md có lời trỏ + AGENTS.md có đủ hai phần.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const goc = resolve(import.meta.dirname, '../..');
const doc = (t) => { try { return readFileSync(resolve(goc, t), 'utf8'); } catch { return ''; } };
const claude = doc('CLAUDE.md');
const agents = doc('AGENTS.md');
const loi = [];
if (!/^@AGENTS\.md$/m.test(claude)) loi.push('CLAUDE.md thiếu dòng `@AGENTS.md`');
if (claude.split('\n').length > 15) loi.push('CLAUDE.md chỉ là lời trỏ - nội dung viết ở AGENTS.md Phần B');
if (!agents.includes('## Phần A') || !agents.includes('## Phần B')) loi.push('AGENTS.md thiếu Phần A / Phần B (mẫu .standards/templates/AGENTS.downstream.md)');
if (!agents.includes('.standards/AGENTS.md')) loi.push('AGENTS.md Phần A phải trỏ .standards/AGENTS.md');
if (loi.length) { for (const l of loi) console.error(`❌ ${l}`); process.exit(1); }
console.log('✓ CLAUDE.md trỏ AGENTS.md, AGENTS.md đủ Phần A + B');
