import type { SortDirection, SortField } from "./shared";

/**
 * Filter state of the transactions page. The page keeps it in the URL query;
 * the filter bar edits it only through `onChange(patch)`.
 */
export interface TxFilterState {
  search: string;
  categories: string[];
  accounts: string[];
  minAmount?: number;
  maxAmount?: number;
  /** Inclusive booking date, `yyyy-MM-dd`. */
  dateFrom?: string;
  /** Inclusive booking date, `yyyy-MM-dd`. */
  dateTo?: string;
}

/** Everything the 10 URL params describe. */
export interface TxUrlState {
  filter: TxFilterState;
  sort: SortField;
  dir: SortDirection;
  page: number;
}

/** Period presets of the Period popover. The preset is derived, never stored. */
export type TxPeriodPreset =
  | "all"
  | "7d"
  | "30d"
  | "month"
  | "lastMonth"
  | "year"
  | "lastYear"
  | "custom";

export const PERIOD_PRESETS: readonly { key: TxPeriodPreset; label: string }[] =
  [
    { key: "all", label: "All time" },
    { key: "7d", label: "Last 7 days" },
    { key: "30d", label: "Last 30 days" },
    { key: "month", label: "This month" },
    { key: "lastMonth", label: "Last month" },
    { key: "year", label: "This year" },
    { key: "lastYear", label: "Last year" },
    { key: "custom", label: "Custom dates" },
  ];

export const EMPTY_FILTER: TxFilterState = {
  search: "",
  categories: [],
  accounts: [],
};

const SORT_FIELDS: readonly SortField[] = [
  "date",
  "description",
  "counterparty",
  "category",
  "amount",
  "account",
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function iso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** `[dateFrom, dateTo]` of a preset (both undefined for "all" and "custom"). */
export function getPeriodRange(
  preset: TxPeriodPreset,
  today: Date = new Date()
): [string | undefined, string | undefined] {
  const y = today.getFullYear();
  const m = today.getMonth();
  const back = (n: number): string => iso(new Date(y, m, today.getDate() - n));
  switch (preset) {
    case "7d":
      return [back(7), iso(today)];
    case "30d":
      return [back(30), iso(today)];
    case "month":
      return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
    case "lastMonth":
      return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))];
    case "year":
      return [`${y}-01-01`, `${y}-12-31`];
    case "lastYear":
      return [`${y - 1}-01-01`, `${y - 1}-12-31`];
    default:
      return [undefined, undefined];
  }
}

/** Preset whose range equals the filter's dates, else "custom" (or "all"). */
export function derivePeriodPreset(
  value: Pick<TxFilterState, "dateFrom" | "dateTo">,
  today: Date = new Date()
): TxPeriodPreset {
  if (!value.dateFrom && !value.dateTo) return "all";
  for (const { key } of PERIOD_PRESETS) {
    if (key === "all" || key === "custom") continue;
    const [from, to] = getPeriodRange(key, today);
    if (from === value.dateFrom && to === value.dateTo) return key;
  }
  return "custom";
}

function parseAmount(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function parseDate(raw: string | null): string | undefined {
  return raw && ISO_DATE.test(raw) ? raw : undefined;
}

function parseList(raw: string | null): string[] {
  return raw ? raw.split(",").filter(Boolean) : [];
}

/** Parse the 10 params, tolerating anything a hand-edited URL may contain. */
export function parseTxParams(params: URLSearchParams): TxUrlState {
  const sortRaw = params.get("sort");
  const sort = SORT_FIELDS.includes(sortRaw as SortField)
    ? (sortRaw as SortField)
    : "date";
  const dir: SortDirection = params.get("dir") === "asc" ? "asc" : "desc";
  const pageRaw = parseInt(params.get("page") ?? "1", 10);
  return {
    filter: {
      search: params.get("search") ?? "",
      categories: parseList(params.get("categories")),
      accounts: parseList(params.get("accounts")),
      minAmount: parseAmount(params.get("minAmount")),
      maxAmount: parseAmount(params.get("maxAmount")),
      dateFrom: parseDate(params.get("dateFrom")),
      dateTo: parseDate(params.get("dateTo")),
    },
    sort,
    dir,
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
  };
}

/** Param updates (undefined = delete) for a filter patch; always resets page. */
export function serializeFilterPatch(
  patch: Partial<TxFilterState>
): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = { page: undefined };
  if ("search" in patch) out.search = patch.search?.trim() ? patch.search : "";
  if ("categories" in patch) out.categories = patch.categories?.join(",");
  if ("accounts" in patch) out.accounts = patch.accounts?.join(",");
  if ("minAmount" in patch) out.minAmount = patch.minAmount?.toString();
  if ("maxAmount" in patch) out.maxAmount = patch.maxAmount?.toString();
  if ("dateFrom" in patch) out.dateFrom = patch.dateFrom;
  if ("dateTo" in patch) out.dateTo = patch.dateTo;
  return out;
}

/** Number of filter kinds that apply (search, categories, accounts, period, amount). */
export function countActiveFilters(f: TxFilterState): number {
  return (
    (f.search.trim() ? 1 : 0) +
    (f.categories.length > 0 ? 1 : 0) +
    (f.accounts.length > 0 ? 1 : 0) +
    (f.minAmount !== undefined || f.maxAmount !== undefined ? 1 : 0) +
    (f.dateFrom || f.dateTo ? 1 : 0)
  );
}

/** Booking counts over all transactions, shown next to the filter options. */
export interface TxFilterCounts {
  categories: Readonly<Record<string, number>>;
  accounts: Readonly<Record<string, number>>;
}
