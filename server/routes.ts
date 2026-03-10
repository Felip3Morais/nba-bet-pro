import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { calculateBayesianEstimate } from "./server/analytics";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // NBA Teams integration
  app.get('/api/teams/:id/advanced-dashboard', async (req, res) => {
    try {
      // 1. Buscar os dados do time
      const teamRes = await fetch(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${req.params.id}`);
      if (!teamRes.ok) return res.status(404).json({ message: "Team not found" });
      const teamData = await teamRes.json();

      // 2. Buscar o roster (elenco) para pegar as métricas dos jogadores
      const rosterRes = await fetch(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${req.params.id}/roster`);
      const rosterData = await rosterRes.json();

      // Achatar a lista de jogadores (ofensivos, defensivos, etc)
      const players = rosterData.athletes.flatMap((category: any) => category.items);

      // MOCK: Valores da liga (Idealmente, você buscaria isso da API e faria um cache diário no seu banco SQLite)
      const LEAGUE_PRIORS = {
        points: 11.5,
        assists: 2.5,
        rebounds: 4.0
      };

      // 3. Processar e Limpar os Dados dos Jogadores
      const filteredRoster = players.map((player: any) => {
        // Procurando estatísticas específicas na bagunça da API da ESPN
        const getStat = (name: string) => 
          parseFloat(player.stats?.find((s: any) => s.name === name)?.value || "0");

        const gamesPlayed = getStat('gamesPlayed');
        const rawPpg = getStat('pointsPerGame');
        const rawApg = getStat('assistsPerGame');

        // 4. Aplicando o Filtro Bayesiano
        const bayesianPpg = calculateBayesianEstimate(rawPpg, LEAGUE_PRIORS.points, gamesPlayed, 15);
        const bayesianApg = calculateBayesianEstimate(rawApg, LEAGUE_PRIORS.assists, gamesPlayed, 10);

        return {
          id: player.id,
          name: player.fullName,
          position: player.position?.abbreviation,
          gamesPlayed,
          metrics: {
            points: {
              raw: rawPpg,
              bayesianValue: Number(bayesianPpg.toFixed(1)),
              // Indicador de "Sorte/Azar" ou "Super-performance"
              variance: Number((rawPpg - bayesianPpg).toFixed(1)) 
            },
            assists: {
              raw: rawApg,
              bayesianValue: Number(bayesianApg.toFixed(1))
            }
          }
        };
      }).filter((p: any) => p.gamesPlayed > 0); // Filtra quem não jogou

      // Ordenar pelos jogadores de maior impacto preditivo
      filteredRoster.sort((a, b) => b.metrics.points.bayesianValue - a.metrics.points.bayesianValue);

      res.json({
        team: {
          id: teamData.team.id,
          name: teamData.team.displayName,
          color: teamData.team.color,
        },
        // Retorna apenas o Top 5 (Starting Five / Principais peças) para o Card do Dashboard
        corePlayers: filteredRoster.slice(0, 5) 
      });

    } catch (e) {
      console.error(e);
      res.status(500).json({ message: "Failed to fetch advanced metrics" });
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
          field: err.errors[0].path.join('.'),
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