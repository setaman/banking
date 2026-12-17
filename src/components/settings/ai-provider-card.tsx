"use client";

import * as React from "react";
import { toast } from "sonner";
import { Bot, Check, Pencil, Plus, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ADD_FORM_ID,
  EntityFormsProvider,
  EntityList,
  EntityRow,
  useEntityForms,
} from "@/components/shared/entity-row";
import { LoadingRing } from "@/components/shared/loading-ring";
import {
  SettingsNote,
  SettingsPanel,
} from "@/components/shared/settings-section";
import { AiProfileForm } from "@/components/settings/ai-profile-form";
import {
  PROVIDER_ICONS,
  PROVIDER_LABELS,
  describeSavedKey,
} from "@/components/settings/ai-provider-constants";
import {
  deleteAiProfile,
  getAiProfilesStatus,
  setActiveAiProfile,
  testAiConnection,
  type AiProfileStatus,
} from "@/actions/ai.actions";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** "http://localhost:11434/" -> "localhost:11434". */
function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

/** Meta line: "Anthropic, claude-sonnet-4-5, key ends in …x7Qa". No full key. */
function profileMeta(profile: AiProfileStatus): React.ReactNode {
  const parts: React.ReactNode[] = [
    PROVIDER_LABELS[profile.provider],
    profile.model,
  ];
  const key = describeSavedKey(profile.keyPreview);
  if (key) parts.push(<span className="whitespace-nowrap">{key}</span>);
  else if (profile.baseUrl) parts.push(shortUrl(profile.baseUrl));
  else if (profile.provider === "claude-code") parts.push("subscription login");
  return parts.map((part, i) => (
    <React.Fragment key={i}>
      {i > 0 ? ", " : null}
      {part}
    </React.Fragment>
  ));
}

// ---------------------------------------------------------------------------
// Panel body (inside the forms provider so head and rows share the state)
// ---------------------------------------------------------------------------

interface PanelProps {
  profiles: AiProfileStatus[];
  loading: boolean;
  switchingId: string | null;
  testingId: string | null;
  onSetActive: (profile: AiProfileStatus) => void;
  onTest: (profile: AiProfileStatus) => void;
  onSaved: () => void;
  onDelete: (profile: AiProfileStatus) => void;
}

function ProfilesPanel({
  profiles,
  loading,
  switchingId,
  testingId,
  onSetActive,
  onTest,
  onSaved,
  onDelete,
}: PanelProps): React.JSX.Element {
  const { openId, openForm } = useEntityForms();
  const adding = openId === ADD_FORM_ID;
  const isLast = profiles.length <= 1;

  if (loading) {
    return (
      <SettingsPanel>
        <div className="bk-empty-panel" role="status">
          <LoadingRing />
          <p className="bk-empty-panel-desc">Loading profiles</p>
        </div>
      </SettingsPanel>
    );
  }

  const addForm = <AiProfileForm key="add" onSaved={onSaved} />;

  if (profiles.length === 0 && !adding) {
    return (
      <SettingsPanel>
        <EmptyState
          level="panel"
          icon={Bot}
          title="No AI provider yet"
          description="Add a profile to turn on the assistant. Use your own API key, or a model running on this computer with Ollama."
          action={
            <Button
              type="button"
              size="sm"
              data-ai-add
              onClick={(e) => openForm(ADD_FORM_ID, e.currentTarget)}
            >
              <Plus aria-hidden="true" />
              Add profile
            </Button>
          }
        />
      </SettingsPanel>
    );
  }

  return (
    <SettingsPanel
      title="Profiles"
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-expanded={adding}
          data-ai-add
          onClick={(e) => openForm(ADD_FORM_ID, e.currentTarget)}
        >
          <Plus aria-hidden="true" />
          Add profile
        </Button>
      }
    >
      <EntityList aria-label="AI profiles" addForm={addForm}>
        {profiles.map((profile) => {
          const Icon = PROVIDER_ICONS[profile.provider];
          const busy = switchingId === profile.id || testingId === profile.id;
          return (
            <EntityRow
              key={profile.id}
              id={profile.id}
              icon={<Icon />}
              title={profile.name}
              badge={
                profile.isActive ? (
                  <Badge variant="positive">
                    <Check aria-hidden="true" />
                    Active
                  </Badge>
                ) : undefined
              }
              meta={profileMeta(profile)}
              actions={
                <>
                  {!profile.isActive ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onSetActive(profile)}
                      disabled={busy}
                      aria-label={`Set ${profile.name} active`}
                    >
                      {switchingId === profile.id ? <LoadingRing /> : null}
                      Set active
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onTest(profile)}
                    disabled={busy}
                    aria-label={`Test connection for ${profile.name}`}
                  >
                    {testingId === profile.id ? (
                      <LoadingRing />
                    ) : (
                      <Zap aria-hidden="true" />
                    )}
                    Test
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-entity-trigger
                    aria-label={`Edit ${profile.name}`}
                    onClick={(e) => openForm(profile.id, e.currentTarget)}
                  >
                    <Pencil aria-hidden="true" />
                    Edit
                  </Button>
                </>
              }
              form={
                <AiProfileForm
                  initialProfile={profile}
                  onSaved={onSaved}
                  onDelete={() => onDelete(profile)}
                  deleteDisabled={isLast}
                />
              }
            />
          );
        })}
      </EntityList>
      <SettingsNote>
        Keys are stored on this computer and only sent to the provider you
        choose.
      </SettingsNote>
    </SettingsPanel>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/** AI profiles panel (spec 9.6): entity rows with inline add and edit forms. */
