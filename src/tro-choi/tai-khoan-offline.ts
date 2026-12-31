/** CÀI ỨNG DỤNG (G4), DỮ LIỆU OFFLINE (E3, Cache API), TÀI KHOẢN (E1: khách / Google), Outbox sự kiện điểm, phòng nhiều người. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { docHoSoCk } from '../loi/ho-so-cong-khai';
import { nenTaiNgam } from '../loi/thiet-bi';
import { maChiaSe } from '../loi/nhan-vat-v2';
import { taoNhieuNguoi } from '../giao-dien/nhieu-nguoi';
import { t } from '../loi/ngon-ngu';
import { LA_APP } from '../nen-tang';
import type { NguCanh } from './ngu-canh';
declare const __PHIEN_BAN__: string;

export const khoiTaiKhoanOffline = (nc: NguCanh) => {
  const { hoi, kho, tenGpu, doDau, thamSo, kiosk, PHONG_URL } = nc;
  // ---- Cài ứng dụng (PWA, đợt 4 Phase G4): trình duyệt phát `beforeinstallprompt` ngay khi nạp trang - giữ lại, hiện nút trong
  // thẻ "Dữ liệu và riêng tư". iOS không có sự kiện này: hướng dẫn "Thêm vào Màn hình chính".
  {
    let moiCai: (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null = null;
    const dangCai = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as any).standalone === true;
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); moiCai = e as typeof moiCai; hoi('#cai-ung-dung-hang').hidden = false; });
    hoi('#cai-ung-dung').addEventListener('click', async () => {
      if (!moiCai) return;
      await moiCai.prompt();
      const kq = await moiCai.userChoice;
      if (kq.outcome === 'accepted') { hoi('#cai-ung-dung-hang').hidden = true; nc.bao(t('Đã cài ứng dụng.')); }
      moiCai = null;
    });
    addEventListener('appinstalled', () => { hoi('#cai-ung-dung-hang').hidden = true; });
    hoi('#cai-ios').hidden = dangCai || !/iPhone|iPad|iPod/.test(navigator.userAgent);
  }
  // ---- Dữ liệu offline (đợt 4 Phase E3): gói trong Cache API (bộ đệm riêng `ban-do-3d-goi`, sw.js tìm thấy qua caches.match). Module nạp trễ khi mở thẻ; đã cài gói thì
  // tự cập nhật nền (sau khi trang chạy ổn) khi có bản phát hành mới - áp dụng ở lần mở trang sau, không tráo mã giữa ván.
  // App Android: mọi tệp đã nằm trong APK, không có gói nào để tải.
  if ('caches' in window && !kiosk && !LA_APP) {
    const nap = () => Promise.all([import('../giao-dien/goi-offline'), fetch('/offline-manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
    // Giao diện thẻ "Dữ liệu và riêng tư" ở module nạp trễ (giữ gói khởi động dưới trần 300 kB).
    const theDuLieu = () => import('../giao-dien/the-du-lieu').then((m) => m.ganTheDuLieu({ hoi, t, bao: nc.bao, kho, nap }));
    // Đợt 9 Q4 (Z26): TẢI NGẦM mọi gói offline (không hộp thoại) khi Wi-Fi / mạng không đo lưu lượng - bắt đầu 20 giây sau khi vào
    // (để phần đang cần tải trước), dừng ngay khi đổi sang 4G / bật Tiết kiệm dữ liệu / tắt công tắc; lần sau tải tiếp phần thiếu.
    const oTaiNgam = hoi<HTMLInputElement>('#tai-ngam');
    try { oTaiNgam.checked = kho?.getItem('ban-do-3d.tai-ngam') !== '0'; } catch { /* riêng tư */ }
    oTaiNgam.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.tai-ngam', oTaiNgam.checked ? '1' : '0'); } catch { /* riêng tư */ } if (oTaiNgam.checked) void taiNgam(); });
    const duocTaiNgam = () => nenTaiNgam((navigator as any).connection, window.matchMedia('(pointer: coarse)').matches, !oTaiNgam.checked) && navigator.onLine;
    let dangTaiNgam = false;
    const taiNgam = async () => {
      if (dangTaiNgam || !('caches' in window) || !duocTaiNgam()) return;
      dangTaiNgam = true;
      try {
        const [m, tho] = await nap();
        const dm = m.docDanhMuc(tho);
        if (!dm) return;
        const ql = m.taoQuanLyGoi({ caches, fetch: (...a) => fetch(...a), goc: location.origin });
        let xong = true;
        for (const g of dm.goi) if ((await ql.tai(g, () => {}, () => !duocTaiNgam())) !== 'xong') { xong = false; break; }
        if (xong) { try { kho?.setItem('ban-do-3d.offline-ban', dm.ban); } catch { /* riêng tư */ } void ql.donCu(dm); }
        trangThaiTaiNgam = xong ? 'xong' : 'dung';
      } catch { trangThaiTaiNgam = 'loi'; } finally { dangTaiNgam = false; }
    };
    let trangThaiTaiNgam: 'chua' | 'xong' | 'dung' | 'loi' = 'chua';
    (window as any).__thietBi = () => ({ gpu: tenGpu, muc: nc.muc, doDau: [...doDau], luaChon: nc.luaChon });
    (window as any).__taiNgam = () => ({ duoc: duocTaiNgam(), dang: dangTaiNgam, trang: trangThaiTaiNgam });
    if (!kiosk) window.setTimeout(() => { void taiNgam(); }, Number(thamSo.get('tai-ngam-sau') ?? 20000));
    (navigator as any).connection?.addEventListener?.('change', () => { void taiNgam(); });
    hoi('#cd-the-du-lieu').addEventListener('click', () => { void theDuLieu().then((x) => x.veOffline()); });
    // Cập nhật nền: đã từng cài gói và bản phát hành đổi -> tải phần đổi sau 30 s (không tranh băng thông lúc vào game).
    let banDaCai: string | null = null; try { banDaCai = kho?.getItem('ban-do-3d.offline-ban') ?? null; } catch { /* riêng tư */ }
    if (banDaCai) setTimeout(async () => {
      const [m, tho] = await nap();
      const dm = m.docDanhMuc(tho);
      if (!dm || dm.ban === banDaCai || !navigator.onLine) return;
      const ql = m.taoQuanLyGoi({ caches, fetch: (...a) => fetch(...a), goc: location.origin });
      let xong = true;
      for (const g of dm.goi) if ((await ql.tai(g, () => {}, () => false)) !== 'xong') xong = false;
      if (xong) { try { kho?.setItem('ban-do-3d.offline-ban', dm.ban); } catch { /* riêng tư */ } void ql.donCu(dm); }
    }, 30_000);
  }
  /** Ghi một sự kiện điểm vào Outbox (đợt 4 Phase E2) - gán thật ở khối Tài khoản bên dưới. */
  const oTen = hoi<HTMLInputElement>('#nv-ten');
  try { oTen.value = kho?.getItem('ban-do-3d.ten') ?? ''; } catch { /* riêng tư */ }
  oTen.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.ten', oTen.value.slice(0, 20)); kho?.setItem('ban-do-3d.ten-tu-sua', '1'); } catch { /* riêng tư */ } });
  // ---- Tài khoản (đợt 4 Phase E1): khách = thiết bị (cookie HttpOnly của máy chủ trò chơi); Google tùy chọn. Không chặn khởi động.
  {
    const trangThaiTk = hoi('#tk-trang-thai');
    const oTb = hoi<HTMLInputElement>('#tk-ten-thiet-bi');
    const nutGg = hoi<HTMLButtonElement>('#tk-google');
    const nutRa = hoi<HTMLButtonElement>('#tk-dang-xuat');
    // B3: 403 có `x-chan` = IP / quốc gia bị chặn ở studio -> màn "Kết nối bị chặn" (module nạp trễ). AN-A: `x-chan-tb` = mã thiết bị.
    const goi = (duong: string, init: RequestInit = {}): Promise<any> => LA_APP ? Promise.resolve(null) : fetch(duong, { credentials: 'same-origin', ...init, headers: { 'content-type': 'application/json', ...(init.headers ?? {}) } })
      .then(async (r) => {
        if (r.status === 403 && (r.headers.get('x-chan') || r.headers.get('x-chan-tb'))) { const j: unknown = await r.json().catch(() => null); void import('../giao-dien/ket-noi-bi-chan').then((m) => { const tt = m.docThongTinChan(j); if (tt) m.hienKetNoiBiChan(tt, t); }); return null; }
        return r.ok ? ((await r.json()) as { data?: any }).data ?? null : null;
      }).catch(() => null);
    const tenMacDinh = () => { const u = navigator.userAgent; return /iPhone|Android.*Mobile/.test(u) ? 'Điện thoại' : /iPad|Tablet|Android/.test(u) ? 'Máy tính bảng' : 'Máy tính'; };
    const ve = (d: { thietBi: { ten: string } | null; taiKhoan: { ten: string | null } | null; google: boolean } | null) => {
      if (!d) { trangThaiTk.textContent = t('Máy chủ tài khoản chưa trả lời - vẫn chơi bình thường với tư cách khách.'); nutGg.disabled = true; return; }
      if (d.thietBi) oTb.value = d.thietBi.ten;
      trangThaiTk.textContent = d.taiKhoan ? `${t('Đã đăng nhập Google')}: ${d.taiKhoan.ten ?? ''}` : t('Bạn đang chơi với tư cách khách.');
      nutGg.hidden = Boolean(d.taiKhoan); nutRa.hidden = !d.taiKhoan;
      nutGg.disabled = !d.google;
      nutGg.title = d.google ? '' : t('Đăng nhập Google chưa được bật trên máy chủ.');
      // Tên nhân vật TỰ ĐIỀN từ tài khoản chỉ khi người chơi chưa tự sửa; luôn xóa / sửa lại được.
      let tuSua = false; try { tuSua = kho?.getItem('ban-do-3d.ten-tu-sua') === '1'; } catch { /* riêng tư */ }
      if (d.taiKhoan?.ten && !tuSua && !oTen.value) { oTen.value = d.taiKhoan.ten.slice(0, 20); try { kho?.setItem('ban-do-3d.ten', oTen.value); } catch { /* riêng tư */ } }
    };
    // Q1: lần mở trò chơi đầu gửi kèm phiên bản (studio lọc người chơi theo phiên bản; chỉ phần SemVer, không build / commit).
    if (!kiosk) void goi(`/api/toi?v=${/\d+\.\d+\.\d+/.exec(__PHIEN_BAN__)?.[0] ?? ''}`).then(async (d) => {
      if (d && !d.thietBi) { await goi('/api/thiet-bi', { method: 'POST', body: JSON.stringify({ ten: tenMacDinh() }) }); d = await goi('/api/toi'); }
      ve(d);
    });
    hoi('#tk-luu-thiet-bi').addEventListener('click', async () => {
      const r = await goi('/api/thiet-bi', { method: 'POST', body: JSON.stringify({ ten: oTb.value }) });
      if (r?.thietBi) { oTb.value = r.thietBi.ten; nc.bao(t('Đã lưu tên thiết bị.')); }
    });
    nutGg.addEventListener('click', () => { window.location.href = '/api/dang-nhap/google'; });
    // ---- Điểm / cửa hàng / xếp hạng (đợt 4 Phase E2): module nạp trễ khi mở thẻ Tài khoản.
    const veDiem = () => import('../giao-dien/the-tai-khoan').then(async (m) => {
      void m.veDiem({ hoi, t, bao: nc.bao, goi });
      const toi = await goi('/api/toi');
      m.veToCao({ hoi, t, bao: nc.bao, goi, danhSach: () => nhieuNguoi.danhSach(), khoa: toi?.khoa ?? nhieuNguoi.biKhoa() });
    });
    hoi('#cd-the-tai-khoan').addEventListener('click', () => { void outbox?.gui().then(veDiem); });
    // ---- Outbox sự kiện (nạp trễ). `ghiSuKien` gọi trước khi Outbox sẵn sàng thì xếp tạm trong bộ nhớ.
    let outbox: Awaited<ReturnType<typeof import('../giao-dien/outbox')['taoOutbox']>> | null = null;
    const choGhi: Array<Record<string, unknown>> = [];
    nc.ghiSuKien = (s) => { if (kiosk || LA_APP) return; if (outbox) void outbox.them(s as never); else choGhi.push(s); };
    if (!kiosk && !LA_APP) void import('../giao-dien/outbox').then(({ taoOutbox }) => {
      outbox = taoOutbox(async (lo) => goi('/api/su-kien', { method: 'POST', body: JSON.stringify({ suKien: lo }) }));
      for (const s of choGhi.splice(0)) void outbox.them(s as never);
      const guiNgay = () => { void outbox?.gui(); };
      setTimeout(guiNgay, 4000);
      addEventListener('online', guiNgay);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') guiNgay(); });
      setInterval(guiNgay, 60_000);
    });
    nutRa.addEventListener('click', async () => { await goi('/api/dang-xuat', { method: 'POST', body: '{}' }); ve(await goi('/api/toi')); });
    const kq = thamSo.get('dang-nhap');
    if (kq === 'ok') setTimeout(() => nc.bao(t('Đăng nhập Google thành công.')), 1500);
    else if (kq === 'loi') setTimeout(() => nc.bao(t('Đăng nhập Google chưa thành công - thử lại sau.')), 1500);
  }
  // Đợt 5 P4: gửi kèm MÃ NHÂN VẬT v2 - người khác dựng đúng nhân vật đã tạo bằng mô hình thật (ngân sách theo mức đồ họa).
  // NV1: + hồ sơ công khai (tuổi / loại hình / quê quán tự khai) - đọc lại từ thiết bị mỗi lần gửi (chào / đổi hình).
  const nhieuNguoi = taoNhieuNguoi(PHONG_URL, () => oTen.value, () => nc.cauHinhNv, () => maChiaSe(nc.cauHinhNv), () => docHoSoCk(nc.kho));
  return { nhieuNguoi };
};
