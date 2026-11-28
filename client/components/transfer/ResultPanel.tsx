import { Link } from "react-router-dom";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/handbrake/Panel";
import { useHandbrake } from "@/lib/handbrake-context";
import { explorerUrl, type ActionResult } from "@/lib/solana";

export function ResultPanel({
  title,
  description,
  development,
  primary,
  onReset,
  resetLabel,
  result,
}: {
  title: string;
  description: React.ReactNode;
  development: boolean;
  primary: { to: string; label: string };
  onReset: () => void;
  resetLabel: string;
  result?: ActionResult;
}) {
  const { cluster } = useHandbrake();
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
      {result?.source === "chain" && (
        <a
          href={explorerUrl(cluster, "tx", result.signature)}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11.5px] text-brake hover:underline"
        >
          View transaction {result.signature.slice(0, 8)}...
          <ExternalLink className="size-3" />
        </a>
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
