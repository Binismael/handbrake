import { useEffect, useState } from "react";
import { BellRing, Loader2, Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { useAlertChannel, useDisconnectAlerts, useTestAlert, useUpdateAlertPrefs } from "@/hooks/use-alerts";
import { useSession } from "@/lib/supabase/session-context";
import { notify } from "@/lib/notify";
import type { AlertChannel } from "@/lib/supabase/types";
import { CheckInbox, EmailAlertForm } from "./EmailAlertForm";

export function AlertsCard() {
  const { status } = useSession();
  if (status !== "signed-in") {
    return (
      <Panel title="Alerts">
        <EmptyState
          className="py-6"
          icon={Lock}
          title="Sign in to get alerts"
          description="Get an email the moment a withdrawal or settings change is requested on a vault you own or guard."
        />
      </Panel>
    );
  }
  return <SignedInAlerts />;
}

function SignedInAlerts() {
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const channel = useAlertChannel(pendingEmail !== null);

  useEffect(() => {
    if (pendingEmail && channel.data?.email === pendingEmail.toLowerCase()) {
      setPendingEmail(null);
      setEditing(false);
      notify.success("Email confirmed", `Alerts will go to ${channel.data.email}.`);
    }
  }, [pendingEmail, channel.data]);

  const sent = (email: string) => {
    setPendingEmail(email);
    setEditing(false);
  };
  const changeEmail = () => {
    setPendingEmail(null);
    setEditing(true);
  };

  let body;
  if (channel.isLoading) body = <Skeleton className="h-24 rounded-lg bg-obsidian" />;
  else if (pendingEmail) body = <CheckInbox email={pendingEmail} onChange={changeEmail} />;
  else if (channel.data && !editing) body = <LinkedChannel channel={channel.data} onChangeEmail={() => setEditing(true)} />;
  else
    body = (
      <div className="flex flex-col gap-4">
        {!channel.data && (
          <div className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-obsidian/60 text-brake">
              <BellRing className="size-4" />
            </span>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              A guardian can only stop withdrawals they know about. Add your email to hear about every
              withdrawal or settings change as soon as it's requested, as owner or guardian.
            </p>
          </div>
        )}
        <EmailAlertForm
          initialEmail={channel.data?.email}
          onSent={sent}
          onCancel={channel.data ? () => setEditing(false) : undefined}
        />
      </div>
    );

  return <Panel title="Alerts">{body}</Panel>;
}

function LinkedChannel({ channel, onChangeEmail }: { channel: AlertChannel; onChangeEmail: () => void }) {
  const prefs = useUpdateAlertPrefs();
  const test = useTestAlert();
  const disconnect = useDisconnectAlerts();

  const toggle = (key: "notify_as_owner" | "notify_as_guardian", value: boolean) =>
    prefs.mutate({ [key]: value }, { onError: (e) => notify.error("Could not save", (e as Error).message) });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13.5px] text-muted-foreground">
        Alerts go to <span className="break-all text-bone">{channel.email}</span>.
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
              onSuccess: () => notify.success("Test alert sent", `Check ${channel.email}.`),
              onError: (e) => notify.error("Test alert failed", e.message),
            })
          }
        >
          {test.isPending ? <Loader2 className="animate-spin" /> : <Send />}
          Send test alert
        </Button>
        <Button size="sm" variant="ghost" onClick={onChangeEmail}>
          Change email
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={disconnect.isPending}
          onClick={() => disconnect.mutate(undefined, { onSuccess: () => notify.info("Email alerts turned off") })}
        >
          Turn off
        </Button>
      </div>
    </div>
  );
}
