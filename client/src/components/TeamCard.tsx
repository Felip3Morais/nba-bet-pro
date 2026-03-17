import React from "react";
import { motion } from "framer-motion";
import { X, TrendingUp, TrendingDown, Activity, Trophy, Filter } from "lucide-react";
import { useTeamStats } from "../hooks/use-nba";
import { useRemoveTeam } from "../hooks/use-dashboard";
import { useStatisticalFilters } from "../hooks/use-statistical-filters";
import type { Team } from "@shared/schema";

interface TeamCardProps {
  team: Team;
  index: number;
}

export function TeamCard({ team, index }: TeamCardProps) {
  // Pass stringified teamId as expected by the API endpoint
  const { data: statsData, isLoading } = useTeamStats(String(team.teamId));
  const removeTeam = useRemoveTeam();

  const handleRemove = () => {
    // Requires database ID (serial), not teamId
    removeTeam.mutate(team.id);
  };

  // Convert color to a valid CSS hex (if not already prefixed)
  const hexColor = team.color.startsWith('#') ? team.color : `#${team.color}`;

  // Apply statistical filters to raw data
  const filteredStatsData = useStatisticalFilters(statsData?.stats || []);

  // Filter for the most important stats to show in the grid (only Overall category)
  const keyStatsNames = ['wins', 'losses', 'winPercent', 'avgPointsFor', 'avgPointsAgainst', 'differential', 'gamesPlayed', 'pointsFor', 'pointsAgainst', 'streak', 'playoffSeed'];
  const displayStats = filteredStatsData?.filter(s => {
    const baseName = s.name.split(' (')[0]; // Extract base name without category
    return keyStatsNames.includes(baseName) && s.category === 'Overall';
  }) || [];

  // Friendly names for stats
  const friendlyNames: { [key: string]: string } = {
    wins: 'Vitórias',
    losses: 'Derrotas',
    winPercent: 'Aproveitamento',
    avgPointsFor: 'Pontos Marcados (Média)',
    avgPointsAgainst: 'Pontos Sofridos (Média)',
    differential: 'Diferença de Pontos',
    gamesPlayed: 'Jogos Disputados',
    pointsFor: 'Pontos Marcados (Total)',
    pointsAgainst: 'Pontos Sofridos (Total)',
    streak: 'Sequência Atual',
    playoffSeed: 'Posição nos Playoffs',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1, ease: "easeOut" }}
      className="relative group h-full"
    >
      <div 
        className="absolute -inset-0.5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-md pointer-events-none"
        style={{ background: `linear-gradient(135deg, ${hexColor}80, transparent)` }}
      />
      
      <div className="relative h-full flex flex-col glass-panel rounded-3xl p-6 overflow-hidden border-t border-l border-white/10 hover:-translate-y-1 transition-transform duration-300">
        
        {/* Decorative Background Blob */}
        <div 
          className="absolute -top-20 -right-20 w-48 h-48 rounded-full blur-[80px] opacity-20 pointer-events-none"
          style={{ backgroundColor: hexColor }}
        />

        {/* Header */}
        <div className="flex justify-between items-start mb-6 z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-black/40 flex items-center justify-center p-2 border border-white/5 shadow-inner">
              <img 
                src={team.logo} 
                alt={team.name} 
                className="w-full h-full object-contain filter drop-shadow-xl"
              />
            </div>
            <div>
              <h3 
                className="text-2xl font-display font-bold tracking-tight text-white leading-none mb-1"
                style={{ textShadow: `0 0 20px ${hexColor}40` }}
              >
                {team.name}
              </h3>
            </div>
          </div>
          <button 
            onClick={handleRemove}
            disabled={removeTeam.isPending}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-destructive/20 text-white/50 hover:text-destructive flex items-center justify-center transition-all disabled:opacity-50"
            aria-label="Remove team"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stats Content */}
        <div className="flex-1 flex flex-col justify-end z-10">
          {isLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {displayStats.map((stat, i) => {
                const baseName = stat.name.split(' (')[0];
                
                // Enhanced color coding based on statistical analysis
                let isPositive = false;
                let isNegative = false;
                let isSignificant = false;

                if (stat.filtered) {
                  switch (stat.filterType) {
                    case 'bayesian':
                      isPositive = (stat.value || 0) > 0.5;
                      isNegative = (stat.value || 0) < 0.5;
                      break;
                    case 'trend':
                      isPositive = stat.trend === 'positive' && stat.significant;
                      isNegative = stat.trend === 'negative' && stat.significant;
                      break;
                    default:
                      isPositive = ['wins', 'winPercent', 'avgPointsFor', 'differential', 'pointDifferential', 'gamesAhead', 'streak'].includes(baseName) && (stat.value || 0) > 0;
                      isNegative = ['losses', 'avgPointsAgainst', 'gamesBehind'].includes(baseName) && (stat.value || 0) > 0;
                  }
                } else {
                  isPositive = ['wins', 'winPercent', 'avgPointsFor', 'differential', 'pointDifferential', 'gamesAhead', 'streak'].includes(baseName) && (stat.value || 0) > 0;
                  isNegative = ['losses', 'avgPointsAgainst', 'gamesBehind'].includes(baseName) && (stat.value || 0) > 0;
                }
                
                let Icon = Activity;
                if (stat.filtered && stat.filterType === 'trend' && stat.significant) {
                  Icon = stat.trend === 'positive' ? TrendingUp : TrendingDown;
                } else if (['wins', 'winPercent', 'streak'].includes(baseName)) {
                  Icon = TrendingUp;
                } else if (['losses', 'gamesBehind'].includes(baseName)) {
                  Icon = TrendingDown;
                } else if (['trophy', 'playoffSeed'].includes(baseName)) {
                  Icon = Trophy;
                }

                return (
                  <div 
                    key={`${stat.name}-${i}`} 
                    className="flex flex-col p-3 rounded-xl bg-black/40 border border-white/5 relative"
                  >
                    {stat.filtered && (
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full" title={`Filtro aplicado: ${stat.filterType}`}>
                        <Filter className="w-2 h-2 text-white" />
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                      <Icon className={`w-3.5 h-3.5 ${isPositive ? 'text-emerald-400' : isNegative ? 'text-rose-400' : ''}`} />
                      <span className="text-xs uppercase tracking-wider font-semibold">
                        {friendlyNames[baseName] || baseName.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                    </div>
                    <span className="text-xl font-display font-medium text-white">
                      {stat.displayValue || stat.value || '0'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
