/** Giai đoạn 1 - hồ nước (khoét lòng, bơi) và địa danh, trên DỮ LIỆU THẬT (public/data). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { SAU_BOI, SAU_TOI_DA, khoetLongHo, taoLopNuoc, type Ho } from '../nuoc';
import { diemXuatPhat, poiGanNhat, type Poi } from '../poi';
import { trongXa, type RanhGioi } from '../ranh-gioi';
import { taoVatLy } from '../vat-ly';

const doc = <T,>(ten: string): T => JSON.parse(readFileSync(`public/data/${ten}`, 'utf8')) as T;
const mt = doc<MoTaDiaHinh>('dia-hinh.json');
const bin = readFileSync('public/data/dia-hinh.bin');
const luoi = () => taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const ho = doc<{ ho: Ho[] }>('nuoc.json').ho;
const poi = doc<{ diem: Poi[]; trangThai: string }>('poi.json');
const ranh = doc<RanhGioi>('ranh-gioi.json');

const tamHo = (h: Ho): [number, number] => h.tam;

describe('hồ nước', () => {
  it('có hồ từ OpenStreetMap; trong hồ trả mực nước, ngoài hồ trả null', () => {
    expect(ho.map((h) => h.ten)).toContain('Hồ Thủy Liêm');
    const lop = taoLopNuoc(ho);
    const [x, z] = tamHo(ho[0]);
    expect(lop.mucTai(x, z)).toBe(ho[0].muc);
    expect(lop.mucTai(mt.x0 + 10, mt.z0 + 10)).toBeNull();
  });

  it('khoét lòng hồ lớn: đáy thấp hơn mặt nước nhưng không quá SAU_TOI_DA; ngoài hồ không đổi', () => {
    const goc = luoi();
    const d = luoi();
    const n = khoetLongHo(d, ho);
    expect(n).toBeGreaterThan(20);
    const [x, z] = tamHo(ho[0]);
    const sau = ho[0].muc - caoTai(d, x, z);
    expect(sau).toBeGreaterThan(SAU_BOI);
    expect(sau).toBeLessThanOrEqual(SAU_TOI_DA + 0.01);
    expect(caoTai(d, mt.x0 + 300, mt.z0 + 300)).toBe(caoTai(goc, mt.x0 + 300, mt.z0 + 300));
  });

  it('BƠI: thả giữa hồ lớn thì nổi (đầu trên mặt nước), bơi được; lên bờ thì hết bơi và đứng trên đất', async () => {
    const d = luoi();
    khoetLongHo(d, ho);
    const lop = taoLopNuoc(ho);
    const [x, z] = tamHo(ho[0]);
    const vl = await taoVatLy(d, { x, z, cao: ho[0].muc }, lop);
    for (let i = 0; i < 180; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.dangBoi()).toBe(true);
    const dinhDau = vl.chan() + 1.7;
    expect(dinhDau).toBeGreaterThan(ho[0].muc + 0.1);
    expect(dinhDau).toBeLessThan(ho[0].muc + 0.7);
    // Phím nhảy không có tác dụng khi bơi.
    const truoc = vl.chan();
    for (let i = 0; i < 20; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, true);
    expect(Math.abs(vl.chan() - truoc)).toBeLessThan(0.2);
    // Bơi một hướng tới khi ra khỏi hồ.
    let buoc = 0;
    while (lop.mucTai(vl.viTri().x, vl.viTri().z) !== null && buoc < 60 * 600) { vl.buoc(1 / 60, { x: 1, z: 0 }, false, false); buoc += 1; }
    expect(lop.mucTai(vl.viTri().x, vl.viTri().z)).toBeNull();
    for (let i = 0; i < 180; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false);
    expect(vl.dangBoi()).toBe(false);
    expect(Math.abs(vl.chan() - caoTai(d, vl.viTri().x, vl.viTri().z))).toBeLessThan(1.5);
  });
});

describe('địa danh', () => {
  it('danh sách TẠM từ OSM: đủ các điểm chính, mọi điểm nằm trong xã, ghi rõ trạng thái tạm', () => {
    const ten = poi.diem.map((p) => p.ten);
    expect(ten).toEqual(expect.arrayContaining(['Tượng Phật Di Lặc', 'Chùa Vạn Linh', 'Vồ Bồ Hong']));
    expect(poi.trangThai).toMatch(/^(TAM|DU PHONG)/); // G1: bản chép D1 (dong-bo-poi.mjs)
    for (const p of poi.diem) expect(trongXa(ranh, p.x, p.z)).toBe(true);
  });

  it('điểm gần nhất theo bán kính; điểm xuất phát là cổng khu du lịch', () => {
    const p = poi.diem.find((x) => x.ten === 'Tượng Phật Di Lặc') as Poi;
    expect(poiGanNhat(poi.diem, p.x + 5, p.z, 30)?.ten).toBe('Tượng Phật Di Lặc');
    expect(poiGanNhat(poi.diem, mt.x0, mt.z0, 30)).toBeNull();
    expect(diemXuatPhat(poi.diem)?.ten).toMatch(/Lâm Viên/);
    expect(diemXuatPhat([])).toBeNull();
  });
});
