import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WalletProvider } from "@/lib/wallet/WalletProvider";
import { HandbrakeProvider } from "@/lib/HandbrakeProvider";
import { SessionProvider } from "@/lib/supabase/SessionProvider";
import { AppShell } from "@/components/handbrake/AppShell";
import Index from "./pages/Index";
import Dashboard from "./pages/app/Dashboard";
import Settings from "./pages/app/Settings";
import VaultPage from "./pages/app/Vault";
import Deposit from "./pages/app/Deposit";
import Withdraw from "./pages/app/Withdraw";
import Pending from "./pages/app/Pending";
import Guardian from "./pages/app/Guardian";
import Activity from "./pages/app/Activity";
import NotFound from "./pages/NotFound";
import VerifyEmail from "./pages/VerifyEmail";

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
          </BrowserRouter>
        </TooltipProvider>
      </HandbrakeProvider>
      </SessionProvider>
    </WalletProvider>
  </QueryClientProvider>
);

export default App;
