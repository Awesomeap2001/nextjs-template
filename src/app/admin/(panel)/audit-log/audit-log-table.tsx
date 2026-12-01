"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { parseISO } from "date-fns";
import { Trash2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";

import {
  AUDIT_ACTOR_TYPES,
  AUDIT_CATEGORIES,
  AUDIT_TARGET_TYPES,
  type AuditActorType,
  type AuditCategory,
  type AuditTargetType,
} from "@/constants/audit";
import { toCalendarDay } from "@/lib/date";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminHeader } from "@/components/admin/admin-header";
import { ExportCsvButton } from "@/components/admin/export-csv-button";
import { DateRangePicker } from "@/components/date-range-picker";
import { SearchInput } from "@/components/search-input";
import { useDebounce } from "@/hooks/use-debounce";

import { AuditEntryDialog } from "./audit-entry-dialog";
import { getColumns } from "./columns";
import {
  useAuditLogs,
  usePurgeAuditLogs,
  type AuditLogEntry,
} from "./use-audit-logs";

/** Narrows the log to one actor or one record; set by row clicks or "View activity" links. */
type Scope =
  | { kind: "actor"; id: string; label: string | null }
  | { kind: "target"; type: AuditTargetType; id: string; label: string | null }
  | null;

interface TableState {
  page: number;
  pageSize: number;
  search: string;
  category: AuditCategory | null;
  actorType: AuditActorType | null;
  from: string | null;
  to: string | null;
  scope: Scope;
}

type TableAction =
  | { type: "setPage"; page: number }
  | { type: "setPageSize"; pageSize: number }
  | { type: "setSearch"; search: string }
  | { type: "setFilter"; patch: Partial<Omit<TableState, "page" | "pageSize">> }
  | { type: "reset" }
  | { type: "resetPage" };

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZES = new Set([10, 20, 30, 50, 100]);
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function oneOf<T extends string>(values: readonly T[], value: string | null) {
  return value && (values as readonly string[]).includes(value)
    ? (value as T)
    : null;
}

// Whitelist every URL-provided value — never trust a pasted link.
function stateFromUrl(params: {
  get(name: string): string | null;
}): TableState {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  const day = (key: string) => {
    const value = params.get(key);
    return value && DAY_PATTERN.test(value) ? value : null;
  };

  const actorId = params.get("actorId");
  const targetType = oneOf(AUDIT_TARGET_TYPES, params.get("targetType"));
  const targetId = params.get("targetId");
  const label = params.get("label");
  const scope: Scope =
    actorId && UUID_PATTERN.test(actorId)
      ? { kind: "actor", id: actorId, label }
      : targetType && targetId
        ? {
            kind: "target",
            type: targetType,
            id: targetId.slice(0, 100),
            label,
          }
        : null;

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.has(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    search: params.get("search") ?? "",
    category: oneOf(
      Object.keys(AUDIT_CATEGORIES) as AuditCategory[],
      params.get("category"),
    ),
    actorType: oneOf(AUDIT_ACTOR_TYPES, params.get("actorType")),
    ...dayRange(day("from"), day("to")),
    scope,
  };
}

// The range picker only shows complete ranges, so a half or reversed range from a URL is normalized.
function dayRange(from: string | null, to: string | null) {
  if (!from || !to) return { from: null, to: null };
  return from <= to ? { from, to } : { from: to, to: from };
}

function urlFromState(state: TableState, search: string): string {
  const params = new URLSearchParams();
  if (state.page > 1) params.set("page", String(state.page));
  if (state.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(state.pageSize));
  }
  if (search) params.set("search", search);
  if (state.category) params.set("category", state.category);
  if (state.actorType) params.set("actorType", state.actorType);
  if (state.from) params.set("from", state.from);
  if (state.to) params.set("to", state.to);
  if (state.scope?.kind === "actor") params.set("actorId", state.scope.id);
  if (state.scope?.kind === "target") {
    params.set("targetType", state.scope.type);
    params.set("targetId", state.scope.id);
  }
  if (state.scope?.label) params.set("label", state.scope.label);
  const qs = params.toString();
  return qs ? `?${qs}` : window.location.pathname;
}

const emptyFilters = {
  search: "",
  category: null,
  actorType: null,
  from: null,
  to: null,
  scope: null,
} satisfies Partial<TableState>;

function tableReducer(state: TableState, action: TableAction): TableState {
  switch (action.type) {
    case "setPage":
      return { ...state, page: action.page };
    case "setPageSize":
      return { ...state, pageSize: action.pageSize, page: 1 };
    case "setSearch":
      return { ...state, search: action.search };
    case "setFilter":
      return { ...state, ...action.patch, page: 1 };
    case "reset":
      return { ...state, ...emptyFilters, page: 1 };
    case "resetPage":
      return state.page === 1 ? state : { ...state, page: 1 };
  }
}

const ALL = "all";

