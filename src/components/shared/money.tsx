import { cn } from "@/lib/utils";
import {
  formatApproxEuro,
  formatCurrency,
  formatCurrencySigned,
  formatCurrencyWhole,
  splitMoney,
} from "@/lib/format";

export type MoneyFormat = "full" | "signed" | "whole" | "approx";
export type MoneyTone = "default" | "income" | "net" | "muted" | "hero";

interface MoneyProps {
  value: number;
  /**
   * `full` 1.234,50 € (minus only when negative), `signed` always with + or
   * −, `whole` 1.235 €, `approx` ~1.235 € (projections).
   */
  format?: MoneyFormat;
  /**
   * De-emphasise cents and currency (`.bk-frac`, 0.72em, 60 % opacity) as in
   * stat tiles and the hero. Leave off in tables. Only for full/signed.
   */
  frac?: boolean;
  /** Colour: income = positive green, net = primary, muted, hero = on hero. */
  tone?: MoneyTone;
  className?: string;
}

const TONE_CLASS: Record<MoneyTone, string | undefined> = {
  default: undefined,
  income: "bk-money--income",
  net: "bk-money--net",
  muted: "bk-money--muted",
  hero: "bk-money--hero",
};

/** One amount in the de-DE money format (spec 5.1). */
export function Money({
  value,
  format = "full",
  frac = false,
  tone = "default",
  className,
}: MoneyProps): React.JSX.Element {
  const cls = cn("bk-money", TONE_CLASS[tone], className);

  if (frac && (format === "full" || format === "signed")) {
    const { integer, fraction } = splitMoney(value, {
      sign: format === "signed",
    });
    return (
      <span className={cls}>
        {integer}
        <span className="bk-frac">{fraction}</span>
      </span>
    );
  }

  const text =
    format === "signed"
      ? formatCurrencySigned(value)
      : format === "whole"
        ? formatCurrencyWhole(value)
        : format === "approx"
          ? formatApproxEuro(value)
          : formatCurrency(value);
  return <span className={cls}>{text}</span>;
}

interface ProseMoneyProps {
  value: number;
  /** Whole euros instead of cents. */
  whole?: boolean;
  className?: string;
}

/**
 * Amount inside running prose (assistant answers, notes): unsigned,
 * uncoloured, never wraps (`.bk-money`). Uses the absolute value.
 */
export function ProseMoney({
  value,
  whole = false,
  className,
}: ProseMoneyProps): React.JSX.Element {
  const abs = Math.abs(value);
  return (
    <span className={cn("bk-money", className)}>
      {whole ? formatCurrencyWhole(abs) : formatCurrency(abs)}
    </span>
  );
}
