/**
 * NGUỒN trò chơi cho các phép thử dò chữ trong mã (phase T2, 27/10/2026): `src/main.ts` đã tách thành module theo miền ở
 * `src/tro-choi/`, biến closure cũ thành `nc.<tên>` - ghép main + mọi module, bỏ tiền tố `nc.` và đổi `import('../` của module về
 * `import('./` (đường như ở main) để phép thử vẫn so đúng chữ như trước khi tách.
 */
import { readdirSync, readFileSync } from 'node:fs';

export const nguonGame = (): string => ['src/main.ts', ...readdirSync('src/tro-choi').filter((t) => t.endsWith('.ts')).sort().map((t) => `src/tro-choi/${t}`)]
  .map((t) => (t === 'src/main.ts' ? readFileSync(t, 'utf8') : readFileSync(t, 'utf8').replace(/import\((['"])\.\.\//g, 'import($1./')))
  .join('\n').replace(/\bnc\./g, '');
