/**
 * B3 (23/10/2026) - KHÁCH LẠ + CHẶN IP. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Máy dev không có Worker: nhóm trình
 * duyệt giả lập ĐÚNG hợp đồng của `workers/api/src/khach-la.ts` (403 + `x-chan` + `{ chan: { ma, den } }`, phòng đóng 4003
 * `chan-ip CB-n`). Logic máy chủ thật (chấm điểm, CIDR, bộ đệm 60 s, studio) đã kiểm ở vitest `khach-la.test.ts` trên SQLite.
 *   troChoi - /api/toi 403 chặn IP -> màn "Kết nối bị chặn" + mã + hạn, trò chơi dừng vẽ
 *   phong   - phòng chơi đóng 4003 `chan-ip` -> cùng màn, KHÔNG nối lại
 *   studio  - thẻ Bảo mật: danh sách chặn, xem trước số thiết bị dùng IP, xác nhận, chặn -> danh sách mới, gỡ
 *   that    - CHỈ khi MAY_CHU_THAT=https://3d.xanuicam.vn (sau khi deploy Worker): gọi THẬT như terminal -> tuyến ghi 403 KHACH-LA,
 *             tuyến đọc vẫn 200; tiêu đề COOP / CORP. Không chạy mặc định (đừng tạo sự kiện an ninh thật mỗi lần thử).
 */
import { chay, kiem, moi, br, GOC, ANH, DA_QUA_MAN_DAU, sanSang } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const DEN = new Date(Date.now() + 24 * 3600_000).toISOString();
const tra = (r, data, status = 200, h = {}) => r.fulfill({ status, contentType: 'application/json', headers: h, body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });

const manChan = (p) => p.evaluate(() => {
  const el = document.getElementById('ket-noi-bi-chan');
  if (!el) return null;
  const k = getComputedStyle(el);
  return { chu: el.textContent, z: k.zIndex, phu: el.getBoundingClientRect().width >= innerWidth - 1 && el.getBoundingClientRect().height >= innerHeight - 1 };
});

