import { formatDayMonth } from "@/lib/format";
import type { SyncHistorySummary } from "@/lib/banking/sync-history-summary";

function datesLabel(
  strip: SyncHistorySummary["strip"],
  status: "error" | "partial"
): string {
  const days = strip
    .filter((r) => r.status === status)
    .map((r) => formatDayMonth(new Date(r.at)));
  const unique = [...new Set(days)];
  if (unique.length === 0) return "";
  return unique.length === 1
    ? unique[0]
    : `${unique.slice(0, -1).join(", ")} and ${unique[unique.length - 1]}`;
}

/**
 * Run strip (spec 7.54): one mark per recent run, oldest left. Height differs
 * by status (full, half, stub) so colour is never the only signal.
 */
export function RunStrip({
  strip,
}: {
  strip: SyncHistorySummary["strip"];
}): React.JSX.Element | null {
  if (strip.length === 0) return null;
  const ok = strip.filter((r) => r.status === "success").length;
  const partial = strip.filter((r) => r.status === "partial").length;
  const failed = strip.filter((r) => r.status === "error").length;
  const failDates = datesLabel(strip, "error");
  const partialDates = datesLabel(strip, "partial");
  const label =
    `Last ${strip.length} runs, oldest first: ${ok} succeeded` +
    (partial ? `, ${partial} partial` : "") +
    (failed ? `, ${failed} failed` : "") +
    "." +
    (failDates ? ` Failures on ${failDates}.` : "") +
    (partialDates ? ` Partial on ${partialDates}.` : "");
  const from = formatDayMonth(new Date(strip[0].at));
  const to = formatDayMonth(new Date(strip[strip.length - 1].at));

  return (
    <>
      <div className="bk-runstrip" role="img" aria-label={label}>
        {strip.map((r, i) => (
          <span
            key={`${r.at}-${i}`}
            className={`bk-run bk-run--${
              r.status === "success"
                ? "ok"
                : r.status === "partial"
                  ? "partial"
                  : "fail"
            }`}
          />
        ))}
      </div>
      <div className="bk-runstrip-axis" aria-hidden="true">
        <span>{from}</span>
        <span>{to}</span>
      </div>
    </>
  );
}
