import { useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Hash,
  Minus,
  Plus,
  Puzzle,
  RefreshCw,
  RotateCcw,
  BookOpen,
  LayoutGrid,
  KeyRound,
  Shuffle,
  Type,
} from "lucide-react";
import { toast } from "sonner";

import SiteRules from "./SiteRules";
import GeneratorPresets from "./GeneratorPresets";
import {
  defaults,
  initialOptions,
  ruleBitLimit,
  type Mode,
  type Settings,
} from "@/utils/generatorSettings";
import BatchGenerator from "./BatchGenerator";
import { generatePassphrase, passphraseBits } from "@/utils/passphrase";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "./ui/sheet";
import { ThemeToggle } from "./ThemeToggle";
import PasswordLibrary from "./PasswordLibrary";
import PasswordCategories from "./PasswordCategories";
import PasswordStrengthAnalyzer from "./PasswordStrengthAnalyzer";
import PasswordExportImport, {
  HISTORY_LIMIT,
  type StoredPasswordItem as Entry,
} from "./PasswordExportImport";
import PasswordQRCode from "./PasswordQRCode";
import PasswordExpiryTimer from "./PasswordExpiryTimer";
import KeyboardShortcuts from "./KeyboardShortcuts";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import {
  generateSecurePassword,
  generateSecurePin,
  createSecureMixedPassword,
} from "@/utils/cryptoGenerator";
import { analyzePasswordStrength } from "@/utils/strength";

const modes = [
  ["random", "Random", Shuffle],
  ["passphrase", "Passphrase", BookOpen],
  ["leet", "From text", Type],
  ["pin", "PIN", Hash],
] as const;
const groups = [
  ["includeUppercase", "Uppercase", "A–Z"],
  ["includeLowercase", "Lowercase", "a–z"],
  ["includeNumbers", "Numbers", "0–9"],
  ["includeSymbols", "Symbols", "!@#"],
] as const;
function entry(password: string, type: Mode, category: string, settings?: Settings): Entry {
  return {
    password,
    type,
    category: category || "uncategorized",
    timestamp: new Date(),
    strength: analyzePasswordStrength(
      password,
      type === "passphrase" && settings ? passphraseBits(settings.length) : undefined,
      type === "random" && settings ? ruleBitLimit(settings) : undefined,
    ).strength,
  };
}

function generate(mode: Mode, options: typeof defaults, phrase: string) {
  if (mode === "passphrase")
    return generatePassphrase(options.length, options.separator, options.capitalize);
  if (mode === "pin") return generateSecurePin(options.length, options.avoidRepeating);
  if (mode === "leet")
    return createSecureMixedPassword(
      phrase,
      options.length,
      options.includeLowercase,
      options.includeUppercase,
      options.includeNumbers,
      options.includeSymbols,
      options.excludeAmbiguous,
    );
  return generateSecurePassword(options);
}

