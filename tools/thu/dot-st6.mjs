/**
 * ST6 (13/11/2026) - NPC STUDIO (NPC, câu hỏi, văn bản luật, duyệt, World Editor). Cách chạy: đầu `chung.mjs` (cần dev server). API
 * studio GIẢ LẬP (logic máy chủ + D1 + ba luật cứng đã kiểm ở vitest `st6-npc.test.ts` trên SQLite thật).
 *   goi       - Worker api đóng gói được (`wrangler deploy --dry-run`): lõi NPC (+ hồ sơ nhân vật) không kéo DOM vào Worker
 *   npc       - /noi-dung/npc: bảng (chưa đặt vị trí, đang chạy, lỗi cây), form: tạo hình, trình soạn cây (thêm nút qua lựa chọn,
 *               kiểm mồ côi / trỏ hỏng ngay khi gõ, câu hỏi theo nút), "Chơi thử NPC" mở hộp hội thoại của trò chơi -> POST đúng thân
 *   cau-hoi   - /noi-dung/cau-hoi: form bỏ lựa chọn trống + dời đáp án, gắn luật; nhập CSV -> POST {csv}
 *   cho-duyet - /noi-dung/cho-duyet: hàng chờ + nút đúng vai; "Trả lại" bắt buộc lý do; Duyệt -> POST {hanhDong, ghiChu}; xuất bản lại gói
 *   we        - World Editor `/studio?npc=<mã chưa đặt>`: ghim tím NPC đã đặt, lời nhắc đặt, bấm bản đồ -> PUT vi-tri; chọn ghim NPC ->
 *               bảng xoay + Chơi thử
 */
import { spawnSync } from 'node:child_process';
import { chay, kiem, moi } from './chung.mjs';

const tra = (r, data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status < 400 ? { status: 'success', data } : data) });
const HS = { v: 2, gioiTinh: 'nam', dang: 'vua', cao: 1.68, da: 1, toc: 'ngan', mauToc: 0, trangPhuc: 'du-khach', mauAo: 0, mu: 'khong', che: 'khong', ao: 'theo-bo', quan: 'theo-bo', giay: 'theo-bo', hoaVanAo: 'tron', hoaVanQuan: 'tron', mauQuan: 7, mauGiay: 7, bieuCam: 'binh-thuong', mat: {} };
const LS = (hanhDong) => [{ luc: '2026-11-13', nguoi: 'bt@vd.vn', hanhDong }];
const HANG = (id, noiDung, them = {}) => ({ id, noiDung, trangThai: 'soan', phienBan: 1, nguoiSoan: 'bt@vd.vn', nguoiDuyet: null, nguoiThamDinh: null, lichSu: LS('tao'), banXuatBan: null, phienBanXuatBan: null, hanhDong: [], ...them });
const NPC_A = { ten: 'Chú Tư', vai: 'huong-dan-vien', x: 0, z: 0, huong: 0, hoSo: HS, luatIds: [], thoai: [
  { id: 'chao', chu: 'Chào con, lên núi hả?', tiep: [{ nhan: 'Dạ, đố vui đi chú', den: 'do' }, { nhan: 'Thôi ạ', den: 'bye' }] },
  { id: 'do', chu: 'Trả lời câu này nhé.', tiep: [], cauHoiIds: ['c1'] }, { id: 'bye', chu: 'Đi đường cẩn thận!', tiep: [] }] };
