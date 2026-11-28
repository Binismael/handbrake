import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/handbrake/Panel";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { useHandbrake } from "@/lib/handbrake-context";
import { notify } from "@/lib/notify";
import { CLUSTERS } from "@/lib/solana";
import { fieldClass } from "./fields";

type PreferredCluster = "devnet" | "testnet";

export function PreferencesCard() {
  const profile = useProfile();
  const update = useUpdateProfile();
  const { setCluster } = useHandbrake();
  const [displayName, setDisplayName] = useState("");
  const [cluster, setPreferred] = useState<PreferredCluster>("devnet");

  useEffect(() => {
    if (!profile.data) return;
    setDisplayName(profile.data.display_name ?? "");
    setPreferred(profile.data.preferred_cluster as PreferredCluster);
  }, [profile.data]);

  const trimmed = displayName.trim();
  const dirty =
    !!profile.data &&
    (trimmed !== (profile.data.display_name ?? "") ||
      cluster !== profile.data.preferred_cluster);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    update.mutate(
      { display_name: trimmed || null, preferred_cluster: cluster },
      {
        onSuccess: () => {
          setCluster(cluster);
          notify.success("Preferences saved");
        },
        onError: (err) => notify.error("Could not save preferences", err.message),
      },
    );
  };

  return (
    <Panel title="Preferences">
      {profile.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-16 bg-graphite" />
          <Skeleton className="h-16 bg-graphite" />
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="display-name" className="text-[13px] text-muted-foreground">
                Display name
              </Label>
              <Input
                id="display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                placeholder="Optional"
                className={fieldClass}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-[13px] text-muted-foreground">Default network</Label>
              <Select value={cluster} onValueChange={(v) => setPreferred(v as PreferredCluster)}>
                <SelectTrigger className={fieldClass} aria-label="Default network">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-border bg-popover">
                  {(["devnet", "testnet"] as const).map((id) => (
                    <SelectItem key={id} value={id}>
                      {CLUSTERS[id].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-[12.5px] text-subtle">Only visible to you.</p>
            <Button type="submit" size="sm" disabled={!dirty || update.isPending}>
              {update.isPending && <Loader2 className="animate-spin" />}
              Save changes
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}
