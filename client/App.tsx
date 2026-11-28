import "./global.css";

import { createRoot } from "react-dom/client";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WalletProvider } from "@/lib/wallet/WalletProvider";
import { HandbrakeProvider } from "@/lib/handbrake-context";
import { SessionProvider } from "@/lib/supabase/SessionProvider";
import { AppShell } from "@/components/handbrake/AppShell";
import { PlaceholderPage } from "@/components/handbrake/PlaceholderPage";
import Index from "./pages/Index";
import Dashboard from "./pages/app/Dashboard";
import Settings from "./pages/app/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

const PLACEHOLDER_ROUTES = [
  "vault",
  "deposit",
  "withdraw",
  "pending",
  "guardian",
  "activity",
];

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
                {PLACEHOLDER_ROUTES.map((p) => (
                  <Route key={p} path={p} element={<PlaceholderPage />} />
                ))}
              </Route>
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

createRoot(document.getElementById("root")!).render(<App />);
