import { useEffect, useRef } from "react";
import { useProfile } from "@/hooks/use-profile";
import { useHandbrake } from "@/lib/handbrake-context";
import { SELECTABLE_CLUSTERS, type ClusterId } from "@/lib/solana";

/** Applies the signed-in user's saved default network once per session. */
export function ProfileSync() {
  const { data: profile } = useProfile();
  const { setCluster } = useHandbrake();
  const appliedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!profile || appliedFor.current === profile.id) return;
    appliedFor.current = profile.id;
    const preferred = profile.preferred_cluster as ClusterId;
    if (SELECTABLE_CLUSTERS.includes(preferred)) setCluster(preferred);
  }, [profile, setCluster]);

  return null;
}
