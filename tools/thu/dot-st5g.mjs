/**
 * ST5g (21/11/2026) - TRÒ CHƠI DỰNG KẾT CẤU CỦA STUDIO (nền móng + sàn, cầu thang, cỏ rải). Cách chạy: đầu `chung.mjs`
 * (cần dev server :3010).
 *   san-thang - gói có sàn BÊ TÔNG trên cột chống nâng 1,6 m + cầu thang có lan can dẫn lên sàn + hai nét cọ cỏ:
 *               trò chơi dựng đủ lưới, sàn vào vật lý (đứng được trên sàn, không chìm), bậc / lan can / cột thành hộp tĩnh
 *               (tia dò thấy mặt bậc), mặt đi nâng lên sàn, cỏ lắc theo gió và KHÔNG mọc trong nền / trên thang.
 *   goi-xau   - gói có nền móng / thang / cọ cỏ sai: không làm hỏng gói, chỉ dựng cái đúng.
 */
import { chay, kiem, moi } from './chung.mjs';

// `nhan-vat` phải có sẵn: thiếu thì modal "Nhân vật của bạn" mở lúc vào và `coHopMo()` giữ nhân vật đứng im (không đi lên thang được).
const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}', 'ban-do-3d.tu-xoay': '0' };
const HAN = Math.max(120000, Number(process.env.HAN_CHO ?? 0));
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const cho = (p, dk, ms = HAN) => p.waitForFunction(dk, null, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const so = (p) => p.evaluate(() => window.__st5g());
const caoTai = (p, x, z) => p.evaluate(([a, b]) => ({ mat: window.__st5g().cao(a, b), dat: window.__st5g().dat(a, b) }), [x, z]);

/** Chỗ xuất phát (cùng ô phòng với các bài khác). */
const X0 = -1700; const Z0 = -960;
const goi = (patch) => ({ data: { bam: 'thu-st5g', patch } });
const chuNhat = (x, z, rong, dai) => [[x - rong / 2, z - dai / 2], [x + rong / 2, z - dai / 2], [x + rong / 2, z + dai / 2], [x - rong / 2, z + dai / 2]];

await chay({
  async 'san-thang'() {
    console.log('ST5g - SÀN TRÊN CỘT + CẦU THANG CÓ LAN CAN + CỎ RẢI');
    const nen = chuNhat(X0, Z0, 16, 12);
    const patch = [
      // Sàn bê tông trên cột chống bê tông, nâng 1,6 m trên điểm đất cao nhất.
      { loai: 'nen-mong', id: 'nm-1', vong: nen, kieu: 'cot', vlCot: 'be-tong', cachCot: 3, san: 'be-tong', nang: 1.6 },
      // Nền móng thứ hai: tường gạch + sàn gỗ ván (đường dựng khác hẳn: tường bao chạy xuống đất, ván có khe).
      { loai: 'nen-mong', id: 'nm-2', vong: chuNhat(X0 + 34, Z0, 10, 8), kieu: 'gach', san: 'go-van', khe: 0.012, nang: 0.6 },
      // Thang từ mặt đất (z lớn) đi vào trong sàn nm-1 -> chênh cao tự lấy theo cao độ SÀN.
      { loai: 'cau-thang', id: 'thang-1', diem: [[X0, Z0 + 13], [X0, Z0 + 5]], rong: 2.4, vl: 'be-tong', lanCan: true, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] },
      // Hai nét cọ: một trùm lên nền (phải bị né), một ở chỗ trống.
      { loai: 'co-rai', id: 'co-1', diem: [[X0, Z0]], banKinh: 14, matDo: 1.2 },
      { loai: 'co-rai', id: 'co-2', diem: [[X0 - 26, Z0 + 24], [X0 + 6, Z0 + 24]], banKinh: 7, matDo: 1.5, kieu: 'co-hoa' },
    ];
    const tuyen = [['**/api/the-gioi*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(patch)) })]];
    const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0 + 20}`, { kho: KHO, tuyen });
    try {
      await choTg(p, 1);
      kiem(await cho(p, () => window.__st5g && window.__st5g().nenMong > 0), 'trò chơi đọc gói và dựng lớp kết cấu');
      const s = await so(p);
      kiem(s.goiNm === 2 && s.nenMong === 2, 'dựng cả hai nền móng', JSON.stringify({ goi: s.goiNm, luoi: s.nenMong }));
      kiem(s.goiCt === 1 && s.cauThang === 1, 'dựng cầu thang', JSON.stringify({ goi: s.goiCt, luoi: s.cauThang }));
      kiem(s.tgSan > 0 && s.vatCan === s.tgSan, 'va chạm = ĐÚNG tam giác SÀN (không có tường / cột)', JSON.stringify({ vatCan: s.vatCan, tgSan: s.tgSan }));
      kiem(s.cotNm > 0, 'cột chống dưới sàn thành hộp va chạm', `${s.cotNm} cột`);
      kiem(s.hopBac > 5 && s.hopLanCan > 5, 'mỗi bậc / chiếu nghỉ + thanh lan can là một hộp tĩnh', JSON.stringify({ bac: s.hopBac, lanCan: s.hopLanCan }));
      kiem(s.hop === s.hopBac + s.hopLanCan + s.cotNm, 'tổng số hộp đưa vào vật lý khớp từng phần', JSON.stringify({ hop: s.hop, bac: s.hopBac, lanCan: s.hopLanCan, cot: s.cotNm }));
      kiem(s.bacCao <= 0.3 + 1e-9, 'bậc không cao quá mức nhân vật tự bước lên (BAC_DI_DUOC)', `${s.bacCao} m`);
      kiem(Math.abs(s.lechXa) < 0.3, 'thang lên HẾT chênh cao (cuối thang không lệch sàn)', `${s.lechXa} m`);

      // Mặt đi: trên sàn thì nâng hẳn so với đất; ngoài nền móng thì vẫn là đất.
      const tren = await caoTai(p, X0, Z0);
      kiem(tren.mat - tren.dat > 1.2, 'mặt đi NÂNG lên sàn nền móng', JSON.stringify(tren));
      const ngoai = await caoTai(p, X0, Z0 + 40);
      kiem(Math.abs(ngoai.mat - ngoai.dat) < 0.01, 'ngoài nền móng thì mặt đi vẫn là đất', JSON.stringify(ngoai));

      // VẬT LÝ: tia dò từ trên cao thấy mặt SÀN và thấy mặt BẬC thang (hộp tĩnh đã vào Rapier).
      const doSan = await p.evaluate(([x, z, y]) => window.__vl.matDuoi(x, z, y + 6), [X0, Z0, tren.mat]);
      kiem(Math.abs(doSan - tren.mat) < 0.25, 'tia dò thấy mặt sàn ở đúng cao độ (sàn có trong vật lý)', JSON.stringify({ doSan, mat: tren.mat }));
      const bac = await p.evaluate(([x, z]) => ({ mat: window.__vl.matDuoi(x, z, window.__st5g().dat(x, z) + 8), dat: window.__st5g().dat(x, z) }), [X0, Z0 + 7]);
      kiem(bac.mat - bac.dat > 0.1, 'tia dò thấy mặt BẬC thang cao hơn đất (hộp bậc có trong vật lý)', JSON.stringify(bac));

      // ĐI BỘ LÊN THANG: đứng dưới chân thang (đất trống) rồi đi thẳng theo -z; bậc <= BAC_DI_DUOC nên tự bước lên tới sàn.
      // (`__q3.den` không thả thẳng lên sàn được: `choTha` coi mặt cao hơn đất là mái nhà và dời ra chỗ trống - đúng như thiết kế.)
      await p.evaluate(([x, z]) => { window.__q3.den(x, z, 0); }, [X0, Z0 + 17]);
      await choTg(p, 2);
      kiem(await cho(p, () => window.__q3.trang().dung), 'đứng được dưới chân thang');
      const duoi = await p.evaluate(() => window.__q3.trang());
      await p.evaluate(() => { window.__diThu(0); });
      // Đo theo từng giây TRÒ CHƠI: giữ lần lên CAO NHẤT so với đất, và lần đầu đứng HẲN TRONG lòng nền móng (đi quá lâu thì
      // nhân vật qua hết sàn và xuống đất bên kia). `caoMat` KHÔNG tính bậc thang (bậc chỉ là hộp vật lý) nên phép so chân với
      // mặt chỉ đúng khi đã ở trên sàn.
      let caoNhat = 0; let oSan = null;
      for (let k = 0; k < 12 && !oSan; k += 1) {
        await choTg(p, 1);
        const q = await p.evaluate(() => window.__q3.trang());
        caoNhat = Math.max(caoNhat, q.chan - q.dat);
        if (Math.abs(q.x - X0) < 7 && Math.abs(q.z - Z0) < 5 && q.chan - q.dat > 1.2) oSan = q;
      }
      await p.evaluate(() => { window.__dungThu(); });
      kiem(caoNhat > 1.2, 'ĐI BỘ lên hết thang (bậc là hộp va chạm đi được)', JSON.stringify({ duoi: duoi.chan, hon: Math.round(caoNhat * 100) / 100 }));
      kiem(Boolean(oSan), 'đi tiếp vào giữa sàn nền móng', oSan ? JSON.stringify({ x: Math.round(oSan.x), z: Math.round(oSan.z) }) : 'không tới được sàn');
      kiem(Boolean(oSan) && Math.abs(oSan.chan - oSan.mat) < 0.4, 'trên sàn: chân sát MẶT SÀN, không chìm xuống đất dưới gầm', oSan ? JSON.stringify({ chan: oSan.chan, mat: oSan.mat, dat: oSan.dat }) : '');

      // CỎ: dựng theo ô, có dò vật lý, lắc theo gió, và né nền móng / thang.
      const sc = await so(p);
      kiem(sc.coO >= 1 && sc.buiCo > 50, 'cỏ rải dựng theo ô 256 m (một InstancedMesh mỗi ô mỗi dạng)', JSON.stringify({ o: sc.coO, bui: sc.buiCo }));
      kiem(sc.doVatLy > 0, 'ô cấm có DÒ VẬT LÝ thật (không chỉ lọc theo hình vẽ)', `${sc.doVatLy} lượt dò`);
      const co = await p.evaluate(([cx, cz, rx, rz]) => {
        const n = window.__canh && window.__canh.getObjectByName('co-rai');
        if (!n) return null;
        let trong = 0; let tong = 0; let dang = 0;
        const gio = [];
        for (const o of n.children) {
          const a = o.instanceMatrix.array;
          dang += 1;
          gio.push(o.material.customProgramCacheKey ? o.material.customProgramCacheKey() : '');
          for (let i = 0; i < o.count; i += 1) {
            const x = a[i * 16 + 12]; const z = a[i * 16 + 14];
            tong += 1;
            // Lùi 0,1 m khỏi mép: bụi RƠI ĐÚNG đường biên là chuyện của phép "trong đa giác", không phải cỏ mọc trong nền.
            if (Math.abs(x - cx) <= rx / 2 - 0.1 && Math.abs(z - cz) <= rz / 2 - 0.1) trong += 1;
          }
        }
        return { trong, tong, dang, gio };
      }, [X0, Z0, 16, 12]);
      kiem(co && co.tong > 50, 'đọc được vị trí từng bụi cỏ trong cảnh', JSON.stringify(co && { tong: co.tong, dang: co.dang }));
      kiem(co && co.trong === 0, 'KHÔNG bụi cỏ nào mọc trong nền móng', JSON.stringify(co && { trong: co.trong, tong: co.tong }));
      kiem(co && co.gio.length > 0 && co.gio.every((k) => k.startsWith('gio-')), 'vật liệu cỏ có bộ chèn GIÓ (lắc ngọn theo thời tiết)', JSON.stringify(co && co.gio));
      kiem(co && co.dang >= 2, 'hai dạng cỏ (cỏ thấp + cỏ lẫn hoa) là hai lưới riêng', JSON.stringify(co && { dang: co.dang }));
    } finally { await p.context().close(); }
  },

  async 'goi-xau'() {
    console.log('ST5g - GÓI CÓ KẾT CẤU SAI: KHÔNG LÀM HỎNG THẾ GIỚI');
    const patch = [
      { loai: 'nen-mong', id: 'nm-it', vong: [[X0, Z0], [X0 + 6, Z0]], kieu: 'gach', san: 'be-tong' },
      { loai: 'nen-mong', id: 'nm-kieu-la', vong: chuNhat(X0, Z0, 10, 10), kieu: 'khong-co-kieu-nay', san: 'be-tong' },
      { loai: 'nen-mong', id: 'nm-ok', vong: chuNhat(X0 + 24, Z0 + 24, 10, 10), kieu: 'be-tong', san: 'xi-mang', nang: 0.5 },
      { loai: 'cau-thang', id: 'thang-mot-diem', diem: [[X0, Z0]], rong: 2, doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] },
      { loai: 'cau-thang', id: 'thang-thieu-rong', diem: [[X0 + 4, Z0], [X0 + 10, Z0]], doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] },
      { loai: 'cau-thang', id: 'thang-ok', diem: [[X0 + 24, Z0 + 32], [X0 + 24, Z0 + 28]], rong: 1.8, vl: 'da', doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] },
      { loai: 'co-rai', id: 'co-thieu-bk', diem: [[X0, Z0]], matDo: 1 },
      { loai: 'co-rai', id: 'co-ok', diem: [[X0 - 30, Z0 - 30]], banKinh: 6, matDo: 1 },
    ];
    const tuyen = [['**/api/the-gioi*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goi(patch)) })]];
    const p = await moi(`/tham-quan.html?dong=0&nhieu=0&x=${X0}&z=${Z0}`, { kho: KHO, tuyen });
    try {
      await choTg(p, 1);
      kiem(await cho(p, () => window.__st5g && window.__st5g().nenMong > 0), 'gói có bản ghi sai vẫn vào được trò chơi');
      const s = await so(p);
      kiem(s.nenMong === 1, 'chỉ dựng nền móng ĐÚNG (bỏ cái thiếu đỉnh / kiểu lạ)', JSON.stringify({ goi: s.goiNm, luoi: s.nenMong }));
      kiem(s.cauThang === 1, 'chỉ dựng cầu thang đúng (bỏ một điểm / thiếu bề rộng)', JSON.stringify({ goi: s.goiCt, luoi: s.cauThang }));
      kiem(s.co <= 1, 'chỉ nhận nét cọ cỏ đúng (bỏ nét thiếu bán kính)', JSON.stringify({ goi: s.goiCo, nhan: s.co }));
      kiem(s.tgSan > 0 && s.vatCan === s.tgSan, 'sàn của nền móng đúng vẫn vào vật lý', JSON.stringify({ vatCan: s.vatCan, tgSan: s.tgSan }));
      const q = await caoTai(p, X0, Z0);
      kiem(Math.abs(q.mat - q.dat) < 0.01, 'chỗ KHÔNG có nền móng giữ nguyên cao độ đất', JSON.stringify(q));
    } finally { await p.context().close(); }
  },
});
