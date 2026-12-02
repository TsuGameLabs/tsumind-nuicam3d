/**
 * NT4 (30/11/2026) - HIỆU NĂNG NATIVE. Kiểm bốn thứ:
 *   1. Đo thời gian khung + tỉ lệ phân giải động + nhịp khung (`src/loi/nhip-khung.ts`) - THUẦN nên kiểm được từng bước.
 *   2. Chính sách đồ họa theo nền (`src/nen-tang/do-hoa.ts`): KTX2 chỉ bật trong vỏ, WebGPU chỉ sau cờ, mức theo hạng máy.
 *   3. `tools/dong-goi/chi-tieu-native.json` = MỘT nguồn: khớp bảng hạng máy (mục 6.1), hằng số thời gian khung (mục 6.2)
 *      và ngân sách gói web của `tools/kiem-tra/ngan-sach.mjs`. Lệch là đỏ ở cổng, không phải phát hiện lúc đo tay.
 *   4. `AssetManager` đi qua lớp nền tảng (không còn đường web cứng) và chuỗi build native không đụng `public/models`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GIAY_BO_QUA, TRAN_KHUNG_MS, TRAN_P99_MS, dungSaiNhip, nganSachKhung, taoDoKhung, taoNhip, taoTiLeDong } from '../nhip-khung';
import { boKhung } from '../thiet-bi';
import { nguongTheoChiTieu, taoBoThichUng, THAM_SO } from '../chat-luong';
import { docHangMay, type TinHieuMay } from '../hang-may';
import { cauHinhDoHoa, coBat, duocDungKtx2, nenDungWebGpu, DUONG_BASIS } from '../../nen-tang/do-hoa';
import { tinhKhaNang } from '../../nen-tang/kha-nang';

const CHI_TIEU = JSON.parse(readFileSync('tools/dong-goi/chi-tieu-native.json', 'utf8'));

describe('NT4 - đo thời gian khung', () => {
  it('phân vị + lớn nhất + trung bình của đúng cửa sổ đang giữ', () => {
    const d = taoDoKhung(100);
    for (let i = 1; i <= 100; i += 1) d.ghi(i);
    expect(d.so()).toBe(100);
    expect(d.p(0.5)).toBe(50);
    expect(d.p(0.95)).toBe(95);
    expect(d.p(0.99)).toBe(99);
    expect(d.lonNhat()).toBe(100);
    expect(d.trungBinh()).toBeCloseTo(50.5, 6);
  });

  it('vành khuyên: mẫu cũ bị đẩy ra khỏi trung bình', () => {
    const d = taoDoKhung(4);
    for (const x of [100, 100, 100, 100, 10, 10, 10, 10]) d.ghi(x);
    expect(d.so()).toBe(4);
    expect(d.trungBinh()).toBe(10);
    expect(d.p(0.99)).toBe(10);
  });

  it('đếm khung vượt trần 100 ms kể cả khi đã rời cửa sổ; bỏ số đo vô lý', () => {
    const d = taoDoKhung(3);
    d.ghi(120); d.ghi(10); d.ghi(10); d.ghi(10); d.ghi(10);
    expect(d.soVuot()).toBe(1);
    d.ghi(Number.NaN); d.ghi(-5);
    expect(d.so()).toBe(3);
    d.xoa();
    expect(d.so()).toBe(0);
    expect(d.soVuot()).toBe(0);
  });

  it('cửa sổ rỗng trả 0, không ném lỗi', () => {
    const d = taoDoKhung(8);
    expect(d.p(0.95)).toBe(0);
    expect(d.trungBinh()).toBe(0);
  });

  it('ngân sách khung = 1000 / chỉ tiêu, thiếu thì coi như 60', () => {
    expect(nganSachKhung(60)).toBeCloseTo(16.67, 2);
    expect(nganSachKhung(30)).toBeCloseTo(33.33, 2);
    expect(nganSachKhung(0)).toBeCloseTo(nganSachKhung(60), 6);
  });
});

describe('NT4 - tỉ lệ phân giải động theo thời gian khung', () => {
  const chay = (t: ReturnType<typeof taoTiLeDong>, ms: number, soKhung: number): Array<number> => {
    const doi: number[] = [];
    for (let i = 0; i < soKhung; i += 1) { const x = t.ghi(ms); if (x !== null) doi.push(x); }
    return doi;
  };

  it('chậm hơn ngân sách thì HẠ dần tới sàn, không quá sàn', () => {
    const t = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10, san: 0.6 });
    const doi = chay(t, 40, 400);
    expect(doi[0]).toBeLessThan(1);
    expect(t.tiLe()).toBe(0.6);
    expect(Math.min(...doi)).toBe(0.6);
  });

  it('chậm GẤP RƯỠI ngân sách thì hạ hai bậc một lượt (không chịu giật thêm mấy lượt)', () => {
    const cham = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10, buoc: 0.05 });
    chay(cham, 18.5, 20);
    const vua = cham.tiLe();
    const ret = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10, buoc: 0.05 });
    chay(ret, 40, 20);
    expect(1 - ret.tiLe()).toBeCloseTo(2 * (1 - vua), 6);
  });

  it('dư sức nhiều lượt liền thì NÂNG lại, không vượt trần', () => {
    const t = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10, duLien: 2 });
    chay(t, 40, 200);
    expect(t.tiLe()).toBe(0.5);
    chay(t, 5, 600);
    expect(t.tiLe()).toBe(1);
  });

  it('ở giữa hai ngưỡng thì GIỮ NGUYÊN (vùng trễ - không dao động)', () => {
    const t = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10 });
    const doi = chay(t, nganSachKhung(60) * 0.9, 300);
    expect(doi).toEqual([]);
    expect(t.tiLe()).toBe(1);
  });

  it('nâng rồi phải hạ ngay: số lượt chờ nâng nhân đôi', () => {
    const t = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10, duLien: 2 });
    chay(t, 40, 60);
    const sauHa = t.tiLe();
    chay(t, 5, 40);
    expect(t.tiLe()).toBeGreaterThan(sauHa);
    const nhanh = chay(t, 40, 40).length;
    // Lượt chờ đã nhân đôi -> cùng số khung dư thì nâng ÍT hơn lần trước.
    const sau = chay(t, 5, 40).length;
    expect(nhanh).toBeGreaterThan(0);
    expect(sau).toBeLessThanOrEqual(1);
  });

  it('đổi chỉ tiêu / đặt lại tỉ lệ từ ngoài (đổi mức đồ họa, khóa khung hình khi pin yếu)', () => {
    const t = taoTiLeDong({ chiTieuFps: 60, cuaSo: 10 });
    t.datChiTieu(30);
    expect(t.nganSach()).toBeCloseTo(33.33, 2);
    chay(t, 25, 100);
    expect(t.tiLe()).toBe(1);
    t.dat(0.7);
    expect(t.tiLe()).toBe(0.7);
  });
});

describe('NT4 - nhịp khung', () => {
  /** Chạy `so` khung của một màn hình nhịp `nhip` ms (lệch ngẫu nhiên tiền định `jitter`), trả các khung được vẽ. */
  const manHinh = (n: ReturnType<typeof taoNhip>, nhip: number, so: number, jitter = 0): number[] => {
    const ve: number[] = [];
    let t = 0;
    for (let i = 0; i < so; i += 1) {
      t += nhip + (jitter === 0 ? 0 : ((i * 7919) % 11) / 10 * jitter - jitter / 2);
      if (n.nen(t)) ve.push(t);
    }
    return ve;
  };

  it('không khóa thì vẽ mọi khung', () => {
    const n = taoNhip(0);
    expect([0, 16, 32, 48].every((t) => n.nen(t))).toBe(true);
  });

  it('khóa 30 trên màn 60 Hz: vẽ ĐỀU một khung cách một khung', () => {
    const n = taoNhip(30);
    const ve = manHinh(n, 1000 / 60, 60);
    const cach = ve.slice(1).map((x, i) => Math.round((x - ve[i]) / (1000 / 60)));
    expect(new Set(cach)).toEqual(new Set([2]));
    expect(ve.length).toBeGreaterThanOrEqual(29);
  });

  it('KHÔNG BAO GIỜ vượt trần đã khóa (dung sai < nửa nhịp)', () => {
    for (const tran of [30, 45, 60]) {
      const n = taoNhip(tran);
      const ve = manHinh(n, 1000 / 60, 240, 4);
      const giay = (ve[ve.length - 1] - ve[0]) / 1000;
      expect((ve.length - 1) / giay).toBeLessThanOrEqual(tran + 0.5);
    }
  });

  it('màn 60 Hz nhịp dao động: không bỏ khung nào - `boKhung` trừ cứng 1,5 ms thì bỏ', () => {
    const n = taoNhip(60);
    const ve = manHinh(n, 1000 / 60, 120, 6);
    expect(ve.length).toBe(120);
    // Cùng chuỗi khung ấy đưa qua cách cũ: có khung bị bỏ (chính là chỗ giật mà nhịp mới chữa).
    let truoc = -1;
    let bo = 0;
    let t = 0;
    for (let i = 0; i < 120; i += 1) {
      t += 1000 / 60 + ((i * 7919) % 11) / 10 * 6 - 3;
      if (boKhung(t, truoc, 60)) bo += 1; else truoc = t;
    }
    expect(bo).toBeGreaterThan(0);
  });

  it('nghẽn một lúc thì lấy mốc MỚI, không vẽ dồn cho kịp', () => {
    const n = taoNhip(30);
    n.nen(0);
    n.nen(16.7);
    expect(n.nen(500)).toBe(true);
    expect(n.nen(516.7)).toBe(false);
    expect(n.nen(533.4)).toBe(true);
  });

  it('đổi trần khung hình lúc chạy (tiết kiệm pin) lấy lại mốc', () => {
    const n = taoNhip(60);
    n.nen(0);
    n.dat(30);
    expect(n.tran()).toBe(30);
    expect(n.nen(100)).toBe(true);
    expect(n.nhipManHinh()).toBeGreaterThan(0);
  });

  it('dung sai = 1/4 nhịp màn hình, kẹp trong [1,5; 4] ms', () => {
    expect(dungSaiNhip(16.7)).toBeCloseTo(4.175 > 4 ? 4 : 4.175, 3);
    expect(dungSaiNhip(8.3)).toBeCloseTo(2.075, 3);
    expect(dungSaiNhip(4)).toBe(1.5);
    expect(dungSaiNhip(0)).toBe(4);
  });
});

