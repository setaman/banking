"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormField } from "@/components/shared/form-field";
import {
  MenuButton,
  type MenuAction,
  type MenuOption,
} from "@/components/shared/menu-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const DEFAULT_SCENARIO_ID = "default";
const MAX_NAME_LENGTH = 40;

export interface ScenarioMenuItem {
  readonly id: string;
  readonly name: string;
}

export interface ScenarioMenuProps {
  scenarios: readonly ScenarioMenuItem[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Save the active scenario's rules under a new name (and switch to it). */
  onSaveAsNew: (name: string) => void;
  onRename: (id: string, name: string) => void;
  /** Delete the scenario (not offered for Default). */
  onDelete: (id: string) => void;
}

type DialogKind = "save" | "rename" | "delete" | null;

interface NameDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  initialName: string;
  /** Names already taken (lower case), the one being renamed excluded. */
  takenNames: ReadonlySet<string>;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}

/** Dialog with one name field for Save as new and Rename. */
function NameDialog({
  open,
  title,
  confirmLabel,
  initialName,
  takenNames,
  onOpenChange,
  onSubmit,
  returnFocusRef,
}: NameDialogProps): React.ReactElement {
  const [name, setName] = React.useState(initialName);
  const [touched, setTouched] = React.useState(false);
  const [prevOpen, setPrevOpen] = React.useState(open);

  // Start from the proposed name each time the dialog opens.
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setName(initialName);
      setTouched(false);
    }
  }

  const trimmed = name.trim();
  const error =
    trimmed === ""
      ? "Enter a name"
      : takenNames.has(trimmed.toLowerCase())
        ? "A scenario with this name exists. Pick another."
        : undefined;

  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    onSubmit(trimmed);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={(e) => {
          const target = returnFocusRef.current;
          if (target) {
            e.preventDefault();
            target.focus();
          }
        }}
      >
        <form onSubmit={submit} className="bk-scenario-form" noValidate>
          <DialogHeader className="text-left">
            <DialogTitle className="bk-dialog-title">{title}</DialogTitle>
          </DialogHeader>
          <FormField label="Name" error={touched ? error : undefined}>
            {(control) => (
              <Input
                {...control}
                value={name}
                maxLength={MAX_NAME_LENGTH}
                autoComplete="off"
                onChange={(e) => setName(e.target.value)}
              />
            )}
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">{confirmLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Scenario menu (spec 9.4): a menu button "Scenario <name>" listing the
 * scenarios as radio items, then Save as new scenario, Rename and (not for
 * Default) Delete scenario. Save and Rename open a name dialog; Delete opens
 * a confirm dialog with a destructive button. Focus returns to the button.
 */
export function ScenarioMenu({
  scenarios,
  activeId,
  onSelect,
  onSaveAsNew,
  onRename,
  onDelete,
}: ScenarioMenuProps): React.ReactElement {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = React.useState<DialogKind>(null);

  const active = scenarios.find((s) => s.id === activeId);
  const activeName = active?.name ?? "Default";

  const options: MenuOption[] = scenarios.map((s) => ({
    value: s.id,
    label: s.name,
  }));

  const actions: MenuAction[] = [
    {
      key: "save",
      label: "Save as new scenario",
      icon: <Plus aria-hidden="true" />,
      onSelect: () => setDialog("save"),
    },
    {
      key: "rename",
      label: "Rename",
      icon: <Pencil aria-hidden="true" />,
      onSelect: () => setDialog("rename"),
    },
  ];
  if (activeId !== DEFAULT_SCENARIO_ID) {
    actions.push({
      key: "delete",
      label: "Delete scenario",
      icon: <Trash2 aria-hidden="true" />,
      destructive: true,
      onSelect: () => setDialog("delete"),
    });
  }

  const takenNames = (excludeId: string | null): Set<string> =>
    new Set(
      scenarios
        .filter((s) => s.id !== excludeId)
        .map((s) => s.name.trim().toLowerCase())
    );

  const close = (open: boolean): void => {
    if (!open) setDialog(null);
  };

  return (
    <>
      <MenuButton
        ref={triggerRef}
        label="Scenario"
        options={options}
        value={activeId}
        onValueChange={onSelect}
        actions={actions}
        caption="Scenarios"
        menuLabel="Scenarios"
      />
      <NameDialog
        open={dialog === "save"}
        title="Save as new scenario"
        confirmLabel="Save"
        initialName={`${activeName} copy`}
        takenNames={takenNames(null)}
        onOpenChange={close}
        onSubmit={onSaveAsNew}
        returnFocusRef={triggerRef}
      />
      <NameDialog
        open={dialog === "rename"}
        title="Rename scenario"
        confirmLabel="Rename"
        initialName={activeName}
        takenNames={takenNames(activeId)}
        onOpenChange={close}
        onSubmit={(name) => onRename(activeId, name)}
        returnFocusRef={triggerRef}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={close}
        title={`Delete scenario ${activeName}?`}
        description="Its what-ifs are removed from this device. Your real data does not change."
        confirmLabel="Delete scenario"
        tone="danger"
        returnFocusRef={triggerRef}
        onConfirm={() => onDelete(activeId)}
      />
    </>
  );
}
