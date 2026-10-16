"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CheckIcon, PlusIcon, XIcon } from "lucide-react";

import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { type ApiResponse } from "@/server/api/response";
import { useDebounce } from "@/hooks/use-debounce";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface PickedUser {
  id: string;
  email: string;
  name: string | null;
}

const RESULT_LIMIT = 8;

/** Server-side user search (reuses the admin users endpoint) with removable chips. */
export function UserMultiSelect({
  value,
  onChange,
  max,
  invalid,
}: {
  value: PickedUser[];
  onChange: (users: PickedUser[]) => void;
  max: number;
  invalid?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 250);
  const selected = new Set(value.map((user) => user.id));

  const { data, isFetching } = useQuery({
    queryKey: ["admin", "users", "picker", debounced],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<{ rows: PickedUser[] }>>(
        "/admin/users",
        { params: { pageSize: RESULT_LIMIT, search: debounced || undefined } },
      );
      return data.data?.rows ?? [];
    },
    enabled: open,
    placeholderData: keepPreviousData,
  });

  const toggle = (user: PickedUser) => {
    if (selected.has(user.id)) {
      onChange(value.filter((u) => u.id !== user.id));
    } else if (value.length < max) {
      onChange([...value, { id: user.id, email: user.email, name: user.name }]);
    }
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-invalid={invalid}
            className="w-full justify-start font-normal"
          >
            <PlusIcon />
            {value.length
              ? `${value.length} selected — add more`
              : "Pick users"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) p-0"
        >
          {/* Results come from the server, so cmdk's own filtering is off. */}
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by name or email…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                {isFetching ? "Searching…" : "No users found."}
              </CommandEmpty>
              <CommandGroup>
                {(data ?? []).map((user) => {
                  const isSelected = selected.has(user.id);
                  return (
                    <CommandItem
                      key={user.id}
                      value={user.id}
                      disabled={!isSelected && value.length >= max}
                      onSelect={() => toggle(user)}
                    >
                      <CheckIcon
                        className={cn(
                          "size-4",
                          isSelected ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">
                          {user.name ?? user.email}
                        </span>
                        {user.name && (
                          <span className="text-muted-foreground block truncate text-xs">
                            {user.email}
                          </span>
                        )}
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
          {value.map((user) => (
            <Badge key={user.id} variant="secondary" className="gap-1 pr-0.5">
              <span className="max-w-48 truncate">{user.email}</span>
              <button
                type="button"
                aria-label={`Remove ${user.email}`}
                onClick={() => toggle(user)}
                className="hover:bg-foreground/10 rounded-sm p-0.5"
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
