"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  Upload,
  GitCompareArrows,
  CheckCircle2,
  AlertTriangle,
  Save,
  RotateCcw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIDR, formatDateID, cn } from "@/lib/utils";
import {
  type Cell,
  type ColumnMap,
  type ImportRow,
  type RowProblem,
  extractRows,
  guessHeader,
  parseCsv,
} from "@/lib/import-parse";

interface SimpleProject {
  id: string;
  code: string;
  name: string;
}

type Category = "PROYEK" | "OPERASIONAL_KANTOR" | "PRIBADI_PRIVE";

interface ReconcileResult {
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
}

interface RowState {
  include: boolean;
  category: Category;
  projectId: string;
}

const CATEGORY_LABEL: Record<Category, string> = {
  PROYEK: "Proyek",
  OPERASIONAL_KANTOR: "Operasional Kantor",
  PRIBADI_PRIVE: "Pribadi (Prive)",
};

const selectClass =
  "h-9 rounded-xl border border-[#E6E8F0] bg-white px-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/35 dark:border-[#282E40] dark:bg-[#0F121A] dark:text-slate-100";

const MAP_FIELDS: Array<{ key: keyof ColumnMap; label: string; required?: boolean }> = [
  { key: "date", label: "Kolom Tanggal", required: true },
  { key: "description", label: "Kolom Keterangan", required: true },
  { key: "amount", label: "Kolom Jumlah (1 kolom)" },
  { key: "debit", label: "Kolom Uang Keluar / Debet" },
  { key: "credit", label: "Kolom Uang Masuk / Kredit" },
  { key: "direction", label: "Kolom Penanda DB/CR (opsional)" },
  { key: "reference", label: "Kolom No. Referensi (opsional)" },
];

