import { useState } from "react";
import { Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./ConfirmDialog";
import { formatSol, shortAddress, type PendingWithdrawal } from "@/lib/solana";

export function GuardianControls({
  withdrawal,
  pending,
  onCancel,
}: {
  withdrawal: PendingWithdrawal;
  pending?: boolean;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={pending}
        data-tour="guardian-cancel"
      >
        <Hand />
        Pull the brake
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        tone="danger"
        title="Cancel this withdrawal?"
        description="The SOL stays in the vault. The owner will need to submit a new request and wait the full delay again."
        details={[
          { label: "Amount", value: `${formatSol(withdrawal.amountLamports)} SOL` },
          { label: "Destination", value: shortAddress(withdrawal.destination) },
        ]}
        confirmLabel="Cancel withdrawal"
        pending={pending}
        onConfirm={() => {
          onCancel();
          setOpen(false);
        }}
      />
    </>
  );
}