export const nhom = {
  async troChoi() {
    console.log('TRÒ CHƠI - IP BỊ CHẶN');
    const p = await moi(VAO, { tuyen: [[/\/api\/toi(\?|$)/, (r) => tra(r, { status: 'error', message: 'Kết nối bị chặn.', chan: { ma: 'CB-12', den: DEN } }, 403, { 'x-chan': 'CB-12' })]] });
    await p.waitForSelector('#ket-noi-bi-chan', { timeout: 120000 });
    const m = await manChan(p);
    kiem(m && m.chu.includes('Kết nối bị chặn') && m.chu.includes('CB-12') && m.chu.includes('Tự gỡ lúc'), 'màn "Kết nối bị chặn" có mã + hạn', m?.chu.slice(0, 120));
    kiem(m && m.phu && m.z === '2147483647', 'phủ toàn màn, trên mọi lớp', JSON.stringify(m && { z: m.z, phu: m.phu }));
    // Trang chậm (1-3 khung / giây): chờ theo đồng hồ trò chơi - đã dừng thì không đổi.
    const t0 = await p.evaluate(() => window.__tg);
    await p.waitForTimeout(5000);
    kiem(await p.evaluate((t) => window.__tg === t, t0), 'trò chơi dừng vẽ (đồng hồ trò chơi đứng)');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-b3-chan.png` }).catch(() => null);
    await p.context().close();
  },

  async phong() {
    console.log('PHÒNG CHƠI - ĐÓNG 4003 chan-ip');
    const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
    await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); }, { ...DA_QUA_MAN_DAU, 'ban-do-3d.hoat-canh-xe': '0' });
    let soNoi = 0;
    await ctx.routeWebSocket(/ban-do-3d-phong/, (ws) => { soNoi += 1; ws.onMessage(() => {}); setTimeout(() => ws.close({ code: 4003, reason: 'chan-ip CB-9' }), 200); });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('  ❌ lỗi JS trên trang:', e.message));
    await p.route('**/api/ban-do-3d/public*', (r) => r.fulfill({ status: 502, body: '{}' }));
    await p.route(/\/api\/ve-phong$/, (r) => tra(r, { ve: 've-thu' }));
    await p.goto(`${GOC}${VAO}&nhieu=1`);
    await sanSang(p);
    await p.waitForSelector('#ket-noi-bi-chan', { timeout: 120000 });
    const m = await manChan(p);
    kiem(m && m.chu.includes('CB-9') && m.chu.includes('Chặn không thời hạn'), 'màn chặn từ lý do đóng WebSocket', m?.chu.slice(0, 100));
    const t0 = await p.evaluate(() => window.__tg);
    await p.waitForTimeout(8000);
    kiem(soNoi === 1, 'không nối lại phòng sau khi bị chặn', `${soNoi} lần nối`);
    kiem(await p.evaluate((t) => window.__tg === t, t0), 'trò chơi dừng vẽ');
    await ctx.close();
  },

  async studio() {
    console.log('STUDIO - CHẶN IP');
    const ds = [{ ma: 3, cidr: null, quocGia: 'KP', hetHan: null, lyDo: 'thử', boi: 'chu@xa.vn', taoLuc: '2026-10-23 08:00:00' }];
    const gui = [];
    const TUYEN = [[/\/api\/studio\//, (r) => {
      const u = new URL(r.request().url()); const p = u.pathname.slice('/api/studio/'.length); const m = r.request().method();
      if (p === 'toi') return tra(r, { email: 'chu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null });
      if (p === 'cau-hinh/bao-mat') return tra(r, {});
      if (p === 'chan-ip' && m === 'GET') return tra(r, ds);
      if (p === 'chan-ip/xem') return tra(r, { muc: u.searchParams.get('muc'), soPhien: 5, soThietBi: 3 });
      if (p === 'chan-ip' && m === 'POST') { const b = JSON.parse(r.request().postData()); gui.push(b); ds.unshift({ ma: 4, cidr: '198.51.100.0/24', quocGia: null, hetHan: '2099-01-01 00:00:00', lyDo: b.lyDo, boi: 'chu@xa.vn', taoLuc: '' }); return tra(r, { ma: 4 }, 201); }
      if (p === 'chan-ip/4' && m === 'DELETE') { ds.shift(); return tra(r, { ma: 4 }); }
      // Q0: 100 dòng đầu (trang 1) + 1 dòng cũ hơn (trang 2, ?truoc=).
      if (p === 'an-ninh') {
        const truoc = Number(u.searchParams.get('truoc')) || 1e9;
        const tat = Array.from({ length: 101 }, (_, i) => ({ id: 101 - i, loai: i % 2 ? 'khach-la' : 'ip-bi-chan', muc: i % 2 ? 'khach-la' : 'chan', ip: `203.0.113.${i % 250}`, quocGia: 'VN', thietBi: null, tuyen: 'POST /api/su-kien', ua: 'curl/8.5.0', chiTiet: i % 2 ? '{"diem":6,"lyDo":["ua-cong-cu","thieu-origin"]}' : '{"quyTac":"CB-3"}', luc: '2026-10-23 08:00:00' }));
        return tra(r, tat.filter((x) => x.id < truoc).slice(0, 100));
      }
      return tra(r, { status: 'error', message: 'không có' }, 404);
    }]];
    const p = await moi('/quan-tri.html#bao-mat', { choGame: false, khung: { width: 1280, height: 900 }, tuyen: TUYEN });
    await p.waitForSelector('text=Chặn IP / quốc gia', { timeout: 120000 });
    kiem(await p.locator('td:has-text("Quốc gia KP")').count() === 1, 'danh sách chặn hiện quy tắc có sẵn');
    await p.waitForSelector('text=Sự kiện an ninh gần đây', { timeout: 30000 });
    await p.waitForSelector('td:has-text("UA công cụ dòng lệnh, ghi thiếu Origin")', { timeout: 30000 });
    kiem(await p.locator('td:has-text("quy tắc CB-3")').count() === 50, 'sự kiện an ninh: 100 dòng, nhãn + tóm tắt chi tiết tiếng Việt');
    await p.selectOption('select[aria-label="Lọc theo mức"]', 'chan');
    kiem(await p.locator('td:has-text("Khách lạ")').count() === 0 && await p.locator('td:text-is("Bị chặn")').count() === 50, 'lọc mức Bị chặn');
    await p.selectOption('select[aria-label="Lọc theo mức"]', '');
    await p.click('button:has-text("Xem cũ hơn")');
    await p.waitForSelector('text=Hết sự kiện', { timeout: 30000 });
    kiem(await p.locator('td:has-text("quy tắc CB-3")').count() === 51, 'xem cũ hơn nối trang 2 (?truoc=)');
    await p.locator('tr:has-text("203.0.113.1 /") button:has-text("Chặn IP này")').first().click();
    kiem(await p.inputValue('input[aria-label="IP, mạng hoặc quốc gia cần chặn"]') === '203.0.113.1', '"Chặn IP này" điền ô chặn');
    let hoi = '';
    p.on('dialog', (d) => { hoi = d.message(); void d.accept(); });
    await p.fill('input[aria-label="IP, mạng hoặc quốc gia cần chặn"]', '198.51.100.7/24');
    await p.fill('input[aria-label="Lý do chặn"]', 'quét tuyến');
    await p.click('button:text-is("Chặn")');
    await p.waitForSelector('text=Đã chặn (mã CB-4)', { timeout: 30000 });
    kiem(hoi.includes('3 thiết bị') && hoi.includes('24 giờ'), 'xác nhận có số thiết bị dùng chung IP + hạn mặc định 24 giờ', hoi.replace(/\n/g, ' | '));
    kiem(gui[0]?.muc === '198.51.100.7/24' && gui[0]?.gio === 24 && gui[0]?.lyDo === 'quét tuyến', 'gửi đúng thân', JSON.stringify(gui[0]));
    kiem(await p.locator('td:has-text("198.51.100.0/24")').count() === 1, 'danh sách có quy tắc mới');
    if (ANH) await p.screenshot({ path: `${ANH}/dot-b3-studio.png`, fullPage: true }).catch(() => null);
    await p.locator('tr:has-text("198.51.100.0/24") button:has-text("Gỡ")').click();
    await p.waitForFunction(() => !document.body.textContent.includes('198.51.100.0/24'), null, { timeout: 30000 });
    kiem(true, 'gỡ -> biến khỏi danh sách');
    await p.context().close();
  },

  async that() {
    const goc = process.env.MAY_CHU_THAT;
    if (!goc) { console.log('THẬT - bỏ qua (đặt MAY_CHU_THAT=https://3d.xanuicam.vn sau khi deploy Worker)'); return; }
    console.log(`THẬT - ${goc}`);
    // Node fetch = UA "node", không Origin / Sec-Fetch / Accept-Language: đúng kiểu một kịch bản terminal.
    const ghi = await fetch(`${goc}/api/su-kien`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"suKien":[]}' });
    const b = await ghi.json().catch(() => ({}));
    kiem(ghi.status === 403 && b.ma === 'KHACH-LA', 'tuyến GHI từ terminal -> 403 KHACH-LA', `${ghi.status} ${JSON.stringify(b).slice(0, 80)}`);
    const doc = await fetch(`${goc}/api/cau-hinh-bao-mat`);
    kiem(doc.status === 200, 'tuyến ĐỌC từ terminal vẫn trả (chỉ ghi sự kiện)', String(doc.status));
    const trang = await fetch(`${goc}/tham-quan`, { headers: { accept: '*/*' } });
    kiem(trang.headers.get('cross-origin-opener-policy') === 'same-origin', 'COOP same-origin', trang.headers.get('cross-origin-opener-policy') ?? '-');
    const mf = await fetch(`${goc}/models/manifest.json`);
    kiem(mf.headers.get('cross-origin-resource-policy') === 'same-site', 'CORP same-site ở /models', mf.headers.get('cross-origin-resource-policy') ?? '-');
    const dh = await fetch(`${goc}/data/poi.json`);
    kiem(dh.headers.get('cross-origin-resource-policy') === 'same-site', 'CORP same-site ở /data', dh.headers.get('cross-origin-resource-policy') ?? '-');
  },
};

await chay(nhom);
