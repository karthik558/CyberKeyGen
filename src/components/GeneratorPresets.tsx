import { useState } from "react";
import { SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  parsePreset,
  presetKey,
  type Mode,
  type Preset,
  type Settings,
} from "@/utils/generatorSettings";

const titles = { random: "Random", leet: "From text", pin: "PIN", passphrase: "Passphrase" };
type Props = {
  mode: Mode;
  settings: Settings;
  onApply: (preset: Preset) => void;
};

function readPresets(): Preset[] {
  const values: unknown = JSON.parse(localStorage.getItem(presetKey) ?? "[]");
  if (!Array.isArray(values)) throw new Error("Invalid preset list");
  return values.map(parsePreset).filter((preset): preset is Preset => !!preset);
}

export default function GeneratorPresets({ mode, settings, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  function store(next: Preset[]) {
    try {
      if (next.length) localStorage.setItem(presetKey, JSON.stringify(next));
      else localStorage.removeItem(presetKey);
      setPresets(next);
      setError("");
      setName("");
      setDeleting(null);
    } catch {
      setError("Cannot save presets. Check browser storage permissions.");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setError("");
          setName("");
          setDeleting(null);
          try {
            setPresets(readPresets());
          } catch {
            setError("Cannot read presets in this browser.");
          }
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <button className="preset-trigger">
          <SlidersHorizontal /> Presets
        </button>
      </DialogTrigger>
      <DialogContent className="preset-editor">
        <DialogHeader>
          <DialogTitle>Generator presets</DialogTitle>
          <DialogDescription>
            Save names and settings in this browser. Passwords and starting phrases are excluded.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const preset = parsePreset({ name, mode, settings });
            if (!preset) {
              setError("Check the generator settings before saving.");
              return;
            }
            if (presets.some((item) => item.name.toLowerCase() === preset.name.toLowerCase())) {
              setError("A preset with this name already exists.");
              return;
            }
            store([preset, ...presets]);
          }}
        >
          <label htmlFor="preset-name">Save current {titles[mode]} settings</label>
          <div className="preset-input">
            <input
              id="preset-name"
              autoComplete="off"
              value={name}
              placeholder="Preset name"
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit" disabled={!name.trim()}>
              Save
            </Button>
          </div>
          {error && <p role="alert">{error}</p>}
        </form>
        {!!presets.length && (
          <div className="preset-list">
            {presets.map((item) => (
              <div key={item.name}>
                <button
                  className="apply-preset"
                  disabled={deleting === item.name}
                  onClick={() => {
                    onApply(item);
                    setOpen(false);
                  }}
                >
                  <strong>{item.name}</strong>
                  <small>
                    {titles[item.mode]} · {item.settings.length}{" "}
                    {item.mode === "passphrase"
                      ? "words"
                      : item.mode === "pin"
                        ? "digits"
                        : "characters"}
                  </small>
                </button>
                {deleting === item.name ? (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => setDeleting(null)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={() => store(presets.filter((p) => p !== item))}>
                      Delete
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => setDeleting(item.name)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
