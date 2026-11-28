import { createSolanaRpc } from "@solana/kit";

export type ClusterId = "devnet" | "testnet" | "mainnet-beta";

export interface Cluster {
  id: ClusterId;
  label: string;
  chain: `solana:${"devnet" | "testnet" | "mainnet"}`;
  rpcUrl: string;
  explorerParam: string;
}

const env = import.meta.env;

export const CLUSTERS: Record<ClusterId, Cluster> = {
  devnet: {
    id: "devnet",
    label: "Devnet",
    chain: "solana:devnet",
    rpcUrl: env.VITE_SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com",
    explorerParam: "?cluster=devnet",
  },
  testnet: {
    id: "testnet",
    label: "Testnet",
    chain: "solana:testnet",
    rpcUrl: env.VITE_SOLANA_TESTNET_RPC_URL || "https://api.testnet.solana.com",
    explorerParam: "?cluster=testnet",
  },
  "mainnet-beta": {
    id: "mainnet-beta",
    label: "Mainnet",
    chain: "solana:mainnet",
    rpcUrl:
      env.VITE_SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com",
    explorerParam: "",
  },
};

// Mainnet stays disabled until the program is audited and deployed there.
export const SELECTABLE_CLUSTERS: ClusterId[] = ["devnet", "testnet"];
export const DEFAULT_CLUSTER: ClusterId = "devnet";

const rpcCache = new Map<ClusterId, ReturnType<typeof createSolanaRpc>>();

export function getRpc(cluster: ClusterId) {
  let rpc = rpcCache.get(cluster);
  if (!rpc) {
    rpc = createSolanaRpc(CLUSTERS[cluster].rpcUrl);
    rpcCache.set(cluster, rpc);
  }
  return rpc;
}

export function explorerUrl(
  cluster: ClusterId,
  kind: "address" | "tx",
  value: string,
) {
  return `https://explorer.solana.com/${kind}/${value}${CLUSTERS[cluster].explorerParam}`;
}
