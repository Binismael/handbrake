import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Hand, Minus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/handbrake/SiteChrome";
import { StatusPill } from "@/components/handbrake/StatusPill";
import { MonoLabel } from "@/components/handbrake/Label";
import { LogoMark } from "@/components/handbrake/Logo";
import { formatDuration } from "@/lib/solana";
import { cn } from "@/lib/utils";

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <RiskSection />
        <HowSection />
        <GuardianSection />
        <ScenarioSection />
        <StatusSection />
        <ClosingSection />
      </main>
      <SiteFooter />
    </div>
  );
}

function SectionIntro({
  label,
  title,
  children,
  className,
}: {
  label: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <MonoLabel className="text-brake">{label}</MonoLabel>
      <h2 className="mt-4 text-[32px] font-semibold leading-[1.08] text-bone sm:text-[42px]">
        {title}
      </h2>
      {children && (
        <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
          {children}
        </p>
      )}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_70%_40%,black_20%,transparent_70%)]" />
      <div className="container relative grid gap-14 pb-20 pt-16 sm:pt-24 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:pb-28 lg:pt-28">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-[11.5px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-hold" />
            In development · not yet audited
          </span>
          <h1 className="mt-7 text-[42px] font-semibold leading-[1.02] tracking-[-0.025em] text-bone sm:text-6xl lg:text-[68px]">
            Pull the brake before a hacker drives off with your SOL.
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
            HandBrake is a protected SOL vault. Every withdrawal waits out an
            enforced delay, and a separate guardian wallet can cancel it before
            a single lamport leaves.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to="/app">
                Open the app
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#how">See how it works</a>
            </Button>
          </div>
          <ul className="mt-12 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12.5px] text-muted-foreground">
            <li className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-brake" />
              Solana devnet
            </li>
            <li>Time delayed withdrawals</li>
            <li>Guardian cancel</li>
          </ul>
        </div>
        <HoldDemo />
      </div>
    </section>
  );
}

const DEMO_SECONDS = 47;

