/** HỘP "Nhân vật của bạn" v2 (B4): thẻ Cơ bản / Mặt / Biểu cảm / Tóc / Trang phục / Lưu, lịch sử, quay camera ra trước mặt. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { giamHieuUngMacDinh } from '../loi/thiet-bi';
import { TEN_MAU_AO, TEN_MAU_DA, TEN_MAU_TOC, NHAN_CHE_MAT, NHAN_DANG, NHAN_GIOI_TINH, NHAN_MU, NHAN_TOC, NHAN_TRANG_PHUC, type CauHinhNhanVat, type GioiTinh, type KieuToc } from '../loi/nhan-vat';
import { CHI_NU, KENH_MAT, KEP_MAT, MAT_GOC, NHAN_AO, NHAN_BIEU_CAM, NHAN_GIAY, NHAN_HOA_VAN, NHAN_KENH_MAT, NHAN_QUAN, TOC_THEO_GIOI, docMaChiaSe, luuHoSo, maChiaSe, monTheoGioi, slotKhoa, type BieuCam, type HoSoV2, type KenhMat } from '../loi/nhan-vat-v2';
import { KHOA_BONG, KHOA_GIAY_BONG, KIEU_BONG, MAU_BONG, NHAN_KIEU_BONG, docGiayBong } from '../loi/bong-bong';
import { veCanvasBong } from '../the-gioi/bong-bong';
import { LichSuNv, NHAN_THE_NV, NHAN_VUNG_NV, THE_NV, VUNG_NV, cameraTheoThe, docOLuu, ghiOLuu, ngauNhienNv, type TheNv, type VungNv } from '../loi/nhan-vat-modal';
import { GIAY_LUOI } from '../loi/nhan-vat-that';
import { doiTruc } from '../loi/bo-cuc';
import { quyGoc, thoiGianChuyen } from '../loi/chuyen-canh';
import { NHAN_LOAI_DU, docLoaiDu, type GocNhin } from '../loi/camera';
import { LOP_XE_MINH } from '../loi/anh-sang';
import { t } from '../loi/ngon-ngu';
import { dsLoaiHinh, docHoSoCk, docTuoi, locHoSo, luuHoSoCk, type LoaiHinhNguoiChoi } from '../loi/ho-so-cong-khai';
import type { NguCanh } from './ngu-canh';

export const khoiNhanVatModal = (nc: NguCanh) => {
  const { hoi, kho, doiNhanVat, nhieuNguoi, canh, may, vung, dk, moHop } = nc;
  // U2 (b) 11/11/2026 - ĐÈN MẶT CHO XEM TRƯỚC: khung `#nv-xem` nhìn ra nhân vật THẬT trong cảnh, nên lúc trời tối / đứng trong
  // bóng công trình thì không thấy khuôn mặt (người chơi tưởng vùng nhân vật "bị mờ"). Thêm một đèn hướng DỊU đứng cùng phía
  // camera, chỉ bật khi hộp mở (`vong-lap.ts`: `denMatNv.intensity`). Thêm vào cảnh NGAY lúc khởi động (cường độ 0) để three
  // không phải biên dịch lại vật liệu lúc mở hộp (máy yếu sẽ đứng hình một nhịp).
  const denMatNv = new THREE.DirectionalLight('#fff6e8', 0);
  denMatNv.castShadow = false;
  denMatNv.layers.enable(LOP_XE_MINH); // AS1 (c): đèn mặt xem trước vẫn soi thân xe người chơi
  canh.add(denMatNv, denMatNv.target);
  const hopNv = hoi<HTMLDialogElement>('#tao-nhan-vat');
  const datLuaChon = (o: HTMLSelectElement, ds: Array<[string, string]>) => {
    const cu = o.value;
    o.replaceChildren(...ds.map(([k, n]) => new Option(t(n), k)));
    if (ds.some(([k]) => k === cu)) o.value = cu;
  };
  const them = (id: string, ds: Record<string, string>) => { const o = hoi<HTMLSelectElement>(id); datLuaChon(o, Object.entries(ds)); return o; };
  // Màu: ô chọn hiện TÊN màu ("Tông da trắng", "Màu áo tím"...) thay cho số thứ tự.
  const mauO = (id: string, ten: string[]) => { const o = hoi<HTMLSelectElement>(id); datLuaChon(o, ten.map((n, i) => [String(i), n])); return o; };
  const o = {
    gioiTinh: them('#nv-gioi-tinh', NHAN_GIOI_TINH), dang: them('#nv-dang', NHAN_DANG), toc: hoi<HTMLSelectElement>('#nv-toc'),
    trangPhuc: them('#nv-trang-phuc', NHAN_TRANG_PHUC), da: mauO('#nv-da', TEN_MAU_DA), mauToc: mauO('#nv-mau-toc', TEN_MAU_TOC),
    mauAo: mauO('#nv-mau-ao', TEN_MAU_AO), cao: hoi<HTMLInputElement>('#nv-cao'), mu: them('#nv-mu', NHAN_MU), che: them('#nv-che', NHAN_CHE_MAT),
    ao: hoi<HTMLSelectElement>('#nv-ao'), quan: hoi<HTMLSelectElement>('#nv-quan'), giay: hoi<HTMLSelectElement>('#nv-giay'),
    hoaVanAo: them('#nv-hv-ao', NHAN_HOA_VAN), hoaVanQuan: them('#nv-hv-quan', NHAN_HOA_VAN),
    mauQuan: mauO('#nv-mau-quan', TEN_MAU_AO), mauGiay: mauO('#nv-mau-giay', TEN_MAU_AO),
  };
  const oHienHet = hoi<HTMLInputElement>('#nv-hien-het');
  // Danh sách theo GIỚI (tóc, món chỉ-nữ); "Hiện cả kiểu của giới kia" bỏ lọc. Món đang mặc luôn có trong danh sách.
  const locTheoGioi = () => {
    const g = nc.cauHinhNv.gioiTinh;
    const het = oHienHet.checked;
    const toc = het ? Object.keys(NHAN_TOC) as KieuToc[] : [...new Set([...TOC_THEO_GIOI[g], nc.cauHinhNv.toc])];
    datLuaChon(o.toc, toc.map((k) => [k, NHAN_TOC[k]]));
    const mon = <T extends string>(ds: Record<T, string>, chiNu: T[], dang: T) => [...new Set([...(het ? Object.keys(ds) as T[] : monTheoGioi(ds, chiNu, g)), dang])].map((k): [string, string] => [k, ds[k]]);
    // NV1: "Không áo / quần ngoài" (lộ lớp nền nội y) đứng ngay sau "theo bộ" - `monTheoGioi` không gồm món này.
    const voiKhong = (ds: Array<[string, string]>, nhan: string) => [ds[0], ['khong', nhan] as [string, string], ...ds.slice(1).filter(([k]) => k !== 'khong')];
    datLuaChon(o.ao, voiKhong(mon(NHAN_AO, CHI_NU.ao, nc.cauHinhNv.ao), NHAN_AO.khong));
    datLuaChon(o.quan, voiKhong(mon(NHAN_QUAN, CHI_NU.quan, nc.cauHinhNv.quan), NHAN_QUAN.khong));
    datLuaChon(o.giay, mon(NHAN_GIAY, CHI_NU.giay, nc.cauHinhNv.giay));
  };
  const nhanCao = hoi('#nv-cao-nhan');
  const oMat = new Map<KenhMat, HTMLInputElement>();
  {
    const ds = hoi('#nv-mat-ds');
    for (const k of KENH_MAT) {
      const nhan = document.createElement('label');
      nhan.htmlFor = `nv-mat-${k}`;
      nhan.textContent = t(NHAN_KENH_MAT[k]);
      const r = document.createElement('input');
      Object.assign(r, { type: 'range', id: `nv-mat-${k}`, min: String(-KEP_MAT[k]), max: String(KEP_MAT[k]), step: '0.05' });
      ds.append(nhan, r);
      oMat.set(k, r);
    }
  }
  const oBieuCam = hoi('#nv-bieu-cam');
  for (const [k, n] of Object.entries(NHAN_BIEU_CAM)) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: t(n) });
    b.dataset.bc = k;
    b.setAttribute('role', 'radio');
    b.addEventListener('click', () => doiVaGhi({ bieuCam: k as BieuCam }));
    oBieuCam.append(b);
  }
  // NV1 (b): thanh "Khoảng cách hai chân" - kéo thì đổi ngay, thả tay ghi MỘT bước lịch sử (như chiều cao).
  const oKhoangChan = hoi<HTMLInputElement>('#nv-khoang-chan');
  const nhanKhoangChan = hoi('#nv-khoang-chan-nhan');
  const veNhanKhoangChan = () => {
    const k = Number(oKhoangChan.value) / 100;
    nhanKhoangChan.textContent = t(k <= 0.02 ? 'Sát nhau' : k < 0.4 ? 'Hẹp' : k < 0.7 ? 'Vừa' : 'Rộng');
    oKhoangChan.setAttribute('aria-valuetext', nhanKhoangChan.textContent);
  };
  oKhoangChan.addEventListener('input', () => { doiNhanVat({ khoangChan: Number(oKhoangChan.value) / 100 }); veNhanKhoangChan(); });
  oKhoangChan.addEventListener('change', () => doiVaGhi({ khoangChan: Number(oKhoangChan.value) / 100 }));
  // NV1 (c): hồ sơ công khai - lưu riêng trên thiết bị (không vào mã chia sẻ / lịch sử nhân vật), gửi phòng khi đóng hộp.
  const oTuoi = hoi<HTMLInputElement>('#nv-tuoi');
  const oLoaiHinh = hoi<HTMLSelectElement>('#nv-loai-hinh');
  const oQue = hoi<HTMLInputElement>('#nv-que');
  const veHoSoCk = () => {
    const h = docHoSoCk(kho);
    datLuaChon(oLoaiHinh, [['', 'Không khai'], ...dsLoaiHinh()]);
    oTuoi.value = h.tuoi ? String(h.tuoi) : '';
    oLoaiHinh.value = h.loai ?? '';
    oQue.value = h.que ?? '';
  };
  const ghiHoSoCk = () => {
    const sach = luuHoSoCk(kho, { tuoi: docTuoi(oTuoi.value), loai: (oLoaiHinh.value || undefined) as LoaiHinhNguoiChoi | undefined, que: oQue.value });
    // Quê quán bị lọc (ký tự lạ / từ không phù hợp) thì báo và để trống - không âm thầm gửi đi.
    if (oQue.value.trim() && !sach.que) baoNv.textContent = t('Quê quán chỉ gồm chữ, số, dấu phẩy, dấu chấm, gạch nối (tối đa 40 ký tự) và không chứa từ không phù hợp.');
    oTuoi.setCustomValidity(oTuoi.value.trim() && !sach.tuoi ? t('Tuổi từ 6 đến 90') : '');
    return locHoSo(sach);
  };
  for (const x of [oTuoi, oLoaiHinh, oQue]) x.addEventListener('change', ghiHoSoCk);
  const nutHoanTac = hoi<HTMLButtonElement>('#nv-hoan-tac');
  const nutLamLai = hoi<HTMLButtonElement>('#nv-lam-lai');
  let lichSu = new LichSuNv(nc.cauHinhNv);
  const doVaoO = () => {
    locTheoGioi();
    const c = nc.cauHinhNv;
    o.gioiTinh.value = c.gioiTinh; o.dang.value = c.dang; o.toc.value = c.toc; o.trangPhuc.value = c.trangPhuc;
    o.da.value = String(c.da); o.mauToc.value = String(c.mauToc); o.mauAo.value = String(c.mauAo);
    o.cao.value = String(Math.round(c.cao * 100));
    o.mu.value = c.mu; o.che.value = c.che;
    o.ao.value = c.ao; o.quan.value = c.quan; o.giay.value = c.giay; o.hoaVanAo.value = c.hoaVanAo; o.hoaVanQuan.value = c.hoaVanQuan;
    o.mauQuan.value = String(c.mauQuan); o.mauGiay.value = String(c.mauGiay);
    const khoa = slotKhoa(c);
    for (const x of [o.ao, o.hoaVanAo]) x.disabled = khoa.ao;
    for (const x of [o.quan, o.hoaVanQuan, o.mauQuan]) x.disabled = khoa.quan;
    // NV1: "Không ... ngoài" thì màu / hoa văn của lớp ngoài không áp dụng.
    if (c.ao === 'khong') o.hoaVanAo.disabled = true;
    if (c.quan === 'khong') { o.hoaVanQuan.disabled = true; o.mauQuan.disabled = true; }
    oKhoangChan.value = String(Math.round(c.khoangChan * 100));
    veNhanKhoangChan();
    o.mauGiay.disabled = c.giay === 'theo-bo' || GIAY_LUOI[c.giay].chanTran;
    for (const [k, r] of oMat) r.value = String(c.mat[k]);
    for (const b of oBieuCam.querySelectorAll<HTMLButtonElement>('button')) b.setAttribute('aria-checked', String(b.dataset.bc === c.bieuCam));
    nhanCao.textContent = `${Math.round(c.cao * 100)} cm`;
    nutHoanTac.disabled = !lichSu.coHoanTac; nutLamLai.disabled = !lichSu.coLamLai;
  };
  /** Đổi nhân vật + ghi lịch sử + vẽ lại các ô (ô khóa / danh sách theo giới phụ thuộc giá trị mới). */
  const doiVaGhi = (c: Partial<HoSoV2>) => { doiNhanVat(c); lichSu.them(nc.cauHinhNv); doVaoO(); };
  const docTuO = () => doiVaGhi({
    gioiTinh: o.gioiTinh.value as GioiTinh, dang: o.dang.value as CauHinhNhanVat['dang'], toc: o.toc.value as KieuToc, trangPhuc: o.trangPhuc.value as CauHinhNhanVat['trangPhuc'],
    da: Number(o.da.value), mauToc: Number(o.mauToc.value), mauAo: Number(o.mauAo.value), cao: Number(o.cao.value) / 100,
    mu: o.mu.value as CauHinhNhanVat['mu'], che: o.che.value as CauHinhNhanVat['che'],
    ao: o.ao.value as HoSoV2['ao'], quan: o.quan.value as HoSoV2['quan'], giay: o.giay.value as HoSoV2['giay'],
    hoaVanAo: o.hoaVanAo.value as HoSoV2['hoaVanAo'], hoaVanQuan: o.hoaVanQuan.value as HoSoV2['hoaVanQuan'],
    mauQuan: Number(o.mauQuan.value), mauGiay: Number(o.mauGiay.value),
  });
  for (const x of Object.values(o)) x.addEventListener(x === o.cao ? 'change' : 'input', docTuO);
  // Thanh trượt chiều cao / khuôn mặt: kéo thì đổi ngay (không ghi lịch sử từng nấc), thả tay mới ghi MỘT bước.
  o.cao.addEventListener('input', () => { doiNhanVat({ cao: Number(o.cao.value) / 100 }); nhanCao.textContent = `${o.cao.value} cm`; });
  const docMat = () => Object.fromEntries([...oMat].map(([k, r]) => [k, Number(r.value)])) as HoSoV2['mat'];
  for (const r of oMat.values()) {
    r.addEventListener('input', () => doiNhanVat({ mat: docMat() }));
    r.addEventListener('change', () => doiVaGhi({ mat: docMat() }));
  }
  hoi('#nv-mat-goc').addEventListener('click', () => doiVaGhi({ mat: { ...MAT_GOC } }));
  oHienHet.addEventListener('change', locTheoGioi);
  const apLichSu = (h: HoSoV2 | null) => { if (!h) return; doiNhanVat(h); doVaoO(); };
  nutHoanTac.addEventListener('click', () => apLichSu(lichSu.hoanTac()));
  nutLamLai.addEventListener('click', () => apLichSu(lichSu.lamLai()));
  hopNv.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).tagName === 'INPUT' && (e.target as HTMLInputElement).type === 'text') return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); apLichSu(lichSu.hoanTac()); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); apLichSu(lichSu.lamLai()); }
  });
  // Ngẫu nhiên có khóa vùng (lựa chọn khóa nhớ trên thiết bị).
  const khoaVung = new Set<VungNv>();
  try { for (const v of JSON.parse(kho?.getItem('ban-do-3d.nv-khoa-vung') ?? '[]') as string[]) if ((VUNG_NV as readonly string[]).includes(v)) khoaVung.add(v as VungNv); } catch { /* hỏng / riêng tư */ }
  {
    const ds = hoi('#nv-khoa-ds');
    for (const v of VUNG_NV) {
      const nhan = document.createElement('label');
      const x = document.createElement('input');
      Object.assign(x, { type: 'checkbox', checked: khoaVung.has(v) });
      x.dataset.vung = v;
      x.addEventListener('change', () => {
        if (x.checked) khoaVung.add(v); else khoaVung.delete(v);
        try { kho?.setItem('ban-do-3d.nv-khoa-vung', JSON.stringify([...khoaVung])); } catch { /* riêng tư */ }
      });
      nhan.append(x, ` ${t(NHAN_VUNG_NV[v])}`);
      ds.append(nhan);
    }
  }
  hoi('#nv-ngau-nhien').addEventListener('click', () => doiVaGhi(ngauNhienNv(nc.cauHinhNv, khoaVung)));
  // Thẻ + camera tự lia theo thẻ (Mặt / Biểu cảm / Tóc = cận mặt).
  const oThe = hoi('#nv-the');
  let theDang: TheNv = 'co-ban';
  const chonThe = (the: TheNv, lia = true) => {
    theDang = the;
    for (const b of oThe.querySelectorAll<HTMLButtonElement>('button')) { const c = b.dataset.the === the; b.setAttribute('aria-selected', String(c)); b.tabIndex = c ? 0 : -1; }
    for (const sec of hopNv.querySelectorAll<HTMLElement>('.nv-o-the')) sec.hidden = sec.dataset.the !== the;
    if (!lia) return;
    const cam = cameraTheoThe(the);
    nc.heSoKcNv = cam.canMat ? cam.khoangCach / 3.4 : 1;
    if (cam.canMat) nc.nhinMat(cam.khoangCach);
    else { dk.khoangCach = cam.khoangCach; dk.ngang90 = 0.2; nc.nangNhinMat = 0; dk.xoay = nc.huongLucMo + Math.PI; dk.lucKeo = performance.now() + 1e9; }
    if (the === 'luu') { veOLuu(); oMa.value = maChiaSe(nc.cauHinhNv); }
  };
  for (const the of THE_NV) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: t(NHAN_THE_NV[the]), id: `nv-the-${the}` });
    b.dataset.the = the;
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => chonThe(the));
    oThe.append(b);
  }
  oThe.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = (THE_NV.indexOf(theDang) + (e.key === 'ArrowRight' ? 1 : THE_NV.length - 1)) % THE_NV.length;
    chonThe(THE_NV[i]);
    hoi<HTMLButtonElement>(`#nv-the-${THE_NV[i]}`).focus();
  });
  // Thẻ Lưu: 5 ô + mã chia sẻ.
  const oMa = hoi<HTMLInputElement>('#nv-ma');
  const baoNv = hoi('#nv-bao');
  const veOLuu = () => {
    const ds = docOLuu(kho);
    hoi('#nv-o-luu').replaceChildren(...ds.map((x, i) => {
      const li = document.createElement('li');
      const dong = document.createElement('div');
      dong.className = 'dong';
      const nhan = document.createElement('span');
      nhan.textContent = x ? `${t(NHAN_GIOI_TINH[x.hoSo.gioiTinh])}, ${t(NHAN_TRANG_PHUC[x.hoSo.trangPhuc as keyof typeof NHAN_TRANG_PHUC] ?? '')} - ${new Date(x.luuLuc).toLocaleDateString('vi-VN')}` : t('Ô trống');
      const nut = (chu: string, f: () => void, tat = false) => { const b = document.createElement('button'); Object.assign(b, { type: 'button', textContent: t(chu), disabled: tat }); b.dataset.o = String(i); b.addEventListener('click', f); return b; };
      dong.append(nhan,
        nut('Lưu vào ô', () => { ghiOLuu(kho, i, nc.cauHinhNv); veOLuu(); baoNv.textContent = `${t('Đã lưu vào ô')} ${i + 1}.`; }),
        nut('Mặc', () => { if (x) { doiVaGhi(x.hoSo); baoNv.textContent = `${t('Đã mặc ô')} ${i + 1}.`; } }, !x),
        nut('Xóa', () => { ghiOLuu(kho, i, null); veOLuu(); }, !x));
      li.append(dong);
      return li;
    }));
  };
  hoi('#nv-chep-ma').addEventListener('click', () => {
    oMa.value = maChiaSe(nc.cauHinhNv);
    oMa.select();
    void navigator.clipboard?.writeText(oMa.value).then(() => { baoNv.textContent = t('Đã sao chép mã nhân vật.'); }, () => { baoNv.textContent = t('Hãy tự sao chép mã trong ô.'); });
  });
  hoi('#nv-ap-ma').addEventListener('click', () => {
    const h = docMaChiaSe(oMa.value);
    if (!h) { baoNv.textContent = t('Mã nhân vật không hợp lệ.'); return; }
    doiVaGhi(h);
    baoNv.textContent = t('Đã áp dụng nhân vật từ mã.');
  });
  // Loại dù (đợt 4 Phase A4) - lưu riêng, không đổi lược đồ nhân vật.
  const oDu = them('#nv-du', NHAN_LOAI_DU);
  try { nc.loaiDu = docLoaiDu(kho?.getItem('ban-do-3d.loai-du')); } catch { /* riêng tư */ }
  oDu.value = nc.loaiDu;
  oDu.addEventListener('input', () => { nc.loaiDu = docLoaiDu(oDu.value); try { kho?.setItem('ban-do-3d.loai-du', nc.loaiDu); } catch { /* riêng tư */ } });
  // Đợt 8 P4 (Y17): chạm / đổi "Loại dù" thì XEM TRƯỚC - nhân vật lơ lửng cách đất 1 m, treo dù đã bung (động cơ đeo lưng: không
  // cánh). Đổi ô khác trong hộp hoặc đóng hộp thì thôi.
  for (const su of ['focus', 'input', 'click']) oDu.addEventListener(su, () => { nc.xemDuNv = true; });
  hopNv.addEventListener('input', (e) => { if (e.target !== oDu) nc.xemDuNv = false; });
  hopNv.addEventListener('close', () => { nc.xemDuNv = false; });
  // Giảm hiệu ứng (đợt 8 P1, đặc tả mục 11.3): lớp `giam-hu` trên <html> tắt chuyển động, hoa văn, làm mờ nền. Nhớ ở thiết bị.
  {
    const o = hoi<HTMLInputElement>('#giam-hieu-ung');
    const KHOA_GIAM = 'ban-do-3d.giam-hieu-ung';
    // O2: chưa chọn tay thì theo `prefers-reduced-motion` của hệ điều hành.
    let daLuu: string | null = null;
    try { daLuu = kho?.getItem(KHOA_GIAM) ?? null; } catch { /* riêng tư */ }
    o.checked = giamHieuUngMacDinh(daLuu, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const ap = () => document.documentElement.classList.toggle('giam-hu', o.checked);
    ap();
    o.addEventListener('change', () => { ap(); try { kho?.setItem(KHOA_GIAM, o.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  }
  // Thẻ "Câu chào" (đợt 8 P1): xem trước vẽ bằng CHÍNH hàm vẽ bong bóng trong cảnh.
  const xemBong = hoi('#nv-bong-xem');
  const veXemBong = () => { const { c } = veCanvasBong(t('Xin chào!'), nc.dangBong); c.className = 'nv-bong-anh'; xemBong.replaceChildren(c); };
  const ghiBong = () => { try { kho?.setItem(KHOA_BONG, JSON.stringify(nc.dangBong)); } catch { /* riêng tư */ } };
  const oKieuBong = hoi('#nv-bong-kieu');
  const oMauBong = hoi('#nv-bong-mau');
  const dongBoBong = () => {
    for (const b of oKieuBong.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.kieu === nc.dangBong.kieu));
    for (const b of oMauBong.querySelectorAll('button')) b.setAttribute('aria-checked', String(Number(b.dataset.mau) === nc.dangBong.mau));
    veXemBong();
  };
  for (const k of KIEU_BONG) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: t(NHAN_KIEU_BONG[k]) });
    b.setAttribute('role', 'radio'); b.dataset.kieu = k;
    b.addEventListener('click', () => { nc.dangBong = { ...nc.dangBong, kieu: k }; ghiBong(); dongBoBong(); });
    oKieuBong.append(b);
  }
  MAU_BONG.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.title = t(m.ten); b.setAttribute('aria-label', t(m.ten)); b.setAttribute('role', 'radio'); b.dataset.mau = String(i);
    b.style.background = `linear-gradient(180deg, ${m.nhat}, ${m.dam})`; b.style.borderColor = m.vien;
    b.addEventListener('click', () => { nc.dangBong = { ...nc.dangBong, mau: i }; ghiBong(); dongBoBong(); });
    oMauBong.append(b);
  });
  dongBoBong();
  // Đợt 9 Q1 (Z22) -> H1: thanh kéo thời gian hiện câu chào 10-30 giây (mặc định 10, giá trị cũ nâng lên 10); gửi kèm mã kiểu.
  const oGiayBong = hoi<HTMLInputElement>('#nv-bong-giay');
  const nhanGiayBong = hoi('#nv-bong-giay-nhan');
  const veGiayBong = () => { nhanGiayBong.textContent = `${nc.giayBong} ${t('giây')}`; oGiayBong.setAttribute('aria-valuetext', nhanGiayBong.textContent); };
  oGiayBong.value = String(nc.giayBong);
  veGiayBong();
  oGiayBong.addEventListener('input', () => {
    nc.giayBong = docGiayBong(Number(oGiayBong.value));
    veGiayBong();
    try { kho?.setItem(KHOA_GIAY_BONG, String(nc.giayBong)); } catch { /* riêng tư */ }
  });
  let kcTruocKhiTao = dk.khoangCach;
  // KHUNG XEM TRƯỚC: hộp phủ kín màn hình, trong suốt; camera được dời tâm (`setViewOffset`) để nhân vật đứng giữa khung `#nv-xem` -
  // màn dọc thì khung ở TRÊN các ô chọn. Nhân vật giữ hướng lúc mở; kéo trong khung để xoay camera quanh.
  const khungXem = hoi('#nv-xem');
  // ĐỢT 5 P2 - CHUYỂN CẢNH: `batChuyenCanh` chụp tư thế camera HIỆN TẠI; từ khung sau vòng lặp tính tư thế đích như thường rồi đặt
  // camera trên đường bay giữa hai tư thế (xem cuối phần camera trong `vong`). `nvSapMo` = camera đang bay tới trước mặt nhân vật,
  // hộp "Nhân vật của bạn" CHƯA mở - mọi chỗ cần "đang xem nhân vật" đọc `xemNv` (= hộp mở HOẶC sắp mở).
  const [vChuyenDich, qChuyenDich] = [new THREE.Vector3(), new THREE.Quaternion()];
  const vChoNgoi = new THREE.Vector3();
  const lechXem: [number, number] = [0, 0];
  const lechXemTu: [number, number] = [0, 0];
  let gocTruocKhiTao: GocNhin = 'thu-ba';
  const giamCdCam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** `quang` / `goc` ước lượng quãng camera sẽ đi - chỉ để chọn thời lượng (0,55 - 1,6 giây). */
  const batChuyenCanh = (quang: number, goc: number, xong?: () => void) => {
    const dai = thoiGianChuyen(quang, goc, giamCdCam);
    // Đang chuyển dở thì bắt đầu từ CHỖ camera đang đứng (không giật về đầu lượt cũ); `xong` của lượt cũ vẫn phải chạy.
    const xongCu = nc.chuyen?.xong;
    nc.chuyen = { p: may.position.clone(), q: may.quaternion.clone(), t: 0, dai, xong: xongCu || xong ? () => { xongCu?.(); xong?.(); } : undefined };
    lechXemTu[0] = lechXem[0]; lechXemTu[1] = lechXem[1];
  };
  const moHopNvNgay = () => { nc.nvSapMo = false; moHop(hopNv); vung.classList.add('tao-nv'); chonThe(theDang); };
  const moTaoNv = () => {
    nc.huyLap();
    if (hopNv.open || nc.nvSapMo) return;
    lichSu = new LichSuNv(nc.cauHinhNv);
    baoNv.textContent = '';
    veHoSoCk();
    // Đợt 8 P2 (Y14): nhân vật GIỮ hướng đang quay mặt (trước đây `huongLucMo = dk.xoay + PI` làm nhân vật giật quay lại phía
    // camera); CAMERA quay vòng quanh nhân vật ra trước mặt (đi cung ngắn nhất), xong mới mở hộp.
    doVaoO(); kcTruocKhiTao = dk.khoangCach; nc.huongLucMo = nc.nv.rotation.y;
    gocTruocKhiTao = nc.gocNhin;
    const ngoaiThuBa = nc.gocNhin !== 'thu-ba' || nc.cheDoDC === 'bay' || Boolean(nc.du);
    // H1 (26/10/2026): đang BAY thì KHÔNG thôi bay (trước đây `roiBay` đặt người xuống đất) - giữ nguyên độ cao, phím đi bị khóa trong
    // lúc hộp mở (`coHopMo`), camera quỹ đạo quanh người đang lơ lửng (`pBayXem` trong `vong`); đóng hộp thì bay tiếp.
    if (nc.gocNhin !== 'thu-ba') { nc.gocNhin = 'thu-ba'; nc.menuCamera.dongBo(); }
    nc.nvSapMo = true;
    const lech = quyGoc(nc.huongLucMo + Math.PI - dk.xoay);
    nc.xoayMo = { tu: dk.xoay, den: dk.xoay + lech, ngTu: dk.ngang90, t: 0, dai: thoiGianChuyen(0, lech, giamCdCam) };
    // Từ góc thứ nhất / trên xe / bay: camera còn phải bay ra vị trí thứ ba - chuyển cảnh mượt CHỒNG lên đường quay vòng.
    if (ngoaiThuBa) batChuyenCanh(Math.max(4, dk.khoangCach), 0);
  };
  /** Đang quay vòng camera ra trước mặt nhân vật trước khi mở hộp "Nhân vật của bạn". */
  hoi('#mo-nhan-vat').addEventListener('click', moTaoNv);
  hopNv.addEventListener('close', () => {
    luuHoSo(kho, nc.cauHinhNv); ghiHoSoCk(); dk.khoangCach = kcTruocKhiTao; nc.nangNhinMat = 0; dk.lucKeo = 0;
    vung.classList.remove('tao-nv');
    nhieuNguoi.guiHinh();
    // Bay ngược về góc nhìn cũ (lái xe ở góc thứ nhất thì về lại ghế lái).
    if (gocTruocKhiTao !== nc.gocNhin) { nc.gocNhin = gocTruocKhiTao; nc.menuCamera.dongBo(); }
    batChuyenCanh(Math.max(4, dk.khoangCach), Math.PI);
  });
  {
    let id: number | null = null; let kx = 0; let ky = 0;
    khungXem.addEventListener('pointerdown', (e) => { id = e.pointerId; kx = e.clientX; ky = e.clientY; khungXem.setPointerCapture(e.pointerId); });
    khungXem.addEventListener('pointermove', (e) => {
      if (id !== e.pointerId) return;
      const [dx] = doiTruc(e.clientX - kx, e.clientY - ky, vung.classList.contains('xoay'));
      kx = e.clientX; ky = e.clientY;
      dk.xoay -= dx * 0.01;
    });
    const tha = (e: PointerEvent) => { if (id === e.pointerId) id = null; };
    khungXem.addEventListener('pointerup', tha);
    khungXem.addEventListener('pointercancel', tha);
  }
  // Lưu NGAY khi bấm Xong: sự kiện `close` của dialog Chromium phát ở bước vẽ khung kế tiếp (máy yếu / thẻ nền thì trễ cả giây).
  hoi('#xong-nhan-vat').addEventListener('click', () => { luuHoSo(kho, nc.cauHinhNv); hopNv.close(); });
  return { hopNv, khungXem, denMatNv, vChuyenDich, qChuyenDich, vChoNgoi, lechXem, lechXemTu, giamCdCam, batChuyenCanh, moHopNvNgay, moTaoNv };
};
