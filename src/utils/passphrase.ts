import { wordlist } from "@scure/bip39/wordlists/english.js";
import { getSecureRandomItem } from "./cryptoGenerator.ts";

export function generatePassphrase(count: number, separator: string, capitalize: boolean) {
  if (!Number.isInteger(count) || count < 4 || count > 10) throw new RangeError("Choose 4 to 10 words");
  return Array.from({ length: count }, () => {
    const word = getSecureRandomItem(wordlist);
    return capitalize ? word[0].toUpperCase() + word.slice(1) : word;
  }).join(separator);
}

// Independent draws from 2,048 words. Formatting adds no randomness.
export const passphraseBits = (count: number) => count * Math.log2(wordlist.length);
