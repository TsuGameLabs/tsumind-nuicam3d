/**
 * MP1 (16/11/2026) - ĐỒNG BỘ THỜI GIAN THỰC: gói nhị phân có phiên bản, đồng hồ chung kiểu NTP, bộ đệm nội suy 100 ms + ngoại suy
 * 250 ms + làm mượt sai số, lưới quan tâm 64 m, nhịp gửi thích ứng, máy khách JSON cũ vẫn chạy, đèn / còi xe đi kèm gói.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CO, DAU_VT, GIAO_THUC, GOI, KHOANG_XA, NGOAI_SUY_TOI_DA, NHAY_XA, SO_O_DEM, TRE_NOI_SUY, dangDiChuyen, ganNhau, giaiGoc, giaiPing,
  giaiPong, giaiVt, giaiVtPhat, gopVt, hieuGoc, khoangGui, khoangPing, loaiGoi, maGoc, maPing, maPong, maVt, maVtPhat, mauTai,
  doiThat, goiDu, mucXem, nenChuyen, taoBoDem, themMauDongHo, themMauVt, veKhung, type DiemVe, type GoiVt,
} from '../dong-bo';
import { maDenMp } from '../goi-xe';
import { kiemTin } from '../../../workers/phong/src/loc';
import { loaiCoi } from '../../the-gioi/nguoi-choi-khac';

const goc: GoiVt = { seq: 7, t: 1_763_300_000_123.5, x: -1700.237, z: 960.004, h: 1.2345, vx: 3.21, vz: -0.5, coi: false, phanh: false };
const diem = (): DiemVe => ({ x: 0, z: 0, h: 0, kieu: 'trong' });

describe('MP1 - gói nhị phân', () => {
  it('vị trí lượng tử 1 cm, góc 16 bit, vận tốc cm/s; gói không delta đúng 26 byte', () => {
    const b = maVt(goc);
    expect(b.byteLength).toBe(DAU_VT);
    const g = giaiVt(b)!;
    expect(g.seq).toBe(7);
    expect(g.t).toBe(goc.t);
    expect(Math.abs(g.x - goc.x)).toBeLessThanOrEqual(0.005);
    expect(Math.abs(g.z - goc.z)).toBeLessThanOrEqual(0.005);
    expect(Math.abs(hieuGoc(g.h, goc.h))).toBeLessThan((2 * Math.PI) / 65536);
    expect(g.vx).toBeCloseTo(3.21, 2);
    expect(g.tt).toBeUndefined();
  });
  it('delta: tt / pt / đèn chỉ có mặt khi gửi kèm; còi / phanh là bit cờ', () => {
    const b = maVt({ ...goc, tt: 'chay', pt: 'cung-1234567', den: 2, coi: true, phanh: true });
    const g = giaiVt(b)!;
    expect(g).toMatchObject({ tt: 'chay', pt: 'cung-1234567', den: 2, coi: true, phanh: true });
    expect(new Uint8Array(b)[1]).toBe(CO.tt | CO.pt | CO.den | CO.coi | CO.phanh);
  });
  it('gói sai dạng / chuỗi lạ / thừa byte / tọa độ ngoài bản đồ bị bỏ', () => {
    const b = new Uint8Array(maVt({ ...goc, tt: 'di' }));
    b[DAU_VT + 1] = '<'.charCodeAt(0);
    expect(giaiVt(b.buffer)).toBeNull();
    const thua = new Uint8Array(DAU_VT + 1); thua.set(new Uint8Array(maVt(goc)));
    expect(giaiVt(thua.buffer)).toBeNull();
    expect(giaiVt(new ArrayBuffer(5))).toBeNull();
    const xa = new Uint8Array(maVt(goc)); new DataView(xa.buffer).setInt32(12, 30000 * 100, true);
    expect(giaiVt(xa.buffer)).toBeNull();
    const den = new Uint8Array(maVt({ ...goc, den: 1 })); den[DAU_VT] = 9;
    expect(giaiVt(den.buffer)).toBeNull();
  });
  it('phòng chuyển tiếp: thêm mã người gửi, thân gói giữ nguyên', () => {
    const b = maVt({ ...goc, pt: 'o-to' });
    const r = giaiVtPhat(maVtPhat(4_294_000_001, b))!;
    expect(r.id).toBe(4_294_000_001);
    expect(r.g).toEqual(giaiVt(b));
    expect(loaiGoi(maVtPhat(1, b))).toBe(GOI.vtPhat);
  });
  it('ping / pong mang giờ máy khách + giờ máy chủ', () => {
    expect(giaiPing(maPing(123.25))).toBe(123.25);
    expect(giaiPong(maPong(1, 2))).toEqual({ t0: 1, mayChu: 2 });
    expect(giaiPing(maPong(1, 2))).toBeNull();
  });
  it('góc quấn đủ vòng', () => {
    expect(giaiGoc(maGoc(-Math.PI / 2))).toBeCloseTo(-Math.PI / 2, 3);
    expect(giaiGoc(maGoc(7 * Math.PI))).toBeCloseTo(Math.PI, 3);
  });
});

describe('MP1 - đồng hồ chung kiểu NTP', () => {
  it('chọn mẫu vòng trễ nhỏ nhất; trễ = vòng của mẫu mới', () => {
    const mau: Parameters<typeof themMauDongHo>[0] = [];
    // Giờ máy chủ = giờ máy + 5000; mẫu 1 kẹt hàng đợi 400 ms một chiều.
    themMauDongHo(mau, { gui: 0, nhan: 440, mayChu: 5000 + 40 });
    const kq = themMauDongHo(mau, { gui: 1000, nhan: 1060, mayChu: 6000 + 30 });
    expect(kq.lech).toBeCloseTo(5000, 0);
    expect(kq.tre).toBe(60);
    for (let i = 0; i < 20; i += 1) themMauDongHo(mau, { gui: i, nhan: i + 100, mayChu: 5050 + i });
    expect(mau.length).toBe(8);
  });
});

describe('MP1 - bộ đệm nội suy / ngoại suy / làm mượt', () => {
  it('vẽ ở 100 ms trong quá khứ, nội suy giữa hai gói (cả góc qua ±pi)', () => {
    const b = taoBoDem();
    themMauVt(b, 1000, 0, 0, 3.1, 0, 0);
    themMauVt(b, 1050, 1, 0, -3.1, 0, 0);
    const d = mauTai(b, 1025, diem());
    expect(d.kieu).toBe('noi');
    expect(d.x).toBeCloseTo(0.5);
    expect(Math.abs(Math.abs(d.h) - Math.PI)).toBeLessThan(0.01);
    expect(veKhung(b, 1025 + TRE_NOI_SUY, 0.016, diem()).x).toBeCloseTo(0.5);
  });
  it('hết gói: ngoại suy theo vận tốc tối đa 250 ms rồi đứng', () => {
    const b = taoBoDem();
    themMauVt(b, 0, 0, 0, 0, 10, 0);
    expect(mauTai(b, 100, diem())).toMatchObject({ kieu: 'ngoai', x: 1 });
    expect(mauTai(b, 1000, diem())).toMatchObject({ kieu: 'giu', x: (10 * NGOAI_SUY_TOI_DA) / 1000 });
  });
  it('gói tới muộn sửa đoán sai: KHÔNG nhảy, sai số tắt dần', () => {
    const b = taoBoDem();
    themMauVt(b, 0, 0, 0, 0, 10, 0);
    const a = veKhung(b, 200 + TRE_NOI_SUY, 0.016, diem()).x; // ngoại suy: 2 m
    expect(a).toBeCloseTo(2);
    // Thật ra người đó đã dừng ở 1 m (gói mốc 100).
    themMauVt(b, 100, 1, 0, 0, 0, 0);
    const sau = veKhung(b, 200 + TRE_NOI_SUY, 0, diem()).x;
    expect(sau).toBeCloseTo(2, 3);
    let x = sau;
    for (let i = 0; i < 60; i += 1) x = veKhung(b, 200 + TRE_NOI_SUY + i * 16, 0.016, diem()).x;
    expect(Math.abs(x - 1)).toBeLessThan(0.01);
  });
  it('dịch chuyển xa (> NHAY_XA m) đặt thẳng, không trượt', () => {
    const b = taoBoDem();
    themMauVt(b, 0, 0, 0, 0, 0, 0);
    veKhung(b, 50 + TRE_NOI_SUY, 0.016, diem());
    themMauVt(b, 40, NHAY_XA + 50, 0, 0, 0, 0);
    expect(veKhung(b, 50 + TRE_NOI_SUY, 0, diem()).x).toBeCloseTo(NHAY_XA + 50);
  });
  it('vòng đệm cố định (không cấp phát thêm), bỏ gói cũ / trùng', () => {
    const b = taoBoDem();
    const o = b.o;
    for (let i = 0; i < 40; i += 1) themMauVt(b, i * 50, i, 0, 0, 0, 0);
    expect(b.o).toBe(o);
    expect(b.n).toBe(SO_O_DEM);
    expect(themMauVt(b, 10, 0, 0, 0, 0, 0)).toBe(false);
    expect(mauTai(b, 39 * 50 - 25, diem()).x).toBeCloseTo(38.5);
  });
  it('20 Hz có rung mạng 0-80 ms: chỗ vẽ liên tục (không bước > 0,2 m ở 5 m/s, 60 khung/giây)', () => {
    const b = taoBoDem();
    let truoc = NaN; let maxBuoc = 0;
    let tGoi = 0; let den = 0; const hang: Array<[number, number]> = [];
    // Người chạy thẳng 5 m/s; gói 20 Hz đến trễ 30 ms + rung giả ngẫu nhiên tất định.
    for (let tVe = 0; tVe < 5000; tVe += 1000 / 60) {
      while (tGoi <= tVe) { den = (den * 1103515245 + 12345) % 2147483648; hang.push([tGoi, tGoi + 30 + (den % 80)]); tGoi += 50; }
      hang.sort((p, q) => p[1] - q[1]);
      while (hang.length && hang[0][1] <= tVe) { const [t] = hang.shift()!; themMauVt(b, t, t / 200, 0, 0, 5, 0); }
      const x = veKhung(b, tVe, 1 / 60, diem()).x;
      if (tVe > 500 && Number.isFinite(truoc)) maxBuoc = Math.max(maxBuoc, Math.abs(x - truoc));
      truoc = x;
    }
    expect(maxBuoc).toBeLessThan(0.2);
  });
});

describe('MP1 - lưới quan tâm + nhịp gửi', () => {
  it('cùng / kề ô 64 m là gần; chưa biết chỗ người nhận thì gửi đủ', () => {
    expect(ganNhau({ x: 10, z: 10 }, { x: 120, z: 10 })).toBe(true);
    expect(ganNhau({ x: 10, z: 10 }, { x: 200, z: 10 })).toBe(false);
    expect(ganNhau({ x: 10, z: 10 }, undefined)).toBe(true);
  });
  it('người xa nhận tối đa 1 gói / giây trừ khi trạng thái đổi', () => {
    expect(nenChuyen(false, false, 1000, 500)).toBe(false);
    expect(nenChuyen(false, false, 500 + KHOANG_XA, 500)).toBe(true);
    expect(nenChuyen(false, true, 600, 500)).toBe(true);
  });
  it('gói khóa lặp lại cùng trạng thái KHÔNG tính là đổi; đổi thật / chưa có trạng thái thì có', () => {
    const cu = { x: 0, z: 0, h: 0, tt: 'lai', pt: 'o-to', den: 1 as const };
    const g: GoiVt = { seq: 1, t: 1, x: 1, z: 1, h: 0, vx: 0, vz: 0, coi: false, phanh: false };
    expect(doiThat(cu, g)).toBe(false);
    expect(doiThat(cu, { ...g, tt: 'lai', pt: 'o-to', den: 1 })).toBe(false);
    expect(doiThat(cu, { ...g, den: 2 })).toBe(true);
    expect(doiThat(cu, { ...g, pt: 'di-bo' })).toBe(true);
    expect(doiThat(undefined, g)).toBe(true);
  });
  it('gói cho người xa mang ĐẦY ĐỦ trạng thái lưu dù gói gốc không kèm', () => {
    const g: GoiVt = { seq: 9, t: 5, x: 3, z: 4, h: 1, vx: 0, vz: 0, coi: true, phanh: false };
    const r = giaiVtPhat(maVtPhat(7, maVt(goiDu(g, { x: 3, z: 4, h: 1, tt: 'lai', pt: 'xe-may', den: 2 }))));
    expect(r?.g).toMatchObject({ tt: 'lai', pt: 'xe-may', den: 2, coi: true, x: 3, z: 4 });
  });
  it('20 Hz đi / 10 Hz đứng khi có người gần; thưa khi xa / một mình', () => {
    expect(1000 / khoangGui(true, 'gan')).toBe(20);
    expect(1000 / khoangGui(false, 'gan')).toBe(10);
    expect(khoangGui(false, 'xa')).toBeLessThan(20000); // máy nhận coi im lặng 20 giây là đã rời
    expect(khoangGui(false, 'mot-minh')).toBeGreaterThan(10000); // Durable Object ngủ đông được
    expect(khoangPing('mot-minh')).toBeGreaterThan(khoangPing('gan'));
    expect(dangDiChuyen(0.1, 0, 0)).toBe(false);
    expect(dangDiChuyen(1, 0, 0)).toBe(true);
  });
  it('mức xem', () => {
    expect(mucXem({ x: 0, z: 0 }, [])).toBe('mot-minh');
    expect(mucXem({ x: 0, z: 0 }, [{ x: 500, z: 0 }])).toBe('xa');
    expect(mucXem({ x: 0, z: 0 }, [{ x: NaN, z: NaN }, { x: 50, z: 0 }])).toBe('gan');
  });
  it('trạng thái phòng gộp delta', () => {
    const a = gopVt(undefined, goc);
    expect(a).toMatchObject({ tt: 'dung', pt: 'di-bo', den: 0 });
    expect(gopVt({ ...a, pt: 'o-to', den: 1 }, { ...goc, tt: 'di' })).toMatchObject({ tt: 'di', pt: 'o-to', den: 1 });
  });
});

describe('MP1 - máy chủ phòng + máy khách', () => {
  const phong = readFileSync('workers/phong/src/index.ts', 'utf8');
  const khach = readFileSync('src/giao-dien/nhieu-nguoi.ts', 'utf8');
  it('lời chào mang phiên bản giao thức; JSON cũ vẫn hợp lệ', () => {
    expect(kiemTin(JSON.stringify({ t: 'chao', ten: 'Lan', hinh: {}, gt: GIAO_THUC }))).toMatchObject({ gt: 2 });
    expect(kiemTin(JSON.stringify({ t: 'chao', ten: 'Lan', hinh: {} }))).not.toHaveProperty('gt');
    expect(khach).toContain("t: 'chao', gt: GIAO_THUC");
  });
  it('phòng: hạn mức nhị phân riêng, pong, chuyển theo lưới quan tâm, JSON cho máy khách cũ, người mới thấy chỗ đứng', () => {
    expect(phong).toContain('the.nb > HAN_NHI_PHAN');
    expect(phong).toContain('the.tin > HAN_JSON');
    expect(phong).toContain('maPong(t0, bay)');
    expect(phong).toContain('ganNhau(the.vt, n.vt)');
    expect(phong).toContain('n.gt === GIAO_THUC');
    expect(phong).toContain('jsonVt(the.id, the.vt)');
    expect(phong).toContain('...(t.vt ? { vt: t.vt } : {})');
    // Gói chưa chào / mốc giờ lệch xa bị bỏ.
    expect(phong).toContain("if (loai !== GOI.vt || !the.chao) return;");
    expect(phong).toContain('Math.abs(g.t - bay) > 30_000');
  });
  it('máy khách: nhận nhị phân, vẽ từ bộ đệm, chấm mạng đo liên tục', () => {
    expect(khach).toContain("ws.binaryType = 'arraybuffer'");
    expect(khach).toContain('veKhung(k.bd, bayChung, dt, diem)');
    expect(khach).toContain('treMs = kq.tre');
  });
  it('xe + đèn + còi: mã đèn, loại còi theo xe, vòng lặp gửi kèm', () => {
    expect(maDenMp('tat')).toBe(0);
    expect(maDenMp('cos')).toBe(1);
    expect(maDenMp('pha')).toBe(2);
    expect(maDenMp('tat', true)).toBe(2);
    expect(loaiCoi('xe-dap')).toBe('chuong');
    expect(loaiCoi('o-to')).toBe('o-to');
    expect(readFileSync('src/tro-choi/vong-lap.ts', 'utf8')).toContain('den: maDenMp(nc.cheDoDen');
    expect(readFileSync('src/the-gioi/nguoi-choi-khac.ts', 'utf8')).toContain('v.den.dat(bat, Boolean(k.phanh))');
  });
});
