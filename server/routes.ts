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
