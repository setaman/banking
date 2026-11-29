import { cn } from "@/lib/utils";

/**
 * The one loading ring (spec 10): 16px, `--bk-primary`, 900 ms per turn.
 * Rotates only while work is running; under reduced motion it stays as a
 * static ring. Decorative: the text beside it ("Syncing", "Thinking…")
 * carries the state, so it is `aria-hidden`.
 */
export function LoadingRing({
  className,
}: {
  className?: string;
}): React.JSX.Element {
  return (
    <svg
      className={cn("bk-loading-ring", className)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" />
    </svg>
  );
}
