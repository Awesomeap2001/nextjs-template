export function slugify(value: string, maxLength = 200) {
  const slug = value
    .normalize("NFKD")
    // NFKD splits accents into combining marks; dropping them turns "é" into "e".
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= maxLength) return slug;
  // Cut at a word boundary rather than mid-word.
  const cut = slug.slice(0, maxLength + 1);
  const boundary = cut.lastIndexOf("-");
  return (
    boundary > 0 ? cut.slice(0, boundary) : cut.slice(0, maxLength)
  ).replace(/-+$/, "");
}
