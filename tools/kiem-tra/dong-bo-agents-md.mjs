/**
 * AGENTS.md là BẢN SAO của CLAUDE.md (hai công cụ agent đọc hai tên tệp, một nguồn). `--check` (mặc định, cổng phát hành): khác
 * nhau thì thoát 1. `--apply`: chép CLAUDE.md -> AGENTS.md.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const goc = resolve(import.meta.dirname, '../..');
const nguon = readFileSync(resolve(goc, 'CLAUDE.md'), 'utf8');
const dich = resolve(goc, 'AGENTS.md');
if (process.argv.includes('--apply')) { writeFileSync(dich, nguon); console.log('✓ Đã chép CLAUDE.md -> AGENTS.md'); process.exit(0); }
let cu = '';
try { cu = readFileSync(dich, 'utf8'); } catch { /* chưa có */ }
if (cu !== nguon) { console.error('❌ AGENTS.md lệch CLAUDE.md - chạy: node tools/kiem-tra/dong-bo-agents-md.mjs --apply'); process.exit(1); }
console.log('✓ AGENTS.md khớp CLAUDE.md');
