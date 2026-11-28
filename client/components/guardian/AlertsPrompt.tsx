import { Link } from "react-router-dom";
import { BellRing, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/handbrake/Panel";
import { useAlertChannel } from "@/hooks/use-alerts";
import { useSession } from "@/lib/supabase/session-context";

export function AlertsPrompt() {
  const { status } = useSession();
  const channel = useAlertChannel();
  if (status === "unconfigured" || channel.isLoading) return null;

  if (channel.data) {
    return (
      <Panel bodyClassName="flex items-center gap-3 px-5 py-4">
        <CheckCircle2 className="size-4 shrink-0 text-brake" />
        <p className="text-[13px] text-muted-foreground">Telegram alerts are on for vaults you guard.</p>
      </Panel>
    );
  }
  return (
    <Panel bodyClassName="flex flex-col gap-3 px-5 py-4">
      <div className="flex gap-3">
        <BellRing className="mt-0.5 size-4 shrink-0 text-hold" />
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          You only have until the timer ends to cancel. Turn on Telegram alerts so you hear about
          requests right away.
        </p>
      </div>
      <Button asChild size="sm" variant="outline" className="self-start">
        <Link to="/app/settings">Set up alerts</Link>
      </Button>
    </Panel>
  );
}
