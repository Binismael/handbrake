import type { Wallet, WalletAccount } from "@wallet-standard/base";
import { createContext, useContext } from "react";

export type WalletStatus = "disconnected" | "connecting" | "connected";

export interface WalletContextValue {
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

export const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
