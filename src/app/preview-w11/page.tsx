"use client";

import * as React from "react";
import { Banknote, Landmark, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { AmountField } from "@/components/shared/amount-field";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  ADD_FORM_ID,
  EntityCancelButton,
  EntityForm,
  EntityFormFooter,
  EntityFormsProvider,
  EntityList,
  EntityRow,
  useEntityForms,
} from "@/components/shared/entity-row";
import { FormField } from "@/components/shared/form-field";
import { MenuButton } from "@/components/shared/menu-button";
import { SegmentedControl } from "@/components/shared/segmented-control";
import {
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsSection,
} from "@/components/shared/settings-section";
import { Input } from "@/components/ui/input";

function Entities(): React.ReactElement {
  const { openForm, closeForm, openId } = useEntityForms();
  return (
    <SettingsPanel
      title="Accounts"
      action={
        <Button
          size="sm"
          variant="secondary"
          id="add-btn"
          onClick={(e) => openForm(ADD_FORM_ID, e.currentTarget)}
        >
          + Add profile
        </Button>
      }
    >
      <EntityList
        aria-label="Bank accounts"
        addForm={
          <EntityForm aria-label="Add account" onSubmit={closeForm}>
            <div className="bk-field-grid">
              <FormField label="Name">
                {(c) => <Input {...c} />}
              </FormField>
              <FormField label="IBAN" optional>
                {(c) => <Input {...c} />}
              </FormField>
            </div>
            <EntityFormFooter help="Stored on this computer.">
              <EntityCancelButton />
              <Button size="sm" type="submit">Save</Button>
            </EntityFormFooter>
          </EntityForm>
        }
      >
        <EntityRow
          id="a1"
          icon={<Landmark />}
          title="Girokonto"
          meta="Checking, DE89 •••• •••• 3000"
          actions={
            <Button
              size="sm"
              variant="secondary"
              data-entity-trigger
              onClick={(e) => openForm("a1", e.currentTarget)}
            >
              <Pencil /> Edit
            </Button>
          }
          form={
            <EntityForm aria-label="Edit Girokonto" onSubmit={closeForm}>
              <FormField label="Name">
                {(c) => <Input {...c} defaultValue="Girokonto" />}
              </FormField>
              <EntityFormFooter
                destructive={
                  <Button size="sm" variant="danger-text" type="button">
                    Remove
                  </Button>
                }
              >
                <EntityCancelButton />
                <Button size="sm" type="submit">Save</Button>
              </EntityFormFooter>
            </EntityForm>
          }
        />
        <EntityRow
          id="a2"
          icon={<Banknote />}
          title="Visa Kreditkarte"
          badge={<span className="text-xs">Not seen since 12 Nov 2026</span>}
          meta="Credit, DE12 •••• •••• 7781"
          question="DKB stopped returning this account. Has it been closed?"
          questionActions={
            <>
              <Button size="sm" variant="secondary">Mark as closed</Button>
              <Button size="sm" variant="ghost">Keep active</Button>
            </>
          }
        />
        <EntityRow
          id="a3"
          muted
          icon={<Landmark />}
          title="Altes Sparkonto"
          meta="Savings, DE55 •••• •••• 2210, closed 3 Mar 2026"
          actions={<Button size="sm" variant="secondary" data-entity-trigger onClick={(e) => openForm("a3", e.currentTarget)}>Reactivate</Button>}
          form={
            <EntityForm aria-label="Edit Altes Sparkonto" onSubmit={closeForm}>
              <p>Form a3</p>
              <EntityFormFooter><EntityCancelButton /></EntityFormFooter>
            </EntityForm>
          }
        />
      </EntityList>
      <p id="open-id" className="sr-only">{openId ?? "none"}</p>
    </SettingsPanel>
  );
}

export default function PreviewW11(): React.ReactElement {
  const [amount, setAmount] = React.useState<number | null>(null);
  const [dir, setDir] = React.useState("out");
  const [scenario, setScenario] = React.useState("default");
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [theme, setTheme] = React.useState("system");
  const [log, setLog] = React.useState("");
  const menuRef = React.useRef<HTMLButtonElement>(null);

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-8 p-6">
      <div className="flex flex-wrap items-start gap-6">
        <div className="w-60">
          <FormField label="Amount">
            {(c) => (
              <AmountField
                {...c}
                value={amount}
                onValueChange={setAmount}
              />
            )}
          </FormField>
          <p id="amount-out" className="text-sm">
            value: {amount === null ? "null" : String(amount)}
          </p>
        </div>
        <SegmentedControl
          aria-label="Direction"
          value={dir}
          onValueChange={setDir}
          options={[
            { value: "out", label: "Money out" },
            { value: "in", label: "Money in" },
            { value: "x", label: "Other" },
          ]}
        />
        <MenuButton
          ref={menuRef}
          label="Scenario"
          caption="Scenarios"
          value={scenario}
          onValueChange={setScenario}
          options={[
            { value: "default", label: "Default" },
            { value: "car", label: "Car and ETF plan", description: "3 what-ifs" },
          ]}
          actions={[
            { key: "save", label: "Save as new scenario", onSelect: () => setLog("save") },
            { key: "del", label: "Delete scenario", destructive: true, onSelect: () => setConfirmOpen(true) },
          ]}
        />
        <span id="log">{log}</span>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete scenario Car and ETF plan?"
        description="Its three what-ifs are removed. Your transactions are not touched."
        confirmLabel="Delete scenario"
        tone="danger"
        returnFocusRef={menuRef}
        onConfirm={() => setLog("deleted")}
      />
      <EntityFormsProvider>
        <SettingsSection
          id="preferences"
          title="Preferences"
          description="How the app looks and behaves. Stored on this computer."
        >
          <SettingsPanel>
            <SettingsRow label="Theme" description="Follows your system by default.">
              {(p) => (
                <SegmentedControl
                  aria-labelledby={p["aria-labelledby"]}
                  aria-describedby={p["aria-describedby"]}
                  value={theme}
                  onValueChange={setTheme}
                  options={[
                    { value: "system", label: "System" },
                    { value: "light", label: "Light" },
                    { value: "dark", label: "Dark" },
                  ]}
                />
              )}
            </SettingsRow>
            <SettingsRow label="Demo mode" description="Shows sample data.">
              {(p) => <Switch aria-labelledby={p["aria-labelledby"]} aria-describedby={p["aria-describedby"]} />}
            </SettingsRow>
            <SettingsRow stack label="Notes" description="Stacked control under the text.">
              <textarea className="border-border w-full rounded-sm border p-2" rows={2} />
            </SettingsRow>
            <SettingsNote>Your data never leaves this computer.</SettingsNote>
          </SettingsPanel>
        </SettingsSection>
        <SettingsSection title="Accounts" description="Accounts found at your bank. Closing one hides it from your total balance.">
          <Entities />
        </SettingsSection>
      </EntityFormsProvider>
    </div>
  );
}
