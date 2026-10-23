/**
 * U1 (23/10/2026) - MÀN TẢI GỌN + THỦY VÂN MÀN TẢI + GÓP Ý CẢNH BÁO SAI. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 * Màn tải được GIỮ LẠI bằng cách hoãn `/data/dia-hinh.bin` tới khi bài thử đo xong; mã truy vết giả lập đúng hợp đồng B1.
 *   manTai - 3 khổ 1366x768 / 390x844 / 844x390: khối tiến độ ~42% chiều cao, rộng <= 22rem / 86vw, chữ 1 dòng; thủy vân có mặt +
 *            đủ dòng + đồng hồ chạy + mã; không chồng khối tiến độ; không bắt chuột; bị gỡ -> tự dựng lại; ảnh chụp từng khổ
 *   vaoCanh - nhả dữ liệu: dòng GPU hiện khi bộ dựng hình có; vào cảnh -> thủy vân màn tải gỡ; lớp B1 DÙNG LẠI mã (một phiên một mã)
 *   gopY  - thẻ nhắc vi phạm: nút "Góp ý" -> hộp "Góp ý cảnh báo sai"; Hủy / Gửi cao 44 px, cùng rộng, căn phải; màn hẹp chia đôi hàng
 */
import { chay, kiem, moi, sanSang, ANH } from './chung.mjs';

const MA = 'K7Q2M9XA';
let soMa = 0;
const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
const moGiu = async (khung, camUng = false) => {
  let tha;
  const cho = new Promise((r) => { tha = r; });
  const p = await moi('/tham-quan.html?dong=0&gio=10', {
    khung, camUng, choGame: false,
    tuyen: [
      [/\/data\/dia-hinh\.bin$/, async (r) => { await cho; await r.continue(); }],
      [/\/api\/cau-hinh-bao-mat$/, (r) => tra(r, { thuyVan: { cheDo: 'bat', kieu: 'lap', doMo: 8, goc: -30, dong1: 'BẢN THỬ KỸ THUẬT', trang: ['tro-choi'] } })],
      [/\/api\/truy-vet$/, async (r) => { soMa += 1; await new Promise((x) => setTimeout(x, 400)); await tra(r, { ma: MA, tuDong: false }, 201); }],
    ],
  });
  p.tha = tha;
  return p;
};
const khoiTv = (p) => p.evaluate(() => {
  const k = [...document.querySelectorAll('#tai > div[aria-hidden="true"]')].find((x) => !x.classList.length || x.textContent);
  return k ? { chu: k.textContent, r: k.getBoundingClientRect().toJSON(), chuot: getComputedStyle(k).pointerEvents } : null;
});

