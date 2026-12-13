"use client";

import * as React from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Trash2, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Callout } from "@/components/shared/callout";
import { Disclosure } from "@/components/shared/disclosure";
import {
  EntityCancelButton,
  EntityForm,
  EntityFormFooter,
  useEntityForms,
} from "@/components/shared/entity-row";
import { FormField } from "@/components/shared/form-field";
import { LoadingRing } from "@/components/shared/loading-ring";
import { ClaudeCodeStatus } from "@/components/settings/claude-code-status";
import { AiModelCombobox } from "@/components/settings/ai-model-combobox";
import {
  MODEL_PLACEHOLDER,
  OLLAMA_DEFAULT_BASE_URL,
  PROVIDER_OPTIONS,
  describeSavedKey,
  previewProfileName,
} from "@/components/settings/ai-provider-constants";
import {
  saveAiProfile,
  testAiConnection,
  type AiProfileStatus,
  type SaveAiProfileInput,
} from "@/actions/ai.actions";
import type { AiProvider } from "@/config/ai";

// ---------------------------------------------------------------------------
// Inline add/edit profile form (spec 7.34), opened by `AiProviderCard` inside
// its entity list. Save persists the profile and closes the form, which hands
// focus back to the trigger. "Test connection" checks the saved profile, so it
// is offered when editing; a new profile is tested from its row after saving.
// ---------------------------------------------------------------------------

interface AiProfileFormProps {
  /** Present when editing; absent for a new profile. */
  initialProfile?: AiProfileStatus;
  /** Called after every successful save: the parent refreshes its list. */
  onSaved: (profile: AiProfileStatus, activeProfileId: string) => void;
  /** Edit only: asks the parent to confirm deleting this profile. */
  onDelete?: () => void;
  /** Edit only: the last remaining profile cannot be deleted. */
  deleteDisabled?: boolean;
}

