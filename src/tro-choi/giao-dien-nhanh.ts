/** NÚT CẢM ỨNG (A2: bố trí, nút theo ngữ cảnh), ẩn giao diện, thời tiết, tham quan tự động, đèn / giữ tốc, kiosk. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { datNutBieuTuong } from '../giao-dien/bieu-tuong';
import { taoTour, xepTuyen } from '../loi/tour';
import { NHAN_THOI_TIET, type ThoiTiet } from '../the-gioi/thoi-tiet';
import { taoMenu } from '../giao-dien/menu';
import { batGiuToc, doiGiuToc, kmh as sangKmh, tocDinh, tranTheoBien } from '../loi/toc-do';
import { NHAN_DEN, type CheDoDen } from '../loi/goi-xe';
import { GIAY_PASSING, batTatDen, doiCosPha } from '../loi/trang-thai-dieu-khien';
import { ganBoTriNut } from '../giao-dien/chinh-nut';
import { CAC_NUT, NHAN_VIEC, huongMan, nutNguCanh, type MaNut, type ViecNut } from '../loi/bo-tri-nut';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiGiaoDienNhanh = (nc: NguCanh) => {
  const { kho, hoi, poi, khung, thoiTiet, thamSo, kiosk, vl, vung, moHop, bao, hopCaiDat, menuXe, roiBay, menuCheDo, chonKieuLai, nutChay, nutNhay } = nc;
  // ---- ĐỢT 4 Phase A2: bố trí nút cảm ứng (kéo đổi chỗ / cỡ / độ mờ), làm gọn giao diện, nút theo ngữ cảnh.
  const boTri = ganBoTriNut(vung, kho, t, () => vung.classList.contains('xoay'));
  new ResizeObserver(() => boTri.apDung()).observe(vung);
  // Hình minh họa trong thẻ "Nút cảm ứng": màn hình + vị trí từng nút theo bố trí đã lưu (nút chưa chỉnh vẽ ở chỗ mặc định).
  const MAC_DINH_NUT: Record<'ngang' | 'doc', Record<MaNut, [number, number, number]>> = {
    ngang: { can: [0.1, 0.78, 15], chay: [0.93, 0.62, 9], nhay: [0.93, 0.86, 9], coi: [0.85, 0.86, 7], 'lai-trai': [0.15, 0.8, 14], 'lai-phai': [0.86, 0.8, 12] },
    doc: { can: [0.22, 0.88, 17], chay: [0.85, 0.8, 10], nhay: [0.85, 0.92, 10], coi: [0.66, 0.92, 8], 'lai-trai': [0.27, 0.9, 16], 'lai-phai': [0.75, 0.9, 13] },
  };
  const veMinhHoa = () => {
    nc.veMinhHoaTre = veMinhHoa;
    const svg = hoi('#minh-hoa-nut');
    const h = huongMan(vung.offsetWidth, vung.offsetHeight);
    const bt = boTri.hoSo()[h];
    const [w, hh] = h === 'ngang' ? [240, 112] : [80, 116];
    const x0 = (240 - w) / 2;
    let ve = `<rect x="${x0}" y="4" width="${w}" height="${hh}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.5"/>`;
    // Đợt 5 P6: hình vẽ THEO KIỂU LÁI đang chọn - "nút mũi tên + chân ga, chân phanh" vẽ cụm bốn mũi tên (bên trái) + hai bàn đạp
    // Phanh / Ga (bên phải) + Còi; "cần điều khiển" vẽ cần + Chạy / Nhảy như cũ.
    const kieuNut = chonKieuLai.value === 'nut';
    const vi = (ma: MaNut) => { const md = MAC_DINH_NUT[h][ma]; const v = bt[ma]; return { cx: x0 + (v?.cx ?? md[0]) * w, cy: 4 + (v?.cy ?? md[1]) * hh, r: md[2] * (v?.co ?? 1) * (h === 'ngang' ? 1 : 0.6), da: Boolean(v), mo: 0.35 + 0.5 * (v?.mo ?? 1) }; };
    if (kieuNut) {
      const a = vi('lai-trai');
      const muiTen = (dx: number, dy: number, quay: number) => `<path d="M-4 2 0-3 4 2" transform="translate(${(a.cx + dx).toFixed(1)} ${(a.cy + dy).toFixed(1)}) rotate(${quay})" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      const o = a.r * 0.62;
      ve += `<circle cx="${a.cx.toFixed(1)}" cy="${a.cy.toFixed(1)}" r="${a.r.toFixed(1)}" fill="${a.da ? '#facc15' : 'currentColor'}" fill-opacity="0.18"/>`;
      ve += muiTen(0, -o, 0) + muiTen(0, o, 180) + muiTen(-o, 0, -90) + muiTen(o, 0, 90);
      const b = vi('lai-phai');
      for (const [dx, chu, mau] of [[-0.55, t('Phanh'), '#ef4444'], [0.55, t('Ga'), '#22c55e']] as const) {
        const [rw, rh] = [b.r * 0.85, b.r * 1.5];
        const cx = b.cx + dx * b.r * 1.15;
        ve += `<rect x="${(cx - rw / 2).toFixed(1)}" y="${(b.cy - rh / 2).toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="2.5" fill="${mau}" fill-opacity="0.7"/><text x="${cx.toFixed(1)}" y="${(b.cy + 2).toFixed(1)}" font-size="5" text-anchor="middle" fill="#fff">${chu}</text>`;
      }
      const c = vi('coi');
      ve += `<circle cx="${c.cx.toFixed(1)}" cy="${c.cy.toFixed(1)}" r="${c.r.toFixed(1)}" fill="${c.da ? '#facc15' : 'currentColor'}" fill-opacity="${c.mo.toFixed(2)}"/>`;
      svg.innerHTML = ve;
      return;
    }
    for (const ma of CAC_NUT) {
      if (ma === 'coi' || ma === 'lai-trai' || ma === 'lai-phai') continue;
      const md = MAC_DINH_NUT[h][ma];
      const v = bt[ma];
      const [cx, cy, r] = [x0 + (v?.cx ?? md[0]) * w, 4 + (v?.cy ?? md[1]) * hh, md[2] * (v?.co ?? 1) * (h === 'ngang' ? 1 : 0.6)];
      ve += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${v ? '#facc15' : 'currentColor'}" fill-opacity="${(0.35 + 0.5 * (v?.mo ?? 1)).toFixed(2)}"/>`;
    }
    svg.innerHTML = ve;
  };
  veMinhHoa();
  hoi('#mo-chinh-nut').addEventListener('click', () => { hopCaiDat.close(); boTri.moChinh(() => { moHop(hopCaiDat); veMinhHoa(); }); });
  hoi('#khoi-phuc-nut').addEventListener('click', () => { boTri.khoiPhuc(); veMinhHoa(); bao(t('Đã đưa mọi nút về vị trí mặc định.')); });
  // U2 (e) 11/11/2026 - Ô GIỜ dưới bản đồ nhỏ -> POPOVER "Thời gian và thời tiết" neo tại ô (vị trí do `loi/lop-noi.ts` kẹp trong
  // `visualViewport` + vùng an toàn). Thân popover là CHÍNH fieldset của thẻ "Thời gian và thời tiết" trong Cài đặt: mượn sang khi
  // mở, trả về khi đóng - một nguồn ô chọn (giờ, cách tính giờ, thời tiết), không nhân đôi id.
  const nutDongHo = hoi<HTMLButtonElement>('#dong-ho');
  const popTg = hoi('#pop-thoi-gian');
  const popThan = hoi('#pop-tg-than');
  const oTheGioi = hoi('#cd-o-the-gioi');
  const fsTheGioi = oTheGioi.querySelector('fieldset');
  nc.quanLop.dangKyPop(popTg, () => nutDongHo, {
    khiMo: () => { if (fsTheGioi) popThan.append(fsTheGioi); nutDongHo.setAttribute('aria-expanded', 'true'); },
    khiDong: () => { if (fsTheGioi) oTheGioi.append(fsTheGioi); nutDongHo.setAttribute('aria-expanded', 'false'); },
  });
  nutDongHo.addEventListener('click', () => { if (nc.quanLop.dangMo(popTg)) nc.quanLop.dong(popTg); else nc.quanLop.mo(popTg); });
  hoi('#pop-tg-dong').addEventListener('click', () => nc.quanLop.dong(popTg));
  // Nút theo ngữ cảnh: "Thả dù" / "Đáp đất ngay" là HÀNH ĐỘNG một lần, chặn ở pha capture để trình nghe giữ-phím (chạy / nhảy) không nhận.
  const lamViec = (viec: ViecNut) => {
    if (viec === 'den') { batTat(); return; }
    if (viec === 'tha-du') { roiBay(true); menuCheDo.dongBo(); menuXe.dongBo(); }
    else if (viec === 'dap-dat') {
      if (nc.cheDoDC === 'bay') { roiBay(true); menuCheDo.dongBo(); menuXe.dongBo(); }
      if (nc.du) nc.du = { ...nc.du, nhanh: true };
    }
  };
  // Máy tính (đợt 4 Phase A4): đang bay thì nút chế độ là "Thả dù" - bấm là bung dù, không mở menu.
  hoi('#doi-che-do').addEventListener('click', (e) => { if (nc.cheDoDC === 'bay') { e.stopImmediatePropagation(); lamViec('tha-du'); } }, true);
  vung.addEventListener('pointerdown', (e) => {
    if (vung.classList.contains('chinh-nut')) return;
    const nut = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-nut]') : null;
    const viec = nut?.dataset.viec as ViecNut | undefined;
    if (viec === 'tha-du' || viec === 'dap-dat' || viec === 'den') { e.stopPropagation(); lamViec(viec); }
    // Đợt 8 P4 (Y19): nút "Tăng tốc" khi lái - GIỮ để chạy nhanh (không gửi "nhảy" = phanh tay).
    if (viec === 'tang-toc' && nut) {
      e.stopPropagation();
      nc.tangTocCham = true;
      const nha = () => { nc.tangTocCham = false; nut.removeEventListener('pointerup', nha); nut.removeEventListener('pointercancel', nha); nut.removeEventListener('lostpointercapture', nha); };
      try { nut.setPointerCapture(e.pointerId); } catch { /* đã nhả */ }
      nut.addEventListener('pointerup', nha); nut.addEventListener('pointercancel', nha); nut.addEventListener('lostpointercapture', nha);
    }
  }, true);
  let khoaNguCanh = '';
  // H2: nút ▲ / ▼ khi bay (cảm ứng) - GIỮ để lên / hạ; nhả, hủy hoặc mất con trỏ là thôi.
  for (const nut of vung.querySelectorAll<HTMLElement>('[data-bay]')) {
    const len = nut.dataset.bay === 'len';
    const dat = (giu: boolean) => { if (len) nc.bayLenCham = giu; else nc.bayXuongCham = giu; nut.classList.toggle('dang-giu', giu); };
    nut.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { nut.setPointerCapture(e.pointerId); } catch { /* đã nhả */ } dat(true); });
    for (const ten of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) nut.addEventListener(ten, () => dat(false));
  }
  const datNutNguCanh = (lai: boolean) => {
    const ncNut = nutNguCanh({ lai, bay: nc.cheDoDC === 'bay', du: nc.du !== null });
    const khoa = `${ncNut.tren}|${ncNut.duoi}|${nc.cheDoDen}`;
    if (khoa === khoaNguCanh) return;
    khoaNguCanh = khoa;
    for (const [el, viec] of [[nutChay, ncNut.tren], [nutNhay, ncNut.duoi]] as const) {
      if (!el) continue;
      el.hidden = viec === null;
      // Đợt 9 Q1 (Z16): biểu tượng có hoạt ảnh theo việc (`giao-dien/bieu-tuong.ts`); đèn vẽ tia theo chế độ tắt / cos / pha.
      if (viec) { el.dataset.viec = viec; el.dataset.den = nc.cheDoDen; datNutBieuTuong(el, viec, viec === 'den' ? t(NHAN_DEN[nc.cheDoDen]) : t(NHAN_VIEC[viec])); }
    }
  };

  // ---- Ẩn giao diện để ngắm cảnh / chụp ảnh (phím F); nút mờ "Hiện giao diện" để quay lại trên màn cảm ứng.
  const nutHienLai = hoi('#hien-lai');
  const anGiaoDien = (an: boolean) => { vung.classList.toggle('an-gd', an); nutHienLai.hidden = !an; };
  hoi('#an-giao-dien').addEventListener('click', () => anGiaoDien(true));
  nutHienLai.addEventListener('click', () => anGiaoDien(false));

  // ---- Thời tiết: ô chọn trong Cài đặt và menu nhanh ở thanh dưới là HAI lối vào của cùng một giá trị.
  const chonThoiTiet = hoi<HTMLSelectElement>('#thoi-tiet');
  for (const k of Object.keys(NHAN_THOI_TIET) as ThoiTiet[]) chonThoiTiet.add(new Option(t(NHAN_THOI_TIET[k]), k));
  const menuThoiTiet = taoMenu<ThoiTiet>(
    hoi('#doi-thoi-tiet'), (Object.keys(NHAN_THOI_TIET) as ThoiTiet[]).map((ma) => ({ ma, nhan: t(NHAN_THOI_TIET[ma]) })),
    () => thoiTiet.dang(), (ma) => { thoiTiet.dat(ma); chonThoiTiet.value = ma; }, t('Chọn thời tiết'),
  );
  chonThoiTiet.addEventListener('change', () => { thoiTiet.dat(chonThoiTiet.value as ThoiTiet); menuThoiTiet.dongBo(); });

  // ---- Tham quan tự động: lần lượt đưa người chơi tới từng địa danh, camera xoay chậm quanh; bấm lại nút để dừng.
  const nutTour = hoi('#tour');
  const tienDoTour = hoi('#tour-tien-do');
  const nhanTour = nutTour.querySelector<HTMLElement>('.nhan') ?? nutTour;
  const dungTour = () => { nc.tour = null; nhanTour.textContent = t('Tham quan tự động'); tienDoTour.hidden = true; nutTour.classList.remove('dang-tour'); vung.classList.remove('dang-tour'); nutTour.setAttribute('aria-pressed', 'false'); };
  const giamChuyenDong = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  nutTour.hidden = poi.length === 0;
  const batTour = () => {
    const q = vl.viTri();
    nc.tour = taoTour(xepTuyen(poi, { x: q.x, z: q.z }));
    nhanTour.textContent = t('Dừng tham quan');
    tienDoTour.hidden = false;
    nutTour.classList.add('dang-tour');
    vung.classList.add('dang-tour');
    nutTour.setAttribute('aria-pressed', 'true');
  };
  nutTour.addEventListener('click', () => { if (nc.du) { lamViec('dap-dat'); return; } if (nc.tour) dungTour(); else batTour(); });
  // Đang treo dù: nút tham quan thành "Đáp đất ngay" (đợt 4 Phase A4) - đổi nhãn khi trạng thái dù đổi.
  /*
   * ĐÈN XE - U3 (11/11/2026) TÁCH BA VIỆC (trước đây một phím L xoay vòng tắt -> cos -> pha, giữ L là nháy pha: muốn từ pha về tắt
   * phải bấm thêm một lượt, và "nháy pha" trùng với "đổi đèn" nên hay ra sai chế độ):
   *   L = BẬT / TẮT đèn (bật về cos, như xe thật)          -> `batTatDen`
   *   K = đổi COS / PHA (đèn đang tắt thì nhắc bật trước)  -> `doiCosPha`
   *   J hoặc nút "Passing" = nháy pha 0,4 giây, KỂ CẢ khi đèn đang tắt (xin đường)
   */
  const datCheDoDen = (c: CheDoDen, baoChu = true) => {
    nc.cheDoDen = c; khoaNguCanh = '';
    try { kho?.setItem('ban-do-3d.den-xe', c); } catch { /* riêng tư */ }
    if (baoChu) bao(t(NHAN_DEN[c]));
  };
  const coXe = () => nc.phuongTien !== 'di-bo';
  const batTat = () => { if (coXe()) datCheDoDen(batTatDen(nc.cheDoDen)); };
  const cosPha = () => {
    if (!coXe()) return;
    if (nc.cheDoDen === 'tat') { bao(t('Bật đèn trước (phím L)')); return; }
    datCheDoDen(doiCosPha(nc.cheDoDen));
  };
  const passing = () => { if (!coXe()) return; nc.henPassing = performance.now() + GIAY_PASSING * 1000; nc.passingKhung = 1; };
  nc.khiBamL = batTat;
  nc.khiNhaL = () => { nc.giuDenTu = -1; nc.denTruocGiu = null; };
  nc.khiBamK = cosPha;
  nc.khiBamJ = passing;
  // Màn cảm ứng khi LÁI: cụm ba nút đèn riêng (`#den-xe-nut`) - không chen vào cụm Chạy / Nhảy / Còi vốn đã chật.
  for (const nut of vung.querySelectorAll<HTMLElement>('[data-den-nut]')) {
    const viec = nut.dataset.denNut;
    nut.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (viec === 'bat') batTat(); else if (viec === 'cos-pha') cosPha(); else passing();
    });
  }
  // Nhãn / dáng cụm đèn theo chế độ đang dùng (đọc ở vòng lặp qua `nc.cheDoDen`).
  nc.veNutDen = () => {
    for (const nut of vung.querySelectorAll<HTMLElement>('[data-den-nut]')) nut.dataset.den = nc.cheDoDen;
    const bat = vung.querySelector<HTMLElement>('[data-den-nut="bat"]');
    if (bat) bat.setAttribute('aria-pressed', String(nc.cheDoDen !== 'tat'));
    const cp = vung.querySelector<HTMLElement>('[data-den-nut="cos-pha"] .nhan-nut');
    if (cp) cp.textContent = nc.cheDoDen === 'pha' ? t('Pha') : t('Cos');
  };
  nc.veNutDen();
  // Giữ tốc độ: bật / tắt, đổi nấc (phím C, = / -, chạm đồng hồ tốc độ, nút + / -).
  const datGiuToc = (bat: boolean) => {
    if (!bat) { if (nc.giuToc !== null) { nc.giuToc = null; bao(t('Thôi giữ tốc độ')); } return; }
    if (nc.phuongTien === 'di-bo') return;
    const tran = Math.min(tocDinh(nc.phuongTien), tranTheoBien(nc.batGioiHan, nc.gioiHanDang) ?? Infinity);
    const g = batGiuToc(nc.trangThaiXe.toc, tran);
    if (g === null) { bao(t('Chạy tới rồi mới giữ tốc độ được')); return; }
    nc.giuToc = g; bao(`${t('Giữ tốc độ')} ${Math.round(sangKmh(g))} km/h`);
  };
  const doiNacGiu = (buoc: number) => {
    if (nc.giuToc === null || nc.phuongTien === 'di-bo') return;
    const tran = Math.min(tocDinh(nc.phuongTien), tranTheoBien(nc.batGioiHan, nc.gioiHanDang) ?? Infinity);
    nc.giuToc = doiGiuToc(nc.giuToc, buoc, tran); bao(`${t('Giữ tốc độ')} ${Math.round(sangKmh(nc.giuToc))} km/h`);
  };
  hoi('#dong-ho-toc').addEventListener('click', () => datGiuToc(nc.giuToc === null));
  hoi('#dht-cong').addEventListener('click', (e) => { e.stopPropagation(); doiNacGiu(1); });
  hoi('#dht-tru').addEventListener('click', (e) => { e.stopPropagation(); doiNacGiu(-1); });
  {
    const o = hoi<HTMLInputElement>('#gioi-han-toc');
    o.checked = nc.batGioiHan;
    o.addEventListener('change', () => { nc.batGioiHan = o.checked; try { kho?.setItem('ban-do-3d.gioi-han-toc', nc.batGioiHan ? '1' : '0'); } catch { /* riêng tư */ } });
  }
  let tourLaDapDat = false;
  const datNutTourDu = () => {
    const dangDu = nc.du !== null;
    if (dangDu === tourLaDapDat) return;
    tourLaDapDat = dangDu;
    nutTour.classList.toggle('dap-dat', dangDu);
    nhanTour.textContent = dangDu ? t('Đáp đất ngay') : t(nc.tour ? 'Dừng tham quan' : 'Tham quan tự động');
  };

  // ---- CHẾ ĐỘ KIOSK (mục 2.3, màn hình cảm ứng ở trụ sở / điểm du lịch): mở bằng `?kiosk=1`. Không ai chạm trong `cho` giây
  // (mặc định 60) thì tự chạy tham quan, hết tuyến chạy lại; có người chạm là dừng để họ tự điều khiển.
  const choKiosk = Math.min(600, Math.max(3, Number(thamSo.get('cho')) || 60));
  if (kiosk) {
    const coNguoi = () => { nc.giayRoi = 0; if (nc.tourCuaKiosk && nc.tour) { nc.tourCuaKiosk = false; dungTour(); } };
    for (const sk of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(sk, coNguoi, { passive: true });
  }
  return { datNutNguCanh, anGiaoDien, tienDoTour, dungTour, giamChuyenDong, batTour, datGiuToc, doiNacGiu, datNutTourDu, choKiosk };
};
