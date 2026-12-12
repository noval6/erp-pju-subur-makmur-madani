// Utilitas baca mutasi bank / rekap Excel (dipakai di browser).
// Mendukung format angka Indonesia ("1.250.000,00") & internasional ("1,250,000.00"),
// penanda DB/CR (BCA, Mandiri, BRI), serta tanggal dd/mm/yyyy, yyyy-mm-dd, "12 Des 2026", serial Excel.

export type Cell = string | number | boolean | Date | null | undefined;

export interface ParsedAmount {
  value: number; // selalu positif
  sign: 1 | -1 | 0; // 0 = tidak ada penanda arah
}

export function parseAmount(raw: Cell): ParsedAmount | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw === 0) return null;
    return { value: Math.abs(raw), sign: raw < 0 ? -1 : 0 };
  }
  let s = String(raw).trim().toUpperCase();
  if (!s) return null;

  let sign: 1 | -1 | 0 = 0;
  if (/\b(DB|DR|D|DEBIT|DEBET)\b\.?$/.test(s) || /^(DB|DR)\b/.test(s)) sign = -1;
  if (/\b(CR|K|KR|KREDIT|CREDIT)\b\.?$/.test(s) || /^(CR|KR)\b/.test(s)) sign = 1;
  if (/^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s)) sign = -1;

  s = s.replace(/[^0-9.,]/g, "");
  if (!s) return null;

  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  let normalized: string;
  if (lastDot >= 0 && lastComma >= 0) {
    // Pemisah desimal = yang paling akhir
    normalized =
      lastComma > lastDot
        ? s.replace(/\./g, "").replace(",", ".")
        : s.replace(/,/g, "");
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? "," : ".";
    const parts = s.split(sep);
    const isThousands =
      parts.length > 2 || (parts.length === 2 && parts[1].length === 3);
    normalized = isThousands ? parts.join("") : parts.join(".");
  } else {
    normalized = s;
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value === 0) return null;
  return { value: Math.round(value * 100) / 100, sign };
}

const MONTHS: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2, peb: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, agus: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oct: 10, oktober: 10, october: 10,
  nov: 11, nop: 11, november: 11, nopember: 11,
  des: 12, dec: 12, desember: 12, december: 12,
};

function toISO(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

/** Hasil: "YYYY-MM-DD" atau null. `fallbackYear` untuk format tanpa tahun (mis. BCA "12/12"). */
export function parseDate(raw: Cell, fallbackYear = new Date().getFullYear()): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    // read-excel-file mengembalikan tanggal sebagai UTC tengah malam
    return toISO(raw.getUTCFullYear(), raw.getUTCMonth() + 1, raw.getUTCDate());
  }
  if (typeof raw === "number") {
    // Serial tanggal Excel (hari sejak 1899-12-30)
    if (raw > 20000 && raw < 80000) {
      const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(raw) * 86400000);
      return dt.toISOString().slice(0, 10);
    }
    return null;
  }
  const s = String(raw).trim().replace(/\s+/g, " ");
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return toISO(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) return toISO(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})$/);
  if (m) return toISO(fallbackYear, +m[2], +m[1]);
  m = s.match(/^(\d{1,2})[ -]([A-Za-z]+)\.?[ -]?(\d{2,4})?/);
  if (m) {
    const month = MONTHS[m[2].toLowerCase()];
    if (month) return toISO(m[3] ? +m[3] : fallbackYear, month, +m[1]);
  }
  return null;
}

/** Parser CSV sederhana (mendukung tanda kutip, pemisah koma / titik koma / tab). */
export function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = [",", ";", "\t"].map((d) => firstLine.split(d).length);
  const delim = [",", ";", "\t"][counts.indexOf(Math.max(...counts))];

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delim) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export interface ColumnMap {
  date: number;
  description: number;
  amount: number; // satu kolom jumlah (+/- atau DB/CR); -1 jika pakai debit/kredit
  debit: number; // uang keluar
  credit: number; // uang masuk
  direction: number; // kolom terpisah berisi "DB"/"CR" (opsional)
  reference: number;
}

const norm = (v: Cell) => String(v ?? "").trim().toLowerCase();

