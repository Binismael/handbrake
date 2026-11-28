import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/session-context";
import type { AlertChannel } from "@/lib/supabase/types";

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

const FUNCTION_ERRORS: Record<string, string> = {
  email_not_configured: "Email alerts aren't set up on the server yet.",
  not_linked: "Add your email first.",
  unauthorized: "Sign in again to continue.",
  invalid_email: "That doesn't look like a valid email address.",
  resend_cooldown: "Please wait a minute before requesting another link.",
  too_many_requests: "Too many links requested. Try again in an hour.",
  send_failed: "The email couldn't be sent. Check the address and try again.",
  invalid_or_expired: "This link is invalid or has expired. Request a new one from Settings.",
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
    refetchInterval: poll ? 5000 : false,
    queryFn: async (): Promise<AlertChannel | null> => {
      const { data, error } = await db().from("alert_channels").select("*").eq("user_id", userId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSendVerification() {
  return useMutation({ mutationFn: (email: string) => invoke<{ ok: true }>("email-link", { email }) });
}

export function useVerifyEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => invoke<{ email: string }>("email-verify", { token }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alert-channel"] }),
  });
}

export function useTestAlert() {
  return useMutation({ mutationFn: () => invoke<{ ok: true }>("email-link", { action: "test" }) });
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

export function useDisconnectAlerts() {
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
