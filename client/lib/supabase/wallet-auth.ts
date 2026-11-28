import type { Wallet, WalletAccount } from "@wallet-standard/base";
import type { SolanaWallet } from "@supabase/supabase-js";

const SOLANA_SIGN_MESSAGE = "solana:signMessage";

type SignMessageFeature = {
  [SOLANA_SIGN_MESSAGE]: {
    signMessage: (
      ...inputs: { account: WalletAccount; message: Uint8Array }[]
    ) => Promise<{ signedMessage: Uint8Array; signature: Uint8Array }[]>;
  };
};

export const SIGN_IN_STATEMENT =
  "Sign in to HandBrake to sync display preferences. This does not authorize any transaction or move funds.";

export function supportsMessageSigning(wallet: Wallet) {
  return SOLANA_SIGN_MESSAGE in wallet.features;
}

/** Adapts a Wallet Standard wallet to the minimal interface Supabase uses for Sign in with Solana. */
export function toSupabaseSolanaWallet(
  wallet: Wallet,
  account: WalletAccount,
): SolanaWallet {
  const feature = (wallet.features as SignMessageFeature)[SOLANA_SIGN_MESSAGE];
  return {
    publicKey: { toBase58: () => account.address },
    signMessage: async (message: Uint8Array) => {
      const [output] = await feature.signMessage({ account, message });
      return output.signature;
    },
  };
}
