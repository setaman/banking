"use client";

import * as React from "react";
import { Check, ChevronsUpDown, RefreshCw, TriangleAlert } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { LoadingRing } from "@/components/shared/loading-ring";
import { PROVIDER_LABELS } from "@/components/settings/ai-provider-constants";
import { cn } from "@/lib/utils";
import { listAvailableModels } from "@/actions/ai.actions";
import { FALLBACK_MODELS } from "@/lib/ai/model-catalog";
import type { AiProvider } from "@/config/ai";

// ---------------------------------------------------------------------------
// Model picker combobox
//
// The visible field is always a free-text `Input` — the typed value is what
// gets saved, no matter what. The popover (Command list) is purely a
// convenience for picking from the provider's own model list (or, on
// failure, a static suggestion list) without having to know exact model ids
// by heart. Selecting an item just writes into the same `Input`.
// ---------------------------------------------------------------------------

interface AiModelComboboxProps {
  id?: string;
  provider: AiProvider;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** An already-saved profile id — lets the picker use the stored key when the draft key field is blank. */
  profileId?: string;
  /** Live draft API key typed in the form, if any (takes precedence over `profileId`'s stored key). */
  draftApiKey?: string;
  draftBaseUrl?: string;
  placeholder?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-required"?: boolean;
}

export function AiModelCombobox({
  id,
  provider,
  value,
  onChange,
  onBlur,
  profileId,
  draftApiKey,
  draftBaseUrl,
  placeholder,
  disabled,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  "aria-required": ariaRequired,
}: AiModelComboboxProps): React.JSX.Element {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [models, setModels] = React.useState<string[]>([]);
  const [fallbackNote, setFallbackNote] = React.useState<string | null>(null);
  const hasFetchedRef = React.useRef(false);

  // A saved profile's stored key can only be used if the draft key field is
  // blank (a non-empty draft key always means "use this instead").
  const useSavedProfile = Boolean(profileId) && !draftApiKey?.trim();

  const runFetch = React.useCallback(async (): Promise<void> => {
    setLoading(true);
    setFallbackNote(null);
    try {
      const result = useSavedProfile
        ? await listAvailableModels({ profileId: profileId as string })
        : await listAvailableModels({
            draft: {
              provider,
              apiKey: draftApiKey?.trim() || undefined,
              baseUrl: draftBaseUrl?.trim() || undefined,
            },
          });

      if (result.success) {
        setModels(result.models);
      } else {
        setModels(result.fallback);
        setFallbackNote(
          `Couldn't load models from ${PROVIDER_LABELS[provider]}. Showing suggestions; you can also type any model name.`
        );
      }
    } catch {
      setModels([...FALLBACK_MODELS[provider]]);
      setFallbackNote(
        `Couldn't load models from ${PROVIDER_LABELS[provider]}. Showing suggestions; you can also type any model name.`
      );
    } finally {
      setLoading(false);
      hasFetchedRef.current = true;
    }
  }, [useSavedProfile, profileId, provider, draftApiKey, draftBaseUrl]);

  // Model list is provider-specific — drop any cached list when the
  // provider changes so re-opening the popover fetches fresh results.
  React.useEffect(() => {
    hasFetchedRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    setModels([]);
    setFallbackNote(null);
  }, [provider]);

  const handleOpenChange = (next: boolean): void => {
    setOpen(next);
    if (next && !hasFetchedRef.current) {
      void runFetch();
    }
  };

  const handleRefresh = (): void => {
    void runFetch();
  };

  const listId = React.useId();
  const providerLabel = PROVIDER_LABELS[provider];

  return (
    <div className="bk-combo">
      <Input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-describedby={ariaDescribedBy}
        aria-required={ariaRequired}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        aria-invalid={ariaInvalid}
      />
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            className="bk-combo-btn"
            aria-label={`Browse ${providerLabel} models`}
            aria-haspopup="listbox"
          >
            <ChevronsUpDown aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="bk-picker" align="end">
          <Command>
            <div className="bk-picker-search">
              <CommandInput
                placeholder="Search models"
                aria-label="Search models"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleRefresh}
                disabled={loading}
                aria-label="Reload model list"
              >
                <RefreshCw aria-hidden="true" />
              </Button>
            </div>
            <CommandList id={listId} aria-label={`${providerLabel} models`}>
              {loading ? (
                <div className="bk-picker-status" role="status">
                  <LoadingRing />
                  Loading models
                </div>
              ) : (
                <>
                  <CommandEmpty className="bk-picker-status">
                    No matching model. Type the name in the field.
                  </CommandEmpty>
                  <CommandGroup>
                    {models.map((m) => (
                      <CommandItem
                        key={m}
                        value={m}
                        data-chosen={m === value ? "true" : undefined}
                        onSelect={() => {
                          onChange(m);
                          setOpen(false);
                        }}
                      >
                        <Check
                          aria-hidden="true"
                          className={cn(m !== value && "invisible")}
                        />
                        {m}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
            {fallbackNote && !loading && (
              <div className="bk-picker-note" role="status">
                <TriangleAlert aria-hidden="true" />
                <span>{fallbackNote}</span>
              </div>
            )}
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
