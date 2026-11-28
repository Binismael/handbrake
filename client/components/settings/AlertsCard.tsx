import { useEffect, useState } from "react";
import { BellRing, Loader2, Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import {
  useAlertChannel,
  useDisconnectTelegram,
  useTelegramLink,
  useTestAlert,
  useUpdateAlertPrefs,
} from "@/hooks/use-alerts";
import { useSession } from "@/lib/supabase/session-context";
import { notify } from "@/lib/notify";
import type { AlertChannel } from "@/lib/supabase/types";

export function AlertsCard() {
  const { status } = useSession();
  if (status !== "signed-in") {
    return (
      <Panel title="Alerts">
        <EmptyState
          className="py-6"
          icon={Lock}
          title="Sign in to get alerts"
          description="Get a Telegram message the moment a withdrawal or settings change is requested on a vault you own or guard."
        />
      </Panel>
    );
  }
  return <SignedInAlerts />;
}

function SignedInAlerts() {
  const [waiting, setWaiting] = useState(false);
  const channel = useAlertChannel(waiting);
  const link = useTelegramLink();

  useEffect(() => {
    if (!waiting) return;
    if (channel.data) {
      setWaiting(false);
      notify.success("Telegram connected", "Alerts will arrive in your chat with the HandBrake bot.");
      return;
    }
    const id = setTimeout(() => setWaiting(false), 3 * 60 * 1000);
    return () => clearTimeout(id);
  }, [waiting, channel.data]);

  const connect = () => {
    // Open synchronously so the browser doesn't treat it as an unrequested pop-up.
    const tab = window.open("", "_blank");
    link.mutate(undefined, {
      onSuccess: ({ url }) => {
        if (tab) tab.location.href = url;
        else window.location.href = url;
        setWaiting(true);
      },
      onError: (err) => {
        tab?.close();
        notify.error("Could not connect Telegram", err.message);
      },
    });
  };

  return (
    <Panel title="Alerts">
      {channel.isLoading ? (
        <Skeleton className="h-24 rounded-lg bg-obsidian" />
      ) : channel.data ? (
        <LinkedChannel channel={channel.data} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-obsidian/60 text-brake">
              <BellRing className="size-4" />
            </span>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              A guardian can only stop withdrawals they know about. Connect Telegram to get a message
              as soon as a withdrawal or settings change is requested, as owner or guardian.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={connect} disabled={link.isPending || waiting}>
              {link.isPending || waiting ? <Loader2 className="animate-spin" /> : <Send />}
              {waiting ? "Waiting for Telegram…" : "Connect Telegram"}
            </Button>
            {waiting && (
              <p className="text-[12.5px] text-subtle">Press Start in the Telegram chat that just opened.</p>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

function LinkedChannel({ channel }: { channel: AlertChannel }) {
  const prefs = useUpdateAlertPrefs();
  const test = useTestAlert();
  const disconnect = useDisconnectTelegram();

  const toggle = (key: "notify_as_owner" | "notify_as_guardian", value: boolean) =>
    prefs.mutate({ [key]: value }, { onError: (e) => notify.error("Could not save", (e as Error).message) });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13.5px] text-muted-foreground">
        Connected to Telegram
        {channel.telegram_username && (
          <>
            {" "}as <span className="font-mono text-bone">@{channel.telegram_username}</span>
          </>
        )}
        .
      </p>
      <div className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {(
          [
            ["notify_as_guardian", "Vaults I guard", "Withdrawals and settings changes you can cancel."],
            ["notify_as_owner", "Vaults I own", "Know immediately if someone uses your key."],
          ] as const
        ).map(([key, title, hint]) => (
          <label key={key} className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
            <span>
              <span className="block text-[13.5px] text-bone">{title}</span>
              <span className="block text-[12px] text-subtle">{hint}</span>
            </span>
            <Switch checked={channel[key]} onCheckedChange={(v) => toggle(key, v)} disabled={prefs.isPending} />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={test.isPending}
          onClick={() =>
            test.mutate(undefined, {
              onSuccess: () => notify.success("Test alert sent", "Check your Telegram chat."),
              onError: (e) => notify.error("Test alert failed", e.message),
            })
          }
        >
          {test.isPending ? <Loader2 className="animate-spin" /> : <Send />}
          Send test alert
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={disconnect.isPending}
          onClick={() => disconnect.mutate(undefined, { onSuccess: () => notify.info("Telegram disconnected") })}
        >
          Disconnect
        </Button>
      </div>
    </div>
  );
}
