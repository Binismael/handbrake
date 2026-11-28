import { Link } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  FlaskConical,
  Inbox,
  RadioTower,
  Timer,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/handbrake/Panel";
import { MonoLabel } from "@/components/handbrake/Label";
import { VaultBalance } from "@/components/handbrake/VaultBalance";
import { SecurityStatus } from "@/components/handbrake/SecurityStatus";
import { PendingWithdrawalCard } from "@/components/handbrake/PendingWithdrawalCard";
import { ActivityList } from "@/components/handbrake/ActivityList";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { WalletButton } from "@/components/handbrake/WalletButton";
import { useHandbrake } from "@/lib/handbrake-context";
import { useWallet } from "@/lib/wallet/WalletProvider";
import { useNow } from "@/hooks/use-now";
import {
  useActivity,
  useOwnerVault,
  usePendingWithdrawals,
  useVaultRole,
  useWalletBalance,
} from "@/hooks/use-vault";
import {
  CLUSTERS,
  HANDBRAKE_PROGRAM_ID,
  effectiveStatus,
  formatSol,
  getProgramStatus,
  shortAddress,
} from "@/lib/solana";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { address } = useWallet();
  const { devMode, setDevMode, adapter } = useHandbrake();

  if (!address && !devMode) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeading />
        <ConnectPrompt onPreview={() => setDevMode(true)} />
        <div className="grid gap-6 lg:grid-cols-2">
          <ProgramIntegrationPanel />
          <ProtectionFlowPanel />
        </div>
      </div>
    );
  }

  return <VaultDashboard adapterAvailable={adapter.available} />;
}

function PageHeading({ actions }: { actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="font-display text-[28px] font-semibold leading-tight text-bone sm:text-3xl">
          Vault overview
        </h2>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Every withdrawal waits. Your guardian holds the brake.
        </p>
      </div>
      {actions}
    </div>
  );
}

