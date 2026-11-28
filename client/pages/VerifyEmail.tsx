import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, Loader2, MailCheck, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/handbrake/Logo";
import { useVerifyEmail } from "@/hooks/use-alerts";

const tokenFrom = (hash: string) => new URLSearchParams(hash.slice(1)).get("token");

export default function VerifyEmail() {
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState(() => tokenFrom(hash));
  const verify = useVerifyEmail();
  const resetVerify = verify.reset;

  useEffect(() => {
    const next = tokenFrom(hash);
    if (!next) return;
    setToken(next);
    resetVerify();
    // Drop the token from the address bar so it isn't kept in history or shared by accident.
    navigate(pathname, { replace: true });
  }, [hash, pathname, navigate, resetVerify]);

  let icon = <MailCheck className="size-6 text-brake" />;
  let title = "Confirm email alerts";
  let text = "Confirm to get an email whenever a withdrawal or settings change is requested on your vaults.";
  if (!token) {
    icon = <TriangleAlert className="size-6 text-hold" />;
    title = "This link is incomplete";
    text = "Open the link from your email again, or request a new one from Settings.";
  } else if (verify.isSuccess) {
    icon = <CheckCircle2 className="size-6 text-brake" />;
    title = "Email alerts are on";
    text = `Alerts will go to ${verify.data.email}. You can change which vaults alert you in Settings.`;
  } else if (verify.isError) {
    icon = <TriangleAlert className="size-6 text-hold" />;
    title = "Couldn't confirm";
    text = verify.error.message;
  }

  return (
    <main className="grid-lines flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <LogoMark className="h-10 w-12" />
      <div className="mt-8 flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-card/80 px-6 py-8">
        <span className="grid size-12 place-items-center rounded-full border border-border bg-obsidian/60">{icon}</span>
        <h1 className="text-2xl font-semibold text-bone">{title}</h1>
        <p className="break-words text-[14px] leading-relaxed text-muted-foreground" role="status">
          {text}
        </p>
        {token && !verify.isSuccess && !verify.isError ? (
          <Button onClick={() => verify.mutate(token)} disabled={verify.isPending} className="mt-2">
            {verify.isPending && <Loader2 className="animate-spin" />}
            Confirm email
          </Button>
        ) : (
          <Button asChild variant="outline" className="mt-2">
            <Link to="/app/settings">Go to Settings</Link>
          </Button>
        )}
      </div>
    </main>
  );
}
