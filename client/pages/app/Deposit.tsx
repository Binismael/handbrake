import { PageHeader } from "@/components/handbrake/PageHeader";
import { Panel } from "@/components/handbrake/Panel";
import { VaultGate } from "@/components/handbrake/VaultGate";
import { DepositForm } from "@/components/transfer/DepositForm";
import { describeDelayLong } from "@/lib/solana";

export default function Deposit() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Deposit"
        description="Move SOL from your wallet into the protected vault."
      />
      <VaultGate>
        {(overview) => (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
            <DepositForm overview={overview} />
            <Panel title="Before you deposit">
              <ul className="flex flex-col gap-4 text-[13.5px] leading-relaxed text-muted-foreground">
                <li>
                  <span className="text-bone">Going in is instant.</span> Deposited SOL is
                  protected as soon as the transaction confirms.
                </li>
                <li>
                  <span className="text-bone">Coming out takes a {describeDelayLong(overview.vault.delaySeconds)} delay.</span>{" "}
                  Keep enough SOL in your wallet for day-to-day use.
                </li>
                <li>
                  <span className="text-bone">Your guardian cannot withdraw.</span> They can only
                  cancel requests during the delay.
                </li>
              </ul>
            </Panel>
          </div>
        )}
      </VaultGate>
    </div>
  );
}
