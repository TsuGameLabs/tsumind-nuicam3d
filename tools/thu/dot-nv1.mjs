/**
 * NV1 (16/11/2026) - NHÂN VẬT: nội y lớp nền, khoảng cách hai chân, hồ sơ công khai, bảng "Người đang chơi". Cách chạy: đầu `chung.mjs`
 * (cần dev server :3010). ANH= lưu ảnh. MỘT lượt tải trang cho cả bốn nhóm (máy dùng chung chậm).
 *   chan   - bán kính mắt cá đo trên lưới hợp lý; mặc định HẸP hơn dáng đứng cũ; đứng yên thì khoảng ngang hai bàn chân = khoảng đích;
 *            kéo về 0 thì hai mắt cá không chồng (>= 2 x bán kính).
 *   noi-y  - "Không áo / quần ngoài": nữ có áo ngực + quần lót (đủ mặt), nam chỉ quần lót; mặc lại thì không còn mảnh nào.
 *   ho-so  - thẻ Cơ bản: tuổi / "Bạn là" / quê quán lưu trên thiết bị khi đóng hộp; quê có từ không phù hợp bị bỏ + báo.
 *   bang   - bảng "Người đang chơi": gần trước, đủ cột, không IP / mã thiết bị, "Bay tới" đưa người chơi tới cạnh người đó.
 */
import { ANH, chay, kiem, moi, doLai } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };
let p = null;
const trang = async () => {
  if (p) return p;
  p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO });
  p.setDefaultTimeout(240000);
  await p.waitForFunction(() => window.__nv1?.()?.rMatCa, null, { timeout: 480000 });
  return p;
};
/** Chờ nhân vật thật dựng lại sau khi đổi hồ sơ (`__nv1Doi`) + vài khung hình cho IK chân chạy. */
const doi = async (c) => {
  await p.evaluate((x) => window.__nv1Doi(x), c);
  await p.waitForFunction((x) => Object.entries(x).every(([k, v]) => window.__nv1?.()?.hoSo?.[k] === v) && window.__nv1()?.rMatCa, c, { timeout: 240000 });
  await doLai(p); await doLai(p);
  return p.evaluate(() => window.__nv1());
};

