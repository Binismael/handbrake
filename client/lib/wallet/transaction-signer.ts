import { getBase58Decoder } from "@solana/kit";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import type { WalletTransactionSigner } from "@/lib/solana/types";

const SIGN_AND_SEND = "solana:signAndSendTransaction";
const SIGN = "solana:signTransaction";

type SignAndSendFeature = {
  [SIGN_AND_SEND]: {
    signAndSendTransaction: (
      ...inputs: { account: WalletAccount; chain: string; transaction: Uint8Array }[]
    ) => Promise<{ signature: Uint8Array }[]>;
  };
};

type SignFeature = {
  [SIGN]: {
    signTransaction: (
      ...inputs: { account: WalletAccount; chain?: string; transaction: Uint8Array }[]
    ) => Promise<{ signedTransaction: Uint8Array }[]>;
  };
};

export function createTransactionSigner(
  wallet: Wallet,
  account: WalletAccount,
): WalletTransactionSigner | null {
  const features = wallet.features as Partial<SignAndSendFeature & SignFeature>;
  const signAndSend = features[SIGN_AND_SEND];
  const sign = features[SIGN];
  if (!signAndSend && !sign) return null;

  return {
    address: account.address,
    async sign(transaction, chain) {
      if (signAndSend) {
        const [out] = await signAndSend.signAndSendTransaction({ account, chain, transaction });
        return { signature: getBase58Decoder().decode(out.signature) };
      }
      const [out] = await sign!.signTransaction({ account, chain, transaction });
      return { signedTransaction: out.signedTransaction };
    },
  };
}
