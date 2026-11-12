/**
 * BÁO CÁO CSP (phase SEC1, 13/11/2026 - SPEC-SEC CLI-01 / CLI-03, lõi `src/loi/bao-cao-csp.ts`).
 *   POST /api/csp-bao-cao   (chỉ qua Pages Function của trang trò chơi, `x-khach: 1`) -> 204
 *   GET  /api/studio/bao-cao-csp   (studio, vai trò xem An ninh) -> 200 dòng gần nhất
 *
 * TRẦN (hạn mức free): đếm trong ISOLATE (`CuaSoTruot`, không D1 mỗi lượt) - mỗi IP `TRAN_IP` thân / phút, cả isolate `TRAN_TONG` thân /
 * phút; vượt thì BỎ và vẫn trả 204 (`x-bo-qua: tran`) để trình duyệt không gửi lại. Gom theo khóa SHA-256, `TRAN_DONG` dòng (đầy thì chỉ
 * tăng đếm dòng đã có). Không lưu IP / cookie.
 */
import type { CsdlGhi } from './csdl';
import { ipCua } from './khach-la';
import { chuoiKhoaCsp, docBaoCaoCsp, DUONG_BAO_CAO, gomBanGhi, nguonBaoCao } from '../../../src/loi/bao-cao-csp';
import { CuaSoTruot } from '../../../src/loi/ma-thiet-bi';

export const TRAN_DONG = 2000;
export const TRAN_IP = 20;
export const TRAN_TONG = 600;

const demIp = new CuaSoTruot(2000);
const demTong = new CuaSoTruot(4);
/** Bài thử: xóa bộ đếm trong isolate. */
export const xoaDemBaoCao = (): void => { demIp.xoa(); demTong.xoa(); };

const tra = (status: number, them: Record<string, string> = {}) => new Response(null, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...them } });

const bam = async (s: string): Promise<string> => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b).slice(0, 16), (x) => x.toString(16).padStart(2, '0')).join('');
};

export const xuLyBaoCaoCsp = async (req: Request, db: CsdlGhi, bayGio = Date.now()): Promise<Response | null> => {
  if (new URL(req.url).pathname !== DUONG_BAO_CAO) return null;
  if (req.method !== 'POST') return tra(405, { allow: 'POST' });
  if (demTong.dem('tong', bayGio) > TRAN_TONG || demIp.dem(ipCua(req) ?? 'khong-ip', bayGio) > TRAN_IP) return tra(204, { 'x-bo-qua': 'tran' });
  const ds = docBaoCaoCsp(req.headers.get('content-type'), await req.text(), nguonBaoCao);
  if (typeof ds === 'string') return tra(400);
  const nhom = gomBanGhi(ds);
  if (!nhom.length) return tra(204, { 'x-bo-qua': 'rong' });
  const [dem] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM bao_cao_csp');
  const day = (dem?.n ?? 0) >= TRAN_DONG;
  const lenh = [];
  for (const [g, n] of nhom) {
    const khoa = await bam(chuoiKhoaCsp(g));
    lenh.push(day
      ? { sql: "UPDATE bao_cao_csp SET so_lan = so_lan + ?2, lan_cuoi = datetime('now') WHERE khoa = ?1", thamSo: [khoa, n] }
      : {
        sql: `INSERT INTO bao_cao_csp (khoa, che_do, chi_thi, chan, trang, tep, dong, mau, so_lan) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
          ON CONFLICT (khoa) DO UPDATE SET so_lan = so_lan + ?9, lan_cuoi = datetime('now')`,
        thamSo: [khoa, g.cheDo, g.chiThi, g.chan, g.trang, g.tep, g.dong, g.mau, n],
      });
  }
  await db.chayLo(lenh);
  return tra(204);
};

/** Cron: bỏ kiểu vi phạm không lặp lại sau 30 ngày. */
export const donBaoCaoCsp = (db: CsdlGhi) => db.chayLo([{ sql: "DELETE FROM bao_cao_csp WHERE lan_cuoi < datetime('now', '-30 days')", thamSo: [] }]);

export interface DongBaoCaoCsp { cheDo: string; chiThi: string; chan: string; trang: string; tep: string; dong: number; mau: string; soLan: number; lanDau: string; lanCuoi: string }
interface NguCanh { db: CsdlGhi; anNinh: { xem: boolean }; ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response }

export const xuLyBaoCaoCspStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] !== 'bao-cao-csp') return null;
  if (p.length !== 1 || m !== 'GET') return c.loi(405, 'Phương thức không hợp lệ.');
  if (!c.anNinh.xem) return c.loi(403, 'Vai trò của bạn không xem được báo cáo CSP.');
  const ds = await c.db.tatCa<DongBaoCaoCsp>(
    `SELECT che_do AS cheDo, chi_thi AS chiThi, chan, trang, tep, dong, mau, so_lan AS soLan, lan_dau AS lanDau, lan_cuoi AS lanCuoi
       FROM bao_cao_csp ORDER BY lan_cuoi DESC LIMIT 200`,
  );
  return c.ok(ds);
};
