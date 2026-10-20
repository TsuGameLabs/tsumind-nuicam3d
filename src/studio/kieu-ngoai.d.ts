/** Khai báo kiểu tối thiểu cho thư viện không kèm kiểu (đợt 9 Q19, chỉ studio). */
declare module 'proj4' {
  const proj4: (tu: string, den: string, p: [number, number]) => [number, number];
  export default proj4;
}
declare module 'rhino3dm/rhino3dm.module.js' {
  const rhino3dm: (o?: { locateFile?: (p: string) => string }) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  export default rhino3dm;
}
