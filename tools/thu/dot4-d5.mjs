/** ĐỢT 4 - PHASE D5: ngân hàng câu hỏi trong studio - nhập CSV báo đúng dòng lỗi, nháp còn sau tải lại. Chỉ dev server. */
import { chay, kiem, moi } from './chung.mjs';

const CSV = [
  'ma,chu_de,do_kho,cau_hoi,a,b,c,d,dap_an,giai_thich,luat',
  'mu-bao-hiem,ttatgt,1,"Đi xe máy, phải làm gì?",Đội mũ bảo hiểm,Không cần gì,,,A,Đội mũ bảo hiểm là bắt buộc.,',
  'sai,khong-ro,1,Câu sai chủ đề?,X,Y,,,A,Giải thích đủ dài,',
].join('\n');

await chay({
  async 'cau-hoi'() {
    console.log('NGÂN HÀNG CÂU HỎI');
    const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 900 }, choGame: false });
    await p.waitForFunction(() => window.__studio, null, { timeout: 120000 });
    await p.fill('#csv-cau-hoi', CSV);
    await p.click('#csv-nhap');
    const kq = await p.textContent('#csv-kq');
    kiem(/1 câu hỏi/.test(kq) && /Dòng 3: chủ đề/.test(kq), 'nhập CSV: nhận dòng đúng, báo lỗi ĐÚNG dòng 3', kq.replace(/\n/g, ' | '));
    await p.reload();
    await p.waitForFunction(() => window.__studio, null, { timeout: 120000 });
    kiem(/^1 câu hỏi/.test(await p.textContent('#csv-kq')), 'tải lại: nháp câu hỏi còn');
    const [tai] = await Promise.all([p.waitForEvent('download'), p.click('#csv-tai')]);
    kiem(tai.suggestedFilename() === 'cau-hoi.csv', 'tải CSV');
    await p.context().close();
  },
});
