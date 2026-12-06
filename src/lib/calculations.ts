import { prisma } from "./prisma";
import { ensureSeeded } from "./auto-seed";

export type BudgetHealth = "SAFE" | "WARNING" | "OVERBUDGET";

export interface ProjectFinancialSummary {
  id: string;
  code: string;
  name: string;
  agency: string;
  location: string | null;
  status: string;
  contractValue: number;
  taxConsultantRate: number;
  taxConsultantFee: number;
  netContractValue: number;
  rabBudgetTotal: number;
  rabActualTotal: number;
  rabVarianceItemCount: number;
  cashInTotal: number;
  directCashOutTotal: number;
  mandorNotaTotal: number;
  activeKasbonOnProject: number;
  inventoryNetCost: number;
  totalActualCost: number;
  estimatedNetProfit: number;
  profitMarginPct: number;
  budgetBase: number;
  budgetUsagePct: number;
  budgetHealth: BudgetHealth;
  startDate: Date | null;
  endDate: Date | null;
  notes: string | null;
}

export interface DashboardSummary {
  cleanCashBalance: number; // Exclude PRIBADI_PRIVE
  projectCashOnlyBalance: number; // Khusus kategori PROYEK
  officeOperationalOut: number;
  totalPriveFiltered: number;
  bankReconciliationBalance: number; // Include PRIBADI_PRIVE (cocok dengan saldo mutasi bank)
  totalActiveKasbon: number;
  activeMandorCount: number;
  totalNetContractActive: number;
  totalEstimatedProfitActive: number;
  projects: ProjectFinancialSummary[];
}

export function getBudgetHealth(usagePct: number): BudgetHealth {
  if (usagePct > 95) return "OVERBUDGET";
  if (usagePct >= 80) return "WARNING";
  return "SAFE";
}

export async function getProjectsWithFinancials(): Promise<
  ProjectFinancialSummary[]
