import { ArrowDownLeft, ArrowUpRight, Ban, Clock, Settings2, ShieldCheck, Vault } from "lucide-react";
import type { ActivityKind } from "@/lib/solana";

export const ACTIVITY_KINDS: Record<ActivityKind, { label: string; icon: typeof Clock; cls: string }> = {
  vault_created: { label: "Vault created", icon: Vault, cls: "text-bone" },
  deposit: { label: "Deposit", icon: ArrowDownLeft, cls: "text-bone" },
  withdrawal_requested: { label: "Withdrawal requested", icon: Clock, cls: "text-hold" },
  withdrawal_cancelled: { label: "Withdrawal cancelled", icon: Ban, cls: "text-brake" },
  withdrawal_executed: { label: "Withdrawal executed", icon: ArrowUpRight, cls: "text-muted-foreground" },
  guardian_set: { label: "Guardian assigned", icon: Vault, cls: "text-bone" },
  config_change_proposed: { label: "Settings change proposed", icon: Settings2, cls: "text-hold" },
  config_change_cancelled: { label: "Settings change cancelled", icon: Ban, cls: "text-brake" },
  config_changed: { label: "Settings changed", icon: ShieldCheck, cls: "text-bone" },
};
