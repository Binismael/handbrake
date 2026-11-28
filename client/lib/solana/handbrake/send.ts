import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createTransactionMessage,
  getBase64Decoder,
  getBase64EncodedWireTransaction,
  getTransactionEncoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  signature as toSignature,
  type Instruction,
} from "@solana/kit";
import { WalletRequiredError } from "../errors";
import { CLUSTERS, getRpc } from "../network";
import type { RequestContext } from "../types";
import { describeTransactionError, ProgramError } from "./errors";

const CONFIRM_TIMEOUT_MS = 90_000;
const POLL_MS = 1_200;

/**
 * Simulates first so program errors surface before the wallet prompt,
 * then has the wallet sign (and usually submit), then waits for confirmation.
 */
export async function sendInstructions(
  ctx: RequestContext,
  instructions: Instruction[],
  instructionName: string,
): Promise<string> {
  const signer = ctx.signer;
  if (!ctx.wallet || !signer) throw new WalletRequiredError();
  if (signer.address !== ctx.wallet) throw new Error("Wallet account changed. Reconnect and try again.");

  ctx.onPhase?.("preparing");
  const rpc = getRpc(ctx.cluster);
  const { value: latest } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();

  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayer(address(ctx.wallet!), m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(latest, m),
    (m) => appendTransactionMessageInstructions(instructions, m),
  );
  const compiled = compileTransaction(message);

  const sim = await rpc
    .simulateTransaction(getBase64EncodedWireTransaction(compiled), {
      encoding: "base64",
      sigVerify: false,
      replaceRecentBlockhash: true,
      commitment: "confirmed",
    })
    .send();
  if (sim.value.err) {
    throw new ProgramError(
      describeTransactionError(sim.value.err, { instruction: instructionName }),
      sim.value.logs ?? [],
    );
  }

  ctx.onPhase?.("awaiting-signature");
  const wire = new Uint8Array(getTransactionEncoder().encode(compiled));
  const outcome = await signer.sign(wire, CLUSTERS[ctx.cluster].chain);

  ctx.onPhase?.("submitted");
  const sig =
    "signature" in outcome
      ? outcome.signature
      : await rpc
          .sendTransaction(getBase64Decoder().decode(outcome.signedTransaction) as never, {
            encoding: "base64",
            skipPreflight: true,
          })
          .send();

  await confirm(ctx, sig, latest.lastValidBlockHeight, instructionName);
  return sig;
}

async function confirm(
  ctx: RequestContext,
  sig: string,
  lastValidBlockHeight: bigint,
  instructionName: string,
) {
  const rpc = getRpc(ctx.cluster);
  const deadline = Date.now() + CONFIRM_TIMEOUT_MS;
  for (let poll = 1; Date.now() < deadline; poll++) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    const { value } = await rpc.getSignatureStatuses([toSignature(sig)]).send();
    const status = value[0];
    if (status?.err) {
      throw new ProgramError(describeTransactionError(status.err, { instruction: instructionName }));
    }
    if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") return;
    if (poll % 5 === 0) {
      const height = await rpc.getBlockHeight({ commitment: "confirmed" }).send();
      if (height > lastValidBlockHeight) {
        throw new Error("The transaction expired before it was confirmed. Nothing was changed; try again.");
      }
    }
  }
  throw new Error(`Confirmation is taking longer than expected. Check signature ${sig} in the explorer.`);
}
