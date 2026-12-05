"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FormFieldControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  "aria-required": true | undefined;
}

export interface FormFieldProps {
  label: React.ReactNode;
  /** Adds "(optional)" in muted weight 400. Required fields carry no asterisk. */
  optional?: boolean;
  /** Marks the control `aria-required`. */
  required?: boolean;
  /** 12px muted help under the control. */
  help?: React.ReactNode;
  /** 12px negative error under the control; replaces the help text. */
  error?: React.ReactNode;
  /** Id for the control. Defaults to a generated id. */
  id?: string;
  className?: string;
  /** Receives the ids and ARIA props to spread on the control. */
  children: (control: FormFieldControlProps) => React.ReactNode;
}

/**
 * Form field (spec 7.21): label, control, help or error with a 4px gap.
 * The control is a render prop so the label, help and error are wired up
 * with `htmlFor` and `aria-describedby`.
 */
export function FormField({
  label,
  optional,
  required,
  help,
  error,
  id,
  className,
  children,
}: FormFieldProps): React.ReactElement {
  const uid = React.useId();
  const controlId = id ?? `${uid}-control`;
  const helpId = `${controlId}-help`;
  const errorId = `${controlId}-error`;
  const describedBy = error ? errorId : help ? helpId : undefined;

  return (
    <div className={cn("bk-field", className)}>
      <label htmlFor={controlId} className="bk-field-label">
        {label}
        {optional ? <span className="bk-field-opt"> (optional)</span> : null}
      </label>
      {children({
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {error ? (
        <p id={errorId} className="bk-field-error">
          {error}
        </p>
      ) : help ? (
        <p id={helpId} className="bk-field-help">
          {help}
        </p>
      ) : null}
    </div>
  );
}
