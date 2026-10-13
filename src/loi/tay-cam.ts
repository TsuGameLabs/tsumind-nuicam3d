/**
 * TAY CẦM GAME (mục 7.1, Gamepad API cơ bản) - phần THUẦN: cần trái đi, cần phải xoay camera, nút A (0) nhảy, nút B (1) hoặc
 * cò phải (7) chạy. Vùng chết 0,18 để cần mòn không tự trôi.
 */
export interface DauVaoTayCam { ngang: number; doc: number; xoayNgang: number; xoayDoc: number; chay: boolean; nhay: boolean; coDung: boolean }
interface TayCamTho { axes: readonly number[]; buttons: ReadonlyArray<{ pressed: boolean }> }

const VUNG_CHET = 0.18;
const loc = (v: number | undefined): number => (v !== undefined && Number.isFinite(v) && Math.abs(v) > VUNG_CHET ? Math.max(-1, Math.min(1, v)) : 0);

export const docTayCam = (gp: TayCamTho | null | undefined): DauVaoTayCam => {
  const rong: DauVaoTayCam = { ngang: 0, doc: 0, xoayNgang: 0, xoayDoc: 0, chay: false, nhay: false, coDung: false };
  if (!gp) return rong;
  const an = (i: number) => Boolean(gp.buttons[i]?.pressed);
  const ra: DauVaoTayCam = {
    ngang: loc(gp.axes[0]), doc: -loc(gp.axes[1]), xoayNgang: loc(gp.axes[2]), xoayDoc: loc(gp.axes[3]),
    chay: an(1) || an(7), nhay: an(0), coDung: false,
  };
  ra.coDung = ra.ngang !== 0 || ra.doc !== 0 || ra.xoayNgang !== 0 || ra.xoayDoc !== 0 || ra.chay || ra.nhay;
  return ra;
};
