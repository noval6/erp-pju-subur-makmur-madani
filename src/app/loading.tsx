export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat data">
      <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        Memuat data…
      </div>
      <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-[#1A1F2B]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#1A1F2B]" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200 dark:bg-[#1A1F2B]" />
    </div>
  );
}
