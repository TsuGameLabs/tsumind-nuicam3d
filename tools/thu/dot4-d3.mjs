/**
 * ĐỢT 4 - PHASE D3: studio sửa đường / nâng địa hình / khoanh vùng cấm -> "Chơi thử" thấy độ cao đổi, tường chặn, đường đổi tên.
 * Chỉ dev server. Thao tác trong studio bằng CÚ BẤM THẬT trên khung nhìn (camera nhìn thẳng xuống điểm đặt).
 */
import { chay, kiem, moi, sanSang, doLai, ANH } from './chung.mjs';

const X = -1700; const Z = -1300;
await chay({
  async 'duong-dia-hinh-vung'() {
    console.log('STUDIO: ĐƯỜNG, ĐỊA HÌNH, VÙNG');
    const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 760 }, choGame: false });
    await p.waitForFunction(() => window.__studio, null, { timeout: 120000 });
    const nhin = (x, z, cao = 400) => p.evaluate(([x, z, c]) => { const s = window.__studio; const y = s.caoTai(x, z); s.quyDao.target.set(x, y, z); s.may.position.set(x, y + c, z + 0.5); s.quyDao.update(); }, [x, z, cao]);
    const kh = await p.$eval('#khung canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    // Đường: chọn đường đầu tiên có tên (giữa đoạn đầu), sửa tên + tốc độ.
    const dg = await p.evaluate(async () => {
      const ds = (await (await fetch('/data/duong.json')).json()).duong;
      const i = ds.findIndex((d) => d.ten && !d.ngoaiXa && d.diem.length >= 2);
      const [a, b] = ds[i].diem; return { i, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ten: ds[i].ten };
    });
    await p.click('#cong-cu button[data-cc="duong"]');
    await nhin(dg.x, dg.z, 200);
    await p.waitForTimeout(500);
    await p.mouse.click(kh.x, kh.y);
    kiem((await p.evaluate(() => window.__studio.duongChon())) >= 0, 'công cụ Đường: bấm chọn được đường', dg.ten);
    await p.fill('#duong-ten', 'Đường Thử Nghiệm');
    await p.fill('#duong-toc-do', '30');
    await p.click('#o-duong button[type="submit"]');
    // Địa hình: nâng 20 m.
    await p.click('#rb-the-dia-hinh'); // E1: công cụ nằm trong thẻ ribbon Địa hình
    await p.click('#cong-cu button[data-cc="dia-hinh"]');
    await nhin(X, Z);
    await p.waitForTimeout(500);
    const truoc = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), [X, Z]);
    await p.fill('#but-doi', '20');
    await p.mouse.click(kh.x, kh.y);
    await p.waitForTimeout(800);
    const sau = await p.evaluate(([x, z]) => window.__studio.caoTai(x, z), [X, Z]);
    kiem(sau - truoc > 10, 'bút địa hình: bấm là nâng (studio dựng lại đất)', `${truoc.toFixed(1)} -> ${sau.toFixed(1)} m`);
    // Vùng cấm: tam giác quanh điểm cách 200 m.
    await p.click('#cong-cu button[data-cc="vung"]');
    await nhin(X + 200, Z, 300);
    await p.waitForTimeout(500);
    for (const [dx, dy] of [[-120, -100], [120, -100], [0, 120]]) await p.mouse.click(kh.x + dx, kh.y + dy);
    await p.keyboard.press('Enter');
    const ds = await p.evaluate(() => window.__studio.ds());
    const loai = ds.map((t) => t.loai);
    kiem(loai.includes('sua-duong') && loai.includes('do-cao') && loai.includes('vung'), 'bản nháp có đủ 3 loại thao tác', loai.join(','));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-d3-studio.png` });
    const vung = ds.find((t) => t.loai === 'vung');
    // Chơi thử.
    const [g] = await Promise.all([p.context().waitForEvent('page'), p.click('#choi-thu')]);
    await sanSang(g); await doLai(g);
    const caoGame = await g.evaluate(([x, z]) => ({ tg: window.__theGioi(), cao: window.__caoTai(x, z) }), [X, Z]);
    kiem(caoGame.tg.coGoi && caoGame.cao - truoc > 10, 'trò chơi: địa hình đã nâng đúng chỗ (lưới đất + vật lý cùng nguồn)', `${truoc.toFixed(1)} -> ${caoGame.cao.toFixed(1)} m`);
    // Tường: bắn tia vật lý ngang từ tâm vùng ra ngoài qua một cạnh.
    const chan = await g.evaluate(([v]) => {
      const tx = v.vong.reduce((t, p) => t + p[0], 0) / 3; const tz = v.vong.reduce((t, p) => t + p[1], 0) / 3;
      const [a, b] = [v.vong[0], v.vong[1]]; const mx = (a[0] + b[0]) / 2; const mz = (a[1] + b[1]) / 2;
      const h = { x: mx - tx, y: 0, z: mz - tz }; const l = Math.hypot(h.x, h.z); h.x /= l; h.z /= l;
      const y = window.__caoTai(tx, tz) + 1.2;
      const tia = window.__vl.tiaTuong({ x: tx, y, z: tz }, h, l * 2);
      return { tia, l };
    }, [vung]);
    kiem(chan.tia !== null && chan.tia !== undefined && chan.tia < chan.l * 1.2, 'vùng cấm: tia vật lý từ trong ra chạm tường ở mép', JSON.stringify(chan));
    await p.context().close();
  },
});
