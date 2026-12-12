import crypto from "node:crypto";

export interface IncomingRow {
  date: string; // YYYY-MM-DD
  type: "IN" | "OUT";
  amount: number;
  description: string;
}

/**
 * Sidik jari baris mutasi bank. Baris identik dalam satu file diberi nomor urut
 * (#2, #3, …) supaya dua transfer sama di hari yang sama tetap dihitung terpisah.
 */
export function computeBankRefs(rows: IncomingRow[]): string[] {
  const seen = new Map<string, number>();
  return rows.map((r) => {
    const base = [
      r.date,
      r.type,
      r.amount.toFixed(2),
      r.description.toLowerCase().replace(/\s+/g, " ").trim(),
    ].join("|");
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return crypto.createHash("sha256").update(`${base}#${n}`).digest("hex").slice(0, 32);
  });
}

export const MATCH_WINDOW_DAYS = 3;

export function dayDiff(a: Date, b: Date) {
  return Math.abs(a.getTime() - b.getTime()) / 86400000;
}
