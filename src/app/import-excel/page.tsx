import { prisma } from "@/lib/prisma";
import { ImportExcelClient } from "@/components/import/import-excel-client";

export const dynamic = "force-dynamic";

export default async function ImportExcelPage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, code: true, name: true },
  });
  return <ImportExcelClient projects={projects} />;
}
