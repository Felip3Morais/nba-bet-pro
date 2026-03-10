import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { InsertTeam } from "@shared/schema";

export function useDashboardTeams() {
  return useQuery({
    queryKey: [api.dashboard.list.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch dashboard teams");
      const data = await res.json();
      return api.dashboard.list.responses[200].parse(data);
    },
  });
}

export function useAddTeam() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (team: InsertTeam) => {
      const res = await fetch(api.dashboard.add.path, {
        method: api.dashboard.add.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(team),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.dashboard.add.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to add team");
      }
      
      return api.dashboard.add.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dashboard.list.path] });
    },
  });
}

export function useRemoveTeam() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.dashboard.remove.path, { id });
      const res = await fetch(url, {
        method: api.dashboard.remove.method,
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to remove team");
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dashboard.list.path] });
    },
  });
}
