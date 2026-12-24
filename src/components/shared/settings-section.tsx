"use client";

import * as React from "react";
import { Lock } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface SettingsSectionProps {
  /** Section title (subhead). Names the `section` landmark. */
  title: React.ReactNode;
  /** One or two sentences, 13px secondary, max 560px. */
  description?: React.ReactNode;
  /** Anchor id, for links such as `/settings#preferences`. */
  id?: string;
  /** One or more `SettingsPanel`s. */
  children: React.ReactNode;
  className?: string;
}

/**
 * Settings section (spec 7.33): intro and panel(s). From 1280px the intro sits
 * in a 240px column beside the panel; below, it stacks above it.
 */
export function SettingsSection({
  title,
  description,
  id,
  children,
  className,
}: SettingsSectionProps): React.ReactElement {
  const uid = React.useId();
  const titleId = `${id ?? uid}-title`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={cn("bk-set-section scroll-mt-6", className)}
    >
      <div className="bk-set-intro">
        <h2 id={titleId} className="bk-set-intro-title">
          {title}
        </h2>
        {description ? (
          <p className="bk-set-intro-desc">{description}</p>
        ) : null}
      </div>
      <div className="bk-set-stack">{children}</div>
    </section>
  );
}

export interface SettingsPanelProps {
  /** Optional panel head: card title at the left. */
  title?: React.ReactNode;
  /** Optional panel head action at the right (one small button, "+ Add profile"). */
  action?: React.ReactNode;
  /** Rows, entity lists and a `SettingsNote`. */
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
}

/** Settings panel (spec 7.33): a card with padding 0 whose rows carry their own padding. */
export function SettingsPanel({
  title,
  action,
  children,
  className,
  ...rest
}: SettingsPanelProps): React.ReactElement {
  return (
    <Card className={cn("bk-set-panel", className)} {...rest}>
      {title || action ? (
        <div className="bk-set-head">
          {title ? <h3 className="bk-set-head-title">{title}</h3> : null}
          {action}
        </div>
      ) : null}
      {children}
    </Card>
  );
}

export interface SettingsRowControlProps {
  /** Id of the row label: pass as `aria-labelledby` on the control. */
  "aria-labelledby": string;
  /** Id of the description, when the row has one. */
  "aria-describedby": string | undefined;
  /** Label id, for controls that need it separately. */
  labelId: string;
}

export interface SettingsRowProps {
  /** Label, 14px 500. */
  label: React.ReactNode;
  /** 13px secondary text. Put the reason here when the control is disabled. */
  description?: React.ReactNode;
  /** Appends "(optional)" to the label. */
  optional?: boolean;
  /** Stack variant: the control takes the full width under the text. */
  stack?: boolean;
  /** Use a real `<label for>` when the control is a native input. */
  htmlFor?: string;
  /**
   * The control (switch, segmented control, button). A function receives the
   * ids to label and describe the control by.
   */
  children?:
    | React.ReactNode
    | ((props: SettingsRowControlProps) => React.ReactNode);
  className?: string;
  id?: string;
}

/**
 * Settings row (spec 7.33): text at the left, control at the right. With
 * `stack` the control sits under the text at full width.
 */
export function SettingsRow({
  label,
  description,
  optional,
  stack,
  htmlFor,
  children,
  className,
  id,
}: SettingsRowProps): React.ReactElement {
  const uid = React.useId();
  const labelId = `${uid}-label`;
  const descId = description ? `${uid}-desc` : undefined;
  const labelContent = (
    <>
      {label}
      {optional ? <span className="bk-set-label-opt"> (optional)</span> : null}
    </>
  );
  const control =
    typeof children === "function"
      ? children({
          "aria-labelledby": labelId,
          "aria-describedby": descId,
          labelId,
        })
      : children;

  return (
    <div
      id={id}
      className={cn("bk-set-row", stack && "bk-set-row--stack", className)}
    >
      <div className="bk-set-row-text">
        {htmlFor ? (
          <label id={labelId} htmlFor={htmlFor} className="bk-set-label">
            {labelContent}
          </label>
        ) : (
          <span id={labelId} className="bk-set-label">
            {labelContent}
          </span>
        )}
        {description ? (
          <p id={descId} className="bk-set-desc">
            {description}
          </p>
        ) : null}
      </div>
      {control == null || control === false ? null : stack ? (
        control
      ) : (
        <div className="bk-set-control">{control}</div>
      )}
    </div>
  );
}

/** Footer note of a panel (spec 7.33): 12px muted with a lock icon. At most one per panel. */
export function SettingsNote({
  children,
  icon,
  className,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}): React.ReactElement {
  return (
    <p className={cn("bk-set-note", className)}>
      {icon ?? <Lock aria-hidden="true" />}
      <span>{children}</span>
    </p>
  );
}
