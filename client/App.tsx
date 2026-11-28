import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WalletProvider } from "@/lib/wallet/WalletProvider";
import { HandbrakeProvider } from "@/lib/HandbrakeProvider";
import { SessionProvider } from "@/lib/supabase/SessionProvider";
import { AppShell } from "@/components/handbrake/AppShell";
const Index = lazy(() => import("./pages/Index"));
const Dashboard = lazy(() => import("./pages/app/Dashboard"));
const Settings = lazy(() => import("./pages/app/Settings"));
const VaultPage = lazy(() => import("./pages/app/Vault"));
const Deposit = lazy(() => import("./pages/app/Deposit"));
const Withdraw = lazy(() => import("./pages/app/Withdraw"));
const Pending = lazy(() => import("./pages/app/Pending"));
const Guardian = lazy(() => import("./pages/app/Guardian"));
const Activity = lazy(() => import("./pages/app/Activity"));
const NotFound = lazy(() => import("./pages/NotFound"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <WalletProvider>
      <SessionProvider>
      <HandbrakeProvider>
        <TooltipProvider>
          <Toaster />
          <BrowserRouter
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          >
            <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/app" element={<AppShell />}>
                <Route index element={<Dashboard />} />
                <Route path="settings" element={<Settings />} />
                <Route path="vault" element={<VaultPage />} />
                <Route path="deposit" element={<Deposit />} />
                <Route path="withdraw" element={<Withdraw />} />
                <Route path="pending" element={<Pending />} />
                <Route path="guardian" element={<Guardian />} />
                <Route path="activity" element={<Activity />} />
              </Route>
              <Route path="/verify-email" element={<VerifyEmail />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </HandbrakeProvider>
      </SessionProvider>
    </WalletProvider>
  </QueryClientProvider>
);

export default App;
