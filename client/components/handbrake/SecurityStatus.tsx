import { Check, Minus, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { describeDelay, shortAddress, type Vault } from "@/lib/solana";
import { DevDataBadge } from "./DevDataBadge";
import { MonoLabel } from "./Label";

type CheckState = "ok" | "warn" | "off";

interface SecurityCheck {
  label: string;
  detail: string;
  state: CheckState;
}

export type SecurityLevel = "protected" | "attention" | "inactive";

function getSecurityChecks(
  vault: Vault | null | undefined,
  programLive: boolean,
): { level: SecurityLevel; checks: SecurityCheck[] } {
  const checks: SecurityCheck[] = [
    {
      label: "Handbrake program",
      detail:
        vault?.source === "development"
          ? "Sample data"
          : programLive
            ? "Enforcing on-chain"
            : "Not deployed yet",
      state: programLive && vault?.source !== "development" ? "ok" : "warn",
    },
    {
      label: "Vault",
      detail: vault ? shortAddress(vault.address) : "No vault",
      state: vault ? "ok" : "off",
    },
    {
      label: "Separate guardian",
      detail: !vault
        ? "Not set"
        : vault.guardian === vault.owner
          ? "Guardian equals owner"
          : shortAddress(vault.guardian),
      state: !vault ? "off" : vault.guardian === vault.owner ? "warn" : "ok",
    },
    {
      label: "Withdrawal delay",
      detail: vault ? describeDelay(vault.delaySeconds) : "Not set",
      state: !vault ? "off" : vault.delaySeconds >= 3600 ? "ok" : "warn",
    },
  ];
  const level: SecurityLevel = checks.some((c) => c.state === "off")
    ? "inactive"
    : checks.some((c) => c.state === "warn")
      ? "attention"
      : "protected";
  return { level, checks };
}

const LEVEL: Record<SecurityLevel, { label: string; cls: string; dot: string }> = {
  protected: { label: "Protected", cls: "text-brake", dot: "bg-brake" },
  attention: { label: "Needs attention", cls: "text-hold", dot: "bg-hold" },
  inactive: { label: "Not protected", cls: "text-muted-foreground", dot: "bg-subtle" },
};

const ICON: Record<CheckState, React.ReactNode> = {
  ok: <Check className="size-3.5 text-brake" strokeWidth={2.5} />,
  warn: <TriangleAlert className="size-3.5 text-hold" />,
  off: <Minus className="size-3.5 text-subtle" />,
};

export function SecurityStatus({
  vault,
  programLive,
  className,
}: {
  vault: Vault | null | undefined;
  programLive: boolean;
  className?: string;
}) {
  const { level, checks } = getSecurityChecks(vault, programLive);
  const l = LEVEL[level];
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <MonoLabel>Security status</MonoLabel>
        {vault?.source === "development" && <DevDataBadge />}
      </div>
      <p className={cn("flex items-center gap-2 font-display text-2xl font-semibold", l.cls)}>
        <span className={cn("size-2 rounded-full", l.dot)} />
        {l.label}
      </p>
      <ul className="divide-y divide-border">
        {checks.map((c) => (
          <li key={c.label} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="flex items-center gap-2.5 text-[13px] text-bone">
              {ICON[c.state]}
              {c.label}
            </span>
            <span className="truncate font-mono text-[12px] text-muted-foreground">
              {c.detail}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

