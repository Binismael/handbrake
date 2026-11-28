import { useEffect, useState } from "react";
import { isAddress } from "@solana/kit";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSaveVaultLabel } from "@/hooks/use-profile";
import { useHandbrake } from "@/lib/handbrake-context";
import { notify } from "@/lib/notify";
import { CLUSTERS, type ClusterId } from "@/lib/solana";
import type { VaultLabel } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { fieldClass } from "./fields";

export function VaultLabelDialog({
  open,
  onOpenChange,
  editing,
  initialAddress,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: VaultLabel | null;
  initialAddress?: string;
}) {
  const { cluster: currentCluster } = useHandbrake();
  const save = useSaveVaultLabel();
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setAddress(editing?.vault_address ?? initialAddress ?? "");
    setLabel(editing?.label ?? "");
    setNote(editing?.note ?? "");
  }, [open, editing, initialAddress]);

  const cluster = (editing?.cluster ?? currentCluster) as ClusterId;
  const addressValid = isAddress(address.trim());
  const showAddressError = address.trim().length > 0 && !addressValid;
  const canSave = addressValid && label.trim().length > 0 && !save.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    save.mutate(
      {
        id: editing?.id,
        cluster,
        vault_address: address.trim(),
        label: label.trim(),
        note: note.trim() || null,
      },
      {
        onSuccess: () => {
          notify.success(editing ? "Label updated" : "Label added");
          onOpenChange(false);
        },
        onError: (err) => notify.error("Could not save label", err.message),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-semibold">
            {editing ? "Edit vault label" : "Label a vault"}
          </DialogTitle>
          <DialogDescription>
            A private name to recognise a vault. It has no effect on the vault itself.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="vault-address" className="text-[13px] text-muted-foreground">
              Vault address · {CLUSTERS[cluster].label}
            </Label>
            <Input
              id="vault-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={!!editing || !!initialAddress}
              placeholder="Base58 address"
              spellCheck={false}
              autoComplete="off"
              aria-invalid={showAddressError}
              className={cn(fieldClass, "font-mono text-[13px]", showAddressError && "border-danger")}
            />
            {showAddressError && (
              <p className="text-[12px] text-danger">Not a valid Solana address.</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="vault-label" className="text-[13px] text-muted-foreground">
              Label
            </Label>
            <Input
              id="vault-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={48}
              placeholder="e.g. Cold storage"
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="vault-note" className="text-[13px] text-muted-foreground">
              Note
            </Label>
            <Textarea
              id="vault-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={280}
              rows={3}
              placeholder="Optional"
              className={cn(fieldClass, "h-auto min-h-[84px]")}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSave}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {editing ? "Save" : "Add label"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
