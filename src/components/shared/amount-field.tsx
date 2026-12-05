"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const DE_FORMAT_WHOLE = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const DE_FORMAT_CENTS = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Parses a euro amount typed the German way. "." groups thousands and "," is
 * the decimal mark: "1.234,56" -> 1234.56, "20" -> 20, ",5" -> 0.5.
 * A lone dot is read as a thousands mark when followed by exactly three digits
 * ("1.234" -> 1234) and as a decimal mark otherwise ("20.5" -> 20.5).
 * A "€" and spaces are ignored. Signs, letters, a second comma or more than
 * two decimals are invalid. Empty input returns null.
 */
export function parseAmountDe(input: string): number | null {
  const s = input.replace(/[\s €]/g, "");
  if (s === "" || !/^[\d.,]+$/.test(s)) return null;

  let intPart: string;
  let frac = "";
  const commaParts = s.split(",");
  if (commaParts.length > 2) return null;

  if (commaParts.length === 2) {
    const [left, right] = commaParts;
    if (left !== "" && !/^(\d{1,3}(\.\d{3})+|\d+)$/.test(left)) return null;
    intPart = left.replace(/\./g, "");
    frac = right;
  } else if (s.includes(".")) {
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      intPart = s.replace(/\./g, "");
    } else if (/^\d+\.\d{1,2}$/.test(s)) {
      [intPart, frac] = s.split(".");
    } else {
      return null;
    }
  } else {
    intPart = s;
  }

  if (!/^\d{0,2}$/.test(frac)) return null;
  if (intPart === "" && frac === "") return null;
  const n = Number(`${intPart || "0"}.${frac || "0"}`);
  return Number.isFinite(n) ? n : null;
}

/** Formats for display: "18.000", "1.234,56". Cents appear only when present. */
export function formatAmountDe(value: number): string {
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return (hasCents ? DE_FORMAT_CENTS : DE_FORMAT_WHOLE).format(value);
}

export interface AmountFieldProps {
  /** Amount in euros, or null when empty or not yet valid. Never negative. */
  value: number | null;
  onValueChange: (value: number | null) => void;
  /** `compact` is the 34px popover input (spec 7.40). */
  size?: "default" | "compact";
  /** Error from the parent (for example "Enter an amount above 0"). */
  error?: string;
  /** Shown when typed text cannot be read as an amount. */
  invalidMessage?: string;
  id?: string;
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  ref?: React.Ref<HTMLInputElement>;
}

/**
 * Euro amount input (spec 7.40): de-DE parsing and display, " €" suffix,
 * `inputmode="decimal"`, tabular figures, no spinner. Direction is never typed.
 * The field keeps its own text while typing and reformats on blur.
 */
export function AmountField({
  value,
  onValueChange,
  size = "default",
  error,
  invalidMessage = "Enter an amount like 20,00",
  id,
  name,
  placeholder,
  disabled,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ref,
}: AmountFieldProps): React.ReactElement {
  const uid = React.useId();
  const fieldId = id ?? `${uid}-amount`;
  const errorId = `${fieldId}-error`;
  const unitId = `${fieldId}-unit`;

  const [text, setText] = React.useState<string>(
    value === null ? "" : formatAmountDe(value)
  );
  const [touchedInvalid, setTouchedInvalid] = React.useState(false);
  const [prevValue, setPrevValue] = React.useState<number | null>(value);

  // Follow outside changes (a reset, a loaded scenario) without fighting typing.
  if (value !== prevValue) {
    setPrevValue(value);
    if (parseAmountDe(text) !== value) {
      setText(value === null ? "" : formatAmountDe(value));
      setTouchedInvalid(false);
    }
  }

  const parsed = parseAmountDe(text);
  const isInvalid = text.trim() !== "" && parsed === null;
  const message = error ?? (touchedInvalid && isInvalid ? invalidMessage : "");

  const describedBy =
    [message ? errorId : undefined, unitId, ariaDescribedBy]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div
        className={cn(
          "bk-amount-field",
          size === "compact" && "bk-amount-field--compact"
        )}
      >
        <Input
          ref={ref}
          id={fieldId}
          name={name}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          className="bk-amount-field-input"
          placeholder={placeholder}
          disabled={disabled}
          value={text}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy}
          aria-invalid={message ? true : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setText(next);
            const n = parseAmountDe(next);
            if (n !== null || next.trim() === "") setTouchedInvalid(false);
            setPrevValue(n);
            onValueChange(n);
          }}
          onBlur={() => {
            if (isInvalid) {
              setTouchedInvalid(true);
            } else if (parsed !== null) {
              setText(formatAmountDe(parsed));
            }
          }}
        />
        <span className="bk-amount-field-suffix" aria-hidden="true">
          €
        </span>
        <span id={unitId} className="sr-only">
          Amount in euros
        </span>
      </div>
      {message ? (
        <p id={errorId} className="bk-field-error">
          {message}
        </p>
      ) : null}
    </div>
  );
}
