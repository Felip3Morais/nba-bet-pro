import { z } from 'zod';
import { insertTeamSchema, teamSchema } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  nbaTeams: {
    list: {
      method: 'GET' as const,
      path: '/api/nba/teams' as const,
      responses: {
        200: z.array(z.object({
          id: z.string(),
          name: z.string(),
          abbreviation: z.string(),
          logo: z.string(),
          color: z.string(),
        })),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/nba/teams/:id' as const,
      responses: {
        200: z.object({
          id: z.string(),
          name: z.string(),
          logo: z.string(),
          color: z.string(),
          stats: z.array(z.object({
            name: z.string(),
            category: z.string().optional(),
            value: z.number().optional(),
            displayValue: z.string().optional()
          }))
        }),
        404: errorSchemas.notFound,
      }
    }
  },
  dashboard: {
    list: {
      method: 'GET' as const,
      path: '/api/dashboard/teams' as const,
      responses: {
        200: z.array(teamSchema),
      }
    },
    add: {
      method: 'POST' as const,
      path: '/api/dashboard/teams' as const,
      input: insertTeamSchema,
      responses: {
        201: teamSchema,
        400: errorSchemas.validation,
      }
    },
    remove: {
      method: 'DELETE' as const,
      path: '/api/dashboard/teams/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      }
    }
  },
  bets: {
    nba: {
      method: 'GET' as const,
      path: '/api/bets/nba' as const,
      responses: {
        200: z.array(z.object({
          id: z.string(),
          homeTeam: z.string(),
          awayTeam: z.string(),
          startTime: z.string(),
          market: z.string(),
          oddsHome: z.string(),
          oddsAway: z.string(),
          source: z.string(),
        })),
      }
    },
    game: {
      path: '/api/bets/nba/:id' as const,
      method: 'GET' as const,
      responses: {
        200: z.object({
          id: z.string(),
          homeTeam: z.string(),
          awayTeam: z.string(),
          startTime: z.string(),
          market: z.string(),
          markets: z.array(z.object({
            label: z.string(),
            value: z.string(),
            odds: z.string(),
          })),
          source: z.string(),
        }),
        404: errorSchemas.notFound,
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}