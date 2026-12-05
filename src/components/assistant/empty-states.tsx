"use client";

import Link from "next/link";
import { Landmark, MessageCircleMore } from "lucide-react";

import { StarterChips } from "@/components/assistant/starter-chips";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

// ---------------------------------------------------------------------------
// Page-level states (spec 9.5: priority not configured, then no transactions)
// and the empty conversation. Both page-level states replace the thread and
// the composer.
// ---------------------------------------------------------------------------

export function AiNotConfiguredState(): React.JSX.Element {
  return (
    <div className="bk-as-blocking bk-as-col">
      <EmptyState
        level="page"
        icon={MessageCircleMore}
        title="Set up an AI provider"
        description="Add an API key and choose a model in Settings, then ask anything about your finances. Your data stays on this device; the assistant only sees what it looks up to answer you."
        action={
          <Button asChild>
            <Link href="/settings">Go to Settings</Link>
          </Button>
        }
      />
    </div>
  );
}

export function NoTransactionDataState(): React.JSX.Element {
  return (
    <div className="bk-as-blocking bk-as-col">
      <EmptyState
        level="page"
        icon={Landmark}
        title="No financial data yet"
        description="Connect your bank and run a first sync, so the assistant has transactions to look at."
        action={
          <Button asChild variant="secondary">
            <Link href="/settings">Connect your bank</Link>
          </Button>
        }
      />
    </div>
  );
}

/** Empty conversation: title, one line, six starters and the privacy line. */
export function EmptyConversation({
  onSelect,
}: {
  readonly onSelect: (prompt: string) => void;
}): React.JSX.Element {
  return (
    <section className="bk-as-welcome" aria-labelledby="bk-as-welcome-title">
      <h2 className="bk-as-welcome-title" id="bk-as-welcome-title">
        What would you like to know?
      </h2>
      <p className="bk-as-welcome-desc">
        Ask about your spending, income or savings. I look up your transactions
        to answer and can show the result as a chart.
      </p>
      <StarterChips onSelect={onSelect} />
      <p className="bk-as-privacy">
        Your data stays on this device. The assistant only sees the figures it
        looks up to answer you.
      </p>
    </section>
  );
}
