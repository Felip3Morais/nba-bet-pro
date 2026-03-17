import fs from "fs";
import path from "path";
import { type InsertTeam, type Team } from "@shared/schema";

const DB_FILE = path.join(process.cwd(), "data", "selected_teams.json");

function ensureDataFile() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([]));
  }
}

function readTeams(): Team[] {
  ensureDataFile();
  const raw = fs.readFileSync(DB_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (_e) {
    // ignore and rewrite file
  }
  fs.writeFileSync(DB_FILE, JSON.stringify([]));
  return [];
}

function writeTeams(teams: Team[]) {
  ensureDataFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(teams, null, 2));
}

export interface IStorage {
  getSelectedTeams(): Promise<Team[]>;
  addTeam(team: InsertTeam): Promise<Team>;
  removeTeam(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getSelectedTeams(): Promise<Team[]> {
    return readTeams();
  }

  async addTeam(team: InsertTeam): Promise<Team> {
    const teams = readTeams();
    const existing = teams.find((t) => t.teamId === team.teamId);
    if (existing) {
      return existing;
    }

    const id = teams.length > 0 ? Math.max(...teams.map((t) => t.id)) + 1 : 1;
    const newTeam: Team = {
      id,
      teamId: team.teamId,
      name: team.name,
      logo: team.logo,
      color: team.color,
    } as Team;
    teams.push(newTeam);
    writeTeams(teams);
    return newTeam;
  }

  async removeTeam(id: number): Promise<void> {
    const teams = readTeams();
    const filtered = teams.filter((t) => t.id !== id);
    writeTeams(filtered);
  }
}

export const storage = new DatabaseStorage();