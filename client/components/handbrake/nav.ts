import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Hand,
  LayoutGrid,
  Settings2,
  Timer,
  Vault,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Vault",
    items: [
      { to: "/app", label: "Dashboard", icon: LayoutGrid, description: "Overview of your vault, pending withdrawals and protection." },
      { to: "/app/vault", label: "Vault", icon: Vault, description: "Vault account, owner, guardian and delay configuration." },
      { to: "/app/deposit", label: "Deposit", icon: ArrowDownToLine, description: "Move SOL from your wallet into the protected vault." },
      { to: "/app/withdraw", label: "Withdraw", icon: ArrowUpFromLine, description: "Request a withdrawal. Every request enters the waiting period." },
      { to: "/app/pending", label: "Pending", icon: Timer, description: "Track withdrawals that are waiting out their delay." },
    ],
  },
  {
    label: "Protection",
    items: [
      { to: "/app/guardian", label: "Guardian", icon: Hand, description: "Review and cancel withdrawals for vaults you guard." },
      { to: "/app/activity", label: "Activity", icon: Activity, description: "Deposits, requests, cancellations and executions." },
      { to: "/app/settings", label: "Settings", icon: Settings2, description: "Vault configuration, guardian replacement and preferences." },
    ],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function findNavItem(pathname: string) {
  return NAV_ITEMS.find((i) => i.to === pathname.replace(/\/$/, "") || (i.to === "/app" && pathname === "/app/"));
}
