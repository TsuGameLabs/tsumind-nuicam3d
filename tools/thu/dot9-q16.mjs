/**
 * ĐỢT 9 Q16 - studio tương tác. Cách chạy: đầu tệp `chung.mjs`. Bản nháp có 3 mô hình + 1 đường. Kiểm: Cây đối tượng (O) liệt kê
 * theo loại, bấm dòng = chọn; Ẩn -> không vẽ; Shift + kéo khung chọn 3 mô hình -> bảng nhiều đối tượng; Căn tây -> cùng x; Ctrl+D
 * nhân bản; thanh trượt Dời đông có bóng mờ bản gốc khi kéo, thả = một thao tác; Lưu góc nhìn + Alt+1; đổi phím 2 -> j; thu gọn bảng.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const T = (id, x, z) => ({ loai: 'them', id, mo: 'xoai', x, z, xoay: 0, co: 1 });
const nhap = { v: 1, o: { '-8_-7': [T('them-1', -1910, -1590), T('them-2', -1900, -1585), T('them-3', -1890, -1580), { loai: 'them-duong', id: 'duong-moi-1', cap: 'residential', rong: 5, ten: 'Đường thử', diem: [[-1950, -1620], [-1850, -1620]] }] } };
const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z), z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const them = (p) => p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'them'));

await chay({
  async tuongTac() {
    console.log('OUTLINER, ẨN, CHỌN KHUNG, CĂN, NHÂN BẢN, THANH TRƯỢT, GÓC NHÌN, ĐỔI PHÍM');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.kn.bayToi(-1900, -1590, 120)); await p.waitForTimeout(3000);
    await p.keyboard.press('o'); await p.waitForSelector('#phai-than .ds-cay li');
    const dong = await p.$$eval('#phai-than .ds-cay li', (l) => l.length);
    kiem(dong === 4, 'Cây đối tượng liệt kê 4 đối tượng theo loại', String(dong));
    await p.click('#phai-than .ds-cay li .ten-cay >> text=Đường thử'); await p.waitForTimeout(800);
    kiem(await p.evaluate(() => window.__studio.chon()) === 'duong-moi-1', 'bấm dòng ở Cây = chọn đối tượng');
    await p.click('#phai-than .ds-cay li:has-text("Đường thử") button:has-text("Ẩn")'); await p.waitForTimeout(800);
    kiem(await p.evaluate(() => !window.__studio.duongHien().some((x) => x.id === 'duong-moi-1')), 'Ẩn: đường không còn vẽ / chọn được (vẫn trong nháp)', String(await p.evaluate(() => window.__studio.ds().some((t) => t.id === 'duong-moi-1'))));
    await p.keyboard.press('Escape');
    // Chọn khung bằng Shift + kéo.
    const [a, b] = [await manHinh(p, -1920, -1600), await manHinh(p, -1880, -1570)];
    await p.keyboard.down('Shift'); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 3 }); await p.mouse.move(b.x, b.y, { steps: 3 }); await p.mouse.up(); await p.keyboard.up('Shift');
    await p.waitForTimeout(1000);
    const h2 = await p.textContent('#bang-trai h2');
    kiem(/Đang chọn 3 đối tượng/.test(h2), 'Shift + kéo khung chọn 3 mô hình -> bảng nhiều đối tượng', h2);
    await p.click('#bang-trai button:has-text("Căn tây")'); await p.waitForTimeout(800);
    const xs = (await them(p)).map((t) => t.x);
    kiem(new Set(xs).size === 1, 'Căn tây: cùng tọa độ đông-tây', xs.join(', '));
    await p.keyboard.press('Control+d'); await p.waitForTimeout(800);
    kiem((await them(p)).length === 6, 'Ctrl+D nhân bản 3 đối tượng', String((await them(p)).length));
    // Thanh trượt Dời đông trên một mô hình.
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'them-1' })); await p.waitForTimeout(700);
    const x0 = (await them(p)).find((t) => t.id === 'them-1').x;
    const ghost = await p.evaluate(() => { const i = [...document.querySelectorAll('#bang-trai label.truot')].find((l) => l.textContent.startsWith('Dời đông')).querySelector('input'); i.value = '12'; i.dispatchEvent(new Event('input', { bubbles: true })); let n = 0; window.__studio.canh.traverse((o) => { if (o.isLine && o.material?.color?.getHexString?.() === '64748b') n += 1; }); i.dispatchEvent(new Event('change', { bubbles: true })); return n; });
    await p.waitForTimeout(700);
    const x1 = (await them(p)).find((t) => t.id === 'them-1').x;
    kiem(ghost >= 1 && Math.abs(x1 - x0 - 12) < 0.01, 'thanh trượt Dời đông: bóng mờ bản gốc khi kéo, thả = dời 12 m', `${ghost} bóng; ${x0} -> ${x1}`);
    // Góc nhìn: lưu rồi Alt+1.
    p.once('dialog', (d) => d.accept('Cổng'));
    await p.keyboard.press('Escape'); await p.keyboard.press('k'); await p.waitForTimeout(400);
    await p.click('#phai-than button:has-text("Lưu góc nhìn hiện tại")'); await p.waitForTimeout(500);
    const tam0 = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    await p.evaluate(() => window.__studio.kn.bayToi(-1500, -1500, 300)); await p.waitForTimeout(2500);
    await p.keyboard.press('Alt+1'); await p.waitForTimeout(500);
    const tam1 = await p.evaluate(() => [window.__studio.quyDao.target.x, window.__studio.quyDao.target.z]);
    kiem(Math.hypot(tam1[0] - tam0[0], tam1[1] - tam0[1]) < 1, 'lưu góc nhìn + Alt+1 gọi lại', `${tam0.map(Math.round)} -> ${tam1.map(Math.round)}`);
    // Đổi phím: Đường 2 -> j.
    await p.keyboard.press('?'); await p.waitForTimeout(400);
    await p.evaluate(() => { const r = [...document.querySelectorAll('#phai-than tr')].find((x) => x.textContent.startsWith('Đường') && x.querySelector('input')); const i = r.querySelector('input'); i.value = 'j'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.mouse.click(700, 400); await p.keyboard.press('Escape');
    await p.keyboard.press('j'); await p.waitForTimeout(400);
    kiem(await p.evaluate(() => document.querySelector('#cong-cu button[data-cc="duong"]').getAttribute('aria-pressed') === 'true'), 'đổi phím: J mở công cụ Đường');
    await p.keyboard.press('Escape');
    await p.click('.nut-thu-gon'); await p.waitForTimeout(400);
    kiem(await p.evaluate(() => document.querySelector('#trai').classList.contains('thu-gon') && localStorage.getItem('ban-do-3d.studio-thu-gon') === '1'), 'thu gọn bảng trái (nhớ)');
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q16.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
