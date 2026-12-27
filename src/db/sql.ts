import { getTableName, sql, type AnyColumn } from "drizzle-orm";

// Rujukan lajur luar dalam subquery berkorelasi MESTI bernama jadual: Drizzle
// menggugurkan nama jadual pada pertanyaan tanpa join, lalu "id" akan merujuk
// jadual di dalam subquery (contoh: cards.order_id = cards.id) dan kiraan jadi salah.
export const q = (c: AnyColumn) => sql.raw(`"${getTableName(c.table)}"."${c.name}"`);
