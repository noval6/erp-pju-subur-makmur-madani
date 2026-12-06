"use client";

import * as React from "react";
import Link from "next/link";
import {
  Wallet,
  HardHat,
  TrendingUp,
  Activity,
  ArrowUpRight,
  Plus,
  BarChart3,
  Layers,
} from "lucide-react";
import type { DashboardSummary, BudgetHealth } from "@/lib/calculations";
import { formatIDR, PROJECT_STATUS_LABELS, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

type ChartMode = "BUDGET_VS_ACTUAL" | "CONTRACT_VS_PROFIT";

function healthMeta(health: BudgetHealth) {
  switch (health) {
    case "SAFE":
      return {
        label: "Aman",
        dot: "bg-emerald-500",
        bar: "bg-emerald-500",
        badge: "success" as const,
      };
    case "WARNING":
      return {
        label: "Dekat Pagu",
        dot: "bg-amber-500",
        bar: "bg-amber-500",
        badge: "warning" as const,
      };
    case "OVERBUDGET":
      return {
        label: "Overbudget",
        dot: "bg-rose-500",
        bar: "bg-rose-500",
        badge: "danger" as const,
      };
  }
}

export function DashboardClient({ summary }: { summary: DashboardSummary }) {
  const [chartMode, setChartMode] = React.useState<ChartMode>("BUDGET_VS_ACTUAL");
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>(
    summary.projects[0]?.id ?? ""
  );
  const [tableStatus, setTableStatus] = React.useState<string>("SEMUA");

  const safeCount = summary.projects.filter(
    (p) => p.budgetHealth === "SAFE"
  ).length;
  const warnCount = summary.projects.filter(
    (p) => p.budgetHealth === "WARNING"
  ).length;
  const overCount = summary.projects.filter(
    (p) => p.budgetHealth === "OVERBUDGET"
  ).length;

  const avgMargin =
    summary.totalNetContractActive > 0
      ? (summary.totalEstimatedProfitActive / summary.totalNetContractActive) * 100
      : 0;

  const selectedProject =
    summary.projects.find((p) => p.id === selectedProjectId) ??
    summary.projects[0];

  const maxChartVal = Math.max(
    1,
    ...summary.projects.map((p) =>
      chartMode === "BUDGET_VS_ACTUAL"
        ? Math.max(p.budgetBase, p.totalActualCost)
        : Math.max(p.netContractValue, Math.abs(p.estimatedNetProfit))
    )
  );

  const filteredTableProjects = summary.projects.filter(
    (p) => tableStatus === "SEMUA" || p.status === tableStatus
  );

  return (
    <div className="space-y-6">
      {/* HEADER ACTION STRIP */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Portfolio Proyek PJU
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Ringkasan kas bersih tanpa Prive, kasbon mandor, dan performa laba rugi real-time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/arus-kas"
            className="press-effect inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E8F0] bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#282E40] dark:bg-[#171B26] dark:text-slate-200 dark:hover:bg-[#1F2536]"
          >
            Catat Kas
          </Link>
          <Link
            href="/proyek"
            className="press-effect inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-[0_2px_10px_rgba(37,99,235,0.28)] hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Proyek & RAB
          </Link>
        </div>
      </div>

      {/* ROW 1: 4 BENTO KPI CARDS (Matrix Style) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Saldo Kas Proyek Bersih (Exclude Prive) */}
        <Link href="/arus-kas" className="block">
          <Card className="card-interactive h-full hover:border-blue-500/40 dark:hover:border-blue-500/40">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Saldo Kas Bersih
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
                {formatIDR(summary.cleanCashBalance)}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#ECEEF4] pt-2.5 text-[11px] dark:border-[#232838]">
                <Badge variant="success">Exclude Prive</Badge>
                <span className="text-slate-400 dark:text-slate-500 tabular-nums">
                  Prive: {formatIDR(summary.totalPriveFiltered, true)}
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* KPI 2: Total Sisa Kasbon Mandor Aktif */}
        <Link href="/kasbon" className="block">
          <Card className="card-interactive h-full hover:border-amber-500/40 dark:hover:border-amber-500/40">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sisa Kasbon Mandor
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                  <HardHat className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
                {formatIDR(summary.totalActiveKasbon)}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#ECEEF4] pt-2.5 text-[11px] dark:border-[#232838]">
                <Badge variant="warning">
                  {summary.activeMandorCount} Mandor Aktif
                </Badge>
                <span className="text-slate-400 dark:text-slate-500">
                  Belum dinotakan
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* KPI 3: Estimasi Laba Bersih Proyek Aktif */}
        <Card className="card-interactive h-full">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Estimasi Laba Bersih
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div
              className={cn(
                "mt-3 text-2xl font-bold tracking-[-0.03em] tabular-nums",
                summary.totalEstimatedProfitActive >= 0
                  ? "text-slate-900 dark:text-white"
                  : "text-rose-600 dark:text-rose-400"
              )}
            >
              {formatIDR(summary.totalEstimatedProfitActive)}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#ECEEF4] pt-2.5 text-[11px] dark:border-[#232838]">
              <Badge variant="info">Margin {avgMargin.toFixed(1)}%</Badge>
              <span className="text-slate-400 dark:text-slate-500">
                Net −1% Pajak
              </span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Kesehatan Budget Portfolio */}
        <Card className="card-interactive h-full">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kesehatan Portfolio
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-[#1E2332] dark:text-slate-300">
                <Activity className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white tabular-nums">
                {summary.projects.length}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Proyek PJU
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3 border-t border-[#ECEEF4] pt-2.5 text-[11px] font-medium dark:border-[#232838]">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {safeCount} Aman
              </span>
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                {warnCount} Pagu
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                {overCount} Over
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ROW 2: BENTO ANALYTICS (Chart Interaktif + Progres Budget) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* KIRI (7 cols): Interactive Bar Chart — Matrix Style */}
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#ECEEF4] pb-4 dark:border-[#232838]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#1E2332] dark:text-slate-300">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm sm:text-base">
                  Performa Keuangan per Proyek
                </CardTitle>
                <CardDescription>
                  Klik batang proyek untuk melihat rincian cepat
                </CardDescription>
              </div>
            </div>

            {/* Animated Segmented Chart Toggle */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-[11px] font-semibold dark:bg-[#1A1F2E]">
              <button
                type="button"
                onClick={() => setChartMode("BUDGET_VS_ACTUAL")}
                className={cn(
                  "press-effect rounded-lg px-3 py-1.5 cursor-pointer",
                  chartMode === "BUDGET_VS_ACTUAL"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-[#262E42] dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                )}
              >
                Budget vs Aktual
              </button>
              <button
                type="button"
                onClick={() => setChartMode("CONTRACT_VS_PROFIT")}
                className={cn(
                  "press-effect rounded-lg px-3 py-1.5 cursor-pointer",
                  chartMode === "CONTRACT_VS_PROFIT"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-[#262E42] dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                )}
              >
                Kontrak vs Laba
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-5 flex-1 flex flex-col justify-between gap-5">
            {/* Legend */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-[#2F374D]" />
                  {chartMode === "BUDGET_VS_ACTUAL" ? "Pagu RAB" : "Kontrak Bersih"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
                  {chartMode === "BUDGET_VS_ACTUAL" ? "Beban Aktual" : "Est. Laba Bersih"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                Dalam Rupiah
              </span>
            </div>

            {/* Interactive Bar Chart Area */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-end h-52 pt-4">
              {summary.projects.slice(0, 4).map((p, idx) => {
                const primaryVal =
                  chartMode === "BUDGET_VS_ACTUAL"
                    ? p.budgetBase
                    : p.netContractValue;
                const secondaryVal =
                  chartMode === "BUDGET_VS_ACTUAL"
                    ? p.totalActualCost
                    : Math.max(0, p.estimatedNetProfit);

                const primaryH = Math.max(8, (primaryVal / maxChartVal) * 100);
                const secondaryH = Math.max(
                  6,
                  (secondaryVal / maxChartVal) * 100
                );
                const isSelected = selectedProject?.id === p.id;
                const barColor =
                  chartMode === "BUDGET_VS_ACTUAL"
                    ? p.budgetHealth === "OVERBUDGET"
                      ? "bg-rose-500"
                      : p.budgetHealth === "WARNING"
                      ? "bg-amber-500"
                      : "bg-blue-600 dark:bg-blue-500"
                    : "bg-emerald-500";

                return (
                  <button
                    key={`${p.id}-${chartMode}`}
                    type="button"
                    onClick={() => setSelectedProjectId(p.id)}
                    className={cn(
                      "press-effect group flex flex-col items-center gap-2.5 h-full justify-end rounded-xl p-2 cursor-pointer border transition-colors",
                      isSelected
                        ? "border-blue-500/40 bg-blue-50/40 dark:border-blue-500/40 dark:bg-blue-500/10"
                        : "border-transparent hover:bg-slate-50 dark:hover:bg-[#191E2B]"
                    )}
                  >
                    <div className="flex items-end justify-center gap-2 h-36 w-full px-2">
                      <div
                        className="animate-bar-y w-6 rounded-t-lg bg-slate-200 dark:bg-[#2B3347] transition-all"
                        style={{
                          height: `${primaryH}%`,
                          animationDelay: `${idx * 60}ms`,
                        }}
                      />
                      <div
                        className={cn(
                          "animate-bar-y w-6 rounded-t-lg transition-all",
                          barColor
                        )}
                        style={{
                          height: `${secondaryH}%`,
                          animationDelay: `${idx * 60 + 80}ms`,
                        }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                        {p.code.replace("PJU-2026-", "#")}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate max-w-[90px]">
                        {p.agency.replace("Dinas ", "")}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Project Detail Strip */}
            {selectedProject && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-[#ECEEF4] bg-slate-50/80 px-4 py-3 text-xs dark:border-[#232838] dark:bg-[#181D2B]">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {selectedProject.code} — {selectedProject.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Aktual {formatIDR(selectedProject.totalActualCost, true)} dari
                    pagu {formatIDR(selectedProject.budgetBase, true)} · Est. Laba{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {formatIDR(selectedProject.estimatedNetProfit, true)}
                    </strong>
                  </p>
                </div>
                <Link
                  href={`/proyek/${selectedProject.id}`}
                  className="press-effect shrink-0 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 border border-[#E6E8F0] hover:bg-slate-50 dark:border-[#2B3246] dark:bg-[#13161F] dark:text-slate-200"
                >
                  Detail RAB <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* KANAN (5 cols): Progres Budget vs Aktual per Proyek */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#ECEEF4] pb-4 dark:border-[#232838]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#1E2332] dark:text-slate-300">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm sm:text-base">
                  Progres Budget Proyek
                </CardTitle>
                <CardDescription>
                  Indikator Hijau · Kuning · Merah
                </CardDescription>
              </div>
            </div>
            <Link
              href="/proyek"
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Semua
            </Link>
          </CardHeader>

          <CardContent className="p-4 space-y-3 flex-1">
            {summary.projects.map((p) => {
              const meta = healthMeta(p.budgetHealth);
              return (
                <Link
                  key={p.id}
                  href={`/proyek/${p.id}`}
                  className="press-effect block rounded-xl border border-[#ECEEF4] p-3.5 hover:border-blue-500/40 hover:bg-slate-50/70 dark:border-[#232838] dark:hover:bg-[#181D2B]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                          {p.code}
                        </span>
                        <span>·</span>
                        <span>{PROJECT_STATUS_LABELS[p.status] ?? p.status}</span>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.name}
                      </p>
                    </div>
                    <Badge variant={meta.badge} className="shrink-0 gap-1">
                      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                      {meta.label}
                    </Badge>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    <Progress
                      value={p.budgetUsagePct}
                      indicatorClassName={meta.bar}
                    />
                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {p.budgetUsagePct.toFixed(0)}% ({formatIDR(p.totalActualCost, true)})
                      </span>
                      <span>Pagu {formatIDR(p.budgetBase, true)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* ROW 3: PORTFOLIO LABA RUGI TABLE (Desktop) */}
      <Card className="hidden lg:block overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#ECEEF4] pb-4 dark:border-[#232838]">
          <div>
            <CardTitle className="text-base">
              Portfolio Laba Rugi Real-Time
            </CardTitle>
            <CardDescription>
              Sudah memperhitungkan potongan konsultan pajak 1%, kas proyek, nota mandor, dan mutasi gudang.
            </CardDescription>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-semibold dark:bg-[#1A1F2E]">
            {["SEMUA", "BERJALAN", "RETENSI", "SURVEY", "SELESAI"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setTableStatus(st)}
                className={cn(
                  "press-effect rounded-lg px-3 py-1 cursor-pointer",
                  tableStatus === st
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-[#262E42] dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                )}
              >
                {st === "SEMUA" ? "Semua" : PROJECT_STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#ECEEF4] bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-[#232838] dark:bg-[#171B26] dark:text-slate-400">
                  <th className="px-5 py-3">Proyek & Dinas</th>
                  <th className="px-4 py-3 text-right">Kontrak Bersih</th>
                  <th className="px-4 py-3 text-right">Beban Aktual</th>
                  <th className="px-4 py-3 text-right">Est. Laba Bersih</th>
                  <th className="px-4 py-3 text-center">Margin</th>
                  <th className="px-4 py-3 text-center">Budget</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF4] tabular-nums dark:divide-[#232838]">
                {filteredTableProjects.map((p) => {
                  const meta = healthMeta(p.budgetHealth);
                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-[#181D2B]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono">{p.code}</span> · {p.agency}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-800 dark:text-slate-200">
                        <div>{formatIDR(p.netContractValue)}</div>
                        <div className="text-[10px] text-slate-400">
                          −1%: {formatIDR(p.taxConsultantFee, true)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 dark:text-slate-300">
                        {formatIDR(p.totalActualCost)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3.5 text-right font-mono text-xs font-bold",
                          p.estimatedNetProfit >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {formatIDR(p.estimatedNetProfit)}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-700 dark:text-slate-300">
                        {p.profitMarginPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge variant={meta.badge}>{meta.label}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/proyek/${p.id}`}
                          className="press-effect inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                        >
                          RAB <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
