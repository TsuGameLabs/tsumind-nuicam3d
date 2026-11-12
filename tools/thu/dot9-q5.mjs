/**
 * ĐỢT 9 Q5 - phép thử HAI NGƯỜI CHƠI thật qua phòng chơi (Worker `phong` đã phát hành). Chạy trên bản xem trước Pages (vé phòng +
 * CSP thật): `GOC=https://<id>.<du-an-game>.pages.dev CHROME=... node tools/thu/dot9-q5.mjs`. Kiểm: hai máy thấy nhau, đo cùng độ lệch
 * đồng hồ với máy chủ (đồng hồ chung của người tự động tất định); đi nhờ xe: B xin -> A thấy lời xin -> Chấp nhận -> B ngồi ghế khách, A chạy thì B đi
 * theo; B bấm E thì xuống.
 */
import { chay, kiem, moi } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const DUONG = '/tham-quan.html?dong=0&nhieu=1&x=-1700&z=-960';
const q5 = (p) => p.evaluate(() => window.__q5());
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));

await chay({
  async haiNguoi() {
    console.log('HAI NGƯỜI CHƠI: người tự động đồng bộ + đi nhờ xe');
    // Lịch người tự động tất định: kiểm bằng vitest (`dot-9-q5.test.ts`) - đồ họa Vừa trên máy thử SwiftShader quá chậm để chạy kèm.
    const a = await moi(DUONG, { kho: { ...KHO, 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' } });
    const b = await moi(DUONG, { kho: KHO });
    const thay = await Promise.all([a, b].map((p) => p.waitForFunction(() => { const s = window.__q5(); return s.noi && s.khac.some((k) => Number.isFinite(k.x)); }, null, { timeout: 180000, polling: 500 }).then(() => true).catch(() => false)));
    kiem(thay.every(Boolean), 'hai máy cùng phòng, thấy nhau', JSON.stringify(thay));
    const [sa, sb] = await Promise.all([q5(a), q5(b)]);
    // So ĐỘ LỆCH mỗi máy đo với máy chủ (không so giờ đọc lúc lấy mẫu - trang 1 khung/giây trả lời evaluate trễ vài giây).
    kiem(Math.abs(sa.lech - sb.lech) < 0.5, 'đồng hồ chung: độ lệch hai máy đo với máy chủ khớp (< 0,5 giây)', `${sa.lech.toFixed(3)} / ${sb.lech.toFixed(3)} giây`);
    // Đi nhờ xe: A lên ô tô; B đứng cạnh thấy nút "Xin đi cùng".
    await a.evaluate(() => window.__q3.xe('o-to'));
    kiem(await b.waitForFunction(() => window.__q5().nutXin, null, { timeout: 60000, polling: 300 }).then(() => true).catch(() => false), 'B đứng cạnh xe A: hiện nút "Xin đi cùng"');
    await b.click('#xin-di');
    kiem(await a.waitForFunction(() => !document.querySelector('#loi-xin-di').hidden, null, { timeout: 30000, polling: 300 }).then(() => true).catch(() => false), 'A (không bật tự cho lên) thấy lời xin + Chấp nhận / Từ chối');
    const chu = await a.textContent('#loi-xin-di-chu');
    kiem(/xin đi cùng/.test(chu ?? ''), 'lời xin có tên người xin', chu ?? '');
    await a.click('#xin-di-co');
    const idA = (await q5(a)).id;
    kiem(await b.waitForFunction((id) => window.__q5().diCung === id, idA, { timeout: 30000, polling: 300 }).then(() => true).catch(() => false), 'A chấp nhận -> B đang đi cùng A');
    await a.keyboard.down('KeyW');
    await choTg(a, 3);
    await a.keyboard.up('KeyW');
    await choTg(b, 1.5);
    const [ta, tb] = await Promise.all([q5(a), q5(b)]);
    const kc = Math.hypot(ta.nv[0] - tb.nv[0], ta.nv[1] - tb.nv[1]);
    const thayB = ta.khac.find((k) => k.id === tb.id);
    kiem(kc < 3, 'A chạy xe: B ngồi theo xe (ghế khách)', `${kc.toFixed(2)} m`);
    kiem(thayB?.pt === `cung-${idA}`, 'máy A thấy B đang đi cùng (pt cung-<A>)', JSON.stringify(thayB));
    await b.keyboard.press('KeyE');
    kiem(await b.waitForFunction(() => window.__q5().diCung === null, null, { timeout: 20000 }).then(() => true).catch(() => false), 'B bấm E: xuống xe');
    await a.context().close();
    await b.context().close();
  },
});
