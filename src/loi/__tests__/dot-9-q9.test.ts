import { describe, expect, it } from 'vitest';
import { nguonStudio } from './nguon-studio';
import { readFileSync } from 'node:fs';
import { chuoiChuan, demTrangThai, phanTrangThai, KIEU_TRANG_THAI } from '../trang-thai-op';
import { LichSu } from '../../studio/trinh-sua';
import type { ThaoTac } from '../the-gioi-patch';

const a: ThaoTac = { loai: 'them', id: 'them-1', mo: 'thot-not', x: 1, z: 2, xoay: 0, co: 1 };
const b: ThaoTac = { loai: 'vung', id: 'v-1', kieu: 'ruong-lua', vong: [[0, 0], [1, 0], [1, 1]] };

describe('Đợt 9 Q9 - Z9 trạng thái nháp / chờ duyệt / đã xuất bản', () => {
  it('so theo NỘI DUNG (không phụ thuộc thứ tự khóa); sửa lại sau khi gửi -> về nháp', () => {
    expect(chuoiChuan({ x: 1, y: [2, { b: 1, a: 2 }] })).toBe(chuoiChuan({ y: [2, { a: 2, b: 1 }], x: 1 }));
    const m = phanTrangThai([a, b], [a], [b]);
    expect(m.get('them-1')).toBe('da-xuat-ban');
    expect(m.get('v-1')).toBe('cho-duyet');
    const m2 = phanTrangThai([{ ...a, x: 9 }, b], [a], []);
    expect(m2.get('them-1')).toBe('nhap');
    expect(m2.get('v-1')).toBe('nhap');
    expect(demTrangThai(m)).toEqual({ nhap: 0, 'cho-duyet': 1, 'da-xuat-ban': 1 });
    expect(KIEU_TRANG_THAI['cho-duyet'].mo).toBeLessThan(KIEU_TRANG_THAI.nhap.mo);
  });
  it('API: gửi duyệt (mỗi người một bản chờ), duyệt = gói thế giới mới, trả lại có lý do; migration bất biến mới', () => {
    const s = readFileSync('workers/api/src/studio.ts', 'utf8');
    expect(s).toContain("UPDATE gui_duyet SET trang_thai = 'rut'");
    expect(s).toContain("if (m === 'POST' && p.length === 3 && (p[2] === 'duyet' || p[2] === 'tra-lai')) {");
    expect(readFileSync('workers/api/migrations/0011_gui_duyet.sql', 'utf8')).toContain("CHECK (trang_thai IN ('cho', 'da-duyet', 'tra-lai', 'rut'))");
    expect(readFileSync('studio.html', 'utf8')).toContain('id="xb-gui-duyet"');
  });
});

describe('Đợt 9 Q9 - P8 nền tảng studio', () => {
  it('lịch sử 200 bước, nhảy thẳng tới một bước, vẫn làm lại được', () => {
    const l = new LichSu<number>(0, 200);
    for (let i = 1; i <= 250; i += 1) l.them(i);
    expect(l.soBuoc).toBe(200);
    expect(l.den(10)).toBe(61);
    expect(l.coLamLai).toBe(true);
    expect(l.den(500)).toBe(null);
  });
  it('bắt lưới, kéo rộng bảng trái, chỉ số khung hình; Z37 ô soạn ngoài label có kiểu', () => {
    const m = nguonStudio();
    expect(m).toContain('gizmo.setTranslationSnap(batLuoi ? 1 : null)');
    expect(m).toContain("'ban-do-3d.studio-rong-trai'");
    expect(m).toContain('lượt vẽ');
    expect(readFileSync('src/studio/quan-tri.css', 'utf8')).toMatch(/textarea, input\[type="text"\][^{]*\{\s*width: 100%;/);
  });
});
