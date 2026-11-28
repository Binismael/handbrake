import { useState } from "react";
import { isAddress } from "@solana/kit";
import { Loader2, ShieldPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/handbrake/Panel";
import { ConfirmDialog } from "@/components/handbrake/ConfirmDialog";
import { TransactionStatus } from "@/components/handbrake/TransactionStatus";
import { useHandbrake } from "@/lib/handbrake-context";
import { useVaultAction } from "@/hooks/use-vault";
import { describeDelay, DEV_OWNER, shortAddress } from "@/lib/solana";
import { fieldClass } from "@/components/settings/fields";
import { cn } from "@/lib/utils";

const DELAYS = [
  { seconds: 3600, label: "1 hour", hint: "Fast access, short reaction window" },
  { seconds: 12 * 3600, label: "12 hours", hint: "Overnight protection" },
  { seconds: 24 * 3600, label: "24 hours", hint: "Recommended" },
  { seconds: 72 * 3600, label: "3 days", hint: "Long-term holdings" },
  { seconds: 7 * 86400, label: "7 days", hint: "Cold storage" },
];

export function CreateVaultForm() {
  const { adapter, ctx } = useHandbrake();
  const owner = ctx.wallet ?? DEV_OWNER;
  const [guardian, setGuardian] = useState("");
  const [delay, setDelay] = useState(24 * 3600);
  const [confirming, setConfirming] = useState(false);
  const create = useVaultAction("Vault creation", () =>
    adapter.createVault(ctx, { guardian: guardian.trim(), delaySeconds: delay }),
  );

  const g = guardian.trim();
  const guardianError = !g
    ? null
    : !isAddress(g)
      ? "Not a valid Solana address."
      : g === owner
        ? "The guardian must be a different wallet from the owner."
        : null;
  const canSubmit = !!g && !guardianError && !create.isPending;

  return (
    <Panel title="Create a vault" bodyClassName="p-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setConfirming(true);
        }}
        className="flex flex-col gap-7"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="guardian" className="text-[13px] text-muted-foreground">
            Guardian wallet
          </label>
          <Input
            id="guardian"
            value={guardian}
            onChange={(e) => setGuardian(e.target.value)}
            placeholder="Address of a separate wallet you control or trust"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={!!guardianError}
            className={cn(fieldClass, "font-mono text-[13px]", guardianError && "border-danger")}
          />
          <p className={cn("text-[12.5px]", guardianError ? "text-danger" : "text-subtle")}>
            {guardianError ??
              "Use a wallet on a different device. It can cancel withdrawals but never withdraw."}
          </p>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-[13px] text-muted-foreground">Withdrawal delay</legend>
          <div className="grid gap-2 sm:grid-cols-5">
            {DELAYS.map((d) => (
              <button
                key={d.seconds}
                type="button"
                onClick={() => setDelay(d.seconds)}
                aria-pressed={delay === d.seconds}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border px-3 py-3 text-left transition-colors",
                  delay === d.seconds
                    ? "border-brake/60 bg-brake/[0.06]"
                    : "border-border bg-obsidian/50 hover:border-bone/20",
                )}
              >
                <span className="font-mono text-[14px] text-bone">{d.label}</span>
                <span className="text-[11.5px] leading-snug text-muted-foreground">{d.hint}</span>
              </button>
            ))}
          </div>
          <p className="text-[12.5px] leading-relaxed text-subtle">
            Longer delays give your guardian more time to react. Every withdrawal, including your
            own, waits this long.
          </p>
        </fieldset>

        <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          {create.phase !== "idle" ? (
            <TransactionStatus
              className="flex-1"
              phase={create.phase}
              development={adapter.kind === "development"}
            />
          ) : (
            <p className="text-[13px] text-muted-foreground">
              Owner: <span className="font-mono text-bone">{shortAddress(owner)}</span>
            </p>
          )}
          <Button type="submit" disabled={!canSubmit}>
            {create.isPending ? <Loader2 className="animate-spin" /> : <ShieldPlus />}
            Create vault
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Create this vault?"
        description="Check the guardian address carefully. Replacing it later also goes through the withdrawal delay."
        details={[
          { label: "Owner", value: shortAddress(owner) },
          { label: "Guardian", value: shortAddress(g) },
          { label: "Delay", value: describeDelay(delay) },
        ]}
        confirmLabel="Create vault"
        pending={create.isPending}
        onConfirm={() => {
          create.mutate(undefined);
          setConfirming(false);
        }}
      />
    </Panel>
  );
}
