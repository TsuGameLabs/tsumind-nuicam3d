/** Khối của bảng ĐƯỜNG (đợt 7 + đợt 9): mặt cắt ngang, đường song song, công cụ hình học, vạch kẻ / gạch, tốc độ, cột dốc, biển, heightmap, thả nước. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { NHAN_PHAN_CACH, THONG_SO_PC, type KieuPhanCach } from '../loi/dai-phan-cach';
import { NHAN_GACH, NHAN_VACH_TIM, VACH_MAC_DINH, type KieuGach, type VachKe } from '../loi/vach-gach';
import { catmullRom } from '../loi/ha-tang-tuyen';
import { NHAN_BIEN, type CotDoc, type KieuBien } from '../loi/bien-bao';
import { type CapDuong, type SuaDuong, type ThaoTac } from '../loi/the-gioi-patch';
import { type Duong } from '../the-gioi/duong-nha';
import { apLuoiNhap, caoLuoi, docAsc, docDauPng, boLocPng, docRaw16, dongGoiPng, hangPng16, maHoaLuoi, worldFile } from '../loi/co-dia-hinh';
import { thaNuoc } from '../loi/tha-nuoc';
import { chieuDai, tamDaGiac, type Diem } from '../loi/kiem-the-gioi';
import { donGian, duongSongSong, lamMuot, noiDuong, xoayHinh } from '../loi/hinh-hoc-duong';
import { matCatCua } from '../loi/mat-duong';
import * as TS from './trinh-sua';
import { nut, oChon, oSo, oTich, tao } from './dom';
import { NHAN_CAP_CHON, type DuongHien, type MatCatGt, type VachGachGt } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiKhoiDuong = (nc: NguCanh) => {
  // ---- Đợt 7: khối MẶT CẮT NGANG, ĐƯỜNG SONG SONG, CÔNG CỤ HÌNH HỌC trong bảng đường.
  const SVG = 'http://www.w3.org/2000/svg';
  /** Sơ đồ mặt cắt (nửa phải đối xứng): lòng đường, rãnh, bó vỉa, vỉa hè - tỉ lệ thật theo bề ngang. */
  const soDoMatCat = (rong: number, mc: { viaHe: number; ranh: number; sauRanh: number }): SVGSVGElement => {
    const w = 300; const h = 70; const tong = rong + 2 * mc.viaHe; const k = (w - 20) / Math.max(tong, 1);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('class', 'so-do-mat-cat'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Mặt cắt: lòng đường ${rong} m, vỉa hè ${mc.viaHe} m mỗi bên, rãnh ${mc.ranh} m sâu ${mc.sauRanh} m`);
    const hcn = (x: number, y: number, ww: number, hh: number, mau: string) => { const r0 = document.createElementNS(SVG, 'rect'); for (const [a, b] of [['x', x], ['y', y], ['width', ww], ['height', hh], ['fill', mau]] as const) r0.setAttribute(a, String(b)); svg.append(r0); };
    const chu = (x: number, y: number, t: string) => { const e = document.createElementNS(SVG, 'text'); e.setAttribute('x', String(x)); e.setAttribute('y', String(y)); e.setAttribute('text-anchor', 'middle'); e.setAttribute('font-size', '10'); e.setAttribute('fill', '#cbd5e1'); e.textContent = t; svg.append(e); };
    const x0 = 10; const y0 = 30; const sauPx = Math.min(14, mc.sauRanh * 40 + 2);
    hcn(x0, y0 - 6, mc.viaHe * k, 6, '#c96d38');
    hcn(x0 + mc.viaHe * k, y0, rong * k, 8, '#4f5258');
    hcn(x0 + (mc.viaHe + rong) * k, y0 - 6, mc.viaHe * k, 6, '#c96d38');
    if (mc.ranh > 0 && mc.viaHe > 0) for (const xr of [x0 + mc.viaHe * k, x0 + (mc.viaHe + rong - mc.ranh) * k]) hcn(xr, y0, mc.ranh * k, sauPx, '#6d6b66');
    chu(w / 2, y0 + 26, `lòng đường ${rong} m`);
    if (mc.viaHe > 0) { chu(x0 + (mc.viaHe * k) / 2, y0 - 10, `hè ${mc.viaHe}`); chu(x0 + (mc.viaHe + rong + mc.viaHe / 2) * k, y0 - 10, `hè ${mc.viaHe}`); }
    if (mc.ranh > 0 && mc.viaHe > 0) chu(w / 2, y0 + 40, `rãnh ${mc.ranh} m x sâu ${mc.sauRanh} m`);
    return svg;
  };
  /** Đường khác có CHUNG một đầu / đỉnh với đường `id` (để "lấy mặt cắt theo đường đang nối"). */
  const duongDangNoi = (id: string, diem: readonly Diem[]): DuongHien | undefined => {
    const dau = [diem[0], diem[diem.length - 1]];
    return nc.duongHien.filter((x) => x.id !== id && x.d.diem.some((q) => dau.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.15))).sort((a, b) => b.d.rong - a.d.rong)[0];
  };
  /**
   * Đợt 9 Q10 (Z12): tốc độ TỐI ĐA + TỐI THIỂU của tuyến, kèm hình biển báo xem trước (tròn viền đỏ / tròn nền xanh) - đúng hai biển
   * trò chơi hiện trên đồng hồ tốc độ khi xe chạy trên tuyến này; vi phạm tính theo hai số này.
   */
  const khoiTocDo = (tocDo: number | undefined, tocMin: number | undefined, ghi: (gt: { tocDo?: number; tocMin?: number }) => void) => {
    const bien = (so: number | undefined, min: boolean) => {
      const c = tao('span', { lop: `bien-toc ${min ? 'min' : 'max'}`, textContent: so ? String(so) : '-', title: min ? 'Biển tốc độ tối thiểu' : 'Biển tốc độ tối đa' });
      return c;
    };
    return tao('div', { lop: 'khoi-toc' },
      tao('div', { lop: 'hang' }, bien(tocDo, false), bien(tocMin, true)),
      oSo('Tốc độ tối đa (km/h, 0 = theo luật)', tocDo ?? 0, (v) => ghi({ tocDo: v >= 5 ? Math.min(120, v) : undefined }), { min: 0, max: 120, buoc: 5 }),
      oSo('Tốc độ tối thiểu (km/h, 0 = không có)', tocMin ?? 0, (v) => ghi({ tocMin: v >= 5 ? Math.min(100, v, (tocDo ?? 120) - 5) : undefined }), { min: 0, max: 100, buoc: 5 }));
  };
  /** Đợt 9 Q14 (TER-04/05): NHẬP heightmap (.asc ESRI, .png 16-bit xám, .raw 16-bit, .tif GeoTIFF) + XUẤT (.asc, PNG 16-bit + .pgw). */
  const taiVeTep = (ten: string, du: BlobPart, loai: string) => { const a = tao('a', { href: URL.createObjectURL(new Blob([du], { type: loai })), download: ten }); document.body.append(a); a.click(); a.remove(); };
  const giaiNen = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const nen2 = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const khoiHeightmap = () => {
    const o = { cheDo: 'thay' as 'thay' | 'cong', buoc: 30, min: 0, max: 100, cot: 256, hang: 256 };
    const chon2 = tao('input', { type: 'file', accept: '.asc,.png,.raw,.tif,.tiff' });
    const nhap = async () => {
      const f = chon2.files?.[0];
      if (!f) { nc.bao('Chọn tệp heightmap trước.'); return; }
      const b = new Uint8Array(await f.arrayBuffer());
      try {
        let l: { cot: number; hang: number; x0: number; z0: number; buoc: number; cao: Float32Array };
        const tam = [nc.dk.target.x, nc.dk.target.z];
        if (/\.asc$/i.test(f.name)) { const a = docAsc(new TextDecoder().decode(b)); l = { cot: a.cot, hang: a.hang, buoc: a.buoc, cao: a.cao, x0: a.xTay - nc.gocUtm.e, z0: nc.gocUtm.n - a.yBac }; }
        else if (/\.tiff?$/i.test(f.name)) {
          const { fromArrayBuffer } = await import('geotiff');
          const tif = await fromArrayBuffer(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); const im = await tif.getImage();
          const r = await im.readRasters({ samples: [0] }) as unknown as ArrayLike<number>[];
          const [eT, , eD, nB] = im.getBoundingBox(); const buoc = (eD - eT) / im.getWidth();
          l = { cot: im.getWidth(), hang: im.getHeight(), buoc, cao: Float32Array.from(r[0]), x0: eT + buoc / 2 - nc.gocUtm.e, z0: nc.gocUtm.n - (nB - buoc / 2) };
        } else {
          let cao: Float32Array; let cot = o.cot; let hang = o.hang;
          if (/\.png$/i.test(f.name)) { const dau = docDauPng(b); cot = dau.rong; hang = dau.cao; const tho = boLocPng(await giaiNen(dau.idat), cot, hang, dau.doSau, dau.kieuMau); cao = tho.map((v) => o.min + (o.max - o.min) * v); }
          else cao = docRaw16(b, cot, hang, o.min, o.max);
          l = { cot, hang, buoc: o.buoc, cao, x0: tam[0] - ((cot - 1) * o.buoc) / 2, z0: tam[1] - ((hang - 1) * o.buoc) / 2 };
        }
        // Lấy mẫu lại về lưới <= 300 x 300 (gói thế giới gọn), bước không mịn hơn lưới địa hình 30 m.
        const buocMoi = Math.max(nc.d.buoc, l.buoc, ((l.cot - 1) * l.buoc) / 299, ((l.hang - 1) * l.buoc) / 299);
        const [cot2, hang2] = [Math.floor(((l.cot - 1) * l.buoc) / buocMoi) + 1, Math.floor(((l.hang - 1) * l.buoc) / buocMoi) + 1];
        const tam2 = { cot: cot2, hang: hang2, buoc: buocMoi, x0: l.x0, z0: l.z0, cao: new Float32Array(cot2 * hang2) };
        const tmp = { cot: cot2, hang: hang2, buoc: buocMoi, x0: l.x0, z0: l.z0, cao: tam2.cao };
        apLuoiNhap(tmp, l, 'thay');
        const ma = maHoaLuoi(tam2.cao);
        nc.apLenh(TS.themSuaDat(nc.ds, { loai: 'luoi-cao', x0: tam2.x0, z0: tam2.z0, buoc: buocMoi, cot: cot2, hang: hang2, min: ma.min, max: ma.max, du: ma.du, cheDo: o.cheDo }).ds);
        nc.bao(`Đã nhập lưới ${cot2} x ${hang2} (bước ${buocMoi.toFixed(0)} m), cao ${ma.min}-${ma.max} m (${o.cheDo === 'thay' ? 'thay' : 'cộng thêm'}).`);
      } catch (e) { nc.bao((e as Error).message || 'Không đọc được tệp heightmap.'); }
    };
    const xuatPng = async () => {
      let min = Infinity; let max = -Infinity; for (const v of nc.d.cao) { min = Math.min(min, v); max = Math.max(max, v); }
      const u = Uint16Array.from(nc.d.cao, (v) => Math.round(((v - min) / (max - min || 1)) * 65535));
      const png = dongGoiPng(nc.d.cot, nc.d.hang, await nen2(hangPng16(nc.d.cot, nc.d.hang, u)));
      const ten = `dia-hinh-${nc.d.cot}x${nc.d.hang}-cao-${min.toFixed(1)}-${max.toFixed(1)}m`;
      taiVeTep(`${ten}.png`, png, 'image/png');
      taiVeTep(`${ten}.pgw`, worldFile(nc.d.buoc, nc.gocUtm.e + nc.d.x0, nc.gocUtm.n - nc.d.z0), 'text/plain');
      nc.bao(`Đã xuất PNG 16-bit + world file (UTM EPSG:${nc.gocUtm.epsg}); điểm ảnh 0 = ${min.toFixed(1)} m, 65535 = ${max.toFixed(1)} m.`);
    };
    const xuatAsc = () => {
      const dong = [`ncols ${nc.d.cot}`, `nrows ${nc.d.hang}`, `xllcenter ${nc.gocUtm.e + nc.d.x0}`, `yllcenter ${nc.gocUtm.n - (nc.d.z0 + (nc.d.hang - 1) * nc.d.buoc)}`, `cellsize ${nc.d.buoc}`, 'NODATA_value -9999'];
      for (let h = 0; h < nc.d.hang; h += 1) dong.push(Array.from(nc.d.cao.subarray(h * nc.d.cot, (h + 1) * nc.d.cot), (v) => v.toFixed(2)).join(' '));
      taiVeTep(`dia-hinh-${nc.d.cot}x${nc.d.hang}.asc`, dong.join('\n'), 'text/plain');
    };
    return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Heightmap / DEM' }),
      tao('label', {}, 'Tệp (.asc, .tif GeoTIFF UTM 48N, .png 16-bit, .raw 16-bit)', chon2),
      tao('div', { lop: 'luoi-2' },
        oChon('Cách áp', o.cheDo, { thay: 'Thay cao độ', cong: 'Cộng thêm (độ chênh)' }, (v) => { o.cheDo = v; }),
        oSo('PNG / RAW: bước ô (m)', o.buoc, (v) => { o.buoc = Math.max(1, v); }, { min: 1, buoc: 1 }),
        oSo('PNG / RAW: cao thấp nhất (m)', o.min, (v) => { o.min = v; }, { buoc: 1 }), oSo('PNG / RAW: cao cao nhất (m)', o.max, (v) => { o.max = v; }, { buoc: 1 }),
        oSo('RAW: số cột', o.cot, (v) => { o.cot = Math.max(2, Math.round(v)); }, { min: 2, buoc: 1 }), oSo('RAW: số hàng', o.hang, (v) => { o.hang = Math.max(2, Math.round(v)); }, { min: 2, buoc: 1 })),
      tao('p', { lop: 'tam', textContent: '.asc / .tif có tọa độ thì đặt đúng chỗ; PNG / RAW đặt giữa khung nhìn hiện tại.' }),
      tao('div', { lop: 'hang' }, nut('Nhập', () => void nhap(), 'chinh'), nut('Xuất PNG 16-bit + .pgw', () => void xuatPng()), nut('Xuất .asc', xuatAsc)));
  };
  /**
   * E5 (TER-09 "mặt nước tự cắt theo địa hình"): THẢ NƯỚC từ TÂM KHUNG NHÌN - mực = cao độ tâm + độ sâu, nước lan trên lưới cao độ
   * của bản nháp (đã gồm mọi nét bút / heightmap đã nhập) rồi thành một vùng `mat-nuoc` có `muc` + vòng lỗ cho đảo nhô lên.
   * Dùng tâm khung nhìn như khối Heightmap ngay trên, không thêm công cụ bấm chuột mới.
   */
  const khoiThaNuoc = () => {
    const o = { sau: 1.5 };
    const bao = tao('p', { lop: 'tam' });
    const tha = (chiXem: boolean) => {
      const d = nc.d;
      const [x, z] = [nc.dk.target.x, nc.dk.target.z];
      const muc = caoLuoi(d, x, z) + o.sau;
      const mat = (ax: number, az: number) => d.cao[Math.round((az - d.z0) / d.buoc) * d.cot + Math.round((ax - d.x0) / d.buoc)] ?? Infinity;
      const r = thaNuoc(mat, { x0: d.x0, z0: d.z0, buoc: d.buoc, cot: d.cot, hang: d.hang }, [x, z], muc);
      if (!r) { bao.textContent = 'Không ngập được từ tâm khung nhìn - dời khung nhìn tới chỗ thấp hơn hoặc tăng độ sâu.'; return; }
      const ha = (r.dienTich / 10000).toFixed(2);
      const viTran = r.lyDo === 'bien' ? ' - TRÀN tới biên bản đồ' : r.lyDo === 'han' ? ' - TRÀN quá hạn vùng ngập' : '';
      bao.textContent = `Ngập ${r.soMat} mắt lưới (~${ha} ha), mực ${r.muc.toFixed(2)} m, viền ${r.vong.length} đỉnh${r.lo.length ? `, ${r.lo.length} đảo` : ''}${viTran ? `${viTran}: hạ độ sâu rồi thả lại.` : ''}`;
      if (chiXem) return;
      if (r.tran) { nc.bao(`Nước tràn (${r.lyDo === 'bien' ? 'tới biên bản đồ' : 'quá hạn vùng ngập'}) - hạ độ sâu rồi thả lại (không tạo vùng nửa vời).`); return; }
      const ds = TS.themVung(nc.ds, 'mat-nuoc', r.vong);
      nc.apLenh(TS.suaThuocTinh(ds, ds[ds.length - 1].id, { muc: r.muc, ...(r.lo.length ? { lo: r.lo } : {}) }));
      nc.bao(`Đã thả nước: mặt nước ~${ha} ha, mực ${r.muc.toFixed(2)} m - một bước hoàn tác.`);
    };
    return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Thả nước theo mực' }),
      oSo('Độ sâu ở tâm khung nhìn (m)', o.sau, (v) => { o.sau = Math.max(0.1, Math.min(50, v)); }, { min: 0.1, max: 50, buoc: 0.5 }),
      tao('p', { lop: 'tam', textContent: 'Nước lan từ tâm khung nhìn ra mọi mắt lưới thấp hơn mực (cao độ tâm + độ sâu), tự cắt theo địa hình; đảo nhô lên thành lỗ của vùng.' }),
      tao('div', { lop: 'hang' }, nut('Xem trước', () => tha(true)), nut('Thả nước', () => tha(false), 'chinh')), bao);
  };

  /** Đợt 9 Q14 (TER-07): san nền dưới đối tượng có mặt bằng. */
  const nutSanNen = (vong: Diem[] | undefined) => (vong && vong.length >= 3 ? nut('San nền dưới đối tượng', () => { nc.apLenh(TS.themSuaDat(nc.ds, { loai: 'san-nen', vong, le: 15 }).ds); nc.bao('Đã san nền (dải 15 m quanh viền vuốt về đất cũ).'); }, '', 'TER-07: đất dưới đối tượng về một cao độ') : '');
  /** Đợt 9 Q10 (Z11): CỘT ĐÈN / CỘT ĐIỆN hàng loạt dọc tuyến (thay cột tự sinh của tuyến) + đặt biển ở hai đầu tuyến. */
  const khoiCotDoc = (cd: CotDoc | null | undefined, ghi: (gt: { cotDoc?: CotDoc | null }) => void) => {
    const c: CotDoc = cd ?? { kieu: 'den', cach: 30, ben: 'hai-ben' };
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Cột dọc tuyến' }),
      oChon('Kiểu', cd?.kieu ?? '', { '': '(tự động theo cấp đường)', den: 'Cột đèn chiếu sáng', 'cot-dien': 'Cột điện', khong: 'Không có cột' }, (v) => ghi({ cotDoc: v ? { ...c, kieu: v as CotDoc['kieu'] } : null })),
      cd && cd.kieu !== 'khong' ? tao('div', { lop: 'luoi-2' },
        oSo('Khoảng cách (m)', cd.cach, (v) => ghi({ cotDoc: { ...cd, cach: Math.max(8, Math.min(200, v)) } }), { min: 8, max: 200, buoc: 1 }),
        oChon('Bên', cd.ben, { phai: 'Bên phải', trai: 'Bên trái', 'hai-ben': 'Hai bên (so le)' }, (v) => ghi({ cotDoc: { ...cd, ben: v as CotDoc['ben'] } }))) : '');
  };
  /** Đợt 9 Q10 (P11 - Y21 / Y13): VẠCH KẺ tùy chỉnh + KIỂU GẠCH VỈA HÈ cả tuyến / áp một đoạn (mét dọc tuyến). */
  const khoiVachGach = (d: VachGachGt & { diem: readonly Diem[] }, ghi: (gt: VachGachGt) => void) => {
    const vk = d.vachKe ?? null;
    const dai = Math.round(chieuDai(d.diem as Diem[]));
    const doan = { tu: 0, den: Math.min(dai, 20), kieu: 'xam-vuong' as KieuGach };
    const dsDoan = d.gachHeDoan ?? [];
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Vạch kẻ + gạch vỉa hè' }),
      oChon('Vạch tim', vk?.tim ?? '', { '': '(tự động theo bề rộng)', ...NHAN_VACH_TIM } as Record<string, string>, (v) => ghi({ vachKe: v ? { ...(vk ?? VACH_MAC_DINH), tim: v as VachKe['tim'] } : null })),
      vk ? tao('div', { lop: 'luoi-2' },
        oChon('Màu vạch', vk.mau, { trang: 'Trắng', vang: 'Vàng' }, (v) => ghi({ vachKe: { ...vk, mau: v } })),
        vk.tim === 'dut' ? oSo('Dài nét (m)', vk.son, (v) => ghi({ vachKe: { ...vk, son: Math.max(0.5, Math.min(20, v)) } }), { min: 0.5, max: 20, buoc: 0.5 }) : '',
        vk.tim === 'dut' ? oSo('Khoảng nghỉ (m)', vk.nghi, (v) => ghi({ vachKe: { ...vk, nghi: Math.max(0.5, Math.min(30, v)) } }), { min: 0.5, max: 30, buoc: 0.5 }) : '',
        oTich('Vạch mép hai bên', vk.mep, (v) => ghi({ vachKe: { ...vk, mep: v } })),
        oTich('Vạch dừng tới sát vỉa hè', vk.dungToiVia, (v) => ghi({ vachKe: { ...vk, dungToiVia: v } }))) : '',
      oChon('Gạch vỉa hè (cả tuyến)', d.gachHe ?? 'cam-hoa', NHAN_GACH, (v) => ghi({ gachHe: v })),
      tao('div', { lop: 'luoi-2' },
        oSo('Áp đoạn từ (m)', doan.tu, (v) => { doan.tu = Math.max(0, v); }, { min: 0, max: dai, buoc: 1 }),
        oSo('đến (m)', doan.den, (v) => { doan.den = Math.min(dai, v); }, { min: 0, max: dai, buoc: 1 }),
        oChon('Kiểu đoạn', doan.kieu, NHAN_GACH, (v) => { doan.kieu = v; })),
      tao('div', { lop: 'hang' }, nut('Áp gạch cho đoạn', () => { if (doan.den > doan.tu) ghi({ gachHeDoan: [...dsDoan, { ...doan }] }); else nc.bao('Đoạn phải có "đến" lớn hơn "từ".'); })),
      dsDoan.length ? tao('ul', { lop: 'ds-doan' }, ...dsDoan.map((x, i) => tao('li', {}, `${x.tu}-${x.den} m: ${NHAN_GACH[x.kieu]} `, nut('Bỏ', () => ghi({ gachHeDoan: dsDoan.filter((_, j) => j !== i) }))))) : '',
      tao('p', { lop: 'tam', textContent: `Tuyến dài ${dai} m. Gạch chỉ thấy khi đường có vỉa hè.` }));
  };
  const khoiDatBien = (diem: readonly Diem[], rong: number) => {
    let kieu: KieuBien = 'toc-do';
    const dat = (cuoi: boolean) => {
      const a = cuoi ? diem[diem.length - 1] : diem[0]; const b = cuoi ? diem[diem.length - 2] : diem[1];
      if (!a || !b) return;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [tx, tz] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const r = TS.themBienBao(nc.ds, kieu, a[0] + tx * 3 - tz * (rong / 2 + 0.8), a[1] + tz * 3 + tx * (rong / 2 + 0.8), Math.atan2(-tx, -tz));
      nc.apLenh(r); nc.datChon({ kieu: 'tao', id: r[r.length - 1].id });
    };
    return tao('div', { lop: 'o' }, tao('h3', { textContent: 'Biển báo' }),
      oChon('Kiểu biển', kieu, NHAN_BIEN as Record<string, string>, (v) => { kieu = v as KieuBien; }),
      tao('div', { lop: 'hang' }, nut('Đặt ở đầu tuyến', () => dat(false)), nut('Đặt ở cuối tuyến', () => dat(true))));
  };
  const khoiMatCat = (id: string, d: Duong & SuaDuong, ghi: (gt: MatCatGt) => void, xoa: () => void) => {
    const mc = matCatCua(d);
    const goc = duongDangNoi(id, d.diem);
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Mặt cắt ngang' }),
      soDoMatCat(d.rong, mc),
      tao('div', { lop: 'luoi-2' },
        oSo('Vỉa hè mỗi bên (m)', mc.viaHe, (v) => ghi({ viaHe: Math.max(0, Math.min(10, v)) }), { min: 0, max: 10, buoc: 0.25 }),
        oSo('Rãnh rộng (m)', mc.ranh, (v) => ghi({ ranh: Math.max(0, Math.min(3, v)) }), { min: 0, max: 3, buoc: 0.05 }),
        oSo('Rãnh sâu (m)', mc.sauRanh, (v) => ghi({ sauRanh: Math.max(0, Math.min(2, v)) }), { min: 0, max: 2, buoc: 0.05 }),
        oSo('Miệng cống cách (m, 0 = không)', mc.cachCong, (v) => ghi({ cachCong: Math.max(0, Math.min(200, v)) }), { min: 0, max: 200, buoc: 1 })),
      tao('p', { lop: 'tam', textContent: 'Rãnh và miệng cống nằm sát bó vỉa - chỉ có khi đường có vỉa hè.' }),
      // Đợt 9 Q10 (Z4 / Y20): DẢI PHÂN CÁCH - giữa tim đường, hoặc hai bên mép lòng đường (ngăn làn xe máy một chiều / vỉa hè).
      oChon('Dải phân cách', d.phanCach?.kieu ?? '', { '': '(không có)', ...NHAN_PHAN_CACH } as Record<string, string>, (v) => ghi({ phanCach: v ? { kieu: v as KieuPhanCach, viTri: d.phanCach?.viTri ?? 'hai-ben', ...(d.phanCach?.rong ? { rong: d.phanCach.rong } : {}) } : null })),
      d.phanCach ? tao('div', { lop: 'luoi-2' },
        oChon('Vị trí dải', d.phanCach.viTri, { giua: 'Giữa tim đường', 'hai-ben': 'Hai bên mép lòng đường' }, (v) => ghi({ phanCach: { ...d.phanCach!, viTri: v } })),
        oSo('Bề rộng dải (m)', d.phanCach.rong ?? THONG_SO_PC[d.phanCach.kieu].rong, (v) => ghi({ phanCach: { ...d.phanCach!, rong: Math.max(0.1, Math.min(6, v)) } }), { min: 0.1, max: 6, buoc: 0.1 })) : '',
      tao('div', { lop: 'hang' },
        goc ? nut(`Lấy theo "${goc.d.ten ?? 'đường đang nối'}"`, () => ghi(matCatCua(goc.d)), '', 'Chép vỉa hè, rãnh, cống của đường nối ở đầu / cuối') : '',
        nut('Mặc định theo cấp', xoa)),
    );
  };
  const khoiSongSong = (goc: { diem: Diem[]; rong: number; viaHe: number; ten: string | null }) => {
    const o = { ben: 'phai' as 'phai' | 'trai' | 'hai-ben', ho: 0.5, rong: 3, vat: 8, cap: 'service' as CapDuong, motChieu: true };
    const tao1 = (ten: string | null, ...bens: Array<'phai' | 'trai'>) => {
      let ds2 = nc.ds; let id = '';
      for (const ben of bens) {
        const diem = duongSongSong(goc, { ben, ho: o.ho, rong: o.rong, vat: o.vat });
        if (!diem) continue;
        const r0 = TS.themDuongMoi(ds2, diem, o.cap, ten);
        ds2 = TS.suaThuocTinh(r0.ds, r0.id, { rong: o.rong, motChieu: o.motChieu, viaHe: 0 });
        id = r0.id;
      }
      if (!id) return;
      nc.apLenh(ds2); nc.datChon({ kieu: 'tao', id });
      nc.bao(`Đã thêm ${bens.length} đường song song${o.vat > 0 ? ', hai đầu vát nối vào đường gốc' : ''}.`);
    };
    return tao('div', { lop: 'o' },
      tao('h3', { textContent: 'Đường song song (làn xe máy, đường gom, lối đi)' }),
      tao('div', { lop: 'luoi-2' },
        oChon<'phai' | 'trai' | 'hai-ben'>('Bên', 'phai', { phai: 'Phải (cùng chiều)', trai: 'Trái (ngược chiều)', 'hai-ben': 'Hai bên' }, (v) => { o.ben = v; }),
        oChon('Cấp', 'service', NHAN_CAP_CHON, (v) => { o.cap = v; }),
        oSo('Bề rộng (m)', o.rong, (v) => { o.rong = Math.max(1.5, Math.min(40, v)); }, { min: 1.5, max: 40, buoc: 0.5 }),
        oSo('Dải phân cách (m)', o.ho, (v) => { o.ho = Math.max(0, Math.min(30, v)); }, { min: 0, max: 30, buoc: 0.25 }),
        oSo('Vát nối hai đầu (m, 0 = không)', o.vat, (v) => { o.vat = Math.max(0, Math.min(100, v)); }, { min: 0, max: 100, buoc: 1 })),
      oTich('Một chiều (theo luật đi bên phải)', o.motChieu, (v) => { o.motChieu = v; }),
      tao('div', { lop: 'hang' },
        nut('Thêm đường song song', () => tao1(null, ...(o.ben === 'hai-ben' ? ['phai', 'trai'] as const : [o.ben]))),
        nut('Hai làn xe máy một chiều', () => { o.cap = 'service'; o.rong = 3; o.ho = 0.5; o.vat = 8; o.motChieu = true; tao1(`${goc.ten ?? 'Đường'} - làn xe máy`, 'phai', 'trai'); }, 'chinh', 'Hai bên, rộng 3 m, dải phân cách 0,5 m, vát 8 m nối vào đường gốc')),
    );
  };
  /** Công cụ hình học cho đường / nhà / vùng do studio tạo. */
  const khoiCongCu = (t: Extract<ThaoTac, { loai: 'them-duong' | 'them-nha' | 'vung' | 'ha-tang' }>) => {
    const h = TS.hinhCua(t)!;
    const doi = (moi: Diem[] | null, tb?: string) => { if (moi) { nc.apLenh(TS.thayHinh(nc.ds, t.id, moi)); if (tb) nc.bao(tb); } };
    let goc = 15;
    const ra = tao('div', { lop: 'o' }, tao('h3', { textContent: 'Công cụ' }));
    const hang = tao('div', { lop: 'hang' },
      nut('Di chuyển (M)', () => nc.batDauDiChuyen()),
      nut('Sao chép (Ctrl+C)', () => nc.saoChep()));
    if (t.loai === 'them-duong') {
      hang.append(
        nut('Làm mượt', () => doi(lamMuot(h), 'Đã làm mượt khúc cua.')),
        nut('Uốn cong (spline)', () => doi(catmullRom(h), 'Đã uốn theo đường cong qua các đỉnh.')),
        nut('Giản lược', () => doi(donGian(h, 0.5), 'Đã bỏ đỉnh thừa.')),
        nut('Làm thẳng', () => doi([h[0], h[h.length - 1]], 'Đã làm thẳng (chỉ giữ hai đầu).')),
        nut('Nối với đường kế', () => {
          const ke = nc.ds.find((x): x is Extract<ThaoTac, { loai: 'them-duong' }> => x.loai === 'them-duong' && x.id !== t.id && noiDuong(h, x.diem) !== null);
          if (!ke) { nc.bao('Không có đường vẽ mới nào chung đầu với đường này.'); return; }
          nc.apLenh(TS.thayHinh(nc.ds.filter((x) => x !== ke), t.id, noiDuong(h, ke.diem)!)); nc.bao('Đã nối hai đường làm một.');
        }));
    }
    if (t.loai === 'them-duong' || t.loai === 'ha-tang') {
      // E0: TÁCH TUYẾN dùng chung đường vẽ mới + hạ tầng (vd Hàng pin mặt trời).
      hang.append(
        nut('Tách tại đỉnh chọn', () => {
          const r = TS.tachTuyen(nc.ds, t.id, nc.dinhChon);
          if (!r) { nc.bao('Bấm chọn một đỉnh GIỮA tuyến rồi tách.'); return; }
          if (nc.apLenh(r.ds)) nc.bao('Đã tách thành hai tuyến chung một đỉnh.');
        }),
        nut('Xóa đoạn chọn', () => { if (!nc.xoaDoanChon()) nc.bao('Bấm chấm xám giữa một đoạn để chọn đoạn, rồi xóa.'); }, 'nguy', 'Bỏ đoạn giữa hai đỉnh - tuyến tách thành hai, giữ thuộc tính'));
    }
    ra.append(hang);
    const oGoc = oSo('Xoay (độ)', goc, (v) => { goc = v; }, { buoc: 5 });
    ra.append(tao('div', { lop: 'hang' }, oGoc, nut('Xoay', () => doi(xoayHinh(h, (goc * Math.PI) / 180, tamDaGiac(h))))));
    return ra;
  };
  return { khoiTocDo, khoiHeightmap, khoiThaNuoc, nutSanNen, khoiCotDoc, khoiVachGach, khoiDatBien, khoiMatCat, khoiSongSong, khoiCongCu };
};
