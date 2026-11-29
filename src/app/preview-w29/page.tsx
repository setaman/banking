import { SyncHistoryView } from "@/components/sync-history/sync-history-view";
import type { SyncMetadata } from "@/lib/banking/types";

const now = new Date("2026-11-28T14:33:00");
function run(
  daysAgo: number,
  hhmm: string,
  o: Partial<SyncMetadata> & { s?: SyncMetadata["status"] } = {}
): SyncMetadata {
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  const { s, ...rest } = o;
  return {
    institutionId: "dkb",
    lastSyncAt: d.toISOString(),
    accountsSynced: 2,
    transactionsFetched: 280,
    newTransactions: 4,
    status: s ?? "success",
    durationMs: 4100,
    ...rest,
  };
}
const err = (daysAgo: number, t: string, error: string): SyncMetadata =>
  run(daysAgo, t, {
    s: "error",
    error,
    accountsSynced: 0,
    transactionsFetched: 0,
    newTransactions: 0,
    durationMs: 1200,
  });

const runs: SyncMetadata[] = [
  run(0, "14:32", { newTransactions: 12, transactionsFetched: 298 }),
  run(0, "09:15"),
  err(
    1,
    "18:40",
    "DKB API error 401 Unauthorized: session token invalid or expired (GET /api/accounts/v2)"
  ),
  run(1, "08:02"),
  run(2, "19:21", {
    s: "partial",
    accountsSynced: 1,
    durationMs: 31600,
    accountErrors: [
      {
        accountId: "x",
        accountName: "Tagesgeldkonto",
        message:
          "request timed out after 30 s (GET /api/accounts/4f2a/transactions)",
      },
    ],
  }),
  run(2, "07:58"),
  run(3, "20:11"),
  run(3, "08:30"),
  err(4, "12:47", "fetch failed: getaddrinfo ENOTFOUND banking.dkb.de"),
  ...Array.from({ length: 14 }, (_, i) =>
    run(4 + Math.floor(i / 2), i % 2 ? "19:03" : "07:55")
  ),
];

export default async function Preview(props: {
  searchParams: Promise<{ n?: string }>;
}): Promise<React.JSX.Element> {
  const { n } = await props.searchParams;
  const list = n === "0" ? [] : n === "1" ? [runs[0]] : runs;
  return <SyncHistoryView runs={list} nowIso={now.toISOString()} />;
}
