/** LO-0130: máy tầm trung bắt đầu đúng mức và nhớ mức đã tự hạ, không dựng cảnh + biên dịch shader hai lần mỗi lần mở. */
import { describe, expect, it } from 'vitest';
import { KHOA_MUC_MAY, mucBatDau, nhoMucMay, taoBoThichUng, type ThayDoi } from '../chat-luong';
import { mucTheoGpu } from '../thiet-bi';

const taoKho = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('LO-0130 mức đồ họa lúc mở', () => {
  it('Mali-G7x ít nhân là máy yếu, bản nhiều nhân hoặc không rõ số nhân giữ mức Vừa', () => {
    const may = { diDong: true, soLoi: 8, boNhoGb: 8 };
    for (const g of ['Mali-G72 MP3', 'Mali-G71 MP2', 'Mali-G76 MP4']) expect(mucTheoGpu(g, 'vua', may)).toBe('thap');
    for (const g of ['Mali-G72 MP12', 'Mali-G72 MP18', 'Mali-G76 MP10', 'Mali-G78 MP14', 'Mali-G72']) expect(mucTheoGpu(g, 'vua', may)).toBe('vua');
  });

  it('chưa nhớ gì, giá trị hỏng hoặc kho bị chặn thì theo mức đoán', () => {
    const kho = taoKho();
    expect(mucBatDau(kho, 'vua')).toBe('vua');
    kho.m.set(KHOA_MUC_MAY, 'linh-tinh');
    expect(mucBatDau(kho, 'vua')).toBe('vua');
    expect(mucBatDau(null, 'cao')).toBe('cao');
    const chan = { getItem: () => { throw new Error('chan'); }, setItem: () => { throw new Error('chan'); } };
    expect(mucBatDau(chan, 'vua')).toBe('vua');
    expect(() => nhoMucMay(chan, 'thap')).not.toThrow();
  });

  it('đã hạ thì lần sau bắt đầu thấp, không bao giờ cao hơn mức đoán, vẫn tự nâng lại được', () => {
    const kho = taoKho();
    nhoMucMay(kho, 'thap');
    expect(mucBatDau(kho, 'vua')).toBe('thap');
    const bo = taoBoThichUng(mucBatDau(kho, 'vua'), 'vua');
    let doi: ThayDoi | null = null;
    for (let i = 0; i < 120 && doi?.lyDo !== 'nang-muc'; i += 1) doi = bo.ghi(60);
    expect(doi?.muc).toBe('vua');
    nhoMucMay(kho, 'cao');
    expect(mucBatDau(kho, 'vua')).toBe('vua');
  });
});
