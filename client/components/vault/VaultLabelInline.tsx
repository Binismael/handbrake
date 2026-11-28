import { useState } from "react";
import { Pencil, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVaultLabels } from "@/hooks/use-profile";
import { useHandbrake } from "@/lib/handbrake-context";
import { useSession } from "@/lib/supabase/session-context";
import { VaultLabelDialog } from "@/components/settings/VaultLabelDialog";

/** Shows the user's private off-chain name for a vault, when signed in. */
export function VaultLabelInline({ address }: { address: string }) {
  const { status } = useSession();
  const { cluster } = useHandbrake();
  const labels = useVaultLabels();
  const [open, setOpen] = useState(false);
  if (status !== "signed-in") return null;
  const match = labels.data?.find((l) => l.vault_address === address && l.cluster === cluster) ?? null;

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="-ml-2 text-muted-foreground">
        {match ? <Pencil /> : <Tag />}
        {match ? match.label : "Add a private label"}
      </Button>
      <VaultLabelDialog open={open} onOpenChange={setOpen} editing={match} initialAddress={address} />
    </>
  );
}
