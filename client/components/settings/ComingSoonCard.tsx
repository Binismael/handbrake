import { BellRing, KeyRound, Tag } from "lucide-react";
import { Panel } from "@/components/handbrake/Panel";

const ITEMS = [
  { icon: BellRing, title: "Email alerts", text: "An email to the guardian and owner the moment a withdrawal is requested." },
  { icon: KeyRound, title: "Wallet sign-in", text: "Sign a message to save a display name and default network." },
  { icon: Tag, title: "Vault labels", text: "Private names for the vaults you own or guard." },
];

export function ComingSoonCard() {
  return (
    <Panel
      title="Off-chain features"
      action={
        <span className="font-mono text-[10.5px] uppercase tracking-label text-hold">Coming soon</span>
      }
    >
      <p className="mb-4 text-[13.5px] leading-relaxed text-muted-foreground">
        Not part of this release. Everything Handbrake does today happens on Solana through the program.
      </p>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3 px-4 py-3">
            <Icon className="mt-0.5 size-4 shrink-0 text-subtle" />
            <span>
              <span className="block text-[13.5px] text-bone">{title}</span>
              <span className="block text-[12.5px] text-subtle">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
