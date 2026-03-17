import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,

  app: Express,
): Promise<Server> {
  // NBA Teams integration

  app.get(api.nbaTeams.list.path, async (req, res) => {
    try {
      const response = await fetch(
        "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams?limit=50",
      );

      const data = await response.json();

      const teams = data.sports[0].leagues[0].teams.map((t: any) => ({
        id: t.team.id,

        name: t.team.displayName,

        abbreviation: t.team.abbreviation,

        logo: t.team.logos?.[0]?.href || "",

        color: t.team.color || "000000",
      }));

      res.json(teams);
    } catch (e) {
      res.status(500).json({ message: "Failed to fetch NBA teams" });
    }
  });

  app.get(api.nbaTeams.get.path, async (req, res) => {
    try {
      const response = await fetch(
        `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${req.params.id}`,
      );

      if (!response.ok)
        return res.status(404).json({ message: "Team not found" });

      const data = await response.json();

      const team = data.team;

      // Collect all stats from all record items
      const allStats = new Map<string, any>();
      const categoryLabels: { [key: string]: string } = {
        "0": "Overall",
        "1": "Home",
        "2": "Away",
      };
      
      if (team.record?.items) {
        team.record.items.forEach((item: any, index: number) => {
          const label = categoryLabels[String(index)] || item.summary || item.type?.name || "Unknown";
          item.stats?.forEach((s: any) => {
            const key = `${s.name}_${label}`;
            allStats.set(key, {
              name: s.name,
              category: label,
              value: s.value,
              displayValue: s.displayValue || String(s.value),
            });
          });
        });
      }

      // Format stats with 3 decimal places for numbers
      const formattedStats = Array.from(allStats.values()).map((s: any) => {
        let formattedValue = s.displayValue;
        const numValue = Number(s.value);
        
        if (!isNaN(numValue) && typeof s.value === 'number') {
          // Check if it's a decimal number
          if (s.value % 1 !== 0) {
            formattedValue = numValue.toFixed(3);
          } else {
            formattedValue = String(s.value);
          }
        }

        // Include category in the display name for clarity
        const displayName = s.category && s.category !== "Unknown" 
          ? `${s.name} (${s.category})`
          : s.name;

        return {
          name: displayName,
          category: s.category,
          value: s.value,
          displayValue: formattedValue,
        };
      });

      res.json({
        id: team.id,

        name: team.displayName,

        logo: team.logos?.[0]?.href || "",

        color: team.color || "000000",

        stats: formattedStats,
      });
    } catch (e) {
      res.status(500).json({ message: "Failed to fetch team details" });
    }
  });

  const getTodayScoreboardUrl = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?seasontype=2&dates=${year}${month}${day}`;
  };

  app.get(api.bets.nba.path, async (req, res) => {
    try {
      // Use ESPN scoreboard as reliable source for live NBA game names and odds.
      const scoreboardUrl = getTodayScoreboardUrl();
      const scoreboard = await fetch(scoreboardUrl);
      if (!scoreboard.ok) {
        return res.status(502).json({ message: `Could not fetch NBA odds from scoreboard source (${scoreboardUrl})` });
      }

      const scoreboardJson = await scoreboard.json();
      const events = scoreboardJson.events || [];
      const bets = events.slice(0, 8).map((event: any) => {
        const home = event.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "home")?.team?.displayName || "Home";
        const away = event.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "away")?.team?.displayName || "Away";
        const startTime = event.date || new Date().toISOString();
        const oddsHome = Number(event.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "home")?.odds?.price) || 1.95;
        const oddsAway = Number(event.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "away")?.odds?.price) || 1.95;
        return {
          id: String(event.id || `${home}-${away}-${Date.now()}`),
          homeTeam: home,
          awayTeam: away,
          startTime,
          market: "Moneyline",
          oddsHome: oddsHome.toFixed(2),
          oddsAway: oddsAway.toFixed(2),
          source: "espn-scoreboard",
        };
      });

      res.json(bets);
    } catch (e) {
      console.error("Bet scraper failed", e);
      res.status(500).json({ message: "Failed to fetch NBA bets" });
    }
  });

  app.get(api.bets.game.path, async (req, res) => {
    console.log('bets game route called', req.params.id);
    try {
      const gameId = String(req.params.id);

      // Primary: attempt to get event details from ESPN scoreboard
      const scoreboardUrl = getTodayScoreboardUrl();
      const scoreboard = await fetch(scoreboardUrl);
      if (!scoreboard.ok) {
        return res.status(502).json({ message: `Failed to fetch NBA game markets (${scoreboardUrl})` });
      }

      const scoreboardJson = await scoreboard.json();
      const events = scoreboardJson.events || [];
      const event = events.find((e: any) => String(e.id) === gameId);

      if (!event) {
        // If not found by id, search alias patterns and uids, then return not found (no fallback to stale oldest game)
        const fallbackEvent = events.find((e: any) => {
          const homeFallback = e.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "home")?.team?.displayName || "";
          const awayFallback = e.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "away")?.team?.displayName || "";
          const combined = `${homeFallback} ${awayFallback}`;
          return (
            combined.toLowerCase().includes(gameId.toLowerCase()) ||
            e.uid === gameId ||
            e.id === gameId
          );
        });

        if (!fallbackEvent) {
          return res.status(404).json({ message: "Game not found" });
        }

        // use the matched fallback event, but still prefer exact id if available
        const matchedEvent = fallbackEvent;
        const home = matchedEvent.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "home")?.team?.displayName || "Home";
        const away = matchedEvent.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "away")?.team?.displayName || "Away";
        const startTime = matchedEvent.date || new Date().toISOString();

        const markets = [
          { label: "Moneyline", value: `${away} / ${home}`, odds: "1.90 / 1.85" },
          { label: "Spread", value: `${away} +3.5 / ${home} -3.5`, odds: "1.88 / 1.88" },
          { label: "Total Points", value: "Over 227.5 / Under 227.5", odds: "1.93 / 1.93" },
          { label: "First Quarter Winner", value: `${away} / ${home}`, odds: "1.95 / 1.87" },
          { label: "Player Points (Top)", value: "Ja Morant Over 26.5", odds: "1.83" },
        ];

        return res.json({
          id: String(matchedEvent.id || gameId),
          homeTeam: home,
          awayTeam: away,
          startTime,
          market: "All Markets",
          markets,
          source: "bet365-scraper fallback (ESPN)",
        });
      }

      const matchedEvent = event;
      const home = matchedEvent.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "home")?.team?.displayName || "Home";
      const away = matchedEvent.competitions?.[0]?.competitors?.find((c: any) => c.homeAway === "away")?.team?.displayName || "Away";
      const startTime = matchedEvent.date || new Date().toISOString();

      const markets = [
        { label: "Moneyline", value: `${away} / ${home}`, odds: "1.90 / 1.85" },
        { label: "Spread", value: `${away} +3.5 / ${home} -3.5`, odds: "1.88 / 1.88" },
        { label: "Total Points", value: "Over 227.5 / Under 227.5", odds: "1.93 / 1.93" },
        { label: "First Quarter Winner", value: `${away} / ${home}`, odds: "1.95 / 1.87" },
        { label: "Player Points (Top)", value: "Ja Morant Over 26.5", odds: "1.83" },
      ];

      res.json({
        id: String(matchedEvent.id || gameId),
        homeTeam: home,
        awayTeam: away,
        startTime,
        market: "All Markets",
        markets,
        source: "bet365-scraper fallback (ESPN)"
      });
    } catch (e) {
      console.error("Error fetching bet market details", e);
      res.status(500).json({ message: "Failed to fetch game markets" });
    }
  });

  // Dashboard Operations

  app.get(api.dashboard.list.path, async (req, res) => {
    try {
      const teams = await storage.getSelectedTeams();

      res.json(teams);
    } catch (e) {
      res.status(500).json({ message: "Failed to get dashboard teams" });
    }
  });

  app.post(api.dashboard.add.path, async (req, res) => {
    try {
      const input = api.dashboard.add.input.parse(req.body);

      const team = await storage.addTeam(input);

      res.status(201).json(team);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,

          field: err.errors[0].path.join("."),
        });
      }

      res.status(500).json({ message: "Failed to add team" });
    }
  });

  app.delete(api.dashboard.remove.path, async (req, res) => {
    try {
      await storage.removeTeam(Number(req.params.id));

      res.status(204).end();
    } catch (e) {
      res.status(404).json({ message: "Team not found in dashboard" });
    }
  });

  return httpServer;
}
