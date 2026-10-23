/**
 * U4 (23/10/2026) - XE NPC MƯỢT. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Đo theo TỪNG khung (requestAnimationFrame ghi
 * `window.__xeCo()` + vị trí người chơi + `__tg`) rồi tính chỉ số trên đồng hồ trò chơi:
 *   wMax   - tốc độ quay hướng xe lớn nhất (rad/giây) - giật góc cạnh khi lách / thôi lách / qua khúc gấp
 *   doiDau - số lần gia tốc đổi dấu mỗi giây (|a| > 0,4) - dừng-chạy-dừng
 *   dungChay - số lần chuyển dừng <-> chạy
 *   minKc  - khoảng cách tâm xe - người chơi nhỏ nhất (không xuyên)
 *   chan  - người chơi đứng chắn GIỮA làn, 22 m trước một xe đang chạy
 *   mep   - người chơi đứng SÁT MÉP vùng phanh (lệch ngang đúng biên hành lang)
 * Khung 400x260 (máy không GPU). In số đo; `NGUONG=1` thì kiểm ngưỡng (sau khi sửa).
 */
import { chay, kiem, moi, DA_QUA_MAN_DAU } from './chung.mjs';

// Mức Thấp TẮT người / xe tự động (main.ts) - ép mức Vừa.
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.do-hoa': 'vua' };

const NGUONG = process.env.NGUONG === '1';
// Máy không GPU ở mức Vừa chạy ~0,1 lần thời gian thật: khung nhỏ 400x260 + 12 giây trò chơi (GIAY= đổi được).
const GIAY = Number(process.env.GIAY ?? 12);
const quy = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const choTg = async (p, giay) => { const t0 = await p.evaluate(() => window.__tg); await p.waitForFunction((t) => window.__tg > t, t0 + giay, { timeout: 900000 }); };

const do1 = async (p, ten, lechNgang) => {
  await p.waitForFunction(() => (window.__xeCo?.() ?? []).some((x) => x.toc > 2 && !x.loai.startsWith('may')), null, { timeout: 600000 });
  const c = await p.evaluate(() => window.__xeCo().filter((x) => x.toc > 2 && !x.loai.startsWith('may')).sort((a, b) => b.toc - a.toc)[0]);
  // Đứng trước mũi xe 22 m, lệch ngang `lechNgang` m (dương = bên phải theo chiều chạy).
  const [px, pz] = [c.x + c.fx * 22 - c.fz * lechNgang, c.z + c.fz * 22 + c.fx * lechNgang];
  await p.evaluate(([x, z, h]) => window.__q3.den(x, z, h), [px, pz, c.h + Math.PI]);
  await p.evaluate((ma) => {
    window.__ghiU4 = [];
    const f = () => { const x = window.__xeCo().find((v) => v.ma === ma); const c = window.__camera(); if (x) window.__ghiU4.push({ t: window.__tg, x: x.x, z: x.z, h: x.h, toc: x.toc, pha: x.pha, px: c.x, pz: c.z }); if (window.__ghiU4.length < 20000) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }, c.ma);
  await choTg(p, GIAY);
  const g = await p.evaluate(() => { const g = window.__ghiU4; window.__ghiU4 = []; return g; });
  let wMax = 0; let doiDau = 0; let dungChay = 0; let minKc = Infinity; let aTruoc = 0; let dungTruoc = null; let soKhung = 0; const pha = new Set();
  for (let i = 1; i < g.length; i += 1) {
    const dt = g[i].t - g[i - 1].t;
    if (dt <= 1e-4) continue;
    soKhung += 1;
    const dTho = Math.hypot(g[i].x - g[i - 1].x, g[i].z - g[i - 1].z);
    if (dTho > 30) continue; // xe đảo đầu tuyến / bị dời: bỏ khung
    wMax = Math.max(wMax, Math.abs(quy(g[i].h - g[i - 1].h)) / dt);
    const a = (g[i].toc - g[i - 1].toc) / dt;
    if (Math.abs(a) > 0.4) { if (aTruoc && Math.sign(a) !== Math.sign(aTruoc)) doiDau += 1; aTruoc = a; }
    const dung = Math.abs(g[i].toc) < 0.3;
    if (dungTruoc !== null && dung !== dungTruoc) dungChay += 1;
    dungTruoc = dung;
    minKc = Math.min(minKc, Math.hypot(g[i].x - g[i].px, g[i].z - g[i].pz));
    pha.add(g[i].pha);
  }
  const giay = g.length ? g.at(-1).t - g[0].t : 0;
  const r = { ten, loai: c.loai, khung: soKhung, giay: +giay.toFixed(1), wMax: +wMax.toFixed(2), doiDauMoiGiay: +(doiDau / Math.max(1, giay)).toFixed(2), dungChay, minKc: +minKc.toFixed(2), pha: [...pha].join(',') };
  console.log('  ', JSON.stringify(r));
  return r;
};

await chay({
  async chan() {
    console.log('NGƯỜI CHƠI ĐỨNG CHẮN GIỮA LÀN');
    const p = await moi('/tham-quan.html?gio=10', { kho: KHO, khung: { width: 400, height: 260 } });
    const r = await do1(p, 'chan', 0);
    kiem(r.minKc > 1.2, 'không xuyên người chơi', `${r.minKc} m`);
    if (NGUONG) {
      kiem(r.wMax < 1.6, 'hướng xe quay êm (< 1,6 rad/giây)', String(r.wMax));
      kiem(r.doiDauMoiGiay < 0.6, 'gia tốc không đổi dấu liên tục', String(r.doiDauMoiGiay));
      kiem(r.dungChay <= 4, 'không dừng-chạy-dừng', String(r.dungChay));
    }
    await p.context().close();
  },
  async mep() {
    console.log('NGƯỜI CHƠI ĐỨNG SÁT MÉP VÙNG PHANH');
    const p = await moi('/tham-quan.html?gio=10', { kho: KHO, khung: { width: 400, height: 260 } });
    // Biên hành lang `vatChan`: rong / 2 + r + 0,35 (xe máy rộng ~0,7 m, người 0,4) - đứng đúng biên dao động.
    const r = await do1(p, 'mep', 1.1);
    kiem(r.minKc > 0.8, 'không xuyên người chơi', `${r.minKc} m`);
    if (NGUONG) {
      kiem(r.dungChay <= 4, 'sát mép vùng phanh: không bật / tắt dừng mỗi khung', String(r.dungChay));
      kiem(r.doiDauMoiGiay < 0.6, 'gia tốc không đổi dấu liên tục', String(r.doiDauMoiGiay));
    }
    await p.context().close();
  },
});
