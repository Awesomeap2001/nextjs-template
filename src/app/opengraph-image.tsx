import { APP_DESCRIPTION, APP_NAME } from "@/constants";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/server/og";

export const alt = APP_NAME;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

// Site-wide default; segments override it with their own opengraph-image.
export default function Image() {
  return renderOgCard({ title: APP_NAME, description: APP_DESCRIPTION });
}
