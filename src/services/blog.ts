import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  like,
  ne,
  or,
  sql,
} from "drizzle-orm";

import { slugify } from "@/lib/slug";
import {
  extractMediaKeys,
  htmlToText,
  hydrateMediaUrls,
  makeExcerpt,
  readingMinutes,
  sanitizePostHtml,
} from "@/server/blog-html";
import { db } from "@/server/db";
import { admins, blogPosts, blogPostTags, blogTags } from "@/server/db/schema";
import { getMediaUrl } from "@/server/storage";
import { deleteImage } from "@/services/media";
import { type BlogPostInput, type BlogPostStatus } from "@/validations/blog";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface BlogTag {
  name: string;
  slug: string;
}

const SORTABLE_POST_COLUMNS = {
  title: blogPosts.title,
  status: blogPosts.status,
  publishedAt: blogPosts.publishedAt,
  updatedAt: blogPosts.updatedAt,
} as const;

export type BlogPostSortColumn = keyof typeof SORTABLE_POST_COLUMNS;

const isPublished = eq(blogPosts.status, "published");

async function tagsByPost(postIds: string[]) {
  const map = new Map<string, BlogTag[]>();
  if (!postIds.length) return map;
  const rows = await db
    .select({
      postId: blogPostTags.postId,
      name: blogTags.name,
      slug: blogTags.slug,
    })
    .from(blogPostTags)
    .innerJoin(blogTags, eq(blogTags.id, blogPostTags.tagId))
    .where(inArray(blogPostTags.postId, postIds))
    .orderBy(asc(blogTags.name));
  for (const { postId, ...tag } of rows) {
    map.set(postId, [...(map.get(postId) ?? []), tag]);
  }
  return map;
}

async function syncTags(tx: Tx, postId: string, names: string[]) {
  const unique = new Map<string, string>();
  for (const name of names) {
    const slug = slugify(name, 60);
    if (slug && !unique.has(slug)) unique.set(slug, name.trim());
  }

  await tx.delete(blogPostTags).where(eq(blogPostTags.postId, postId));
  if (!unique.size) return;

  await tx
    .insert(blogTags)
    .values([...unique].map(([slug, name]) => ({ slug, name })))
    .onConflictDoNothing({ target: blogTags.slug });
  const tags = await tx
    .select({ id: blogTags.id })
    .from(blogTags)
    .where(inArray(blogTags.slug, [...unique.keys()]));
  await tx
    .insert(blogPostTags)
    .values(tags.map((t) => ({ postId, tagId: t.id })));
}

function prepareContent(input: BlogPostInput) {
  const content = sanitizePostHtml(input.content);
  const text = htmlToText(content);
  return {
    title: input.title,
    excerpt: input.excerpt || makeExcerpt(text),
    content,
    coverImage: input.coverImage ?? null,
    status: input.status,
    readingMinutes: readingMinutes(text),
  };
}

export interface ListBlogPostsAdminParams {
  page: number;
  pageSize: number;
  sort?: BlogPostSortColumn | null;
  direction?: "asc" | "desc" | null;
  search?: string;
  status?: BlogPostStatus | null;
}

export async function listBlogPostsAdmin(params: ListBlogPostsAdminParams) {
  const { page, pageSize, sort, direction, search, status } = params;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(blogPosts.title, `%${search}%`),
        ilike(blogPosts.slug, `%${search}%`),
      )!,
    );
  }
  if (status) conditions.push(eq(blogPosts.status, status));
  const where = conditions.length ? and(...conditions) : undefined;

  const sortColumn = sort ? SORTABLE_POST_COLUMNS[sort] : null;
  const orderBy =
    sortColumn && direction
      ? direction === "asc"
        ? asc(sortColumn)
        : desc(sortColumn)
      : desc(blogPosts.id);

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        status: blogPosts.status,
        coverImage: blogPosts.coverImage,
        publishedAt: blogPosts.publishedAt,
        createdAt: blogPosts.createdAt,
        updatedAt: blogPosts.updatedAt,
        authorName: admins.name,
      })
      .from(blogPosts)
      .leftJoin(admins, eq(admins.id, blogPosts.authorId))
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(blogPosts).where(where),
  ]);

  const tags = await tagsByPost(rows.map((r) => r.id));
  return {
    rows: rows.map((row) => ({
      ...row,
      coverImage: getMediaUrl(row.coverImage),
      tags: tags.get(row.id) ?? [],
    })),
    totalCount: totals[0]?.value ?? 0,
  };
}

