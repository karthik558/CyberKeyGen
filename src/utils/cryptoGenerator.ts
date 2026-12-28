/**
 * CyberKeyGen Cryptographically Secure Random Number & Password Generator
 *
 * Replaces all non-cryptographic Math.random() usage with crypto.getRandomValues().
 * Uses rejection sampling to eliminate modulo bias and Fisher-Yates for unbiased shuffling.
 */

export const CHARSETS = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{}|;:,.<>?/~",
  ambiguous: "0OIl1|[]{}(),.;:'\"/\\`~",
} as const;

/**
 * Returns an unbiased cryptographically secure random integer in [0, max - 1].
 * Uses rejection sampling to avoid modulo bias.
 */
export function getSecureRandomInt(max: number): number {
  if (max <= 0) return 0;
  if (max === 1) return 0;

  const uint32Max = 0x100000000;
  const limit = uint32Max - (uint32Max % max);
  const buffer = new Uint32Array(1);

  let rand: number;
  do {
    crypto.getRandomValues(buffer);
    rand = buffer[0];
  } while (rand >= limit);

  return rand % max;
}

/**
 * Unbiased cryptographically secure float in [0, 1).
 */
export function getSecureRandomFloat(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / 0x100000000;
}

/**
 * Selects a random element from an array or string.
 */
export function getSecureRandomItem<T>(items: ArrayLike<T>): T {
  if (!items || items.length === 0) {
    throw new Error("Cannot select from an empty collection");
  }
  const idx = getSecureRandomInt(items.length);
  return items[idx];
}

/**
 * In-place cryptographically secure Fisher-Yates array shuffle.
 */
export function secureShuffle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const temp = array[i];
    array[i] = array[j];
    array[j] = temp;
  }
  return array;
}

export interface PasswordGenerationOptions {
  length: number;
  includeLowercase?: boolean;
  includeUppercase?: boolean;
  includeNumbers?: boolean;
  includeSymbols?: boolean;
  excludeAmbiguous?: boolean;
  avoidRepeating?: boolean;
  requireAllTypes?: boolean;
  usePronounceable?: boolean;
  startWithLetter?: boolean;
  minDigits?: number;
  minSymbols?: number;
  allowedSymbols?: string;
}

export function validatePasswordOptions(options: PasswordGenerationOptions) {
  const {
    length,
    includeLowercase = true,
    includeUppercase = true,
    includeNumbers = true,
    includeSymbols = true,
    excludeAmbiguous,
    avoidRepeating,
    requireAllTypes = true,
    startWithLetter,
    minDigits = 0,
    minSymbols = 0,
    allowedSymbols = "",
  } = options;
  if (![minDigits, minSymbols].every((n) => Number.isInteger(n) && n >= 0 && n <= 128))
    throw new RangeError("Minimums must be whole numbers from 0 to 128.");
  if (options.usePronounceable && (startWithLetter || minDigits || minSymbols || allowedSymbols))
    throw new RangeError("Clear site rules before using pronounceable passwords.");
  if ([...allowedSymbols].some((c) => !CHARSETS.symbols.includes(c)))
    throw new RangeError("Choose symbols from the list.");
  if (startWithLetter && !includeUppercase && !includeLowercase)
    throw new RangeError("Enable a letter type or turn off Start with a letter.");
  if (minDigits && !includeNumbers) throw new RangeError("Enable Numbers or clear the digit minimum.");
  if ((minSymbols || allowedSymbols) && !includeSymbols)
    throw new RangeError("Enable Symbols or clear the symbol rules.");

  const pools = [
    { enabled: includeLowercase, chars: CHARSETS.lowercase, minimum: 0 },
    { enabled: includeUppercase, chars: CHARSETS.uppercase, minimum: 0 },
    { enabled: includeNumbers, chars: CHARSETS.numbers, minimum: minDigits },
    { enabled: includeSymbols, chars: allowedSymbols || CHARSETS.symbols, minimum: minSymbols },
  ]
    .filter((pool) => pool.enabled)
    .map(({ chars, minimum }) => ({
      chars: [...new Set(chars)]
        .filter((c) => !excludeAmbiguous || !CHARSETS.ambiguous.includes(c))
        .join(""),
      minimum: Math.max(minimum, requireAllTypes ? 1 : 0),
    }));
  if (pools.some((pool) => !pool.chars.length))
    throw new RangeError(
      "All allowed symbols are excluded. Choose other symbols or allow ambiguous characters.",
    );
  const fullPool = pools.map((pool) => pool.chars).join("");
  if (fullPool.length < 2) throw new RangeError("Allow at least two different characters.");
  if (pools.some((pool) => pool.minimum === length && pool.chars.length === 1))
    throw new RangeError("These rules allow only one password. Add more symbols or lower the minimum.");
  const required =
    pools.reduce((sum, pool) => sum + pool.minimum, 0) + (startWithLetter && !requireAllTypes ? 1 : 0);
  if (required > length) throw new RangeError(`These rules need at least ${required} characters.`);
  if (avoidRepeating && length > fullPool.length)
    throw new RangeError(
      `Only ${fullPool.length} unique characters available. Shorten the password or allow repeats.`,
    );
  if (avoidRepeating && pools.some((pool) => pool.minimum > pool.chars.length))
    throw new RangeError("Too few unique digits or symbols. Lower the minimum or allow repeats.");
  return { pools, fullPool };
}

