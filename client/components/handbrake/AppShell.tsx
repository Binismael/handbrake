import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { FlaskConical, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useHandbrake } from "@/lib/handbrake-context";
import { CLUSTERS, HANDBRAKE_CLUSTER, HANDBRAKE_PROGRAM_ID } from "@/lib/solana";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { NAV_GROUPS, findNavItem } from "./nav";
import { WalletButton } from "./WalletButton";
import { NetworkSelect } from "./NetworkSelect";
import { DevModeToggle } from "./DevModeToggle";
import { MonoLabel } from "./Label";
import { DevScenarioControls } from "./DevScenarioControls";
import { ProfileSync } from "./ProfileSync";
import { OnboardingProvider } from "@/components/onboarding/OnboardingProvider";
import { SetupGuide } from "@/components/onboarding/SetupGuide";
import { Spotlight } from "@/components/onboarding/Spotlight";
import { WelcomeDialog } from "@/components/onboarding/WelcomeDialog";
import { GuideButton } from "@/components/onboarding/GuideButton";

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-6" aria-label="App">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <MonoLabel className="px-3 pb-1.5 text-[10.5px] text-subtle">{group.label}</MonoLabel>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/app"}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "group flex h-9 items-center gap-3 rounded-md px-3 text-[13.5px] transition-colors",
                  isActive
                    ? "bg-graphite text-bone"
                    : "text-muted-foreground hover:bg-graphite/50 hover:text-bone",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn("size-4", isActive ? "text-brake" : "text-subtle group-hover:text-muted-foreground")}
                    strokeWidth={1.75}
                  />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <GuideButton onClick={onNavigate} />
      <DevModeToggle />
      <p className="px-1 font-mono text-[10.5px] leading-relaxed text-subtle">
        {HANDBRAKE_PROGRAM_ID ? (
          <>
            Program live on {CLUSTERS[HANDBRAKE_CLUSTER].label}.
            <br />
            Unaudited. Test SOL only.
          </>
        ) : (
          <>
            Program status: not deployed.
            <br />
            No funds can be protected yet.
          </>
        )}
      </p>
    </div>
  );
}

export function AppShell() {
  return (
    <OnboardingProvider>
      <AppLayout />
      <SetupGuide />
      <Spotlight />
      <WelcomeDialog />
    </OnboardingProvider>
  );
}

function AppLayout() {
  const { pathname } = useLocation();
  const { devMode } = useHandbrake();
  const [mobileOpen, setMobileOpen] = useState(false);
  const current = findNavItem(pathname);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background">
      <ProfileSync />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link to="/" aria-label="Handbrake home">
            <Logo />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav />
        </div>
        <div className="p-3">
          <SidebarFooter />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-[280px] flex-col gap-0 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center px-5">
            <Logo />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="p-3">
            <SidebarFooter onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="-ml-1 grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-graphite hover:text-bone lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <Link to="/" className="lg:hidden" aria-label="Handbrake home">
            <Logo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
          </Link>
          <h1 className="hidden font-display text-[15px] font-semibold text-bone lg:block">
            {current?.label ?? "Handbrake"}
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <NetworkSelect className="hidden sm:flex" />
            <div data-tour="wallet">
              <WalletButton />
            </div>
          </div>
        </header>

        {devMode && (
          <div className="flex flex-col gap-2 border-b border-solana/25 bg-solana/[0.07] px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <FlaskConical className="size-3.5 shrink-0 text-solana" />
              <p className="font-mono text-[11.5px] text-solana">
                Development data. Balances and withdrawals on screen are fixtures, not Solana state.
              </p>
            </div>
            <DevScenarioControls />
          </div>
        )}

        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