export function AiProviderCard(): React.JSX.Element {
  const [profiles, setProfiles] = React.useState<AiProfileStatus[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [pendingDelete, setPendingDelete] =
    React.useState<AiProfileStatus | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [switchingId, setSwitchingId] = React.useState<string | null>(null);
  const [testingId, setTestingId] = React.useState<string | null>(null);
  const deletingRef = React.useRef(false);
  const deleteReturnRef = React.useRef<HTMLElement | null>(null);

  const refresh = React.useCallback(async (): Promise<void> => {
    try {
      const status = await getAiProfilesStatus();
      setProfiles(status.profiles);
    } catch (err) {
      toast.error("Failed to load AI profiles", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: effect syncs local state on mount or dependency change
    void refresh();
  }, [refresh]);

  const handleSetActive = async (profile: AiProfileStatus): Promise<void> => {
    if (profile.isActive || switchingId) return;
    setSwitchingId(profile.id);
    try {
      const result = await setActiveAiProfile(profile.id);
      if (result.success) {
        await refresh();
        toast.success("Active profile switched", {
          description: profile.name,
        });
      } else {
        toast.error("Could not switch profile", { description: result.error });
      }
    } catch (err) {
      toast.error("Could not switch profile", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setSwitchingId(null);
    }
  };

  const handleTestRow = async (profile: AiProfileStatus): Promise<void> => {
    if (testingId) return;
    setTestingId(profile.id);
    try {
      const result = await testAiConnection(profile.id);
      if (result.success) {
        toast.success("Connection verified", {
          description: `${profile.name} responded in ${result.latencyMs}ms.`,
        });
      } else {
        toast.error("Connection test failed", { description: result.error });
      }
    } catch (err) {
      toast.error("Test failed", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleDeleteConfirm = async (): Promise<void> => {
    if (!pendingDelete || deletingRef.current) return;
    deletingRef.current = true;
    const target = pendingDelete;
    try {
      const result = await deleteAiProfile(target.id);
      if (result.success) {
        toast.success("Profile deleted", { description: target.name });
        await refresh();
        // The deleted row (and its Edit button) is gone: focus the panel's
        // Add profile button instead.
        requestAnimationFrame(() => {
          document.querySelector<HTMLElement>("[data-ai-add]")?.focus();
        });
      } else {
        // Surfaces the action's own guard messages verbatim.
        toast.error("Could not delete profile", { description: result.error });
      }
    } catch (err) {
      toast.error("Could not delete profile", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      deletingRef.current = false;
    }
  };

  return (
    <>
      <EntityFormsProvider>
        <ProfilesPanel
          profiles={profiles}
          loading={loading}
          switchingId={switchingId}
          testingId={testingId}
          onSetActive={(p) => void handleSetActive(p)}
          onTest={(p) => void handleTestRow(p)}
          onSaved={() => void refresh()}
          onDelete={(p) => {
            deleteReturnRef.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            setPendingDelete(p);
            setDeleteOpen(true);
          }}
        />
      </EntityFormsProvider>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!open) setDeleteOpen(false);
        }}
        title={`Delete “${pendingDelete?.name ?? "this profile"}”?`}
        description="The profile and its settings are removed from this computer. This cannot be undone."
        confirmLabel="Delete profile"
        tone="danger"
        returnFocusRef={deleteReturnRef}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </>
  );
}
