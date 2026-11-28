import { address, isAddress, signature as toSignature } from "@solana/kit";
import { getRpc, type ClusterId } from "./network";

/** Reads the native SOL balance of a wallet. This is real chain data, not vault data. */
export async function getSolBalance(
  cluster: ClusterId,
  owner: string,
): Promise<bigint> {
  if (!isAddress(owner)) throw new Error("Invalid Solana address");
  const { value } = await getRpc(cluster)
    .getBalance(address(owner), { commitment: "confirmed" })
    .send();
  return value;
}

export async function getSignatureConfirmation(
  cluster: ClusterId,
  signature: string,
) {
  const { value } = await getRpc(cluster)
    .getSignatureStatuses([toSignature(signature)])
    .send();
  return value[0];
}
