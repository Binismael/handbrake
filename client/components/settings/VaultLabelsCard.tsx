import { useState } from "react";
import { Lock, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { ConfirmDialog } from "@/components/handbrake/ConfirmDialog";
import { useDeleteVaultLabel, useVaultLabels } from "@/hooks/use-profile";
import { useSession } from "@/lib/supabase/SessionProvider";
import { notify } from "@/lib/notify";
import { CLUSTERS, shortAddress, type ClusterId } from "@/lib/solana";
import type { VaultLabel } from "@/lib/supabase/types";
import { VaultLabelDialog } from "./VaultLabelDialog";

function VaultLabelRow({
  item,
  onEdit,
  onDelete,
}: {
  item: VaultLabel;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border border-border bg-obsidian/60 text-brake">
        <Tag className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-[14px] text-bone">{item.label}</p>
          <span className="rounded border border-border px-1.5 font-mono text-[10px] uppercase tracking-label text-muted-foreground">
            {CLUSTERS[item.cluster as ClusterId]?.label ?? item.cluster}
          </span>
        </div>
        <p className="mt-0.5 font-mono text-[12px] text-subtle">
          {shortAddress(item.vault_address, 6)}
        </p>
        {item.note && (
          <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{item.note}</p>
        )}
      </div>
      <div className="flex shrink-0 gap-1">
        <Button variant="ghost" size="icon" className="size-8" onClick={onEdit} aria-label={`Edit ${item.label}`}>
          <Pencil className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 hover:text-danger"
          onClick={onDelete}
          aria-label={`Delete ${item.label}`}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}

export function VaultLabelsCard() {
  const { status } = useSession();
  const labels = useVaultLabels();
  const remove = useDeleteVaultLabel();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<VaultLabel | null>(null);
  const [deleting, setDeleting] = useState<VaultLabel | null>(null);
  const signedIn = status === "signed-in";

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <Panel
      title="Vault labels"
      action={
        signedIn && (
          <Button size="sm" variant="outline" onClick={openNew}>
            <Plus />
            Add label
          </Button>
        )
      }
    >
      {!signedIn ? (
        <EmptyState
          className="py-6"
          icon={Lock}
          title="Sign in to manage labels"
          description="Labels are private to your wallet and stored off-chain."
        />
      ) : labels.isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 bg-graphite" />
          <Skeleton className="h-12 bg-graphite" />
        </div>
      ) : labels.isError ? (
        <p className="text-[13px] text-danger">Could not load labels: {labels.error.message}</p>
      ) : labels.data && labels.data.length > 0 ? (
        <ul className="divide-y divide-border">
          {labels.data.map((item) => (
            <VaultLabelRow
              key={item.id}
              item={item}
              onEdit={() => {
                setEditing(item);
                setDialogOpen(true);
              }}
              onDelete={() => setDeleting(item)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          className="py-6"
          icon={Tag}
          title="No labels yet"
          description="Name the vaults you own or guard so they are easy to recognise."
          action={
            <Button size="sm" onClick={openNew}>
              <Plus />
              Add label
            </Button>
          }
        />
      )}

      <VaultLabelDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        tone="danger"
        title="Delete this label?"
        description="Only the name is removed. The vault and its funds are unaffected."
        details={deleting ? [{ label: deleting.label, value: shortAddress(deleting.vault_address) }] : undefined}
        confirmLabel="Delete label"
        pending={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              notify.success("Label deleted");
              setDeleting(null);
            },
            onError: (err) => notify.error("Could not delete label", err.message),
          })
        }
      />
    </Panel>
  );
}
