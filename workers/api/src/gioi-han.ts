/**
 * GIỚI HẠN TẦN SUẤT (đợt 4, Phase G2) cho các tuyến GHI của Worker. Đếm trong D1 theo (khóa, phút) - một câu UPSERT ... RETURNING
 * mỗi lượt gọi, không cần Durable Object. Khóa = tuyến + mã thiết bị (đã có cookie) hoặc IP ĐÃ BĂM (SHA-256 + khóa phiên, cắt 16
 * ký tự): KHÔNG lưu IP thô (Q7). Vượt trần -> 429 + Retry-After. Lỗi CSDL khi đếm -> cho qua (đừng khóa người chơi vì bộ đếm hỏng).
 */
import type { CsdlGhi } from './csdl';

/** Trần mỗi phút theo tuyến. */
export const TRAN_PHUT: Record<string, { thietBi?: number; ip: number }> = {
  '/api/thiet-bi': { ip: 12 },
  '/api/ma-thiet-bi': { ip: 30 },
  '/api/lien-ket': { thietBi: 10, ip: 30 },
  '/api/su-kien': { thietBi: 30, ip: 120 },
  '/api/mua': { thietBi: 10, ip: 40 },
  '/api/tin-hieu': { ip: 10 },
  '/api/dang-nhap/google': { ip: 20 },
  '/api/to-cao': { thietBi: 5, ip: 20 },
  '/api/khang-nghi': { thietBi: 3, ip: 10 },
  '/api/bao-sai': { thietBi: 4, ip: 12 },
  '/api/bao-loi': { ip: 10 },
  '/api/truy-vet': { ip: 20 },
  '/api/dang-ky-phat-hanh': { ip: 5 },
};

export const bamIp = async (ip: string, muoi: string): Promise<string> => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${muoi}:${ip}`));
  return Array.from(new Uint8Array(b).slice(0, 8), (x) => x.toString(16).padStart(2, '0')).join('');
};

/** `null` = được đi tiếp; Response 429 = chặn. */
export const kiemGioiHan = async (req: Request, db: CsdlGhi, muoi: string, thietBi: string | null, bayGio = Date.now()): Promise<Response | null> => {
  const p = new URL(req.url).pathname;
  const tran = TRAN_PHUT[p];
  if (!tran || req.method === 'GET' && p !== '/api/dang-nhap/google') return null;
  const phut = Math.floor(bayGio / 60_000);
  const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'khong-ro';
  const khoa: Array<[string, number]> = [[`${p}|ip:${await bamIp(ip, muoi)}`, tran.ip]];
  if (thietBi && tran.thietBi) khoa.push([`${p}|tb:${thietBi}`, tran.thietBi]);
  try {
    for (const [k, gioi] of khoa) {
      const [r] = await db.tatCa<{ dem: number }>('INSERT INTO gioi_han (khoa, phut, dem) VALUES (?1, ?2, 1) ON CONFLICT (khoa, phut) DO UPDATE SET dem = dem + 1 RETURNING dem', k, phut);
      if ((r?.dem ?? 0) > gioi) {
        return new Response(JSON.stringify({ status: 'error', message: 'Bạn thao tác quá nhanh - thử lại sau ít giây.' }), {
          status: 429, headers: { 'content-type': 'application/json; charset=utf-8', 'retry-after': String(60 - Math.floor((bayGio % 60_000) / 1000)), 'cache-control': 'no-store' },
        });
      }
    }
  } catch { /* bộ đếm hỏng: cho qua */ }
  return null;
};

export const donGioiHan = (db: CsdlGhi, bayGio = Date.now()) => db.chayLo([{ sql: 'DELETE FROM gioi_han WHERE phut < ?1', thamSo: [Math.floor(bayGio / 60_000) - 120] }]);