describe('NT4 - chính sách đồ họa theo nền (do-hoa.ts)', () => {
  const kn = (x: Partial<TinHieuMay> & { webgpu?: boolean } = {}) =>
    tinhKhaNang(x.heDieuHanh === 'windows' ? 'tauri' : 'tauri', {
      ua: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
      soLoi: 8, boNhoGb: 8, soCham: 5, dpr: 3, coWebGpu: x.webgpu, thuWebGl2: () => true, thuLuu: () => true,
    });

  it('KTX2: bản web TẮT, vỏ native BẬT (và tắt khi không có WebGL2)', () => {
    expect(duocDungKtx2('web', true)).toBe(false);
    expect(duocDungKtx2('tauri', true)).toBe(true);
    expect(duocDungKtx2('tauri', false)).toBe(false);
    expect(tinhKhaNang('web', { thuWebGl2: () => true }).ktx2).toBe(false);
    expect(tinhKhaNang('tauri', { thuWebGl2: () => true }).ktx2).toBe(true);
  });

  it('WebGPU TẮT mặc định: phải có cờ + có WebGPU + đang ở vỏ native', () => {
    const co = { webgpu: true, webgl2: true };
    expect(nenDungWebGpu('tauri', co, false)).toBe(false);
    expect(nenDungWebGpu('web', co, true)).toBe(false);
    expect(nenDungWebGpu('tauri', { webgpu: false, webgl2: true }, true)).toBe(false);
    expect(nenDungWebGpu('tauri', co, true)).toBe(true);
    expect([coBat('1'), coBat('true'), coBat('0'), coBat(null), coBat('x')]).toEqual([true, true, false, false, false]);
  });

  it('cấu hình lấy mức + chỉ tiêu + ngân sách khung theo HẠNG MÁY, KTX2 bật, WebGPU tắt', () => {
    const k = kn();
    const c = cauHinhDoHoa('tauri', k);
    expect(c.muc).toBe(k.hang.muc);
    expect(c.tran).toBe(k.hang.muc);
    expect(c.chiTieuFps).toBe(k.hang.fps);
    expect(c.nganSachKhungMs).toBeCloseTo(1000 / k.hang.fps, 6);
    expect(c.tiLeTran).toBe(THAM_SO[k.hang.muc].tiLeDiemAnh);
    expect(c.nguongMuc).toEqual(nguongTheoChiTieu(k.hang.fps));
    expect(c.ktx2).toBe(true);
    expect(c.webgpu).toBe(false);
    expect(c.duongBasis).toBe(DUONG_BASIS);
  });
});

