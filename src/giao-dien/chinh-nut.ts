/**
 * CHỈNH BỐ TRÍ NÚT CẢM ỨNG trên chính màn chơi (đợt 4, Phase A2). Người chơi thấy ĐÚNG các nút thật (cần điều khiển tròn, nút
 * Chạy / Nhảy / Còi, cụm mũi tên lái, chân ga / phanh), kéo để đổi chỗ, chọn một nút rồi kéo thanh Cỡ / Độ mờ; "Lưu" là thấy ngay
 * bố cục sau khi lưu. Trong lúc chỉnh, mọi cú chạm vào nút bị chặn ở pha BẮT (capture) của vùng chơi - nút không điều khiển nhân vật.
 */
import { doiTruc } from '../loi/bo-cuc';
import {
  CAC_NUT, CO_KHOA_MAX, CO_KHOA_MIN, KC_KHOA_MAX, KC_KHOA_MIN, NHAN_NUT, docBoTri, docKhoaChay, doiNut, huongMan, keoKhoaChay, kepKhoaChay,
  MO_MAC_DINH, kepViTri, kieuNut, luuBoTri, luuKhoaChay, type BoTri, type HoSoBoTri, type KhoaChay, type MaNut, type ViTriNut,
} from '../loi/bo-tri-nut';

const CHON: Record<MaNut, string> = {
  can: '[data-can]', chay: '[data-nut="chay"]', nhay: '[data-nut="nhay"]', coi: '[data-nut="coi"]', 'lai-trai': '.ban-lai-trai', 'lai-phai': '.ban-lai-phai',
};
const THUOC_TINH = ['left', 'top', 'right', 'bottom', 'transform', 'opacity'] as const;

export interface BoTriNut {
  /** Áp bố trí đã lưu cho hướng màn hiện tại (gọi lại khi đổi cỡ / xoay). */
  apDung: () => void;
  /** Vào màn chỉnh. `xong` gọi khi người chơi Lưu hoặc Hủy. */
  moChinh: (xong?: () => void) => void;
  /** Xóa mọi chỉnh sửa (cả hai hướng màn). */
  khoiPhuc: () => void;
  hoSo: () => HoSoBoTri;
}

