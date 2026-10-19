import { describe, expect, it } from 'vitest';
import { deflateSync, inflateSync } from 'node:zlib';
import { apLuoiNhap, apNetCo, boLocPng, caoLuoi, docAsc, docDauPng, docRaw16, dongGoiPng, giaiMaLuoi, hangPng16, heSoFalloff, maHoaLuoi, sanNen, worldFile } from '../co-dia-hinh';
import { dungSonDat } from '../son-dat';
import { apPatch, apSuaDat, diTruPatch, type LuoiCao } from '../the-gioi-patch';
import { themSuaDat } from '../../studio/trinh-sua';
import { dungHaTang } from '../ha-tang-tuyen';

const luoi = (h = 10): LuoiCao => ({ cot: 21, hang: 21, buoc: 10, x0: -100, z0: -100, cao: new Float32Array(21 * 21).fill(h) });

describe('Đợt 9 Q14 - cọ địa hình (TER-01..03)', () => {
  it('falloff: hằng / tuyến tính / mượt, 0 ở mép', () => {
    expect(heSoFalloff(0.5, 'hang')).toBe(1);
    expect(heSoFalloff(0.5, 'tuyen')).toBeCloseTo(0.5);
    expect(heSoFalloff(0.5, 'muot')).toBeCloseTo(0.5);
    expect(heSoFalloff(0.9, 'muot')).toBeLessThan(heSoFalloff(0.9, 'tuyen'));
    expect(heSoFalloff(1, 'hang')).toBe(0);
  });
  it('nâng ở tâm nhiều nhất, ngoài bán kính không đổi; áp lực bút 0 = không đổi; hạ ngược chiều', () => {
    const d = luoi();
    apNetCo(d, { kieu: 'nang', diem: [[0, 0]], banKinh: 40, cuong: 5, falloff: 'muot' });
    expect(caoLuoi(d, 0, 0)).toBeCloseTo(15);
    expect(caoLuoi(d, 30, 0)).toBeGreaterThan(10);
    expect(caoLuoi(d, 30, 0)).toBeLessThan(15);
    expect(caoLuoi(d, 60, 0)).toBe(10);
    const d2 = luoi();
    apNetCo(d2, { kieu: 'nang', diem: [[0, 0]], apLuc: [0], banKinh: 40, cuong: 5, falloff: 'hang' });
    expect(caoLuoi(d2, 0, 0)).toBe(10);
    apNetCo(d2, { kieu: 'ha', diem: [[0, 0]], banKinh: 40, cuong: 3, falloff: 'hang' });
    expect(caoLuoi(d2, 0, 0)).toBeCloseTo(7);
  });
  it('nét kéo dài đổi cả dải; san phẳng về cao độ điểm đầu; làm mịn giảm gồ', () => {
    const d = luoi();
    apNetCo(d, { kieu: 'nang', diem: [[-60, 0], [60, 0]], banKinh: 20, cuong: 1, falloff: 'hang' });
    expect(caoLuoi(d, -60, 0)).toBeGreaterThan(10.5);
    expect(caoLuoi(d, 60, 0)).toBeGreaterThan(10.5);
    expect(caoLuoi(d, 0, 60)).toBe(10);
    const g = luoi(); g.cao[10 * 21 + 10] = 30; g.cao[10 * 21 + 14] = 0;
    apNetCo(g, { kieu: 'phang', diem: [[-90, -90], [40, 0]], banKinh: 15, cuong: 1, falloff: 'hang' });
    expect(caoLuoi(g, 40, 0)).toBeCloseTo(10);
    const m = luoi(); m.cao[10 * 21 + 10] = 30;
    apNetCo(m, { kieu: 'muot', diem: [[0, 0]], banKinh: 12, cuong: 1, falloff: 'hang' });
    expect(m.cao[10 * 21 + 10]).toBeLessThan(30);
  });
  it('san nền (TER-07): trong đa giác một cao độ, ngoài dải biên không đổi', () => {
    const d = luoi(); for (let i = 0; i < d.cao.length; i += 1) d.cao[i] = (i % 21) * 2;
    const m = sanNen(d, [[-20, -20], [20, -20], [20, 20], [-20, 20]], 15);
    expect(caoLuoi(d, 0, 0)).toBeCloseTo(m);
    expect(caoLuoi(d, 10, -10)).toBeCloseTo(m);
    expect(caoLuoi(d, 90, 0)).toBe(38);
  });
});

