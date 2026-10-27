/**
 * NGUỒN World Editor cho các phép thử dò chữ trong mã (phase T1, 27/10/2026): `src/studio/main.ts` đã tách thành module theo miền, biến
 * closure cũ thành `nc.<tên>` - ghép main + mọi module của studio và bỏ tiền tố `nc.` để phép thử vẫn so đúng chữ như trước khi tách.
 */
import { readdirSync, readFileSync } from 'node:fs';

export const nguonStudio = (): string => ['main.ts', ...readdirSync('src/studio').filter((t) => t.endsWith('.ts') && t !== 'main.ts').sort()]
  .map((t) => readFileSync(`src/studio/${t}`, 'utf8')).join('\n').replace(/\bnc\./g, '');
