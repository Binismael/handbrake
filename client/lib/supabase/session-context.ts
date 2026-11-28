import type { Session } from "@supabase/supabase-js";
import { createContext, useContext } from "react";

export type SessionStatus =
  | "unconfigured"
  | "loading"
  | "signed-out"
  | "signing-in"
  | "signed-in";

export interface SessionContextValue {
  status: SessionStatus;
  session: Session | null;
  /** Wallet address of the signed-in account, read from its verified profile. */
  sessionWallet: string | null;
  canSignIn: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
