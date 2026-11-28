export const fieldClass =
  "h-10 border-input bg-obsidian text-[14px] text-bone placeholder:text-subtle focus-visible:ring-1 focus-visible:ring-offset-0";

export function friendlyAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/provider.*(disabled|not enabled)|web3.*disabled/i.test(message))
    return "Wallet sign-in is not enabled for this Supabase project yet.";
  if (/redirect|uri|domain/i.test(message))
    return "This site's URL is not in the project's allowed redirect URLs.";
  if (/reject|denied|cancel/i.test(message)) return "Signature request was rejected.";
  return message;
}
