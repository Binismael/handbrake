import {
  createDefaultRpcTransport,
  createSolanaRpcFromTransport,
  isSolanaError,
  SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR,
  type RpcTransport,
} from "@solana/kit";

export type ClusterId = "devnet" | "testnet" | "mainnet-beta";

export interface Cluster {
  id: ClusterId;
  label: string;
  chain: `solana:${"devnet" | "testnet" | "mainnet"}`;
  rpcUrl: string;
  explorerParam: string;
}

const env = import.meta.env;

// Same-origin proxy; the private RPC URL (with its API key) only exists on the server.
export const RPC_PROXY_PATH = "/api/rpc";

export const CLUSTERS: Record<ClusterId, Cluster> = {
  devnet: {
    id: "devnet",
    label: "Devnet",
    chain: "solana:devnet",
    rpcUrl: env.VITE_DEVNET_RPC_OVERRIDE || RPC_PROXY_PATH,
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

const RATE_LIMIT_RETRIES = 5;

/** Public RPC endpoints rate-limit aggressively; back off on 429 instead of failing. */
function withRateLimitRetry(transport: RpcTransport): RpcTransport {
  return (async (config) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await transport(config);
      } catch (err) {
        const limited =
          isSolanaError(err, SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR) && err.context.statusCode === 429;
        if (!limited || attempt >= RATE_LIMIT_RETRIES || config.signal?.aborted) throw err;
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt + Math.random() * 250));
      }
    }
  }) as RpcTransport;
}

function createRpc(url: string) {
  const absolute = new URL(url, globalThis.location?.origin).href;
  return createSolanaRpcFromTransport(withRateLimitRetry(createDefaultRpcTransport({ url: absolute })));
}

const rpcCache = new Map<ClusterId, ReturnType<typeof createRpc>>();

export function getRpc(cluster: ClusterId) {
  let rpc = rpcCache.get(cluster);
  if (!rpc) {
    rpc = createRpc(CLUSTERS[cluster].rpcUrl);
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
