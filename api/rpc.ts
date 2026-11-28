const PUBLIC_DEVNET = "https://api.devnet.solana.com";
const DEFAULT_PROGRAM_ID = "5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4";
const MAX_BODY_BYTES = 16 * 1024;
const UPSTREAM_TIMEOUT_MS = 15_000;

const ALLOWED_METHODS = new Set([
  "getAccountInfo",
  "getBalance",
  "getBlockHeight",
  "getLatestBlockhash",
  "getMinimumBalanceForRentExemption",
  "getProgramAccounts",
  "getSignatureStatuses",
  "getSignaturesForAddress",
  "getTransaction",
  "sendTransaction",
  "simulateTransaction",
]);

interface ProxyResult {
  status: number;
  body: string;
}

const rpcError = (status: number, id: unknown, message: string): ProxyResult => ({
  status,
  body: JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code: -32600, message } }),
});

export async function proxyRpc(payload: unknown): Promise<ProxyResult> {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return rpcError(400, null, "Expected a single JSON-RPC request");
  }
  const { jsonrpc, id, method, params } = payload as Record<string, unknown>;
  if (jsonrpc !== "2.0" || typeof method !== "string" || (params !== undefined && !Array.isArray(params))) {
    return rpcError(400, id, "Invalid JSON-RPC request");
  }
  if (!ALLOWED_METHODS.has(method)) {
    return rpcError(403, id, `Method not allowed: ${method}`);
  }
  // getProgramAccounts is the expensive call; only allow scans of the Handbrake program.
  const programId = process.env.HANDBRAKE_PROGRAM_ID || DEFAULT_PROGRAM_ID;
  if (method === "getProgramAccounts" && params?.[0] !== programId) {
    return rpcError(403, id, "getProgramAccounts is limited to the Handbrake program");
  }

  try {
    const upstream = await fetch(process.env.SOLANA_DEVNET_RPC_URL || PUBLIC_DEVNET, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc, id, method, params }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    return { status: upstream.status, body: await upstream.text() };
  } catch {
    return rpcError(502, id, "Upstream RPC unavailable");
  }
}

export async function POST(request: Request): Promise<Response> {
  const text = await request.text();
  let result: ProxyResult;
  if (text.length > MAX_BODY_BYTES) {
    result = rpcError(413, null, "Request too large");
  } else {
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
    result = await proxyRpc(payload);
  }
  return new Response(result.body, {
    status: result.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
