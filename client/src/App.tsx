import { useEffect } from "react";
import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppShell } from "@/components/AppShell";
import MacroPulse from "@/pages/MacroPulse";
import AiSemis from "@/pages/AiSemis";
import Funds13F from "@/pages/Funds13F";
import Fundamentals from "@/pages/Fundamentals";

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Funds13F} />
      <Route path="/13f" component={Funds13F} />
      <Route path="/macro" component={MacroPulse} />
      <Route path="/ai" component={AiSemis} />
      <Route path="/companies" component={Fundamentals} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Project Hyperion is dark-first by design — institutional terminal aesthetic.
  // We still honor `prefers-color-scheme: light` once at load, but default to dark.
  useEffect(() => {
    const root = document.documentElement;
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    if (prefersLight) {
      // Even users with light preference get dark — terminals are dark.
      // Leave a `data-prefers-light` attribute for downstream code that wants it.
      root.dataset.prefersLight = "true";
    }
    root.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router hook={useHashLocation}>
          <AppShell>
            <AppRouter />
          </AppShell>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
