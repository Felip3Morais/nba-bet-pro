import React from "react";
import { LayoutDashboard, AlertCircle, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { TeamSearch } from "../components/TeamSearch";
import { TeamCard } from "../components/TeamCard";
import { useDashboardTeams } from "../hooks/use-dashboard";

export default function Dashboard() {
  const { data: teams, isLoading, error } = useDashboardTeams();

  return (
    <div className="min-h-screen pb-24 pt-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header Section */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-16"
      >
        <div className="inline-flex items-center justify-center p-2 mb-4 rounded-2xl bg-white/5 border border-white/10">
          <TrendingUp className="w-5 h-5 text-primary mr-2" />
          <span className="text-sm font-semibold tracking-wide uppercase text-white/80">Pro Analytics</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-display font-bold text-white mb-6 tracking-tight">
          NBA Team <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-400">Dashboard</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Search and build your custom grid to track real-time statistics, performance differentials, and seasonal records.
        </p>
      </motion.div>

      {/* Search Section */}
      <div className="mb-16 relative z-50">
        <TeamSearch />
      </div>

      {/* Grid Section */}
      <div className="relative z-10">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-72 rounded-3xl bg-white/5 animate-pulse border border-white/10" />
            ))}
          </div>
        ) : error ? (
          <div className="glass-panel rounded-2xl p-8 text-center max-w-lg mx-auto">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Failed to load dashboard</h3>
            <p className="text-muted-foreground">Please try refreshing the page or check your connection.</p>
          </div>
        ) : !teams || teams.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="glass-panel rounded-3xl p-12 text-center max-w-2xl mx-auto border-dashed border-2 border-white/10 bg-white/[0.02]"
          >
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
              <LayoutDashboard className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-display font-bold text-white mb-3">Your dashboard is empty</h3>
            <p className="text-muted-foreground text-lg mb-8">
              Use the search bar above to find your favorite NBA teams and add them to your analysis grid.
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch">
            {teams.map((team, index) => (
              <TeamCard key={team.id} team={team} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
