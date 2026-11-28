import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/session-context";
import type { AlertChannel } from "@/lib/supabase/types";

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

const FUNCTION_ERRORS: Record<string, string> = {
  telegram_not_configured: "Telegram alerts aren't set up on the server yet.",
  not_linked: "Connect Telegram first.",
  unauthorized: "Sign in again to continue.",
  invalid_app_url: "Alerts need the app to run on an https address.",
};

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().functions.invoke(name, { body });
  if (error) {
    const payload = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(FUNCTION_ERRORS[payload?.error] ?? "Could not reach the alerts service.");
  }
  return data as T;
}

export function useAlertChannel(poll = false) {
  const { session } = useSession();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["alert-channel", userId],
    enabled: !!userId,
    refetchInterval: poll ? 3000 : false,
    queryFn: async (): Promise<AlertChannel | null> => {
      const { data, error } = await db().from("alert_channels").select("*").eq("user_id", userId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useTelegramLink() {
  return useMutation({
    mutationFn: () =>
      invoke<{ url: string; botUsername: string }>("telegram-link", { appUrl: window.location.origin }),
  });
}

export function useTestAlert() {
  return useMutation({ mutationFn: () => invoke<{ ok: true }>("telegram-link", { action: "test" }) });
}

export function useUpdateAlertPrefs() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: { notify_as_owner?: boolean; notify_as_guardian?: boolean }) => {
      const { data, error } = await db()
        .from("alert_channels")
        .update(patch)
        .eq("user_id", session!.user.id)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => qc.setQueryData(["alert-channel", row.user_id], row),
  });
}

export function useDisconnectTelegram() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await db().from("alert_channels").delete().eq("user_id", session!.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.setQueryData(["alert-channel", session?.user.id], null),
  });
}

/** Asks the server to check for new events now instead of waiting for the next minute. */
export function pokeAlerts() {
  if (!supabase) return;
  void supabase.functions.invoke("guardian-alerts", { body: {} }).catch(() => undefined);
}
