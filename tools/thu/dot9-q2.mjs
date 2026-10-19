/**
 * ĐỢT 9 Q2 - phép thử trình duyệt (camera + nhân vật). Cách chạy: đầu tệp `chung.mjs`. Kiểm: gọi xe -> pha LÊN XE (quay vào xe,
 * bước tới chỗ ngồi, camera quay dần ra sau xe) rồi mới lái; góc thứ nhất khi lái: mắt trên yên đủ cao, đầu chỉ thu khi camera đã
 * vào tới đầu; Ngắm sao: nằm xuống qua pha chuyển tiếp, thôi thì đứng dậy từ từ (chưa đi được); bay tự do 12 m/giây.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.hoat-canh-xe': '1' };
const tg = (p) => p.evaluate(() => window.__tg);
const choTg = (p, giay) => tg(p).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const trang = (p) => p.evaluate(() => window.__q2.trang());
const chup = (p, ten) => (ANH ? p.screenshot({ path: `${ANH}/dot9-q2-${ten}.png`, timeout: 180000 }).catch(() => null) : null);
/** Chờ tới khi điều kiện trên `__q2.trang()` đúng (theo khung hình trò chơi). */
const cho = (p, dk, ms = 240000) => p.waitForFunction(`(() => { const s = window.__q2.trang(); return ${dk}; })()`, null, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);

await chay({
  async lenXe() {
    console.log('LÊN XE CÓ HOẠT CẢNH + GÓC THỨ NHẤT KHI LÁI');
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO });
    await choTg(p, 1);
    await p.evaluate(() => window.__q2.chonXe('o-to'));
    kiem(await cho(p, "s.goi === 'len'"), 'xe tới, người tới cửa -> pha LÊN XE (không "biến" lên ngay)');
    const a = await trang(p);
    kiem(a.pt === 'di-bo', 'trong pha lên xe vẫn chưa lái', JSON.stringify({ pt: a.pt }));
    await chup(p, 'len-xe');
    kiem(await cho(p, "s.goi === null && s.pt === 'o-to'"), 'hết pha lên xe -> đang lái ô tô');
    await choTg(p, 0.6);
    const b = await trang(p);
    const lech = Math.abs(Math.atan2(Math.sin(b.xoay - b.huongXe), Math.cos(b.xoay - b.huongXe)));
    kiem(lech < 0.35, 'camera đã quay ra SAU xe', `lệch ${lech.toFixed(2)} rad`);
    // Góc thứ nhất: đầu vẫn hiện lúc camera còn đang bay vào, thu khi camera đã tới.
    await p.keyboard.press('KeyV');
    const c = await trang(p);
    kiem(c.goc === 'thu-nhat' && (!c.chuyen || c.dauAn === false || c.kcDau < 0.3), 'vừa đổi sang góc thứ nhất: đầu chưa thu khi camera còn xa', JSON.stringify({ chuyen: c.chuyen, dauAn: c.dauAn, kc: c.kcDau }));
    kiem(await cho(p, 's.chuyen === false && s.dauAn === true'), 'camera tới đầu -> đầu thu');
    await choTg(p, 0.5);
    const e = await trang(p);
    const yen = e.yen;
    kiem(Boolean(yen) && e.may[1] - yen[1] > 0.5, 'mắt người lái cao hơn mặt yên > 0,5 m (trước: ngang ngực)', JSON.stringify({ may: e.may[1].toFixed(2), yen: yen?.[1]?.toFixed?.(2) }));
    await chup(p, 'thu-nhat-lai');
    await p.context().close();
  },
  async dongTac() {
    console.log('NGẮM SAO: NẰM XUỐNG + ĐỨNG DẬY CÓ CHUYỂN TIẾP');
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO });
    await choTg(p, 1);
    const v0 = (await trang(p)).viTri;
    await p.evaluate(() => window.__q2.dongTac('ngam-sao'));
    kiem(await cho(p, 's.kVao > 0.15 && s.kVao < 0.85'), 'đang chuyển tiếp (pha giữa 0 và 1)');
    const giua = await trang(p);
    kiem(giua.nvX < 1.5, 'giữa chừng chưa nằm hẳn (thân chưa ngửa 90 độ)', `xoay ${giua.nvX.toFixed(2)}`);
    kiem(await cho(p, 's.kVao >= 1'), 'nằm hẳn');
    const nam = await trang(p);
    kiem(Math.abs(nam.nvX - Math.PI / 2) < 0.05, 'tư thế nằm ngửa', nam.nvX.toFixed(2));
    await chup(p, 'ngam-sao');
    await p.keyboard.down('KeyW');
    kiem(await cho(p, 's.raTu === "ngam-sao"', 60000), 'bấm đi: bắt đầu ĐỨNG DẬY (không bật dậy tức thì)');
    const ra = await trang(p);
    kiem(Math.hypot(ra.viTri[0] - v0[0], ra.viTri[1] - v0[1]) < 0.3, 'đang đứng dậy: chưa đi', JSON.stringify(ra.viTri));
    kiem(await cho(p, 's.raTu === null && s.kVao === 0'), 'đứng dậy xong');
    await choTg(p, 1);
    await p.keyboard.up('KeyW');
    const di = await trang(p);
    kiem(Math.hypot(di.viTri[0] - v0[0], di.viTri[1] - v0[1]) > 0.5, 'sau khi đứng dậy thì đi được', JSON.stringify(di.viTri));
    await p.context().close();
  },
  async bay() {
    console.log('BAY TỰ DO CHẬM HƠN');
    const p = await moi('/tham-quan.html?dong=0', { kho: KHO });
    await choTg(p, 1);
    await p.keyboard.press('KeyB');
    await choTg(p, 1.5);
    const a = await trang(p);
    const t0 = await tg(p);
    await p.keyboard.down('KeyW');
    await choTg(p, 2);
    await p.keyboard.up('KeyW');
    const b = await trang(p);
    const t1 = await tg(p);
    const v = Math.hypot(b.bay[0] - a.bay[0], b.bay[2] - a.bay[2]) / (t1 - t0);
    kiem(v > 4 && v < 14, 'bay thường ~12 m/giây (trước 45)', `${v.toFixed(1)} m/giây`);
    await p.context().close();
  },
});
