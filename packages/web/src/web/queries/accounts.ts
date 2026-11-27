import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export const useProfile = (enabled: boolean) => useQuery(orpc.accounts.me.queryOptions({ enabled, retry: false, refetchInterval: 60_000, refetchOnWindowFocus: true }));
export const useAccounts = () => useQuery(orpc.accounts.list.queryOptions());
export function useAccountChanges() {
  const client = useQueryClient();
  const onSuccess = () => client.invalidateQueries();
  return { create: useMutation(orpc.accounts.create.mutationOptions({ onSuccess })), update: useMutation(orpc.accounts.update.mutationOptions({ onSuccess })) };
}
