import { getSyncHistory } from "@/actions/sync.actions";
import { SyncHistoryView } from "@/components/sync-history/sync-history-view";

export const dynamic = "force-dynamic";

/** Sync history (spec 9.7): every stored run, newest first. */
export default async function SyncHistoryPage(): Promise<React.JSX.Element> {
  const runs = await getSyncHistory();
  return <SyncHistoryView runs={runs} nowIso={new Date().toISOString()} />;
}