/** Full post for the admin editor — content with real image URLs, cover as key + URL. */
export async function getBlogPostById(id: string) {
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.id, id))
    .limit(1);
  if (!post) return null;
  const tags = await tagsByPost([id]);
  const autoExcerpt = makeExcerpt(htmlToText(post.content));
  return {
    ...post,
    // Auto excerpts round-trip as "" so they keep tracking the content on later edits.
    excerpt: post.excerpt === autoExcerpt ? "" : post.excerpt,
    content: hydrateMediaUrls(post.content),
    coverUrl: getMediaUrl(post.coverImage),
    tags: tags.get(id) ?? [],
  };
}

export async function getPublishedPostBySlug(slug: string) {
  const [post] = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      content: blogPosts.content,
      coverImage: blogPosts.coverImage,
      publishedAt: blogPosts.publishedAt,
      updatedAt: blogPosts.updatedAt,
      readingMinutes: blogPosts.readingMinutes,
    })
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), isPublished))
    .limit(1);
  if (!post) return null;
  const tags = await tagsByPost([post.id]);
  return {
    ...post,
    content: hydrateMediaUrls(post.content),
    coverImage: getMediaUrl(post.coverImage),
    tags: tags.get(post.id) ?? [],
  };
}

// No `content` — cards and OG images never need the body, which can be ~200KB.
const cardColumns = {
  id: blogPosts.id,
  slug: blogPosts.slug,
  title: blogPosts.title,
  excerpt: blogPosts.excerpt,
  coverImage: blogPosts.coverImage,
  publishedAt: blogPosts.publishedAt,
  readingMinutes: blogPosts.readingMinutes,
};

export async function getPublishedPostCard(slug: string) {
  const [post] = await db
    .select(cardColumns)
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), isPublished))
    .limit(1);
  if (!post) return null;
  const tags = await tagsByPost([post.id]);
  return {
    ...post,
    coverImage: getMediaUrl(post.coverImage),
    tags: tags.get(post.id) ?? [],
  };
}

export async function listPublishedPosts(params: {
  limit: number;
  offset: number;
  tagSlug?: string;
}) {
  const { limit, offset, tagSlug } = params;
  const where = tagSlug
    ? and(
        isPublished,
        exists(
          db
            .select({ one: sql`1` })
            .from(blogPostTags)
            .innerJoin(blogTags, eq(blogTags.id, blogPostTags.tagId))
            .where(
              and(
                eq(blogPostTags.postId, blogPosts.id),
                eq(blogTags.slug, tagSlug),
              ),
            ),
        ),
      )
    : isPublished;

  const [rows, totals] = await Promise.all([
    db
      .select(cardColumns)
      .from(blogPosts)
      .where(where)
      .orderBy(desc(blogPosts.publishedAt))
      .limit(limit)
      .offset(offset),
    db.select({ value: count() }).from(blogPosts).where(where),
  ]);

  const tags = await tagsByPost(rows.map((r) => r.id));
  return {
    rows: rows.map((row) => ({
      ...row,
      coverImage: getMediaUrl(row.coverImage),
      tags: tags.get(row.id) ?? [],
    })),
    totalCount: totals[0]?.value ?? 0,
  };
}

export type PublishedPostCard = Awaited<
  ReturnType<typeof listPublishedPosts>
>["rows"][number];

export function listPublishedSlugs() {
  return db
    .select({ slug: blogPosts.slug, updatedAt: blogPosts.updatedAt })
    .from(blogPosts)
    .where(isPublished);
}

/** Tags used by at least one published post, for the public filter chips. */
export function listPublishedTags() {
  return db
    .select({ name: blogTags.name, slug: blogTags.slug, count: count() })
    .from(blogTags)
    .innerJoin(blogPostTags, eq(blogPostTags.tagId, blogTags.id))
    .innerJoin(
      blogPosts,
      and(eq(blogPosts.id, blogPostTags.postId), isPublished),
    )
    .groupBy(blogTags.id)
    .orderBy(desc(count()), asc(blogTags.name));
}

export async function getTagBySlug(slug: string) {
  const [tag] = await db
    .select({ name: blogTags.name, slug: blogTags.slug })
    .from(blogTags)
    .where(eq(blogTags.slug, slug))
    .limit(1);
  return tag ?? null;
}

export async function listAllTagNames() {
  const rows = await db
    .select({ name: blogTags.name })
    .from(blogTags)
    .orderBy(asc(blogTags.name));
  return rows.map((r) => r.name);
}

