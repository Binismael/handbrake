/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_HANDBRAKE_PROGRAM_ID?: string;
  readonly VITE_SOLANA_DEVNET_RPC_URL?: string;
  readonly VITE_SOLANA_TESTNET_RPC_URL?: string;
  readonly VITE_SOLANA_MAINNET_RPC_URL?: string;
}

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
