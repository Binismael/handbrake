import { ArrowRight, Coins, Hand, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LogoMark } from "@/components/handbrake/Logo";
import { useOnboarding } from "./onboarding-context";
import { STEPS } from "./steps";

const NEEDS = [
  { icon: Wallet, title: "A Solana wallet", body: "Phantom, Solflare or similar, set to Devnet." },
  { icon: Hand, title: "A second wallet", body: "Your guardian. A second account in the same app works." },
  { icon: Coins, title: "Free test SOL", body: "We'll point you to the faucet. No real money." },
];

export function WelcomeDialog() {
  const { welcomeOpen, closeWelcome, current, startTour, setPanelOpen } = useOnboarding();

  const start = () => {
    closeWelcome();
    if (current) startTour(current.id);
  };
  const explore = () => {
    closeWelcome();
    setPanelOpen(false);
  };

  return (
    <Dialog open={welcomeOpen} onOpenChange={(open) => !open && explore()}>
      <DialogContent className="max-w-[520px] gap-0 overflow-hidden p-0">
        <div className="grid-lines border-b border-border px-6 pb-6 pt-7">
          <div className="grid size-11 place-items-center rounded-lg border border-border bg-obsidian">
            <LogoMark />
          </div>
          <p className="mt-5 font-mono text-[10.5px] uppercase tracking-label text-brake">Welcome to Handbrake</p>
          <DialogTitle className="mt-2 font-display text-[24px] font-semibold leading-tight text-bone">
            Protect your SOL in {STEPS.length} guided steps
          </DialogTitle>
          <DialogDescription className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            We'll highlight exactly what to click, one step at a time. In about five minutes you'll have a vault, and
            you'll have stopped a withdrawal yourself as guardian.
          </DialogDescription>
        </div>

        <div className="px-6 py-5">
          <p className="font-mono text-[10.5px] uppercase tracking-label text-subtle">What you'll need</p>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {NEEDS.map((n) => (
              <li key={n.title} className="rounded-lg border border-border bg-obsidian/60 p-3">
                <n.icon className="size-4 text-brake" strokeWidth={1.75} />
                <p className="mt-2 text-[13px] font-medium text-bone">{n.title}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{n.body}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={explore}>
            I'll explore on my own
          </Button>
          <Button onClick={start} autoFocus>
            Start guided setup
            <ArrowRight />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
