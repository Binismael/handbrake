import { Link } from "react-router-dom";
import { PageHeader } from "@/components/handbrake/PageHeader";
import { Panel } from "@/components/handbrake/Panel";
import { VaultGate } from "@/components/handbrake/VaultGate";
import { WithdrawForm } from "@/components/transfer/WithdrawForm";

export default function Withdraw() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Withdraw"
        description="Every withdrawal enters the waiting period. Nothing moves until it ends."
      />
      <VaultGate>
        {(overview) => (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
            <WithdrawForm overview={overview} />
            <Panel title="What happens next">
              <ol className="flex flex-col gap-4">
                {[
                  ["Request", "The request is recorded with an unlock time."],
                  ["Guardian window", "Your guardian sees it and can cancel if it looks wrong."],
                  ["Execute", "After the delay, you execute it to receive the SOL."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-3">
                    <span className={`shrink-0 font-mono text-[12px] ${i === 1 ? "text-hold" : "text-subtle"}`}>
                      0{i + 1}
                    </span>
                    <div>
                      <p className="text-[14px] text-bone">{t}</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {overview.live.length > 0 && (
                <Link
                  to="/app/pending"
                  className="mt-5 block rounded-lg border border-hold/30 px-4 py-3 text-[13px] text-hold hover:bg-hold/[0.05]"
                >
                  {overview.live.length} request{overview.live.length > 1 ? "s" : ""} already in progress
                </Link>
              )}
            </Panel>
          </div>
        )}
      </VaultGate>
    </div>
  );
}