export default function PasswordGenerator() {
  const [mode, setMode] = useState<Mode>("random");
  const [options, setOptions] = useState(initialOptions);
  const [phrase, setPhrase] = useState("");
  const [category, setCategory] = useState("");
  const [current, setCurrent] = useState(() => entry(generateSecurePassword(defaults), "random", ""));
  const [history, setHistory] = useState<Entry[]>([current]);
  const [favorites, setFavorites] = useState<Entry[]>([]);
  const [visible, setVisible] = useState(true);
  const [copied, setCopied] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const [recordHistory, setRecordHistory] = useState(true);
  const words = mode === "passphrase";
  const pin = mode === "pin";
  const text = mode === "leet";
  const settings = options[mode];
  const { length } = settings;
  const { password, strength } = current;
  const saved = favorites.findIndex((item) => item.password === password);
  const label = words ? "passphrase" : pin ? "PIN" : "password";
  const min = pin || words ? 4 : 8;
  const max = words ? 10 : pin ? (settings.avoidRepeating ? 10 : 12) : 128;

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(null), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  function remember(item: Entry) {
    if (item.password)
      setHistory((prev) =>
        [item, ...prev.filter((p) => p.password !== item.password)].slice(0, HISTORY_LIMIT),
      );
  }

  function refresh(nextMode = mode, next = options[nextMode], input = phrase, record = true) {
    setError("");
    try {
      const result = entry(generate(nextMode, next, input), nextMode, category, next);
      setCurrent(result);
      if (record && recordHistory) remember(result);
    } catch (err) {
      setCurrent(entry("", nextMode, category));
      setError(err instanceof RangeError ? err.message : "Generation failed. Try again.");
    }
  }

  function update(patch: Partial<typeof defaults>, record = true) {
    const next = { ...settings, ...patch };
    if (!groups.some(([key]) => next[key])) {
      toast.error("Keep at least one character type selected.");
      return;
    }
    if (pin && next.avoidRepeating && next.length > 10) {
      toast.error("Choose 10 digits or fewer for a PIN without repeats.");
      return;
    }
    if (
      next.usePronounceable &&
      (next.startWithLetter || next.minDigits || next.minSymbols || next.allowedSymbols)
    ) {
      toast.error("Clear site rules before turning on pronounceable passwords.");
      return;
    }
    setOptions({ ...options, [mode]: next });
    refresh(mode, next, phrase, record);
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    refresh(next);
  }

  async function copy(value: string, source?: Entry) {
    if (!value) return false;
    try {
      await navigator.clipboard.writeText(value);
      if (source) setCopied(source);
      else toast.success("Copied to clipboard");
      return true;
    } catch {
      toast.error("Clipboard unavailable. Select the value and copy it manually.");
      return false;
    }
  }

  function save(item: Entry) {
    if (!item.password || favorites.some((p) => p.password === item.password)) return;
    setFavorites((prev) => [item, ...prev]);
    toast.success("Saved until you reload this tab");
  }
  function remove(index: number) {
    setFavorites((prev) => prev.filter((_, i) => i !== index));
  }
  function toggleSave() {
    if (saved >= 0) remove(saved);
    else save({ ...current, category: category || "uncategorized" });
  }
  const shortcuts = [
    { key: "g", description: "Generate again", action: () => refresh() },
    { key: "c", description: "Copy", action: () => copy(password, current) },
    { key: "s", description: "Show or hide", action: () => setVisible(!visible) },
    { key: "f", description: "Toggle saved", action: toggleSave },
    { key: "h", description: "Add to history", action: () => remember(current) },
    ...modes.map(([id, name]) => ({
      key: { random: "1", leet: "2", pin: "3", passphrase: "4" }[id],
      description: name,
      action: () => switchMode(id),
    })),
  ];
  const { isListening, toggleListening } = useKeyboardShortcuts(shortcuts);

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <div className="brand">
            <img src="/favicon-dark.png" alt="" className="dark:hidden" />
            <img src="/favicon.png" alt="" className="hidden dark:block" />
            CyberKeyGen
          </div>
          <nav aria-label="Main navigation">
            <button aria-current="page" onClick={() => window.scrollTo(0, 0)}>
              <KeyRound />
              Generator
            </button>
            <PasswordLibrary
              items={history}
              saved={favorites}
              onCopy={copy}
              onSave={save}
              onRemove={(item) => setHistory((prev) => prev.filter((p) => p !== item))}
              onClear={() => setHistory([])}
            />
            <PasswordLibrary
              items={favorites}
              saved={favorites}
              onCopy={copy}
              onRemove={(item) => setFavorites((prev) => prev.filter((p) => p !== item))}
              onClear={() => setFavorites([])}
            />
            <Sheet>
              <SheetTrigger asChild>
                <button>
                  <LayoutGrid />
                  Tools
                </button>
              </SheetTrigger>
              <SheetContent className="toolbox">
                <SheetHeader>
                  <SheetTitle>Tools</SheetTitle>
                  <SheetDescription>
                    History and saved items clear when you reload this tab.
                  </SheetDescription>
                </SheetHeader>
                <label>
                  <input
                    type="checkbox"
                    checked={recordHistory}
                    onChange={(e) => setRecordHistory(e.target.checked)}
                  />
                  Automatically add to history
                </label>
                <PasswordExportImport
                  passwordHistory={history}
                  onImport={(items) => setHistory((prev) => [...items, ...prev].slice(0, HISTORY_LIMIT))}
                />
                <KeyboardShortcuts
                  shortcuts={shortcuts}
                  isEnabled={isListening}
                  onToggle={toggleListening}
                />

                <a
                  href="https://github.com/karthik558/CyberKeyGen/releases"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Puzzle /> Browser extension
                </a>
                <details className="tips">
                  <summary>How can I keep my passwords safe?</summary>
                  Use a unique random password of at least 16 characters for each account. Store it in a
                  password manager and enable two-factor authentication. Avoid personal details and
                  predictable phrases.
                </details>
              </SheetContent>
            </Sheet>
          </nav>
          <ThemeToggle />
        </div>
      </header>
      <main>
        <div className="intro">
          <h1>Password generator</h1>
          <BatchGenerator
            options={options.random}
            copy={copy}
            visible={visible}
            saved={favorites.map((item) => item.password)}
            save={(value) => save(entry(value, "random", category, options.random))}
          />
        </div>
        <section className="workspace" aria-label="Generator">
          <div className="console">
            <div className="modes" role="group" aria-label="Generator mode">
              {modes.map(([id, name, Icon]) => (
                <button key={id} aria-pressed={mode === id} onClick={() => switchMode(id)}>
                  <Icon />
                  {name}
                </button>
              ))}
            </div>
            {text && (
              <div className="phrase">
                <label htmlFor="phrase">Starting word or phrase</label>
                <input
                  id="phrase"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="e.g. quiet morning"
                  value={phrase}
                  onChange={(e) => {
                    setPhrase(e.target.value);
                    setCurrent(entry("", mode, category));
                    setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") refresh();
                  }}
                />
                <small>
                  Press Enter or Generate to transform your text. Character settings apply to the random
                  suffix only.
                </small>
              </div>
            )}
            <div className="preview">
              <div className="meta">
                <div className="rating" data-strength={password ? strength : ""}>
                  <span aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  {password
                    ? strength.charAt(0).toUpperCase() + strength.slice(1).replace("-", " ")
                    : "Unrated"}
                  <small>
                    {[...password].length} {pin ? "digits" : "characters"}
                  </small>
                </div>

                <div className="quick">
                  <button
                    disabled={!password}
                    aria-label={visible ? "Hide value" : "Show value"}
                    title={visible ? "Hide" : "Show"}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <Eye /> : <EyeOff />}
                  </button>
                  <button
                    title={saved >= 0 ? "Remove from saved" : "Save"}
                    disabled={!password}
                    aria-pressed={saved >= 0}
                    onClick={toggleSave}
                  >
                    <Bookmark fill={saved >= 0 ? "currentColor" : "none"} />
                    <span className="sr-only">{saved >= 0 ? "Unsave" : "Save"}</span>
                  </button>
                </div>
              </div>
              <output
                className={words || [...password].length > 24 ? "long" : ""}
                aria-label={label}
                aria-live="off"
              >
                {!password ? (
                  <small role={error ? "alert" : undefined}>
                    {error || (text ? "Enter text to generate" : "Generate a new " + label)}
                  </small>
                ) : !visible ? (
                  "•".repeat([...password].length)
                ) : (
                  [...password].map((char, i) => (
                    <span
                      key={i}
                      className={/\d/.test(char) ? "digit" : /[a-z]/i.test(char) ? "" : "symbol"}
                    >
                      {char}
                    </span>
                  ))
                )}
              </output>

              <div className="actions">
                <button disabled={text && !phrase} onClick={() => refresh()}>
                  <RefreshCw />
                  Generate
                </button>
                <button className="copy" disabled={!password} onClick={() => copy(password, current)}>
                  {copied === current ? (
                    <>
                      <Check />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="tools">
              <PasswordStrengthAnalyzer
                password={password}
                generatedBits={words ? passphraseBits(length) : undefined}
                bitLimit={password && mode === "random" ? ruleBitLimit(settings) : undefined}
              />
              <PasswordQRCode password={password} />
              <PasswordExpiryTimer
                key={mode + password}
                password={password}
                onPasswordExpiry={() => {
                  setCurrent(entry("", mode, category));
                  setHistory((prev) => prev.filter((p) => p.password !== password));
                  setFavorites((prev) => prev.filter((p) => p.password !== password));
                  if (text) setPhrase("");
                }}
              />

              <PasswordCategories
                onSelectCategory={(value) => {
                  setCategory(value);
                  const assign = (item: Entry) =>
                    item.password === password ? { ...item, category: value } : item;
                  setCurrent(assign);
                  setHistory((prev) => prev.map(assign));
                  setFavorites((prev) => prev.map(assign));
                }}
                selectedCategory={category}
              />
            </div>
          </div>
          <div className="custom">
            <div className="settings-head">
              <h2>Customize</h2>
              <GeneratorPresets
                mode={mode}
                settings={settings}
                onApply={(preset) => {
                  setMode(preset.mode);
                  setPhrase("");
                  setOptions((prev) => ({ ...prev, [preset.mode]: preset.settings }));
                  refresh(preset.mode, preset.settings, "");
                }}
              />
              <button
                onClick={() => {
                  setPhrase("");
                  setOptions({ ...options, [mode]: initialOptions[mode] });
                  refresh(mode, initialOptions[mode], "");
                }}
              >
                <RotateCcw /> Reset
              </button>
            </div>
            <div className="length">
              <div className="line">
                <h3>{words ? "Word count" : pin ? "PIN length" : "Password length"}</h3>
                <div className="stepper">
                  <button
                    aria-label="Decrease length"
                    disabled={length <= min}
                    onClick={() => update({ length: length - 1 })}
                  >
                    <Minus />
                  </button>
                  <b>{length}</b>
                  <button
                    aria-label="Increase length"
                    disabled={length >= max}
                    onClick={() => update({ length: length + 1 })}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <input
                type="range"
                aria-label="Length"
                min={min}
                max={max}
                value={length}
                onChange={(event) => update({ length: event.target.valueAsNumber }, false)}
                onPointerUp={() => recordHistory && remember(current)}
                onKeyUp={() => recordHistory && remember(current)}
              />
              <div className="presets">
                {(words ? [4, 5, 6, 8, 10] : pin ? [4, 6, 8, 10, 12] : [12, 16, 24, 32, 64]).map((n) => (
                  <button
                    key={n}
                    disabled={n > max}
                    aria-pressed={n === length}
                    onClick={() => update({ length: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="types">
              <h3>
                {words
                  ? "Word separator"
                  : pin
                    ? "PIN options"
                    : text
                      ? "Random suffix"
                      : "Character types"}
              </h3>
              {words ? (
                <>
                  <div className="presets separators">
                    {["-", ".", "_", " ", "/"].map((value) => (
                      <button
                        key={value}
                        aria-pressed={settings.separator === value}
                        onClick={() => update({ separator: value })}
                      >
                        {value === " " ? "Space" : value}
                      </button>
                    ))}
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      checked={settings.capitalize}
                      onChange={() => update({ capitalize: !settings.capitalize })}
                    />
                    Capitalize words
                  </label>
                </>
              ) : pin ? (
                <label>
                  <input
                    type="checkbox"
                    checked={settings.avoidRepeating}
                    onChange={() => update({ avoidRepeating: !settings.avoidRepeating })}
                  />
                  Unique digits only
                </label>
              ) : (
                <div>
                  {groups.map(([key, name, sample]) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        disabled={settings.usePronounceable && key === "includeLowercase"}
                        checked={settings[key]}
                        onChange={() => update({ [key]: !settings[key] })}
                      />
                      {name} <small>{sample}</small>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {mode === "random" && !settings.usePronounceable && (
              <SiteRules settings={settings} apply={update} />
            )}
            <div className="extras">
              {!pin && !words && (
                <details key={mode}>
                  <summary>
                    Advanced options <ChevronDown />
                  </summary>
                  <div>
                    <label>
                      <input
                        type="checkbox"
                        checked={settings.excludeAmbiguous}
                        disabled={settings.usePronounceable}
                        onChange={() => update({ excludeAmbiguous: !settings.excludeAmbiguous })}
                      />
                      Exclude ambiguous characters
                    </label>
                    {!text && (
                      <>
                        <label>
                          <input
                            type="checkbox"
                            checked={settings.requireAllTypes}
                            disabled={settings.usePronounceable}
                            onChange={() => update({ requireAllTypes: !settings.requireAllTypes })}
                          />
                          Require every selected type
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={settings.avoidRepeating}
                            disabled={settings.usePronounceable}
                            onChange={() => update({ avoidRepeating: !settings.avoidRepeating })}
                          />
                          No repeated characters
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={settings.usePronounceable}
                            onChange={() =>
                              update({
                                usePronounceable: !settings.usePronounceable,
                                includeLowercase: true,
                              })
                            }
                          />
                          Pronounceable password
                        </label>
                      </>
                    )}
                  </div>
                </details>
              )}
            </div>
          </div>
        </section>
      </main>
      <footer>© 2026 CyberKeyGen.</footer>
    </div>
  );
}