/** Cari baris header (dalam 15 baris pertama) & tebak kolom dari namanya. */
export function guessHeader(rows: Cell[][]): { headerRow: number; map: ColumnMap } {
  let best = { headerRow: 0, score: -1 };
  rows.slice(0, 15).forEach((r, idx) => {
    const text = r.map(norm).join("|");
    let score = 0;
    if (/tanggal|tgl|date/.test(text)) score += 2;
    if (/keterangan|uraian|deskripsi|description|remark|transaksi/.test(text)) score += 2;
    if (/jumlah|nominal|amount|mutasi|debet|debit|kredit|credit|masuk|keluar/.test(text)) score += 2;
    if (score > best.score) best = { headerRow: idx, score };
  });

  const header = (rows[best.headerRow] ?? []).map(norm);
  const find = (re: RegExp, exclude?: RegExp) =>
    header.findIndex((h) => re.test(h) && !(exclude && exclude.test(h)));

  const debit = find(/^(debet|debit|db|keluar|pengeluaran|uang keluar|mutasi debet|withdrawal)/);
  const credit = find(/^(kredit|credit|cr|masuk|pemasukan|uang masuk|mutasi kredit|deposit)/);
  const amount =
    debit >= 0 && credit >= 0 ? -1 : find(/jumlah|nominal|amount|mutasi|nilai/, /saldo|balance/);

  return {
    headerRow: best.headerRow,
    map: {
      date: find(/tanggal|tgl|date/),
      description: find(/keterangan|uraian|deskripsi|description|remark|transaksi|berita/),
      amount,
      debit: amount === -1 ? debit : -1,
      credit: amount === -1 ? credit : -1,
      direction: find(/^(db\/cr|d\/k|dk|cr\/db|jenis|tipe|type)$/),
      reference: find(/^(no\.? ?ref|ref|referensi|no\.? ?bukti|no\.? ?nota|reference)/),
    },
  };
}

export interface ImportRow {
  rowNumber: number; // nomor baris di file (1-based) untuk ditampilkan
  date: string;
  type: "IN" | "OUT";
  amount: number;
  description: string;
  referenceNo: string | null;
}

export interface RowProblem {
  rowNumber: number;
  reason: string;
}

export function extractRows(
  rows: Cell[][],
  headerRow: number,
  map: ColumnMap,
  defaultDirection: "OUT" | "IN" = "OUT"
): { rows: ImportRow[]; problems: RowProblem[] } {
  const out: ImportRow[] = [];
  const problems: RowProblem[] = [];
  const get = (r: Cell[], i: number) => (i >= 0 ? r[i] : null);

  rows.slice(headerRow + 1).forEach((r, idx) => {
    const rowNumber = headerRow + idx + 2;
    const desc = String(get(r, map.description) ?? "").trim();
    const rawDate = get(r, map.date);

    let type: "IN" | "OUT" | null = null;
    let amount: ParsedAmount | null = null;

    if (map.amount >= 0) {
      amount = parseAmount(get(r, map.amount));
      if (amount) {
        const dir = norm(get(r, map.direction));
        if (/^(cr|k|kr|kredit|credit|masuk|in)/.test(dir)) type = "IN";
        else if (/^(db|d|dr|debet|debit|keluar|out)/.test(dir)) type = "OUT";
        else if (amount.sign === 1) type = "IN";
        else if (amount.sign === -1) type = "OUT";
        else type = defaultDirection;
      }
    } else {
      const deb = parseAmount(get(r, map.debit));
      const cre = parseAmount(get(r, map.credit));
      if (cre && !deb) {
        amount = cre;
        type = "IN";
      } else if (deb && !cre) {
        amount = deb;
        type = "OUT";
      }
    }

    // Lewati baris kosong / ringkasan (saldo awal, total, dsb.)
    if (!desc && !amount) return;
    if (/saldo awal|saldo akhir|opening balance|closing balance|^total/i.test(desc)) return;

    const date = parseDate(rawDate);
    if (!date) return problems.push({ rowNumber, reason: "Tanggal tidak terbaca" });
    if (!amount || !type) return problems.push({ rowNumber, reason: "Nominal tidak terbaca" });

    out.push({
      rowNumber,
      date,
      type,
      amount: amount.value,
      description: desc || "(tanpa keterangan)",
      referenceNo: String(get(r, map.reference) ?? "").trim() || null,
    });
  });

  return { rows: out, problems };
}