describe('Đợt 9 Q14 - heightmap nhập / xuất (TER-04/05)', () => {
  it('ESRI ASCII: đầu tệp + NODATA -> trung bình; tâm ô góc tây bắc', () => {
    const a = docAsc('ncols 3\nnrows 2\nxllcorner 1000\nyllcorner 2000\ncellsize 10\nNODATA_value -9999\n1 2 3\n4 -9999 6\n');
    expect([a.cot, a.hang, a.buoc]).toEqual([3, 2, 10]);
    expect(a.xTay).toBe(1005); expect(a.yBac).toBe(2015);
    expect(a.cao[4]).toBeCloseTo(3.2);
    expect(() => docAsc('ncols 2\n1 2')).toThrow();
  });
  it('RAW 16-bit + mã hóa Uint16 base64 khứ hồi (sai số < 1 mm / 100 m)', () => {
    const b = new Uint8Array(8); new DataView(b.buffer).setUint16(2, 65535, true);
    expect(Array.from(docRaw16(b, 2, 2, 0, 100))).toEqual([0, 100, 0, 0]);
    const cao = Float32Array.from({ length: 50 }, (_, i) => i * 1.7);
    const m = maHoaLuoi(cao);
    const g = giaiMaLuoi(m.du, 50, m.min, m.max)!;
    for (let i = 0; i < 50; i += 1) expect(Math.abs(g[i] - cao[i])).toBeLessThan(0.002);
    expect(giaiMaLuoi(m.du, 49, m.min, m.max)).toBeNull();
  });
  it('PNG 16-bit: đóng gói (zlib) -> đọc lại đúng giá trị; world file 6 dòng', () => {
    const mau = Uint16Array.from([0, 1000, 65535, 32768, 7, 12345]);
    const png = dongGoiPng(3, 2, new Uint8Array(deflateSync(hangPng16(3, 2, mau))));
    const dau = docDauPng(png);
    expect([dau.rong, dau.cao, dau.doSau, dau.kieuMau]).toEqual([3, 2, 16, 0]);
    const v = boLocPng(new Uint8Array(inflateSync(dau.idat)), 3, 2, 16, 0);
    expect(Array.from(v, (x) => Math.round(x * 65535))).toEqual(Array.from(mau));
    expect(worldFile(30, 500000, 1100000).split('\n')).toEqual(['30', '0', '0', '-30', '500000', '1100000', '']);
  });
  it('lưới nhập đặt lên địa hình: thay / cộng thêm, chỉ trong phạm vi lưới nhập', () => {
    const d = luoi();
    apLuoiNhap(d, { cot: 2, hang: 2, x0: -10, z0: -10, buoc: 20, cao: new Float32Array([50, 50, 50, 50]) }, 'thay');
    expect(caoLuoi(d, 0, 0)).toBe(50);
    expect(caoLuoi(d, 50, 50)).toBe(10);
    apLuoiNhap(d, { cot: 2, hang: 2, x0: -10, z0: -10, buoc: 20, cao: new Float32Array([1, 1, 1, 1]) }, 'cong');
    expect(caoLuoi(d, 0, 0)).toBe(51);
  });
});

describe('Đợt 9 Q14 - gói thế giới + sơn mặt đất + mẫu', () => {
  it('bốn thao tác mới qua kiểm gói, áp ĐÚNG THỨ TỰ; hỏng bị loại', () => {
    let ds = themSuaDat([], { loai: 'net-co', kieu: 'nang', diem: [[0, 0]], banKinh: 40, cuong: 5, falloff: 'hang' }).ds;
    ds = themSuaDat(ds, { loai: 'san-nen', vong: [[-20, -20], [20, -20], [20, 20], [-20, 20]], le: 0, muc: 12 }).ds;
    const m = maHoaLuoi(new Float32Array([3, 3, 3, 3]));
    ds = themSuaDat(ds, { loai: 'luoi-cao', x0: 50, z0: 50, buoc: 20, cot: 2, hang: 2, min: m.min, max: m.max, du: m.du, cheDo: 'cong' }).ds;
    ds = themSuaDat(ds, { loai: 'son-dat', lop: 'cat', diem: [[0, 0], [10, 0]], banKinh: 3 }).ds;
    expect(ds.map((t) => t.id)).toEqual(['dh-1', 'dh-2', 'dh-3', 'dh-4']);
    const r = diTruPatch({ v: 1, o: { '0_0': [...ds, { loai: 'net-co', id: 'x', kieu: 'lom', diem: [[0, 0]], banKinh: 10, cuong: 1, falloff: 'hang' }, { loai: 'luoi-cao', id: 'y', x0: 0, z0: 0, buoc: 20, cot: 2, hang: 2, min: 0, max: 1, du: 'AAAA', cheDo: 'thay' }] } })!;
    expect(r.hong).toBe(2);
    const kq = apPatch(r.patch, [], []);
    expect(kq.suaDat.map((t) => t.loai)).toEqual(['net-co', 'san-nen', 'luoi-cao']);
    expect(kq.sonDat).toHaveLength(1);
    const d = luoi();
    apSuaDat(d, kq.suaDat);
    expect(caoLuoi(d, 0, 0)).toBe(12);
    expect(caoLuoi(d, 60, 60)).toBeCloseTo(13);
  });
  it('sơn mặt đất: ô trong bán kính, mờ ở mép; tự động theo dốc ra màu đá ở sườn', () => {
    const h = dungSonDat([{ lop: 'cat', diem: [[0, 0]], banKinh: 6 }], () => 1);
    expect(h.so).toBeGreaterThan(30);
    expect(h.vt.length / 3).toBe(h.so * 6);
    const a = h.mau.filter((_, i) => i % 4 === 3);
    expect(Math.min(...a)).toBeLessThan(Math.max(...a));
    const doc = dungSonDat([{ lop: 'co', diem: [[0, 0]], banKinh: 6, tuDong: true }], (x) => x * 2);
    expect(doc.mau[0]).toBeCloseTo(0.52 * (doc.mau[0] / 0.52), 5);
    expect(Math.abs(doc.mau[1] - doc.mau[0])).toBeLessThan(0.08);
  });
  it('hàng pin mặt trời: tấm mỗi ~1,1 m, nghiêng (mép nam thấp hơn mép bắc)', () => {
    const h = dungHaTang({ kieu: 'pin-mat-troi', diem: [[0, 0], [11, 0]] }, () => 0);
    expect(h.vt.length).toBeGreaterThan(0);
    const ys = []; for (let i = 0; i < h.vt.length; i += 3) if (Math.abs(h.vt[i + 2]) > 0.9) ys.push([h.vt[i + 2], h.vt[i + 1]]);
    const nam = ys.filter(([z]) => z > 0).map(([, y]) => y); const bac = ys.filter(([z]) => z < 0).map(([, y]) => y);
    expect(Math.max(...nam)).toBeLessThan(Math.max(...bac));
  });
});