const NPC_B = { ten: 'Cô Ba', vai: 'nguoi-dan', x: null, z: null, huong: 0, hoSo: HS, luatIds: [], thoai: [{ id: 'chao', chu: 'Mua nhang không con?', tiep: [] }] };
const CAU = { id: 'c1', chuDe: 'ttatgt', doKho: 2, cauHoi: 'Đi xe máy phải làm gì?', luaChon: ['Đội mũ bảo hiểm', 'Chạy thật nhanh'], dapAn: 0, giaiThich: 'Mũ bảo hiểm bắt buộc.', luatIds: ['nd168'] };
const LUAT = { id: 'nd168', soHieu: '168/2024/NĐ-CP', ten: 'Nghị định 168', dieuKhoan: 'Điều 7', trich: 'Phạt tiền...', hieuLucTu: '2025-01-01', hieuLucDen: null, nguon: 'https://vbpl.vn/x' };
const DU = (vai) => ({
  homNay: '2026-11-13', toi: { email: 'qt@vd.vn', vaiTro: vai, sua: vai.some((v) => v === 'quan-tri' || v === 'bien-tap'), suaLuat: vai.some((v) => v === 'quan-tri' || v === 'tham-dinh'), xuatBan: vai.some((v) => v === 'quan-tri' || v === 'xuat-ban') },
  luat: [LUAT],
  cauHoi: [HANG('c1', CAU, { trangThai: 'cho-tham-dinh', nguoiDuyet: 'bt2@vd.vn', lichSu: LS('duyet'), hanhDong: vai.includes('tham-dinh') ? ['tham-dinh', 'tra-lai'] : [] })],
  npc: [HANG('npc-aaaaaaaaaaaa', NPC_A, { trangThai: 'xuat-ban', banXuatBan: NPC_A, phienBanXuatBan: 1, hanhDong: vai.includes('quan-tri') ? ['go'] : [] }),
    HANG('npc-bbbbbbbbbbbb', NPC_B, { trangThai: 'cho-duyet', lichSu: LS('gui'), hanhDong: ['duyet', 'tra-lai'] })],
  goi: { bam: 'b1', luc: '2026-11-12 03:00:00', nguoi: 'xb@vd.vn' },
});
const XEM = { hienTai: { bam: 'b1', luc: '2026-11-12 03:00:00', nguoi: 'xb@vd.vn' }, dem: { cauHoi: 0, npc: 1, luat: 0 }, so: { cauHoi: { them: 0, bo: 0, doi: 0 }, npc: { them: 0, bo: 0, doi: 1 }, luat: { them: 0, bo: 0, doi: 0 } }, canhBao: [] };

const moQt = async (duong, vaiTro = ['quan-tri'], truoc = null) => {
  const gui = [];
  const p = await moi(duong, {
    choGame: false, khung: { width: 1360, height: 900 }, kho: {}, truoc,
    tuyen: [[/\/api\/studio\//, (r) => {
      const u = new URL(r.request().url());
      const pp = decodeURIComponent(u.pathname.slice('/api/studio/'.length));
      const m = r.request().method();
      if (m !== 'GET') gui.push({ pp, m, than: JSON.parse(r.request().postData() || '{}') });
      if (pp === 'toi') return tra(r, { email: 'qt@vd.vn', vaiTro, chuSoHuu: vaiTro.includes('quan-tri'), phamVi: null, csrf: 'MA-1' });
      if (pp === 'noi-dung' && m === 'GET') return tra(r, DU(vaiTro));
      if (pp === 'noi-dung/xuat-ban' && m === 'GET') return tra(r, XEM);
      if (pp.endsWith('/vi-tri')) return tra(r, { dangChay: false });
      if (pp === 'noi-dung/cau-hoi/nhap-csv') return tra(r, { them: 1, sua: 0, loi: [{ dong: 3, loi: 'thiếu giải thích' }] });
      if (pp.endsWith('/hanh-dong')) return tra(r, { id: 'x', trangThai: 'da-duyet', phienBan: 1, goi: null });
      if (pp === 'dia-danh' || pp === 'don-vi' || pp === 'hien-dien') return tra(r, []);
      if (m !== 'GET') return tra(r, { id: 'npc-cccccccccccc' }, m === 'POST' ? 201 : 200);
      return tra(r, { status: 'error', message: 'không có' }, 404);
    }]],
  });
  return { p, gui };
};

