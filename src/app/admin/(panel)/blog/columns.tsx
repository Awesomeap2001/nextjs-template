"use client";

import Link from "next/link";
import {
  ExternalLinkIcon,
  EyeOffIcon,
  ImageIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";

import { ROUTES } from "@/constants";
import { formatDateTime, formatTimeAgo } from "@/lib/date";
import { type ColumnDef } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { type AdminBlogPostRow } from "./use-blog-posts";

export interface BlogRowActions {
  canManage: boolean;
  onToggleStatus: (post: AdminBlogPostRow) => void;
  onDelete: (post: AdminBlogPostRow) => void;
}

export function getColumns(
  actions: BlogRowActions,
): ColumnDef<AdminBlogPostRow>[] {
  return [
    {
      id: "title",
      header: "Post",
      accessorKey: "title",
      enableSorting: true,
      cell: ({ row }) => (
        <Link
          href={`${ROUTES.adminBlog}/${row.id}/edit`}
          className="group flex min-w-64 items-center gap-3"
        >
          {row.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- runtime storage URLs; next/image needs remotePatterns
            <img
              src={row.coverImage}
              alt=""
              loading="lazy"
              className="aspect-video w-16 shrink-0 rounded object-cover"
            />
          ) : (
            <div className="bg-muted text-muted-foreground grid aspect-video w-16 shrink-0 place-items-center rounded">
              <ImageIcon className="size-4" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium group-hover:underline">
              {row.title}
            </p>
            <p className="text-muted-foreground truncate text-xs">
              /{row.slug}
            </p>
          </div>
        </Link>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorKey: "status",
      enableSorting: true,
      cell: ({ row }) =>
        row.status === "published" ? (
          <Badge>Published</Badge>
        ) : (
          <Badge variant="outline">Draft</Badge>
        ),
    },
    {
      id: "tags",
      header: "Tags",
      cell: ({ row }) =>
        row.tags.length ? (
          <div className="flex max-w-56 flex-wrap gap-1">
            {row.tags.map((tag) => (
              <Badge key={tag.slug} variant="secondary">
                {tag.name}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "authorName",
      header: "Author",
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {row.authorName ?? "—"}
        </span>
      ),
    },
    {
      id: "publishedAt",
      header: "Published",
      accessorKey: "publishedAt",
      enableSorting: true,
      cell: ({ value }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {formatDateTime(value)}
        </span>
      ),
    },
    {
      id: "updatedAt",
      header: "Updated",
      accessorKey: "updatedAt",
      enableSorting: true,
      cell: ({ row }) => (
        <span
          className="text-muted-foreground whitespace-nowrap"
          title={formatDateTime(row.updatedAt ?? row.createdAt)}
        >
          {formatTimeAgo(row.updatedAt ?? row.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      sticky: "right",
      cell: ({ row }) =>
        (actions.canManage || row.status === "published") && (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm">
                  <MoreHorizontalIcon />
                  <span className="sr-only">Open menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {actions.canManage && (
                  <DropdownMenuItem asChild>
                    <Link href={`${ROUTES.adminBlog}/${row.id}/edit`}>
                      <PencilIcon />
                      Edit
                    </Link>
                  </DropdownMenuItem>
                )}
                {row.status === "published" && (
                  <DropdownMenuItem asChild>
                    <a
                      href={`${ROUTES.blog}/${row.slug}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLinkIcon />
                      View
                    </a>
                  </DropdownMenuItem>
                )}
                {actions.canManage && (
                  <>
                    <DropdownMenuItem
                      onClick={() => actions.onToggleStatus(row)}
                    >
                      {row.status === "published" ? (
                        <EyeOffIcon />
                      ) : (
                        <SendIcon />
                      )}
                      {row.status === "published" ? "Unpublish" : "Publish"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => actions.onDelete(row)}
                    >
                      <Trash2Icon />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
    },
  ];
}
