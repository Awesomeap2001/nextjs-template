import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

import { APP_INITIALS, APP_NAME, APP_URL } from "@/constants";
import { logger } from "@/lib/logger";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const PADDING = 64;
const COVER_WIDTH = 480;
const IMAGE_TIMEOUT_MS = 3000;

const colors = {
  background: "#0a0a0a",
  foreground: "#fafafa",
  muted: "#a1a1a1",
  border: "#262626",
  surface: "#171717",
};

type OgFont = {
  name: string;
  data: Buffer;
  weight: 400 | 700;
  style: "normal";
};

let fontsPromise: Promise<OgFont[]> | undefined;

// Read once per process. Literal paths so Next's output tracing ships the files in standalone builds.
function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), "src/assets/fonts/Geist-Regular.ttf")),
    readFile(join(process.cwd(), "src/assets/fonts/Geist-Bold.ttf")),
  ])
    .then(([regular, bold]): OgFont[] => [
      { name: "Geist", data: regular, weight: 400, style: "normal" },
      { name: "Geist", data: bold, weight: 700, style: "normal" },
    ])
    .catch((err: unknown) => {
      // Don't cache a failure for the life of the process.
      fontsPromise = undefined;
      throw err;
    });
  return fontsPromise;
}

/**
 * Fetches an image and re-encodes it as a JPEG data URI cropped to the box.
 * Satori can't decode WebP (every upload is WebP), and a missing or slow image
 * must degrade to a text-only card rather than fail the whole OG response.
 */
async function loadImage(url: string, width: number, height: number) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(width, height, {
        fit: "cover",
        position: sharp.strategy.attention,
      })
      .jpeg({ quality: 80 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (err) {
    logger.warn("OG image: skipping unavailable image", {
      url,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

function titleSize(title: string, narrow: boolean) {
  const size = title.length > 80 ? 52 : title.length > 45 ? 60 : 72;
  return narrow ? size - 8 : size;
}

export type OgCardProps = {
  /** Small label next to the brand, e.g. "Blog". */
  section?: string;
  title: string;
  description?: string | null;
  tags?: string[];
  /** Bottom-left line, e.g. "12 Oct 2026 · 4 min read". */
  meta?: string;
  /** Absolute URL; rendered as a right-hand panel when it loads. */
  imageUrl?: string | null;
};

/** The single branded OG layout — every `opengraph-image.tsx` renders through this. */
export async function renderOgCard({
  section,
  title,
  description,
  tags = [],
  meta,
  imageUrl,
}: OgCardProps) {
  const [fonts, image] = await Promise.all([
    loadFonts(),
    imageUrl ? loadImage(imageUrl, COVER_WIDTH, OG_SIZE.height) : null,
  ]);

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        fontFamily: "Geist",
        color: colors.foreground,
        backgroundColor: colors.background,
        backgroundImage:
          "radial-gradient(circle at 0% 0%, #262626 0%, rgba(10,10,10,0) 60%)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minWidth: 0,
          padding: PADDING,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 56,
              height: 56,
              borderRadius: 14,
              fontSize: 24,
              fontWeight: 700,
              color: colors.background,
              backgroundColor: colors.foreground,
            }}
          >
            {APP_INITIALS}
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>
            {APP_NAME}
          </div>
          {section && (
            <div
              style={{
                display: "flex",
                fontSize: 30,
                color: colors.muted,
              }}
            >
              {`/ ${section}`}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            gap: 24,
          }}
        >
          {tags.length > 0 && (
            <div style={{ display: "flex", gap: 12 }}>
              {tags.slice(0, 3).map((tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    padding: "6px 18px",
                    borderRadius: 999,
                    fontSize: 22,
                    color: colors.muted,
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  {tag}
                </div>
              ))}
            </div>
          )}
          <div
            style={{
              display: "block",
              fontSize: titleSize(title, !!image),
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              lineClamp: 3,
            }}
          >
            {title}
          </div>
          {description && (
            <div
              style={{
                display: "block",
                fontSize: 28,
                lineHeight: 1.4,
                color: colors.muted,
                lineClamp: 2,
              }}
            >
              {description}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 24,
            fontSize: 22,
            color: colors.muted,
          }}
        >
          <div style={{ display: "flex" }}>{meta ?? ""}</div>
          <div style={{ display: "flex" }}>{new URL(APP_URL).host}</div>
        </div>
      </div>

      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>; next/image doesn't apply here
        <img
          src={image}
          alt=""
          width={COVER_WIDTH}
          height={OG_SIZE.height}
          style={{ borderLeft: `1px solid ${colors.border}` }}
        />
      )}
    </div>,
    { ...OG_SIZE, fonts },
  );
}