export function AiProfileForm({
  initialProfile,
  onSaved,
  onDelete,
  deleteDisabled = false,
}: AiProfileFormProps): React.JSX.Element {
  const { closeForm } = useEntityForms();
  const isEdit = Boolean(initialProfile);

  const [name, setName] = React.useState(initialProfile?.name ?? "");
  const [provider, setProvider] = React.useState<AiProvider>(
    initialProfile?.provider ?? "openai"
  );
  const [model, setModel] = React.useState(initialProfile?.model ?? "");
  const [apiKey, setApiKey] = React.useState("");
  const [apiKeyVisible, setApiKeyVisible] = React.useState(false);
  const [baseUrl, setBaseUrl] = React.useState(initialProfile?.baseUrl ?? "");
  const [executablePath, setExecutablePath] = React.useState(
    initialProfile?.executablePath ?? ""
  );
  const [touched, setTouched] = React.useState(false);
  const [keyPreview, setKeyPreview] = React.useState<string | undefined>(
    initialProfile?.keyPreview
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [isTesting, setIsTesting] = React.useState(false);
  const busy = isSaving || isTesting;

  // The provider the saved profile belongs to: its stored key and base URL do
  // not carry over to another provider, only back to this one.
  const initialProviderRef = React.useRef(initialProfile?.provider);

  const isOllama = provider === "ollama";
  const supportsBaseUrl = isOllama || provider === "openai";
  const modelEmpty = model.trim() === "";
  const apiKeyEmpty = apiKey.trim() === "";
  const hasStoredKey = Boolean(keyPreview);
  const isClaudeCode = provider === "claude-code";
  const keyRequired = !isOllama && !isClaudeCode && !hasStoredKey;
  const showModelError = touched && modelEmpty;
  const showKeyError = touched && keyRequired && apiKeyEmpty;
  const canSave = !modelEmpty && !(keyRequired && apiKeyEmpty);
  const savedKeyText = describeSavedKey(keyPreview);

  const dirty =
    isEdit &&
    (name.trim() !== (initialProfile?.name ?? "") ||
      provider !== initialProfile?.provider ||
      model.trim() !== (initialProfile?.model ?? "") ||
      baseUrl.trim() !== (initialProfile?.baseUrl ?? "") ||
      executablePath.trim() !== (initialProfile?.executablePath ?? "") ||
      !apiKeyEmpty);

  const handleProviderChange = (value: string): void => {
    const next = value as AiProvider;
    if (next === provider) return;
    const returning = next === initialProviderRef.current;
    setProvider(next);
    setKeyPreview(returning ? initialProfile?.keyPreview : undefined);
    setApiKey("");
    setApiKeyVisible(false);
    setBaseUrl(returning ? (initialProfile?.baseUrl ?? "") : "");
    setExecutablePath(returning ? (initialProfile?.executablePath ?? "") : "");
  };

  const handleSave = async (): Promise<void> => {
    setTouched(true);
    if (!canSave || busy) return;

    setIsSaving(true);
    try {
      const input: SaveAiProfileInput = {
        id: initialProfile?.id,
        name: name.trim() ? name.trim() : undefined,
        provider,
        model: model.trim(),
        apiKey: apiKey.trim() ? apiKey.trim() : undefined,
        // Blank means "clear" for providers whose field is shown; omitted for
        // the others so a stored value is left alone.
        baseUrl: supportsBaseUrl ? baseUrl.trim() : undefined,
        // Blank clears a stored path; omitted for other providers.
        executablePath: isClaudeCode ? executablePath.trim() : undefined,
      };

      const result = await saveAiProfile(input);
      if (result.success) {
        toast.success(isEdit ? "Profile updated" : "Profile created", {
          description: result.profile.name,
        });
        onSaved(result.profile, result.activeProfileId);
        closeForm();
      } else {
        toast.error("Save failed", { description: result.error });
      }
    } catch (err) {
      toast.error("Save failed", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async (): Promise<void> => {
    if (!initialProfile || busy) return;
    setIsTesting(true);
    try {
      const result = await testAiConnection(initialProfile.id);
      if (result.success) {
        toast.success("Connection verified", {
          description: `Responded in ${result.latencyMs}ms.`,
        });
      } else {
        toast.error("Connection test failed", { description: result.error });
      }
    } catch (err) {
      toast.error("Test failed", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const deleteButton =
    isEdit && onDelete ? (
      <Tooltip open={deleteDisabled ? undefined : false}>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="danger-text"
            size="sm"
            aria-disabled={deleteDisabled || undefined}
            disabled={busy}
            onClick={() => {
              if (!deleteDisabled) onDelete();
            }}
          >
            <Trash2 aria-hidden="true" />
            Delete profile
          </Button>
        </TooltipTrigger>
        <TooltipContent>At least one AI profile is required.</TooltipContent>
      </Tooltip>
    ) : undefined;

  const formLabel = initialProfile
    ? `Edit ${initialProfile.name}`
    : "New AI profile";

  return (
    <EntityForm aria-label={formLabel} onSubmit={() => void handleSave()}>
      {!isEdit ? <h4 className="bk-set-form-title">New profile</h4> : null}

      <div className="bk-field-grid">
        <FormField label="Provider">
          {(control) => (
            <Select value={provider} onValueChange={handleProviderChange}>
              <SelectTrigger id={control.id} className="w-full">
                <SelectValue placeholder="Select a provider" />
              </SelectTrigger>
              <SelectContent>
                {PROVIDER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          label="Model"
          required
          help="Type a model name or pick one from the list."
          error={showModelError ? "Enter a model name." : undefined}
        >
          {(control) => (
            <AiModelCombobox
              {...control}
              provider={provider}
              value={model}
              onChange={setModel}
              onBlur={() => setTouched(true)}
              profileId={
                provider === initialProfile?.provider
                  ? initialProfile.id
                  : undefined
              }
              draftApiKey={apiKey}
              draftBaseUrl={baseUrl}
              placeholder={MODEL_PLACEHOLDER[provider]}
            />
          )}
        </FormField>

        {isOllama ? (
          <FormField
            label="Base URL"
            optional
            help={`Uses ${OLLAMA_DEFAULT_BASE_URL} when left blank.`}
          >
            {(control) => (
              <Input
                {...control}
                placeholder={OLLAMA_DEFAULT_BASE_URL}
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            )}
          </FormField>
        ) : isClaudeCode ? null : (
          <FormField
            label="API key"
            required={keyRequired}
            help={
              hasStoredKey
                ? `Write-only. Leave blank to keep the saved key (${savedKeyText}).`
                : "Write-only: never shown again once saved."
            }
            error={
              showKeyError
                ? `Enter an API key for ${providerName(provider)}.`
                : undefined
            }
          >
            {(control) => (
              <div className="bk-input-wrap">
                <Input
                  {...control}
                  type={apiKeyVisible ? "text" : "password"}
                  placeholder={
                    hasStoredKey ? "Enter a new key to replace it" : "sk-…"
                  }
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  onBlur={() => setTouched(true)}
                  autoComplete="off"
                  spellCheck={false}
                  data-1p-ignore
                  data-lpignore="true"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={apiKeyVisible ? "Hide API key" : "Show API key"}
                  aria-pressed={apiKeyVisible}
                  onClick={() => setApiKeyVisible((v) => !v)}
                >
                  {apiKeyVisible ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </Button>
              </div>
            )}
          </FormField>
        )}

        <FormField
          label="Name"
          optional
          help="Left blank, the name is made from provider and model."
        >
          {(control) => (
            <Input
              {...control}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={previewProfileName(provider, model)}
              autoComplete="off"
              spellCheck={false}
            />
          )}
        </FormField>
      </div>

      {provider === "openai" ? (
        <Disclosure
          key={`endpoint-${initialProfile?.id ?? "new"}`}
          summary="Use a custom endpoint (Groq, OpenRouter and others)"
          open={Boolean(initialProfile?.baseUrl) || undefined}
        >
          <FormField
            label="Base URL"
            optional
            help="Leave blank to use OpenAI directly. For a compatible provider, use its API root, for example https://api.groq.com/openai/v1."
          >
            {(control) => (
              <Input
                {...control}
                placeholder="https://api.openai.com/v1"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            )}
          </FormField>
        </Disclosure>
      ) : null}

      {isOllama ? (
        <Callout
          tone="info"
          title="Runs on this computer"
          description="Nothing leaves this computer while the URL points at your own machine."
        />
      ) : null}

      {isClaudeCode ? (
        <>
          <Callout
            tone="info"
            title="Runs on this computer"
            description="Uses your Claude subscription through the `claude` program. Each question sends Anthropic the assistant's system instructions (including the date range of your transactions), the earlier messages of this chat, your question and the results of the lookups it runs on your data. This happens under your own subscription and its usage limits. This uses an unofficial community connector, not endorsed by Anthropic."
          />
          <ClaudeCodeStatus
            key={executablePath.trim()}
            executablePath={executablePath}
          />
          <Disclosure
            key={`path-${initialProfile?.id ?? "new"}`}
            summary="Advanced"
            open={Boolean(initialProfile?.executablePath) || undefined}
          >
            <FormField
              label="Path to claude"
              optional
              help="Leave blank to use the claude program found on this computer."
            >
              {(control) => (
                <Input
                  {...control}
                  placeholder="/usr/local/bin/claude"
                  value={executablePath}
                  onChange={(e) => setExecutablePath(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              )}
            </FormField>
          </Disclosure>
        </>
      ) : null}

      <EntityFormFooter
        destructive={deleteButton}
        help={
          !isEdit
            ? "Save the profile to test its connection."
            : dirty
              ? "Test connection checks the saved profile. Save your changes first."
              : undefined
        }
      >
        <EntityCancelButton />
        {isEdit ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleTest()}
            disabled={busy}
          >
            {isTesting ? <LoadingRing /> : <Zap aria-hidden="true" />}
            {isTesting ? "Testing" : "Test connection"}
          </Button>
        ) : null}
        <Button type="submit" size="sm" disabled={busy}>
          {isSaving ? <LoadingRing /> : null}
          {isSaving ? "Saving" : isEdit ? "Save changes" : "Save profile"}
        </Button>
      </EntityFormFooter>
    </EntityForm>
  );
}

function providerName(provider: AiProvider): string {
  return PROVIDER_OPTIONS.find((o) => o.value === provider)?.label ?? provider;
}
