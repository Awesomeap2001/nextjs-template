"use client";

import * as React from "react";
import { XIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function TagInput({
  id,
  value,
  onChange,
  suggestions = [],
  max = 10,
  maxLength = 50,
  placeholder = "Add a tag…",
  className,
  "aria-invalid": ariaInvalid,
}: {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  max?: number;
  maxLength?: number;
  placeholder?: string;
  className?: string;
  "aria-invalid"?: boolean;
}) {
  const [draft, setDraft] = React.useState("");
  const listId = React.useId();
  const full = value.length >= max;
  const taken = new Set(value.map((t) => t.toLowerCase()));

  function commit(raw: string) {
    const tag = raw.trim().slice(0, maxLength);
    setDraft("");
    if (tag && !full && !taken.has(tag.toLowerCase()))
      onChange([...value, tag]);
  }

  return (
    <div
      className={cn(
        "border-input focus-within:border-ring focus-within:ring-ring/50 dark:bg-input/30 flex min-h-8 flex-wrap items-center gap-1 rounded-lg border bg-transparent px-1 py-1 text-sm transition-colors focus-within:ring-3",
        ariaInvalid && "border-destructive ring-destructive/20 ring-3",
        className,
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="bg-muted flex h-6 items-center gap-1 rounded-sm pr-0.5 pl-2 text-xs font-medium"
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            className="hover:bg-background/60 rounded-sm p-0.5 opacity-60 hover:opacity-100"
            onClick={() => onChange(value.filter((t) => t !== tag))}
          >
            <XIcon className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        list={listId}
        value={draft}
        disabled={full}
        maxLength={maxLength}
        aria-invalid={ariaInvalid}
        placeholder={full ? `Max ${max} tags` : placeholder}
        className="placeholder:text-muted-foreground min-w-24 flex-1 bg-transparent px-1.5 outline-none disabled:cursor-not-allowed"
        onChange={(e) => {
          const next = e.target.value;
          const native = e.nativeEvent;
          // A datalist pick isn't typing: Chrome sends insertReplacementText, Firefox a non-InputEvent.
          const picked =
            !(native instanceof InputEvent) ||
            native.inputType === "insertReplacementText";
          if (picked && suggestions.includes(next)) commit(next);
          else if (next.endsWith(",")) commit(next.slice(0, -1));
          else setDraft(next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => commit(draft)}
      />
      <datalist id={listId}>
        {suggestions
          .filter((s) => !taken.has(s.toLowerCase()))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
    </div>
  );
}
