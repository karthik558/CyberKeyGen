import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHARSETS,
  generateSecurePassword,
  generateSecurePin,
  createSecureMixedPassword,
} from "../src/utils/cryptoGenerator.ts";

test("unique passwords can use the entire selected pool without repeating", () => {
  for (let i = 0; i < 50; i++) {
    const password = generateSecurePassword({
      length: 10,
      includeLowercase: false,
      includeUppercase: false,
      includeSymbols: false,
      avoidRepeating: true,
    });
    assert.equal([...password].sort().join(""), CHARSETS.numbers);
  }
  assert.throws(() => generateSecurePassword({ length: 128, avoidRepeating: true }), RangeError);
});

test("text passwords respect the requested length with short suffixes and Unicode", () => {
  for (const phrase of ["a", "example", "hello🌷world", "a very long sentence"]) {
    for (let length = 8; length <= 20; length++) {
      const value = createSecureMixedPassword(phrase, length, true, true, true, true, false);
      assert.equal([...value].length, length);
      assert.ok(value.isWellFormed());
    }
  }
});

test("pronounceable passwords keep all requested character types", () => {
  for (let i = 0; i < 100; i++) {
    const result = generateSecurePassword({ length: 12, usePronounceable: true });
    assert.equal(result.length, 12);
    for (const pattern of [/[A-Z]/, /[a-z]/, /[0-9]/, /[^a-zA-Z0-9]/]) assert.match(result, pattern);
  }
});

test("PINs preserve length and support unique digits through length ten", () => {
  for (let length = 4; length <= 12; length++) {
    const pin = generateSecurePin(length, length <= 10);
    assert.equal(pin.length, length);
    assert.match(pin, /^\d+$/);
    if (length <= 10) assert.equal(new Set(pin).size, length);
  }
});

import { generatePassphrase, passphraseBits } from "../src/utils/passphrase.ts";
import { analyzePasswordStrength } from "../src/utils/strength.ts";

test("passphrases use the requested number of words, case and separator", () => {
  for (let length = 4; length <= 10; length++) {
    for (const separator of ["-", ".", " ", "_", "/"]) {
      const words = generatePassphrase(length, separator, true).split(separator);
      assert.equal(words.length, length);
      for (const word of words) assert.match(word, /^[A-Z][a-z]+$/);
    }
  }
  assert.throws(() => generatePassphrase(3, "-", false), RangeError);
});

test("passphrase estimates use word choice independent of formatting", () => {
  const phrase = generatePassphrase(6, "-", false);
  assert.equal(passphraseBits(6), 66);
  assert.equal(analyzePasswordStrength(phrase, passphraseBits(6)).entropyBits, 66);
});