export const ganBoTriNut = (vung: HTMLElement, kho: Storage | null, dich: (s: string) => string, dangXoay: () => boolean): BoTriNut => {
  let hoSo = docBoTri(kho);
  const phanTu = (ma: MaNut) => vung.querySelector<HTMLElement>(CHON[ma]);
  const huong = () => huongMan(vung.offsetWidth, vung.offsetHeight);
  const datKieu = (el: HTMLElement, v: ViTriNut | undefined) => {
    if (!v) { for (const k of THUOC_TINH) el.style.removeProperty(k); return; }
    const k = kieuNut(v);
    for (const t of THUOC_TINH) el.style.setProperty(t, k[t]);
  };
  const apBoTri = (bt: BoTri) => { for (const ma of CAC_NUT) { const el = phanTu(ma); if (el) datKieu(el, bt[ma]); } };
  // Dấu khóa chạy (đợt 9 Q1, Z16): biến CSS đặt chỗ / cỡ dấu, data-* cho bộ đọc cần điều khiển (`dieu-khien.ts`).
  let khoaChay = docKhoaChay(kho);
  const apKhoa = (k: KhoaChay) => {
    const can = phanTu('can');
    if (!can) return;
    can.style.setProperty('--khoa-kc', k.kc.toFixed(2));
    can.style.setProperty('--khoa-co', k.co.toFixed(2));
    can.dataset.khoaKc = k.kc.toFixed(2);
    can.dataset.khoaCo = k.co.toFixed(2);
  };
  const apDung = () => { apBoTri(hoSo[huong()]); apKhoa(khoaChay); };

  /** Tâm hiện tại của nút theo tỉ lệ vùng chơi - đo bằng offset (không bị phép xoay 90 độ của vùng chơi làm lệch). */
  const tamHienTai = (ma: MaNut, el: HTMLElement, bt: BoTri): ViTriNut => {
    const daCo = bt[ma];
    if (daCo) return daCo;
    let x = el.offsetWidth / 2;
    let y = el.offsetHeight / 2;
    for (let n: HTMLElement | null = el; n && n !== vung; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    return kepViTri({ cx: x / Math.max(1, vung.offsetWidth), cy: y / Math.max(1, vung.offsetHeight), co: 1, mo: MO_MAC_DINH });
  };

  let bang: HTMLElement | null = null;
  const moChinh = (xong?: () => void) => {
    if (bang) return;
    const h = huong();
    const nhap: BoTri = { ...hoSo[h] };
    let nhapKhoa: KhoaChay = { ...khoaChay };
    const coChamTruoc = vung.classList.contains('cham');
    vung.classList.add('chinh-nut', 'cham');
    let chon: MaNut = 'can';

    bang = document.createElement('div');
    bang.id = 'chinh-nut-bang';
    bang.setAttribute('role', 'dialog');
    bang.setAttribute('aria-label', dich('Chỉnh vị trí và cỡ nút'));
    bang.innerHTML = `
      <p class="cn-td">${dich('Kéo từng nút tới chỗ bạn muốn. Chọn một nút để đổi cỡ và độ mờ.')}</p>
      <p class="cn-bo" role="radiogroup" aria-label="${dich('Bộ nút đang chỉnh')}">
        <button type="button" role="radio" data-bo="di" aria-checked="true">${dich('Bộ nút đi bộ')}</button>
        <button type="button" role="radio" data-bo="lai" aria-checked="false">${dich('Bộ nút lái xe (kiểu nút)')}</button>
      </p>
      <p class="cn-chon" aria-live="polite"></p>
      <label>${dich('Cỡ')} <input type="range" class="cn-co" min="0.6" max="1.6" step="0.05" /></label>
      <label>${dich('Độ mờ')} <input type="range" class="cn-mo" min="0.3" max="1" step="0.05" /></label>
      <div class="cn-khoa">
        <label>${dich('Khoảng cách dấu khóa chạy')} <input type="range" class="cn-khoa-kc" min="${KC_KHOA_MIN}" max="${KC_KHOA_MAX}" step="0.05" /></label>
        <label>${dich('Cỡ dấu khóa chạy')} <input type="range" class="cn-khoa-co" min="${CO_KHOA_MIN}" max="${CO_KHOA_MAX}" step="0.05" /></label>
        <p class="tam">${dich('Kéo thẳng dấu khóa (hình ổ khóa trên cần) lên / xuống để đổi khoảng cách.')}</p>
      </div>
      <p class="hang-nut">
        <button type="button" class="cn-mac-dinh-1">${dich('Nút này về mặc định')}</button>
        <button type="button" class="cn-mac-dinh">${dich('Tất cả về mặc định')}</button>
        <button type="button" class="cn-huy">${dich('Hủy')}</button>
        <button type="button" class="nut-chinh cn-luu">${dich('Lưu')}</button>
      </p>`;
    vung.append(bang);
    const oCo = bang.querySelector<HTMLInputElement>('.cn-co')!;
    const oMo = bang.querySelector<HTMLInputElement>('.cn-mo')!;
    const oKhoa = bang.querySelector<HTMLElement>('.cn-khoa')!;
    const oKc = bang.querySelector<HTMLInputElement>('.cn-khoa-kc')!;
    const oCoKhoa = bang.querySelector<HTMLInputElement>('.cn-khoa-co')!;
    const veKhoa = () => { oKc.value = String(nhapKhoa.kc); oCoKhoa.value = String(nhapKhoa.co); apKhoa(nhapKhoa); };
    oKc.addEventListener('input', () => { nhapKhoa = kepKhoaChay({ ...nhapKhoa, kc: Number(oKc.value) }); apKhoa(nhapKhoa); });
    oCoKhoa.addEventListener('input', () => { nhapKhoa = kepKhoaChay({ ...nhapKhoa, co: Number(oCoKhoa.value) }); apKhoa(nhapKhoa); });
    const veChon = () => {
      for (const ma of CAC_NUT) phanTu(ma)?.classList.toggle('cn-dang-chon', ma === chon);
      bang!.querySelector('.cn-chon')!.textContent = `${dich('Đang chọn')}: ${dich(NHAN_NUT[chon])}`;
      const el = phanTu(chon);
      const v = el ? tamHienTai(chon, el, nhap) : null;
      oCo.value = String(v?.co ?? 1);
      oMo.value = String(v?.mo ?? MO_MAC_DINH);
      oKhoa.hidden = chon !== 'can';
      veKhoa();
    };
    const doiChon = (thuocTinh: 'co' | 'mo', gt: number) => {
      const el = phanTu(chon);
      if (!el) return;
      nhap[chon] = kepViTri({ ...tamHienTai(chon, el, nhap), [thuocTinh]: gt });
      datKieu(el, nhap[chon]);
    };
    // Hai bộ nút không bao giờ hiện cùng lúc khi chơi (kiểu lái nút THAY cần điều khiển) - chỉnh từng bộ cho khỏi đè nhau.
    const BO: Record<'di' | 'lai', MaNut[]> = { di: ['can', 'chay', 'nhay', 'coi'], lai: ['lai-trai', 'lai-phai', 'coi'] };
    const chonBo = (bo: 'di' | 'lai') => {
      vung.classList.toggle('cn-bo-lai', bo === 'lai');
      for (const b of bang!.querySelectorAll<HTMLButtonElement>('[data-bo]')) b.setAttribute('aria-checked', String(b.dataset.bo === bo));
      if (!BO[bo].includes(chon)) chon = BO[bo][0];
      veChon();
    };
    for (const b of bang.querySelectorAll<HTMLButtonElement>('[data-bo]')) b.addEventListener('click', () => chonBo(b.dataset.bo as 'di' | 'lai'));
    oCo.addEventListener('input', () => doiChon('co', Number(oCo.value)));
    oMo.addEventListener('input', () => doiChon('mo', Number(oMo.value)));

    // Kéo: bắt ở pha capture của vùng chơi để trình nghe của nút (đi, chạy, nhảy...) không bao giờ nhận được.
    let keo: { ma: MaNut; id: number; x: number; y: number; v: ViTriNut } | null = null;
    // Kéo DẤU KHOÁ (không phải cả cần): đổi khoảng cách dấu khóa theo trục dọc của cần.
    let keoKhoa: { id: number; x: number; y: number; k: KhoaChay; bk: number } | null = null;
    const maCua = (dich0: EventTarget | null): MaNut | null => {
      const el = dich0 instanceof Element ? dich0 : null;
      if (!el || el.closest('#chinh-nut-bang')) return null;
      return CAC_NUT.find((ma) => el.closest(CHON[ma])) ?? null;
    };
    const xuong = (e: PointerEvent) => {
      const ma = maCua(e.target);
      if (!ma) { if (!(e.target instanceof Element && e.target.closest('#chinh-nut-bang'))) { e.stopPropagation(); e.preventDefault(); } return; }
      e.stopPropagation(); e.preventDefault();
      const el = phanTu(ma)!;
      chon = ma;
      if (ma === 'can' && e.target instanceof Element && e.target.closest('[data-can-khoa]')) {
        keoKhoa = { id: e.pointerId, x: e.clientX, y: e.clientY, k: { ...nhapKhoa }, bk: (el.getBoundingClientRect().width || el.offsetWidth) / 2 };
        try { vung.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ }
        veChon();
        return;
      }
      keo = { ma, id: e.pointerId, x: e.clientX, y: e.clientY, v: tamHienTai(ma, el, nhap) };
      try { vung.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ }
      veChon();
    };
    const di = (e: PointerEvent) => {
      if (keoKhoa && keoKhoa.id === e.pointerId) {
        e.stopPropagation();
        const [, dy] = doiTruc(e.clientX - keoKhoa.x, e.clientY - keoKhoa.y, dangXoay());
        nhapKhoa = keoKhoaChay(keoKhoa.k, dy, keoKhoa.bk);
        veKhoa();
        return;
      }
      if (!keo || keo.id !== e.pointerId) return;
      e.stopPropagation();
      const [dx, dy] = doiTruc(e.clientX - keo.x, e.clientY - keo.y, dangXoay());
      const v = doiNut(keo.v, dx, dy, vung.offsetWidth, vung.offsetHeight);
      nhap[keo.ma] = v;
      datKieu(phanTu(keo.ma)!, v);
    };
    const len = (e: PointerEvent) => {
      if (keoKhoa && keoKhoa.id === e.pointerId) { e.stopPropagation(); keoKhoa = null; }
      if (keo && keo.id === e.pointerId) { e.stopPropagation(); keo = null; }
    };
    const chanSuKien = (e: Event) => { if (maCua(e.target)) e.stopPropagation(); };
    vung.addEventListener('pointerdown', xuong, true);
    vung.addEventListener('pointermove', di, true);
    vung.addEventListener('pointerup', len, true);
    vung.addEventListener('pointercancel', len, true);
    for (const sk of ['click', 'pointerleave', 'lostpointercapture']) vung.addEventListener(sk, chanSuKien, true);

    const dong = (luu: boolean) => {
      vung.removeEventListener('pointerdown', xuong, true);
      vung.removeEventListener('pointermove', di, true);
      vung.removeEventListener('pointerup', len, true);
      vung.removeEventListener('pointercancel', len, true);
      for (const sk of ['click', 'pointerleave', 'lostpointercapture']) vung.removeEventListener(sk, chanSuKien, true);
      if (luu) { hoSo = { ...hoSo, [h]: nhap }; luuBoTri(kho, hoSo); khoaChay = nhapKhoa; luuKhoaChay(kho, khoaChay); }
      for (const ma of CAC_NUT) phanTu(ma)?.classList.remove('cn-dang-chon');
      vung.classList.remove('chinh-nut', 'cn-bo-lai');
      if (!coChamTruoc) vung.classList.remove('cham');
      bang?.remove();
      bang = null;
      apDung();
      xong?.();
    };
    bang.querySelector('.cn-luu')!.addEventListener('click', () => dong(true));
    bang.querySelector('.cn-huy')!.addEventListener('click', () => dong(false));
    bang.querySelector('.cn-mac-dinh-1')!.addEventListener('click', () => {
      delete nhap[chon]; const el = phanTu(chon); if (el) datKieu(el, undefined);
      if (chon === 'can') nhapKhoa = kepKhoaChay(null);
      veChon();
    });
    bang.querySelector('.cn-mac-dinh')!.addEventListener('click', () => { for (const ma of CAC_NUT) delete nhap[ma]; nhapKhoa = kepKhoaChay(null); apBoTri(nhap); veChon(); });
    apBoTri(nhap);
    veChon();
    bang.querySelector<HTMLButtonElement>('.cn-luu')!.focus();
  };

  const khoiPhuc = () => { hoSo = { v: 1, ngang: {}, doc: {} }; luuBoTri(kho, hoSo); khoaChay = kepKhoaChay(null); luuKhoaChay(kho, null); apDung(); };
  apDung();
  return { apDung, moChinh, khoiPhuc, hoSo: () => hoSo };
};
