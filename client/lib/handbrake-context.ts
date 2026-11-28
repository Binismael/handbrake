import { createContext, useContext } from "react";
import type { ClusterId, HandbrakeAdapter, RequestContext, VaultRole } from "@/lib/solana";

export interface HandbrakeContextValue {
  cluster: ClusterId;
  setCluster: (c: ClusterId) => void;
  devMode: boolean;
  setDevMode: (on: boolean) => void;
  adapter: HandbrakeAdapter;
  ctx: RequestContext;
  /** Development-only: which side of the vault the interface is previewed as. */
  devRole: Exclude<VaultRole, "none">;
  setDevRole: (r: Exclude<VaultRole, "none">) => void;
}

export const HandbrakeContext = createContext<HandbrakeContextValue | null>(null);

export function useHandbrake() {
  const ctx = useContext(HandbrakeContext);
  if (!ctx) throw new Error("useHandbrake must be used inside HandbrakeProvider");
  return ctx;
}
