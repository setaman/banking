"use client";

import * as React from "react";

import { AmountField } from "@/components/shared/amount-field";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/shared/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/format";
import type { ScenarioRule } from "@/lib/stats/sandbox-projector";

import {
  monthLabel,
  percentOneDecimal,
  signedWhole,
  sortRecurringOptions,
  spokenEuros,
  wholeEuro,
  yearLabel,
  type RecurringOption,
  type RulePatch,
} from "./rule-types";

const MINUS = "−";

interface RangeFieldProps {
  id: string;
  label: string;
  /** Value as the domain shows it ("+250 € a month", "Feb 2027"). */
  valueLabel: string;
  /** Spoken value for assistive technology. */
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  ends: readonly [string, string];
  /** Fill from the centre (zero) instead of the start. */
  bipolar?: boolean;
  onValueChange: (value: number) => void;
}

/** Slider (spec 7.11): label, value, native range input, end labels. */
function RangeField({
  id,
  label,
  valueLabel,
  valueText,
  min,
  max,
  step,
  value,
  ends,
  bipolar = false,
  onValueChange,
}: RangeFieldProps): React.ReactElement {
  const pct = (v: number): string =>
    `${(((v - min) / (max - min)) * 100).toFixed(2)}%`;
  const style = {
    "--bk-range-from": bipolar ? pct(Math.min(0, value)) : "0%",
    "--bk-range-to": bipolar ? pct(Math.max(0, value)) : pct(value),
  } as React.CSSProperties;

  return (
    <div className="bk-rule-field">
      <div className="bk-rule-field-top">
        <label className="bk-rule-field-label" htmlFor={id}>
          {label}
        </label>
        <span className="bk-rule-field-value" aria-hidden="true">
          {valueLabel}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="bk-range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={style}
        aria-valuetext={valueText}
        onChange={(e) => onValueChange(Number(e.target.value))}
      />
      <div className="bk-rule-field-ends" aria-hidden="true">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </div>
    </div>
  );
}

const DIRECTION_OPTIONS: readonly SegmentedOption<"out" | "in">[] = [
  { value: "out", label: "Money out" },
  { value: "in", label: "Money in" },
];

interface OneTimeAmountProps {
  rule: ScenarioRule;
  idPrefix: string;
  onChange: (patch: RulePatch) => void;
}

/** Direction + amount of a one-time payment. Keeps typed text local. */
function OneTimeAmount({
  rule,
  idPrefix,
  onChange,
}: OneTimeAmountProps): React.ReactElement {
  const [direction, setDirection] = React.useState<"out" | "in">(
    rule.amount > 0 ? "in" : "out"
  );
  const [magnitude, setMagnitude] = React.useState<number | null>(
    Math.abs(rule.amount)
  );
  const labelId = `${idPrefix}-amount-label`;
  const invalid = magnitude === null || magnitude <= 0;

  const commit = (dir: "out" | "in", value: number | null): void => {
    if (value === null || value <= 0) return;
    onChange({ amount: dir === "out" ? -value : value });
  };

  return (
    <div className="bk-rule-field bk-rule-span">
      <span className="bk-rule-field-label" id={labelId}>
        Amount
      </span>
      <div className="bk-rule-amount">
        <SegmentedControl
          options={DIRECTION_OPTIONS}
          value={direction}
          aria-labelledby={labelId}
          onValueChange={(dir) => {
            setDirection(dir);
            commit(dir, magnitude);
          }}
        />
        <AmountField
          className="bk-rule-amount-field"
          value={magnitude}
          aria-labelledby={labelId}
          error={
            invalid && magnitude !== null
              ? "Enter an amount above 0"
              : undefined
          }
          onValueChange={(value) => {
            setMagnitude(value);
            commit(direction, value);
          }}
        />
      </div>
    </div>
  );
}

export interface RuleEditorProps {
  rule: ScenarioRule;
  /** Today, shared with the row summary so both name the same months. */
  today: Date;
  /** Id prefix for the controls; also used to label them. */
  idPrefix: string;
  /** Fixed payments the user can cancel (any order; shown largest first). */
  recurringOptions: readonly RecurringOption[];
  /** Span of the baseline months, for the cancel help ("Jun to Oct 2026"). */
  spanLabel: string;
  onChange: (patch: RulePatch) => void;
}

/**
 * The editor of one rule (spec 9.4): fields by type, in two columns when the
 * row is 400px wide or more. Monthly change and invest use sliders (7.11),
 * one-time payment a segmented control and amount field (7.40), cancel a
 * select of fixed payments.
 */
