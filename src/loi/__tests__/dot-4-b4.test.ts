/** Đợt 4, Phase B4: mũ ôm đầu + ép tóc, tóc theo giới, modal nhân vật v2 (lịch sử, ngẫu nhiên có khoá, ô lưu). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { NHAN_TOC } from '../nhan-vat';
import { luoiHien } from '../nhan-vat-that';
import { CHI_NU, TOC_THEO_GIOI, chuanHoaV2 } from '../nhan-vat-v2';
import { KHOA_O_LUU, LichSuNv, SO_O_LUU, cameraTheoThe, docOLuu, ghiOLuu, ngauNhienNv } from '../nhan-vat-modal';
import { HA_TOI_DA, PHONG, coDich, coMuTheoToc, tinhVuaMu } from '../../the-gioi/vua-mu';

const khoGia = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

describe('tóc theo giới', () => {
  it('mỗi giới 6-8 kiểu, đều có nhãn', () => {
    for (const g of ['nam', 'nu'] as const) {
      expect(TOC_THEO_GIOI[g].length).toBeGreaterThanOrEqual(6);
      expect(TOC_THEO_GIOI[g].length).toBeLessThanOrEqual(8);
      for (const k of TOC_THEO_GIOI[g]) expect(NHAN_TOC[k], k).toBeTruthy();
    }
  });
  it('đầu cạo: không lưới tóc nào hiện; kiểu mới có lưới riêng', () => {
    const h = luoiHien(chuanHoaV2({ toc: 'troc' }));
    expect([...h.bat].some((l) => l.startsWith('toc-'))).toBe(false);
    expect(luoiHien(chuanHoaV2({ toc: 'xoan' })).bat.has('toc-xoan')).toBe(true);
    expect(luoiHien(chuanHoaV2({ toc: 'ngan-2' })).bat.has('toc-ngan-2')).toBe(true);
  });
  it('tệp thô có đủ lưới tóc mới (hợp đồng tên với Blender)', () => {
    for (const g of ['nu', 'nam']) {
      const b = readFileSync(`tai-nguyen-goc/models/nhan-vat-${g}.glb`);
      const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
      const nut = new Set(j.nodes.map((n: { name: string }) => n.name));
      for (const l of ['toc-xoan', 'toc-ngan-2']) expect(nut.has(l), `${g}: ${l}`).toBe(true);
    }
  });
});

describe('mũ ôm đầu', () => {
  const dau = { x: 0.08, nuaTs: 0.1, dinh: 1.42, cz: 0.05 };
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  it('cỡ mũ theo tóc = công thức Blender (chỉ tính tóc trên vành)', () => {
    const c = coMuTheoToc(dau, [v(0.12, 1.4, 0.05), v(0.3, 1.2, 0.05), v(0, 1.45, 0.2)]);
    expect(c.rx).toBeCloseTo(0.132);
    expect(c.rz).toBeCloseTo(0.162);
    expect(c.dinh).toBeCloseTo(1.462);
  });
  it('tóc phồng quá PHONG bị ép: cỡ đích kẹp quanh đầu', () => {
    const d = coDich(dau, { rx: 0.2, rz: 0.2, dinh: 1.6 });
    expect(d.rx).toBeCloseTo(dau.x + 0.012 + PHONG);
    expect(d.dinh).toBeCloseTo(dau.dinh + 0.012 + PHONG);
  });
  it('mũ chỉ co + chỉ hạ (kẹp HA_TOI_DA), không phóng to', () => {
    const w = tinhVuaMu(dau, { rx: 0.15, rz: 0.15, dinh: 1.6 }, { rx: 0.1, rz: 0.12, dinh: 1.44 });
    expect(w.sx).toBeCloseTo(0.1 / 0.15);
    expect(w.dy).toBeCloseTo(-HA_TOI_DA);
    const to = tinhVuaMu(dau, { rx: 0.1, rz: 0.1, dinh: 1.4 }, { rx: 0.2, rz: 0.2, dinh: 1.5 });
    expect(to.sx).toBe(1);
    expect(to.dy).toBe(0);
  });
});

describe('modal v2', () => {
  it('hoàn tác / làm lại; thao tác mới xoá nhánh làm lại; bỏ qua bước trùng', () => {
    const a = chuanHoaV2({}); const b = chuanHoaV2({ toc: 'dai' }); const c = chuanHoaV2({ toc: 'tet' });
    const ls = new LichSuNv(a);
    ls.them(b); ls.them(b);
    expect(ls.hoanTac()?.toc).toBe(a.toc);
    expect(ls.coHoanTac).toBe(false);
    expect(ls.lamLai()?.toc).toBe('dai');
    ls.hoanTac(); ls.them(c);
    expect(ls.coLamLai).toBe(false);
    expect(ls.hienTai.toc).toBe('tet');
  });
  it('lịch sử giới hạn số bước', () => {
    const ls = new LichSuNv(chuanHoaV2({}), 5);
    for (let i = 0; i < 20; i += 1) ls.them(chuanHoaV2({ cao: 1.5 + i / 100 }));
    let n = 0; while (ls.hoanTac()) n += 1;
    expect(n).toBe(4);
  });
  it('ngẫu nhiên: vùng khoá giữ nguyên, món chỉ-nữ không ra cho nam, 300 lượt đều hợp lệ', () => {
    const goc = chuanHoaV2({ gioiTinh: 'nam', toc: 'cat-cao', mat: { matTo: 0.5 } });
    const r = rnd(7);
    for (let i = 0; i < 300; i += 1) {
      const h = ngauNhienNv(goc, new Set(['toc', 'mat']), r);
      expect(h.toc).toBe('cat-cao');
      expect(h.mat.matTo).toBe(0.5);
      expect(h.gioiTinh).toBe('nam');
      expect(CHI_NU.quan.includes(h.quan) || CHI_NU.ao.includes(h.ao) || CHI_NU.giay.includes(h.giay)).toBe(false);
      expect(h.trangPhuc).not.toBe('ao-dai');
      expect(JSON.stringify(chuanHoaV2(h))).toBe(JSON.stringify(h));
    }
  });
  it('5 ô lưu: ghi / đọc / xoá; dữ liệu hỏng thành ô trống', () => {
    const kho = khoGia();
    expect(docOLuu(kho)).toEqual(Array(SO_O_LUU).fill(null));
    ghiOLuu(kho, 2, chuanHoaV2({ toc: 'tet' }), 123);
    expect(docOLuu(kho)[2]?.hoSo.toc).toBe('tet');
    expect(docOLuu(kho)[2]?.luuLuc).toBe(123);
    ghiOLuu(kho, 9, chuanHoaV2({}));
    ghiOLuu(kho, 2, null);
    expect(docOLuu(kho)[2]).toBeNull();
    kho.setItem(KHOA_O_LUU, '{hỏng');
    expect(docOLuu(kho).every((x) => x === null)).toBe(true);
  });
  it('thẻ Mặt / Biểu cảm / Tóc thì camera cận mặt', () => {
    expect(cameraTheoThe('mat').canMat && cameraTheoThe('bieu-cam').canMat && cameraTheoThe('toc').canMat).toBe(true);
    expect(cameraTheoThe('trang-phuc').canMat).toBe(false);
  });
});