> {
  await ensureSeeded();
  const projects = await prisma.project.findMany({
    orderBy: [{ createdAt: "desc" }],
    include: {
      rabItems: true,
      cashTransactions: true,
      mandorKasbons: true,
      movementsFrom: true,
      movementsTo: true,
    },
  });

  return projects.map((project) => {
    const netContractValue = project.contractValue - project.taxConsultantFee;

    const rabBudgetTotal = project.rabItems.reduce(
      (sum, item) => sum + item.contractQty * item.unitCost,
      0
    );
    const rabActualTotal = project.rabItems.reduce(
      (sum, item) => sum + item.actualQty * item.unitCost,
      0
    );
    const rabVarianceItemCount = project.rabItems.filter(
      (item) => item.actualQty > item.contractQty
    ).length;

    // Arus kas proyek (hanya kategori PROYEK, exclude PRIBADI_PRIVE)
    const projectTxs = project.cashTransactions.filter(
      (tx) => tx.category === "PROYEK"
    );

    const cashInTotal = projectTxs
      .filter((tx) => tx.type === "IN")
      .reduce((sum, tx) => sum + tx.amount, 0);

    // Belanja langsung proyek (bukan pencairan kasbon agar tidak double-count dengan nota mandor)
    const directCashOutTotal = projectTxs
      .filter((tx) => tx.type === "OUT" && tx.source === "MANUAL")
      .reduce((sum, tx) => sum + tx.amount, 0);

    // Realisasi nota mandor = beban modal proyek
    const mandorNotaTotal = project.mandorKasbons
      .filter((k) => k.entryType === "LAPORAN_NOTA")
      .reduce((sum, k) => sum + k.amount, 0);

    const kasbonCair = project.mandorKasbons
      .filter((k) => k.entryType === "CAIR")
      .reduce((sum, k) => sum + k.amount, 0);
    const kasbonKembali = project.mandorKasbons
      .filter((k) => k.entryType === "KEMBALI_KAS")
      .reduce((sum, k) => sum + k.amount, 0);
    const activeKasbonOnProject = Math.max(
      0,
      kasbonCair - mandorNotaTotal - kasbonKembali
    );

    // Netto beban material gudang:
    // Masuk ke proyek (KELUAR_PROYEK & PINJAM_ANTAR_PROYEK sebagai tujuan)
    const inventoryInCost = project.movementsTo
      .filter(
        (m) =>
          m.movementType === "KELUAR_PROYEK" ||
          m.movementType === "PINJAM_ANTAR_PROYEK"
      )
      .reduce((sum, m) => sum + m.totalCost, 0);

    // Keluar dari proyek (PINJAM_ANTAR_PROYEK sebagai asal & RETUR ke gudang)
    const inventoryOutCost = project.movementsFrom
      .filter(
        (m) =>
          m.movementType === "PINJAM_ANTAR_PROYEK" || m.movementType === "RETUR"
      )
      .reduce((sum, m) => sum + m.totalCost, 0);

    const inventoryNetCost = inventoryInCost - inventoryOutCost;

    // Total beban modal aktual proyek
    const totalActualCost =
      directCashOutTotal + mandorNotaTotal + inventoryNetCost;

    const estimatedNetProfit = netContractValue - totalActualCost;
    const profitMarginPct =
      netContractValue > 0 ? (estimatedNetProfit / netContractValue) * 100 : 0;

    // Basis pembanding budget: gunakan Pagu RAB jika sudah diisi, jika belum gunakan Nilai Kontrak Bersih
    const budgetBase = rabBudgetTotal > 0 ? rabBudgetTotal : netContractValue;
    const budgetUsagePct =
      budgetBase > 0 ? (totalActualCost / budgetBase) * 100 : 0;

    return {
      id: project.id,
      code: project.code,
      name: project.name,
      agency: project.agency,
      location: project.location,
      status: project.status,
      contractValue: project.contractValue,
      taxConsultantRate: project.taxConsultantRate,
      taxConsultantFee: project.taxConsultantFee,
      netContractValue,
      rabBudgetTotal,
      rabActualTotal,
      rabVarianceItemCount,
      cashInTotal,
      directCashOutTotal,
      mandorNotaTotal,
      activeKasbonOnProject,
      inventoryNetCost,
      totalActualCost,
      estimatedNetProfit,
      profitMarginPct,
      budgetBase,
      budgetUsagePct,
      budgetHealth: getBudgetHealth(budgetUsagePct),
      startDate: project.startDate,
      endDate: project.endDate,
      notes: project.notes,
    };
  });
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [projects, allTransactions, allKasbons] = await Promise.all([
    getProjectsWithFinancials(),
    prisma.cashTransaction.findMany(),
    prisma.mandorKasbon.findMany(),
  ]);

  let projectCashOnlyBalance = 0;
  let officeOperationalOut = 0;
  let totalPriveFiltered = 0;
  let cleanCashBalance = 0;
  let bankReconciliationBalance = 0;

  for (const tx of allTransactions) {
    const signed = tx.type === "IN" ? tx.amount : -tx.amount;
    bankReconciliationBalance += signed;

    if (tx.category === "PRIBADI_PRIVE") {
      totalPriveFiltered += tx.type === "OUT" ? tx.amount : -tx.amount;
      continue;
    }

    cleanCashBalance += signed;
    if (tx.category === "PROYEK") {
      projectCashOnlyBalance += signed;
    } else if (tx.category === "OPERASIONAL_KANTOR" && tx.type === "OUT") {
      officeOperationalOut += tx.amount;
    }
  }

  // Hitung sisa kasbon aktif per mandor
  const mandorBalanceMap = new Map<string, number>();
  for (const k of allKasbons) {
    const prev = mandorBalanceMap.get(k.mandorId) ?? 0;
    if (k.entryType === "CAIR") {
      mandorBalanceMap.set(k.mandorId, prev + k.amount);
    } else if (k.entryType === "LAPORAN_NOTA" || k.entryType === "KEMBALI_KAS") {
      mandorBalanceMap.set(k.mandorId, prev - k.amount);
    }
  }

  let totalActiveKasbon = 0;
  let activeMandorCount = 0;
  for (const balance of mandorBalanceMap.values()) {
    if (balance > 0) {
      totalActiveKasbon += balance;
      activeMandorCount += 1;
    }
  }

  const activeProjects = projects.filter((p) => p.status !== "SELESAI");
  const totalNetContractActive = activeProjects.reduce(
    (sum, p) => sum + p.netContractValue,
    0
  );
  const totalEstimatedProfitActive = activeProjects.reduce(
    (sum, p) => sum + p.estimatedNetProfit,
    0
  );

  return {
    cleanCashBalance,
    projectCashOnlyBalance,
    officeOperationalOut,
    totalPriveFiltered,
    bankReconciliationBalance,
    totalActiveKasbon,
    activeMandorCount,
    totalNetContractActive,
    totalEstimatedProfitActive,
    projects,
  };
}
