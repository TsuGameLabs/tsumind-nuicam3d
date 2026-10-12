/**
 * ÂM THANH MÔI TRƯỜNG (Giai đoạn 2, mục 7.5) - TỔNG HỢP bằng Web Audio, không tệp âm thanh nào (0 đồng, không vướng bản
 * quyền): tiếng gió = nhiễu lọc thông thấp, to dần theo độ cao; tiếng nước vỗ = nhiễu lọc thông dải, to khi gần hồ / đang bơi.
 * Mặc định TẮT; trình duyệt chỉ cho phát sau một thao tác của người dùng nên bật ở ô tích trong Cài đặt.
 */
export interface AmThanh {
  bat: (co: boolean) => void;
  /** Gọi mỗi khung hình. `cao` mét, `ganNuoc` 0..1. */
  capNhat: (cao: number, ganNuoc: number) => void;
}

export const taoAmThanh = (): AmThanh => {
  let ctx: AudioContext | null = null;
  let gio: GainNode | null = null;
  let nuoc: GainNode | null = null;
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
    const locNuoc = ctx.createBiquadFilter();
    locNuoc.type = 'bandpass';
    locNuoc.frequency.value = 1400;
    locNuoc.Q.value = 0.8;
    nuoc = ctx.createGain();
    nuoc.gain.value = 0;
    nguon().connect(locNuoc).connect(nuoc).connect(tong);
  };
  return {
    bat(co) {
      if (co && !ctx) khoiDong();
      if (!ctx || !tong) return;
      if (co) void ctx.resume();
      tong.gain.setTargetAtTime(co ? 1 : 0, ctx.currentTime, 0.3);
    },
    capNhat(cao, ganNuoc) {
      if (!ctx || !gio || !nuoc) return;
      gio.gain.setTargetAtTime(0.04 + Math.min(1, Math.max(0, cao) / 700) * 0.16, ctx.currentTime, 0.5);
      nuoc.gain.setTargetAtTime(Math.min(1, Math.max(0, ganNuoc)) * 0.12, ctx.currentTime, 0.4);
    },
  };
};
