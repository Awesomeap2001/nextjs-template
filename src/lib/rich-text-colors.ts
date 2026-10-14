/**
 * Text + highlight colors allowed in rich text. Stored as CSS variables (not
 * hex) so each re-tunes per theme (globals.css) and the sanitizer can allowlist
 * exact values.
 */
export const RICH_TEXT_COLORS = [
  { name: "red", label: "Red" },
  { name: "orange", label: "Orange" },
  { name: "amber", label: "Amber" },
  { name: "green", label: "Green" },
  { name: "blue", label: "Blue" },
  { name: "purple", label: "Purple" },
  { name: "pink", label: "Pink" },
] as const;

export const richTextColorValue = (name: string) => `var(--rich-text-${name})`;

export const richTextHighlightValue = (name: string) =>
  `var(--rich-text-bg-${name})`;

const names = RICH_TEXT_COLORS.map((c) => c.name).join("|");

export const RICH_TEXT_COLOR_PATTERN = new RegExp(
  `^var\\(--rich-text-(?:${names})\\)$`,
);

export const RICH_TEXT_HIGHLIGHT_PATTERN = new RegExp(
  `^var\\(--rich-text-bg-(?:${names})\\)$`,
);
