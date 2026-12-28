import { useState } from "react";
import { Bookmark, Copy, Layers, RefreshCw, Eye, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { generateSecurePassword, type PasswordGenerationOptions } from "@/utils/cryptoGenerator";

interface BatchProps {
  options: PasswordGenerationOptions;
  copy: (value: string) => Promise<boolean>;
  save: (value: string) => void;
  saved: string[];
  visible: boolean;
}

export default function BatchGenerator({ options, copy, save, saved, visible }: BatchProps) {
  const [count, setCount] = useState(5);
  const [values, setValues] = useState<string[]>([]);
  const [show, setShow] = useState(visible);
  const [error, setError] = useState("");

  function generate(size: number) {
    setCount(size);
    setError("");
    try {
      const batch = new Set<string>();
      for (let i = 0; i < size * 3 && batch.size < size; i++) batch.add(generateSecurePassword(options));
      if (batch.size < size) throw new Error();
      setValues([...batch]);
    } catch (err) {
      setValues([]);
      setError(
        err instanceof RangeError
          ? err.message
          : "Adjust your Random settings to allow more combinations, then try again.",
      );
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) {
          setShow(visible);
          generate(count);
        } else setValues([]);
      }}
    >
      <DialogTrigger asChild>
        <button className="batch-trigger">
          <Layers /> Batch
        </button>
      </DialogTrigger>
      <DialogContent className="batch">
        <DialogHeader>
          <DialogTitle>Random passwords</DialogTitle>
          <DialogDescription>
            Uses your Random settings ({options.length} characters). Only passwords you save are kept
            when you close this list.
          </DialogDescription>
        </DialogHeader>
        <div className="batch-buttons">
          {[5, 10, 20].map((n) => (
            <button key={n} aria-pressed={count === n} onClick={() => generate(n)}>
              {n}
            </button>
          ))}
          <button aria-label={show ? "Hide batch" : "Show batch"} onClick={() => setShow(!show)}>
            {show ? <EyeOff /> : <Eye />}
          </button>
          <button aria-label="Regenerate batch" onClick={() => generate(count)}>
            <RefreshCw />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="batch-list">
          {values.map((value, index) => (
            <div key={index}>
              <code>{show ? value : "••••••••"}</code>
              <button
                disabled={saved.includes(value)}
                onClick={() => save(value)}
                aria-label={`Save password ${index + 1}`}
              >
                <Bookmark fill={saved.includes(value) ? "currentColor" : "none"} />
              </button>
              <button aria-label={`Copy password ${index + 1}`} onClick={() => copy(value)}>
                <Copy />
              </button>
            </div>
          ))}
        </div>
        <button disabled={!values.length} className="copy-all" onClick={() => copy(values.join("\n"))}>
          <Copy />
          Copy all
        </button>
      </DialogContent>
    </Dialog>
  );
}
