import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { MAT_BIEN, chuBien, kieuBien, logoHopLe, viTriBien } from '../bien-cong';
import { diTruPatch } from '../the-gioi-patch';
import { donViTuMayChu } from '../dia-danh-may-chu';
import { CO_TOI_DA, khoaHopLe, luuLogo, nhanDienAnh, phucVuTep, type KhoTep } from '../../../workers/api/src/tep';
import { docDonVi } from '../../../workers/api/src/studio';
import { nguonGame } from './nguon-game';

const KHOA = `logo/${'a'.repeat(64)}.webp`;
const png = () => { const b = new Uint8Array(64); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); return b; };
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const khoGia = (): KhoTep & { ds: Map<string, Uint8Array> } => {
  const ds = new Map<string, Uint8Array>();
  return { ds, put: async (k, v) => { ds.set(k, new Uint8Array(v as ArrayBuffer)); }, get: async (k) => (ds.has(k) ? { body: new Blob([ds.get(k)!]).stream(), httpMetadata: { contentType: 'image/png' } } : null) };
};

describe('Đợt 9 Q8 - Y8 biển cổng (tên + logo)', () => {
  it('mặt biển trống đặt đúng trước công trình, cao ~3,5 m; mẫu không có biển -> không', () => {
    const v = viTriBien({ mau: 'tru-so', x: 100, z: 200, huong: 0, y: 10 })!;
    // Hướng 0: mặt trước nhìn về -z; biển trụ sở ở mép trước khuôn viên (16 m).
    expect(v.z).toBeCloseTo(200 - 16.28, 2);
    expect(v.y).toBeCloseTo(13.55);
    expect(viTriBien({ mau: 'cho', x: 0, z: 0, huong: 0, y: 0 })).toBe(null);
    expect(MAT_BIEN['truong-hoc']).toBeTruthy();
  });
  it('kiểu biển theo loại công trình, studio đổi / bỏ được; chữ: studio > tên trên cổng > tên địa danh, viết HOA', () => {
    expect(kieuBien('tru-so')).toBe('co-quan');
    expect(kieuBien('truong-hoc')).toBe('truong-hoc');
    expect(kieuBien('tru-so', 'khong')).toBe('khong');
    expect(kieuBien('cho', 'co-quan')).toBe('khong');
    expect(chuBien({ studio: '', donVi: 'Ủy ban nhân dân xã Núi Cấm', diaDanh: 'Trụ sở' })).toBe('ỦY BAN NHÂN DÂN XÃ NÚI CẤM');
    expect(chuBien({ studio: 'Riêng', donVi: 'X', diaDanh: 'Y' })).toBe('RIÊNG');
    expect(chuBien({ diaDanh: 'Trường Tiểu học' })).toBe('TRƯỜNG TIỂU HỌC');
  });
  it('máy chủ -> điểm: tên trên cổng + logo hợp lệ (logo lạ bị bỏ); đơn vị chung tòa nhà bổ sung khi đơn vị đầu chưa đặt', () => {
    const nc = { goc: { e: 530000, n: 1160000 }, caoTai: () => 0, trongXa: () => true };
    const ds = donViTuMayChu([
      { ma: 'a', ten: 'UBND xã', viDo: 10.48, kinhDo: 105.02, kieu: 'tru-so', tenCong: null, logo: 'javascript:x' },
      { ma: 'b', ten: 'Văn phòng', viDo: 10.48, kinhDo: 105.02, kieu: 'tru-so', tenCong: 'Ủy ban nhân dân xã Núi Cấm', logo: KHOA },
    ], nc as never);
    expect(ds.length).toBe(1);
    expect(ds[0].cong).toEqual({ ten: 'Ủy ban nhân dân xã Núi Cấm', logo: KHOA });
    expect(logoHopLe('logo/abc.png')).toBe(false);
  });
  it('gói thế giới: gán địa danh, chữ riêng, kiểu biển cho công trình; giá trị lạ bị bỏ', () => {
    const p = diTruPatch({ v: 1, o: { '0_0': [{ loai: 'cong-trinh', id: 'ct:tru-so', ma: 'tru-so', phan: {}, diaDanh: 'dv-1', tenCong: 'UBND', kieuBien: 'khong' }, { loai: 'cong-trinh', id: 'ct:x', ma: 'x', phan: {}, kieuBien: '<b>' }] } })!;
    const ops = Object.values(p.patch.o).flat() as Array<Record<string, unknown>>;
    expect(ops[0]).toMatchObject({ diaDanh: 'dv-1', tenCong: 'UBND', kieuBien: 'khong' });
    expect(ops[1].kieuBien).toBeUndefined();
  });
});

describe('Đợt 9 Q8 - tệp logo (R2)', () => {
  it('chỉ nhận PNG / JPEG / WebP theo BYTE ĐẦU (không tin khai báo), tối đa 300 kB, khóa theo mã băm', async () => {
    expect(nhanDienAnh(png())?.loai).toBe('image/png');
    expect(nhanDienAnh(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBe(null);
    const kho = khoGia();
    const k = await luuLogo(kho, b64(png()));
    expect(khoaHopLe(k)).toBe(true);
    expect(await luuLogo(kho, b64(png()))).toBe(k);
    await expect(luuLogo(kho, b64(new TextEncoder().encode('<svg onload=alert(1)>   ')))).rejects.toThrow('PNG');
    await expect(luuLogo(kho, 'A'.repeat(Math.ceil((CO_TOI_DA * 4) / 3) + 100))).rejects.toThrow('kB');
    const r = await phucVuTep(new Request(`https://x/api/tep/${k}`), kho);
    expect(r?.status).toBe(200);
    expect(r?.headers.get('cache-control')).toContain('immutable');
    expect((await phucVuTep(new Request('https://x/api/tep/logo/khac.svg'), kho))?.status).toBe(404);
  });
  it('đơn vị nhận tên trên cổng + logo đúng dạng; logo lạ báo lỗi', () => {
    const goc = { ten: 'A', viDo: 10.48, kinhDo: 105.02 };
    expect(docDonVi({ ...goc, tenCong: 'UBND xã', logo: KHOA })).toMatchObject({ tenCong: 'UBND xã', logo: KHOA });
    expect(() => docDonVi({ ...goc, logo: 'http://lạ' })).toThrow('Logo');
  });
  it('migration mới + tuyến Pages chỉ đúng dạng khóa; bảng tên không khuôn viên cắm ở mép đường', () => {
    expect(readFileSync('workers/api/migrations/0010_cong_don_vi.sql', 'utf8')).toContain('ADD COLUMN logo TEXT');
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).toContain('/^tep\\/logo\\/[0-9a-f]{64}\\.(png|jpg|webp)$/');
    expect((nguonGame() + readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8')) /* P2: thế giới tĩnh tách sang dung-the-gioi.ts */).toContain('const cach = g.ngoai / 2 + 0.9;');
  });
});
