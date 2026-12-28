import { useState } from "react";
import { Bookmark, Copy, Eye, EyeOff, History, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import type { StoredPasswordItem as Entry } from "./PasswordExportImport";

// Let the browser dismiss its own picker before Radix handles Escape on document.
function guardPickerEscape(filters: HTMLDivElement) {
  if (!CSS.supports("selector(select:open)")) return;
  function guard(event: KeyboardEvent) {
    if (event.key === "Escape" && filters.querySelector("select:open")) event.stopPropagation();
  }
  window.addEventListener("keydown", guard, true);
  return () => window.removeEventListener("keydown", guard, true);
}

const names = { random: "Random", passphrase: "Passphrase", leet: "From text", pin: "PIN" };
type Props = {
  items: Entry[];
  saved: Entry[];
  onCopy: (value: string) => Promise<boolean>;
  onSave?: (item: Entry) => void;
  onRemove: (item: Entry) => void;
  onClear: () => void;
};

export default function PasswordLibrary({ items, saved, onCopy, onSave, onRemove, onClear }: Props) {
  const [revealed, setRevealed] = useState<Entry | "all" | null>(null);
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [confirm, setConfirm] = useState(false);
  const title = onSave ? "History" : "Saved";
  const Icon = onSave ? History : Bookmark;
  const categories = [...new Set(items.map((item) => item.category || "uncategorized"))];
  const filtered = items.filter(
    (item) =>
      (!type || item.type === type) && (!category || (item.category || "uncategorized") === category),
  );

  function reset() {
    setRevealed(null);
    setConfirm(false);
    setType("");
    setCategory("");
  }

  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) reset();
      }}
    >
      <SheetTrigger asChild>
        <button
          aria-label={`${onSave ? "Open password history" : "Open saved passwords"} (${items.length})`}
        >
          <Icon />
          <span className="nav-label">
            {title}
            <span className="count">{items.length}</span>
          </span>
        </button>
      </SheetTrigger>
      <SheetContent className="password-library">
        <SheetHeader>
          <SheetTitle>{onSave ? "Password history" : "Saved passwords"}</SheetTitle>
          <SheetDescription>Reloading this tab clears this list.</SheetDescription>
        </SheetHeader>
        {!items.length ? (
          <p className="my-10 text-muted-foreground">
            {onSave ? "No passwords in history." : "Use the bookmark to save a password here."}
          </p>
        ) : (
          <>
            <div className="filters" ref={guardPickerEscape}>
              <div className="select-field">
                <select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">All types</option>
                  {Object.entries(names).map(([id, name]) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="select-field">
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="library-actions">
              <button onClick={() => setRevealed(revealed === "all" ? null : "all")}>
                {revealed === "all" ? (
                  <>
                    <EyeOff />
                    Hide all
                  </>
                ) : (
                  <>
                    <Eye />
                    Show all
                  </>
                )}
              </button>
              <button onClick={() => setConfirm(true)}>
                <Trash2 />
                Clear all
              </button>
            </div>
            {confirm && (
              <div className="library-actions bg-secondary p-2" role="group" aria-label="Confirm clear">
                <span>Clear all {items.length} items?</span>
                <button onClick={() => setConfirm(false)}>Cancel</button>
                <button
                  onClick={() => {
                    reset();
                    onClear();
                  }}
                >
                  Clear
                </button>
              </div>
            )}
            {!filtered.length && <p className="mt-6">No matching passwords.</p>}
            {filtered.map((item, i) => {
              const show = revealed === "all" || revealed === item;
              const bookmarked = saved.some((p) => p.password === item.password);
              return (
                <article key={i}>
                  <div className="entry-info">
                    <strong>{names[item.type]}</strong>
                    {item.category && item.category !== "uncategorized" && <span>{item.category}</span>}
                    <time>{item.timestamp.toLocaleTimeString()}</time>
                  </div>
                  <code>{show ? item.password : "••••••••••••"}</code>
                  <div className="library-actions">
                    <span className="capitalize mr-auto">{item.strength.replace("-", " ")}</span>
                    <button
                      aria-label={show ? "Hide password" : "Reveal password"}
                      onClick={() => setRevealed(show ? null : item)}
                    >
                      {show ? <EyeOff /> : <Eye />}
                    </button>
                    <button aria-label="Copy password" onClick={() => onCopy(item.password)}>
                      <Copy />
                    </button>
                    {onSave && (
                      <button
                        disabled={bookmarked}
                        aria-label="Save password"
                        onClick={() => onSave(item)}
                      >
                        <Bookmark fill={bookmarked ? "currentColor" : "none"} />
                      </button>
                    )}
                    <button
                      aria-label="Remove password"
                      onClick={() => {
                        onRemove(item);
                        if (revealed === item) setRevealed(null);
                        if (category && items.filter((p) => p.category === category).length === 1)
                          setCategory("");
                        if (items.length === 1) reset();
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </article>
              );
            })}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
