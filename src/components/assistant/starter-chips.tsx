"use client";

import { StarterSuggestions } from "@/components/shared/starter-suggestions";

// ---------------------------------------------------------------------------
// The six starter questions (spec 9.5). Each shows the question as its title
// and what the answer will contain as the hint; selecting one sends `prompt`.
// ---------------------------------------------------------------------------

interface StarterQuestion {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly prompt: string;
}

export const STARTER_QUESTIONS: readonly StarterQuestion[] = [
  {
    id: "groceries",
    label: "How much did I spend on groceries last month?",
    hint: "Total and the purchases behind it",
    prompt: "How much did I spend on groceries last month?",
  },
  {
    id: "trend",
    label: "Show my spending trend over the past 6 months",
    hint: "Monthly chart with your average",
    prompt: "Show me my spending trend over the past 6 months as a chart.",
  },
  {
    id: "recurring",
    label: "What are my biggest recurring expenses?",
    hint: "Subscriptions, contracts and bills",
    prompt: "What are my biggest recurring expenses?",
  },
  {
    id: "balance",
    label: "Am I spending more than I earn?",
    hint: "Income vs expenses by month",
    prompt: "Am I spending more than I earn? Show me my income vs expenses.",
  },
  {
    id: "runway",
    label: "How long would my savings last?",
    hint: "Months covered without income",
    prompt: "How long could my savings last without any income?",
  },
  {
    id: "weekend",
    label: "Compare my weekend vs weekday spending",
    hint: "Average per day, both groups",
    prompt: "Compare how much I spend on weekdays vs weekends.",
  },
] as const;

const ITEMS = STARTER_QUESTIONS.map((q) => ({
  id: q.id,
  title: q.label,
  description: q.hint,
}));

export interface StarterChipsProps {
  readonly onSelect: (prompt: string) => void;
}

export function StarterChips({
  onSelect,
}: StarterChipsProps): React.JSX.Element {
  return (
    <StarterSuggestions
      variant="assistant"
      label="Suggested questions"
      items={ITEMS}
      onSelect={(id) => {
        const q = STARTER_QUESTIONS.find((s) => s.id === id);
        if (q) onSelect(q.prompt);
      }}
    />
  );
}
