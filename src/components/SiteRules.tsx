import { useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { CHARSETS, validatePasswordOptions } from "@/utils/cryptoGenerator";
import { defaultRules, type Settings } from "@/utils/generatorSettings";

type Props = {
  settings: Settings;
  apply: (patch: Partial<Settings>) => void;
};

export default function SiteRules({ settings, apply }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(defaultRules);
  const { startWithLetter, minDigits, minSymbols, allowedSymbols } = settings;
  const active = Boolean(startWithLetter || minDigits || minSymbols || allowedSymbols);
  const candidate = { ...settings, ...draft };
  let error = "";
  try {
    validatePasswordOptions(candidate);
  } catch (err) {
    error = err instanceof RangeError ? err.message : "These rules cannot be combined.";
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft({ startWithLetter, minDigits, minSymbols, allowedSymbols });
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <button className="site-trigger">
          Site rules {active && <small>Active</small>}
          <ChevronRight />
        </button>
      </DialogTrigger>
      <DialogContent className="site-editor">
        <DialogHeader>
          <DialogTitle>Site rules</DialogTitle>
          <DialogDescription>
            Apply these requirements to random passwords and batches. Length is currently{" "}
            {settings.length} characters.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!error) {
              apply(draft);
              setOpen(false);
            }
          }}
        >
          <label className="letter-rule">
            <input
              type="checkbox"
              checked={draft.startWithLetter}
              onChange={(e) => setDraft({ ...draft, startWithLetter: e.target.checked })}
            />
            Start with a letter
          </label>
          <div className="minimums">
            {(["minDigits", "minSymbols"] as const).map((key) => (
              <label key={key}>
                {key === "minDigits" ? "Minimum digits" : "Minimum symbols"}
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={settings.length}
                  required
                  value={Number.isNaN(draft[key]) ? "" : draft[key]}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.valueAsNumber })}
                />
              </label>
            ))}
          </div>
          <fieldset>
            <legend>Allowed symbols</legend>
            <p>Leave all unselected to use the default set.</p>
            <div className="symbol-grid">
              {[...CHARSETS.symbols].map((char) => {
                const selected = draft.allowedSymbols.includes(char);
                return (
                  <button
                    type="button"
                    key={char}
                    aria-pressed={selected}
                    disabled={
                      settings.excludeAmbiguous && CHARSETS.ambiguous.includes(char) && !selected
                    }
                    onClick={() =>
                      setDraft({
                        ...draft,
                        allowedSymbols: selected
                          ? draft.allowedSymbols.replace(char, "")
                          : draft.allowedSymbols + char,
                      })
                    }
                  >
                    {char}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {settings.requireAllTypes && <p>Each enabled character type is required at least once.</p>}
          {error && <p role="alert">{error}</p>}
          <div className="form-actions">
            <Button variant="ghost" type="button" onClick={() => setDraft(defaultRules)}>
              Clear rules
            </Button>
            <Button type="submit" disabled={!!error}>
              Apply rules
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
