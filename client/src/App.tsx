import React from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "./pages/Dashboard";

declare global {
  interface Window {
    api?: {
      minimize: () => void;
      maximizeRestore: () => void;
      close: () => void;
      isMaximized: () => Promise<boolean>;
      onMaximize: (cb: () => void) => void;
      onUnmaximize: (cb: () => void) => void;
    };
  }
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard}/>
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [isMaximized, setIsMaximized] = React.useState(false);

  React.useEffect(() => {
    if (!window.api) return;
    window.api.isMaximized().then(setIsMaximized).catch(() => {});
    window.api.onMaximize(() => setIsMaximized(true));
    window.api.onUnmaximize(() => setIsMaximized(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-3 py-2 backdrop-blur-xl bg-white/10 border-b border-white/15 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-slate-200/90" style={{ WebkitAppRegion: 'drag' }}>
          <span>NBA Bet Pro</span>
        </div>
        <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
          <button onClick={() => window.api?.minimize()} className="h-8 w-8 rounded-sm bg-white/10 hover:bg-white/20 text-slate-200 text-sm transition">_</button>
          <button onClick={() => window.api?.maximizeRestore()} className="h-8 w-8 rounded-sm bg-white/10 hover:bg-white/20 text-slate-200 text-sm transition">{isMaximized ? '🗗' : '▢'}</button>
          <button onClick={() => window.api?.close()} className="h-8 w-8 rounded-sm bg-red-500/20 hover:bg-red-500/40 text-red-100 text-sm transition">×</button>
        </div>
      </div>
      <div className="pt-11">
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </QueryClientProvider>
      </div>
    </div>
  );
}

export default App;
