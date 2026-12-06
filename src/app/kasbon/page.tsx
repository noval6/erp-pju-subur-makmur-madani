import { prisma } from "@/lib/prisma";
import { KasbonClient } from "@/components/kasbon/kasbon-client";

export const dynamic = "force-dynamic";

export default async function KasbonPage() {
  const [rawMandors, rawEntries, projects] = await Promise.all([
    prisma.mandor.findMany({
      orderBy: { name: "asc" },
      include: { kasbons: true },
    }),
    prisma.mandorKasbon.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        mandor: { select: { name: true } },
        project: { select: { code: true, name: true } },
      },
    }),
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, code: true, name: true },
    }),
  ]);

  const mandors = rawMandors.map((m) => {
    const totalCair = m.kasbons
      .filter((k) => k.entryType === "CAIR")
      .reduce((s, k) => s + k.amount, 0);
    const totalNota = m.kasbons
      .filter((k) => k.entryType === "LAPORAN_NOTA")
      .reduce((s, k) => s + k.amount, 0);
    const totalKembali = m.kasbons
      .filter((k) => k.entryType === "KEMBALI_KAS")
      .reduce((s, k) => s + k.amount, 0);

    return {
      id: m.id,
      name: m.name,
      phone: m.phone,
      totalCair,
      totalNota,
      totalKembali,
      outstandingBalance: totalCair - totalNota - totalKembali,
    };
  });

  const entries = rawEntries.map((e) => ({
    id: e.id,
    date: e.date.toISOString(),
    entryType: e.entryType,
    amount: e.amount,
    description: e.description,
    receiptRef: e.receiptRef,
    mandorId: e.mandorId,
    mandorName: e.mandor.name,
    projectId: e.projectId,
    projectCode: e.project.code,
    projectName: e.project.name,
  }));

  return (
    <KasbonClient mandors={mandors} entries={entries} projects={projects} />
  );
}
