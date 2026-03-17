import React, { useEffect, useState } from "react";
import { LayoutDashboard, AlertCircle, TrendingUp, RefreshCw, Terminal } from "lucide-react";
import { motion } from "framer-motion";
import { TeamSearch } from "../components/TeamSearch";
import { TeamCard } from "../components/TeamCard";
import { BetCalculator } from "../components/BetCalculator";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/ui/tooltip";
import { useDashboardTeams, useAddTeam } from "../hooks/use-dashboard";
import { useNbaTeams } from "../hooks/use-nba";

interface BetItem {
  id: string;
  homeTeam: string;
  awayTeam: string;
  startTime: string;
  market: string;
  oddsHome: string;
  oddsAway: string;
  source: string;
}

interface BetGameDetails {
  id: string;
  homeTeam: string;
  awayTeam: string;
  startTime: string;
  market: string;
  markets: Array<{ label: string; value: string; odds: string }>;
  source: string;
}

export default function Dashboard() {
  const { data: teams, isLoading, error } = useDashboardTeams();
  const addTeam = useAddTeam();
  const { data: nbaTeams } = useNbaTeams();
  const [bets, setBets] = useState<BetItem[]>([]);
  const [betsLoading, setBetsLoading] = useState(false);
  const [betsError, setBetsError] = useState<string | null>(null);
  const [selectedGame, setSelectedGame] = useState<BetGameDetails | null>(null);
  const [selectedGameLoading, setSelectedGameLoading] = useState(false);
  const [selectedGameError, setSelectedGameError] = useState<string | null>(null);
  const [teamStatsCache, setTeamStatsCache] = useState<Record<string, any>>({});

  const loadBets = async () => {
    try {
      setBetsLoading(true);
      setBetsError(null);
      const res = await fetch("/api/bets/nba", { credentials: "include" });
      if (!res.ok) {
        throw new Error("Falha ao carregar apostas");
      }
      const data = (await res.json()) as BetItem[];
      setBets(data);
    } catch (err) {
      console.error(err);
      setBetsError("Não foi possível carregar apostas NBA no momento.");
    } finally {
      setBetsLoading(false);
    }
  };

  const loadGameDetails = async (gameId: string) => {
    try {
      setSelectedGameLoading(true);
      setSelectedGameError(null);
      const res = await fetch(`/api/bets/nba/${encodeURIComponent(gameId)}`, { credentials: "include" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.message || "Falha ao carregar mercados do jogo");
      }
      const data = (await res.json()) as BetGameDetails;
      setSelectedGame(data);
    } catch (err) {
      console.error(err);
      setSelectedGameError("Não foi possível carregar os mercados desse jogo.");
      setSelectedGame(null);
    } finally {
      setSelectedGameLoading(false);
    }
  };

  const findTeamByName = (name: string) => {
    if (!nbaTeams) return undefined;
    const normalized = name.toLowerCase().replace(/\s+/g, "");
    return nbaTeams.find((team) => {
      const teamName = team.name.toLowerCase().replace(/\s+/g, "");
      const teamAbbr = team.abbreviation.toLowerCase().replace(/\s+/g, "");
      const query = name.toLowerCase().replace(/\s+/g, "");
      return (
        teamName === query ||
        teamAbbr === query ||
        teamName.includes(query) ||
        query.includes(teamName) ||
        teamAbbr.includes(query)
      );
    });
  };

  const fetchTeamStats = async (teamId: string) => {
    if (teamStatsCache[teamId]) return teamStatsCache[teamId];
    try {
      const res = await fetch(`/api/nba/teams/${teamId}`, { credentials: "include" });
      if (!res.ok) return null;
      const data = await res.json();
      setTeamStatsCache((prev) => ({ ...prev, [teamId]: data }));
      return data;
    } catch {
      return null;
    }
  };

  const parseOddsDecimal = (odds: string | number | null | undefined): number => {
    if (odds === null || odds === undefined) return 1.95;
    if (typeof odds === "number" && Number.isFinite(odds) && odds > 1) return odds;
    const text = String(odds).trim();
    if (!text) return 1.95;
    const american = text.match(/^([+-])(\d+)$/);
    if (american) {
      const sign = american[1];
      const value = Number(american[2]);
      if (value > 0) return sign === "+" ? 1 + value / 100 : 1 + 100 / value;
    }
    const decimal = Number(text);
    if (Number.isFinite(decimal) && decimal > 1) return decimal;
    return 1.95;
  };

  const getTeamProfile = (stats: any) => {
    if (!stats?.stats) return {
      winPercent: 0.5,
      differential: 0,
      streak: 0,
      pace: 98,
      offRating: 100,
      defRating: 100,
    };
    const find = (query: string) => {
      const item = stats.stats.find((s: any) => String(s.name).toLowerCase().includes(query.toLowerCase()));
      return Number(item?.value) || 0;
    };
    return {
      winPercent: find("winPercent") || (find("wins") / Math.max(find("gamesPlayed"), 1)) || 0.5,
      differential: find("differential") || 0,
      streak: find("streak") || 0,
      pace: find("pace") || 98,
      offRating: find("offensiveRating") || find("offRating") || 100,
      defRating: find("defensiveRating") || find("defRating") || 100,
      pointsFor: find("avgPointsFor") || find("pointsFor") || 100,
      pointsAgainst: find("avgPointsAgainst") || find("pointsAgainst") || 100,
    };
  };

  const getTeamStatsForBetting = (stats: any) => {
    if (!stats?.stats) return null;
    const find = (query: string) => {
      const item = stats.stats.find((s: any) => String(s.name).toLowerCase().includes(query.toLowerCase()));
      return Number(item?.value) || 0;
    };
    return {
      winPercent: find("winPercent") || (find("wins") / Math.max(find("gamesPlayed"), 1)) || 0.5,
      avgPointsFor: find("avgPointsFor") || find("pointsFor") / Math.max(find("gamesPlayed"), 1) || 110,
      avgPointsAgainst: find("avgPointsAgainst") || find("pointsAgainst") / Math.max(find("gamesPlayed"), 1) || 110,
      differential: find("differential") || 0,
      streak: find("streak") || 0,
      pace: find("pace") || 98,
      offensiveRating: find("offensiveRating") || find("offRating") || 100,
      defensiveRating: find("defensiveRating") || find("defRating") || 100,
      pointsFor: find("pointsFor") || find("avgPointsFor") * find("gamesPlayed") || 110 * find("gamesPlayed"),
      pointsAgainst: find("pointsAgainst") || find("avgPointsAgainst") * find("gamesPlayed") || 110 * find("gamesPlayed"),
      gamesPlayed: find("gamesPlayed") || 1,
    };
  };

  const strengthFromStats = (stats: any) => {
    const profile = getTeamProfile(stats);
    const base = 0.45 + (profile.winPercent - 0.5) * 0.2;
    const net = Math.tanh((profile.offRating - profile.defRating) / 20) * 0.2;
    const pace = Math.tanh((profile.pace - 98) / 20) * 0.1;
    const streak = Math.tanh(profile.streak / 10) * 0.1;
    return Math.min(0.99, Math.max(0.01, base + net + pace + streak));
  };

  const normalCdf = (x: number) => {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  };

  const probabilityMoneyline = (homeStrength: number, awayStrength: number, line?: string) => {
    const homeLogit = Math.log(homeStrength / (1 - homeStrength));
    const awayLogit = Math.log(awayStrength / (1 - awayStrength));
    const diff = homeLogit - awayLogit;
    const pHome = 1 / (1 + Math.exp(-0.4 * diff));
    const impliedHome = line ? getImpliedProbability(line) : 1 - pHome;
    return { home: pHome, away: 1 - pHome, impliedHome };
  };

  const probabilitySpread = (homeStrength: number, awayStrength: number, spread: number, sd = 10) => {
    const expectedMargin = (homeStrength - awayStrength) * 16 + 2.5;
    const adaptiveSd = Math.max(8, sd + Math.abs(spread) * 0.2);
    const z = (expectedMargin - spread) / adaptiveSd;
    const pHomeCover = normalCdf(z);
    return { homeCover: pHomeCover, awayCover: 1 - pHomeCover, expectedMargin };
  };

  const probabilityTotal = (homeStrength: number, awayStrength: number, line: number, sd = 12) => {
    const predictedTotal = (homeStrength + awayStrength) * 115;
    const adaptiveSd = Math.max(8, sd + Math.abs(predictedTotal - line) * 0.15);
    const z = (predictedTotal - line) / adaptiveSd;
    const pOver = normalCdf(z);
    return { over: pOver, under: 1 - pOver, predictedTotal };
  };

  const getImpliedProbability = (odds: string | number) => {
    const dec = parseOddsDecimal(odds);
    return 1 / dec;
  }; 

  const addMatchTeamsToDashboard = async (homeName: string, awayName: string) => {
    const homeTeam = findTeamByName(homeName);
    const awayTeam = findTeamByName(awayName);

    if (homeTeam) {
      const already = teams?.some((t) => t.teamId === Number(homeTeam.id));
      if (!already) {
        await addTeam.mutateAsync({
          teamId: Number(homeTeam.id),
          name: homeTeam.name,
          logo: homeTeam.logo,
          color: homeTeam.color,
        });
      }
    }

    if (awayTeam) {
      const already = teams?.some((t) => t.teamId === Number(awayTeam.id));
      if (!already) {
        await addTeam.mutateAsync({
          teamId: Number(awayTeam.id),
          name: awayTeam.name,
          logo: awayTeam.logo,
          color: awayTeam.color,
        });
      }
    }
  };

  const parseMarketOdds = (odds: string) => {
    const parts = odds.split("/").map((p) => p.trim());
    if (parts.length === 2) {
      return {
        first: Number(parts[0]),
        second: Number(parts[1]),
      };
    }
    const num = Number(odds);
    return { first: num || 1.9, second: num || 1.9 };
  };

  const analyzeMarket = (market: { label: string; value: string; odds: string }, home: string, away: string, homeStrength = 0.5, awayStrength = 0.5) => {
    const { first, second } = parseMarketOdds(market.odds);
    const label = market.label.toLowerCase();

    let best = home;
    let bestProb = 0.5;
    let confidence = 50;
    let edge = 0;
    let detail = "";
    let homeProb = 0.5;
    let awayProb = 0.5;
    let overProb = 0.5;
    let underProb = 0.5;
    let explanation = "";

    if (label.includes("money")) {
      const ml = probabilityMoneyline(homeStrength, awayStrength);
      const impliedHome = getImpliedProbability(first);
      const impliedAway = getImpliedProbability(second);
      const impliedNormalized = impliedHome / Math.max(impliedHome + impliedAway, 1);
      const combinedHome = Math.min(0.98, Math.max(0.02, ml.home * 0.55 + impliedNormalized * 0.45));
      const combinedAway = 1 - combinedHome;

      homeProb = combinedHome;
      awayProb = combinedAway;
      best = combinedHome > combinedAway ? home : away;
      bestProb = Math.max(combinedHome, combinedAway);
      confidence = Math.round(50 + Math.abs(combinedHome - combinedAway) * 50);
      edge = Math.round((combinedHome - impliedHome) * 10000) / 100;
      detail = `${home}: Modelo ${Math.round(ml.home * 100)}% · Odds ${Math.round(impliedHome * 100)}% · Comb ${Math.round(combinedHome * 100)}%`;
      explanation = "Moneyline: modelo de força + odds implícitas de mercado.";
    } else if (label.includes("spread")) {
      const spreadMatch = market.value.match(/([-+]?\d+\.?\d*)/);
      const spread = spreadMatch ? Number(spreadMatch[1]) : 3.5;
      const prob = probabilitySpread(homeStrength, awayStrength, spread);
      const projected = (homeStrength - awayStrength) * 16 + 2.5;
      homeProb = prob.homeCover;
      awayProb = prob.awayCover;
      best = homeProb > awayProb ? home : away;
      bestProb = Math.max(homeProb, awayProb);
      confidence = Math.round(50 + Math.abs(homeProb - awayProb) * 50);
      edge = Math.round((projected - spread) * 10) / 10;
      detail = `Pred. margem: ${projected.toFixed(1)} · Linha: ${spread.toFixed(1)} · Casa ${(homeProb * 100).toFixed(0)}%`;
      explanation = "Spread: margem projetada pelo modelo vs linha de mercado (normal cdf).";
    } else if (label.includes("total") || label.includes("over") || label.includes("under")) {
      const lineMatch = market.value.match(/(\d+\.?\d*)/);
      const line = lineMatch ? Number(lineMatch[1]) : 227.5;
      const prob = probabilityTotal(homeStrength, awayStrength, line);
      overProb = prob.over;
      underProb = prob.under;
      best = overProb > underProb ? "Over" : "Under";
      bestProb = Math.max(overProb, underProb);
      confidence = Math.round(50 + Math.abs(overProb - underProb) * 50);
      edge = Math.round((prob.predictedTotal - line) * 5) / 5;
      detail = `Pred. total: ${prob.predictedTotal.toFixed(1)} · Linha: ${line.toFixed(1)} · Over ${(overProb * 100).toFixed(0)}%`;
      explanation = "Total: projeção de pontos (eficiência+ritmo) vs linha (normal cdf).";
    } else {
      const p1raw = getImpliedProbability(String(first));
      const p2raw = getImpliedProbability(String(second));
      const total = p1raw + p2raw || 1;
      homeProb = p1raw / total;
      awayProb = p2raw / total;
      best = homeProb > awayProb ? away : home;
      bestProb = Math.max(homeProb, awayProb);
      confidence = Math.round(50 + Math.abs(homeProb - awayProb) * 50);
      edge = Math.round((confidence / 100 - bestProb) * 100 * 100) / 100;
      detail = `${home}: ${Math.round(homeProb * 100)}% · ${away}: ${Math.round(awayProb * 100)}%`;
      explanation = "Cálculo padrão via probabilidade implícita de odds.";
    }

    const riskScore = Math.min(100, Math.max(0, Math.round(confidence + Math.abs(edge) * 0.5)));
    let riskLabel = "Aposta balanceada";
    let riskClass = "text-amber-300 border-amber-300";
    if (riskScore >= 75) {
      riskLabel = "Aposta arriscada";
      riskClass = "text-rose-300 border-rose-300";
    } else if (riskScore <= 45) {
      riskLabel = "Aposta conservadora";
      riskClass = "text-emerald-300 border-emerald-300";
    }

    return {
      best,
      bestProb,
      confidence,
      edge,
      detail,
      explanation,
      odds: market.odds,
      riskScore,
      riskLabel,
      riskClass,
      homeProb,
      awayProb,
      overProb,
      underProb,
    };
  };

  const handleSelectGame = async (bet: BetItem) => {
    const home = findTeamByName(bet.homeTeam);
    const away = findTeamByName(bet.awayTeam);
    if (home) await fetchTeamStats(home.id);
    if (away) await fetchTeamStats(away.id);
    await loadGameDetails(bet.id);
    void addMatchTeamsToDashboard(bet.homeTeam, bet.awayTeam);
  };

  const analyzeGame = (bet: BetItem) => {
    const home = findTeamByName(bet.homeTeam);
    const away = findTeamByName(bet.awayTeam);
    const homeStats = home ? teamStatsCache[home.id] : null;
    const awayStats = away ? teamStatsCache[away.id] : null;
    const homeStrength = homeStats ? strengthFromStats(homeStats) : getImpliedProbability(bet.oddsHome);
    const awayStrength = awayStats ? strengthFromStats(awayStats) : getImpliedProbability(bet.oddsAway);

    const ml = probabilityMoneyline(homeStrength, awayStrength);
    const moneylineFavorite = ml.home > ml.away ? bet.homeTeam : bet.awayTeam;
    const moneylineProb = Math.max(ml.home, ml.away);

    const confidence = Math.round(50 + Math.abs(ml.home - ml.away) * 50);
    const edge = Math.round((confidence / 100 - moneylineProb) * 100 * 100) / 100;
    const reasonParts = [
      `Probabilidade Home ${Math.round(ml.home * 100)}%`,
      `Probabilidade Away ${Math.round(ml.away * 100)}%`,
      homeStats ? "(baseado em stats filtrados)" : "(baseado em odds)",
    ];
    const reason = reasonParts.join(" • ");

    return {
      favorite: moneylineFavorite,
      favoriteProb: moneylineProb,
      reason,
      pHome: ml.home,
      pAway: ml.away,
      confidence,
      edge,
    };
  };

  useEffect(() => {
    void loadBets();
  }, []);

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
<Terminal className="w-5 h-5 text-primary mr-2" />
<span className="text-sm font-semibold tracking-wide uppercase text-white/80">Felipe Morais</span>
</div>
<h1 className="text-5xl md:text-6xl font-display font-bold text-white mb-6 tracking-tight">
NBA BET <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-400">PRO</span>
</h1> 
<p className="text-lg text-muted-foreground max-w-2xl mx-auto">
Pesquise por times, analise os próximos jogos e calcule decisões. Dados reais da temporada atual da NBA.
</p>
</motion.div>

{/* Search Section */}
<div className="mb-6 relative z-50">
  <TeamSearch />
</div>

{/* Live NBA Bets Card */}
<div className="relative z-20 mb-12">
  <div className="glass-panel rounded-3xl border border-white/10 p-4 sm:p-5">
    <div className="flex items-start justify-between gap-3 mb-4">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] font-bold text-primary">Dados ultilizados, powered by ESPN NBA</p>
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">Próximos jogos</h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">Desejamos a você, boa sorte!</p>
      </div>
      <button
        onClick={loadBets}
        disabled={betsLoading}
        className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/10 transition disabled:opacity-50"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        {betsLoading ? "Carregando..." : "Atualizar odds"}
      </button>
    </div>

    {betsError ? (
      <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-200">{betsError}</div>
    ) : betsLoading ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-24 rounded-xl bg-white/5 animate-pulse border border-white/10" />
        ))}
      </div>
    ) : bets.length === 0 ? (
      <div className="rounded-xl bg-slate-900/40 p-3 text-sm text-muted-foreground">Nenhum jogo de NBA encontrado ainda.</div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {bets.slice(0, 6).map((bet) => {
          const isSelected = selectedGame?.id === bet.id;
          const analysis = analyzeGame(bet);

          const homeTeam = findTeamByName(bet.homeTeam);
          const awayTeam = findTeamByName(bet.awayTeam);
          const homeColor = homeTeam?.color ? `#${homeTeam.color}` : "#1f2937";
          const awayColor = awayTeam?.color ? `#${awayTeam.color}` : "#111827";
          const start = new Date(bet.startTime);
          const todayBRDate = start.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
          const todayBRTime = start.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour12: false, hour: "2-digit", minute: "2-digit" });
          const nowBR = `${todayBRDate} ${todayBRTime}`;

          return (
                  <button
    key={bet.id}
    onClick={() => void handleSelectGame(bet)}
    className={`group relative flex flex-col w-full rounded-3xl border transition-all duration-500 p-4
      ${isSelected 
        ? "border-primary/50 bg-slate-900/90 ring-1 ring-primary/20" 
        : "border-white/10 bg-slate-950/40 hover:border-white/20 hover:bg-slate-900/60"}
    `}
  >
    {/* Efeito de Brilho de Fundo (Glow Premium) */}
    <div className="absolute inset-0 -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
      <div 
        className="absolute -top-24 -left-24 w-48 h-48 blur-[80px] rounded-full" 
        style={{ background: awayColor }} 
      />
      <div 
        className="absolute -bottom-24 -right-24 w-48 h-48 blur-[80px] rounded-full" 
        style={{ background: homeColor }} 
      />
    </div>

    {/* Header: Data/Hora */}
    <div className="flex items-center justify-between mb-4">
      <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-medium uppercase tracking-widest text-slate-400">
        {nowBR}
      </span>
      {isSelected && (
        <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
      )}
    </div>

    {/* Área dos Times */}
    <div className="relative grid grid-cols-2 gap-4 items-center">
      
      {/* Time Visitante */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <div 
            className="absolute inset-0 blur-xl opacity-20 group-hover:opacity-40 transition-opacity"
            style={{ backgroundColor: awayColor }}
          />
          <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center p-3 shadow-2xl transition-transform group-hover:scale-110 duration-500">
            {awayTeam?.logo ? (
              <img src={awayTeam.logo} alt={awayTeam.name} className="w-full h-full object-contain" />
            ) : (
              <span className="text-xl font-bold text-white/20">A</span>
            )}
          </div>
        </div>
        <span className="text-[12px] font-bold text-slate-200 text-center line-clamp-1 uppercase tracking-tight">
          {bet.awayTeam}
        </span>
      </div>

      {/* Time Casa */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <div 
            className="absolute inset-0 blur-xl opacity-20 group-hover:opacity-40 transition-opacity"
            style={{ backgroundColor: homeColor }}
          />
          <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center p-3 shadow-2xl transition-transform group-hover:scale-110 duration-500">
            {homeTeam?.logo ? (
              <img src={homeTeam.logo} alt={homeTeam.name} className="w-full h-full object-contain" />
            ) : (
              <span className="text-xl font-bold text-white/20">H</span>
            )}
          </div>
        </div>
        <span className="text-[12px] font-bold text-slate-200 text-center line-clamp-1 uppercase tracking-tight">
          {bet.homeTeam}
        </span>
      </div>

      {/* Divisor Central (O "X") */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[120%]">
        <span className="text-[10px] font-black italic text-white/10 group-hover:text-primary/40 transition-colors">VS</span>
      </div>
    </div>

    {/* Footer Info */}
    <div className="mt-6 pt-3 border-t border-white/5 text-center">
      <p className="text-[10px] text-slate-500 group-hover:text-slate-300 transition-colors">
        Análise de probabilidade disponível
      </p>
    </div>

    {/* Brilho de borda superior (Inner Glow) */}
    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
  </button>
          );
        })}
      </div>
    )}

    {selectedGame && (
      <div className="mt-4">
        {(() => {
          const homeTeam = findTeamByName(selectedGame.homeTeam);
          const awayTeam = findTeamByName(selectedGame.awayTeam);
          const homeStats = homeTeam ? getTeamStatsForBetting(teamStatsCache[homeTeam.id]) : null;
          const awayStats = awayTeam ? getTeamStatsForBetting(teamStatsCache[awayTeam.id]) : null;

          return (
            <BetCalculator
              homeTeam={{ name: selectedGame.homeTeam, stats: homeStats }}
              awayTeam={{ name: selectedGame.awayTeam, stats: awayStats }}
            />
          );
        })()}
      </div>
    )}
  </div>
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