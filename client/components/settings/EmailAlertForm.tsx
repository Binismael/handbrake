import { useState, type FormEvent } from "react";
import { Loader2, Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSendVerification } from "@/hooks/use-alerts";
import { notify } from "@/lib/notify";

interface Props {
  initialEmail?: string;
  onSent: (email: string) => void;
  onCancel?: () => void;
}

export function EmailAlertForm({ initialEmail = "", onSent, onCancel }: Props) {
  const [email, setEmail] = useState(initialEmail);
  const send = useSendVerification();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    send.mutate(value, {
      onSuccess: () => onSent(value),
      onError: (err) => notify.error("Could not send the link", err.message),
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Label htmlFor="alert-email" className="text-[12.5px] text-muted-foreground">
        Email address
      </Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="alert-email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="sm:max-w-xs"
        />
        <div className="flex gap-2">
          <Button type="submit" disabled={send.isPending || !email.trim()}>
            {send.isPending ? <Loader2 className="animate-spin" /> : <Mail />}
            Send confirmation link
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export function CheckInbox({ email, onChange }: { email: string; onChange: () => void }) {
  const resend = useSendVerification();
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-obsidian/40 p-4" role="status">
      <div className="flex gap-3">
        <MailCheck className="mt-0.5 size-4 shrink-0 text-brake" />
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          We sent a confirmation link to <span className="break-all text-bone">{email}</span>. Open it to
          turn on alerts. It expires in 1 hour. Check your spam folder if you don't see it.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={resend.isPending}
          onClick={() =>
            resend.mutate(email, {
              onSuccess: () => notify.success("Link sent again", email),
              onError: (err) => notify.error("Could not resend", err.message),
            })
          }
        >
          {resend.isPending && <Loader2 className="animate-spin" />}
          Resend link
        </Button>
        <Button size="sm" variant="ghost" onClick={onChange}>
          Use a different email
        </Button>
      </div>
    </div>
  );
}
