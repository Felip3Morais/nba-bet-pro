import { db } from "./db";
import { selectedTeams, type InsertTeam, type Team } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getSelectedTeams(): Promise<Team[]>;
  addTeam(team: InsertTeam): Promise<Team>;
  removeTeam(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getSelectedTeams(): Promise<Team[]> {
    return await db.select().from(selectedTeams);
  }

  async addTeam(team: InsertTeam): Promise<Team> {
    const [inserted] = await db.insert(selectedTeams).values(team).onConflictDoNothing().returning();
    if (!inserted) {
      const [existing] = await db.select().from(selectedTeams).where(eq(selectedTeams.teamId, team.teamId));
      return existing;
    }
    return inserted;
  }

  async removeTeam(id: number): Promise<void> {
    await db.delete(selectedTeams).where(eq(selectedTeams.id, id));
  }
}

export const storage = new DatabaseStorage();