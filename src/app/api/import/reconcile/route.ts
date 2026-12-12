import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeBankRefs, dayDiff, MATCH_WINDOW_DAYS } from "@/lib/import-reconcile";

const rowSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.enum(["IN", "OUT"]),
  amount: z.number().positive(),
  description: z.string().max(500),
});

const schema = z.object({ rows: z.array(rowSchema).min(1).max(3000) });

/**
 * Cocokkan baris mutasi bank dengan transaksi kas yang sudah tercatat.
 * Kriteria cocok: arah sama (masuk/keluar), nominal sama, tanggal selisih ≤ 3 hari,
 * dan transaksi itu belum pernah dicocokkan.
 */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format data import tidak valid (maks. 3000 baris per file)." },
        { status: 400 }
      );
    }
    const rows = parsed.data.rows;
    const refs = computeBankRefs(rows);

    const already = await prisma.cashTransaction.findMany({
      where: { bankRef: { in: refs } },
      select: { id: true, bankRef: true, description: true },
    });
    const alreadyByRef = new Map(already.map((t) => [t.bankRef!, t]));

    const times = rows.map((r) => new Date(`${r.date}T00:00:00Z`).getTime());
    const from = new Date(Math.min(...times) - MATCH_WINDOW_DAYS * 86400000 - 86400000);
    const to = new Date(Math.max(...times) + MATCH_WINDOW_DAYS * 86400000 + 86400000);

    const candidates = await prisma.cashTransaction.findMany({
      where: { bankReconciled: false, date: { gte: from, lte: to } },
      include: { project: { select: { code: true } } },
    });
    const used = new Set<string>();

    // Cocokkan baris berurutan tanggal, ambil kandidat dengan selisih tanggal terkecil
    const order = rows.map((_, i) => i).sort((a, b) => times[a] - times[b]);
    const results: Array<{
      index: number;
      bankRef: string;
      status: "MATCHED" | "NEW" | "DUPLICATE";
      match?: {
        id: string;
        date: string;
        description: string;
        category: string;
        projectCode: string | null;
      };
    }> = new Array(rows.length);

    for (const i of order) {
      const r = rows[i];
      const bankRef = refs[i];
      if (alreadyByRef.has(bankRef)) {
        results[i] = { index: i, bankRef, status: "DUPLICATE" };
        continue;
      }
      const rowDate = new Date(times[i]);
      let best: (typeof candidates)[number] | null = null;
      let bestDiff = Infinity;
      for (const c of candidates) {
        if (used.has(c.id) || c.type !== r.type) continue;
        if (Math.abs(c.amount - r.amount) >= 1) continue;
        const diff = dayDiff(c.date, rowDate);
        if (diff <= MATCH_WINDOW_DAYS + 0.5 && diff < bestDiff) {
          best = c;
          bestDiff = diff;
        }
      }
      if (best) {
        used.add(best.id);
        results[i] = {
          index: i,
          bankRef,
          status: "MATCHED",
          match: {
            id: best.id,
            date: best.date.toISOString(),
            description: best.description,
            category: best.category,
            projectCode: best.project?.code ?? null,
          },
        };
      } else {
        results[i] = { index: i, bankRef, status: "NEW" };
      }
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error("POST /api/import/reconcile error:", error);
    return NextResponse.json({ error: "Gagal mencocokkan data" }, { status: 500 });
  }
}
