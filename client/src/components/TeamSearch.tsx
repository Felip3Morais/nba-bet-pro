import React, { useState, useRef, useEffect } from "react";
import { Search, Plus, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNbaTeams } from "../hooks/use-nba";
import { useDashboardTeams, useAddTeam } from "../hooks/use-dashboard";

export function TeamSearch() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { data: teams, isLoading: isLoadingTeams } = useNbaTeams();
  const { data: dashboardTeams } = useDashboardTeams();
  const addTeam = useAddTeam();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTeams = teams?.filter(team => 
    team.name.toLowerCase().includes(query.toLowerCase()) ||
    team.abbreviation.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8) || [];

  const selectedTeamIds = new Set(dashboardTeams?.map(dt => dt.teamId) || []);

  const handleSelect = (team: NonNullable<typeof teams>[0]) => {
    const numericId = parseInt(team.id, 10);
    if (selectedTeamIds.has(numericId)) return;
    
    addTeam.mutate({
      teamId: numericId,
      name: team.name,
      logo: team.logo,
      color: team.color,
    });
    
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div className="relative w-full mx-auto z-50" ref={containerRef}>
      <div className="relative group max-w-4xl mx-auto">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-white transition-colors">
          <Search className="h-5 w-5" />
        </div>
        <input
          type="text"
          className="w-full pl-12 pr-4 py-4 rounded-2xl glass-input text-lg text-white placeholder:text-white/30 outline-none"
          placeholder="Search for an NBA team..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {isLoadingTeams && (
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
            <Loader2 className="h-5 w-5 animate-spin text-white/50" />
          </div>
        )}
      </div>

      <AnimatePresence>
        {isOpen && query.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute top-full left-0 right-0 mt-3 glass-panel rounded-2xl overflow-hidden"
          >
            {filteredTeams.length === 0 ? (
              <div className="px-6 py-8 text-center text-muted-foreground">
                No teams found matching "{query}"
              </div>
            ) : (
              <ul className="py-2 max-h-[400px] overflow-y-auto">
                {filteredTeams.map((team) => {
                  const isSelected = selectedTeamIds.has(parseInt(team.id, 10));
                  return (
                    <li key={team.id}>
                      <button
                        onClick={() => handleSelect(team)}
                        disabled={isSelected || addTeam.isPending}
                        className={`w-full px-4 py-3 flex items-center gap-4 hover:bg-white/5 transition-colors text-left
                          ${isSelected ? 'opacity-50 cursor-not-allowed' : ''}
                        `}
                      >
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center p-1.5"
                          style={{ backgroundColor: `#${team.color}20` }}
                        >
                          <img src={team.logo} alt={team.name} className="w-full h-full object-contain drop-shadow-lg" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-medium truncate">{team.name}</p>
                          <p className="text-sm text-muted-foreground">{team.abbreviation}</p>
                        </div>
                        {!isSelected && (
                          <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white group-hover:bg-white/10 transition-colors">
                            <Plus className="w-4 h-4" />
                          </div>
                        )}
                        {isSelected && (
                          <span className="text-xs font-medium text-muted-foreground px-2 py-1 rounded-md bg-white/5">
                            Added
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
