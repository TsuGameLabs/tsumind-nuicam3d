/** AN1: gắn Origin studio + mã CSRF đúng phiên (tính như Worker) vào yêu cầu GHI của phép thử tuyến studio. */
import { maCsrf } from '../../../../workers/api/src/kiem-toan';

const docThan = (jwt: string): Record<string, unknown> => {
  const s = jwt.split('.')[1] ?? '';
  try { return JSON.parse(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); } catch { return {}; }
};
export const themGhi = async (h: Headers, env: { PHIEN_KHOA?: string; ACCESS_AUD?: string }): Promise<void> => {
  h.set('origin', 'https://studio-ban-do-3d.tsudev.com');
  const t = docThan(h.get('cf-access-jwt-assertion') ?? '');
  const email = typeof t.email === 'string' ? t.email.trim().toLowerCase() : '';
  h.set('x-studio-csrf', await maCsrf((env.PHIEN_KHOA || env.ACCESS_AUD) ?? '', email, typeof t.sub === 'string' ? t.sub : '', typeof t.iat === 'number' ? Math.floor(t.iat) : 0));
};
