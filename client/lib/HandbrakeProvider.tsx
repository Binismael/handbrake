import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_CLUSTER,
  devAdapter,
  onchainAdapter,
  SELECTABLE_CLUSTERS,
  type ClusterId,
  type VaultRole,
} from "@/lib/solana";
import { useWallet } from "@/lib/wallet/wallet-context";
import { HandbrakeContext, type HandbrakeContextValue } from "@/lib/handbrake-context";
import { createTransactionSigner } from "@/lib/wallet/transaction-signer";

const CLUSTER_KEY = "handbrake.cluster";
const DEV_KEY = "handbrake.devMode";

function readCluster(): ClusterId {
  const v = localStorage.getItem(CLUSTER_KEY) as ClusterId | null;
  return v && SELECTABLE_CLUSTERS.includes(v) ? v : DEFAULT_CLUSTER;
}

export function HandbrakeProvider({ children }: { children: ReactNode }) {
  const { address, wallet, account } = useWallet();
  const signer = useMemo(
    () => (wallet && account ? createTransactionSigner(wallet, account) : null),
    [wallet, account],
  );
  const [cluster, setCluster] = useState<ClusterId>(readCluster);
  const [devMode, setDevMode] = useState(
    () => localStorage.getItem(DEV_KEY) === "1",
  );

  const [devRole, setDevRole] = useState<Exclude<VaultRole, "none">>("owner");

  useEffect(() => localStorage.setItem(CLUSTER_KEY, cluster), [cluster]);
  useEffect(
    () => localStorage.setItem(DEV_KEY, devMode ? "1" : "0"),
    [devMode],
  );

  const value = useMemo<HandbrakeContextValue>(
    () => ({
      cluster,
      setCluster,
      devMode,
      setDevMode,
      adapter: devMode ? devAdapter : onchainAdapter,
      ctx: { cluster, wallet: address, signer },
      devRole,
      setDevRole,
    }),
    [cluster, devMode, address, signer, devRole],
  );

  return (
    <HandbrakeContext.Provider value={value}>
      {children}
    </HandbrakeContext.Provider>
  );
}