await chay({
  async chan() {
    console.log('NV1 - KHOẢNG CÁCH HAI CHÂN');
    await trang();
    let s = await doi({ khoangChan: 0.3 });
    kiem(s.rMatCa > 0.02 && s.rMatCa < 0.08, 'bán kính mắt cá đo trên lưới (2-8 cm)', s.rMatCa.toFixed(4));
    kiem(s.chanDich < s.chanDung, 'mặc định HẸP hơn dáng đứng cũ của hoạt ảnh', `${s.chanDich.toFixed(3)} < ${s.chanDung.toFixed(3)}`);
    kiem(s.ngang !== null && Math.abs(s.ngang - s.chanDich) < 0.02, 'đứng yên: khoảng ngang hai bàn chân = khoảng đích (+-2 cm)', `${s.ngang?.toFixed(3)} vs ${s.chanDich.toFixed(3)}`);
    s = await doi({ khoangChan: 0 });
    kiem(s.ngang !== null && s.ngang >= 2 * s.rMatCa - 0.005, 'kéo về 0: hai mắt cá chạm nhưng KHÔNG chồng', `${s.ngang?.toFixed(3)} >= ${(2 * s.rMatCa).toFixed(3)}`);
    if (ANH) await p.screenshot({ path: `${ANH}/nv1-chan-0.png` });
    s = await doi({ khoangChan: 1 });
    kiem(s.ngang > s.chanDung, 'kéo về 1: rộng hơn dáng cũ', `${s.ngang?.toFixed(3)}`);
    await doi({ khoangChan: 0.3 });
  },
  async 'noi-y'() {
    console.log('NV1 - NỘI Y LỚP NỀN');
    await trang();
    let s = await doi({ gioiTinh: 'nu', ao: 'khong', quan: 'khong' });
    const ten = s.noiY.map((x) => x.ten).sort().join(',');
    kiem(ten === 'noi-y-ao-nguc,noi-y-quan-lot', 'nữ bỏ áo + quần ngoài: áo ngực ngắn + quần bikini', ten);
    kiem(s.noiY.every((x) => x.hien && x.mat > 40), 'mảnh nội y hiện, đủ mặt (sinh từ lưới thân)', JSON.stringify(s.noiY));
    if (ANH) { await p.evaluate(() => window.__camThu(Math.PI)); await doLai(p); await p.screenshot({ path: `${ANH}/nv1-noi-y-nu.png` }); }
    s = await doi({ gioiTinh: 'nam', ao: 'khong', quan: 'khong' });
    kiem(s.noiY.length === 1 && s.noiY[0].ten === 'noi-y-quan-lot', 'nam: chỉ quần đùi bó', JSON.stringify(s.noiY));
    if (ANH) { await p.evaluate(() => window.__camThu(Math.PI)); await doLai(p); await p.screenshot({ path: `${ANH}/nv1-noi-y-nam.png` }); }
    s = await doi({ ao: 'theo-bo', quan: 'theo-bo' });
    kiem(s.noiY.length === 0, 'mặc lại: lớp nền không vẽ (bị che hoàn toàn)');
  },
  async 'ho-so'() {
    console.log('NV1 - HỒ SƠ CÔNG KHAI');
    await trang();
    await p.click('#mo-nhan-vat');
    await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open, null, { timeout: 120000 });
    await p.fill('#nv-tuoi', '34');
    await p.selectOption('#nv-loai-hinh', 'khach-hanh-huong');
    await p.fill('#nv-que', 'Tri Tôn, An Giang');
    await p.dispatchEvent('#nv-que', 'change');
    kiem(await p.isVisible('#nv-khoang-chan'), 'thẻ Cơ bản có thanh "Khoảng cách hai chân"');
    if (ANH) await p.screenshot({ path: `${ANH}/nv1-ho-so.png` });
    await p.click('#xong-nhan-vat');
    const hs = await p.evaluate(() => JSON.parse(localStorage.getItem('ban-do-3d.ho-so-cong-khai') ?? 'null'));
    kiem(hs?.tuoi === 34 && hs?.loai === 'khach-hanh-huong' && hs?.que === 'Tri Tôn, An Giang', 'lưu hồ sơ trên thiết bị khi bấm Xong', JSON.stringify(hs));
    await p.waitForFunction(() => !document.querySelector('#tao-nhan-vat').open && !window.__chuyen().dang, null, { timeout: 120000 });
    await p.click('#mo-nhan-vat');
    await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open, null, { timeout: 120000 });
    kiem((await p.inputValue('#nv-tuoi')) === '34', 'mở lại hộp: ô tuổi đọc lại từ thiết bị');
    await p.fill('#nv-que', 'Xã vcl');
    await p.dispatchEvent('#nv-que', 'change');
    kiem((await p.textContent('#nv-bao')).includes('Quê quán'), 'quê có từ không phù hợp: báo + không lưu');
    await p.fill('#nv-que', 'Tri Tôn, An Giang');
    await p.click('#xong-nhan-vat');
    await p.waitForFunction(() => !document.querySelector('#tao-nhan-vat').open && !window.__chuyen().dang, null, { timeout: 120000 });
  },
  async bang() {
    console.log('NV1 - BẢNG "NGƯỜI ĐANG CHƠI"');
    await trang();
    const goc = await p.evaluate(() => window.__nv1().viTri);
    await p.evaluate((g) => {
      window.__nv1Them({ id: 701, ten: 'Lan', hinh: { gioiTinh: 'nu' }, x: g.x + 60, z: g.z + 80, hs: { tuoi: 20, loai: 'hoc-sinh-sinh-vien', que: 'Long Xuyên' } });
      window.__nv1Them({ id: 702, ten: 'Bình', hinh: { gioiTinh: 'nam' }, x: g.x + 6, z: g.z + 8 });
    }, goc);
    await p.click('#mo-nguoi-dang-choi');
    await p.waitForFunction(() => document.querySelector('#nguoi-dang-choi').open, null, { timeout: 60000 });
    const r = await p.evaluate(() => ({
      dong: [...document.querySelectorAll('#ndc-bang tbody tr')].map((tr) => [...tr.cells].map((c) => c.textContent.trim())),
      cot: [...document.querySelectorAll('#ndc-bang thead th')].map((c) => c.textContent.trim()),
      chu: document.querySelector('#nguoi-dang-choi').textContent,
      tran: (() => { const h = document.querySelector('#nguoi-dang-choi').getBoundingClientRect(); return h.right <= innerWidth + 1 && h.bottom <= innerHeight + 1; })(),
    }));
    kiem(r.dong.length === 2 && r.dong[0][0] === 'Bình' && r.dong[1][0] === 'Lan', 'người gần lên trước', JSON.stringify(r.dong));
    kiem(r.dong[1].slice(1, 6).join('|') === 'Nữ|20|Học sinh - sinh viên|Long Xuyên|100 m', 'đủ cột: giới tính, tuổi, loại hình, quê, khoảng cách', r.dong[1].join('|'));
    kiem(!/\bIP\b.*\d|#[0-9A-Z]{4}-[0-9A-Z]{4}/.test(r.chu.replace('không có IP, mã thiết bị', '')), 'không hiện IP / mã thiết bị');
    kiem(r.tran, 'hộp không tràn khỏi màn');
    if (ANH) await p.screenshot({ path: `${ANH}/nv1-bang.png` });
    await p.click('#ndc-bang button[data-id="701"]');
    await p.waitForFunction(() => !document.querySelector('#nguoi-dang-choi').open, null, { timeout: 60000 });
    await doLai(p);
    const sau = await p.evaluate(() => window.__nv1().viTri);
    const xa = Math.hypot(sau.x - (goc.x + 60), sau.z - (goc.z + 80));
    kiem(xa < 8, '"Bay tới": người chơi tới cạnh Lan (< 8 m)', `${xa.toFixed(1)} m`);
  },
});
