// Check for 3+ consecutive characters along keyboard walks or alphabet
function hasSequentialOrKeyboardWalk(pwd: string): boolean {
  if (pwd.length < 3) return false;
  const lower = pwd.toLowerCase();
  
  const walks = [
    "abcdefghijklmnopqrstuvwxyz",
    "01234567890",
    "qwertyuiop",
    "asdfghjkl",
    "zxcvbnm"
  ];

  for (const walk of walks) {
    const revWalk = walk.split("").reverse().join("");
    for (let i = 0; i <= walk.length - 3; i++) {
      const fwd = walk.slice(i, i + 3);
      const rev = revWalk.slice(i, i + 3);
      if (lower.includes(fwd) || lower.includes(rev)) {
        return true;
      }
    }
  }
  return false;
}

// Check for repeating cycles like Aa1!Aa1! or abcabc
function hasRepeatingCycles(pwd: string): boolean {
  if (pwd.length < 4) return false;
  for (let len = 2; len <= Math.floor(pwd.length / 2); len++) {
    for (let i = 0; i <= pwd.length - 2 * len; i++) {
      const chunk = pwd.slice(i, i + len);
      if (pwd.slice(i + len, i + 2 * len) === chunk) {
        return true;
      }
    }
  }
  return false;
}

// Common dictionary or predictable tokens
const COMMON_TOKENS = [
  "password", "qwerty", "123456", "admin", "letmein", "welcome",
  "iloveyou", "monkey", "dragon", "master", "sunshine", "football"
];

function hasCommonDictionaryPatterns(pwd: string): boolean {
  const lower = pwd.toLowerCase();
  return COMMON_TOKENS.some(token => lower.includes(token));
}

export function analyzePasswordStrength(password: string, generatedBits?: number, bitLimit = Infinity) {
  if (!password) {
    return {
      entropyBits: 0,
      strength: "weak" as const,
      score: 0,
      timeToCrack: "Instantly",
      hasMinLength: false,
      hasLowercase: false,
      hasUppercase: false,
      hasNumber: false,
      hasSymbol: false,
      hasNoRepeatingChars: true,
      hasNoRepeatingCycles: true,
      hasNoSequentialOrWalk: true,
      hasNoCommonPatterns: true,
    };
  }

  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const hasMinLength = password.length >= 12;

  const hasNoRepeatingChars = !/(.)\1{2,}/.test(password);
  const hasNoRepeatingCycles = !hasRepeatingCycles(password);
  const hasNoSequentialOrWalk = !hasSequentialOrKeyboardWalk(password);
  const hasNoCommonPatterns = !hasCommonDictionaryPatterns(password);

  let poolSize = 0;
  if (hasLowercase) poolSize += 26;
  if (hasUppercase) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 33;
  if (poolSize === 0) poolSize = 26;

  // Theoretical Shannon entropy: L * log2(poolSize)
  const rawEntropy = password.length * (Math.log(poolSize) / Math.LN2);

  // Pattern penalties
  let penalty = 0;
  if (!hasNoRepeatingChars) penalty += 8;
  if (!hasNoRepeatingCycles) penalty += 18;
  if (!hasNoSequentialOrWalk) penalty += 12;
  if (!hasNoCommonPatterns) penalty += 20;

  // Repetition frequency deduction
  const uniqueCount = new Set(password).size;
  if (uniqueCount < password.length * 0.5) {
    penalty += Math.round((password.length - uniqueCount) * 1.5);
  }

  const entropyBits = generatedBits ?? Math.min(bitLimit, Math.max(1, Math.round(rawEntropy - penalty)));

  // Determine strength
  let strength: "weak" | "moderate" | "strong" | "very-strong";
  let score: number;
  if (entropyBits < 38 || password.length < 8) {
    strength = "weak";
    score = 25;
  } else if (entropyBits < 60 || password.length < 12) {
    strength = "moderate";
    score = 50;
  } else if (entropyBits < 80 || password.length < 16) {
    strength = "strong";
    score = 75;
  } else {
    strength = "very-strong";
    score = 100;
  }

  // Crack time assuming 10 billion guesses/sec (modern GPU hashcat cluster)
  const guesses = Math.pow(2, Math.min(120, entropyBits));
  const attemptsPerSecond = 1e10;
  const seconds = guesses / attemptsPerSecond;

  let timeToCrack: string;
  if (seconds < 1) timeToCrack = "Instantly";
  else if (seconds < 60) timeToCrack = `${Math.round(seconds)} seconds`;
  else if (seconds < 3600) timeToCrack = `${Math.round(seconds / 60)} minutes`;
  else if (seconds < 86400) timeToCrack = `${Math.round(seconds / 3600)} hours`;
  else if (seconds < 31536000) timeToCrack = `${Math.round(seconds / 86400)} days`;
  else if (seconds < 31536000 * 1000) timeToCrack = `${Math.round(seconds / 31536000)} years`;
  else timeToCrack = "Centuries";

  return {
    entropyBits,
    strength,
    score,
    timeToCrack,
    hasMinLength,
    hasLowercase,
    hasUppercase,
    hasNumber,
    hasSymbol,
    hasNoRepeatingChars,
    hasNoRepeatingCycles,
    hasNoSequentialOrWalk,
    hasNoCommonPatterns,
  };
}

