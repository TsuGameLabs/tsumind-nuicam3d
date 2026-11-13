/** Hàm DOM nhỏ dùng chung của World Editor. Mọi chữ đặt bằng `textContent` (dữ liệu do người nhập / agent sinh). */
export const hoi = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector(s) as T;

export const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null | false>): HTMLElementTagNameMap[K] => {
  const { lop, ...thuocTinh } = o;
  const e = Object.assign(document.createElement(the), thuocTinh);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null && c !== false) e.append(c);
  return e;
};

export const nut = (nhan: string, bam: () => void, lop = '', title = ''): HTMLButtonElement => {
  const b = tao('button', { type: 'button', textContent: nhan, lop, title });
  b.addEventListener('click', bam);
  return b;
};

export const oSo = (nhan: string, gt: number | string, doi: (v: number) => void, o: { min?: number; max?: number; buoc?: number } = {}): HTMLLabelElement => {
  const i = tao('input', { type: 'number', value: String(gt), step: String(o.buoc ?? 'any') });
  if (o.min !== undefined) i.min = String(o.min);
  if (o.max !== undefined) i.max = String(o.max);
  i.addEventListener('change', () => { const v = Number(i.value); if (Number.isFinite(v)) doi(v); });
  return tao('label', {}, nhan, i);
};

export const oChu = (nhan: string, gt: string, doi: (v: string) => void, max = 120): HTMLLabelElement => {
  const i = tao('input', { value: gt, maxLength: max });
  i.addEventListener('change', () => doi(i.value.trim()));
  return tao('label', {}, nhan, i);
};

export const oChon = <T extends string>(nhan: string, gt: T, ds: Record<T, string>, doi: (v: T) => void): HTMLLabelElement => {
  const s = tao('select');
  for (const [k, v] of Object.entries(ds) as Array<[T, string]>) s.append(tao('option', { value: k, textContent: v, selected: k === gt }));
  s.addEventListener('change', () => doi(s.value as T));
  return tao('label', {}, nhan, s);
};

/** ST5: thanh trượt có số hiện bên cạnh; `doi` gọi khi THẢ (một bước hoàn tác). */
export const oTruot = (nhan: string, gt: number, doi: (v: number) => void, o: { min: number; max: number; buoc: number; donVi?: string }): HTMLLabelElement => {
  const i = tao('input', { type: 'range', min: String(o.min), max: String(o.max), step: String(o.buoc), value: String(gt) });
  const so = tao('span', { lop: 'tam', textContent: `${gt}${o.donVi ?? ''}` });
  i.addEventListener('input', () => { so.textContent = `${i.value}${o.donVi ?? ''}`; });
  i.addEventListener('change', () => { const v = Number(i.value); if (Number.isFinite(v)) doi(v); });
  return tao('label', { lop: 'truot' }, nhan, i, so);
};

export const oTich = (nhan: string, gt: boolean, doi: (v: boolean) => void): HTMLLabelElement => {
  const i = tao('input', { type: 'checkbox', checked: gt });
  i.addEventListener('change', () => doi(i.checked));
  return tao('label', { lop: 'dong' }, i, nhan);
};

export const taiVe = (ten: string, noiDung: string, kieu = 'application/json'): void => {
  const a = tao('a', { href: URL.createObjectURL(new Blob([noiDung], { type: kieu })), download: ten });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
