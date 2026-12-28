import { CHARSETS, validatePasswordOptions } from "./cryptoGenerator.ts";

export const defaultRules = {
  startWithLetter: false,
  minDigits: 0,
  minSymbols: 0,
  allowedSymbols: "",
};

export const defaults = {
  length: 16,
  separator: "-",
  capitalize: false,
  includeLowercase: true,
  includeUppercase: true,
  includeNumbers: true,
  includeSymbols: true,
  excludeAmbiguous: false,
  requireAllTypes: true,
  avoidRepeating: false,
  usePronounceable: false,
  ...defaultRules,
};
export const initialOptions = {
  random: defaults,
  leet: defaults,
  pin: { ...defaults, length: 6 },
  passphrase: { ...defaults, length: 6 },
};
export type Settings = typeof defaults;
export type Mode = keyof typeof initialOptions;
export type Preset = { name: string; mode: Mode; settings: Settings };
export const presetKey = "cyberkeygen-presets-v1";

// Only serialize known settings. Generated values and phrase input never belong in a preset.
export function parsePreset(value: unknown): Preset | null {
  if (!value || typeof value !== "object") return null;
  const { name, mode, settings } = value as Preset;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 40 ||
    typeof mode !== "string" ||
    !Object.prototype.hasOwnProperty.call(initialOptions, mode) ||
    !settings
  )
    return null;
  const keys = Object.keys(defaults) as (keyof Settings)[];
  if (keys.some((key) => typeof settings[key] !== typeof defaults[key])) return null;
  const clean = Object.fromEntries(keys.map((key) => [key, settings[key]])) as Settings;
  const { length, separator, allowedSymbols } = clean;
  if (
    !Number.isInteger(length) ||
    !["-", ".", "_", " ", "/"].includes(separator) ||
    allowedSymbols.length > CHARSETS.symbols.length ||
    [...allowedSymbols].some((c) => !CHARSETS.symbols.includes(c))
  )
    return null;
  if (mode === "pin" && (length < 4 || length > (clean.avoidRepeating ? 10 : 12))) return null;
  if (mode === "passphrase" && (length < 4 || length > 10)) return null;
  if (mode === "random" || mode === "leet") {
    if (length < 8 || length > 128) return null;
    try {
      validatePasswordOptions(clean);
    } catch {
      return null;
    }
  }
  return { name: name.trim(), mode, settings: clean };
}

// Bound the normal strength estimate by the choices permitted by the rules.
// Count placements of required characters, then fill the remaining positions.
// This is an upper bound: different placements can produce the same result.
export function ruleBitLimit(settings: Settings) {
  const { pools, fullPool } = validatePasswordOptions(settings);
  let remaining = settings.length;
  let bits = 0;
  for (const { minimum, chars } of pools) {
    for (let i = 0; i < minimum; i++) {
      const choices = chars.length - (settings.avoidRepeating ? i : 0);
      bits += Math.log2((choices * remaining) / (i + 1));
      remaining--;
    }
  }
  for (let i = remaining; i > 0; i--) {
    bits += Math.log2(fullPool.length - (settings.avoidRepeating ? settings.length - i : 0));
  }
  return Math.floor(bits);
}
