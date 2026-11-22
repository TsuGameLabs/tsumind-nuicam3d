/**
 * CT1m - MÔ HÌNH CÁP TREO (cabin, trụ, ga) dựng bằng `tools/blender/cap-treo.py` theo video tham khảo
 * (số đo: `docs/tham-khao/CAP_TREO.md`). Bài thử đọc THẲNG tệp `.glb` đã phát hành để khóa HỢP ĐỒNG với phase CT1:
 * tên lưới, tên + vị trí mốc rỗng, ngân sách tam giác, và quan trọng nhất là MỐC PHẢI KHỚP hằng số lõi
 * (`CAO_TRU`, `CAO_GA`, `LECH_CAP`) - đổi hằng số mà quên dựng lại mô hình thì đỏ ở đây.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CAO_GA, CAO_TRU, LECH_CAP } from '../cap-treo';

/** Khoảng cách từ SÀN cabin lên trục cáp (mốc `kep`) - CT1 treo cabin theo số này. */
const CAO_KEP = 3.9;

interface NutGltf { name: string; translation?: [number, number, number] }
interface DocGltf { meshes: Array<{ name: string }>; nodes: NutGltf[] }

const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as {
  tep: Record<string, { duong: string; tamGiac: number }>;
};

/** Khối JSON của tệp .glb (như `dot-4-r2.test.ts`). */
const doc = (ma: string): DocGltf => {
  const b = readFileSync(`public${manifest.tep[ma].duong}`);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as DocGltf;
};
const moc = (d: DocGltf, ten: string): [number, number, number] => {
  const n = d.nodes.find((q) => q.name === ten);
  expect(n, `thiếu mốc ${ten}`).toBeTruthy();
  return n?.translation ?? [0, 0, 0];
};
const gan = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.02);

describe('CT1m - mô hình cáp treo', () => {
  it('đủ ba mô hình trong manifest, trong ngân sách tam giác (cabin x18, trụ x13 trong một cảnh)', () => {
    for (const ma of ['cap-treo-cabin', 'cap-treo-tru', 'cap-treo-ga']) expect(manifest.tep[ma], `thiếu ${ma}`).toBeTruthy();
    expect(manifest.tep['cap-treo-cabin'].tamGiac).toBeLessThanOrEqual(700);
    expect(manifest.tep['cap-treo-tru'].tamGiac).toBeLessThanOrEqual(800);
    expect(manifest.tep['cap-treo-ga'].tamGiac).toBeLessThanOrEqual(900);
  });

  it('cabin: hai lưới `son` / `khac` (trò chơi nhân màu phần sơn) + mốc kẹp cáp, sàn, hai cửa', () => {
    const d = doc('cap-treo-cabin');
    expect(d.meshes.map((m) => m.name).sort()).toEqual(['khac', 'son']);
    gan(moc(d, 'kep')[1], CAO_KEP);
    expect(moc(d, 'kep')[0]).toBe(0);
    gan(moc(d, 'san')[1], 0.04);
    // Hai cửa đối xứng qua trục chạy, ngang tuyến (trục X).
    const [tr, ph] = [moc(d, 'cua-trai'), moc(d, 'cua-phai')];
    gan(tr[0], -ph[0]);
    expect(Math.abs(tr[0])).toBeGreaterThan(0.8);
    gan(tr[2], 0);
  });

  it('trụ: một lưới + hai mốc tựa cáp ĐÚNG `CAO_TRU` / `LECH_CAP` của lõi', () => {
    const d = doc('cap-treo-tru');
    expect(d.meshes.map((m) => m.name)).toEqual(['chinh']);
    const [tr, ph] = [moc(d, 'tua-trai'), moc(d, 'tua-phai')];
    gan(tr[0], -LECH_CAP);
    gan(ph[0], LECH_CAP);
    gan(tr[1], CAO_TRU);
    gan(ph[1], CAO_TRU);
  });

  it('ga: một lưới + mốc trục cáp ĐÚNG `CAO_GA`; sàn lên cabin ngang SÀN CABIN (bước ngang vào, không phải trèo)', () => {
    const d = doc('cap-treo-ga');
    expect(d.meshes.map((m) => m.name)).toEqual(['chinh']);
    gan(moc(d, 'truc-cap')[1], CAO_GA);
    // Cabin treo dưới trục cáp CAO_KEP mét -> sàn cabin ở CAO_GA - CAO_KEP; sàn ga lệch tối đa 5 cm.
    expect(Math.abs(moc(d, 'san-len')[1] - (CAO_GA - CAO_KEP))).toBeLessThan(0.05);
  });
});
