import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/handbrake/Panel";

export function ResultPanel({
  title,
  description,
  development,
  primary,
  onReset,
  resetLabel,
}: {
  title: string;
  description: React.ReactNode;
  development: boolean;
  primary: { to: string; label: string };
  onReset: () => void;
  resetLabel: string;
}) {
  return (
    <Panel bodyClassName="flex flex-col items-center px-6 py-12 text-center">
      <CheckCircle2 className="size-10 text-brake" strokeWidth={1.5} />
      <h3 className="mt-5 font-display text-xl font-semibold text-bone">{title}</h3>
      <p className="mt-2 max-w-md text-[14px] leading-relaxed text-muted-foreground">{description}</p>
      {development && (
        <p className="mt-3 font-mono text-[11.5px] text-solana">
          Development data · no transaction was sent to Solana
        </p>
      )}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link to={primary.to}>{primary.label}</Link>
        </Button>
        <Button variant="outline" onClick={onReset}>
          {resetLabel}
        </Button>
      </div>
    </Panel>
  );
}