export function generateSecurePassword(options: PasswordGenerationOptions): string {
  const length = Math.max(8, Math.min(128, options.length ?? 16));
  const { pools, fullPool } = validatePasswordOptions({ ...options, length });
  if (options.usePronounceable) {
    return generateSecurePronounceablePassword(
      length,
      options.includeUppercase,
      options.includeNumbers,
      options.includeSymbols,
    );
  }

  const result: string[] = [];
  function draw(chars: string, count: number) {
    if (!count) return;
    if (options.avoidRepeating) {
      const available = [...chars].filter((c) => !result.includes(c));
      result.push(...secureShuffle(available).slice(0, count));
    } else {
      for (let i = 0; i < count; i++) result.push(getSecureRandomItem(chars));
    }
  }

  for (const pool of pools) draw(pool.chars, pool.minimum);
  if (options.startWithLetter && !result.some((c) => /[a-z]/i.test(c))) {
    draw(fullPool.replace(/[^a-z]/gi, ""), 1);
  }
  draw(fullPool, length - result.length);
  secureShuffle(result);
  if (options.startWithLetter) {
    // Move a randomly selected letter to the front without losing a required type.
    const positions = result.flatMap((c, i) => (/[a-z]/i.test(c) ? [i] : []));
    const index = getSecureRandomItem(positions);
    [result[0], result[index]] = [result[index], result[0]];
  }
  return result.join("");
}

/**
 * Generates a cryptographically secure numeric PIN.
 */
export function generateSecurePin(length: number, avoidRepeating: boolean = false): string {
  const digits = CHARSETS.numbers;
  const targetLength = Math.max(4, Math.min(12, length));

  if (avoidRepeating) {
    // If length <= 10, strictly unique digits
    if (targetLength <= 10) {
      const digitArr = digits.split("");
      secureShuffle(digitArr);
      return digitArr.slice(0, targetLength).join("");
    }
    // If length > 10, avoid adjacent repeating digits
    const result: string[] = [];
    let lastDigit = "";
    for (let i = 0; i < targetLength; i++) {
      let nextDigit: string;
      do {
        nextDigit = getSecureRandomItem(digits);
      } while (nextDigit === lastDigit);
      result.push(nextDigit);
      lastDigit = nextDigit;
    }
    return result.join("");
  }

  const result: string[] = [];
  for (let i = 0; i < targetLength; i++) {
    result.push(getSecureRandomItem(digits));
  }
  return result.join("");
}

/**
 * Consonants and vowels for secure pronounceable password generation.
 */
const CONSONANTS = [
  "b",
  "c",
  "d",
  "f",
  "g",
  "h",
  "j",
  "k",
  "l",
  "m",
  "n",
  "p",
  "r",
  "s",
  "t",
  "v",
  "w",
  "y",
  "z",
];
const VOWELS = ["a", "e", "i", "o", "u"];
const CONSONANT_PAIRS = [
  "bl",
  "br",
  "ch",
  "cl",
  "cr",
  "dr",
  "fl",
  "fr",
  "gl",
  "gr",
  "pl",
  "pr",
  "sh",
  "sk",
  "sl",
  "sp",
  "st",
  "th",
  "tr",
];

export function generateSecurePronounceablePassword(
  length: number,
  includeUppercase: boolean = true,
  includeNumbers: boolean = true,
  includeSymbols: boolean = true,
): string {
  const targetLength = Math.max(8, Math.min(128, length));
  let pwd = "";

  // Build syllable alternating pattern
  while (pwd.length < targetLength) {
    const usePair = getSecureRandomFloat() < 0.25;
    const cons = usePair ? getSecureRandomItem(CONSONANT_PAIRS) : getSecureRandomItem(CONSONANTS);
    const vow = getSecureRandomItem(VOWELS);
    pwd += cons + vow;
  }

  const chars = pwd.slice(0, targetLength).split("");

  const positions = secureShuffle(chars.map((_, i) => i));
  if (includeUppercase && chars.length > 0) {
    const pos = positions.pop()!;
    chars[pos] = chars[pos].toUpperCase();
  }

  if (includeNumbers && chars.length > 1) {
    const pos = positions.pop()!;
    chars[pos] = getSecureRandomItem(CHARSETS.numbers);
  }

  if (includeSymbols && chars.length > 2) {
    const pos = positions.pop()!;
    chars[pos] = getSecureRandomItem(CHARSETS.symbols);
  }

  return chars.join("");
}

/**
 * Leet speak character mapping with cryptographically secure substitution rate.
 */
const LEET_MAP: Record<string, string> = {
  a: "@",
  b: "8",
  c: "(",
  d: "D",
  e: "3",
  f: "F",
  g: "6",
  h: "H",
  i: "1",
  j: "J",
  k: "K",
  l: "L",
  m: "M",
  n: "N",
  o: "0",
  p: "P",
  q: "Q",
  r: "R",
  s: "5",
  t: "7",
  u: "U",
  v: "V",
  w: "W",
  x: "X",
  y: "Y",
  z: "Z",
};

export function convertToSecureLeetSpeak(text: string): string {
  if (!text) return "";
  return text
    .split("")
    .map((char) => {
      // 70% conversion chance using cryptographic randomness
      if (getSecureRandomFloat() < 0.7) {
        const lower = char.toLowerCase();
        return LEET_MAP[lower] || char;
      }
      return char;
    })
    .join("");
}

export function createSecureMixedPassword(
  baseText: string,
  length: number,
  includeLowercase: boolean,
  includeUppercase: boolean,
  includeNumbers: boolean,
  includeSymbols: boolean,
  excludeAmbiguous: boolean,
): string {
  if (!baseText) return "";
  const leet = Array.from(convertToSecureLeetSpeak(baseText));
  if (leet.length >= length) {
    return leet.slice(0, length).join("");
  }

  const remaining = length - leet.length;
  const extra = generateSecurePassword({
    length: remaining,
    includeLowercase,
    includeUppercase,
    includeNumbers,
    includeSymbols,
    excludeAmbiguous,
    avoidRepeating: false,
    requireAllTypes: false,
  });

  return leet.join("") + extra.slice(0, remaining);
}