let pDau = null;
await chay({
  async manTai() {
    console.log('MÀN TẢI + THỦY VÂN MÀN TẢI (3 khổ)');
    for (const [w, h, cu] of [[1366, 768, false], [390, 844, true], [844, 390, true]]) {
      const p = await moGiu({ width: w, height: h }, cu);
      await p.waitForFunction((ma) => document.querySelector('#tai')?.textContent.includes(`#${ma.slice(0, 4)}-${ma.slice(4)}`), MA, { timeout: 120000 });
      const s = await p.evaluate(() => {
        const k = document.querySelector('#tai .tai-khoi').getBoundingClientRect();
        const c = document.querySelector('#tai > canvas[aria-hidden="true"]');
        const chu = document.querySelector('#tai-chu');
        return {
          k: k.toJSON(), rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
          ten: document.querySelector('#tai .tai-ten').textContent.replace(/\s+/g, ' ').trim(), co3d: Boolean(document.querySelector('#tai .tai-3d')),
          chuCao: chu.getBoundingClientRect().height, chuDong: parseFloat(getComputedStyle(chu).lineHeight) || 20,
          cv: c ? { w: c.width, chuot: getComputedStyle(c).pointerEvents, z: getComputedStyle(c).zIndex } : null,
          ids: ['#tai-chu', '#tai-thanh', '#tai-pt', '#tai-mb'].every((i) => document.querySelector(i)),
          thanh: document.querySelector('#tai-thanh').getBoundingClientRect().height,
        };
      });
      const tv = await khoiTv(p);
      const tam = (s.k.top + s.k.height / 2) / h;
      kiem(tam > 0.34 && tam < 0.47, `${w}x${h}: khối tiến độ cao hơn tâm (~42%)`, `${(tam * 100).toFixed(1)}%`);
      kiem(s.k.width <= Math.min(22 * s.rem, 0.86 * w) + 1, `${w}x${h}: khối gọn <= min(22rem, 86vw)`, `${Math.round(s.k.width)} px`);
      kiem(s.ten === 'Núi Cấm 3D' && s.co3d, 'tên "Núi Cấm 3D" + khối "3D"');
      kiem(s.ids && s.thanh <= 7, 'giữ id cũ + thanh mảnh 6 px', `${s.thanh} px`);
      kiem(s.chuCao < s.chuDong * 1.6, 'dòng trạng thái một dòng', `${s.chuCao} px`);
      const d = tv?.chu.split('\n') ?? [];
      kiem(d[0] === 'BẢN THỬ KỸ THUẬT' && /^v\d+\.\d+\.\d+/.test(d[1] ?? '') && d.some((x) => x.startsWith('Màn hình ')) && d.some((x) => /\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}/.test(x))
        && d.at(-1) === `Mã #${MA.slice(0, 4)}-${MA.slice(4)}` && d.some((x) => x.includes(' · ')), 'khối thông tin đủ dòng (bản, trình duyệt / HĐH, máy, màn hình, giờ, mã)', d.join(' | '));
      kiem(!d.some((x) => /\d+\.\d+\.\d+\.\d+/.test(x) && !x.startsWith('v')), 'không hiện IP');
      kiem(tv && tv.chuot === 'none' && s.cv?.chuot === 'none', 'thủy vân không bắt chuột / chạm');
      kiem(s.cv && s.cv.w > 0, 'có lớp chữ lặp chéo');
      const cat = tv && !(tv.r.right <= s.k.left || tv.r.left >= s.k.right || tv.r.bottom <= s.k.top || tv.r.top >= s.k.bottom);
      kiem(!cat, 'thủy vân không che khối tiến độ');
      const gio0 = d.find((x) => /\d{2}:\d{2}:\d{2}/.test(x));
      await p.waitForTimeout(1600);
      const gio1 = (await khoiTv(p))?.chu.split('\n').find((x) => /\d{2}:\d{2}:\d{2}/.test(x));
      kiem(gio0 !== gio1, 'đồng hồ chạy', `${gio0} -> ${gio1}`);
      if (w === 1366) {
        await p.evaluate(() => { for (const x of document.querySelectorAll('#tai > [aria-hidden="true"]:not(.tai-nen)')) x.remove(); });
        const lai = await p.waitForFunction(() => document.querySelectorAll('#tai > [aria-hidden="true"]:not(.tai-nen)').length >= 2, null, { timeout: 20000 }).then(() => true, () => false);
        kiem(lai, 'bị gỡ -> tự dựng lại');
        await p.evaluate(() => { const s = document.createElement('style'); s.textContent = '#tai > canvas { display: none !important }'; document.head.append(s); });
        const conHien = await p.waitForFunction(() => getComputedStyle(document.querySelector('#tai > canvas[aria-hidden="true"]')).display !== 'none', null, { timeout: 20000 }).then(() => true, () => false);
        kiem(conHien, 'CSS chèn thêm che -> vẫn hiện (!important trong style)');
      }
      if (ANH) await p.screenshot({ path: `${ANH}/dot-u1-man-tai-${w}x${h}.png` }).catch(() => null);
      if (w === 1366) pDau = p; else { p.tha(); await p.context().close(); }
    }
  },

  async vaoCanh() {
    console.log('VÀO CẢNH: GPU, gỡ thủy vân màn tải, B1 dùng lại mã');
    const p = pDau ?? await moGiu({ width: 1366, height: 768 });
    if (!pDau) await p.waitForFunction(() => document.querySelector('#tai > div[aria-hidden="true"]'), null, { timeout: 120000 });
    const soTruoc = soMa;
    p.tha();
    const coGpu = await p.waitForFunction(() => /\nGPU /.test(document.querySelector('#tai')?.textContent ?? '') || !document.querySelector('#tai > div[aria-hidden="true"]'), null, { timeout: 600000 })
      .then(() => p.evaluate(() => (document.querySelector('#tai')?.textContent ?? '').match(/GPU [^\n]+/)?.[0] ?? null));
    kiem(Boolean(coGpu), 'dòng GPU hiện khi bộ dựng hình đã có', String(coGpu));
    await sanSang(p);
    kiem(await p.evaluate(() => !document.querySelector('#tai > [aria-hidden="true"]:not(.tai-nen)')), 'vào cảnh -> thủy vân màn tải đã gỡ');
    const b1 = await p.waitForFunction(() => window.__thuyVan?.()?.ma?.(), null, { timeout: 120000 }).then(() => p.evaluate(() => window.__thuyVan().ma()), () => null);
    kiem(b1 === MA && soMa === soTruoc, 'lớp B1 dùng lại mã của màn tải (không xin lần hai)', `${b1}, ${soMa} lần xin`);
    pDau = p;
  },

  async gopY() {
    console.log('GÓP Ý CẢNH BÁO SAI');
    const p = pDau ?? await moi('/tham-quan.html?gio=10&dong=0', { khung: { width: 1366, height: 768 } });
    await p.route('**/api/bao-sai', (r) => r.fulfill({ status: 201, contentType: 'application/json', body: '{"status":"success","data":{"id":1}}' }));
    await p.waitForFunction(() => window.__viPham.sanSang(), null, { timeout: 120000 });
    await p.evaluate(() => window.__viPham.hien({ loai: 'qua-toc-do', t: 0, ten: 'Đường thử', tocDoKmh: 55, gioiHan: 40 }));
    kiem((await p.textContent('#nhac-vp-sai'))?.trim() === 'Góp ý', 'nút trên thẻ nhắc là "Góp ý"');
    await p.click('#nhac-vp-sai');
    kiem((await p.textContent('#bs-td'))?.trim() === 'Góp ý cảnh báo sai', 'tiêu đề hộp "Góp ý cảnh báo sai"');
    const nut = () => p.evaluate(() => {
      const [h, g] = ['#bs-huy', '#bs-gui'].map((s) => document.querySelector(s).getBoundingClientRect());
      const hang = document.querySelector('#bs-gui').parentElement.getBoundingClientRect();
      const k = getComputedStyle(document.querySelector('#bs-gui'));
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return { h: h.toJSON(), g: g.toJSON(), hang: hang.toJSON(), icon: Boolean(document.querySelector('#bs-gui svg')), nenHuy: getComputedStyle(document.querySelector('#bs-huy')).backgroundColor,
        minH: k.minHeight, minW: parseFloat(k.minWidth) / rem, bo: k.borderRadius };
    });
    const a = await nut();
    // Trò chơi thu phóng giao diện theo khung (rem + zoom) -> kiểm KIỂU tính toán, cỡ vẽ ra chỉ cần bằng nhau.
    kiem(a.minH === '44px' && a.bo === '10px' && Math.abs(a.h.height - a.g.height) < 1, 'Hủy / Gửi cao 44 px (kiểu), bo 10 px', `${a.minH} ${a.bo}; vẽ ${a.h.height}`);
    kiem(Math.abs(a.h.width - a.g.width) < 2 && a.minW === 7.5, 'cùng bề rộng, tối thiểu 7.5rem', `${a.h.width} / ${a.g.width}`);
    kiem(Math.abs(a.g.right - a.hang.right) < 2 && a.h.right <= a.g.left, 'căn phải, Hủy trước Gửi');
    kiem(a.icon && /rgba\(0, 0, 0, 0\)|transparent/.test(a.nenHuy), 'Gửi có biểu tượng, Hủy viền mờ', a.nenHuy);
    if (ANH) await p.screenshot({ path: `${ANH}/dot-u1-gop-y.png` }).catch(() => null);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(800);
    const b = await nut();
    kiem(Math.abs(b.h.width - b.g.width) < 2 && b.h.width + b.g.width > b.hang.width * 0.9, 'màn hẹp: hai nút chia đôi hàng', `${b.h.width} + ${b.g.width} / ${b.hang.width}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot-u1-gop-y-hep.png` }).catch(() => null);
    await p.click('#bs-huy');
    kiem(await p.evaluate(() => !document.querySelector('#hop-bao-sai').open), 'Hủy đóng hộp');
    await p.context().close();
  },
});
