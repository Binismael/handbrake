import { useState } from "react";
import { Check, Copy, ExternalLink, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/handbrake/Panel";
import { useConfigChange, useVaultRole } from "@/hooks/use-vault";
import { useNow } from "@/hooks/use-now";
import { ConfigChangeDialog } from "./ConfigChangeDialog";
import { PendingConfigChangeCard } from "./PendingConfigChangeCard";
import { DevDataBadge } from "@/components/handbrake/DevDataBadge";
import { useHandbrake } from "@/lib/handbrake-context";
import { describeDelay, explorerUrl, shortAddress, type Vault } from "@/lib/solana";

function AddressValue({ value, explorer }: { value: string; explorer: boolean }) {
  const { cluster } = useHandbrake();
  const [copied, setCopied] = useState(false);
  return (
    <span className="flex items-center gap-1.5">
      <span className="font-mono text-[12.5px] text-bone">{shortAddress(value, 6)}</span>
      <button
        type="button"
        aria-label="Copy address"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        }}
        className="grid size-6 place-items-center rounded text-subtle hover:bg-graphite hover:text-bone"
      >
        {copied ? <Check className="size-3 text-brake" /> : <Copy className="size-3" />}
      </button>
      {explorer && (
        <a
          href={explorerUrl(cluster, "address", value)}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="View on explorer"
          className="grid size-6 place-items-center rounded text-subtle hover:bg-graphite hover:text-bone"
        >
          <ExternalLink className="size-3" />
        </a>
      )}
    </span>
  );
}

export function VaultConfigPanel({ vault }: { vault: Vault }) {
  const real = vault.source === "chain";
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "Vault account", value: <AddressValue value={vault.address} explorer={real} /> },
    { label: "Owner", value: <AddressValue value={vault.owner} explorer={real} /> },
    { label: "Guardian", value: <AddressValue value={vault.guardian} explorer={real} /> },
    {
      label: "Withdrawal delay",
      value: <span className="font-mono text-[12.5px] text-bone">{describeDelay(vault.delaySeconds)}</span>,
    },
    {
      label: "Created",
      value: (
        <span className="font-mono text-[12.5px] text-bone">
          {new Date(vault.createdAt).toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
      ),
    },
  ];
  return (
    <Panel title="Configuration" action={vault.source === "development" && <DevDataBadge />}>
      <dl className="flex flex-col divide-y divide-border">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-[13px] text-muted-foreground">{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
      <ConfigChangeSection vault={vault} />
    </Panel>
  );
}

function ConfigChangeSection({ vault }: { vault: Vault }) {
  const role = useVaultRole(vault);
  const now = useNow();
  const change = useConfigChange(vault.address);
  const [open, setOpen] = useState(false);

  if (change.data) {
    return (
      <div className="mt-5">
        <PendingConfigChangeCard vault={vault} change={change.data} role={role} now={now} />
      </div>
    );
  }
  return (
    <div className="mt-5 flex flex-col items-start gap-3 border-t border-border pt-4">
      <p className="text-[12.5px] leading-relaxed text-subtle">
        Guardian and delay changes wait out the current delay, so a stolen owner key cannot weaken
        protection instantly.
      </p>
      {role === "owner" && (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)} disabled={change.isLoading}>
          <Settings2 />
          Change settings
        </Button>
      )}
      <ConfigChangeDialog vault={vault} open={open} onOpenChange={setOpen} />
    </div>
  );
}
