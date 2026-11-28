import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/session-context";
import type { Profile, VaultLabel } from "@/lib/supabase/types";
import type { ClusterId } from "@/lib/solana";

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export function useProfile() {
  const { session } = useSession();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await db()
        .from("profiles")
        .select("*")
        .eq("id", userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export interface ProfileUpdate {
  display_name?: string | null;
  preferred_cluster?: Extract<ClusterId, "devnet" | "testnet">;
}

export function useUpdateProfile() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: ProfileUpdate) => {
      const { data, error } = await db()
        .from("profiles")
        .update(patch)
        .eq("id", session!.user.id)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (profile) => qc.setQueryData(["profile", profile.id], profile),
  });
}

export function useVaultLabels() {
  const { session } = useSession();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["vault-labels", userId],
    enabled: !!userId,
    queryFn: async (): Promise<VaultLabel[]> => {
      const { data, error } = await db()
        .from("vault_labels")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export interface VaultLabelInput {
  cluster: ClusterId;
  vault_address: string;
  label: string;
  note?: string | null;
}

export function useSaveVaultLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: VaultLabelInput & { id?: string }) => {
      const query = input.id
        ? db()
            .from("vault_labels")
            .update({ label: input.label, note: input.note ?? null })
            .eq("id", input.id)
        : db().from("vault_labels").insert({
            cluster: input.cluster,
            vault_address: input.vault_address,
            label: input.label,
            note: input.note ?? null,
          });
      const { error } = await query;
      if (error) {
        if (error.code === "23505")
          throw new Error("You already labelled this vault on this network.");
        throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-labels"] }),
  });
}

export function useDeleteVaultLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from("vault_labels").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-labels"] }),
  });
}
