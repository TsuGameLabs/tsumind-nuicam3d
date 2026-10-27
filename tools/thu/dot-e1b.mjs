/**
 * E1b (27/10/2026) - RIBBON KIỂU OFFICE của World Editor. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). ANH= lưu ảnh.
 *   khung    - 1920 / 1440 / 1280 / 1024 / 768: mọi thẻ không cuộn ngang (trang, hàng thẻ, khung nút), mọi lệnh của thẻ tới được
 *              (`rb.hien` -> nút hiện); khung hẹp hơn thì nhóm thu gọn nhiều hơn; ảnh chụp thẻ Sửa từng mốc.
 *   menu     - nút tách (thân = việc mặc định, ▾ = menu); menu chuột: mở / bấm ngoài đóng; bàn phím: ↓ mở + vào mục đầu, ↓ đi,
 *              Esc đóng trả tiêu điểm; mục Đường cấp / Hạ tầng kiểu = công cụ + tùy chọn đúng; menu Lớp ô tích giữ menu mở.
 *   bs       - thẻ Tệp mở Backstage (tiêu điểm vào mục đầu), Esc đóng; mục Phím tắt đóng Backstage + mở bảng phụ.
 *   ngu      - thẻ ngữ cảnh: chưa chọn -> ẩn; chọn nhà mới -> Định dạng nhà + Thành phần; Tầng -> tới ô ở bảng trái; chọn mô hình ->
 *              Mô hình; bỏ chọn -> ẩn và về thẻ thường.
 *   tim      - Alt+Q mở Tìm lệnh, "cau be" -> Cầu bê tông, Enter = công cụ Hạ tầng loại cầu bê tông; Esc đóng.
 *   kt       - KeyTips: nhả Alt -> chữ trên thẻ; gõ chữ thẻ Sửa -> mở thẻ + chữ trên nút; Esc lùi; Tệp -> Backstage + chữ; Esc thoát.
 *   nhanh    - thanh truy cập nhanh: Hoàn tác / Làm lại ở đó; tùy biến ghim nút Đo -> bấm = công cụ Đo; nhớ qua tải lại; tooltip giàu.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const moStudio = async (khung = { width: 1280, height: 860 }, kho = {}) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', ...kho }, khung, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const hien = (p, ma) => p.evaluate((m) => Boolean(window.__studio.rb.hien(m)), ma);
const nhan = (p, sel) => p.evaluate((s) => document.querySelector(s)?.getAttribute('aria-pressed'), sel);
const oChon = (p, chu) => p.evaluate((c) => [...document.querySelectorAll('#bang-trai label')].find((l) => l.textContent.startsWith(c))?.querySelector('select')?.value ?? null, chu);
const THUONG = ['trang-chu', 've', 'sua', 'dia-hinh', 'doi-tuong', 'do-dac', 'xem', 'xuat-ban'];

await chay({
  async khung() {
    console.log('E1b - THU GỌN THÍCH ỨNG, KHÔNG CUỘN NGANG');
    let mucTruoc = null;
    for (const w of [1920, 1440, 1280, 1024, 768]) {
      const p = await moStudio({ width: w, height: 900 });
      let tongMuc = 0;
      for (const the of THUONG) {
        await p.click(`#rb-the-${the}`);
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const m = await p.evaluate((t) => {
          const than = document.querySelector('.rb-than'); const dsThe = document.querySelector('.rb-the'); const dau = document.querySelector('.rb-dau');
          const nhom = [...document.querySelectorAll(`#rb-${t} > .rb-nhom`)];
          return {
            trang: document.documentElement.scrollWidth > innerWidth + 1, than: than.scrollWidth > than.clientWidth + 1, the: dsThe.scrollWidth > dsThe.clientWidth + 1 || dau.getBoundingClientRect().right > innerWidth + 1,
            muc: nhom.map((s) => Number(s.dataset.muc)), ma: [...document.querySelectorAll(`[data-the="${t}"][data-r]`)].map((e) => e.dataset.r),
          };
        }, the);
        kiem(!m.trang && !m.than && !m.the, `${w}px ${the}: không cuộn ngang (trang / khung nút / hàng thẻ)`, JSON.stringify({ ...m, ma: undefined }));
        let thieu = [];
        for (const ma of m.ma) {
          const ok = await p.evaluate((x) => { const e = window.__studio.rb.hien(x); return Boolean(e && e.getClientRects().length); }, ma);
          if (!ok) thieu.push(ma);
          await p.keyboard.press('Escape');
        }
        kiem(!thieu.length, `${w}px ${the}: đủ ${m.ma.length} lệnh tới được`, thieu.join(','));
        tongMuc += m.muc.reduce((a, b) => a + b, 0);
        if (the === 'sua' && (w === 1280 || w === 1440)) {
          // Hai thẻ ngữ cảnh cùng hiện: hàng thẻ vẫn không cuộn, không thẻ nào bị cắt chữ.
          await p.evaluate(() => { const s = window.__studio; s.datCongCu('chon'); s.apLenh([...s.ds(), { loai: 'them-nha', id: 'nha-moi-e1b', kieuNha: 'nha', cao: 9, vong: [[0, 0], [20, 0], [20, 12], [0, 12]] }]); s.datChon({ kieu: 'tao', id: 'nha-moi-e1b' }); });
          const cat = await p.evaluate(() => [...document.querySelectorAll('.rb-the [role=tab]')].filter((b) => !b.hidden && b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
          kiem(!cat.length, `${w}px + 2 thẻ ngữ cảnh: không thẻ nào bị cắt chữ`, cat.join(','));
          if (ANH) await p.screenshot({ path: `${ANH}/e1b-1280-ngu.png`, clip: { x: 0, y: 0, width: w, height: 200 } });
          await p.evaluate(() => window.__studio.datChon(null));
          await p.click('#rb-the-sua');
      }
      if (the === 'sua') {
          if (w === 1920) kiem(m.muc.every((x) => x === 0), '1920px Sửa: mọi nhóm đủ cỡ', m.muc.join(','));
          if (ANH) { await p.click('#rb-the-sua'); await p.screenshot({ path: `${ANH}/e1b-${w}-sua.png`, clip: { x: 0, y: 0, width: w, height: 200 } }); }
        }
      }
      if (mucTruoc !== null) kiem(tongMuc >= mucTruoc, `${w}px: thu gọn nhiều hơn khung rộng hơn (${tongMuc} >= ${mucTruoc})`);
      mucTruoc = tongMuc;
      await p.context().close();
    }
  },
  async menu() {
    console.log('E1b - MENU SỔ XUỐNG + NÚT TÁCH');
    const p = await moStudio({ width: 1440, height: 900 });
    await p.click('#rb-the-ve');
    await p.click('[data-r-mac="duong"]');
    kiem((await nhan(p, '[data-r-mac="duong"]')) === 'true', 'thân nút tách Đường = công cụ Đường (thân đánh dấu)');
    await p.click('[aria-controls="rbm-m-duong"]');
    const mo = await p.evaluate(() => ({ hien: !document.querySelector('#rbm-m-duong').hidden, exp: document.querySelector('[aria-controls="rbm-m-duong"]').getAttribute('aria-expanded'), so: document.querySelectorAll('#rbm-m-duong [role=menuitem]').length }));
    kiem(mo.hien && mo.exp === 'true' && mo.so >= 8, `▾ mở menu Đường (${mo.so} mục, aria-expanded)`);
    await p.click('#rbm-m-duong [data-r="duong-primary"]');
    kiem(await p.evaluate(() => document.querySelector('#rbm-m-duong').hidden), 'bấm mục -> menu đóng');
    kiem((await oChon(p, 'Loại đường')) === 'primary', 'mục "Quốc lộ" -> bảng trái Loại đường = primary');
    await p.click('[aria-controls="rbm-m-ha-tang"]'); await p.click('[data-r="ht-song"]');
    kiem((await nhan(p, '[data-r-mac="ha-tang"]')) === 'true' && (await oChon(p, 'Loại')) === 'song', 'mục Hạ tầng "Sông" -> công cụ Hạ tầng loại sông');
    // Bấm ngoài đóng.
    await p.click('[aria-controls="rbm-m-nha"]');
    await p.mouse.click(700, 600);
    kiem(await p.evaluate(() => document.querySelector('#rbm-m-nha').hidden), 'bấm ngoài -> menu đóng');
    // Bàn phím: ↓ mở + vào mục đầu, ↓ đi, Esc đóng trả tiêu điểm.
    await p.click('#rb-the-sua');
    await p.focus('[aria-controls="rbm-m-lat"]');
    await p.keyboard.press('ArrowDown');
    const k1 = await p.evaluate(() => ({ mo: !document.querySelector('#rbm-m-lat').hidden, f: document.activeElement.dataset.r }));
    await p.keyboard.press('ArrowDown');
    const k2 = await p.evaluate(() => document.activeElement.dataset.r);
    await p.keyboard.press('Escape');
    const k3 = await p.evaluate(() => ({ dong: document.querySelector('#rbm-m-lat').hidden, f: document.activeElement.getAttribute('aria-controls') }));
    kiem(k1.mo && k1.f === 'lat-dong-tay' && k2 === 'lat-bac-nam' && k3.dong && k3.f === 'rbm-m-lat', 'bàn phím: ↓ mở + mục đầu, ↓ đi, Esc đóng + trả tiêu điểm', JSON.stringify({ k1, k2, k3 }));
    // Menu Lớp: ô tích, menu giữ mở, lớp đổi thật.
    await hien(p, 'lop-duong');
    const t0 = await p.getAttribute('[data-r="lop-duong"]', 'aria-checked');
    await p.click('[data-r="lop-duong"]');
    const t1 = await p.evaluate(() => ({ c: document.querySelector('[data-r="lop-duong"]').getAttribute('aria-checked'), mo: !document.querySelector('#rbm-m-lop').hidden }));
    kiem(t0 === 'true' && t1.c === 'false' && t1.mo, 'menu Lớp: bấm "Đường" bỏ tích, menu vẫn mở', JSON.stringify({ t0, t1 }));
    await p.click('[data-r="lop-duong"]');
    kiem((await p.getAttribute('[data-r="lop-duong"]', 'aria-checked')) === 'true', 'bấm lại -> tích lại');
    if (ANH) await p.screenshot({ path: `${ANH}/e1b-menu-lop.png`, clip: { x: 0, y: 0, width: 1440, height: 500 } });
    await p.keyboard.press('Escape');
    await p.context().close();
  },
  async bs() {
    console.log('E1b - BACKSTAGE (thẻ Tệp)');
    const p = await moStudio();
    await p.click('#rb-the-tep');
    const m = await p.evaluate(() => ({ hien: !document.querySelector('.rb-bs').hidden, f: document.activeElement.dataset.r, so: document.querySelectorAll('.rb-bs [data-r]').length }));
    kiem(m.hien && m.f === 'tep-nhap' && m.so >= 9, `Tệp -> Backstage phủ trang, tiêu điểm "Mở / Nhập" (${m.so} mục)`, JSON.stringify(m));
    if (ANH) await p.screenshot({ path: `${ANH}/e1b-backstage.png` });
    await p.keyboard.press('Escape');
    kiem(await p.evaluate(() => document.querySelector('.rb-bs').hidden), 'Esc đóng Backstage');
    await p.click('#rb-the-tep'); await p.click('.rb-bs [data-r="phim"]');
    kiem(await p.evaluate(() => document.querySelector('.rb-bs').hidden && !document.querySelector('#phai').hidden), 'mục Phím tắt -> đóng Backstage, mở bảng Phím tắt');
    await p.context().close();
  },
  async ngu() {
    console.log('E1b - THẺ NGỮ CẢNH');
    const p = await moStudio();
    const an = () => p.evaluate(() => ['ng-nha', 'ng-tp', 'ng-mo-hinh'].map((t) => document.querySelector(`#rb-the-${t}`).hidden));
    kiem((await an()).every(Boolean), 'chưa chọn: ba thẻ ngữ cảnh ẩn');
    await p.evaluate(() => {
      const s = window.__studio;
      s.datCongCu('chon');
      s.apLenh([...s.ds(), { loai: 'them-nha', id: 'nha-moi-e1b', kieuNha: 'nha', cao: 9, vong: [[0, 0], [20, 0], [20, 12], [0, 12]] }, { loai: 'them', id: 'them-e1b', mo: 'xoai', x: 40, z: 40, xoay: 0, co: 1 }]);
      s.datChon({ kieu: 'tao', id: 'nha-moi-e1b' });
    });
    kiem(JSON.stringify(await an()) === '[false,false,true]', 'chọn nhà mới: hiện Định dạng nhà + Thành phần');
    await p.click('#rb-the-ng-nha');
    if (ANH) await p.screenshot({ path: `${ANH}/e1b-ngu-nha.png`, clip: { x: 0, y: 0, width: 1280, height: 200 } });
    await p.click('[data-r="ng-nha-tang"]');
    kiem(await p.evaluate(() => document.activeElement.tagName === 'INPUT' && document.activeElement.closest('#bang-trai') !== null), 'Tầng -> tiêu điểm vào ô ở bảng trái');
    await p.click('#rb-the-ng-tp'); await p.click('[data-r="ng-tp-dinh"]');
    kiem(await p.evaluate(() => window.__studio.tp().cheDo === 'dinh' && document.querySelector('[data-r="ng-tp-dinh"]').getAttribute('aria-pressed') === 'true'), 'thẻ Thành phần: Đỉnh -> chế độ đỉnh (nút đánh dấu)');
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'them-e1b' }));
    kiem(JSON.stringify(await an()) === '[true,true,false]', 'chọn mô hình: chỉ thẻ Mô hình');
    await p.click('#rb-the-ng-mo-hinh');
    await p.evaluate(() => window.__studio.datChon(null));
    const sau = await p.evaluate(() => ({ an: ['ng-nha', 'ng-tp', 'ng-mo-hinh'].every((t) => document.querySelector(`#rb-the-${t}`).hidden), mo: document.querySelector('.rb-the [aria-selected="true"]').id }));
    kiem(sau.an && !sau.mo.includes('ng-'), `bỏ chọn: thẻ ngữ cảnh ẩn, về thẻ thường (${sau.mo})`);
    await p.context().close();
  },
  async tim() {
    console.log('E1b - TÌM LỆNH (Alt+Q)');
    const p = await moStudio();
    await p.mouse.click(700, 600);
    await p.keyboard.press('Alt+q');
    kiem(await p.evaluate(() => !document.querySelector('.rb-tim').hidden && document.activeElement === document.querySelector('.rb-tim input')), 'Alt+Q mở ô Tìm lệnh (tiêu điểm vào ô)');
    await p.keyboard.type('cau be');
    const kq = await p.evaluate(() => [...document.querySelectorAll('#rb-tim-kq [role=option]')].map((li) => li.dataset.r2));
    kiem(kq[0] === 'ht-cau-be-tong', `"cau be" -> Cầu bê tông đứng đầu (${kq.join(',')})`);
    if (ANH) await p.screenshot({ path: `${ANH}/e1b-tim.png`, clip: { x: 0, y: 0, width: 1280, height: 420 } });
    await p.keyboard.press('Enter');
    kiem((await nhan(p, '[data-r-mac="ha-tang"]')) === 'true' && (await oChon(p, 'Loại')) === 'cau-be-tong' && await p.evaluate(() => document.querySelector('.rb-tim').hidden), 'Enter -> công cụ Hạ tầng loại cầu bê tông, ô đóng');
    await p.keyboard.press('Escape');
    await p.click('.rb-tim-mo'); await p.keyboard.press('Escape');
    kiem(await p.evaluate(() => document.querySelector('.rb-tim').hidden), 'Esc đóng ô Tìm lệnh');
    await p.context().close();
  },
  async kt() {
    console.log('E1b - KEYTIPS (nhả Alt)');
    const p = await moStudio();
    await p.mouse.click(700, 600); await p.keyboard.press('Escape');
    await p.keyboard.press('Alt');
    const t = await p.evaluate(() => ({ kt: document.querySelector('#cong-cu').classList.contains('kt'), sua: document.querySelector('#rb-the-sua').dataset.kt, tep: document.querySelector('#rb-the-tep').dataset.kt, q: document.querySelector('#hoan-tac').dataset.kt }));
    kiem(t.kt && t.sua && t.tep && t.q === '1', `nhả Alt -> KeyTips trên thẻ (Sửa ${t.sua}, Tệp ${t.tep}, Hoàn tác ${t.q})`);
    if (ANH) await p.screenshot({ path: `${ANH}/e1b-keytips.png`, clip: { x: 0, y: 0, width: 1280, height: 200 } });
    await p.keyboard.press(t.sua);
    const n = await p.evaluate(() => ({ mo: document.querySelector('#rb-the-sua').getAttribute('aria-selected'), so: document.querySelectorAll('#rb-sua [data-kt]').length, xoa: document.querySelector('#rb-sua [data-r="xoa"]').dataset.kt }));
    kiem(n.mo === 'true' && n.so >= 8 && n.xoa, `gõ ${t.sua} -> mở thẻ Sửa, ${n.so} nút có chữ (Xóa ${n.xoa})`);
    await p.keyboard.press('Escape');
    kiem(await p.evaluate(() => Boolean(document.querySelector('#rb-the-sua').dataset.kt) && !document.querySelector('#rb-sua [data-kt]')), 'Esc lùi về chữ trên thẻ');
    await p.keyboard.press(t.tep);
    kiem(await p.evaluate(() => !document.querySelector('.rb-bs').hidden && document.querySelectorAll('.rb-bs [data-kt]').length >= 9), 'gõ chữ Tệp -> Backstage + chữ trên mục');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    kiem(await p.evaluate(() => !document.querySelector('#cong-cu').classList.contains('kt') && document.querySelector('.rb-bs').hidden), 'Esc hai lần: đóng Backstage, thoát KeyTips');
    // Bấm chuột khi đang hiện chữ = thoát; Alt+số (góc nhìn) không bật KeyTips.
    await p.keyboard.press('Alt'); await p.mouse.click(700, 600);
    kiem(await p.evaluate(() => !document.querySelector('#cong-cu').classList.contains('kt')), 'bấm chuột -> thoát KeyTips');
    await p.keyboard.press('Alt+1');
    kiem(await p.evaluate(() => !document.querySelector('#cong-cu').classList.contains('kt')), 'Alt+1 không bật KeyTips');
    await p.context().close();
  },
  async nhanh() {
    console.log('E1b - THANH TRUY CẬP NHANH + TOOLTIP');
    const p = await moStudio();
    kiem(await p.evaluate(() => document.querySelector('#hoan-tac').closest('.rb-nhanh') !== null && document.querySelector('#lam-lai').closest('.rb-nhanh') !== null), 'Hoàn tác / Làm lại nằm ở thanh truy cập nhanh');
    await p.click('.rb-tuy-bien'); await p.click('#rbm-nhanh [data-q-ma="do"]');
    kiem(await p.evaluate(() => Boolean(document.querySelector('.rb-nhanh [data-q="do"]'))), 'tùy biến: ghim nút Đo');
    await p.keyboard.press('Escape');
    await p.click('.rb-nhanh [data-q="do"]');
    kiem(await p.evaluate(() => document.querySelector('#cong-cu [data-cc="do"]').getAttribute('aria-pressed') === 'true'), 'bấm nút ghim Đo -> công cụ Đo');
    await p.reload(); await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
    kiem(await p.evaluate(() => Boolean(document.querySelector('.rb-nhanh [data-q="do"]'))), 'nút ghim nhớ qua tải lại');
    await p.click('#rb-the-xem'); await p.hover('#cong-cu [data-r="huong-bac"]');
    const g = await p.waitForFunction(() => { const e = document.querySelector('.rb-goi-y'); return !e.hidden && e.textContent; }, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => '');
    kiem(/Hướng Bắc/.test(g) && /N/.test(g), `tooltip giàu: tên + mô tả + phím (${g})`);
    await p.context().close();
  },
});
