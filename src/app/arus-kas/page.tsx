import { prisma } from "@/lib/prisma";
import { getDashboardSummary } from "@/lib/calculations";
import { ArusKasClient } from "@/components/cash/arus-kas-client";

export const dynamic = "force-dynamic";

export default async function ArusKasPage() {
  const [summary, rawTransactions, projects] = await Promise.all([
    getDashboardSummary(),
    prisma.cashTransaction.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        project: { select: { id: true, code: true, name: true } },
      },
    }),
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, code: true, name: true },
    }),
  ]);

  const transactions = rawTransactions.map((tx) => ({
    id: tx.id,
    date: tx.date.toISOString(),
    type: tx.type,
    category: tx.category,
    projectId: tx.projectId,
    projectCode: tx.project?.code ?? null,
    projectName: tx.project?.name ?? null,
    amount: tx.amount,
    description: tx.description,
    referenceNo: tx.referenceNo,
    source: tx.source,
    createdBy: tx.createdBy,
    bankReconciled: tx.bankReconciled,
  }));

  return (
    <ArusKasClient
      transactions={transactions}
      projects={projects}
      cleanCashBalance={summary.cleanCashBalance}
      totalPriveFiltered={summary.totalPriveFiltered}
      bankReconciliationBalance={summary.bankReconciliationBalance}
    />
  );
}
