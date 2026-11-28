import { toast } from "sonner";
import type { ActionResult } from "@/lib/solana";

export const notify = {
  success: (title: string, description?: string) =>
    toast.success(title, { description }),
  warning: (title: string, description?: string) =>
    toast.warning(title, { description }),
  error: (title: string, description?: string) =>
    toast.error(title, { description }),
  info: (title: string, description?: string) =>
    toast(title, { description }),
  result: (label: string, result: ActionResult) =>
    result.source === "development"
      ? toast(`${label} · development data`, { description: result.note })
      : toast.success(`${label} confirmed`, {
          description: `Signature ${result.signature.slice(0, 8)}...`,
        }),
};
