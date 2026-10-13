/**
 * PHÉP THỬ TRÌNH DUYỆT - Phase 2 đợt 13/10/2026: cơ quan, đơn vị từ `/cms/ban-do` trên bản đồ 3D. Cách chạy: đầu `chung.mjs`.
 * Dữ liệu máy chủ là tệp `ban-do-3d-public-phase-2.json`: địa danh thật 13/10 + tám đơn vị (tên và toạ độ công khai; người và số
 * điện thoại trong tệp là GIẢ). Chỉ Trạm Y tế được "bật" số điện thoại + danh bạ - các đơn vị khác phải không có liên lạc nào.
 */
import { ANH, chay, doLai, duLieu, kiem, moi, sanSang } from './chung.mjs';

const MAY_CHU = duLieu('ban-do-3d-public-phase-2.json');
const bang = (p) => p.evaluate(() => ({
  an: document.querySelector('#dia-danh').hidden,
  ten: document.querySelector('#dia-danh-ten').textContent,
  loai: document.querySelector('#dia-danh-loai').textContent,
  moTa: document.querySelector('#dia-danh-mo-ta').hidden ? null : document.querySelector('#dia-danh-mo-ta').textContent,
  dong: [...document.querySelectorAll('#dia-danh-don-vi li')].map((li) => ({ lop: li.className, chu: li.textContent, tel: li.querySelector('a')?.getAttribute('href') ?? null })),
  dvAn: document.querySelector('#dia-danh-don-vi').hidden,
}));
const moDs = async (p) => {
  await p.click('#mo-dich-chuyen');
  return p.evaluate(() => [...document.querySelectorAll('#dich-chuyen-ds li button:not(.sao)')].map((n) => n.textContent));
};

