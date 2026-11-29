// Frequent English function words. A few also appear in the BIP39 list, so a phrase may
// contain up to two of them; ordinary questions contain far more.
const STOPWORDS = new Set(
  "the and you your are was for not but how why what when where who can does did has have had this that with from into over just its our out off too very will would should could about then than them they their there here been being which while also only some any all more most much many such each".split(
    " ",
  ),
);
const PHRASE_LENGTH = 12;
const MAX_STOPWORDS = 2;

// A 64-byte secret key and a transaction signature share this shape in base58.
const BASE58_64_BYTES = /[1-9A-HJ-NP-Za-km-z]{80,90}/g;
const SIGNATURE_CONTEXT = /(\/tx\/|\b(tx|txid|signature|sig|transaction)\b[\s:=#-]*)$/i;
const HEX_KEY = /\b(?:0x)?[0-9a-fA-F]{64}(?:[0-9a-fA-F]{64})?\b/;
const BYTE_ARRAY_KEY = /\[\s*\d{1,3}(?:\s*,\s*\d{1,3}){31,}\s*\]/;

function hasSeedPhrase(text: string) {
  // Numbered lists ("1. abandon 2. ability") are skipped; sentence punctuation ends a run.
  const tokens = text.toLowerCase().match(/[a-z]+|\d+[.)]?|[,;:?!]|\.(?=\s|$)/g) ?? [];
  let run: boolean[] = [];
  for (const t of tokens) {
    if (/^\d/.test(t)) continue;
    if (!/^[a-z]{3,8}$/.test(t)) {
      run = [];
      continue;
    }
    run.push(STOPWORDS.has(t));
    if (run.length > PHRASE_LENGTH) run.shift();
    if (run.length === PHRASE_LENGTH && run.filter(Boolean).length <= MAX_STOPWORDS) return true;
  }
  return false;
}

function hasBase58Key(text: string) {
  for (const m of text.matchAll(BASE58_64_BYTES)) {
    if (!SIGNATURE_CONTEXT.test(text.slice(Math.max(0, m.index - 40), m.index))) return true;
  }
  return false;
}

/** True when the text looks like a seed phrase or a private key. */
export function looksLikeSecret(text: string) {
  return hasBase58Key(text) || HEX_KEY.test(text) || BYTE_ARRAY_KEY.test(text) || hasSeedPhrase(text);
}

export const SECRET_WARNING =
  "That looks like a seed phrase or private key, so it was not sent. Never share it with anyone, including this assistant. If you pasted it anywhere else, treat that wallet as compromised: create a new wallet and move your funds to it now. (If it was a transaction signature, paste the Solana Explorer link instead.)";
