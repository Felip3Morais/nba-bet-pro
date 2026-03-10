import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useNbaTeams() {
  return useQuery({
    queryKey: [api.nbaTeams.list.path],
    queryFn: async () => {
      const res = await fetch(api.nbaTeams.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch NBA teams");
      const data = await res.json();
      return api.nbaTeams.list.responses[200].parse(data);
    },
    staleTime: 1000 * 60 * 60, // Data rarely changes, cache for an hour
  });
}

export function useTeamStats(id: string) {
  return useQuery({
    queryKey: [api.nbaTeams.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.nbaTeams.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) throw new Error("Team stats not found");
      if (!res.ok) throw new Error("Failed to fetch team stats");
      const data = await res.json();
      return api.nbaTeams.get.responses[200].parse(data);
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // Cache stats for 5 minutes
  });
}
