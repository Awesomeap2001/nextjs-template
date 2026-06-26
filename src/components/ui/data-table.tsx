"use client";

import * as React from "react";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export type SortDirection = "asc" | "desc" | null;

export interface ColumnDef<TData> {
  id: string;
  header: string | ((props: { column: Column<TData> }) => React.ReactNode);
  accessorKey?: keyof TData;
  cell?: (props: { row: TData; value: unknown }) => React.ReactNode;
  enableSorting?: boolean;
  enableFiltering?: boolean;
  filterPlaceholder?: string;
  sticky?: "left" | "right";
  stickyOffset?: string;
}

export interface Column<TData> {
  id: string;
  toggleSorting: (desc?: boolean) => void;
  getIsSorted: () => SortDirection;
}

export interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData>[];
  // Pagination
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  // Sorting
  sorting?: {
    columnId: string | null;
    direction: SortDirection;
  };
  onSortingChange?: (sorting: {
    columnId: string | null;
    direction: SortDirection;
  }) => void;
  // Filtering
  filters?: Record<string, string>;
  onFiltersChange?: (filters: Record<string, string>) => void;
  // Loading and empty states
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function DataTable<TData extends Record<string, unknown>>({
  data,
  columns,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  sorting,
  onSortingChange,
  filters = {},
  onFiltersChange,
  isLoading = false,
  isEmpty,
  emptyMessage = "No results.",
  className,
}: DataTableProps<TData>) {
  // Create column objects for header rendering
  const createColumn = (columnDef: ColumnDef<TData>): Column<TData> => {
    return {
      id: columnDef.id,
      toggleSorting: (desc?: boolean) => {
        if (!onSortingChange) return;

        const currentDirection =
          sorting?.columnId === columnDef.id ? sorting.direction : null;
        let newDirection: SortDirection = "asc";

        if (currentDirection === "asc") {
          newDirection = "desc";
        } else if (currentDirection === "desc") {
          newDirection = null;
        } else {
          newDirection = desc ? "desc" : "asc";
        }

        onSortingChange({
          columnId: newDirection ? columnDef.id : null,
          direction: newDirection,
        });
      },
      getIsSorted: () => {
        if (sorting?.columnId === columnDef.id) {
          return sorting.direction;
        }
        return null;
      },
    };
  };

  // Pagination calculations
  const totalPages = Math.ceil(totalCount / pageSize);
  const startRow = (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, totalCount);

  // Handle filter change
  const handleFilterChange = (columnId: string, value: string) => {
    if (!onFiltersChange) return;

    const newFilters = { ...filters };
    if (value === "") {
      delete newFilters[columnId];
    } else {
      newFilters[columnId] = value;
    }
    onFiltersChange(newFilters);
  };

  // Render header content
  const renderHeader = (columnDef: ColumnDef<TData>) => {
    if (typeof columnDef.header === "function") {
      const column = createColumn(columnDef);
      return columnDef.header({ column });
    }
    return columnDef.header;
  };

  // Render sortable header
  const renderSortableHeader = (columnDef: ColumnDef<TData>) => {
    const column = createColumn(columnDef);
    const isSorted = column.getIsSorted();

    if (!columnDef.enableSorting) {
      return renderHeader(columnDef);
    }

    return (
      <Button
        variant="ghost"
        size="sm"
        className="data-[state=open]:bg-accent -ml-3 h-8"
        onClick={() => column.toggleSorting()}
        suppressHydrationWarning
      >
        {renderHeader(columnDef)}
        {isSorted === "asc" && <ArrowUp className="ml-2 h-4 w-4" />}
        {isSorted === "desc" && <ArrowDown className="ml-2 h-4 w-4" />}
        {!isSorted && <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />}
      </Button>
    );
  };

  return (
    <div className={cn("w-full space-y-4", className)}>
      {/* Table */}
      <div className="rounded-md border">
        <div className="relative w-full overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary">
                {columns.map((column) => (
                  <TableHead
                    key={column.id}
                    className={cn(
                      column.sticky === "right" &&
                        "bg-secondary sticky right-0 z-10 border-l shadow-[inset_1px_0_0_0_hsl(var(--border))]",
                      column.sticky === "left" &&
                        "bg-secondary sticky left-0 z-10 border-r shadow-[inset_-1px_0_0_0_hsl(var(--border))]",
                    )}
                    style={
                      column.sticky === "right" && column.stickyOffset
                        ? { right: column.stickyOffset }
                        : column.sticky === "left" && column.stickyOffset
                          ? { left: column.stickyOffset }
                          : undefined
                    }
                  >
                    {renderSortableHeader(column)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                // Loading skeleton rows
                Array.from({ length: pageSize }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(
                          column.sticky === "right" &&
                            "bg-background sticky right-0 z-10 border-l shadow-[inset_1px_0_0_0_hsl(var(--border))]",
                          column.sticky === "left" &&
                            "bg-background sticky left-0 z-10 border-r shadow-[inset_-1px_0_0_0_hsl(var(--border))]",
                        )}
                        style={
                          column.sticky === "right" && column.stickyOffset
                            ? { right: column.stickyOffset }
                            : column.sticky === "left" && column.stickyOffset
                              ? { left: column.stickyOffset }
                              : undefined
                        }
                      >
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : isEmpty || data.length === 0 ? (
                // Empty state
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center"
                  >
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                // Data rows
                data.map((row, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {columns.map((column) => {
                      const value = column.accessorKey
                        ? row[column.accessorKey]
                        : undefined;
                      return (
                        <TableCell
                          key={column.id}
                          className={cn(
                            column.sticky === "right" &&
                              "bg-background sticky right-0 z-10",
                            column.sticky === "left" &&
                              "bg-background sticky left-0 z-10",
                            column.stickyOffset &&
                              `right-[${column.stickyOffset}]`,
                          )}
                        >
                          {column.cell
                            ? column.cell({ row, value })
                            : String(value ?? "")}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-4 px-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground text-sm">
          {isLoading ? (
            <Skeleton className="h-4 w-48" />
          ) : totalCount > 0 ? (
            <>
              Showing {startRow} to {endRow} of {totalCount} result
              {totalCount !== 1 ? "s" : ""}
            </>
          ) : (
            "No results"
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium whitespace-nowrap">
              Rows per page
            </p>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => onPageSizeChange(Number(value))}
              disabled={isLoading}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 50, 100].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1 || isLoading}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-sm font-medium whitespace-nowrap">
              {isLoading ? (
                <Skeleton className="h-4 w-20" />
              ) : (
                `Page ${page} of ${totalPages || 1}`
              )}
            </div>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages || isLoading}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