export function RuleEditor({
  rule,
  today,
  idPrefix,
  recurringOptions,
  spanLabel,
  onChange,
}: RuleEditorProps): React.ReactElement {
  if (rule.type === "recurring") {
    const startLabel =
      rule.startMonthOffset > 0
        ? monthLabel(rule.startMonthOffset, today)
        : "Now";
    return (
      <>
        <RangeField
          id={`${idPrefix}-amount`}
          label="Per month"
          valueLabel={`${signedWhole(rule.amount)} a month`}
          valueText={`${spokenEuros(rule.amount)} a month`}
          min={-5000}
          max={5000}
          step={50}
          value={rule.amount}
          bipolar
          ends={[`${MINUS}5.000 €`, "+5.000 €"]}
          onValueChange={(amount) => onChange({ amount })}
        />
        <RangeField
          id={`${idPrefix}-start`}
          label="Starts"
          valueLabel={startLabel}
          valueText={
            rule.startMonthOffset > 0 ? `Starts in ${startLabel}` : "Starts now"
          }
          min={0}
          max={12}
          step={1}
          value={rule.startMonthOffset}
          ends={["Now", "In 12 months"]}
          onValueChange={(startMonthOffset) => onChange({ startMonthOffset })}
        />
      </>
    );
  }

  if (rule.type === "onetime") {
    const year = rule.targetYear ?? 1;
    return (
      <>
        <OneTimeAmount rule={rule} idPrefix={idPrefix} onChange={onChange} />
        <div className="bk-rule-span">
          <RangeField
            id={`${idPrefix}-year`}
            label="Happens in"
            valueLabel={yearLabel(year, today)}
            valueText={`Year ${year}, ${monthLabel(year * 12, today)}`}
            min={1}
            max={10}
            step={1}
            value={year}
            ends={["Year 1", "Year 10"]}
            onValueChange={(targetYear) => onChange({ targetYear })}
          />
        </div>
      </>
    );
  }

  if (rule.type === "subscription") {
    const sorted = sortRecurringOptions(recurringOptions);
    const helpId = `${idPrefix}-help`;
    return (
      <div className="bk-rule-field bk-rule-span">
        <label className="bk-rule-field-label" htmlFor={`${idPrefix}-payment`}>
          Payment to cancel
        </label>
        {sorted.length > 0 ? (
          <Select
            value={rule.subscriptionName || undefined}
            onValueChange={(name) => {
              const option = sorted.find((o) => o.name === name);
              if (!option) return;
              onChange({
                subscriptionName: option.name,
                name: `Cancel ${option.name}`,
                amount: option.monthlyAmount,
              });
            }}
          >
            <SelectTrigger
              id={`${idPrefix}-payment`}
              className="w-full"
              aria-describedby={helpId}
            >
              <SelectValue placeholder="Choose a payment" />
            </SelectTrigger>
            <SelectContent position="popper">
              {sorted.map((o) => (
                <SelectItem key={o.name} value={o.name}>
                  {o.name}, {formatCurrency(o.monthlyAmount)} a month
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <p id={helpId} className="bk-rule-field-help">
          {sorted.length > 0
            ? `Fixed monthly payments found from ${spanLabel}, largest first.`
            : "No regular payments found yet. Sync more transactions to fill this list."}
        </p>
      </div>
    );
  }

  const rate = (rule.annualRate ?? 0) * 100;
  return (
    <>
      <RangeField
        id={`${idPrefix}-amount`}
        label="Per month"
        valueLabel={wholeEuro(rule.amount)}
        valueText={`${rule.amount} euros a month`}
        min={0}
        max={5000}
        step={50}
        value={rule.amount}
        ends={["0 €", "5.000 €"]}
        onValueChange={(amount) => onChange({ amount })}
      />
      <RangeField
        id={`${idPrefix}-rate`}
        label="Yearly return"
        valueLabel={percentOneDecimal(rate)}
        valueText={`${percentOneDecimal(rate).replace(/ %/, " percent")} a year`}
        min={0}
        max={12}
        step={0.5}
        value={rate}
        ends={["0 %", "12 %"]}
        onValueChange={(pct) => onChange({ annualRate: pct / 100 })}
      />
      <p className="bk-rule-field-help bk-rule-span">
        Moved from your balance into an investment each month. The impact is the
        return it earns.
      </p>
    </>
  );
}