const SLUG_MAX_LENGTH = 80;
const SLUG_ATTEMPTS = 3;
// Would shadow a sibling route under /blog.
const RESERVED_SLUGS = new Set(["tag"]);

/** `base`, else the lowest free `base-2`, `base-3`… (drafts reserve slugs too). */
async function nextFreeSlug(title: string, excludeId?: string) {
  const base = slugify(title, SLUG_MAX_LENGTH) || "post";
  const rows = await db
    .select({ slug: blogPosts.slug })
    .from(blogPosts)
    .where(
      and(
        or(eq(blogPosts.slug, base), like(blogPosts.slug, `${base}-%`)),
        excludeId ? ne(blogPosts.id, excludeId) : undefined,
      ),
    );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base) && !RESERVED_SLUGS.has(base)) return base;
  for (let n = 2; ; n++) {
    if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  }
}

function isSlugConflict(err: unknown) {
  // Drizzle wraps the postgres-js error; the constraint name lives on `cause`.
  const pgError = err instanceof Error && err.cause ? err.cause : err;
  return (
    (pgError as { constraint_name?: string } | null)?.constraint_name ===
    "blog_post_slug_unique"
  );
}

// The lookup alone races (two admins saving the same title at once); the unique index decides, we just retry.
async function withFreeSlug<T>(
  title: string,
  excludeId: string | undefined,
  write: (slug: string) => Promise<T>,
) {
  for (let attempt = 1; ; attempt++) {
    const slug = await nextFreeSlug(title, excludeId);
    try {
      return await write(slug);
    } catch (err) {
      if (attempt >= SLUG_ATTEMPTS || !isSlugConflict(err)) throw err;
    }
  }
}

export async function createBlogPost(input: BlogPostInput, authorId: string) {
  const values = prepareContent(input);
  return withFreeSlug(input.title, undefined, (slug) =>
    db.transaction(async (tx) => {
      const [post] = await tx
        .insert(blogPosts)
        .values({
          ...values,
          slug,
          authorId,
          publishedAt: values.status === "published" ? new Date() : null,
        })
        .returning({ id: blogPosts.id });
      await syncTags(tx, post!.id, input.tags);
      return post!;
    }),
  );
}

async function getStoredPost(id: string) {
  const [row] = await db
    .select({
      title: blogPosts.title,
      slug: blogPosts.slug,
      coverImage: blogPosts.coverImage,
      content: blogPosts.content,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(eq(blogPosts.id, id))
    .limit(1);
  return row ?? null;
}

/** Returns false when the post doesn't exist. Deletes images the edit dropped. */
export async function updateBlogPost(id: string, input: BlogPostInput) {
  const existing = await getStoredPost(id);
  if (!existing) return false;

  const values = prepareContent(input);
  const write = (slug: string) =>
    db.transaction(async (tx) => {
      await tx
        .update(blogPosts)
        .set({
          ...values,
          slug,
          publishedAt:
            existing.publishedAt ??
            (values.status === "published" ? new Date() : null),
        })
        .where(eq(blogPosts.id, id));
      await syncTags(tx, id, input.tags);
    });

  // Slug follows the title only until first publish — after that the URL is public and must not move.
  if (!existing.publishedAt && input.title !== existing.title) {
    await withFreeSlug(input.title, id, write);
  } else {
    await write(existing.slug);
  }

  const kept = new Set(extractMediaKeys(values.content));
  const dropped = extractMediaKeys(existing.content).filter(
    (key) => !kept.has(key),
  );
  if (existing.coverImage && existing.coverImage !== values.coverImage) {
    dropped.push(existing.coverImage);
  }
  await Promise.allSettled(dropped.map((key) => deleteImage(key)));
  return true;
}

export async function setBlogPostStatus(id: string, status: BlogPostStatus) {
  const [row] = await db
    .update(blogPosts)
    .set({
      status,
      ...(status === "published" && {
        publishedAt: sql`coalesce(${blogPosts.publishedAt}, now())`,
      }),
    })
    .where(eq(blogPosts.id, id))
    .returning({ slug: blogPosts.slug });
  return row ?? null;
}

export async function deleteBlogPost(id: string) {
  const existing = await getStoredPost(id);
  if (!existing) return false;
  await db.delete(blogPosts).where(eq(blogPosts.id, id));
  await Promise.allSettled(
    [...extractMediaKeys(existing.content), existing.coverImage].map((key) =>
      deleteImage(key),
    ),
  );
  return true;
}
