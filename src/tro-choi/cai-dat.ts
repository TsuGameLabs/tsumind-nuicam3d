/** DỊCH CHUYỂN NHANH, hộp CÀI ĐẶT (mức đồ họa, âm thanh, ngôn ngữ), hướng dẫn, chia sẻ vị trí, GIỜ TRONG NGÀY. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { NHAN_LOAI } from '../loi/poi';
import { KHOA_TEN_TREN_KHONG, NHAN_MUC, hopLe, tamNhanTrenKhong, type LuaChon } from '../loi/chat-luong';
import { taoAmThanh2 } from '../am-thanh/mo-rong';
import { luuCheDoGio, type CheDoGio } from '../loi/thoi-gian';
import { sangLonLat } from '../loi/toa-do';
import { ganTheTab } from '../giao-dien/the-tab';
import { taoLienKet } from '../loi/chia-se';
import { KHOA_DA_GHE, KHOA_YEU_THICH, danhHieu, docTap, doiYeuThich, locDiaDanh, xoaTatCa } from '../loi/so-tay';
import { boThamSoNgonNgu, luuNgonNgu, t, type NgonNgu } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';
declare const __PHIEN_BAN__: string;

export const khoiCaiDat = (nc: NguCanh) => {
  const { gioEp, kho, hoi, luuLuaChon, nhungChoi, mt, poi, boTuDong, apMuc, amThanh, kiosk, choDung, macDinh, vl, KHOA_TU_XOAY, doiCo, moHop, hud, hop, ds, oTim, dongDaGhe, bao, denNoi, ghiViTri } = nc;
  const veDs = () => {
    const daGhe = docTap(kho, KHOA_DA_GHE);
    const yeuThich = docTap(kho, KHOA_YEU_THICH);
    const soGhe = poi.filter((p) => daGhe.has(p.ma)).length;
    dongDaGhe.textContent = `${t('Đã ghé')} ${soGhe} / ${poi.length} · ${t(danhHieu(soGhe, poi.length))}`;
    ds.replaceChildren();
    for (const p of locDiaDanh(poi, oTim.value, yeuThich, (q) => t(NHAN_LOAI[q.loai]))) {
      const nut = document.createElement('button');
      nut.type = 'button';
      nut.textContent = `${daGhe.has(p.ma) ? '✓ ' : ''}${p.ten} · ${t(NHAN_LOAI[p.loai])} · ${Math.round(p.cao)} m`;
      nut.addEventListener('click', () => {
        // Đặt xuống cách cột mốc vài mét về phía đông để không đứng trong cột.
        const cho = choDung(p);
        denNoi(cho.x, cho.z);
        hop.close();
      });
      const sao = document.createElement('button');
      sao.type = 'button';
      sao.className = 'sao';
      sao.textContent = '★';
      sao.setAttribute('aria-label', `${t('Yêu thích')}: ${p.ten}`);
      sao.setAttribute('aria-pressed', String(yeuThich.has(p.ma)));
      sao.addEventListener('click', () => { doiYeuThich(kho, p.ma); veDs(); });
      const li = document.createElement('li');
      li.append(nut, sao);
      ds.append(li);
    }
  };
  oTim.addEventListener('input', veDs);
  const moDs = () => { if (poi.length === 0) return; oTim.value = ''; veDs(); moHop(hop); };
  hoi('#mo-dich-chuyen').hidden = poi.length === 0;
  hoi('#mo-dich-chuyen').addEventListener('click', moDs);
  hoi('#dong-dich-chuyen').addEventListener('click', () => hop.close());

  // Cài đặt: mức đồ họa.
  const hopCaiDat = hoi<HTMLDialogElement>('#cai-dat');
  // Cài đặt chia THẺ dọc (đợt 4, Phase A1). Đổi thẻ thì cuộn hộp về đầu - bảng mới có thể ngắn hơn chỗ đang cuộn.
  ganTheTab(hoi('.cd-the'), () => { hopCaiDat.scrollTop = 0; });
  const chonMuc = hoi<HTMLSelectElement>('#chon-muc');
  const ghiChuMuc = hoi('#muc-dang-dung');
  for (const k of Object.keys(NHAN_MUC) as LuaChon[]) chonMuc.add(new Option(t(NHAN_MUC[k]), k));
  const capNhatGhiChu = () => { ghiChuMuc.textContent = nc.luaChon === 'tu-dong' ? `${t('Đang dùng mức:')} ${t(NHAN_MUC[nc.muc])}` : ''; };
  chonMuc.value = nc.luaChon;
  capNhatGhiChu();
  nc.chonMucUi = () => { chonMuc.value = nc.luaChon; capNhatGhiChu(); doiCo(); };
  chonMuc.addEventListener('change', () => {
    nc.luaChon = hopLe(chonMuc.value) ? chonMuc.value : 'tu-dong';
    luuLuaChon(nc.luaChon);
    if (nc.luaChon === 'tu-dong') { const tt = boTuDong.trangThai(); apMuc(tt.muc, tt.heSo); } else apMuc(nc.luaChon);
    doiCo();
    capNhatGhiChu();
  });
  hoi<HTMLInputElement>('#am-thanh').addEventListener('change', (e) => { const co = (e.target as HTMLInputElement).checked; amThanh.bat(co); amThanh2.bat(co); });
  // Âm thanh đợt 3 (Phase 14): nguồn theo vị trí ở chợ và chùa; hai thanh âm lượng; nhạc nền.
  const amThanh2 = taoAmThanh2();
  const oNhac = hoi<HTMLInputElement>('#nhac-nen');
  const datAmLuong = () => amThanh2.amLuong(Number(hoi<HTMLInputElement>('#am-hieu-ung').value), Number(hoi<HTMLInputElement>('#am-nhac').value));
  for (const id of ['#am-hieu-ung', '#am-nhac']) hoi(id).addEventListener('input', datAmLuong);
  hoi('#mo-cai-dat').addEventListener('click', () => moHop(hopCaiDat));
  hoi('#dong-cai-dat').addEventListener('click', () => hopCaiDat.close());
  const oSoDo = hoi<HTMLInputElement>('#hien-so-do');
  oSoDo.addEventListener('change', () => { hud.hidden = !oSoDo.checked; });
  // Đợt 9 Q1 (Z18): công tắc tên địa danh trên không (mặc định bật; đồ họa Thấp tự tắt - `tamNhanTrenKhong`).
  const oTenTrenKhong = hoi<HTMLInputElement>('#ten-tren-khong');
  oTenTrenKhong.checked = nc.tenTrenKhong;
  oTenTrenKhong.addEventListener('change', () => {
    nc.tenTrenKhong = oTenTrenKhong.checked;
    try { kho?.setItem(KHOA_TEN_TREN_KHONG, nc.tenTrenKhong ? '1' : '0'); } catch { /* riêng tư */ }
  });
  const oTuXoay = hoi<HTMLInputElement>('#tu-xoay');
  oTuXoay.checked = nc.tuXoay;
  oTuXoay.addEventListener('change', () => {
    nc.tuXoay = oTuXoay.checked;
    try { kho?.setItem(KHOA_TU_XOAY, nc.tuXoay ? '1' : '0'); } catch { /* riêng tư: bỏ qua */ }
    // Hộp Cài đặt đang mở theo kiểu của hướng cũ: đóng trước khi đổi hướng.
    hopCaiDat.close();
    doiCo();
  });
  const chonNgonNgu = hoi<HTMLSelectElement>('#ngon-ngu');
  chonNgonNgu.value = document.documentElement.lang === 'en' ? 'en' : 'vi';
  // Đổi ngôn ngữ = lưu rồi nạp lại trang: mọi nhãn (kể cả các ô chọn dựng bằng mã) được dựng lại đúng một đường.
  // ⚠️ KHÔNG `location.reload()`: vào bằng liên kết `?lang=en` thì tham số trên URL thắng lựa chọn vừa lưu và trang nạp lại vẫn
  // ngôn ngữ cũ (lỗi 13/10/2026). Mở lại chính trang này với `lang=` đã gỡ, các tham số khác giữ nguyên.
  chonNgonNgu.addEventListener('change', () => {
    luuNgonNgu(kho, chonNgonNgu.value as NgonNgu);
    ghiViTri();
    window.location.replace(`${window.location.pathname}${boThamSoNgonNgu(window.location.search)}`);
  });
  // Hướng dẫn nhanh: tự mở ở lần đầu vào, mở lại được từ Cài đặt hoặc phím H.
  const hopHd = hoi<HTMLDialogElement>('#huong-dan');
  hoi('#mo-huong-dan').addEventListener('click', () => { hopCaiDat.close(); moHop(hopHd); });
  hoi('#dong-huong-dan').addEventListener('click', () => hopHd.close());
  const chepLienKet = (x: number, z: number) => {
    const lk = taoLienKet(window.location.origin, x, z);
    // Không có quyền bảng tạm (trang không an toàn / trình duyệt chặn) thì hiện liên kết để người dùng tự chép.
    (navigator.clipboard?.writeText(lk) ?? Promise.reject(new Error('khong co bang tam')))
      .then(() => bao(t('Đã chép liên kết vị trí.')))
      .catch(() => window.prompt(t('Liên kết tới vị trí này:'), lk));
  };
  // Kế hoạch G1: dòng 2 của nhãn bản thử = số phiên bản; giữ lâu (cảm ứng) hoặc bấm phải (chuột) = chép chuỗi phiên bản.
  {
    const nhan = hoi('#nhan-thu');
    hoi('#nhan-ban').textContent = __PHIEN_BAN__;
    const chep = () => { void navigator.clipboard?.writeText(__PHIEN_BAN__).then(() => bao(t('Đã chép số phiên bản.'))).catch(() => undefined); };
    let henGiu = 0;
    nhan.addEventListener('contextmenu', (e) => { e.preventDefault(); chep(); });
    nhan.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') henGiu = window.setTimeout(chep, 600); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) nhan.addEventListener(ev, () => window.clearTimeout(henGiu));
  }
  hoi('#chep-vi-tri').addEventListener('click', () => { const q = vl.viTri(); hopCaiDat.close(); chepLienKet(q.x, q.z); });
  // Bấm vào tọa độ dưới bản đồ nhỏ: chép "vĩ độ, kinh độ" (dán thẳng vào Google Maps / ô Đi tới tọa độ) kèm tọa độ cảnh.
  hoi('#toa-do').addEventListener('click', () => {
    const q = vl.viTri();
    const [kd, vd] = sangLonLat(q.x, q.z, mt.gocUtm);
    const chu = `${vd.toFixed(5)}, ${kd.toFixed(5)} (x ${Math.round(q.x)}, z ${Math.round(q.z)})`;
    (navigator.clipboard?.writeText(chu) ?? Promise.reject(new Error('khong co bang tam')))
      .then(() => bao(t('Đã chép tọa độ.')))
      .catch(() => window.prompt(t('Tọa độ chỗ bạn đứng:'), chu));
  });
  // Thoát kẹt (mục 7.2): về điểm MẶC ĐỊNH (trụ sở UBND / cổng khu du lịch) - không về điểm vào, vì điểm vào có thể chính là chỗ
  // đang kẹt mà thiết bị đã ghi nhớ.
  hoi('#thoat-ket').addEventListener('click', () => { denNoi(macDinh.x, macDinh.z); hopCaiDat.close(); });
  hoi('#xoa-du-lieu').addEventListener('click', () => {
    if (!window.confirm(t('Xóa nhân vật, cài đặt, vị trí và sổ tay địa danh đã lưu trên thiết bị này?'))) return;
    nc.daXoa = true;
    xoaTatCa(kho);
    window.location.reload();
  });

  // ---- Giờ trong ngày: tự chạy (một ngày trong game = 24 phút thật) hoặc cố định bằng thanh trượt.
  // Đợt 2 ngày 13/10/2026: mặc định THEO GIỜ THIẾT BỊ; kéo thanh = giờ đứng ở chỗ đã kéo; hai ô tích loại trừ nhau. `?gio=` ép giờ.
  // Chơi nhúng: BAN NGÀY cố định (ưu tiên nhìn địa hình - người dùng chốt).
  const oGio = hoi<HTMLInputElement>('#gio');
  const oTuChay = hoi<HTMLInputElement>('#gio-tu-chay');
  const oGioThietBi = hoi<HTMLInputElement>('#gio-thiet-bi');
  const oGioCoDinh = hoi<HTMLInputElement>('#gio-co-dinh');
  const nhanGio = hoi('#gio-nhan');
  const datCheDoGio = (c: CheDoGio, luu = true) => {
    nc.cheDoGio = c;
    oTuChay.checked = c === 'tu-troi';
    oGioThietBi.checked = c === 'thiet-bi';
    oGioCoDinh.checked = c === 'co-dinh';
    if (luu && !kiosk && !nhungChoi) luuCheDoGio(kho, c);
  };
  datCheDoGio(nc.cheDoGio, false);
  oGio.value = nc.gio.toFixed(2);
  oGio.addEventListener('input', () => { nc.gio = Number(oGio.value); datCheDoGio('co-dinh'); });
  // Ba nút radio cùng nhóm (đợt 3 ngày 14/10/2026 thay hai ô tích): chọn một nút là bỏ hai nút kia.
  for (const r of [oTuChay, oGioThietBi, oGioCoDinh]) r.addEventListener('change', () => { if (r.checked) datCheDoGio(r.value as CheDoGio); });
  return { moDs, hopCaiDat, capNhatGhiChu, amThanh2, oNhac, datAmLuong, hopHd, chepLienKet, oGio, nhanGio };
};
