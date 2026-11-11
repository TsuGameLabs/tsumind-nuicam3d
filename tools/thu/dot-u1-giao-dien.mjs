/**
 * U1 (11/11/2026) - HUD + NHÃN NHANH. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010). Tên tệp có hậu tố `-giao-dien` vì
 * `dot-u1.mjs` đã là bài thử của phase U1 CŨ (23/10, màn tải + thuỷ vân) - hai phase trùng mã, giữ cả hai bài.
 *   nhan   - 3 khổ 360 / 768 / 1440 px: khối địa danh GIỮA PHÍA TRÊN, tên nền sáng chữ tối, nút "Xem chi tiết" NGAY DƯỚI tên (cùng
 *            cột, không tràn khỏi màn); nhãn "BẢN THỬ KỸ THUẬT" căn giữa ở 360 px và lệch phải ở 1440 px; ảnh chụp từng khổ
 *   hud    - HUD góc trên trái: ô không nền, bốn ô (FPS, mạng, cao, gió); chấm FPS + chấm MẠNG; ô gió có số km/h + mũi tên quay;
 *            chưa nối phòng -> chấm mạng xám và "--"
 *   vp     - thẻ nhắc vi phạm: không nền / viền, màu chữ theo mức (tin / nhắc / lỗi), nút "Góp ý cảnh báo sai" mở hộp góp ý
 *   thap   - đồ họa Thấp: cụm cột màu địa danh `visible = false`, mây vào vòm trời = 0
 */
