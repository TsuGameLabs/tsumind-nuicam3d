/**
 * PHÉP THỬ TRÌNH DUYỆT - Phase 6 đợt 13/10/2026: công trình công cộng. Cách chạy: đầu `chung.mjs`. Chủ yếu là ẢNH (ANH=<thư mục>).
 */
import { ANH, chay, doLai, duLieu, kiem, moi } from './chung.mjs';

const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');
await chay({
  async 'cong-trinh'() {
    console.log('CÔNG TRÌNH: dựng theo kiểu của đơn vị / tên địa danh');
    const p = await moi('/tham-quan.html', { mayChu: MAY_CHU, kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' } });
    let d = await doLai(p);
    const co = (m) => d.congTrinh.filter((x) => x.startsWith(`${m}:`)).length;
    kiem(co('tru-so') === 2 && d.congTrinh.includes('tru-so:dv-2') && d.congTrinh.includes('tru-so:dv-12'), 'các phòng ban chung chỗ chỉ dựng MỘT trụ sở (cái thứ hai là Ban Chỉ huy quân sự ở xa)', d.congTrinh.join(' '));
    kiem(co('tram-y-te') === 1 && co('cong-an') === 1 && co('truong-hoc') >= 1 && co('cho') === 1 && co('van-phong-ap') >= 1, 'có trạm y tế, công an, trường học, chợ, văn phòng ấp');
    kiem(co('chua') >= 2 && co('chua-khmer') >= 1 && co('cong-chao') === 1, 'có chùa, chùa Khmer và cổng chào khu du lịch');
    kiem(d.soCongTrinh === d.congTrinh.length, 'mọi vị trí đều nạp được mô hình', `${d.soCongTrinh}/${d.congTrinh.length}`);
    kiem(d.diemVao === 'tru-so' && String(d.poiGan).includes('UBND'), 'điểm vào: đứng trước cổng trụ sở, bảng thông tin của trụ sở đã hiện', `${d.diemVao}, gần ${d.poiGan}`);
    if (ANH) await p.screenshot({ path: `${ANH}/phase-6-tru-so.png` });
    for (const ten of ['Trạm Y tế', 'Chợ An Hảo', 'Chùa Vạn Linh', 'Chua Svai Ta Som', 'Trường TH và THCS Núi Cấm', 'KDL Lâm Viên Núi Cấm']) {
      await p.click('#mo-dich-chuyen');
      await p.locator('#dich-chuyen-ds li button:not(.sao)', { hasText: ten }).first().click();
      d = await doLai(p);
      await p.waitForTimeout(1500);
      if (ANH) await p.screenshot({ path: `${ANH}/phase-6-${ten.replace(/\s+/g, '-')}.png` });
    }
    // Đi vào khuôn viên trụ sở thì bảng thông tin hiện.
    const ts = d.congTrinh.find((x) => x.startsWith('tru-so:')).split(':')[1];
    await p.click('#mo-dich-chuyen');
    await p.locator('#dich-chuyen-ds li button:not(.sao)', { hasText: 'UBND' }).first().click();
    d = await doLai(p);
    const vao = await p.evaluate(() => window.__vaoSan && window.__vaoSan());
    d = await doLai(p);
    kiem(vao && typeof d.poiGan === 'string' && d.poiGan.includes('UBND'), 'bước vào sân trụ sở: bảng thông tin của trụ sở hiện', `${ts}: ${d.poiGan}`);
    await p.context().close();
  },
});