function HoldDemo() {
  const [cancelled, setCancelled] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (cancelled) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [cancelled]);

  const elapsed = (now - startedAt) / 1000;
  const remaining = Math.max(0, DEMO_SECONDS - elapsed);
  const expired = remaining <= 0;
  const progress = Math.min(1, elapsed / DEMO_SECONDS);

  const replay = () => {
    setCancelled(false);
    setStartedAt(Date.now());
    setNow(Date.now());
  };

  return (
    <div className="relative">
      <div className="rounded-2xl border border-border bg-surface shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <LogoMark className="h-4 w-5" />
            <span className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">
              vault 3Fh9...Qa7c
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-label text-subtle">
            <span className="hidden sm:inline">Interactive </span>illustration
          </span>
        </div>

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-2xl font-semibold text-bone sm:text-[28px]">
              {cancelled
                ? "Withdrawal cancelled"
                : expired
                  ? "Delay elapsed"
                  : "Withdrawal on hold"}
            </h3>
            <StatusPill
              status={
                cancelled ? "cancelled" : expired ? "executable" : "pending"
              }
            />
          </div>
          <p className="mt-2 text-[14px] text-muted-foreground">
            {cancelled
              ? "The guardian pulled the brake. The SOL never left the vault."
              : "Your guardian can cancel this before the timer ends."}
          </p>

          <div className="mt-8">
            <span
              className={cn(
                "font-mono text-6xl font-medium leading-none tabular sm:text-7xl",
                cancelled ? "text-brake" : expired ? "text-bone" : "text-hold",
              )}
            >
              {formatDuration(remaining)}
            </span>
            <div className="mt-5 h-1 overflow-hidden rounded-full bg-graphite">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300 ease-linear",
                  cancelled ? "bg-brake" : expired ? "bg-bone/70" : "bg-hold",
                )}
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <p className="mt-4 font-mono text-[13px] text-muted-foreground">
              4.20 SOL to 7xKp...9fQe
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid size-8 place-items-center rounded-md border border-border bg-obsidian font-mono text-[11px] text-brake">
              G
            </span>
            <div>
              <p className="text-[13px] text-bone">Guardian</p>
              <p className="font-mono text-[11.5px] text-subtle">
                4mRt...x2Va · separate device
              </p>
            </div>
          </div>
          {cancelled || expired ? (
            <Button variant="outline" size="sm" onClick={replay}>
              <RotateCcw />
              Replay
            </Button>
          ) : (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setCancelled(true)}
            >
              <Hand />
              Pull the brake
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function RiskSection() {
  const facts = [
    {
      stat: "1 signature",
      title: "Is all an attacker needs",
      body: "A leaked seed phrase, a malicious approval or a compromised device hands over full control of a normal wallet.",
    },
    {
      stat: "~400 ms",
      title: "Is a Solana slot",
      body: "Drainers sweep balances the moment they gain access. By the time you notice, the transfer is already final.",
    },
    {
      stat: "0 undo",
      title: "Exists on a normal wallet",
      body: "There is no pause, no review window and nobody else who can step in. Speed works against you.",
    },
  ];
  return (
    <section
      id="risk"
      className="scroll-mt-16 border-b border-border py-24 sm:py-32"
    >
      <div className="container">
        <SectionIntro
          label="01 · The risk"
          title="One leaked key. No time to react."
        >
          Self custody means nobody can freeze your funds, including you. When
          an owner key is compromised, a standard wallet does exactly what the
          attacker asks, instantly.
        </SectionIntro>
        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
          {facts.map((f) => (
            <div key={f.stat} className="bg-background p-7 sm:p-8">
              <p className="font-mono text-[34px] font-medium leading-none text-danger">
                {f.stat}
              </p>
              <h3 className="mt-6 text-lg font-semibold text-bone">
                {f.title}
              </h3>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted-foreground">
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowSection() {
  const steps = [
    {
      n: "01",
      title: "Deposit",
      body: "Move SOL into a vault controlled by your normal wallet. You stay the owner.",
      tone: "bone",
    },
    {
      n: "02",
      title: "Request",
      body: "To withdraw, submit a request. It is recorded on-chain with an unlock time.",
      tone: "bone",
    },
    {
      n: "03",
      title: "Hold",
      body: "The SOL is locked for the delay you configured. Your guardian can cancel at any point.",
      tone: "hold",
    },
    {
      n: "04",
      title: "Execute",
      body: "If nobody pulls the brake, the owner can execute once the timer ends.",
      tone: "brake",
    },
  ] as const;
  return (
    <section
      id="how"
      className="scroll-mt-16 border-b border-border py-24 sm:py-32"
    >
      <div className="container">
        <SectionIntro
          label="02 · How it works"
          title="Every withdrawal waits. Every wait has a witness."
        >
          HandBrake puts an enforced delay between asking for your SOL and
          receiving it. That window is where a stolen key stops being a stolen
          vault.
        </SectionIntro>
        <div className="relative mt-16">
          <div aria-hidden className="absolute left-0 right-0 top-[7px] hidden h-px bg-border md:block" />
          <div aria-hidden className="absolute left-1/2 right-1/4 top-[7px] hidden h-px bg-hold/60 md:block" />
          <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
          {steps.map((s) => (
            <li key={s.n} className="relative flex gap-5 md:flex-col md:gap-0">
              <span
                className={cn(
                  "relative z-10 mt-1 size-[15px] shrink-0 rounded-full border-2 bg-background md:mt-0",
                  s.tone === "hold" && "border-hold",
                  s.tone === "brake" && "border-brake",
                  s.tone === "bone" && "border-bone/50",
                )}
              />
              <div className="md:mt-7">
                <span
                  className={cn(
                    "font-mono text-[12px]",
                    s.tone === "hold" ? "text-hold" : "text-subtle",
                  )}
                >
                  {s.n}
                  {s.tone === "hold" && " · guardian window"}
                </span>
                <h3 className="mt-2 text-xl font-semibold text-bone">
                  {s.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

type Perm = "yes" | "no" | "delayed";
const PERMISSIONS: { action: string; owner: Perm; guardian: Perm }[] = [
  { action: "Deposit SOL", owner: "yes", guardian: "no" },
  { action: "Request a withdrawal", owner: "yes", guardian: "no" },
  { action: "Cancel a pending withdrawal", owner: "no", guardian: "yes" },
  { action: "Execute after the delay", owner: "yes", guardian: "no" },
  { action: "Replace the guardian", owner: "delayed", guardian: "no" },
  { action: "Move SOL immediately", owner: "no", guardian: "no" },
];

function PermCell({ value }: { value: Perm }) {
  if (value === "yes")
    return (
      <span className="inline-flex items-center gap-1.5 text-brake">
        <Check className="size-4" strokeWidth={2.5} />
        <span className="sr-only">Allowed</span>
      </span>
    );
  if (value === "delayed")
    return (
      <span className="font-mono text-[11.5px] text-hold">After delay</span>
    );
  return (
    <span className="inline-flex text-subtle">
      <Minus className="size-4" />
      <span className="sr-only">Not allowed</span>
    </span>
  );
}

function GuardianSection() {
  return (
    <section
      id="guardian"
      className="scroll-mt-16 border-b border-border py-24 sm:py-32"
    >
      <div className="container grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-20">
        <div>
          <SectionIntro
            label="03 · The guardian"
            title="A second key that can only say no."
          >
            The guardian is a separate wallet, ideally on a separate device. It
            cannot withdraw or redirect funds. Its only power is to cancel a
            pending withdrawal.
          </SectionIntro>
          <ul className="mt-10 flex flex-col gap-5">
            {[
              [
                "Separate",
                "An attacker who steals your owner key does not have your guardian key.",
              ],
              [
                "Limited",
                "Even a compromised guardian cannot take funds. The worst case is a cancelled request.",
              ],
              [
                "Protected",
                "Replacing the guardian goes through the same delay, so it cannot be swapped out mid-attack.",
              ],
            ].map(([k, v]) => (
              <li key={k} className="flex gap-4">
                <span className="mt-0.5 w-24 shrink-0 font-mono text-[11.5px] uppercase tracking-label text-brake">
                  {k}
                </span>
                <span className="text-[15px] leading-relaxed text-muted-foreground">
                  {v}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <MonoLabel>Permissions</MonoLabel>
            <span className="font-mono text-[10.5px] uppercase tracking-label text-subtle">
              Planned program rules
            </span>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border">
                <th className="px-5 py-3 text-[12.5px] font-normal text-muted-foreground">
                  Action
                </th>
                <th className="w-24 px-3 py-3 text-[12.5px] font-normal text-muted-foreground sm:w-28">
                  Owner
                </th>
                <th className="w-24 px-3 py-3 text-[12.5px] font-normal text-muted-foreground sm:w-28">
                  Guardian
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PERMISSIONS.map((p) => (
                <tr key={p.action}>
                  <td className="px-5 py-3.5 text-[14px] text-bone">
                    {p.action}
                  </td>
                  <td className="px-3 py-3.5">
                    <PermCell value={p.owner} />
                  </td>
                  <td className="px-3 py-3.5">
                    <PermCell value={p.guardian} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

const SCENARIO = [
  {
    t: "14:02:11",
    who: "attacker",
    text: "Owner key leaked through a malicious signature request.",
  },
  {
    t: "14:02:19",
    who: "attacker",
    text: "Requests withdrawal of 48.25 SOL to 9aRw...kL2m",
    tag: "pending",
  },
  {
    t: "14:02:19",
    who: "program",
    text: "Request recorded. Unlocks in 24:00:00. Funds stay in vault.",
  },
  {
    t: "14:02:31",
    who: "attacker",
    text: "Tries to replace the guardian. Change enters the same delay.",
  },
  {
    t: "14:09:44",
    who: "guardian",
    text: "Reviews the request and pulls the brake.",
    tag: "cancelled",
  },
  {
    t: "14:09:44",
    who: "program",
    text: "Withdrawal and guardian change cancelled. 48.25 SOL safe.",
  },
] as const;

const WHO: Record<(typeof SCENARIO)[number]["who"], string> = {
  attacker: "text-danger",
  program: "text-muted-foreground",
  guardian: "text-brake",
};

function ScenarioSection() {
  return (
    <section className="border-b border-border py-24 sm:py-32">
      <div className="container">
        <SectionIntro
          label="04 · The scenario"
          title="What happens when your key leaks."
        >
          The attacker has everything the owner has. It still is not enough.
          Here is the sequence the HandBrake program is being designed to
          enforce.
        </SectionIntro>
        <div className="mt-14 overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-2 border-b border-border px-5 py-3">
            <span className="size-2 rounded-full bg-graphite" />
            <span className="size-2 rounded-full bg-graphite" />
            <span className="size-2 rounded-full bg-graphite" />
            <span className="ml-3 font-mono text-[11px] text-subtle">
              vault 3Fh9...Qa7c · event log · illustrative
            </span>
          </div>
          <ol className="divide-y divide-border/70 font-mono text-[13px]">
            {SCENARIO.map((e, i) => (
              <li
                key={i}
                className="grid grid-cols-[72px_1fr] gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[84px_96px_1fr_auto] sm:items-center"
              >
                <span className="text-subtle">{e.t}</span>
                <span
                  className={cn(
                    "uppercase tracking-label text-[11.5px]",
                    WHO[e.who],
                  )}
                >
                  {e.who}
                </span>
                <span className="col-span-2 font-sans text-[14px] text-bone sm:col-span-1">
                  {e.text}
                </span>
                <span className="col-span-2 sm:col-span-1">
                  {"tag" in e && <StatusPill status={e.tag} />}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const STATUS = [
  { item: "Interface and design system", state: "done" },
  { item: "Wallet connection (Wallet Standard)", state: "done" },
  { item: "Program integration boundary", state: "done" },
  { item: "Anchor vault program", state: "progress" },
  { item: "Owner, attacker, guardian test run", state: "todo" },
  { item: "Independent security audit", state: "todo" },
] as const;

function StatusSection() {
  return (
    <section
      id="status"
      className="scroll-mt-16 border-b border-border py-24 sm:py-32"
    >
      <div className="container grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <SectionIntro
          label="05 · Status"
          title="Built in the open. Not live yet."
        >
          Security software should be clear about what it does today. The vault
          program is still being written, so HandBrake does not protect any
          funds yet. Nothing in this interface claims otherwise.
        </SectionIntro>
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-surface">
          {STATUS.map((s) => (
            <li
              key={s.item}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <span className="text-[14.5px] text-bone">{s.item}</span>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-label",
                  s.state === "done" && "text-brake",
                  s.state === "progress" && "text-hold",
                  s.state === "todo" && "text-subtle",
                )}
              >
                {s.state === "done" ? (
                  <Check className="size-3.5" strokeWidth={2.5} />
                ) : s.state === "progress" ? (
                  <span className="size-1.5 rounded-full bg-hold" />
                ) : (
                  <X className="size-3.5" />
                )}
                {s.state === "done"
                  ? "Ready"
                  : s.state === "progress"
                    ? "In progress"
                    : "Not started"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ClosingSection() {
  return (
    <section className="py-24 sm:py-32">
      <div className="container">
        <div className="grid-lines relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-16 text-center sm:px-12 sm:py-20">
          <LogoMark className="mx-auto h-10 w-12" />
          <h2 className="mx-auto mt-8 max-w-2xl text-[34px] font-semibold leading-[1.08] text-bone sm:text-5xl">
            Speed is the attacker's advantage. Take it away.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-[16px] leading-relaxed text-muted-foreground">
            Explore the dashboard, connect a devnet wallet and see how owners
            and guardians will work together.
          </p>
          <Button asChild size="lg" className="mt-9">
            <Link to="/app">
              Open the app
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
