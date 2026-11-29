import { describe, expect, it } from "vitest";
import { looksLikeSecret } from "./secret-guard";

const SIGNATURE = "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW";

describe("looksLikeSecret", () => {
  it.each([
    "abandon ability able about above absent absorb abstract absurd abuse access accident",
    "here is my seed: legal winner thank year wave sausage worth useful legal winner thank yellow",
    "1. abandon 2. ability 3. able 4. about 5. above 6. absent 7. absorb 8. abstract 9. absurd 10. abuse 11. access 12. accident",
    "abandon\nability\nable\nabout\nabove\nabsent\nabsorb\nabstract\nabsurd\nabuse\naccess\naccident",
    "4NwwCq5bBS8qJnRJWZxeaFyKkVY1gB8fJ7mH3mZsS2qQ8kDqv6N9oW9qvKb7rXy1yTtYkMw4XWsLzJbXnD7g8Zq",
    `[${Array.from({ length: 64 }, (_, i) => i).join(",")}]`,
    SIGNATURE,
  ])("flags %s", (text) => expect(looksLikeSecret(text)).toBe(true));

  it.each([
    "How do I set up my vault?",
    "What can my guardian do if someone steals my key and requests a withdrawal to their address?",
    "my withdrawal has been waiting for an hour and I want to know why it does not execute yet",
    "Please explain guardian powers, delay rules, vault creation steps, deposit limits and cancel options",
    "my address is BQ6Guf12AuKMGf9cfh4aPZAvXN4bNqr46kS5g46MAzKD",
    `tx ${SIGNATURE}`,
    `signature: ${SIGNATURE}`,
    `https://explorer.solana.com/tx/${SIGNATURE}?cluster=devnet why did it fail`,
  ])("allows %s", (text) => expect(looksLikeSecret(text)).toBe(false));
});
