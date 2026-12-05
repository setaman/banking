import { cn } from "@/lib/utils";

/**
 * Skeleton block (spec 7.23): panel-alt fill, 4px radius, opacity pulse 1 to
 * 0.5 at 1.5s. Under prefers-reduced-motion the animation stops and the
 * block sits at 0.7 opacity (see globals.css).
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("bg-muted animate-skeleton rounded-badge", className)}
      {...props}
    />
  );
}

export { Skeleton };
