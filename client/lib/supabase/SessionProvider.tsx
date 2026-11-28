import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useWallet } from "@/lib/wallet/WalletProvider";
import { supabase } from "./client";
import {
  SIGN_IN_STATEMENT,
  supportsMessageSigning,
  toSupabaseSolanaWallet,
} from "./wallet-auth";

export type SessionStatus =
  | "unconfigured"
  | "loading"
  | "signed-out"
  | "signing-in"
  | "signed-in";

interface SessionContextValue {
  status: SessionStatus;
  session: Session | null;
  /** Wallet address of the signed-in account, read from its verified profile. */
  sessionWallet: string | null;
  canSignIn: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { wallet, account, status: walletStatus, ready: walletReady } = useWallet();
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionWallet, setSessionWallet] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) {
      setSessionWallet(null);
      return;
    }
    let cancelled = false;
    supabase
      .from("profiles")
      .select("wallet_address")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setSessionWallet(data?.wallet_address ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    qc.removeQueries({ queryKey: ["profile"] });
    qc.removeQueries({ queryKey: ["vault-labels"] });
  }, [qc]);

  // A session belongs to one wallet. Drop it when that wallet disconnects or switches.
  useEffect(() => {
    if (!session || !walletReady || walletStatus === "connecting") return;
    const switched =
      sessionWallet && account && sessionWallet !== account.address;
    if (walletStatus === "disconnected" || switched) void signOut();
  }, [session, sessionWallet, account, walletStatus, walletReady, signOut]);

  const canSignIn =
    !!supabase && !!wallet && !!account && supportsMessageSigning(wallet);

  const signIn = useCallback(async () => {
    if (!supabase || !wallet || !account) throw new Error("Connect a wallet first.");
    if (!supportsMessageSigning(wallet))
      throw new Error(`${wallet.name} does not support message signing.`);
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithWeb3({
        chain: "solana",
        statement: SIGN_IN_STATEMENT,
        wallet: toSupabaseSolanaWallet(wallet, account),
      });
      if (error) throw error;
    } finally {
      setSigningIn(false);
    }
  }, [wallet, account]);

  const status: SessionStatus = !supabase
    ? "unconfigured"
    : loading
      ? "loading"
      : signingIn
        ? "signing-in"
        : session
          ? "signed-in"
          : "signed-out";

  const value = useMemo<SessionContextValue>(
    () => ({ status, session, sessionWallet, canSignIn, signIn, signOut }),
    [status, session, sessionWallet, canSignIn, signIn, signOut],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
