"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Settings } from "lucide-react";

import { setActiveAiProfile, type AiProfileStatus } from "@/actions/ai.actions";
import { MenuButton } from "@/components/shared/menu-button";

// ---------------------------------------------------------------------------
// Profile switcher for the /assistant header (spec 9.5).
//
// Two or more profiles: a menu button (name + model muted) with a radio row
// per profile and "Manage profiles". One profile: the model as plain muted
// text, no button.
// ---------------------------------------------------------------------------

interface ProfileSwitcherProps {
  profiles: AiProfileStatus[];
  onSwitched: () => void | Promise<void>;
}

export function ProfileSwitcher({
  profiles,
  onSwitched,
}: ProfileSwitcherProps): React.JSX.Element | null {
  const router = useRouter();
  const [switching, setSwitching] = React.useState(false);
  const activeProfile = profiles.find((p) => p.isActive) ?? profiles[0];

  if (!activeProfile) return null;

  if (profiles.length < 2) {
    return <span className="bk-as-switcher-single">{activeProfile.model}</span>;
  }

  const handleSwitch = async (id: string): Promise<void> => {
    const profile = profiles.find((p) => p.id === id);
    if (!profile || profile.isActive || switching) return;
    setSwitching(true);
    try {
      const result = await setActiveAiProfile(profile.id);
      if (result.success) {
        toast.success("Switched AI profile", { description: profile.name });
        await onSwitched();
      } else {
        toast.error("Could not switch profile", { description: result.error });
      }
    } catch (err) {
      toast.error("Could not switch profile", {
        description: err instanceof Error ? err.message : "Unexpected error",
      });
    } finally {
      setSwitching(false);
    }
  };

  return (
    <MenuButton
      label=""
      triggerLabel={`AI profile: ${activeProfile.name}, model ${activeProfile.model}. Change profile`}
      caption="AI profile"
      align="start"
      disabled={switching}
      options={profiles.map((p) => ({
        value: p.id,
        label: p.name,
        description: p.model,
      }))}
      value={activeProfile.id}
      valueSuffix={activeProfile.model}
      onValueChange={(id) => void handleSwitch(id)}
      actions={[
        {
          key: "manage",
          label: "Manage profiles",
          icon: <Settings aria-hidden="true" />,
          onSelect: () => router.push("/settings"),
        },
      ]}
    />
  );
}