export function AuditLogTable({
  canPurge,
  retentionDays,
}: {
  canPurge: boolean;
  retentionDays: number;
}) {
  const searchParams = useSearchParams();
  const [table, dispatch] = React.useReducer(
    tableReducer,
    searchParams,
    stateFromUrl,
  );
  const debouncedSearch = useDebounce(table.search, 300);

  // Skip the mount run — a shared "?page=3&search=x" link must keep its page.
  const isFirstSearch = React.useRef(true);
  React.useEffect(() => {
    if (isFirstSearch.current) {
      isFirstSearch.current = false;
      return;
    }
    dispatch({ type: "resetPage" });
  }, [debouncedSearch]);

  React.useEffect(() => {
    window.history.replaceState(null, "", urlFromState(table, debouncedSearch));
  }, [table, debouncedSearch]);

  const [viewing, setViewing] = React.useState<AuditLogEntry | null>(null);

  const { scope } = table;
  const filters = {
    search: debouncedSearch,
    category: table.category,
    actorType: table.actorType,
    actorId: scope?.kind === "actor" ? scope.id : null,
    targetType: scope?.kind === "target" ? scope.type : null,
    targetId: scope?.kind === "target" ? scope.id : null,
    from: table.from,
    to: table.to,
  };
  const { data, isLoading, isFetching } = useAuditLogs({
    page: table.page,
    pageSize: table.pageSize,
    ...filters,
  });

  const columns = React.useMemo(
    () =>
      getColumns({
        onView: setViewing,
        onFilterActor: (entry) =>
          entry.actorId &&
          dispatch({
            type: "setFilter",
            patch: {
              scope: {
                kind: "actor",
                id: entry.actorId,
                label: entry.actorLabel,
              },
            },
          }),
        onFilterTarget: (entry) =>
          entry.targetType &&
          entry.targetId &&
          dispatch({
            type: "setFilter",
            patch: {
              scope: {
                kind: "target",
                type: entry.targetType,
                id: entry.targetId,
                label: entry.targetLabel,
              },
            },
          }),
      }),
    [],
  );

  const hasFilters =
    !!table.search ||
    !!table.category ||
    !!table.actorType ||
    !!table.from ||
    !!table.to ||
    !!scope;

  return (
    <div className="space-y-4">
      <AdminHeader
        title="Audit log"
        actions={
          <div className="flex items-center gap-2">
            <ExportCsvButton path="/admin/audit-logs/export" params={filters} />
            {canPurge && <PurgeButton retentionDays={retentionDays} />}
          </div>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <SearchInput
          placeholder="Search actor, target, action, IP…"
          value={table.search}
          onValueChange={(search) => dispatch({ type: "setSearch", search })}
          className="w-full lg:w-72"
        />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Select
            value={table.category ?? ALL}
            onValueChange={(value) =>
              dispatch({
                type: "setFilter",
                patch: {
                  category: value === ALL ? null : (value as AuditCategory),
                },
              })
            }
          >
            <SelectTrigger className="w-full sm:w-52">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {Object.entries(AUDIT_CATEGORIES).map(([id, label]) => (
                <SelectItem key={id} value={id}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={table.actorType ?? ALL}
            onValueChange={(value) =>
              dispatch({
                type: "setFilter",
                patch: {
                  actorType: value === ALL ? null : (value as AuditActorType),
                },
              })
            }
          >
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="Actor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All actors</SelectItem>
              {AUDIT_ACTOR_TYPES.map((type) => (
                <SelectItem key={type} value={type} className="capitalize">
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DateRangePicker
            className="col-span-2 sm:w-64"
            placeholder="Any date"
            value={
              table.from && table.to
                ? { from: parseISO(table.from), to: parseISO(table.to) }
                : undefined
            }
            // Nothing can be logged in the future.
            disabledDates={{ after: new Date() }}
            onChange={(range) =>
              dispatch({
                type: "setFilter",
                patch: {
                  from: range ? toCalendarDay(range.from) : null,
                  to: range ? toCalendarDay(range.to) : null,
                },
              })
            }
          />
          {hasFilters && (
            <Button variant="ghost" onClick={() => dispatch({ type: "reset" })}>
              <XIcon />
              Reset
            </Button>
          )}
        </div>
      </div>

      {scope && (
        <Badge variant="outline" className="h-7 gap-1.5 pr-1 text-sm">
          {scope.kind === "actor" ? "Actor" : `${scope.type}:`}{" "}
          <span className="max-w-64 truncate font-medium">
            {scope.label ?? scope.id}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Remove filter"
            onClick={() =>
              dispatch({ type: "setFilter", patch: { scope: null } })
            }
          >
            <XIcon />
          </Button>
        </Badge>
      )}

      <DataTable
        data={data?.rows ?? []}
        columns={columns}
        page={table.page}
        pageSize={table.pageSize}
        totalCount={data?.totalCount ?? 0}
        onPageChange={(page) => dispatch({ type: "setPage", page })}
        onPageSizeChange={(pageSize) =>
          dispatch({ type: "setPageSize", pageSize })
        }
        isLoading={isLoading}
        isFetching={isFetching}
        emptyMessage={
          hasFilters ? "No entries match these filters." : "No activity yet."
        }
      />

      <AuditEntryDialog
        entry={viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      />
    </div>
  );
}

function PurgeButton({ retentionDays }: { retentionDays: number }) {
  const purge = usePurgeAuditLogs();
  const [open, setOpen] = React.useState(false);
  const keepsForever = retentionDays === 0;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={keepsForever}>
          <Trash2Icon />
          Purge expired
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Purge old audit entries?</AlertDialogTitle>
          <AlertDialogDescription>
            Entries older than {retentionDays} days are permanently deleted. The
            purge itself is recorded in the log. Change the retention period in
            Settings → Security.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={purge.isPending}
            onClick={(event) => {
              // Keep the dialog open until the action settles.
              event.preventDefault();
              purge.mutate(undefined, {
                onSuccess: (state) => {
                  toast.success(state.success);
                  setOpen(false);
                },
                onError: (err) => {
                  toast.error(err.message);
                  setOpen(false);
                },
              });
            }}
          >
            Purge
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