await chay({
  async 'don-vi'() {
    console.log('CƠ QUAN, ĐƠN VỊ từ /cms/ban-do');
    const p = await moi('/tham-quan.html', { mayChu: MAY_CHU });
    kiem(p.yeuCau.some((u) => u.endsWith('/api/ban-do-3d/public?kem=don-vi')), 'trang gọi tuyến công khai kèm ?kem=don-vi');
    let d = await doLai(p);
    kiem(d.nguonPoi === 'may-chu' && d.diemVao === 'tru-so', 'lần đầu: điểm vào là trụ sở lấy từ đơn vị của /cms/ban-do (dòng nhập tay đã nhường chỗ)', `${d.nguonPoi}, ${d.diemVao}, gần "${d.poiGan}"`);
    const ds = await moDs(p);
    const dem = (k) => ds.filter((x) => x.includes(k)).length;
    kiem(dem('UBND') === 1 && dem('Công an xã') === 1 && dem('Trạm Y tế') === 1 && dem('Ban Chỉ huy quân sự') === 1 && dem('Ban ấp An Hòa') === 1,
      'danh sách dịch chuyển: mỗi cơ quan MỘT dòng (không còn dòng nhập tay trùng)', `UBND ${dem('UBND')}, công an ${dem('Công an xã')}, y tế ${dem('Trạm Y tế')}`);
    kiem(dem('Ban Xây dựng Đảng') === 0 && dem('Văn phòng HĐND') === 0, 'đơn vị chung toà nhà gộp vào điểm trụ sở');
    kiem(dem('Chợ An Hảo') === 1 && dem('Tượng Phật Di Lặc') === 1, 'địa danh du lịch và dòng nhập tay không trùng đơn vị vẫn còn');
    kiem(ds.some((x) => x.includes('Công an xã · Công an')) && ds.some((x) => x.includes('Trạm Y tế · Cơ sở y tế')) && ds.some((x) => x.includes('Trường TH và THCS Núi Cấm · Trường học')), 'loại địa danh mới hiện đúng nhãn');

    // Bấm vào trụ sở trong danh sách -> đứng cạnh cột mốc -> bảng thông tin.
    await p.locator('#dich-chuyen-ds li button:not(.sao)', { hasText: 'UBND' }).click();
    await doLai(p);
    let b = await bang(p);
    kiem(!b.an && b.ten.includes('UBND') && b.loai.startsWith('Cơ quan, đơn vị'), 'tới trụ sở: bảng thông tin hiện tên + loại', `${b.ten} | ${b.loai}`);
    kiem(b.dong[0]?.chu.startsWith('Địa chỉ: TL.948') && b.dong[1]?.chu.startsWith('Giờ làm việc: T2-T6'), 'có địa chỉ và giờ làm việc');
    kiem(b.dong.filter((g) => g.lop === 'don-vi').map((g) => g.chu).join('|') === 'Đảng ủy - HĐND - UBND - UBMTTQVN xã Núi Cấm|Ban Xây dựng Đảng|Văn phòng HĐND và UBND', 'liệt kê đủ ba đơn vị tại trụ sở');
    kiem(b.dong.every((g) => g.tel === null) && b.dong.every((g) => g.lop !== 'nguoi'), 'MẶC ĐỊNH: không số điện thoại, không danh bạ');
    if (ANH) await p.screenshot({ path: `${ANH}/phase-2-tru-so.png` });

    await moDs(p);
    await p.locator('#dich-chuyen-ds li button:not(.sao)', { hasText: 'Trạm Y tế' }).click();
    await doLai(p);
    b = await bang(p);
    kiem(b.ten === 'Trạm Y tế' && b.moTa === 'Trực cấp cứu 24/24.', 'Trạm Y tế: có giới thiệu của cán bộ', `${b.ten} | ${b.moTa}`);
    const dt = b.dong.find((g) => g.lop === 'don-vi');
    kiem(dt?.tel === 'tel:02960000115' && dt.chu.includes('0296 000 0115'), 'đơn vị ĐÃ BẬT số điện thoại: hiện số + liên kết gọi', JSON.stringify(dt));
    const nguoi = b.dong.filter((g) => g.lop === 'nguoi');
    kiem(nguoi.length === 2 && nguoi[0].chu.startsWith('Người Thử Một - Trưởng trạm') && nguoi[0].tel === 'tel:0900000001' && nguoi[1].tel === null, 'đơn vị ĐÃ BẬT danh bạ: tên, chức vụ, số của người được công khai');
    if (ANH) await p.screenshot({ path: `${ANH}/phase-2-tram-y-te.png` });

    // Tiếng Anh: nhãn dịch, dữ liệu giữ nguyên.
    await p.goto(`${p.url().split('?')[0]}?lang=en`);
    await sanSang(p);
    await moDs(p);
    await p.locator('#dich-chuyen-ds li button:not(.sao)', { hasText: 'Trạm Y tế' }).click();
    await doLai(p);
    b = await bang(p);
    kiem(b.loai.startsWith('Health facility') && b.dong[0].chu.startsWith('Address:') && b.dong[1].chu.startsWith('Working hours:') && b.dong[2].chu.startsWith('Phone:'), 'tiếng Anh: nhãn đã dịch', `${b.loai} | ${b.dong.slice(0, 3).map((g) => g.chu).join(' | ')}`);
    await p.context().close();
  },

  async 'hop-dong-cu'() {
    console.log('HỢP ĐỒNG CŨ: máy chủ chưa nâng cấp trả MẢNG địa danh');
    const p = await moi('/tham-quan.html', { mayChu: duLieu('ban-do-3d-public-13-10.json') });
    const d = await doLai(p);
    kiem(d.nguonPoi === 'may-chu' && d.diemVao === 'tru-so', 'vẫn đọc được, trụ sở là dòng nhập tay', `${d.nguonPoi}, ${d.diemVao}`);
    const ds = await moDs(p);
    kiem(ds.filter((x) => x.includes('UBND xã Núi Cấm')).length === 1, 'dòng nhập tay "UBND xã Núi Cấm" còn nguyên khi không có đơn vị');
    await p.context().close();
    const q = await moi('/tham-quan.html');
    kiem((await doLai(q)).nguonPoi === 'tep-tam', 'máy chủ không trả lời: lùi về tệp tạm');
    await q.context().close();
  },
});