export function ImportExcelClient({ projects }: { projects: SimpleProject[] }) {
  const router = useRouter();
  const fileRef = React.useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = React.useState<string | null>(null);
  const [raw, setRaw] = React.useState<Cell[][] | null>(null);
  const [headerRow, setHeaderRow] = React.useState(0);
  const [map, setMap] = React.useState<ColumnMap | null>(null);
  const [defaultDirection, setDefaultDirection] = React.useState<"OUT" | "IN">("OUT");

  const [rows, setRows] = React.useState<ImportRow[]>([]);
  const [problems, setProblems] = React.useState<RowProblem[]>([]);
  const [results, setResults] = React.useState<ReconcileResult[] | null>(null);
  const [rowState, setRowState] = React.useState<RowState[]>([]);

  const [bulkCategory, setBulkCategory] = React.useState<Category>("OPERASIONAL_KANTOR");
  const [bulkProject, setBulkProject] = React.useState(projects[0]?.id ?? "");

  const [busy, setBusy] = React.useState<null | "read" | "match" | "save">(null);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<{ matched: number; created: number } | null>(null);

  function reset() {
    setFileName(null);
    setRaw(null);
    setMap(null);
    setRows([]);
    setProblems([]);
    setResults(null);
    setRowState([]);
    setError(null);
    setDone(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleFile(file: File) {
    reset();
    setBusy("read");
    try {
      let data: Cell[][];
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
        data = parseCsv(await file.text());
      } else if (lower.endsWith(".xlsx")) {
        const { default: readXlsxFile } = await import("read-excel-file");
        data = (await readXlsxFile(file)) as unknown as Cell[][];
      } else {
        setError("Format belum didukung. Simpan file sebagai .xlsx atau .csv lalu upload lagi.");
        return;
      }
      if (data.length < 2) {
        setError("File kosong atau hanya berisi 1 baris.");
        return;
      }
      const guess = guessHeader(data);
      setFileName(file.name);
      setRaw(data);
      setHeaderRow(guess.headerRow);
      setMap(guess.map);
    } catch (e) {
      console.error(e);
      setError("File tidak bisa dibaca. Pastikan file Excel (.xlsx) atau CSV yang valid.");
    } finally {
      setBusy(null);
    }
  }

  const headerCells = raw ? raw[headerRow] ?? [] : [];
  const columnOptions = headerCells.map((c, i) => ({
    value: i,
    label: `${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i / 26) : ""} · ${
      String(c ?? "").trim() || "(kosong)"
    }`,
  }));

  const preview = React.useMemo(() => {
    if (!raw || !map) return null;
    return extractRows(raw, headerRow, map, defaultDirection);
  }, [raw, map, headerRow, defaultDirection]);

  const mapValid =
    !!map &&
    map.date >= 0 &&
    map.description >= 0 &&
    (map.amount >= 0 || (map.debit >= 0 && map.credit >= 0));

  async function handleMatch() {
    if (!preview) return;
    setError(null);
    if (preview.rows.length === 0) {
      setError("Tidak ada baris transaksi yang terbaca. Cek pilihan kolom di atas.");
      return;
    }
    setBusy("match");
    try {
      const res = await fetch("/api/import/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: preview.rows.map((r) => ({
            date: r.date,
            type: r.type,
            amount: r.amount,
            description: r.description,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mencocokkan data");
        return;
      }
      const res2 = json.results as ReconcileResult[];
      setRows(preview.rows);
      setProblems(preview.problems);
      setResults(res2);
      setRowState(
        res2.map((r) => ({
          include: r.status !== "DUPLICATE",
          category: "OPERASIONAL_KANTOR",
          projectId: projects[0]?.id ?? "",
        }))
      );
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setBusy(null);
    }
  }

  function updateRow(i: number, patch: Partial<RowState>) {
    setRowState((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }

  function applyBulk() {
    if (!results) return;
    setRowState((prev) =>
      prev.map((s, i) =>
        results[i].status === "NEW" && s.include
          ? { ...s, category: bulkCategory, projectId: bulkProject }
          : s
      )
    );
  }

  async function handleSave() {
    if (!results) return;
    setError(null);
    const matches: Array<{ txId: string; bankRef: string }> = [];
    const creates: Array<Record<string, unknown>> = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      const s = rowState[i];
      if (!s.include || r.status === "DUPLICATE") continue;
      if (r.status === "MATCHED" && r.match) {
        matches.push({ txId: r.match.id, bankRef: r.bankRef });
      } else if (r.status === "NEW") {
        if (s.category === "PROYEK" && !s.projectId) {
          setError(`Baris ${rows[i].rowNumber}: pilih proyek untuk kategori Proyek.`);
          return;
        }
        creates.push({
          date: rows[i].date,
          type: rows[i].type,
          amount: rows[i].amount,
          description: rows[i].description,
          referenceNo: rows[i].referenceNo,
          category: s.category,
          projectId: s.category === "PROYEK" ? s.projectId : null,
          bankRef: r.bankRef,
        });
      }
    }
    if (matches.length + creates.length === 0) {
      setError("Belum ada baris yang dicentang.");
      return;
    }
    setBusy("save");
    try {
      const res = await fetch("/api/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matches, creates }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan");
        return;
      }
      setDone({ matched: json.matched, created: json.created });
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setBusy(null);
    }
  }

  const counts = React.useMemo(() => {
    const c = { MATCHED: 0, NEW: 0, DUPLICATE: 0 };
    results?.forEach((r) => c[r.status]++);
    return c;
  }, [results]);

  const totals = React.useMemo(() => {
    let inSum = 0;
    let outSum = 0;
    results?.forEach((r, i) => {
      if (!rowState[i]?.include || r.status === "DUPLICATE") return;
      if (rows[i].type === "IN") inSum += rows[i].amount;
      else outSum += rows[i].amount;
    });
    return { inSum, outSum };
  }, [results, rowState, rows]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Import Excel & Rekonsiliasi Bank
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Upload mutasi rekening / rekap kas (.xlsx atau .csv). Sistem mencocokkan dengan
            transaksi yang sudah dicatat, lalu sisanya bisa langsung dimasukkan ke Arus Kas.
          </p>
        </div>
        {(raw || done) && (
          <Button variant="outline" onClick={reset}>
            <RotateCcw className="h-4 w-4" /> Mulai Ulang
          </Button>
        )}
      </div>

      {error && (
        <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      {done ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-4 p-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
              <div>
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  Import selesai
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {done.matched} transaksi ditandai cocok dengan bank · {done.created} transaksi
                  baru masuk ke Arus Kas & Dashboard.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/arus-kas">
                <Button variant="primary">Lihat Arus Kas</Button>
              </Link>
              <Link href="/">
                <Button variant="outline">Lihat Dashboard</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* LANGKAH 1: UPLOAD */}
          <Card>
            <CardHeader>
              <CardTitle>1. Upload File</CardTitle>
              <CardDescription>
                Mutasi bank (BCA, Mandiri, BRI, BNI, dll.) atau rekap kas sendiri. Wajib ada
                kolom tanggal, keterangan, dan nominal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D9DCE6] px-6 py-8 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40 dark:border-[#2A3045] dark:hover:bg-blue-500/5",
                  busy === "read" && "opacity-60"
                )}
              >
                {fileName ? (
                  <FileSpreadsheet className="h-8 w-8 text-emerald-500" />
                ) : (
                  <Upload className="h-8 w-8 text-slate-400" />
                )}
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {busy === "read"
                    ? "Membaca file…"
                    : fileName
                      ? fileName
                      : "Klik untuk pilih file .xlsx / .csv"}
                </span>
                {raw && (
                  <span className="text-xs text-slate-400">
                    {raw.length} baris terbaca · ganti file dengan klik lagi
                  </span>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.csv,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </label>
            </CardContent>
          </Card>

          {/* LANGKAH 2: KOLOM */}
          {raw && map && !results && (
            <Card>
              <CardHeader>
                <CardTitle>2. Cek Kolom</CardTitle>
                <CardDescription>
                  Kolom sudah ditebak otomatis. Pakai <b>Jumlah (1 kolom)</b> kalau nominal dan
                  DB/CR ada di satu kolom, atau <b>Debet + Kredit</b> kalau dipisah.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Baris judul kolom
                    <select
                      className={cn(selectClass, "mt-1 w-full")}
                      value={headerRow}
                      onChange={(e) => setHeaderRow(Number(e.target.value))}
                    >
                      {raw.slice(0, 15).map((r, i) => (
                        <option key={i} value={i}>
                          Baris {i + 1}: {r.slice(0, 3).map((c) => String(c ?? "")).join(" | ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  {MAP_FIELDS.map((f) => (
                    <label
                      key={f.key}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      {f.label}
                      <select
                        className={cn(selectClass, "mt-1 w-full")}
                        value={map[f.key]}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setMap((m) => {
                            if (!m) return m;
                            const next = { ...m, [f.key]: v };
                            if (f.key === "amount" && v >= 0) {
                              next.debit = -1;
                              next.credit = -1;
                            }
                            if ((f.key === "debit" || f.key === "credit") && v >= 0) {
                              next.amount = -1;
                            }
                            return next;
                          });
                        }}
                      >
                        <option value={-1}>— tidak dipakai —</option>
                        {columnOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  {map.amount >= 0 && (
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Nominal tanpa tanda DB/CR dianggap
                      <select
                        className={cn(selectClass, "mt-1 w-full")}
                        value={defaultDirection}
                        onChange={(e) => setDefaultDirection(e.target.value as "OUT" | "IN")}
                      >
                        <option value="OUT">Uang keluar</option>
                        <option value="IN">Uang masuk</option>
                      </select>
                    </label>
                  )}
                </div>

                {preview && (
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#141824] dark:text-slate-300">
                    <b>{preview.rows.length}</b> transaksi siap dicocokkan
                    {preview.problems.length > 0 && (
                      <>
                        {" "}· <span className="text-amber-600">{preview.problems.length} baris
                        dilewati</span> (
                        {preview.problems
                          .slice(0, 5)
                          .map((p) => `baris ${p.rowNumber}: ${p.reason}`)
                          .join("; ")}
                        {preview.problems.length > 5 ? "; …" : ""})
                      </>
                    )}
                    {preview.rows.length > 0 && (
                      <div className="mt-2 space-y-1 font-mono text-[11px]">
                        {preview.rows.slice(0, 3).map((r) => (
                          <div key={r.rowNumber}>
                            {r.date} · {r.type === "IN" ? "+" : "−"}
                            {formatIDR(r.amount)} · {r.description.slice(0, 60)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <Button
                  variant="primary"
                  onClick={handleMatch}
                  disabled={!mapValid || busy === "match"}
                >
                  <GitCompareArrows className="h-4 w-4" />
                  {busy === "match" ? "Mencocokkan…" : "Cocokkan dengan Data Kas"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* LANGKAH 3: HASIL REKONSILIASI */}
          {results && (
            <Card>
              <CardHeader>
                <CardTitle>3. Hasil Rekonsiliasi</CardTitle>
                <CardDescription>
                  Centang baris yang mau disimpan. Baris <b>Cocok</b> akan ditandai &quot;Cocok
                  Bank&quot;; baris <b>Baru</b> akan dibuat sebagai transaksi Arus Kas.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="success">{counts.MATCHED} cocok dengan catatan</Badge>
                  <Badge variant="info">{counts.NEW} baru</Badge>
                  {counts.DUPLICATE > 0 && (
                    <Badge variant="secondary">{counts.DUPLICATE} sudah pernah diimpor</Badge>
                  )}
                  {problems.length > 0 && (
                    <Badge variant="warning">{problems.length} baris tidak terbaca</Badge>
                  )}
                </div>

                {counts.NEW > 0 && (
                  <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[#E6E8F0] p-3 dark:border-[#232838]">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Set semua baris <b>Baru</b> yang dicentang ke:
                    </span>
                    <select
                      className={selectClass}
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value as Category)}
                    >
                      {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    {bulkCategory === "PROYEK" && (
                      <select
                        className={selectClass}
                        value={bulkProject}
                        onChange={(e) => setBulkProject(e.target.value)}
                      >
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} · {p.name.slice(0, 40)}
                          </option>
                        ))}
                      </select>
                    )}
                    <Button size="sm" variant="outline" onClick={applyBulk}>
                      Terapkan
                    </Button>
                  </div>
                )}

                <div className="overflow-x-auto rounded-xl border border-[#E6E8F0] dark:border-[#232838]">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:bg-[#141824] dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2.5">
                          <input
                            type="checkbox"
                            aria-label="Pilih semua"
                            checked={rowState.every((s, i) => s.include || results[i].status === "DUPLICATE")}
                            onChange={(e) =>
                              setRowState((prev) =>
                                prev.map((s, i) => ({
                                  ...s,
                                  include: results[i].status !== "DUPLICATE" && e.target.checked,
                                }))
                              )
                            }
                          />
                        </th>
                        <th className="px-3 py-2.5">Tanggal</th>
                        <th className="px-3 py-2.5">Keterangan (file)</th>
                        <th className="px-3 py-2.5 text-right">Nominal</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Masuk ke</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF0F5] dark:divide-[#1E2332]">
                      {results.map((r, i) => {
                        const row = rows[i];
                        const s = rowState[i];
                        return (
                          <tr
                            key={r.bankRef}
                            className={cn(
                              r.status === "DUPLICATE" && "opacity-50",
                              !s.include && r.status !== "DUPLICATE" && "opacity-60"
                            )}
                          >
                            <td className="px-3 py-2.5">
                              <input
                                type="checkbox"
                                aria-label={`Pilih baris ${row.rowNumber}`}
                                disabled={r.status === "DUPLICATE"}
                                checked={s.include}
                                onChange={(e) => updateRow(i, { include: e.target.checked })}
                              />
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                              {formatDateID(row.date)}
                            </td>
                            <td className="min-w-[220px] px-3 py-2.5 text-xs text-slate-800 dark:text-slate-100">
                              {row.description}
                              {row.referenceNo && (
                                <div className="font-mono text-[10px] text-slate-400">
                                  {row.referenceNo}
                                </div>
                              )}
                            </td>
                            <td
                              className={cn(
                                "whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold",
                                row.type === "IN"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              )}
                            >
                              {row.type === "IN" ? "+" : "−"}
                              {formatIDR(row.amount)}
                            </td>
                            <td className="px-3 py-2.5">
                              {r.status === "MATCHED" ? (
                                <Badge variant="success">Cocok</Badge>
                              ) : r.status === "NEW" ? (
                                <Badge variant="info">Baru</Badge>
                              ) : (
                                <Badge variant="secondary">Sudah diimpor</Badge>
                              )}
                            </td>
                            <td className="min-w-[220px] px-3 py-2.5 text-xs">
                              {r.status === "MATCHED" && r.match ? (
                                <span className="text-slate-500 dark:text-slate-400">
                                  ↔ {r.match.description.slice(0, 50)}
                                  <span className="block text-[10px] text-slate-400">
                                    dicatat {formatDateID(r.match.date)}
                                    {r.match.projectCode ? ` · ${r.match.projectCode}` : ""}
                                  </span>
                                </span>
                              ) : r.status === "NEW" ? (
                                <div className="flex flex-col gap-1.5">
                                  <select
                                    className={selectClass}
                                    value={s.category}
                                    onChange={(e) =>
                                      updateRow(i, { category: e.target.value as Category })
                                    }
                                  >
                                    {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                                      <option key={k} value={k}>
                                        {v}
                                      </option>
                                    ))}
                                  </select>
                                  {s.category === "PROYEK" && (
                                    <select
                                      className={selectClass}
                                      value={s.projectId}
                                      onChange={(e) => updateRow(i, { projectId: e.target.value })}
                                    >
                                      <option value="">— pilih proyek —</option>
                                      {projects.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.code} · {p.name.slice(0, 40)}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Dipilih: masuk{" "}
                    <b className="text-emerald-600">{formatIDR(totals.inSum)}</b> · keluar{" "}
                    <b className="text-rose-600">{formatIDR(totals.outSum)}</b>
                  </p>
                  <Button variant="primary" onClick={handleSave} disabled={busy === "save"}>
                    <Save className="h-4 w-4" />
                    {busy === "save" ? "Menyimpan…" : "Simpan ke Arus Kas & Dashboard"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
