/** BẢNG PHẢI: Nền, Lớp dữ liệu, Vấn đề, Thay đổi, Lịch sử, Phiên bản, Nhập / xuất, Phím tắt, Khác. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { ldCua } from '../loi/luoc-do-form';
import * as THREE from 'three';
import { diTruPatch, type ThaoTac } from '../loi/the-gioi-patch';
import { demDoi, dsThaoTac, soSanhPhienBan, truongDoi, type DoiTuongDoi } from '../loi/phien-ban';
import { GOC_TRO_CHOI, NGUON_STUDIO } from '../loi/ten-mien';
import * as CN from '../loi/chon-nhieu';
import { kiemDeXuat } from '../loi/vung-the-gioi';
import { sangCanh, sangLonLat } from '../loi/toa-do';
import * as TS from './trinh-sua';
import { hoi, nut, oChon, oChu, oSo, oTich, tao, taiVe } from './dom';
import { metMoiDiemAnh } from '../ban-do/khung-nhin';
import { api, kho, MAU_VUNG, NHAN_CAP, NHAN_CAP_CHON, NHAN_VUNG } from './chung';
import type { NguCanh } from './ngu-canh';
import { khoiCayLoai } from './cay-loai';

export const khoiBangPhai = (nc: NguCanh) => {
  // ================================================================ bảng phải
  const moBangPhai = (ten: string | null) => {
    nc.bangPhai = nc.bangPhai === ten ? null : ten;
    hoi('#phai').hidden = !nc.bangPhai;
    // ST1 (a): mở một bảng phụ thì bảng hiện đầy đủ (bỏ trạng thái thu gọn của tab ngoài mép).
    if (nc.bangPhai) hoi('#phai').classList.remove('thu-gon');
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bang]')) b.setAttribute('aria-pressed', String(b.dataset.bang === nc.bangPhai));
    nc.ribbon.datBang(nc.bangPhai);
    nc.veBangPhai();
    requestAnimationFrame(() => nc.kn.coGian());
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bang]')) b.addEventListener('click', () => moBangPhai(b.dataset.bang!));
  hoi('#phai-dong').addEventListener('click', () => moBangPhai(null));
  let deXuatNhan: ThaoTac[] = [];
  nc.veBangPhai = () => {
    if (!nc.bangPhai) return;
    const tieuDe: Record<string, string> = { 'nhap-xuat': 'Nhập / Xuất', 'phien-ban': 'Phiên bản đã xuất bản', 'luoc-do': 'Lược đồ & Danh mục', cay: 'Cây đối tượng', 'goc-nhin': 'Góc nhìn đã lưu', nen: 'Nền bản đồ', 'du-lieu': 'Lớp dữ liệu', 'van-de': 'Vấn đề', 'thay-doi': 'Thay đổi', 'lich-su': 'Lịch sử thao tác', phim: 'Phím tắt', khac: 'Công cụ khác' };
    hoi('#phai-tieu-de').textContent = tieuDe[nc.bangPhai] ?? '';
    const t = hoi('#phai-than');
    if (nc.bangPhai === 'nhap-xuat') {
      // ---- Đợt 9 Q19: NHẬP GIS / XUẤT GeoJSON, DXF, GLB, PNG, PDF + đường bay camera (`nhap-xuat.ts`, nạp trễ).
      t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang nạp...' }));
      void import('./nhap-xuat').then(({ taoNhapXuat }) => {
        nc.nhapXuat ??= taoNhapXuat({
          ds: () => nc.ds, apLenh: nc.apLenh, bao: nc.bao, sangCanh: (lon, lat) => sangCanh(lon, lat, nc.gocUtm), sangLonLat: (x, z) => sangLonLat(x, z, nc.gocUtm), gocUtm: nc.gocUtm,
          duongHien: () => nc.duongHien, nhaHien: () => nc.nhaHien.map((x) => ({ id: x.id, n: { vong: x.n.vong, cao: x.n.cao } })), diaDanh: () => nc.diaDanh,
          ve: nc.ve, may: nc.may, canh: nc.canh, dk: nc.dk, metMoiDiemAnh: () => metMoiDiemAnh(nc.may, nc.dk.target, nc.khung.clientHeight), phuongVi: () => nc.kn.phuongVi(),
          nhom: () => [{ ten: 'duong', o: nc.luoiDuong }, { ten: 'nha', o: nc.nhaLuoi }, { ten: 'cong-trinh-tham-so', o: nc.nhomCtts }, { ten: 'ha-tang', o: nc.nhomHt }, { ten: 'mo-hinh', o: nc.nhomThem }, { ten: 'rai', o: nc.nhomRai }],
          MAU: { duong: '#4b5563', nha: '#b45309', vung: MAU_VUNG, haTang: '#0284c7' }, NHAN_VUNG, NHAN_CAP: NHAN_CAP_CHON,
        });
        const veLai = () => { if (nc.bangPhai === 'nhap-xuat') t.replaceChildren(...nc.nhapXuat!.bang(veLai, (an) => document.body.classList.toggle('an-giao-dien', an))); };
        veLai();
      });
    } else if (nc.bangPhai === 'phien-ban') {
      // ---- Đợt 9 Q18 (W4.5): PHIÊN BẢN đánh số - so sánh theo đối tượng (với nháp / với bản đang dùng), khôi phục (quản trị).
      // ---- E5 (29/11): tích HAI bản bất kỳ để so trực tiếp + mở từng đối tượng xem TRƯỚC / SAU theo trường.
      t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang tải...' }));
      void (async () => {
        const r = await api<Array<{ bam: string; so: number | null; luc: string; nguoi: string; ghiChu: string | null; moiNhat: number; co: number }>>('/api/studio/the-gioi');
        if (!r.ok || !r.data) { t.replaceChildren(tao('p', { lop: 'loi', textContent: r.message ?? 'Không đọc được danh sách phiên bản.' })); return; }
        const ketQua = tao('div', { lop: 'o' });
        const ds = r.data;
        const nhanBan = (bam: string) => { const g = ds.find((x) => x.bam === bam); return g ? `#${g.so ?? '?'}` : bam.slice(0, 8); };
        const dsCua = async (bam: string) => { const g = await api<{ patch: unknown }>(`/api/studio/the-gioi/${bam}`); return dsThaoTac(diTruPatch(g.data?.patch)?.patch); };
        const nhan = { them: 'Thêm', xoa: 'Xóa', sua: 'Sửa' } as const;
        /** E5: một kết quả so sánh - đếm theo kiểu + mở từng đối tượng xem TRƯỚC / SAU theo trường. */
        const veDoi = (tieuDe: string, doi: readonly DoiTuongDoi[]) => {
          const d = demDoi(doi);
          ketQua.replaceChildren(
            tao('h3', { textContent: `${tieuDe}: ${doi.length} đối tượng đổi (${d.them} thêm, ${d.sua} sửa, ${d.xoa} xóa)` }),
            tao('ul', { lop: 'ds-cay' }, ...doi.slice(0, 200).map((x) => {
              const li = tao('li', {}, tao('span', { lop: `nhan-doi ${x.kieu}`, textContent: nhan[x.kieu] }), tao('span', { lop: 'ten-cay', textContent: `${TS.NHAN_LOAI[x.loai as ThaoTac['loai']] ?? x.loai} ${x.ma}` }));
              const td = truongDoi(x);
              if (td.length) li.append(tao('details', {}, tao('summary', { textContent: `${td.length} trường đổi` }),
                tao('table', { lop: 'bang' }, tao('tr', {}, tao('th', { textContent: 'Trường' }), tao('th', { textContent: 'Trước' }), tao('th', { textContent: 'Sau' })),
                  ...td.map((f) => tao('tr', {}, tao('td', { textContent: f.khoa }), tao('td', { textContent: f.truoc ?? '(không có)' }), tao('td', { textContent: f.sau ?? '(không có)' }))))));
              li.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('details')) return; if (nc.opCua(x.ma)) nc.datChon({ kieu: 'tao', id: x.ma }, true); });
              return li;
            })),
            doi.length > 200 ? tao('p', { lop: 'tam', textContent: `... còn ${doi.length - 200} đối tượng nữa (mở "Thay đổi" để xem theo nhóm).` }) : '');
        };
        const soSanh = async (bam: string, voi: 'nhap' | 'dang-dung') => veDoi(`${nhanBan(bam)} so với bản ${voi === 'nhap' ? 'NHÁP' : 'ĐANG DÙNG'}`, soSanhPhienBan(await dsCua(bam), voi === 'nhap' ? nc.ds : nc.banPhat?.ds ?? []));
        // E5 (W4.5 "so sánh hai phiên bản"): tích HAI bản bất kỳ rồi so trực tiếp - trước đây chỉ so được với nháp / bản đang dùng.
        const daChon = new Set<string>();
        // Luôn so theo THỨ TỰ THỜI GIAN (bản cũ -> bản mới) bất kể tích bản nào trước, để "thêm / xóa" đọc đúng chiều.
        const nutHai = nut('So sánh hai bản đã tích', () => {
          const [a, b] = [...daChon].map((x) => ds.find((g) => g.bam === x)!).sort((x, y) => (x.so ?? 0) - (y.so ?? 0));
          void (async () => { const [x, y] = await Promise.all([dsCua(a.bam), dsCua(b.bam)]); veDoi(`${nhanBan(a.bam)} -> ${nhanBan(b.bam)}`, soSanhPhienBan(x, y)); })();
        }, 'nho');
        nutHai.disabled = true;
        t.replaceChildren(
          tao('table', { lop: 'bang' }, ...ds.map((g) => {
            const tich = tao('input', { type: 'checkbox', title: `Tích hai bản rồi bấm "So sánh hai bản đã tích"` });
            tich.addEventListener('change', () => {
              if (tich.checked && daChon.size >= 2) { tich.checked = false; nc.bao('Chỉ so hai bản một lượt - bỏ tích một bản trước.'); return; }
              if (tich.checked) daChon.add(g.bam); else daChon.delete(g.bam);
              nutHai.disabled = daChon.size !== 2;
            });
            return tao('tr', {}, tao('td', {}, tich),
              tao('td', { textContent: `#${g.so ?? '?'}` }), tao('td', { textContent: `${g.luc} · ${g.nguoi}${g.ghiChu ? ` · ${g.ghiChu}` : ''}${g.moiNhat ? ' · ĐANG DÙNG' : ''}` }),
              tao('td', {}, nut('So với nháp', () => void soSanh(g.bam, 'nhap'), 'nho'), g.moiNhat ? '' : nut('So với bản đang dùng', () => void soSanh(g.bam, 'dang-dung'), 'nho'),
                !g.moiNhat && nc.vaiTro.includes('quan-tri') ? nut('Khôi phục', async () => { if (!window.confirm(`Đưa trò chơi về phiên bản #${g.so}? (Bản hiện tại vẫn giữ, khôi phục lại được.)`)) return; const k = await api(`/api/studio/the-gioi/${g.bam}/moi-nhat`, 'POST', {}); nc.bao(k.ok ? `Đã khôi phục phiên bản #${g.so}.` : k.message ?? 'Không khôi phục được.'); nc.veBangPhai(); }, 'nho nguy') : ''));
          })),
          tao('div', { lop: 'hang' }, nutHai),
          ketQua);
      })();
    } else if (nc.bangPhai === 'luoc-do') {
      // ---- ST7: lược đồ form + danh mục chuyển sang trang quản trị "Lược đồ & Danh mục" (có phiên bản, xem trước di trú, hoàn tác).
      const ld = ldCua(nc.luocDo, 'dia-danh');
      t.replaceChildren(
        tao('p', { lop: 'tam', textContent: `Lược đồ Địa danh: ${ld.truong.length} trường (${ld.truong.filter((x) => !x.loi).length} tùy biến), ${ld.nhom.length} nhóm.` }),
        tao('p', { lop: 'tam', textContent: 'Sửa trường, bố cục form, danh mục dropdown ở trang quản trị (vai Quản trị) - có xem trước di trú và hoàn tác.' }),
        tao('a', { href: '/luoc-do', target: '_blank', rel: 'noopener', textContent: 'Mở "Lược đồ & Danh mục" ↗' }),
      );
    } else if (nc.bangPhai === 'cay') {
      // ---- Đợt 9 Q16 (W4.4): OUTLINER - nhóm theo thư mục (`nhom`) rồi theo loại; ẩn / khóa / bấm = chọn + bay tới / nhấp đúp = đổi tên.
      const tim = tao('input', { type: 'search', placeholder: 'Lọc theo tên / mã / thẻ...', value: nc.timCay, lop: 'tim-tn' });
      tim.addEventListener('input', () => { nc.timCay = tim.value; nc.veBangPhai(); requestAnimationFrame(() => { const e = document.querySelector<HTMLInputElement>('#phai-than .tim-tn'); e?.focus(); e?.setSelectionRange(nc.timCay.length, nc.timCay.length); }); });
      const loai = [...new Set(nc.ds.filter(CN.laOpTao).map((x) => x.loai))];
      const chonLoai = oChon('Loại', nc.locCay, { '': 'Tất cả', ...Object.fromEntries(loai.map((l) => [l, TS.NHAN_LOAI[l]])) } as Record<string, string>, (v) => { nc.locCay = v; nc.veBangPhai(); });
      const k = nc.timCay.trim().toLowerCase();
      const dsCay = nc.ds.filter(CN.laOpTao).filter((x) => (!nc.locCay || x.loai === nc.locCay) && (!k || nc.tenOp(x).toLowerCase().includes(k) || x.id.includes(k) || ((x as { the?: string[] }).the ?? []).some((q) => q.includes(k))));
      const nhom = new Map<string, ThaoTac[]>();
      for (const x of dsCay) { const g = (x as { nhom?: string }).nhom ? `📁 ${(x as { nhom?: string }).nhom}` : TS.NHAN_LOAI[x.loai]; (nhom.get(g) ?? nhom.set(g, []).get(g)!).push(x); }
      const dang = new Set(nc.idDangChon());
      const dong = (x: ThaoTac) => {
        const an = nc.anDT.has(x.id); const kh = nc.khoaDT.has(x.id);
        const ten = tao('span', { lop: 'ten-cay', textContent: nc.tenOp(x), title: `${x.id} - bấm: chọn + bay tới; nhấp đúp: đổi tên` });
        ten.addEventListener('click', () => { if (an) { nc.bao('Đối tượng đang ẩn - bấm "Hiện" trước.'); return; } nc.datCongCu('chon'); nc.datChon({ kieu: 'tao', id: x.id }, true); });
        ten.addEventListener('dblclick', () => { const v = window.prompt('Tên mới', nc.tenOp(x)); if (v !== null) nc.apLenh(TS.suaThuocTinh(nc.ds, x.id, { ten: v.trim() || undefined })); });
        const li = tao('li', { lop: `${dang.has(x.id) ? 'dang-chon' : ''}${an ? ' an' : ''}`, draggable: true },
          nut(an ? 'Hiện' : 'Ẩn', () => { if (an) nc.anDT.delete(x.id); else nc.anDT.add(x.id); nc.luuBo(); if (!an && dang.has(x.id)) nc.datChon(null); nc.apDs(nc.ds); nc.veBangPhai(); }, 'nho', an ? 'Hiện lại trong studio' : 'Ẩn trong studio (không đổi gói)'),
          nut(kh ? 'Mở' : 'Khóa', () => { if (kh) nc.khoaDT.delete(x.id); else nc.khoaDT.add(x.id); nc.luuBo(); nc.veBangPhai(); }, 'nho', kh ? 'Mở khóa' : 'Khóa: không chọn / kéo được trên bản đồ'),
          ten);
        li.addEventListener('dragstart', (e) => e.dataTransfer?.setData('text/x-op', x.id));
        return li;
      };
      const nhomEl = [...nhom].sort((a, b) => a[0].localeCompare(b[0])).map(([ten, xs]) => {
        const sum = tao('summary', { textContent: `${ten} (${xs.length})` });
        // Kéo một dòng thả lên tiêu đề thư mục = đưa vào thư mục đó.
        sum.addEventListener('dragover', (e) => { if (ten.startsWith('📁')) e.preventDefault(); });
        sum.addEventListener('drop', (e) => { const id = e.dataTransfer?.getData('text/x-op'); if (id && ten.startsWith('📁')) nc.apLenh(CN.datNhom(nc.ds, [id], ten.slice(2).trim())); });
        return tao('details', { open: xs.length <= 40 || Boolean(k) }, sum, tao('ul', { lop: 'ds-cay' }, ...xs.slice(0, 300).map(dong), xs.length > 300 ? tao('li', { lop: 'tam', textContent: `... và ${xs.length - 300} nữa - lọc để thu hẹp.` }) : ''));
      });
      t.replaceChildren(tim, chonLoai,
        tao('div', { lop: 'hang' },
          nut('Cô lập phần đang chọn', () => { const giu = new Set(nc.idDangChon()); if (!giu.size) { nc.bao('Chọn đối tượng trước.'); return; } for (const x of nc.ds) if (CN.laOpTao(x) && !giu.has(x.id)) nc.anDT.add(x.id); nc.luuBo(); nc.apDs(nc.ds); nc.veBangPhai(); }, 'nho'),
          nut('Hiện tất cả', () => { nc.anDT.clear(); nc.luuBo(); nc.apDs(nc.ds); nc.veBangPhai(); }, 'nho'), nut('Mở khóa tất cả', () => { nc.khoaDT.clear(); nc.luuBo(); nc.veBangPhai(); }, 'nho'),
          nut('Thư mục từ phần đang chọn', () => { const v = window.prompt('Tên thư mục'); if (v) nc.apLenh(CN.datNhom(nc.ds, nc.idDangChon(), v)); }, 'nho')),
        tao('p', { lop: 'tam', textContent: `${dsCay.length} đối tượng · ${nc.anDT.size} ẩn · ${nc.khoaDT.size} khóa. Kéo một dòng thả lên tên thư mục để chuyển thư mục.` }),
        ...nhomEl);
    } else if (nc.bangPhai === 'goc-nhin') {
      // ---- Đợt 9 Q16 (W4.4 camera): góc nhìn đã lưu (trên máy này).
      const KHOA_GN = 'ban-do-3d.studio-goc-nhin';
      const ds2 = (() => { try { return JSON.parse(kho?.getItem(KHOA_GN) ?? '[]') as Array<{ ten: string; m: number[]; t: number[] }>; } catch { return []; } })();
      const luu = (x: typeof ds2) => { try { kho?.setItem(KHOA_GN, JSON.stringify(x)); } catch { /* riêng tư */ } nc.veBangPhai(); };
      t.replaceChildren(
        nut('Lưu góc nhìn hiện tại', () => { const ten = window.prompt('Tên góc nhìn', `Góc ${ds2.length + 1}`); if (ten) luu([...ds2, { ten, m: nc.may.position.toArray().map((v) => Math.round(v * 10) / 10), t: nc.dk.target.toArray().map((v) => Math.round(v * 10) / 10) }]); }, 'chinh'),
        tao('ul', { lop: 'ds-cay' }, ...ds2.map((g, i) => tao('li', {}, nut(`${i + 1}. ${g.ten}`, () => { nc.may.position.fromArray(g.m); nc.dk.target.fromArray(g.t); nc.dk.update(); }), nut('Xóa', () => luu(ds2.filter((_, j) => j !== i)), 'nho nguy')))),
        tao('p', { lop: 'tam', textContent: 'Alt + 1..9: gọi lại góc nhìn thứ 1..9.' }));
    } else if (nc.bangPhai === 'nen') {
      const chonNen = (v: typeof nc.nen, nhan: string) => { const i = tao('input', { type: 'radio', name: 'nen', checked: nc.nen === v }); i.addEventListener('change', () => { nc.nen = v; nc.dungLaiDat(); }); return tao('label', { lop: 'dong' }, i, nhan); };
      const sang = tao('input', { type: 'range', min: '0.4', max: '1.6', step: '0.05', value: String(nc.doSang) });
      sang.addEventListener('input', () => { nc.doSang = Number(sang.value); nc.apDoSang(); });
      t.replaceChildren(chonNen('ve-tinh', 'Ảnh vệ tinh (đã vá mây)'), chonNen('dia-hinh', 'Địa hình tô màu theo độ cao'), chonNen('xam', 'Nền xám (dễ nhìn đối tượng vẽ)'), chonNen('ban-do', 'Bản đồ (vẽ từ đường, nhà, nước, ranh giới của xã)'), tao('label', {}, 'Độ sáng nền', sang),
        // Đợt 9 Q19 (W4.4 P2): GIỜ TRONG NGÀY (hướng + màu nắng, màu trời) + SƯƠNG MÙ - chỉ để xem / chụp, không vào gói.
        (() => { const r = tao('input', { type: 'range', min: '5', max: '19', step: '0.25', value: String(nc.gioXem) }); r.addEventListener('input', () => { nc.gioXem = Number(r.value); nc.apGio(); }); return tao('label', {}, 'Giờ trong ngày (xem / chụp)', r); })(),
        oTich('Sương mù', Boolean(nc.canh.fog), (v) => { nc.canh.fog = v ? new THREE.Fog(nc.canh.background instanceof THREE.Color ? nc.canh.background.clone() : new THREE.Color('#9fc7e8'), 300, 4000) : null; }),
        (() => { const r = tao('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: String(nc.doDam) }); r.addEventListener('change', () => { nc.doDam = Number(r.value); if (nc.nen === 've-tinh') nc.dungLaiDat(); }); return tao('label', {}, 'Độ đậm ảnh vệ tinh (trộn xám)', r); })(),
        tao('p', { lop: 'tam', textContent: 'Ảnh vệ tinh 10 m mỗi điểm ảnh: nhà nhỏ khó thấy - phóng sát, đối chiếu bằng "Nhìn mặt đất" trên mô hình 3D.' }));
    } else if (nc.bangPhai === 'du-lieu') {
      const o = (k: keyof typeof nc.lop, nhan: string) => oTich(nhan, nc.lop[k], (v) => { nc.lop[k] = v; nc.apLop(k); });
      t.replaceChildren(
        o('nha', 'Nhà'), o('duong', 'Đường'), o('moHinh', 'Mô hình đặt thêm'), o('vung', 'Vùng'),
        o('diaDanh', 'Địa danh'), o('donVi', 'Cơ quan, đơn vị'), o('net', 'Nét địa hình'),
        o('haTang', 'Hạ tầng + hư hỏng'), o('nuoc', 'Hồ (chọn để chỉnh mực nước)'), o('ranh', 'Ranh giới xã (TẠM, chưa duyệt)'),
        o('luoi', 'Lưới ô 256 m (đơn vị lưu gói)'), o('congTrinh', 'Công trình (trụ sở, trường, chợ, chùa, cổng chào)'),
        khoiCayLoai(nc), // ST2 (a)
        nc.banThe.khoi(), // ST10
        tao('h3', { textContent: 'Độ mờ + khóa lớp' }),
        ...(([['nha', 'Nhà + công trình'], ['duong', 'Đường'], ['vung', 'Vùng'], ['moHinh', 'Mô hình đặt thêm'], ['haTang', 'Hạ tầng']] as const).map(([k, nhan]) => {
          const nhomL = (): THREE.Object3D[] => (k === 'nha' ? [nc.nhaLuoi, nc.nhomCtts] : k === 'duong' ? [nc.luoiDuong] : k === 'vung' ? [nc.nhomVung] : k === 'moHinh' ? [nc.nhomThem] : [nc.nhomHt]).filter((x): x is THREE.Object3D => Boolean(x));
          const r = tao('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: '1' });
          r.addEventListener('input', () => { const a = Number(r.value); for (const g of nhomL()) g.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat().filter(Boolean) as THREE.Material[]) { m.transparent = a < 1 || (m.userData.trongSuotGoc ??= m.transparent); m.opacity = a; } }); });
          return tao('div', { lop: 'hang' }, tao('span', { textContent: nhan, lop: 'nhan-lop' }), r, oTich('Khóa', nc.khoaLop.has(k), (v) => { if (v) nc.khoaLop.add(k); else nc.khoaLop.delete(k); }));
        })),
        tao('h3', { textContent: 'Bắt điểm khi vẽ (Alt giữ = tạm tắt)' }),
        ...(([['dau', 'Đầu đường'], ['dinh', 'Đỉnh'], ['canh', 'Trên cạnh'], ['giua', 'Giữa đoạn'], ['giao', 'Giao điểm'], ['vuong', 'Vuông góc với đường'], ['truc', 'Thẳng trục X / Z']] as const).map(([k, nhan]) => oTich(nhan, Boolean(nc.loaiBam[k]), (v) => { nc.loaiBam[k] = v; nc.luuLoaiBam(); }))),
        oSo('Bắt lưới khi vẽ (m, 0 = tắt)', nc.loaiBam.luoi ?? 0, (v) => { nc.loaiBam.luoi = Math.max(0, Math.min(100, v)) || undefined; nc.luuLoaiBam(); }, { min: 0, max: 100, buoc: 1 }),
      );
    } else if (nc.bangPhai === 'van-de') {
      if (!nc.vanDe.length) { t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Không có vấn đề nào. Bộ kiểm chạy lại sau mỗi thao tác.' })); return; }
      const ul = tao('ul', { lop: 'ds' });
      for (const v of [...nc.vanDe].sort((a, b) => (a.muc === b.muc ? 0 : a.muc === 'loi' ? -1 : 1))) ul.append(tao('li', {}, tao('span', { lop: v.muc === 'loi' ? 'loi-dot' : 'cb-dot' }), nut(v.tb, () => nc.bayToiVanDe(v), 'lien')));
      t.replaceChildren(tao('p', { lop: 'tam', textContent: 'Lỗi (đỏ) chặn xuất bản; cảnh báo (vàng) chỉ hỏi lại. Bấm để bay tới.' }), ul);
    } else if (nc.bangPhai === 'thay-doi') {
      const td = TS.soSanhGoi(nc.gocHt.ds, nc.ds);
      const ul = tao('ul', { lop: 'ds' });
      for (const x of td) {
        ul.append(tao('li', {}, tao('span', { lop: `kieu-${x.kieu}`, textContent: x.kieu === 'moi' ? 'Mới' : x.kieu === 'doi' ? 'Đổi' : 'Bỏ' }),
          nut(x.nhan, () => { if (nc.opCua(x.id)) nc.datChon({ kieu: 'tao', id: x.id }, true); else { const p = nc.viTriCua({ kieu: 'tao', id: x.id }); if (p) nc.kn.bayToi(p[0], p[1]); } }, 'lien'),
          nut('Hoàn', () => nc.apLenh(TS.hoanVeGoc(nc.gocHt.ds, nc.ds, x.id)), '', 'Trả về như bản đang phát hành')));
      }
      const chonTep = tao('input', { type: 'file', accept: '.json,application/json', hidden: true });
      chonTep.addEventListener('change', async () => {
        const f = chonTep.files?.[0]; if (!f) return;
        try { const p = diTruPatch(JSON.parse(await f.text())); if (!p) throw new Error('hong'); nc.apLenh(Object.values(p.patch.o).flat()); nc.bao(`Đã nạp "${f.name}"${p.hong ? ` (bỏ ${p.hong} thao tác hỏng)` : ''}.`); } catch { nc.bao('Tệp không phải gói thế giới hợp lệ.'); }
      });
      // Đợt 9 Q9 (Z9): bản gửi duyệt - người duyệt Duyệt (thành gói thế giới mới) / Trả lại có lý do; người gửi thấy kết quả.
      const ulDuyet = tao('ul', { lop: 'ds' });
      for (const g of nc.dsGuiDuyet.slice(0, 15)) {
        const nhanTt = g.trangThai === 'cho' ? 'Chờ duyệt' : g.trangThai === 'da-duyet' ? `Đã duyệt (${g.xuLyBoi ?? ''})` : g.trangThai === 'tra-lai' ? `Trả lại: ${g.lyDo ?? ''}` : 'Đã rút';
        ulDuyet.append(tao('li', {}, tao('span', { lop: `gd-${g.trangThai}`, textContent: nhanTt }), ` ${g.nguoi} · ${g.guiLuc} · ${g.ghiChu} `,
          g.trangThai === 'cho' && nc.quyen.xuatBan ? nut('Duyệt', async () => { const r = await api<{ bam: string }>(`/api/studio/gui-duyet/${g.id}/duyet`, 'POST', {}); nc.bao(r.ok ? `Đã duyệt và xuất bản (mã ${r.data?.bam.slice(0, 8)}).` : r.message ?? 'Lỗi.'); await nc.napGuiDuyet(); nc.veTrangThai(); nc.veBangPhai(); }, 'chinh') : '',
          g.trangThai === 'cho' && nc.quyen.xuatBan ? nut('Trả lại', async () => { const lyDo = window.prompt('Lý do trả lại (người gửi sẽ thấy):') ?? ''; if (!lyDo.trim()) return; const r = await api(`/api/studio/gui-duyet/${g.id}/tra-lai`, 'POST', { lyDo }); nc.bao(r.ok ? 'Đã trả lại.' : r.message ?? 'Lỗi.'); await nc.napGuiDuyet(); nc.veTrangThai(); nc.veBangPhai(); }, 'nguy') : ''));
      }
      t.replaceChildren(
        tao('p', { lop: 'tam', textContent: `${td.length} thay đổi so với bản đang phát hành${nc.gocHt.bam ? ` (${nc.gocHt.bam.slice(0, 8)})` : ''}. Nháp tự lưu trên máy này.` }), ul,
        tao('h3', { textContent: 'Gửi duyệt' }), nc.dsGuiDuyet.length ? ulDuyet : tao('p', { lop: 'tam', textContent: 'Chưa có bản gửi duyệt nào.' }),
        tao('h3', { textContent: 'Bản nháp' }),
        tao('div', { lop: 'hang' }, nut('Tải JSON nháp', () => taiVe('the-gioi-nhap.json', JSON.stringify(TS.xuatPatch(nc.ds).patch, null, 1))), tao('label', { lop: 'nut' }, 'Nạp JSON...', chonTep)),
        tao('div', { lop: 'hang' },
          nut('Nạp bản đang phát hành', () => nc.napBanPhat(), '', 'Bỏ nháp, bắt đầu lại từ bản đang phát hành'),
          nut('Chơi thử bản nháp', () => window.open(`/tham-quan.html?nhap=1&x=${Math.round(nc.dk.target.x)}&z=${Math.round(nc.dk.target.z)}`, '_blank', 'noopener')),
          // Kế hoạch P5 (22/10/2026): xem đúng như trang tích hợp thấy - bản đồ nhúng 3D (bản ĐÃ XUẤT BẢN; nháp chỉ có trên máy này).
          nut('Xem như bản đồ nhúng', () => { const goc = NGUON_STUDIO.includes(window.location.origin) ? `${GOC_TRO_CHOI}/nhung` : '/nhung.html'; window.open(`${goc}?che-do=3d`, '_blank', 'noopener'); }, '', 'Mở bản đồ nhúng 3D (như khách nhúng thấy) với gói thế giới đã xuất bản')),
      );
    } else if (nc.bangPhai === 'lich-su') {
      // Đợt 9 Q9 (P8): 200 bước gần nhất - bấm một bước để quay về đúng trạng thái đó (vẫn làm lại được tới bước mới nhất).
      const ul = tao('ol', { lop: 'ds', reversed: true } as Partial<HTMLOListElement>);
      for (let k = nc.lichSu.soBuoc - 1; k >= Math.max(0, nc.lichSu.soBuoc - 200); k -= 1) {
        const truocK = k > 0 ? nc.lichSu.buoc(k - 1)! : nc.gocHt.ds;
        const td = TS.soSanhGoi(truocK, nc.lichSu.buoc(k)!);
        const n = nut(k === 0 ? 'Lúc mở studio' : `${td.length} thay đổi${td[0] ? `: ${td[0].nhan}` : ''}`, () => { const x = nc.lichSu.den(k); if (x) nc.apDs(x); nc.veBangPhai(); }, 'lien');
        n.setAttribute('aria-current', String(k === nc.lichSu.viTri));
        ul.append(tao('li', {}, n, k === nc.lichSu.viTri ? tao('span', { lop: 'tam', textContent: ' (đang ở đây)' }) : ''));
      }
      t.replaceChildren(tao('p', { lop: 'tam', textContent: `${nc.lichSu.soBuoc} bước (tối đa 200). Bấm để quay về bước đó.` }), ul);
    } else if (nc.bangPhai === 'phim') {
      const dong = [['V / 1-9', 'Chọn / Điểm / Đường / Vùng / Nhà / Mô hình / Địa hình / Hạ tầng / Hư hỏng / Công trình'], ['Kéo trái (công cụ Chọn)', 'Chọn khung (Shift: thêm, Ctrl: bỏ)'], ['Shift + bấm / Ctrl + bấm', 'Chọn thêm / bỏ chọn một (cả nút đường)'], ['Ctrl+A', 'Chọn mọi nút của hình đang sửa'], ['Ctrl+D', 'Nhân bản phần đang chọn'], ['Ctrl+C / Ctrl+V', 'Chép / dán (nhiều đối tượng; dán tại con trỏ, con trỏ ngoài bản đồ thì giữa khung nhìn)'], ['O / K', 'Bảng Cây đối tượng / Góc nhìn'], ['Alt + 1..9', 'Gọi góc nhìn đã lưu'], ['Kéo giữa / Space + kéo trái', 'Dời bản đồ (kéo trái cũng dời ở công cụ khác)'], ['Kéo phải (Ctrl + kéo ở công cụ khác)', 'Xoay, nghiêng'], ['Cuộn', 'Phóng theo con trỏ'], ['Mũi tên', 'Dời (Shift: xoay)'], ['+ / -', 'Phóng to / thu nhỏ'], ['N', 'Về hướng Bắc'], ['D', 'Đổi 2D / 3D'], ['G', 'Nhìn mặt đất (W/A/S/D đi, Esc thoát)'], ['Enter / nhấp đúp', 'Vẽ xong'], ['Backspace', 'Bỏ điểm vừa vẽ'], ['Esc', 'Hủy vẽ / bỏ chọn / đóng bảng'], ['Delete', 'Xóa đỉnh đang chọn hoặc đối tượng'], ['Q', 'Vuông góc nhà / vùng'], ['F', 'Bay tới đối tượng đang chọn'], ['W / E / R', 'Di chuyển / xoay / co giãn mô hình'], ['Ctrl+Z / Ctrl+Shift+Z', 'Hoàn tác / làm lại'], ['X', 'Bật / tắt bắt lưới (1 m, 15 độ)'], ['H', 'Bảng Lịch sử'], ['Ctrl+S', 'Xuất bản'], ['Ctrl+F hoặc /', 'Tìm kiếm'], ['B L I C ?', 'Bảng Nền / Lớp / Vấn đề / Thay đổi / Phím']];
      const doi = tao('div', { lop: 'o' }, tao('h3', { textContent: 'Đổi phím (nhớ trên máy này)' }),
        tao('table', { lop: 'bang' }, ...nc.PHIM_DOI.map(([goc, nhan]) => {
          const i = tao('input', { value: nc.phimRieng[goc] ?? goc, maxLength: 1, size: 2, title: `Phím cho "${nhan}" (mặc định ${goc})` });
          i.addEventListener('change', () => { const v = i.value.trim().toLowerCase(); if (!v || v === goc) delete nc.phimRieng[goc]; else nc.phimRieng[goc] = v; nc.luuPhim(); });
          return tao('tr', {}, tao('td', { textContent: nhan }), tao('td', {}, i));
        })),
        nut('Về mặc định', () => { for (const k2 of Object.keys(nc.phimRieng)) delete nc.phimRieng[k2]; nc.luuPhim(); nc.veBangPhai(); }));
      t.replaceChildren(tao('table', { lop: 'bang' }, ...dong.map(([a, c]) => tao('tr', {}, tao('td', {}, tao('kbd', { textContent: a })), tao('td', { textContent: c })))), doi);
    } else if (nc.bangPhai === 'khac') {
      const dx = tao('textarea', { rows: 5, spellcheck: false, placeholder: '{"thaoTac":[...]}' });
      const dxKq = tao('pre');
      t.replaceChildren(
        tao('h3', { textContent: 'Đề xuất của agent' }), tao('p', { lop: 'tam', textContent: 'Dán JSON do tools/studio-cli / agent sinh ra, xem trước rồi Áp dụng hoặc Bác.' }), dx,
        tao('div', { lop: 'hang' },
          nut('Xem trước', () => {
            let tho: unknown;
            try { tho = JSON.parse(dx.value); } catch { dxKq.textContent = 'JSON không hợp lệ.'; return; }
            const kq = kiemDeXuat(tho, { moHinh: Object.fromEntries(Object.entries(nc.mf.tep).filter(([k]) => !k.startsWith('nhan-vat')).map(([k, v]) => [k, v.tamGiac])), trenDuong: (x, z, le) => nc.chiMuc.tren(x, z, le), nha: nc.nhaHien.map((x) => x.n) }, nc.ds);
            deXuatNhan = kq.nhan;
            dxKq.textContent = [`Nhận ${kq.nhan.length} thao tác (${kq.tamGiac.toLocaleString('vi-VN')} tam giác).`, ...kq.loi.map((l) => `Lỗi: ${l}`)].join('\n');
          }),
          nut('Áp dụng', () => { if (!deXuatNhan.length) return; nc.apLenh([...nc.ds, ...deXuatNhan]); deXuatNhan = []; dxKq.textContent = 'Đã áp dụng vào bản nháp.'; }),
          nut('Bác', () => { deXuatNhan = []; dxKq.textContent = 'Đã bác đề xuất.'; })),
        dxKq,
        // ST6: ngân hàng câu hỏi lưu D1 + quy trình duyệt ở trang quản trị (bỏ bản nháp localStorage cũ).
        tao('h3', { textContent: 'Ngân hàng câu hỏi' }), tao('p', { lop: 'tam', textContent: 'Câu hỏi, NPC và văn bản luật soạn, nhập / xuất CSV và duyệt ở trang quản trị.' }),
        tao('a', { href: '/noi-dung/cau-hoi', textContent: 'Mở trang Câu hỏi', target: '_blank', rel: 'noopener' }),
      );
    }
  };
  return { moBangPhai };
};
