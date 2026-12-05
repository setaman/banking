"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* One-form-at-a-time state for an entity panel                        */
/* ------------------------------------------------------------------ */

export const ADD_FORM_ID = "__add__";

interface EntityFormsContextValue {
  /** Id of the row whose form is open (or ADD_FORM_ID), else null. */
  openId: string | null;
  /**
   * Opens the form of `id` and closes any other. Pass the opener (the button
   * that was activated) so focus can return to it on close.
   */
  openForm: (id: string, opener?: HTMLElement | null) => void;
  /** Closes the open form and returns focus to its trigger. */
  closeForm: () => void;
}

const EntityFormsContext = React.createContext<EntityFormsContextValue | null>(
  null
);

/** Entity rows and forms read the panel state through this hook. */
export function useEntityForms(): EntityFormsContextValue {
  const ctx = React.useContext(EntityFormsContext);
  if (!ctx) {
    throw new Error("useEntityForms must be used inside <EntityList>");
  }
  return ctx;
}

function escapeAttr(value: string): string {
  return value.replace(/["\\]/g, "\\$&");
}

/**
 * Holds the single open form of a panel. `EntityList` creates one itself; wrap
 * a larger region in it when a trigger outside the list (a panel head action
 * "+ Add profile") must open the add form.
 */
export function EntityFormsProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [openId, setOpenId] = React.useState<string | null>(null);
  const openerRef = React.useRef<HTMLElement | null>(null);
  const returnToRef = React.useRef<{
    id: string;
    opener: HTMLElement | null;
  } | null>(null);

  const openForm = React.useCallback(
    (id: string, opener?: HTMLElement | null) => {
      openerRef.current =
        opener ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null);
      returnToRef.current = { id, opener: openerRef.current };
      setOpenId(id);
    },
    []
  );

  const closeForm = React.useCallback(() => {
    setOpenId(null);
  }, []);

  // After a form closes, focus goes back to its trigger. A row's own action
  // buttons are hidden while its form is open, so the opener may have been
  // replaced: fall back to the row's `data-entity-trigger` button.
  React.useEffect(() => {
    if (openId !== null) return;
    const pending = returnToRef.current;
    if (!pending) return;
    returnToRef.current = null;
    const opener = pending.opener;
    if (opener && opener.isConnected) {
      opener.focus();
      return;
    }
    const row = document.querySelector(
      `[data-entity-row="${escapeAttr(pending.id)}"]`
    );
    const trigger = row?.querySelector<HTMLElement>("[data-entity-trigger]");
    trigger?.focus();
  }, [openId]);

  const value = React.useMemo(
    () => ({ openId, openForm, closeForm }),
    [openId, openForm, closeForm]
  );
  return (
    <EntityFormsContext.Provider value={value}>
      {children}
    </EntityFormsContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

export interface EntityListProps {
  /** `EntityRow`s. */
  children: React.ReactNode;
  /** Accessible name of the list ("Bank accounts"). */
  "aria-label": string;
  /**
   * The add form, rendered as the last item while the add form is open
   * (`openForm(ADD_FORM_ID)`). Use `EntityForm` for it.
   */
  addForm?: React.ReactNode;
  className?: string;
}

/**
 * The `ul` of an entity panel (spec 7.34). Only one inline form is open per
 * list: opening one closes the other.
 */
export function EntityList({
  children,
  addForm,
  className,
  ...rest
}: EntityListProps): React.ReactElement {
  const existing = React.useContext(EntityFormsContext);
  const list = (
    <EntityListInner addForm={addForm} className={className} {...rest}>
      {children}
    </EntityListInner>
  );
  return existing ? list : <EntityFormsProvider>{list}</EntityFormsProvider>;
}

function EntityListInner({
  children,
  addForm,
  className,
  ...rest
}: EntityListProps): React.ReactElement {
  const { openId } = useEntityForms();
  return (
    <ul className={className} {...rest}>
      {children}
      {addForm && openId === ADD_FORM_ID ? (
        <li className="bk-item bk-item--add" data-entity-row={ADD_FORM_ID}>
          <div className="bk-item-edit">{addForm}</div>
        </li>
      ) : null}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Row                                                                 */
/* ------------------------------------------------------------------ */

export interface EntityRowProps {
  /** Unique within the list. Used by `openForm(id)`. */
  id: string;
  /** 18px icon for the 36px tile. */
  icon: React.ReactNode;
  title: React.ReactNode;
  /** Status badge next to the title (`Badge` with text that names the state). */
  badge?: React.ReactNode;
  /** 13px secondary, commas, no middle dots: "Checking, DE89 •••• •••• 4400". */
  meta?: React.ReactNode;
  /** Closed or inactive: secondary title, tile at 60 %. */
  muted?: boolean;
  /**
   * Side actions at the right: text buttons or a kebab menu. Hidden while this
   * row's form is open. Give the edit trigger a `data-entity-trigger` attribute
   * so focus can return to it when it was replaced.
   */
  actions?: React.ReactNode;
  /** Right-align the actions on narrow panels (a lone kebab). */
  actionsEnd?: boolean;
  /** Inline question text ("DKB stopped returning this account. Has it been closed?"). */
  question?: React.ReactNode;
  /** The question's buttons. Never hide them in a menu. */
  questionActions?: React.ReactNode;
  /** Inline form (`EntityForm`) shown under the row while `openForm(id)` is active. */
  form?: React.ReactNode;
  className?: string;
}

/**
 * Entity row (spec 7.34): tile, title with status, meta, side actions, an
 * optional inline question and an optional inline form.
 */
export function EntityRow({
  id,
  icon,
  title,
  badge,
  meta,
  muted,
  actions,
  actionsEnd,
  question,
  questionActions,
  form,
  className,
}: EntityRowProps): React.ReactElement {
  const { openId } = useEntityForms();
  const editing = openId === id;
  return (
    <li
      className={cn("bk-item", muted && "bk-item--muted", className)}
      data-entity-row={id}
    >
      <div className="bk-item-main">
        <div className="bk-item-tile" aria-hidden="true">
          {icon}
        </div>
        <div className="bk-item-text">
          <div className="bk-item-title">
            {title}
            {badge}
          </div>
          {meta ? <div className="bk-item-meta">{meta}</div> : null}
        </div>
      </div>
      {actions && !editing ? (
        <div className={cn("bk-item-side", actionsEnd && "bk-item-side--end")}>
          {actions}
        </div>
      ) : null}
      {question && !editing ? (
        <div className="bk-item-decision">
          <p>{question}</p>
          {questionActions ? (
            <div className="bk-set-actions">{questionActions}</div>
          ) : null}
        </div>
      ) : null}
      {form && editing ? <div className="bk-item-edit">{form}</div> : null}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Form and footer                                                     */
/* ------------------------------------------------------------------ */

export interface EntityFormProps extends Omit<
  React.ComponentProps<"form">,
  "onSubmit"
> {
  /** Accessible name of the form (required: the form is a landmark). */
  "aria-label": string;
  /** Called on submit with default prevented. Close the form yourself via `closeForm`. */
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
}

/**
 * Labelled inline form. It takes focus when it opens; closing it (through
 * `closeForm` from `useEntityForms`) returns focus to the trigger.
 */
export function EntityForm({
  className,
  onSubmit,
  children,
  ...rest
}: EntityFormProps): React.ReactElement {
  const ref = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <form
      ref={ref}
      tabIndex={-1}
      noValidate
      className={cn("bk-set-form", className)}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(e);
      }}
      {...rest}
    >
      {children}
    </form>
  );
}

export interface EntityFormFooterProps {
  /** Help text at the left (12px muted). */
  help?: React.ReactNode;
  /** Destructive text button, at the far left, apart from Save. */
  destructive?: React.ReactNode;
  /** Cancel (ghost), secondary actions, Save (primary): in this order. */
  children: React.ReactNode;
}

/** Footer of an inline form (spec 7.34). */
export function EntityFormFooter({
  help,
  destructive,
  children,
}: EntityFormFooterProps): React.ReactElement {
  return (
    <div className="bk-form-foot">
      {destructive ? (
        <div className="bk-form-foot-danger">{destructive}</div>
      ) : null}
      {help ? <p className="bk-form-foot-help">{help}</p> : null}
      <div className="bk-set-actions">{children}</div>
    </div>
  );
}

/** Ghost "Cancel" that closes the open form. */
export function EntityCancelButton({
  children = "Cancel",
}: {
  children?: React.ReactNode;
}): React.ReactElement {
  const { closeForm } = useEntityForms();
  return (
    <Button type="button" variant="ghost" size="sm" onClick={closeForm}>
      {children}
    </Button>
  );
}