function VaultDashboard({ adapterAvailable }: { adapterAvailable: boolean }) {
  const { adapter, devMode, devRole, setDevRole } = useHandbrake();
  const now = useNow();
  const vaultQuery = useOwnerVault();
  const vault = vaultQuery.data;
  const withdrawalsQuery = usePendingWithdrawals(vault?.address);
  const activityQuery = useActivity(vault?.address);
  const role = useVaultRole(vault);

  const withdrawals = withdrawalsQuery.data ?? [];
  const live = withdrawals.filter((w) => {
    const s = effectiveStatus(w, now);
    return s === "pending" || s === "executable";
  });
  const locked = live.reduce((sum, w) => sum + w.amountLamports, 0n);
  const unavailable = !adapterAvailable
    ? `${adapter.unavailableReason} Vault data will appear once the program is live.`
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        actions={
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/app/deposit">
                <ArrowDownToLine />
                Deposit
              </Link>
            </Button>
            <Button asChild>
              <Link to="/app/withdraw">
                <ArrowUpFromLine />
                Request withdrawal
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" bodyClassName="flex flex-col gap-6 p-6">
          <VaultBalance
            vault={vault}
            loading={vaultQuery.isLoading}
            unavailableReason={unavailable}
            lockedLamports={locked}
          />
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
            <Stat
              label="Withdrawal delay"
              value={vault ? `${vault.delaySeconds / 3600}h` : "--"}
            />
            <Stat
              label="Guardian"
              value={vault ? shortAddress(vault.guardian) : "--"}
            />
            <WalletBalanceStat />
          </div>
        </Panel>

        <Panel bodyClassName="p-6">
          <SecurityStatus vault={vault} programLive={false} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h3 className="font-display text-lg font-semibold text-bone">
                Pending withdrawals
              </h3>
              {live.length > 0 && (
                <span className="rounded-md bg-hold/15 px-1.5 py-0.5 font-mono text-[11px] text-hold">
                  {live.length}
                </span>
              )}
            </div>
            {devMode && (
              <div
                role="radiogroup"
                aria-label="Preview as"
                className="flex items-center gap-1 rounded-lg border border-solana/30 bg-solana/[0.06] p-1"
              >
                <span className="px-2 font-mono text-[10.5px] uppercase tracking-label text-solana">
                  View as
                </span>
                {(["owner", "guardian"] as const).map((r) => (
                  <button
                    key={r}
                    role="radio"
                    aria-checked={devRole === r}
                    onClick={() => setDevRole(r)}
                    className={cn(
                      "h-7 rounded-md px-2.5 text-[12.5px] capitalize transition-colors",
                      devRole === r
                        ? "bg-bone text-obsidian"
                        : "text-muted-foreground hover:text-bone",
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>

          {withdrawalsQuery.isLoading ? (
            <Skeleton className="h-40 rounded-xl bg-surface" />
          ) : !adapterAvailable ? (
            <Panel>
              <EmptyState
                icon={RadioTower}
                title="Withdrawal data unavailable"
                description="Pending withdrawals are read from the HandBrake program, which has not been deployed. Nothing is being protected yet."
              />
            </Panel>
          ) : withdrawals.length === 0 ? (
            <Panel>
              <EmptyState
                icon={Timer}
                title="No pending withdrawals"
                description="When a withdrawal is requested it appears here with its countdown. Your guardian sees it at the same time."
              />
            </Panel>
          ) : (
            <div className="flex flex-col gap-3">
              {withdrawals.map((w) => (
                <PendingWithdrawalCard key={w.id} withdrawal={w} role={role} now={now} />
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <Panel
            title="Recent activity"
            action={
              <Link
                to="/app/activity"
                className="text-[12.5px] text-muted-foreground hover:text-bone"
              >
                View all
              </Link>
            }
          >
            {activityQuery.isLoading ? (
              <div className="flex flex-col gap-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10 bg-graphite" />
                ))}
              </div>
            ) : activityQuery.data && activityQuery.data.length > 0 ? (
              <ActivityList items={activityQuery.data.slice(0, 5)} />
            ) : (
              <EmptyState
                className="py-6"
                icon={Inbox}
                title="No activity yet"
                description="Deposits, requests and cancellations will be listed here."
              />
            )}
          </Panel>
          <ProgramIntegrationPanel />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 bg-surface px-4 py-3.5">
      <MonoLabel className="text-[10.5px]">{label}</MonoLabel>
      {children ?? <span className="font-mono text-[15px] text-bone">{value}</span>}
    </div>
  );
}

function WalletBalanceStat() {
  const { address } = useWallet();
  const { cluster } = useHandbrake();
  const balance = useWalletBalance();
  return (
    <Stat label="Wallet · unprotected">
      {!address ? (
        <span className="font-mono text-[15px] text-subtle">Not connected</span>
      ) : balance.isLoading ? (
        <Skeleton className="h-5 w-24 bg-graphite" />
      ) : balance.isError ? (
        <span className="font-mono text-[13px] text-danger">RPC unavailable</span>
      ) : (
        <span className="flex items-baseline gap-2">
          <span className="font-mono text-[15px] text-bone tabular">
            {formatSol(balance.data ?? 0n, 3)} SOL
          </span>
          <span className="font-mono text-[10px] uppercase tracking-label text-brake">
            Live · {CLUSTERS[cluster].label}
          </span>
        </span>
      )}
    </Stat>
  );
}

function ConnectPrompt({ onPreview }: { onPreview: () => void }) {
  return (
    <section className="grid-lines relative overflow-hidden rounded-xl border border-border bg-surface">
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <div className="mb-5 grid size-11 place-items-center rounded-lg border border-border bg-obsidian text-brake">
            <Wallet className="size-5" strokeWidth={1.75} />
          </div>
          <h3 className="font-display text-2xl font-semibold text-bone sm:text-[28px]">
            Connect the wallet you want to protect
          </h3>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            HandBrake reads your vault, pending withdrawals and guardian from Solana.
            Connect as the owner to manage a vault, or as the guardian to review requests.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <WalletButton className="h-10 px-4" />
            <Button variant="outline" className="h-10" onClick={onPreview}>
              <FlaskConical />
              Preview with development data
            </Button>
          </div>
        </div>
        <ul className="flex flex-col gap-2.5">
          {[
            ["Owner", "Deposits SOL and requests withdrawals. Cannot skip the delay."],
            ["Guardian", "A separate wallet. Can cancel a pending withdrawal, cannot withdraw."],
            ["Delay", "Every withdrawal waits on-chain before it can be executed."],
          ].map(([k, v]) => (
            <li key={k} className="flex gap-4 rounded-lg border border-border bg-obsidian/70 px-4 py-3.5">
              <span className="w-20 shrink-0 font-mono text-[11px] uppercase tracking-label text-brake">{k}</span>
              <span className="text-[13.5px] leading-snug text-muted-foreground">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ProgramIntegrationPanel() {
  const { cluster, adapter } = useHandbrake();
  const status = getProgramStatus();
  const rows: { label: string; value: string; tone?: "warn" | "dev" | "ok" }[] = [
    { label: "Network", value: CLUSTERS[cluster].label, tone: "ok" },
    { label: "RPC", value: new URL(CLUSTERS[cluster].rpcUrl).host },
    {
      label: "Program ID",
      value: HANDBRAKE_PROGRAM_ID ? shortAddress(HANDBRAKE_PROGRAM_ID) : "Not deployed",
      tone: HANDBRAKE_PROGRAM_ID ? undefined : "warn",
    },
    { label: "IDL", value: "Not available", tone: "warn" },
    {
      label: "Data source",
      value: adapter.kind === "development" ? "Development fixtures" : "On-chain (inactive)",
      tone: adapter.kind === "development" ? "dev" : undefined,
    },
  ];
  return (
    <Panel
      title="Program integration"
      action={
        <span className="font-mono text-[10.5px] uppercase tracking-label text-hold">
          {status === "not-deployed" ? "Stage 1 of 8" : "Awaiting IDL"}
        </span>
      }
    >
      <dl className="flex flex-col divide-y divide-border">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-[13px] text-muted-foreground">{r.label}</dt>
            <dd
              className={cn(
                "truncate font-mono text-[12.5px]",
                r.tone === "warn" && "text-hold",
                r.tone === "dev" && "text-solana",
                r.tone === "ok" && "text-brake",
                !r.tone && "text-bone",
              )}
            >
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[12.5px] leading-relaxed text-subtle">
        Security is enforced only by the on-chain program. This interface never holds keys and
        never decides whether a withdrawal is allowed.
      </p>
    </Panel>
  );
}

function ProtectionFlowPanel() {
  const steps = [
    ["01", "Deposit", "Move SOL from your wallet into a vault you own."],
    ["02", "Request", "Ask to withdraw. The request is recorded with a timer."],
    ["03", "Wait", "During the delay, your guardian can cancel it."],
    ["04", "Execute", "If nobody pulls the brake, the owner can withdraw."],
  ];
  return (
    <Panel title="How a withdrawal moves">
      <ol className="grid gap-3 sm:grid-cols-2">
        {steps.map(([n, t, d]) => (
          <li key={n} className="rounded-lg border border-border bg-obsidian/60 p-4">
            <span className={cn("font-mono text-[11px]", n === "03" ? "text-hold" : "text-subtle")}>{n}</span>
            <p className="mt-2 font-display text-[15px] font-semibold text-bone">{t}</p>
            <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{d}</p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
