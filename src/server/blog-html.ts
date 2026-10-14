import sanitizeHtml from "sanitize-html";

import {
  RICH_TEXT_COLOR_PATTERN,
  RICH_TEXT_HIGHLIGHT_PATTERN,
} from "@/lib/rich-text-colors";
import { getMediaUrl, storage } from "@/server/storage";

const MEDIA_SCHEME = "media://";
// Only keys under `blog/` — post deletion removes these files, so a pasted avatar URL must never qualify.
export const BLOG_MEDIA_KEY = /^blog\/[\w-]+\.webp$/;
const WORDS_PER_MINUTE = 200;

function toMediaRef(src: string) {
  const prefix = storage.getUrl("");
  if (!src.startsWith(prefix)) return src;
  const key = decodeURIComponent(src.slice(prefix.length).split(/[?#]/)[0]!);
  return BLOG_MEDIA_KEY.test(key) ? `${MEDIA_SCHEME}${key}` : src;
}

/** The single gate for post HTML — runs server-side on every write; the editor is never trusted. */
export function sanitizePostHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "h2",
      "h3",
      "h4",
      "strong",
      "em",
      "u",
      "s",
      "code",
      "pre",
      "blockquote",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "hr",
      "br",
      "span",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt"],
      ol: ["start"],
      span: ["style"],
    },
    // Only palette variables — never arbitrary inline CSS (pasted colors are dropped).
    allowedStyles: {
      span: {
        color: [RICH_TEXT_COLOR_PATTERN],
        "background-color": [RICH_TEXT_HIGHLIGHT_PATTERN],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https", "media"] },
    allowProtocolRelative: false,
    transformTags: {
      h1: "h2",
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, src: toMediaRef(attribs.src ?? "") },
      }),
    },
  });
}

/** Read edge: `media://<key>` → absolute URL for the current storage driver. */
export function hydrateMediaUrls(html: string) {
  return html.replace(
    /src="media:\/\/([^"]+)"/g,
    (_, key: string) => `src="${getMediaUrl(key) ?? ""}"`,
  );
}

export function extractMediaKeys(html: string) {
  return [...html.matchAll(/src="media:\/\/([^"]+)"/g)].map((m) => m[1]!);
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

export function htmlToText(html: string) {
  const text = sanitizeHtml(
    // Block boundaries become spaces so adjacent paragraphs don't fuse words.
    html.replace(/<\/(p|h\d|li|blockquote|pre)>|<br\s*\/?>/gi, " "),
    { allowedTags: [], allowedAttributes: {} },
  );
  return text
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(text: string) {
  const words = text ? text.split(" ").length : 0;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function makeExcerpt(text: string, max = 200) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max)}…`;
}
