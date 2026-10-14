"use client";

import * as React from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  BaselineIcon,
  BoldIcon,
  CheckIcon,
  CodeIcon,
  Heading2Icon,
  Heading3Icon,
  Heading4Icon,
  HighlighterIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  Loader2Icon,
  MinusIcon,
  QuoteIcon,
  Redo2Icon,
  SquareCodeIcon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
  type LucideIcon,
} from "lucide-react";

import { IMAGE_MIME_TYPES } from "@/constants";
import {
  RICH_TEXT_COLORS,
  richTextColorValue,
  richTextHighlightValue,
} from "@/lib/rich-text-colors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ToolbarItem {
  name: string;
  label: string;
  icon: LucideIcon;
  run: (editor: Editor) => void;
  attrs?: Record<string, unknown>;
}

const GROUPS: ToolbarItem[][] = [
  [
    {
      name: "bold",
      label: "Bold",
      icon: BoldIcon,
      run: (e) => e.chain().focus().toggleBold().run(),
    },
    {
      name: "italic",
      label: "Italic",
      icon: ItalicIcon,
      run: (e) => e.chain().focus().toggleItalic().run(),
    },
    {
      name: "underline",
      label: "Underline",
      icon: UnderlineIcon,
      run: (e) => e.chain().focus().toggleUnderline().run(),
    },
    {
      name: "strike",
      label: "Strikethrough",
      icon: StrikethroughIcon,
      run: (e) => e.chain().focus().toggleStrike().run(),
    },
    {
      name: "code",
      label: "Inline code",
      icon: CodeIcon,
      run: (e) => e.chain().focus().toggleCode().run(),
    },
  ],
  [
    {
      name: "heading",
      attrs: { level: 2 },
      label: "Heading 2",
      icon: Heading2Icon,
      run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      name: "heading",
      attrs: { level: 3 },
      label: "Heading 3",
      icon: Heading3Icon,
      run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      name: "heading",
      attrs: { level: 4 },
      label: "Heading 4",
      icon: Heading4Icon,
      run: (e) => e.chain().focus().toggleHeading({ level: 4 }).run(),
    },
  ],
  [
    {
      name: "bulletList",
      label: "Bullet list",
      icon: ListIcon,
      run: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      name: "orderedList",
      label: "Numbered list",
      icon: ListOrderedIcon,
      run: (e) => e.chain().focus().toggleOrderedList().run(),
    },
    {
      name: "blockquote",
      label: "Quote",
      icon: QuoteIcon,
      run: (e) => e.chain().focus().toggleBlockquote().run(),
    },
    {
      name: "codeBlock",
      label: "Code block",
      icon: SquareCodeIcon,
      run: (e) => e.chain().focus().toggleCodeBlock().run(),
    },
  ],
];

const itemKey = (item: ToolbarItem) =>
  `${item.name}${item.attrs ? JSON.stringify(item.attrs) : ""}`;

function ToolbarTooltip({
  label,
  children,
}: {
  label: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function EditorToolbar({
  editor,
  onPickImage,
  uploading,
}: {
  editor: Editor;
  onPickImage?: (file: File) => void;
  uploading: boolean;
}) {
  // Selector-based subscription: the toolbar re-renders only when an active state flips, not per keystroke.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: Object.fromEntries(
        GROUPS.flat().map((item) => [
          itemKey(item),
          e.isActive(item.name, item.attrs),
        ]),
      ),
      link: e.isActive("link"),
      color: (e.getAttributes("textStyle").color as string | undefined) ?? null,
      highlight:
        (e.getAttributes("textStyle").backgroundColor as string | undefined) ??
        null,
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="bg-muted/40 flex flex-wrap items-center gap-0.5 border-b p-1">
      {GROUPS.map((group, i) => (
        <React.Fragment key={i}>
          {i > 0 && (
            <Separator
              orientation="vertical"
              className="mx-1 data-vertical:h-5"
            />
          )}
          {group.map((item) => (
            <ToolbarTooltip key={itemKey(item)} label={item.label}>
              <Toggle
                size="sm"
                aria-label={item.label}
                pressed={state.active[itemKey(item)] ?? false}
                onPressedChange={() => item.run(editor)}
              >
                <item.icon />
              </Toggle>
            </ToolbarTooltip>
          ))}
        </React.Fragment>
      ))}

      <Separator orientation="vertical" className="mx-1 data-vertical:h-5" />
      <PaletteButton editor={editor} kind="color" current={state.color} />
      <PaletteButton
        editor={editor}
        kind="highlight"
        current={state.highlight}
      />
      <LinkButton editor={editor} active={state.link} />
      <ToolbarTooltip label="Divider">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Divider"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <MinusIcon />
        </Button>
      </ToolbarTooltip>
      {onPickImage && (
        <>
          <ToolbarTooltip label="Insert image">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Insert image"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2Icon className="animate-spin" />
              ) : (
                <ImageIcon />
              )}
            </Button>
          </ToolbarTooltip>
          <input
            ref={fileInputRef}
            type="file"
            accept={IMAGE_MIME_TYPES.join(",")}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) onPickImage(file);
            }}
          />
        </>
      )}

      <div className="ml-auto flex items-center gap-0.5">
        <ToolbarTooltip label="Undo">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            disabled={!state.canUndo}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2Icon />
          </Button>
        </ToolbarTooltip>
        <ToolbarTooltip label="Redo">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            disabled={!state.canRedo}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2Icon />
          </Button>
        </ToolbarTooltip>
      </div>
    </div>
  );
}

