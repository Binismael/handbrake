/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_HANDBRAKE_PROGRAM_ID?: string;
  /** Public override only (e.g. a local validator). Never put a keyed RPC URL in a VITE_ variable. */
  readonly VITE_DEVNET_RPC_OVERRIDE?: string;
  readonly VITE_SOLANA_TESTNET_RPC_URL?: string;
  readonly VITE_SOLANA_MAINNET_RPC_URL?: string;
}

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