describe('NT4 - ngưỡng thích ứng theo chỉ tiêu hạng máy', () => {
  it('hạ ở 85 % chỉ tiêu, nâng khi vượt 115 %, luôn chừa khoảng trễ', () => {
    expect(nguongTheoChiTieu(45)).toEqual({ ha: 38, nang: 52 });
    expect(nguongTheoChiTieu(58)).toEqual({ ha: 49, nang: 67 });
    const n = nguongTheoChiTieu(30);
    expect(n.nang - n.ha).toBeGreaterThanOrEqual(8);
  });

  it('bộ thích ứng dùng ngưỡng riêng khi được truyền vào (bản native), không thì giữ bảng web', () => {
    // Chỉ tiêu 58 fps ở mức "cao": 52 khung/giây là ĐỦ với bảng web (ngưỡng hạ 50) nhưng CHƯA đạt chỉ tiêu hạng máy (49... 
    // ngưỡng hạ 49) -> dùng ngưỡng riêng chặt hơn thì vẫn chưa hạ; 45 thì cả hai đều hạ.
    const web = taoBoThichUng('cao', 'cao');
    const native = taoBoThichUng('cao', 'cao', { cao: nguongTheoChiTieu(58) });
    const ghi = (b: ReturnType<typeof taoBoThichUng>, fps: number, lan: number) => {
      let doi = null;
      for (let i = 0; i < lan; i += 1) doi = b.ghi(fps) ?? doi;
      return doi;
    };
    expect(ghi(web, 45, 10)).not.toBeNull();
    expect(ghi(native, 45, 10)).not.toBeNull();
    expect(ghi(taoBoThichUng('cao', 'cao', { cao: { ha: 10, nang: 999 } }), 45, 10)).toBeNull();
  });
});

