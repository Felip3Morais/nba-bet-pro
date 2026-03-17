import { z } from "zod";

export const insertTeamSchema = z.object({
  teamId: z.number(),
  name: z.string(),
  logo: z.string(),
  color: z.string(),
});

export type InsertTeam = z.infer<typeof insertTeamSchema>;

export const teamSchema = z.object({
  id: z.number(),
  teamId: z.number(),
  name: z.string(),
  logo: z.string(),
  color: z.string(),
});

export type Team = z.infer<typeof teamSchema>;