await chay({
  async goi() {
    console.log('WORKER ĐÓNG GÓI (wrangler deploy --dry-run)');
    const r = spawnSync('npx', ['wrangler', 'deploy', '--dry-run', '--outdir', '/tmp/st6-dry'], { cwd: 'workers/api', encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
    kiem(r.status === 0, 'Worker api đóng gói được', r.status === 0 ? '' : (r.stderr || r.stdout).slice(-600));
  },

  async npc() {
    console.log('NPC - /noi-dung/npc');
    const { p, gui } = await moQt('/noi-dung/npc');
    await p.waitForSelector('td:has-text("Cô Ba")', { timeout: 120000 }).catch(() => null);
    const dong = (t) => p.locator(`tr:has-text("${t}")`);
    kiem((await dong('Cô Ba').textContent()).includes('Chưa đặt') && await dong('Cô Ba').locator('a:has-text("Đặt trong World Editor")').getAttribute('href') === '/studio?npc=npc-bbbbbbbbbbbb', 'NPC chưa đặt: nhãn + liên kết World Editor ?npc=');
    kiem((await dong('Chú Tư').textContent()).includes('Đã xuất bản') && (await dong('Chú Tư').textContent()).includes('3 nút'), 'NPC đang chạy: trạng thái + số nút');
    kiem(await p.locator('a[href="/noi-dung/cau-hoi"]').count() === 1 && await p.locator('a[href="/noi-dung/cho-duyet"]').count() === 1, 'thẻ con Câu hỏi / Chờ duyệt');
    // Chơi thử từ bảng: hộp hội thoại của trò chơi, đi nhánh câu hỏi, trả lời đúng.
    await dong('Chú Tư').locator('button:has-text("Chơi thử")').click();
    await p.waitForSelector('#choi-thu-npc[open]', { timeout: 60000 }).catch(() => null);
    kiem((await p.textContent('#choi-thu-npc .ht-than')).includes('lên núi hả'), 'chơi thử: lời chào gốc');
    await p.click('#choi-thu-npc button:has-text("Dạ, đố vui")');
    await p.click('#choi-thu-npc button:has-text("Trả lời câu hỏi")');
    await p.click('#choi-thu-npc button:has-text("Đội mũ bảo hiểm")');
    kiem((await p.textContent('#choi-thu-npc .ht-than')).includes('Chính xác'), 'chơi thử: chấm đúng bằng answerHash');
    await p.click('#choi-thu-npc button:has-text("Đóng")');
    // Form NPC mới.
    await p.click('button:has-text("Thêm NPC")');
    const hop = p.locator('#hop');
    await hop.locator('#nd-ten').fill('Anh Năm');
    await hop.locator('#nd-vai').selectOption('cskv');
    await hop.locator('#nd-chu-chao').fill('Chào bạn, cần giúp gì không?');
    kiem((await hop.locator('#nd-kiem').textContent()).includes('hợp lệ'), 'cây một nút: hợp lệ');
    await hop.locator('#nd-nut-chao button:has-text("Thêm lựa chọn -> nút mới")').click();
    kiem((await hop.locator('#nd-kiem').textContent()).includes('chưa có lời thoại'), 'nút mới chưa có lời: báo lỗi ngay');
    await hop.locator('#nd-lc-chao-0').fill('Hỏi đường');
    await hop.locator('#nd-chu-n2').fill('Đi thẳng là tới chùa.');
    await hop.locator('#nd-nut-n2 label:has-text("c1")').locator('input').check();
    kiem((await hop.locator('#nd-nut-n2 > legend').textContent()).includes('Câu hỏi') && (await hop.locator('#nd-kiem').textContent()).includes('hợp lệ'), 'nút có câu hỏi: loại "Câu hỏi", cây hợp lệ');
    await hop.locator('button:has-text("Thêm nút rời")').click();
    kiem((await hop.locator('#nd-kiem').textContent()).includes('mồ côi'), 'nút rời: báo mồ côi');
    await hop.locator('#nd-nut-n3 button:has-text("Xóa nút")').click();
    await hop.locator('button:has-text("Ngẫu nhiên")').click();
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'noi-dung/npc' && g.m === 'POST');
    const t = post?.than;
    kiem(t && t.ten === 'Anh Năm' && t.vai === 'cskv' && t.x === null && t.hoSo?.v === 2 && t.thoai.length === 2, 'POST NPC: tên, vai, chưa vị trí, hồ sơ v2, 2 nút', JSON.stringify(t ?? {}).slice(0, 300));
    kiem(t && t.thoai[0].tiep[0].den === 'n2' && t.thoai[1].cauHoiIds?.[0] === 'c1', 'cây: lựa chọn trỏ nút mới, câu hỏi gắn nút');
    await p.context().close();
  },

  async 'cau-hoi'() {
    console.log('CÂU HỎI - /noi-dung/cau-hoi');
    const { p, gui } = await moQt('/noi-dung/cau-hoi');
    await p.waitForSelector('td:has-text("Đi xe máy")', { timeout: 120000 }).catch(() => null);
    kiem((await p.locator('tr:has-text("Đi xe máy")').textContent()).includes('Chú Tư') && (await p.locator('tr:has-text("Đi xe máy")').textContent()).includes('Chờ thẩm định'), 'bảng: NPC dùng + trạng thái');
    await p.click('button:has-text("Thêm câu hỏi")');
    const hop = p.locator('#hop');
    await hop.locator('#nd-ma-cau').fill('c9');
    await hop.locator('#nd-cau').fill('Gọi số nào khi cần công an?');
    await hop.locator('#nd-lc-0').fill('113');
    await hop.locator('#nd-lc-2').fill('115');
    await hop.locator('#nd-lc-3').fill('114');
    await hop.locator('#nd-dap-an').selectOption('0');
    await hop.locator('textarea').nth(1).fill('113 là số khẩn cấp công an.');
    await hop.locator('label:has-text("168/2024")').locator('input').check();
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    const post = gui.find((g) => g.pp === 'noi-dung/cau-hoi' && g.m === 'POST')?.than;
    kiem(post && post.id === 'c9' && JSON.stringify(post.luaChon) === JSON.stringify(['113', '115', '114']) && post.dapAn === 0 && post.luatIds[0] === 'nd168', 'POST câu hỏi: bỏ lựa chọn trống, gắn luật', JSON.stringify(post ?? {}));
    await p.click('button:has-text("Nhập CSV")');
    await hop.locator('#nd-csv').fill('ma,chu_de,do_kho,cau_hoi,a,b,c,d,dap_an,giai_thich,luat\nc5,antt,1,Câu hỏi thử?,A1,B1,,,A,Giải thích dài,');
    await p.click('#hop-luu');
    await p.waitForTimeout(500);
    kiem(gui.some((g) => g.pp === 'noi-dung/cau-hoi/nhap-csv' && g.than.csv.includes('c5')), 'nhập CSV -> POST {csv}');
    kiem((await p.textContent('body')).includes('dòng 3'), 'báo dòng lỗi CSV');
    await p.context().close();
  },

  async 'cho-duyet'() {
    console.log('CHỜ DUYỆT - /noi-dung/cho-duyet');
    const { p, gui } = await moQt('/noi-dung/cho-duyet', ['bien-tap', 'tham-dinh']);
    await p.waitForSelector('td:has-text("Cô Ba")', { timeout: 120000 }).catch(() => null);
    kiem(await p.locator('tr:has-text("Đi xe máy") button:has-text("Thẩm định đạt")').count() === 1, 'thẩm định viên thấy nút Thẩm định');
    await p.locator('tr:has-text("Cô Ba") button:has-text("Trả lại")').click();
    await p.click('#hop-luu');
    kiem((await p.textContent('#hop-loi')).includes('lý do'), 'Trả lại không lý do -> chặn');
    await p.fill('#nd-ghi-chu', 'Thiếu câu hỏi');
    await p.click('#hop-luu');
    await p.waitForTimeout(400);
    const tl = gui.find((g) => g.pp === 'noi-dung/npc/npc-bbbbbbbbbbbb/hanh-dong');
    kiem(tl && tl.than.hanhDong === 'tra-lai' && tl.than.ghiChu === 'Thiếu câu hỏi', 'POST trả lại {hanhDong, ghiChu}', JSON.stringify(tl?.than ?? {}));
    kiem((await p.textContent('body')).includes('Cần vai Quản trị / Xuất bản'), 'không vai xuất bản: không nút xuất bản lại gói');
    await p.context().close();
    const qt = await moQt('/noi-dung/cho-duyet');
    await qt.p.waitForSelector('button:has-text("Xuất bản lại gói")', { timeout: 120000 }).catch(() => null);
    await qt.p.click('button:has-text("Xuất bản lại gói")');
    await qt.p.click('#hop-luu');
    await qt.p.waitForTimeout(400);
    kiem(qt.gui.some((g) => g.pp === 'noi-dung/xuat-ban' && g.m === 'POST'), 'quản trị: xuất bản lại gói -> POST');
    await qt.p.context().close();
  },

  async we() {
    console.log('WORLD EDITOR - /studio?npc=');
    // Ghi mọi dòng trạng thái (máy chậm: dòng tự xóa sau 6 giây / bị dòng sau ghi đè trước khi bài thử kịp đọc).
    const ghiTt = () => { window.__tt = []; new MutationObserver(() => { const t = document.querySelector('#trang-thai')?.textContent; if (t) window.__tt.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); };
    const { p, gui } = await moQt('/studio.html?npc=npc-bbbbbbbbbbbb', ['bien-tap'], ghiTt);
    await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
    const nhac = await p.waitForFunction(() => window.__tt.some((t) => t.includes('ĐẶT NPC "Cô Ba"')), null, { timeout: 120000 }).then(() => true).catch(async () => { console.log((await p.evaluate(() => window.__tt)).join(' | ')); return false; });
    const ghim = await p.evaluate(() => Object.keys(window.__studio.gan().ghim));
    kiem(ghim.includes('npc:npc-aaaaaaaaaaaa') && !ghim.includes('npc:npc-bbbbbbbbbbbb'), 'ghim NPC đã đặt (chưa đặt thì không)', ghim.filter((k) => k.startsWith('npc')).join(','));
    kiem(nhac, 'lời nhắc đặt NPC chưa có vị trí');
    const k = await p.locator('#khung canvas').first().boundingBox().catch(() => null) ?? await p.locator('canvas').first().boundingBox();
    await p.mouse.click(k.x + k.width / 2, k.y + k.height / 2);
    await p.waitForFunction(() => document.querySelector('#trang-thai')?.textContent?.includes('Đã lưu'), null, { timeout: 60000 }).catch(() => null);
    const vt = gui.find((g) => g.pp === 'noi-dung/npc/npc-bbbbbbbbbbbb/vi-tri');
    kiem(vt && Number.isFinite(vt.than.x) && Number.isFinite(vt.than.z) && vt.than.huong === 0, 'bấm bản đồ -> PUT vi-tri', JSON.stringify(vt?.than ?? {}));
    await p.evaluate(() => window.__studio.datChon({ kieu: 'npc', id: 'npc-aaaaaaaaaaaa' }));
    await p.waitForSelector('#bang-trai button:has-text("Xoay +15°")', { timeout: 60000 }).catch(() => null);
    await p.click('#bang-trai button:has-text("Xoay +15°")');
    await p.waitForTimeout(800);
    const xo = gui.filter((g) => g.pp === 'noi-dung/npc/npc-aaaaaaaaaaaa/vi-tri').pop();
    kiem(xo && Math.abs(xo.than.huong - Math.PI / 12) < 1e-3 && xo.than.x === 0, 'xoay +15 độ giữ vị trí', JSON.stringify(xo?.than ?? {}));
    await p.click('#bang-trai button:has-text("Chơi thử NPC")');
    await p.waitForSelector('#choi-thu-npc[open]', { timeout: 60000 }).catch(() => null);
    kiem(await p.locator('#choi-thu-npc[open]').count() === 1, 'World Editor: Chơi thử NPC mở hộp hội thoại');
    await p.context().close();
  },
});
