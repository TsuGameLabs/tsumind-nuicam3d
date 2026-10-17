/** Kiểu CSDL dùng chung cho mọi xử lý của Worker (D1 tiêm vào ở `index.ts`, phép thử tiêm SQLite thật / giả). */
export interface Lenh { sql: string; thamSo: unknown[] }
export interface CsdlGhi {
  tatCa: <T = Record<string, unknown>>(sql: string, ...thamSo: unknown[]) => Promise<T[]>;
  /** Chạy nhiều lệnh trong MỘT giao dịch (D1 batch): lỗi giữa chừng thì không dòng nào được ghi. */
  chayLo: (lenh: Lenh[]) => Promise<void>;
}
