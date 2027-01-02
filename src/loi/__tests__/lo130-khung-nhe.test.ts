/** LO-0130: mỗi khung chỉ làm việc cần làm - bước vật lý yên và ma trận của vật đang hiện - mà kết quả không đổi. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { taoVatLy } from '../vat-ly';
import { boQuaVatAn } from '../../the-gioi/ma-tran';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const X = 3050;
const dat = (x: number, z = 0) => caoTai(d, x, z);
const thung = (x: number, z: number) => ({ x, y: dat(x, z) + 0.43, z, nuaX: 0.27, nuaY: 0.43, nuaZ: 0.27, huong: 0, khoiLuong: 11 });
const tuThe = () => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 });

describe('bước vật lý yên', () => {
  it('thùng ở xa đã ngủ: đi bộ không chạy bước đủ, vẫn bám đất và vẫn bị hộp cản chặn', async () => {
    const vl = await taoVatLy(d, { x: X, z: 0, cao: dat(X) });
    vl.themVatDong(thung(X + 60, 0));
    vl.themHop({ x: X + 8, y: dat(X + 8) + 1, z: 0, nuaX: 0.5, nuaY: 3, nuaZ: 5, huong: 0 });
    for (let i = 0; i < 900; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    const truoc = vl.soBuocDu();
    for (let i = 0; i < 300; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false);
    expect(vl.soBuocDu()).toBe(truoc);
    const p = vl.viTri();
    expect(p.x).toBeGreaterThan(X + 6.5);
    expect(p.x).toBeLessThan(X + 7.5);
    expect(Math.abs(vl.chan() - dat(p.x, p.z))).toBeLessThan(0.2);
  }, 60_000);

  it('hộp cản thêm GIỮA CHỪNG vẫn chặn và phép dò thấy ngay ở bước sau', async () => {
    const vl = await taoVatLy(d, { x: X, z: 0, cao: dat(X) });
    for (let i = 0; i < 120; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    vl.themHop({ x: X + 4, y: dat(X + 4) + 1, z: 0, nuaX: 0.5, nuaY: 3, nuaZ: 5, huong: 0 });
    for (let i = 0; i < 240; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false);
    expect(vl.viTri().x).toBeLessThan(X + 3.5);
    expect(vl.tia({ x: X, y: dat(X) + 1, z: 0 }, { x: 1, y: 0, z: 0 }, 20)).toBeCloseTo(3.5, 1);
  }, 60_000);

  it('thùng đang ngủ vẫn chặn người đi tới; hất thùng ở xa thì nó bay rồi ngủ lại', async () => {
    const vl = await taoVatLy(d, { x: X, z: 0, cao: dat(X) });
    const gan = vl.themVatDong(thung(X + 6, 0));
    const xa = vl.themVatDong(thung(X, 60));
    for (let i = 0; i < 900; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    const a = tuThe(); const b = tuThe();
    vl.doVatDong(gan, a);
    for (let i = 0; i < 180; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false);
    vl.doVatDong(gan, b);
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.05);
    expect(vl.viTri().x).toBeGreaterThan(X + 4.5);
    expect(vl.viTri().x).toBeLessThan(X + 5.8);
    vl.doVatDong(xa, a);
    vl.hatVatDong(xa, 5, 3, 0);
    for (let i = 0; i < 60; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    vl.doVatDong(xa, b);
    expect(b.x - a.x).toBeGreaterThan(1);
    for (let i = 0; i < 1200; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    const truoc = vl.soBuocDu();
    vl.dichChuyen(X, dat(X, 20), 20);
    for (let i = 0; i < 60; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.soBuocDu() - truoc).toBeLessThan(5);
  }, 60_000);
});

describe('ma trận chỉ tính cho vật đang hiện', () => {
  const dung = () => {
    const canh = new THREE.Scene(); boQuaVatAn(canh);
    const cha = new THREE.Group(); const an = new THREE.Group(); const la = new THREE.Object3D();
    canh.add(cha); cha.add(an); an.add(la); la.position.set(1, 0, 0);
    canh.updateMatrixWorld();
    return { canh, cha, an, la, x: () => la.matrixWorld.elements[12] };
  };
  it('vật đang ẩn đứng yên, hiện lại thì đúng chỗ kể cả khi cha đã dời lúc nó ẩn', () => {
    const { canh, cha, an, la, x } = dung();
    expect(x()).toBe(1);
    // Nhánh đã khoá ma trận (`dungYen`): chỉ cờ nợ mới làm nó tính lại theo cha.
    for (const o of [an, la]) o.matrixAutoUpdate = false;
    an.visible = false; cha.position.x = 10;
    canh.updateMatrixWorld();
    expect(x()).toBe(1);
    canh.updateMatrixWorld();
    an.visible = true;
    canh.updateMatrixWorld();
    expect(x()).toBe(11);
  });
  it('vật đang hiện dời thì con theo ngay; lưới có xương giữ cách tính riêng', () => {
    const { canh, cha, x } = dung();
    const l = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    cha.add(l); cha.position.x = 5;
    canh.updateMatrixWorld();
    expect(x()).toBe(6);
    expect(l.matrixWorld.elements[12]).toBe(5);
    expect(l.bindMatrixInverse.elements[12]).toBe(-5);
  });
});
