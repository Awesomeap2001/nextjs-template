"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Loader2Icon,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { adminCreatePost, adminUpdatePost } from "@/actions/admin-blog";
import { APP_URL, ROUTES } from "@/constants";
import { formatDateTime } from "@/lib/date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { Editor } from "@/components/editor";
import { TagInput } from "@/components/tag-input";
import {
  blogPostSchema,
  type BlogPostInput,
  type BlogPostStatus,
} from "@/validations/blog";

import { PostCoverField } from "./post-cover-field";
import { blogKeys, uploadBlogImage, useBlogTags } from "./use-blog-posts";

export interface EditablePost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  coverUrl: string | null;
  tags: string[];
  status: BlogPostStatus;
  publishedAt: Date | null;
}

export function PostForm({
  post,
  maxImageSizeMb,
}: {
  post?: EditablePost;
  maxImageSizeMb: number;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: tagSuggestions = [] } = useBlogTags();

  const form = useForm<BlogPostInput>({
    resolver: zodResolver(blogPostSchema),
    defaultValues: {
      title: post?.title ?? "",
      excerpt: post?.excerpt ?? "",
      content: post?.content ?? "",
      coverImage: post?.coverImage ?? null,
      tags: post?.tags ?? [],
      status: post?.status ?? "draft",
    },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const [coverUrl, setCoverUrl] = React.useState(post?.coverUrl ?? null);
  const [status, setStatus] = React.useState<BlogPostStatus>(
    post?.status ?? "draft",
  );
  const isPublished = status === "published";

  React.useEffect(() => {
    if (!isDirty || isSubmitting) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, isSubmitting]);

  const submitAs = (nextStatus: BlogPostStatus) =>
    form.handleSubmit(async (values) => {
      const input = { ...values, status: nextStatus };
      const result = post
        ? await adminUpdatePost({ ...input, id: post.id })
        : await adminCreatePost(input);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success);
      setStatus(nextStatus);
      form.reset(input);
      void queryClient.invalidateQueries({ queryKey: blogKeys.all });
      if (!post && result.id) {
        router.replace(`${ROUTES.adminBlog}/${result.id}/edit`);
      } else {
        router.refresh();
      }
    });

  const uploadInline = React.useCallback(
    async (file: File) => (await uploadBlogImage(file)).url,
    [],
  );

  const excerpt = useWatch({ control: form.control, name: "excerpt" });

  // The action bar's height varies (buttons wrap on narrow screens); expose it so the
  // editor toolbar and sidebar stick just below it. Written to the DOM, no re-render.
  const formRef = React.useRef<HTMLFormElement>(null);
  const actionBarRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const bar = actionBarRef.current;
    if (!bar) return;
    const observer = new ResizeObserver(() => {
      formRef.current?.style.setProperty(
        "--editor-sticky-top",
        `${bar.offsetHeight}px`,
      );
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => e.preventDefault()}
      className="mx-auto max-w-6xl"
    >
      {/* Sticky so save/publish stay reachable while scrolling a long post; bleeds over the main padding. */}
      <div
        ref={actionBarRef}
        className="bg-background/90 sticky top-0 z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur md:-mx-8 md:px-8"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={ROUTES.adminBlog}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeftIcon />
              <span className="sr-only">Back to posts</span>
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xl font-bold tracking-tight">
                {post ? "Edit post" : "New post"}
              </h1>
              {isPublished ? (
                <Badge>Published</Badge>
              ) : (
                <Badge variant="outline">Draft</Badge>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              {isDirty
                ? "Unsaved changes"
                : post?.publishedAt
                  ? `First published ${formatDateTime(post.publishedAt)}`
                  : "Drafts are only visible to admins"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {post && isPublished && (
            <Button variant="ghost" size="sm" asChild>
              <a
                href={`${ROUTES.blog}/${post.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLinkIcon />
                View
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            onClick={submitAs("draft")}
          >
            {isPublished ? "Unpublish" : "Save draft"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={submitAs("published")}
          >
            {isSubmitting && <Loader2Icon className="animate-spin" />}
            {isPublished ? "Update" : "Publish"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <FieldGroup>
          <Field data-invalid={!!errors.title}>
            <FieldLabel htmlFor="post-title" className="sr-only">
              Title
            </FieldLabel>
            <Input
              id="post-title"
              className="h-12 text-2xl font-semibold md:text-2xl"
              placeholder="Post title"
              aria-invalid={!!errors.title}
              {...form.register("title")}
            />
            <FieldError errors={[errors.title]} />
          </Field>

          <Field data-invalid={!!errors.content}>
            <FieldLabel htmlFor="post-content" className="sr-only">
              Content
            </FieldLabel>
            <Controller
              control={form.control}
              name="content"
              render={({ field }) => (
                <Editor
                  id="post-content"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Write your post…"
                  onImageUpload={uploadInline}
                  maxImageSizeMb={maxImageSizeMb}
                  aria-invalid={!!errors.content}
                />
              )}
            />
            <FieldError errors={[errors.content]} />
          </Field>
        </FieldGroup>

        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--editor-sticky-top,0px)+1rem)] lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Cover image</CardTitle>
              <CardDescription>
                Optional · shown on cards and link previews
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PostCoverField
                url={coverUrl}
                maxImageSizeMb={maxImageSizeMb}
                onChange={(cover) => {
                  form.setValue("coverImage", cover?.key ?? null, {
                    shouldDirty: true,
                  });
                  setCoverUrl(cover?.url ?? null);
                }}
              />
              <FieldError errors={[errors.coverImage]} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="post-url">URL</FieldLabel>
                  {post ? (
                    <PostUrl
                      url={`${APP_URL}${ROUTES.blog}/${post.slug}`}
                      canOpen={isPublished}
                    />
                  ) : (
                    <p className="text-muted-foreground text-sm">—</p>
                  )}
                  <FieldDescription>
                    {!post
                      ? "Generated from the title when you save."
                      : post.publishedAt
                        ? "Fixed since first publish, so shared links keep working."
                        : "Follows the title until the post is first published."}
                  </FieldDescription>
                </Field>

                <Field data-invalid={!!errors.tags}>
                  <FieldLabel htmlFor="post-tags">Tags</FieldLabel>
                  <Controller
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <TagInput
                        id="post-tags"
                        value={field.value}
                        onChange={field.onChange}
                        suggestions={tagSuggestions}
                        aria-invalid={!!errors.tags}
                      />
                    )}
                  />
                  <FieldDescription>
                    Press Enter or comma to add.
                  </FieldDescription>
                  <FieldError errors={[errors.tags]} />
                </Field>

                <Field data-invalid={!!errors.excerpt}>
                  <div className="flex items-baseline justify-between">
                    <FieldLabel htmlFor="post-excerpt">Excerpt</FieldLabel>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {excerpt.length}/300
                    </span>
                  </div>
                  <Textarea
                    id="post-excerpt"
                    rows={4}
                    placeholder="Leave empty to use the opening of the post"
                    aria-invalid={!!errors.excerpt}
                    {...form.register("excerpt")}
                  />
                  <FieldError errors={[errors.excerpt]} />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}

function PostUrl({ url, canOpen }: { url: string; canOpen: boolean }) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy the link");
    }
  }

  return (
    <InputGroup>
      <InputGroupInput
        id="post-url"
        readOnly
        value={url}
        className="font-mono text-xs"
        onFocus={(e) => e.currentTarget.select()}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={copied ? "Copied" : "Copy link"}
          onClick={copy}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </InputGroupButton>
        {canOpen && (
          <InputGroupButton size="icon-xs" aria-label="Open post" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <ExternalLinkIcon />
            </a>
          </InputGroupButton>
        )}
      </InputGroupAddon>
    </InputGroup>
  );
}