import { chay, kiem, moi, sanSang, doLai, moThe, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const kieu = (p, chon, ...thuoc) => p.evaluate(([c, t]) => {
  const e = document.querySelector(c);
  if (!e) return null;
  const s = getComputedStyle(e);
  return Object.fromEntries(t.map((k) => [k, s.getPropertyValue(k)]));
}, [chon, thuoc]);
const hop = (p, chon) => p.evaluate((c) => { const e = document.querySelector(c); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, chon);
const trong = (r, w, h) => Boolean(r) && r.x >= -1 && r.y >= -1 && r.r <= w + 1 && r.b <= h + 1;

export const nhom = {
  async nhan() {
    console.log('KHỐI ĐỊA DANH + NHÃN BẢN THỬ (360 / 768 / 1440 px)');
    for (const [w, h] of [[360, 740], [768, 1024], [1440, 900]]) {
      // Khổ 360 px dọc: trang TỰ XOAY NGANG (lớp `#vung.xoay`, mọi toạ độ nằm trong khung đã quay) - bài thử này đo bố cục
      // theo màn hình nên tắt tự xoay, đúng như người chơi đã tắt trong Cài đặt.
      const p = await moi(VAO, { khung: { width: w, height: h }, camUng: w < 500, kho: { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0' } });
      await sanSang(p);
      // Bảng địa danh chỉ hiện khi đứng gần một điểm - bài thử này đo BỐ CỤC, nên bày sẵn một tên dài đúng như lúc trong trò chơi.
      await p.evaluate(() => {
        document.getElementById('dia-danh-ten').textContent = 'Chùa Phật Lớn (Núi Cấm)';
        document.getElementById('dia-danh').hidden = false;
      });
      const bang = await hop(p, '#dia-danh');
      const ten = await hop(p, '#dia-danh-ten');
      const nut = await hop(p, '#dd-xem');
      if (bang && ten && nut) {
        kiem(Math.abs((bang.x + bang.w / 2) - w / 2) < w * 0.06, `${w}: khối địa danh căn GIỮA ngang`, `tâm ${Math.round(bang.x + bang.w / 2)} / ${w / 2}`);
        // Khổ hẹp: thanh nút trên cùng xuống hai hàng + HUD + bản đồ nhỏ nên khối nhích xuống - vẫn phải nằm trên nửa trên màn.
        kiem(bang.y < h * 0.45, `${w}: khối nằm PHÍA TRÊN`, `y ${Math.round(bang.y)} / ${h}`);
        kiem(nut.y >= ten.b - 2, `${w}: nút "Xem chi tiết" NGAY DƯỚI tên`, `tên đáy ${Math.round(ten.b)}, nút ${Math.round(nut.y)}`);
        kiem(trong(ten, w, h) && trong(nut, w, h), `${w}: tên + nút không tràn khỏi màn`);
        const k = await kieu(p, '#dia-danh-ten', 'color', 'background-color');
        const sang = (c) => { const m = /(\d+), (\d+), (\d+)/.exec(c); return m ? (Number(m[1]) * 0.299 + Number(m[2]) * 0.587 + Number(m[3]) * 0.114) / 255 : null; };
        kiem(sang(k.color) < 0.35 && sang(k['background-color']) > 0.6, `${w}: chữ TỐI trên nền SÁNG`, `${k.color} trên ${k['background-color']}`);
      } else kiem(false, `${w}: có khối địa danh`, 'bảng đang ẩn');
      const nt = await hop(p, '#nhan-thu');
      if (w < 600) kiem(Math.abs((nt.x + nt.w / 2) - w / 2) < 12, `${w}: nhãn BẢN THỬ KỸ THUẬT căn GIỮA`, `tâm ${Math.round(nt.x + nt.w / 2)} / ${w / 2}`);
      else kiem(nt.x + nt.w / 2 > w * 0.6, `${w}: nhãn BẢN THỬ KỸ THUẬT vẫn lệch phải`, `tâm ${Math.round(nt.x + nt.w / 2)}`);
      if (ANH) await p.screenshot({ path: `${ANH}/u1-nhan-${w}.png` });
      await p.context().close();
    }
  },

  async hud() {
    console.log('HUD - KHÔNG NỀN, CHẤM FPS + CHẤM MẠNG, Ô GIÓ');
    const p = await moi(VAO, { khung: { width: 1100, height: 700 } });
    await sanSang(p);
    await doLai(p);
    const so = await p.evaluate(() => document.querySelectorAll('#hud .hud-o').length);
    kiem(so === 4, 'HUD có đúng 4 ô (FPS, mạng, cao, gió)', `${so} ô`);
    const k = await kieu(p, '#hud .hud-fps', 'background-color', 'border-top-width', 'text-shadow');
    kiem(/rgba\(0, 0, 0, 0\)|transparent/.test(k['background-color']), 'ô FPS KHÔNG nền', k['background-color']);
    kiem(k['border-top-width'] === '0px', 'ô FPS KHÔNG viền', k['border-top-width']);
    kiem(k['text-shadow'].split('rgb').length - 1 >= 2, 'chữ đổ bóng HAI lớp', k['text-shadow']);
    const mang = await p.evaluate(() => ({ muc: document.querySelector('#hud .hud-mang').dataset.muc, so: document.querySelector('#hud .hud-mang .hud-so').textContent, mau: getComputedStyle(document.querySelector('#hud .hud-mang .hud-den')).backgroundColor }));
    kiem(mang.muc === 'mat' && mang.so === '--', 'chưa nối phòng: chấm mạng "mat", số "--"', `${mang.muc} / ${mang.so}`);
    kiem(mang.mau === 'rgb(148, 163, 184)', 'chấm mạng XÁM khi chưa nối phòng', mang.mau);
    const gio = await p.evaluate(() => ({ so: document.querySelector('#hud .hud-gio .hud-so').textContent, goc: document.querySelector('#hud .hud-gio').style.getPropertyValue('--gio-goc'), quay: getComputedStyle(document.querySelector('#hud .hud-gio .hud-mui')).transform }));
    kiem(/^\d+$/.test(gio.so), 'ô GIÓ có số km/h', gio.so);
    kiem(/deg$/.test(gio.goc), 'mũi tên gió có góc --gio-goc', gio.goc);
    kiem(gio.quay.startsWith('matrix'), 'mũi tên gió ĐANG quay theo góc đó', gio.quay);
    const chu = await p.evaluate(() => document.querySelector('#hud .hud-gio').title);
    kiem(chu.includes('Gió') && chu.includes('hướng') && chu.includes('cấp gió'), 'chú thích ô gió: hướng + cấp', chu);
    if (ANH) await p.screenshot({ path: `${ANH}/u1-hud.png`, clip: { x: 0, y: 0, width: 420, height: 120 } });
    await p.context().close();
  },

  async vp() {
    console.log('NHẮC VI PHẠM - CHỈ CHỮ MÀU + "GÓP Ý CẢNH BÁO SAI"');
    const p = await moi(VAO, { khung: { width: 1100, height: 700 } });
    await sanSang(p);
    await p.waitForFunction(() => window.__viPham?.sanSang(), null, { timeout: 120000 });
    const mau = {};
    for (const [loai, muc] of [['cham-toi-thieu', 'tin'], ['lan-lan', 'nhac'], ['nguoc-chieu', 'loi']]) {
      await p.evaluate((l) => window.__viPham.hien({ loai: l, t: 0, ten: null }), loai);
      const d = await p.evaluate(() => ({ muc: document.getElementById('nhac-vp').dataset.muc, td: getComputedStyle(document.querySelector('#nhac-vp h2')).color, nen: getComputedStyle(document.getElementById('nhac-vp')).backgroundColor, vien: getComputedStyle(document.getElementById('nhac-vp')).borderTopWidth }));
      kiem(d.muc === muc, `${loai}: mức "${muc}"`, d.muc);
      kiem(/rgba\(0, 0, 0, 0\)|transparent/.test(d.nen) && d.vien === '0px', `${loai}: không nền, không viền`, `${d.nen} / ${d.vien}`);
      mau[muc] = d.td;
    }
    kiem(new Set(Object.values(mau)).size === 3, 'ba mức ba MÀU CHỮ khác nhau', JSON.stringify(mau));
    const nhan = await p.evaluate(() => document.getElementById('nhac-vp-sai').textContent);
    kiem(nhan === 'Góp ý cảnh báo sai', 'nút "Góp ý cảnh báo sai"', nhan);
    await p.click('#nhac-vp-sai');
    kiem(await p.evaluate(() => document.getElementById('hop-bao-sai').open), 'bấm nút mở hộp góp ý');
    if (ANH) await p.screenshot({ path: `${ANH}/u1-vi-pham.png` });
    await p.context().close();
  },

  async thap() {
    console.log('ĐỒ HOẠ THẤP - ẨN CỘT MÀU ĐỊA DANH + MÂY');
    const p = await moi(`${VAO}&thoi-tiet=quang`, { khung: { width: 900, height: 600 } });
    await sanSang(p);
    const doc = () => p.evaluate(() => {
      const nhom = window.__canh?.getObjectByName?.('dia-danh-cot');
      const tr = window.__troi?.() ?? {};
      return { cot: nhom ? nhom.visible : null, vom: Boolean(tr.vom), may: tr.may ?? null, mayVom: tr.mayVom ?? null, muc: window.__do.muc };
    });
    await p.click('#mo-cai-dat');
    await moThe(p, 'do-hoa');
    for (const [m, ten] of [['cao', 'Cao'], ['thap', 'Thấp']]) {
      await p.selectOption('#chon-muc', m);
      await doLai(p);
      const d = await doc();
      kiem(d.muc === m, `chọn đồ họa ${ten}`, String(d.muc));
      kiem(d.cot === (m !== 'thap'), `${ten}: cụm cột màu địa danh ${m === 'thap' ? 'ẨN' : 'HIỆN'}`, String(d.cot));
      // `may` = độ phủ của THỜI TIẾT (chưa nhân mức), `mayVom` = đã nhân `heSoMay(muc)` rồi đưa vào vòm trời. Vòm trời chỉ được
      // nạp khi mức LÚC KHỞI ĐỘNG khác Thấp (main.ts) - máy không card đồ hoạ khởi động ở Thấp nên thường không có vòm để đo.
      if (!d.vom) kiem(true, `${ten}: không có vòm trời ở máy này (mức khởi động Thấp) - hệ số mây đã kiểm ở vitest`);
      else if (m === 'thap') kiem(d.mayVom === 0, 'Thấp: mây vào vòm trời = 0', `${d.mayVom} (thời tiết ${d.may})`);
      else kiem(d.mayVom > 0, 'Cao: mây vào vòm trời GIỮ nguyên', `${d.mayVom} (thời tiết ${d.may})`);
    }
    await p.context().close();
  },
};

await chay(nhom);
