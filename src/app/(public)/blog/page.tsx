import { type Metadata } from "next";
import { notFound } from "next/navigation";

import { APP_NAME, ROUTES } from "@/constants";
import { publicBlogQuerySchema } from "@/validations/blog";

import { BlogListing, loadBlogPage } from "./blog-listing";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { page } = publicBlogQuerySchema.parse(await searchParams);
  if (!(await loadBlogPage(page))) notFound();
  return {
    title: "Blog",
    description: `News, guides and updates from the ${APP_NAME} team.`,
    alternates: { canonical: ROUTES.blog },
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { page } = publicBlogQuerySchema.parse(await searchParams);
  return (
    <BlogListing
      title="Blog"
      description={`News, guides and updates from the ${APP_NAME} team.`}
      page={page}
    />
  );
}
