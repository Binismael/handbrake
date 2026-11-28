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
import { fieldClass } from "@/components/settings/fields";
import { useHandbrake } from "@/lib/handbrake-context";
import { useVaultAction } from "@/hooks/use-vault";
import { describeDelayLong, type Vault } from "@/lib/solana";
import { cn } from "@/lib/utils";
import { DelayPicker } from "./DelayPicker";

export function ConfigChangeDialog({
  vault,
  open,
  onOpenChange,
}: {
  vault: Vault;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { adapter } = useHandbrake();
  const [guardian, setGuardian] = useState(vault.guardian);
  const [delay, setDelay] = useState(vault.delaySeconds);

  useEffect(() => {
    if (!open) return;
    setGuardian(vault.guardian);
    setDelay(vault.delaySeconds);
  }, [open, vault.guardian, vault.delaySeconds]);

  const propose = useVaultAction("Settings change", (c) =>
    adapter.proposeConfigChange(c, { vault: vault.address, newGuardian: guardian.trim(), newDelaySeconds: delay }),
  );

  const g = guardian.trim();
  const error = g !== vault.guardian && !isAddress(g)
    ? "Not a valid Solana address."
    : g === vault.owner
      ? "The guardian must be a different wallet from the owner."
      : g === vault.guardian && delay === vault.delaySeconds
        ? "Change the guardian or the delay to continue."
        : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            propose.mutate(undefined, { onSuccess: () => onOpenChange(false) });
          }}
          className="flex flex-col gap-5"
        >
          <DialogHeader>
            <DialogTitle>Change guardian or delay</DialogTitle>
            <DialogDescription>
              Changes wait out your current {describeDelayLong(vault.delaySeconds)} delay before they
              can be applied. Your guardian can block the change during that time.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <Label htmlFor="new-guardian">Guardian wallet</Label>
            <Input
              id="new-guardian"
              value={guardian}
              onChange={(e) => setGuardian(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!!error && g !== vault.guardian}
              className={cn(fieldClass, "font-mono text-[13px]")}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] text-muted-foreground">Withdrawal delay</legend>
            <DelayPicker value={delay} onChange={setDelay} compact />
          </fieldset>

          {error && <p className="text-[12.5px] text-danger">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button type="submit" disabled={!!error || propose.isPending}>
              {propose.isPending && <Loader2 className="animate-spin" />}
              Propose change
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
