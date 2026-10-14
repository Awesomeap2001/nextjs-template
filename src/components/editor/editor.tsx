"use client";

import * as React from "react";
import {
  EditorContent,
  useEditor,
  type Editor as TiptapEditor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import {
  BackgroundColor,
  Color,
  TextStyle,
} from "@tiptap/extension-text-style";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { toast } from "sonner";

import { IMAGE_MIME_TYPES } from "@/constants";
import { cn } from "@/lib/utils";

import { EditorToolbar } from "./editor-toolbar";

export interface EditorProps {
  /** HTML. `""` means empty. */
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  /** Uploads an image and resolves to its URL. Omit to disable images. */
  onImageUpload?: (file: File) => Promise<string>;
  maxImageSizeMb?: number;
  id?: string;
  className?: string;
  "aria-invalid"?: boolean;
}

export function Editor({
  value,
  onChange,
  placeholder = "Start writing…",
  onImageUpload,
  maxImageSizeMb = 5,
  id,
  className,
  "aria-invalid": ariaInvalid,
}: EditorProps) {
  const [uploading, setUploading] = React.useState(false);
  const onChangeRef = React.useRef(onChange);
  const editorRef = React.useRef<TiptapEditor | null>(null);

  React.useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const insertImage = React.useCallback(
    async (file: File, pos?: number) => {
      const editor = editorRef.current;
      if (!onImageUpload || !editor) return;
      if (!IMAGE_MIME_TYPES.includes(file.type)) {
        toast.error("Unsupported image type");
        return;
      }
      if (file.size > maxImageSizeMb * 1024 * 1024) {
        toast.error(`Image must be under ${maxImageSizeMb}MB`);
        return;
      }
      setUploading(true);
      try {
        const src = await onImageUpload(file);
        const alt = file.name.replace(/\.[^.]+$/, "");
        const chain = editor.chain().focus();
        (pos === undefined
          ? chain.setImage({ src, alt })
          : chain.insertContentAt(pos, { type: "image", attrs: { src, alt } })
        ).run();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [onImageUpload, maxImageSizeMb],
  );
  // ProseMirror handlers below are bound once at editor creation; read the latest callback via ref.
  const insertImageRef = React.useRef(insertImage);
  React.useEffect(() => {
    insertImageRef.current = insertImage;
  }, [insertImage]);
  const canUpload = !!onImageUpload;

  const editor = useEditor({
    // SSR-safe: the server has no DOM to render the editor into.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto"],
        },
      }),
      Image.configure({ allowBase64: false }),
      TextStyle,
      Color,
      BackgroundColor,
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: value,
    editorProps: {
      attributes: {
        ...(id && { id }),
        class: "rich-text min-h-72 px-5 py-4 focus:outline-none",
      },
      // Pasted/dropped files would otherwise become base64 blobs (which the sanitizer strips anyway).
      handlePaste: (_view, event) => {
        const file = event.clipboardData?.files[0];
        if (!file?.type.startsWith("image/") || !canUpload) return false;
        void insertImageRef.current(file);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const file = event.dataTransfer?.files[0];
        if (moved || !file?.type.startsWith("image/") || !canUpload)
          return false;
        const pos = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        })?.pos;
        void insertImageRef.current(file, pos);
        return true;
      },
    },
    onUpdate: ({ editor: e }) => {
      onChangeRef.current(e.isEmpty ? "" : e.getHTML());
    },
  });

  React.useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Sync external value changes (e.g. form reset) without echoing back through onUpdate.
  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (value !== current)
      editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  const words = editor?.storage.characterCount.words() ?? 0;

  return (
    <div
      aria-invalid={ariaInvalid}
      className={cn(
        "border-input focus-within:border-ring focus-within:ring-ring/50 dark:bg-input/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 overflow-clip rounded-lg border transition-colors focus-within:ring-3 aria-invalid:ring-3",
        className,
      )}
    >
      {/* Sticky needs the wrapper's overflow-clip (hidden would break it); offset via --editor-sticky-top. */}
      <div className="bg-background sticky top-[var(--editor-sticky-top,0px)] z-10">
        {/* Same-size shell until Tiptap mounts (first client render), so nothing jumps. */}
        {editor ? (
          <EditorToolbar
            editor={editor}
            uploading={uploading}
            onPickImage={
              onImageUpload ? (file) => void insertImage(file) : undefined
            }
          />
        ) : (
          <div className="bg-muted/40 box-content h-7 border-b p-1" />
        )}
      </div>
      <EditorContent editor={editor} className="min-h-72" />
      <div className="text-muted-foreground border-t px-3 py-1.5 text-right text-xs">
        {words} {words === 1 ? "word" : "words"}
      </div>
    </div>
  );
}
