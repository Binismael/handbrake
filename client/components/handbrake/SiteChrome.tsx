import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

const LINKS = [
  { href: "#risk", label: "The risk" },
  { href: "#how", label: "How it works" },
  { href: "#guardian", label: "Guardian" },
  { href: "#status", label: "Status" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link to="/" aria-label="HandBrake home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-[13.5px] text-muted-foreground transition-colors hover:text-bone">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden h-9 px-4 sm:inline-flex">
            <Link to="/app">
              Open app
              <ArrowRight />
            </Link>
          </Button>
          <button
            className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-graphite hover:text-bone md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      <div className={cn("border-t border-border md:hidden", open ? "block" : "hidden")}>
        <nav className="container flex flex-col py-3" aria-label="Mobile">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="py-2.5 text-[15px] text-muted-foreground hover:text-bone"
            >
              {l.label}
            </a>
          ))}
          <Button asChild className="mt-3">
            <Link to="/app">
              Open app
              <ArrowRight />
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="container flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
            Time delayed withdrawals and guardian cancellation for SOL. Built for Solana.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:gap-16">
          <div className="flex flex-col gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-label text-subtle">Product</span>
            <a href="#how" className="text-[13.5px] text-muted-foreground hover:text-bone">How it works</a>
            <a href="#guardian" className="text-[13.5px] text-muted-foreground hover:text-bone">Guardian</a>
            <Link to="/app" className="text-[13.5px] text-muted-foreground hover:text-bone">Dashboard</Link>
          </div>
          <div className="flex flex-col gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-label text-subtle">Solana</span>
            <a href="https://solana.com/docs" target="_blank" rel="noreferrer noopener" className="text-[13.5px] text-muted-foreground hover:text-bone">Docs</a>
            <a href="https://explorer.solana.com/?cluster=devnet" target="_blank" rel="noreferrer noopener" className="text-[13.5px] text-muted-foreground hover:text-bone">Devnet explorer</a>
          </div>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container flex flex-col gap-2 py-5 font-mono text-[11px] text-subtle sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} HandBrake</span>
          <span>Unaudited. In development. Do not deposit real funds.</span>
        </div>
      </div>
    </footer>
  );
}
