import { cache } from "react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";

import { ROUTES } from "@/constants";
import { getTagBySlug } from "@/services/blog";
import { publicBlogQuerySchema } from "@/validations/blog";

import { BlogListing, loadBlogPage } from "../../blog-listing";

// Dedupes the lookup between generateMetadata and the page render.
const getTag = cache(getTagBySlug);

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTag(slug);
  if (!tag) notFound();
  const { page } = publicBlogQuerySchema.parse(await searchParams);
  if (!(await loadBlogPage(page, tag.slug))) notFound();
  return {
    title: `Posts tagged “${tag.name}”`,
    description: `All blog posts tagged ${tag.name}.`,
    alternates: { canonical: `${ROUTES.blog}/tag/${tag.slug}` },
  };
}

export default async function BlogTagPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const tag = await getTag(slug);
  if (!tag) notFound();

  const { page } = publicBlogQuerySchema.parse(await searchParams);
  return (
    <BlogListing
      title={`#${tag.name}`}
      description={`Posts tagged “${tag.name}”.`}
      page={page}
      tagSlug={tag.slug}
    />
  );
}
