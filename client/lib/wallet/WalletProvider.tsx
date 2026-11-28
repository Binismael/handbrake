import { getWallets } from "@wallet-standard/app";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import {
  StandardConnect,
  StandardDisconnect,
  StandardEvents,
  type StandardConnectFeature,
  type StandardDisconnectFeature,
  type StandardEventsFeature,
} from "@wallet-standard/features";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type WalletStatus = "disconnected" | "connecting" | "connected";

interface WalletContextValue {
  wallets: readonly Wallet[];
  wallet: Wallet | null;
  account: WalletAccount | null;
  address: string | null;
  status: WalletStatus;
  /** False while a remembered wallet is being silently reconnected on load. */
  ready: boolean;
  connect: (wallet: Wallet) => Promise<void>;
  disconnect: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);
const STORAGE_KEY = "handbrake.wallet";
const RESTORE_TIMEOUT_MS = 2000;

function isSolanaWallet(w: Wallet) {
  return (
    w.chains.some((c) => c.startsWith("solana:")) &&
    StandardConnect in w.features
  );
}

function solanaAccount(accounts: readonly WalletAccount[]) {
  return (
    accounts.find((a) => a.chains.some((c) => c.startsWith("solana:"))) ??
    accounts[0] ??
    null
  );
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<readonly Wallet[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [account, setAccount] = useState<WalletAccount | null>(null);
  const [status, setStatus] = useState<WalletStatus>("disconnected");
  const [ready, setReady] = useState(() => !localStorage.getItem(STORAGE_KEY));
  const restoreAttempted = useRef(false);

  useEffect(() => {
    if (ready) return;
    const id = setTimeout(() => setReady(true), RESTORE_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [ready]);

  useEffect(() => {
    const registry = getWallets();
    const sync = () => setWallets(registry.get().filter(isSolanaWallet));
    sync();
    const offRegister = registry.on("register", sync);
    const offUnregister = registry.on("unregister", sync);
    return () => {
      offRegister();
      offUnregister();
    };
  }, []);

  const connect = useCallback(async (target: Wallet, silent = false) => {
    setStatus("connecting");
    try {
      const feature = (target.features as StandardConnectFeature)[
        StandardConnect
      ];
      const { accounts } = await feature.connect(silent ? { silent } : undefined);
      const acc = solanaAccount(accounts);
      if (!acc) throw new Error("Wallet returned no Solana account");
      setWallet(target);
      setAccount(acc);
      setStatus("connected");
      localStorage.setItem(STORAGE_KEY, target.name);
    } catch (err) {
      setStatus("disconnected");
      if (!silent) throw err;
    }
  }, []);

  useEffect(() => {
    if (restoreAttempted.current || wallet || status !== "disconnected") return;
    const remembered = localStorage.getItem(STORAGE_KEY);
    const match = remembered && wallets.find((w) => w.name === remembered);
    if (!match) return;
    restoreAttempted.current = true;
    void connect(match, true).finally(() => setReady(true));
  }, [wallets, wallet, status, connect]);

  useEffect(() => {
    if (!wallet || !(StandardEvents in wallet.features)) return;
    const events = (wallet.features as StandardEventsFeature)[StandardEvents];
    return events.on("change", ({ accounts }) => {
      if (!accounts) return;
      const acc = solanaAccount(accounts);
      setAccount(acc);
      setStatus(acc ? "connected" : "disconnected");
      if (!acc) setWallet(null);
    });
  }, [wallet]);

  const disconnect = useCallback(async () => {
    if (wallet && StandardDisconnect in wallet.features) {
      await (wallet.features as StandardDisconnectFeature)[
        StandardDisconnect
      ].disconnect();
    }
    localStorage.removeItem(STORAGE_KEY);
    setWallet(null);
    setAccount(null);
    setStatus("disconnected");
  }, [wallet]);

  const value = useMemo<WalletContextValue>(
    () => ({
      wallets,
      wallet,
      account,
      address: account?.address ?? null,
      status,
      ready,
      connect: (w) => connect(w),
      disconnect,
    }),
    [wallets, wallet, account, status, ready, connect, disconnect],
  );

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