function LinkButton({ editor, active }: { editor: Editor; active: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [url, setUrl] = React.useState("");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    const href = url.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (href) chain.setLink({ href }).run();
    else chain.unsetLink().run();
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setUrl((editor.getAttributes("link").href as string) ?? "");
        setOpen(next);
      }}
    >
      <ToolbarTooltip label="Link">
        <PopoverTrigger asChild>
          <Toggle size="sm" aria-label="Link" pressed={active}>
            <LinkIcon />
          </Toggle>
        </PopoverTrigger>
      </ToolbarTooltip>
      <PopoverContent align="start" className="w-80">
        {/* Not a <form>: the editor usually lives inside the page's form, and nested forms are invalid. */}
        <div className="flex gap-2">
          <Input
            type="url"
            placeholder="https://example.com"
            value={url}
            autoFocus
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply(e)}
          />
          <Button type="button" size="sm" onClick={apply}>
            Apply
          </Button>
        </div>
        {active && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="text-destructive mt-1 h-auto px-0"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              setOpen(false);
            }}
          >
            Remove link
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

const PALETTES = {
  color: {
    label: "Text color",
    valueOf: richTextColorValue,
    noneLabel: "Default",
    noneClassName: "bg-foreground",
    preview: false,
  },
  highlight: {
    label: "Highlight",
    valueOf: richTextHighlightValue,
    noneLabel: "None",
    noneClassName: "bg-background",
    // Swatches show a sample "A" on the tint — you judge a highlight by how text reads on it.
    preview: true,
  },
} as const;

function PaletteButton({
  editor,
  kind,
  current,
}: {
  editor: Editor;
  kind: keyof typeof PALETTES;
  current: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const palette = PALETTES[kind];

  function apply(value: string | null) {
    const chain = editor.chain().focus();
    if (kind === "color") {
      (value ? chain.setColor(value) : chain.unsetColor()).run();
    } else {
      (value
        ? chain.setBackgroundColor(value)
        : chain.unsetBackgroundColor()
      ).run();
    }
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ToolbarTooltip label={palette.label}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={palette.label}
            style={
              kind === "highlight" && current
                ? { backgroundColor: current }
                : undefined
            }
          >
            {kind === "color" ? (
              <BaselineIcon style={current ? { color: current } : undefined} />
            ) : (
              <HighlighterIcon />
            )}
          </Button>
        </PopoverTrigger>
      </ToolbarTooltip>
      <PopoverContent align="start" className="w-auto p-2">
        <div className="grid grid-cols-4 gap-1.5">
          <Swatch
            label={palette.noneLabel}
            active={!current}
            onClick={() => apply(null)}
            className={palette.noneClassName}
            preview={palette.preview}
          />
          {RICH_TEXT_COLORS.map(({ name, label }) => {
            const value = palette.valueOf(name);
            return (
              <Swatch
                key={name}
                label={label}
                active={current === value}
                onClick={() => apply(value)}
                style={{ background: value }}
                preview={palette.preview}
              />
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Swatch({
  label,
  active,
  onClick,
  className,
  preview,
  style,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  className?: string;
  preview?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <ToolbarTooltip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
        style={style}
        className={cn(
          "ring-offset-background focus-visible:ring-ring grid size-7 place-items-center rounded-md transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          active && "ring-ring ring-2 ring-offset-2",
          preview && "border-border border",
          className,
        )}
      >
        {preview ? (
          <span className="text-foreground text-sm font-semibold">A</span>
        ) : (
          active && <CheckIcon className="text-background size-3.5" />
        )}
      </button>
    </ToolbarTooltip>
  );
}