describe('NT4 - chỉ tiêu mục 6.2 là MỘT nguồn', () => {
  it('bảng FPS p95 khớp `src/loi/hang-may.ts` (mục 6.1)', () => {
    const may = (x: Partial<TinHieuMay>): TinHieuMay => ({ heDieuHanh: 'android', webView: 130, ...x });
    const hang = [
      may({ soLoi: 8, boNhoGb: 8 }),
      may({ soLoi: 6, boNhoGb: 6 }),
      may({ soLoi: 4, boNhoGb: 4 }),
      may({ heDieuHanh: 'windows', soLoi: 8, boNhoGb: 8 }),
      may({ heDieuHanh: 'windows', soLoi: 16, boNhoGb: 32 }),
    ].map((t) => docHangMay(t));
    for (const h of hang) expect(CHI_TIEU.fpsP95[h.hang]).toBe(h.fps);
    expect(Object.keys(CHI_TIEU.fpsP95).sort()).toEqual([...new Set(hang.map((h) => h.hang))].sort());
  });

  it('hằng số thời gian khung khớp `src/loi/nhip-khung.ts`', () => {
    expect(CHI_TIEU.khungP99Ms).toBe(TRAN_P99_MS);
    expect(CHI_TIEU.khungToiDaMs).toBe(TRAN_KHUNG_MS);
    expect(CHI_TIEU.giayBoQua).toBe(GIAY_BO_QUA);
  });

  it('ngân sách gói web khớp `tools/kiem-tra/ngan-sach.mjs` (phase native KHÔNG được làm gói web to ra)', () => {
    const s = readFileSync('tools/kiem-tra/ngan-sach.mjs', 'utf8');
    const m = /jsKhoiDongGzip:\s*(\d+)\s*\*\s*1024/.exec(s);
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBe(CHI_TIEU.goiWebKb);
  });
});

describe('NT4 - AssetManager qua lớp nền tảng + chuỗi build native', () => {
  const ql = readFileSync('src/tai-nguyen/quan-ly.ts', 'utf8');

  it('manifest + mô hình đi qua `duongNen` (vỏ native đọc `tg://`, web giữ URL cũ)', () => {
    expect(ql).toMatch(/duongNen\('\/models\/manifest\.json'\)/);
    expect(ql).toMatch(/duongNen\(duongTaiNguyen\(manifest, ma\)\)/);
    expect(ql).not.toMatch(/fetch\('\/models\/manifest\.json'/);
  });

  it('bộ nạp KTX2 chỉ nạp khi nền cho phép (bản web không tải bộ giải mã không dùng tới)', () => {
    expect(ql).toMatch(/duocDungKtx2\(NEN,/);
    expect(ql).toMatch(/coKtx2\s*\n?\s*\?\s*import\('three\/examples\/jsm\/loaders\/KTX2Loader\.js'\)/);
  });

  it('chuỗi build native dựng KTX2 vào `dist-native/models`, KHÔNG đụng `public/models` của bản web', () => {
    const sh = readFileSync('tools/dong-goi/native.sh', 'utf8');
    expect(sh).toMatch(/TN_KTX2=1/);
    expect(sh).toMatch(/TN_RA="\$PWD\/dist-native\/models"/);
    expect(sh).toMatch(/kiem-basis\.mjs/);
    expect(sh).not.toMatch(/TN_RA=.*public\/models/);
  });
});
