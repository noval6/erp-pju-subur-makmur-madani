import { prisma } from "@/lib/prisma";
import { GudangClient } from "@/components/inventory/gudang-client";

export const dynamic = "force-dynamic";

export default async function GudangPage() {
  const [items, rawMovements, projects] = await Promise.all([
    prisma.inventoryItem.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    prisma.stockMovement.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        item: { select: { sku: true, name: true, unit: true } },
        fromProject: { select: { code: true, name: true } },
        toProject: { select: { code: true, name: true } },
      },
    }),
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, code: true, name: true },
    }),
  ]);

  const movements = rawMovements.map((m) => ({
    id: m.id,
    date: m.date.toISOString(),
    movementType: m.movementType,
    qty: m.qty,
    unitCost: m.unitCost,
    totalCost: m.totalCost,
    suratJalanNo: m.suratJalanNo,
    supplierName: m.supplierName,
    driverName: m.driverName,
    receiverName: m.receiverName,
    notes: m.notes,
    itemName: m.item.name,
    itemSku: m.item.sku,
    itemUnit: m.item.unit,
    fromProjectCode: m.fromProject?.code ?? null,
    fromProjectName: m.fromProject?.name ?? null,
    toProjectCode: m.toProject?.code ?? null,
    toProjectName: m.toProject?.name ?? null,
  }));

  return (
    <GudangClient items={items} movements={movements} projects={projects} />
  );
}
