/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 3, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - em:      đi bộ rồi lái xe dọc Đường tỉnh 948: chân / xe bám đúng mặt đi từng khung (không nảy, không chìm, không hở).
 *  - tuong:   lái ô tô thẳng vào một căn nhà: mũi xe dừng ngoài tường.
 *  - anh:     ảnh chụp đường có vỉa hè, nút giao, tuyến lên núi (xem bằng mắt).
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  await p.evaluate(([n, c]) => [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c)?.click(), [nut, chu]);
  await p.waitForTimeout(150);
};
/** Ghi độ cao chân từng khung trong lúc giữ phím. Trả độ lệch so với mặt đi (bỏ khung đang trên không) + độ giật giữa hai khung. */
const ghiKhiGiu = async (p, phim, giay) => {
  await p.evaluate(() => { window.__ghiChan = []; });
  for (const k of phim) await p.keyboard.down(k);
  await choTg(p, giay);
  for (const k of phim) await p.keyboard.up(k);
  const g = await p.evaluate(() => { const r = window.__ghiChan; window.__ghiChan = undefined; return r; });
  const dat = g.filter((r) => r[4] === 1);
  const lech = dat.map((r) => r[2] - r[3]);
  // Giật: đổi độ cao giữa hai khung TRỪ phần do mặt đi đổi (lên dốc là đúng).
  let giat = 0;
  for (let i = 1; i < dat.length; i += 1) giat = Math.max(giat, Math.abs((dat[i][2] - dat[i - 1][2]) - (dat[i][3] - dat[i - 1][3])));
  const quang = g.length > 1 ? Math.hypot(g[g.length - 1][0] - g[0][0], g[g.length - 1][1] - g[0][1]) : 0;
  return { n: g.length, nDat: dat.length, lechMin: Math.min(...lech), lechMax: Math.max(...lech), giat, quang };
};

await chay({
  async em() {
    console.log('ĐI BỘ / LÁI XE: bám mặt đi từng khung');
    const p = await moi(DUONG, { kho: KHO });
    // Chạy DỌC đường (hướng tiến của nhân vật = ngược hướng camera nhìn từ sau: xoay = atan2(-fx, -fz)).
    const g = await p.evaluate(() => window.__duongGan(-1812, -679));
    await p.evaluate((x) => { window.__dk.xoay = x; window.__dk.lucKeo = performance.now(); }, Math.atan2(-g.fx, -g.fz));
    await p.evaluate(([x, z]) => window.__den(x, z), [g.x, g.z]);
    const a = await ghiKhiGiu(p, ['KeyW', 'ShiftLeft'], 5);
    kiem(a.nDat > 10 && a.quang > 20, 'chạy bộ trên đường được một quãng', JSON.stringify(a));
    kiem(a.lechMin > -0.06 && a.lechMax < 0.08, 'chân luôn ở mặt đi (không chìm, không lơ lửng)', `${a.lechMin.toFixed(3)} .. ${a.lechMax.toFixed(3)} m`);
    kiem(a.giat < 0.05, 'không nảy: độ cao không giật quá 5 cm giữa hai khung (ngoài phần dốc thật)', `${a.giat.toFixed(3)} m`);
    await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ');
    await doLai(p);
    const b = await ghiKhiGiu(p, ['KeyW'], 6);
    kiem(b.quang > 15, 'lái ô tô dọc đường', JSON.stringify(b));
    // Máy không card đồ hoạ chạy 1-3 khung/giây: mỗi khung xe đi 1-2 m nên ngưỡng giật của xe rộng hơn người đi bộ một chút.
    kiem(b.lechMin > -0.06 && b.lechMax < 0.1 && b.giat < 0.08, 'ô tô bám mặt đường, không nảy', `${b.lechMin.toFixed(3)} .. ${b.lechMax.toFixed(3)}, giật ${b.giat.toFixed(3)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p3-o-to.png` });
    await p.context().close();
  },
  async tuong() {
    console.log('XE ĐÂM NHÀ: mũi xe không lấn vào tường');
    const p = await moi(DUONG, { kho: KHO });
    const nha = await p.evaluate(() => window.__nhaGan(-1812, -679));
    const [fx, fz] = [-Math.sin(nha.huong), -Math.cos(nha.huong)];
    // Đứng 9 m trước mặt nhà, bước một bước VÀO nhà (xe nhận hướng của nhân vật lúc lên xe), rồi lên ô tô.
    await p.evaluate(([x, z]) => window.__den(x, z), [nha.x + fx * (nha.sau / 2 + 9), nha.z + fz * (nha.sau / 2 + 9)]);
    // Tiến của nhân vật = (-sin xoay, -cos xoay); muốn tiến theo (-fx, -fz) (vào nhà) thì xoay = atan2(fx, fz).
    await p.evaluate((g) => { window.__dk.xoay = g; window.__dk.lucKeo = performance.now(); }, Math.atan2(fx, fz));
    await p.keyboard.down('KeyW');
    await choTg(p, 0.4);
    await p.keyboard.up('KeyW');
    await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ');
    await doLai(p);
    await p.keyboard.down('KeyW');
    await choTg(p, 5);
    await p.keyboard.up('KeyW');
    const d = await doLai(p);
    // Mũi xe = tâm + nửa chiều dài xe theo hướng xe. Khoảng cách từ mũi tới tâm nhà theo trục trước-sau của nhà phải >= nửa chiều sâu.
    const dai = 4.5;
    const mui = { x: d.x - Math.sin(d.lai.huong) * dai / 2, z: d.z - Math.cos(d.lai.huong) * dai / 2 };
    kiem(Math.cos(d.lai.huong - Math.atan2(fx, fz)) > 0.9, 'xe chạy VÀO nhà (đúng chiều phép thử)', `hướng xe ${d.lai.huong.toFixed(2)}`);
    // Tâm HỘP nhà = goc[0] (gốc mô hình lệch khỏi tâm hộp tới ~0,6 m).
    const sau = (mui.x - nha.goc[0][0]) * fx + (mui.z - nha.goc[0][1]) * fz;
    kiem(Math.abs(d.lai.toc) < 0.5, 'xe đã dừng lại', JSON.stringify(d.lai));
    kiem(sau > nha.sau / 2 - 0.1, 'mũi xe dừng NGOÀI tường', `mũi cách tâm nhà ${sau.toFixed(2)} m, nửa chiều sâu nhà ${(nha.sau / 2).toFixed(2)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot3-p3-dam-nha.png` });
    await p.context().close();
  },
  async anh() {
    console.log('ẢNH: vỉa hè, nút giao, đường lên núi');
    for (const [ten, duong, xoay, ngang] of [['via-he', DUONG, 0.4, 0.25], ['nut-giao', '/tham-quan.html?gio=10&x=-1829&z=-1626&dong=0', 1.2, 0.6], ['len-nui', '/tham-quan.html?gio=10&x=-3549&z=-2782&dong=0', 2.2, 0.9], ['len-nui-xa', '/tham-quan.html?gio=10&x=-3549&z=-2782&dong=0', 0.6, 1.1]]) {
      const p = await moi(duong, { kho: KHO });
      await p.evaluate(([g, n]) => { window.__dk.xoay = g; window.__dk.ngang90 = n; window.__dk.khoangCach = n > 1 ? 120 : 22; }, [xoay, ngang]);
      await doLai(p);
      await doLai(p);
      if (ANH) await p.screenshot({ path: `${ANH}/dot3-p3-${ten}.png` });
      kiem(true, `đã chụp ${ten}`);
      await p.context().close();
    }
  },
});
