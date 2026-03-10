import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const selectedTeams = pgTable("selected_teams", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").notNull().unique(),
  name: text("name").notNull(),
  logo: text("logo").notNull(),
  color: text("color").notNull(),
});

export const insertTeamSchema = createInsertSchema(selectedTeams).omit({ id: true });

export type Team = typeof selectedTeams.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;