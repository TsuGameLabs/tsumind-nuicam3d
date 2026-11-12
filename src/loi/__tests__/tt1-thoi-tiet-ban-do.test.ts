/**
 * TT1 (12/11/2026) - THỜI TIẾT + BẢN ĐỒ.
 *  (a) sương mù / mưa KHÔNG còn lớp mây fbm, thay bằng độ ĐỤC (vòm phẳng về màu sương) - hết lệch màu núi / trời;
 *  (b) mây thấp: 2-5 cụm, trôi đúng hướng gió `gio.ts`, mờ dần khi chạm địa hình, tất định;
 *  (c) bản đồ lớn: ba kiểu nền, tuyến đường + nhãn hiện theo mức phóng (cấp lớn trước);
 *  (d) ô "Đi tới tọa độ" có nút mũi tên SVG nằm TRONG ô (Enter trong ô vẫn đi - nút là `type="submit"` của chính form đó).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DICH_TROI, buocTroi, type TrangThaiTroi } from '../bau-troi';
import { BAN_KINH_MAY, CAO_MAX, CAO_MIN, CUM_IT_NHAT, SO_CUM, buocMayThap, gieoCum, moTheoDat, soCumMay, taoDanCum } from '../may-thap';
import { GIO_THOI_TIET, tinhGio, type Gio } from '../gio';
import {
  DS_KIEU_BAN_DO, KHOA_KIEU_BAN_DO, NET_TOI_THIEU, NHAN_KIEU_BAN_DO, PHONG_HIEN_DUONG, docKieuBanDo, hienDuong, hienNhanDuong,
  hienNhanPoi, luuKieuBanDo, netDuong,
} from '../ban-do-kieu';

const khoGia = (dl: Record<string, string> = {}): Storage => ({
  getItem: (k: string) => dl[k] ?? null, setItem: (k: string, v: string) => { dl[k] = v; }, removeItem: (k: string) => { delete dl[k]; },
  clear: () => { for (const k of Object.keys(dl)) delete dl[k]; }, key: () => null, length: 0,
} as unknown as Storage);

describe('TT1 (a) - sương mù / mưa bỏ lớp mây, dùng độ đục', () => {
  it('sương mù và mưa KHÔNG vẽ lớp mây; trời quang / nắng gắt vẫn có', () => {
    expect(DICH_TROI['suong-mu'].lopMay).toBe(0);
    expect(DICH_TROI.mua.lopMay).toBe(0);
    expect(DICH_TROI.quang.lopMay).toBeGreaterThan(0.2);
    expect(DICH_TROI['nang-gat'].lopMay).toBeGreaterThan(0);
  });

  it('độ ĐỤC: sương mù đục nhất, mưa đục vừa, trời quang trong veo', () => {
    expect(DICH_TROI['suong-mu'].duc).toBeGreaterThan(DICH_TROI.mua.duc);
    expect(DICH_TROI.mua.duc).toBeGreaterThan(DICH_TROI['nang-gat'].duc);
    expect(DICH_TROI.quang.duc).toBe(0);
  });

  it('độ phủ mây (làm mờ mặt trời / sao) GIỮ nguyên ở sương mù / mưa - chỉ lớp vẽ bị bỏ', () => {
    expect(DICH_TROI['suong-mu'].may).toBeGreaterThan(0.5);
    expect(DICH_TROI.mua.may).toBe(1);
  });

  it('đổi thời tiết: lớp mây tan dần và độ đục dâng dần, không giật', () => {
    const s: TrangThaiTroi = { may: 0.5, lopMay: 0.5, mayToi: 0, duc: 0, choi: 0, cauVong: 0 };
    buocTroi(s, 'suong-mu', 0, 0.1);
    expect(s.lopMay).toBeLessThan(0.5);
    expect(s.lopMay).toBeGreaterThan(0.4);
    expect(s.duc).toBeGreaterThan(0);
    expect(s.duc).toBeLessThan(0.1);
    for (let i = 0; i < 400; i += 1) buocTroi(s, 'suong-mu', 0, 0.1);
    expect(s.lopMay).toBeCloseTo(0, 2);
    expect(s.duc).toBeCloseTo(DICH_TROI['suong-mu'].duc, 2);
  });

  it('bộ tô vòm trời có uniform lớp mây + độ đục và CHỈ vẽ mây khi uLopMay > 0', () => {
    const ma = readFileSync('src/the-gioi/vom-troi.ts', 'utf8');
    expect(ma).toContain('uniform float uLopMay;');
    expect(ma).toContain('uniform float uDuc;');
    expect(ma).toContain('if (uLopMay > 0.01 && d.y > 0.0)');
    expect(ma).toContain('mau = mix(mau, uChanTroi, uDuc);');
  });
});

describe('TT1 (b) - mây thấp trôi xuyên sườn núi', () => {
  const dat = () => 0; // đồng bằng: mây không chạm đất
  const gioQuang = (t = 0): Gio => tinhGio(t, 'quang');

  it('số cụm luôn trong 2-5 và đổi theo thời gian', () => {
    const ds = Array.from({ length: 60 }, (_, i) => soCumMay(i * 90));
    expect(ds.every((n) => n >= CUM_IT_NHAT && n <= SO_CUM)).toBe(true);
    expect(new Set(ds).size).toBeGreaterThan(1);
    expect(soCumMay(10)).toBe(soCumMay(80)); // trong cùng một ô 90 giây thì không đổi
  });

  it('cụm trôi ĐÚNG hướng gió (vectơ thổi tới của gio.ts)', () => {
    const g = gioQuang(0);
    const ds = taoDanCum();
    buocMayThap(ds, g, 0.5, 0, 0, 0, dat); // lượt đầu: gieo
    const truoc = { ...ds[0] };
    buocMayThap(ds, g, 10, 0, 0, 0, dat);
    const [dx, dz] = [ds[0].x - truoc.x, ds[0].z - truoc.z];
    const [ux, uz] = [-Math.sin(g.huong), -Math.cos(g.huong)];
    const dai = Math.hypot(dx, dz);
    expect(dai).toBeGreaterThan(1);
    expect((dx / dai) * ux + (dz / dai) * uz).toBeCloseTo(1, 3);
  });

  it('gieo ở ĐẦU GIÓ, trong dải độ cao mây thấp, và gieo lại khi ra khỏi vùng sống', () => {
    const g = gioQuang(12);
    const c = taoDanCum()[0];
    gieoCum(c, 5, g, 100, -200);
    const [ux, uz] = [-Math.sin(g.huong), -Math.cos(g.huong)];
    expect((c.x - 100) * ux + (c.z + 200) * uz).toBeLessThan(0); // nằm ngược hướng gió so với người chơi
    expect(c.y).toBeGreaterThanOrEqual(CAO_MIN);
    expect(c.y).toBeLessThanOrEqual(CAO_MAX);
    expect(Math.hypot(c.x - 100, c.z + 200)).toBeLessThanOrEqual(BAN_KINH_MAY);
    const ds = [c];
    buocMayThap(ds, g, 1, 12, 1e5, 1e5, dat); // người chơi nhảy đi rất xa -> cụm phải gieo lại quanh chỗ mới
    expect(Math.hypot(ds[0].x - 1e5, ds[0].z - 1e5)).toBeLessThanOrEqual(BAN_KINH_MAY);
  });

  it('mờ dần khi chạm địa hình: đất càng cao cụm càng nhạt, ngập quá đỉnh thì tắt', () => {
    expect(moTheoDat(300, 100, 0)).toBe(1);
    expect(moTheoDat(300, 100, 200)).toBe(1); // đất vừa chạm đáy cụm
    const giua = moTheoDat(300, 100, 300);
    expect(giua).toBeGreaterThan(0);
    expect(giua).toBeLessThan(1);
    expect(moTheoDat(300, 100, 420)).toBe(0); // đất ngập quá đỉnh cụm
    expect(moTheoDat(300, 100, 500)).toBe(0);
  });

  it('cụm bay vào sườn núi thì ĐỘ MỜ giảm dần (không tắt phụt)', () => {
    const g = gioQuang(0);
    const ds = taoDanCum();
    buocMayThap(ds, g, 0.5, 0, 0, 0, dat);
    for (let i = 0; i < 60; i += 1) buocMayThap(ds, g, 0.5, 1, 0, 0, dat);
    const sang = ds[0].mo;
    expect(sang).toBeGreaterThan(0.5);
    const nui = (x: number, z: number) => 1e4; // "núi" cao ngất: cụm chìm hẳn
    buocMayThap(ds, g, 0.5, 1, 0, 0, nui);
    expect(ds[0].mo).toBeLessThan(sang);
    expect(ds[0].mo).toBeGreaterThan(0);
    for (let i = 0; i < 40; i += 1) buocMayThap(ds, g, 0.5, 1, 0, 0, nui);
    expect(ds[0].mo).toBeLessThan(0.02);
  });

  it('tất định: cùng đồng hồ trò chơi thì hai máy thấy mây như nhau', () => {
    const chay = () => {
      const ds = taoDanCum();
      for (let i = 0; i < 50; i += 1) buocMayThap(ds, tinhGio(i * 0.5, 'quang'), 0.5, i * 0.5, 0, 0, dat);
      return ds;
    };
    expect(chay()).toEqual(chay());
  });

  it('gió càng mạnh mây càng đi nhanh (mưa > quang), lặng gió vẫn trôi', () => {
    const di = (tt: 'quang' | 'mua') => {
      const g = tinhGio(0, tt);
      const ds = taoDanCum();
      buocMayThap(ds, g, 0.5, 0, 0, 0, dat);
      const t = { ...ds[0] };
      buocMayThap(ds, g, 10, 0, 0, 0, dat);
      return Math.hypot(ds[0].x - t.x, ds[0].z - t.z);
    };
    expect(GIO_THOI_TIET.mua.tb).toBeGreaterThan(GIO_THOI_TIET.quang.tb);
    expect(di('mua')).toBeGreaterThan(di('quang'));
    const lang: Gio = { huong: 0, toc: 0 };
    const ds = taoDanCum();
    buocMayThap(ds, lang, 0.5, 0, 0, 0, dat);
    const t = { ...ds[0] };
    buocMayThap(ds, lang, 10, 0, 0, 0, dat);
    expect(Math.hypot(ds[0].x - t.x, ds[0].z - t.z)).toBeGreaterThan(10);
  });

  it('lớp three.js chỉ dựng hình: tắt lớp khi không phải trời quang / mức Thấp (gọi từ vòng lặp)', () => {
    const ma = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
    expect(ma).toContain("thoiTiet.dang() === 'quang' && nc.muc !== 'thap'");
    expect(readFileSync('src/the-gioi/may-thap.ts', 'utf8')).toContain('nhom.visible = bat;');
  });
});

describe('TT1 (c) - kiểu bản đồ lớn + tuyến đường theo mức phóng', () => {
  it('đủ ba kiểu, có nhãn tiếng Việt', () => {
    expect([...DS_KIEU_BAN_DO]).toEqual(['ve-tinh', 'dia-hinh', 'duong-sa']);
    expect(Object.keys(NHAN_KIEU_BAN_DO).sort()).toEqual([...DS_KIEU_BAN_DO].sort());
    expect(NHAN_KIEU_BAN_DO['ve-tinh']).toBe('Vệ tinh');
  });

  it('nhớ lựa chọn; giá trị lạ / kho hỏng lùi về Địa hình', () => {
    const kho = khoGia();
    expect(docKieuBanDo(kho)).toBe('dia-hinh');
    luuKieuBanDo(kho, 've-tinh');
    expect(kho.getItem(KHOA_KIEU_BAN_DO)).toBe('ve-tinh');
    expect(docKieuBanDo(kho)).toBe('ve-tinh');
    expect(docKieuBanDo(khoGia({ [KHOA_KIEU_BAN_DO]: 'ban-do-cua-ai-do' }))).toBe('dia-hinh');
    expect(docKieuBanDo(null)).toBe('dia-hinh');
    expect(() => luuKieuBanDo(null, 'duong-sa')).not.toThrow();
  });

  it('CẤP ĐƯỜNG LỚN TRƯỚC: thu nhỏ hết cỡ chỉ còn quốc lộ / tỉnh lộ, phóng to mới ra ngõ / đường mòn', () => {
    expect(hienDuong('primary', 1)).toBe(true);
    expect(hienDuong('secondary', 1)).toBe(true);
    expect(hienDuong('residential', 1)).toBe(false);
    expect(hienDuong('path', 1)).toBe(false);
    expect(hienDuong('residential', 4)).toBe(true);
    expect(hienDuong('path', 12)).toBe(true);
    // Mức phóng của cấp nhỏ luôn LỚN HƠN (hiện sau) cấp lớn.
    const thu = ['primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'path'];
    for (let i = 1; i < thu.length; i += 1) expect(PHONG_HIEN_DUONG[thu[i]]).toBeGreaterThanOrEqual(PHONG_HIEN_DUONG[thu[i - 1]]);
    // Cấp lạ (dữ liệu OSM đổi) coi như đường nhỏ: không bày ra khi đang xem toàn xã.
    expect(hienDuong('busway', 1)).toBe(false);
    expect(hienDuong('busway', 12)).toBe(true);
  });

  it('bề rộng nét: không mảnh hơn mức tối thiểu của cấp, phóng to thì theo bề rộng thật, có trần', () => {
    expect(netDuong('primary', 0.1)).toBe(NET_TOI_THIEU.primary);
    expect(netDuong('primary', 8)).toBe(8);
    expect(netDuong('primary', 1000)).toBe(26);
    expect(netDuong('primary', 0.1)).toBeGreaterThan(netDuong('residential', 0.1));
    expect(netDuong('loai-la', 0.1)).toBe(1);
  });

  it('nhãn: tên đường chỉ hiện khi nét đường của cấp đó đã hiện và đã phóng đủ to', () => {
    for (const cap of ['primary', 'secondary', 'residential', 'path']) {
      for (const k of [1, 2, 3, 6, 12]) if (hienNhanDuong(cap, k)) expect(hienDuong(cap, k)).toBe(true);
    }
    expect(hienNhanDuong('primary', 1)).toBe(false);
    expect(hienNhanDuong('primary', 3)).toBe(true);
    expect(hienNhanDuong('residential', 3)).toBe(false);
    expect(hienNhanPoi(1.5)).toBe(false);
    expect(hienNhanPoi(2)).toBe(true);
  });
});

describe('TT1 (c) (d) - khung bản đồ lớn trong tham-quan.html', () => {
  const html = readFileSync('tham-quan.html', 'utf8');

  it('có dải nút chọn kiểu nền (dựng bằng mã từ loi/ban-do-kieu.ts)', () => {
    expect(html).toContain('id="ban-do-lon-kieu"');
    expect(html).toContain('aria-label="Kiểu bản đồ"');
    const ma = readFileSync('src/tro-choi/canh-sat.ts', 'utf8');
    expect(ma).toContain('DS_KIEU_BAN_DO.map');
    expect(ma).toContain('luuKieuBanDo(kho, k)');
    expect(ma).toContain('docKieuBanDo(kho)');
  });

  it('"Đi tới" là nút MŨI TÊN SVG nằm TRONG ô tọa độ, vẫn submit form (Enter cũng đi)', () => {
    const o = html.slice(html.indexOf('id="bd-di-toi"'), html.indexOf('id="bd-di-toi"') + 900);
    expect(o).toContain('class="bd-o-boc"');
    expect(o).toContain('id="bd-di"');
    expect(o).toMatch(/<button type="submit" id="bd-di"[^>]*aria-label="Đi tới"/);
    expect(o).toContain('<svg');
    expect(o).not.toMatch(/<button type="submit">Đi tới<\/button>/);
    const css = readFileSync('src/tham-quan.css', 'utf8');
    expect(css).toContain('.bd-o-boc { position: relative;');
    expect(css).toContain('#bd-di { position: absolute;');
  });

  it('bản đồ lớn nhận tuyến đường + ảnh vệ tinh ĐÃ nạp (không tải thêm tệp nào)', () => {
    const ma = readFileSync('src/tro-choi/canh-sat.ts', 'utf8');
    expect(ma).toContain('duong: dlDuong.duong');
    expect(ma).toContain('anh?.image');
    expect(ma).not.toContain('fetch(');
  });
});
