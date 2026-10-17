/**
 * ÂM THANH MÔI TRƯỜNG (Giai đoạn 2, mục 7.5) - TỔNG HỢP bằng Web Audio, không tệp âm thanh nào (0 đồng, không vướng bản
 * quyền): tiếng gió = nhiễu lọc thông thấp, to dần theo độ cao; tiếng nước vỗ = nhiễu lọc thông dải, to khi gần hồ / đang bơi.
 * Mặc định TẮT; trình duyệt chỉ cho phát sau một thao tác của người dùng nên bật ở ô tích trong Cài đặt.
 */
export interface AmThanh {
  bat: (co: boolean) => void;
  /** Gọi mỗi khung hình. `cao` mét, `ganNuoc` 0..1. */
  /** `muRit` 0..1 = tiếng gió rít (lên cao / bay nhanh - đợt 4 Phase A8). */
  capNhat: (cao: number, ganNuoc: number, muRit?: number) => void;
  /**
   * Còi (đợt 3 ngày 14/10/2026, Phase 2): `loai` = loại còi đang bấm, `null` = thả. Kêu SUỐT lúc giữ, như còi thật. Còi là thao tác
   * của người chơi nên kêu CẢ KHI âm thanh môi trường đang tắt (mỗi lần bấm là một thao tác người dùng - trình duyệt cho phát).
   */
  datCoi: (loai: LoaiCoi | null) => void;
  /** Luồng âm thanh môi trường để GHI cùng video (đợt 4 Phase F2). `null` khi âm thanh chưa bật lần nào. */
  luongGhi: () => MediaStream | null;
}

export type LoaiCoi = 'o-to' | 'xe-may' | 'chuong';
/** Tần số hai nốt của còi (Hz) - còi điện ô tô / xe máy là hai loa lệch nhau khoảng một quãng ba. Chuông xe đạp: một nốt cao. */
export const NOT_COI: Record<LoaiCoi, number[]> = { 'o-to': [415, 520], 'xe-may': [620, 780], chuong: [2350] };

export const taoAmThanh = (): AmThanh => {
  let ctx: AudioContext | null = null;
  let gio: GainNode | null = null;
  let nuoc: GainNode | null = null;
  let rit: GainNode | null = null;
  let locRit: BiquadFilterNode | null = null;
  let tong: GainNode | null = null;
  const khoiDong = () => {
    const Lop = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Lop) return;
    ctx = new Lop() as AudioContext;
    const dem = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const dl = dem.getChannelData(0);
    for (let i = 0; i < dl.length; i += 1) dl[i] = Math.random() * 2 - 1;
    const nguon = () => { const n = (ctx as AudioContext).createBufferSource(); n.buffer = dem; n.loop = true; n.start(); return n; };
    tong = ctx.createGain();
    tong.gain.value = 0;
    tong.connect(ctx.destination);
    const locGio = ctx.createBiquadFilter();
    locGio.type = 'lowpass';
    locGio.frequency.value = 420;
    gio = ctx.createGain();
    gio.gain.value = 0.05;
    nguon().connect(locGio).connect(gio).connect(tong);
    // Gió RÍT (đợt 4 Phase A8): nhiễu lọc thông dải hẹp tần cao, to dần khi lên cao / bay nhanh, tần số trượt theo sức gió.
    locRit = ctx.createBiquadFilter();
    locRit.type = 'bandpass';
    locRit.frequency.value = 1500;
    locRit.Q.value = 7;
    rit = ctx.createGain();
    rit.gain.value = 0;
    nguon().connect(locRit).connect(rit).connect(tong);
    const locNuoc = ctx.createBiquadFilter();
    locNuoc.type = 'bandpass';
    locNuoc.frequency.value = 1400;
    locNuoc.Q.value = 0.8;
    nuoc = ctx.createGain();
    nuoc.gain.value = 0;
    nguon().connect(locNuoc).connect(nuoc).connect(tong);
  };
  let coiDang: { loai: LoaiCoi; tat: () => void } | null = null;
  const batCoi = (loai: LoaiCoi) => {
    const Lop = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!ctx) { if (!Lop) return; khoiDong(); }
    if (!ctx) return;
    void ctx.resume();
    const c = ctx;
    const t0 = c.currentTime;
    const vo = c.createGain();
    vo.gain.setValueAtTime(0, t0);
    vo.connect(c.destination);
    const loc = c.createBiquadFilter();
    loc.type = 'lowpass';
    loc.frequency.value = loai === 'chuong' ? 6000 : 2200;
    loc.connect(vo);
    const dao = NOT_COI[loai].map((f) => {
      const o = c.createOscillator();
      o.type = loai === 'chuong' ? 'sine' : 'square';
      o.frequency.value = f;
      o.connect(loc);
      o.start(t0);
      return o;
    });
    if (loai === 'chuong') {
      // Chuông: gõ hai tiếng rồi ngân tắt dần - không kêu đều như còi điện.
      for (const [k, dl] of [[0, 1], [0.18, 0.8]]) {
        vo.gain.setValueAtTime(0.22 * dl, t0 + k);
        vo.gain.exponentialRampToValueAtTime(0.002, t0 + k + 0.16);
      }
      for (const o of dao) o.stop(t0 + 0.6);
      return { loai, tat: () => { /* tự tắt */ } };
    }
    vo.gain.linearRampToValueAtTime(0.09, t0 + 0.015);
    return {
      loai,
      tat: () => {
        const t1 = c.currentTime;
        vo.gain.cancelScheduledValues(t1);
        vo.gain.setValueAtTime(vo.gain.value, t1);
        vo.gain.linearRampToValueAtTime(0, t1 + 0.04);
        for (const o of dao) o.stop(t1 + 0.06);
      },
    };
  };
  let dichGhi: MediaStreamAudioDestinationNode | null = null;
  return {
    luongGhi() {
      if (!ctx || !tong) return null;
      if (!dichGhi) { dichGhi = ctx.createMediaStreamDestination(); tong.connect(dichGhi); }
      return dichGhi.stream;
    },
    datCoi(loai) {
      if (coiDang && coiDang.loai === loai) return;
      coiDang?.tat();
      coiDang = null;
      if (loai) coiDang = batCoi(loai) ?? null;
    },
    bat(co) {
      if (co && !ctx) khoiDong();
      if (!ctx || !tong) return;
      if (co) void ctx.resume();
      tong.gain.setTargetAtTime(co ? 1 : 0, ctx.currentTime, 0.3);
    },
    capNhat(cao, ganNuoc, muRit = 0) {
      if (!ctx || !gio || !nuoc) return;
      gio.gain.setTargetAtTime(0.04 + Math.min(1, Math.max(0, cao) / 700) * 0.16 + muRit * 0.1, ctx.currentTime, 0.5);
      if (rit && locRit) {
        rit.gain.setTargetAtTime(muRit * muRit * 0.09, ctx.currentTime, 0.6);
        locRit.frequency.setTargetAtTime(1200 + muRit * 1400 + Math.sin(ctx.currentTime * 0.7) * 180, ctx.currentTime, 0.8);
      }
      nuoc.gain.setTargetAtTime(Math.min(1, Math.max(0, ganNuoc)) * 0.12, ctx.currentTime, 0.4);
    },
  };
};
