"use client";

import * as React from "react";
import { format, isSameDay } from "date-fns";
import { CalendarIcon, XIcon } from "lucide-react";
import type { DateRange as DayPickerRange, Matcher } from "react-day-picker";

import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export type DateRange = { from: Date; to: Date };

type DateRangePickerProps = Omit<
  React.ComponentProps<typeof Button>,
  "value" | "defaultValue" | "onChange"
> & {
  value?: DateRange;
  onChange: (range: DateRange | undefined) => void;
  placeholder?: string;
  dateFormat?: string;
  disabledDates?: Matcher | Matcher[];
};

/**
 * Two-click range picker: the first click always starts a fresh range (even
 * when one is set), the second completes it and closes. Closing after one
 * click selects that single day. Emits only complete ranges.
 */
export function DateRangePicker({
  value,
  onChange,
  placeholder = "Pick a date range",
  dateFormat = "dd MMM yyyy",
  disabledDates,
  className,
  ...buttonProps
}: DateRangePickerProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<DayPickerRange | undefined>(value);
  // True between the first and second click of a new selection.
  const [anchored, setAnchored] = React.useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraft(value);
      setAnchored(false);
    } else if (anchored && draft?.from) {
      onChange({ from: draft.from, to: draft.to ?? draft.from });
    }
    setOpen(nextOpen);
  };

  const handleSelect = (_: DayPickerRange | undefined, day: Date) => {
    if (!anchored || !draft?.from) {
      setDraft({ from: day, to: day });
      setAnchored(true);
      return;
    }
    const range =
      day < draft.from
        ? { from: day, to: draft.from }
        : { from: draft.from, to: day };
    setAnchored(false);
    onChange(range);
    setOpen(false);
  };

  // Local calendar days being picked — formatDateTime would shift them to the app timezone.
  const label = value
    ? isSameDay(value.from, value.to)
      ? format(value.from, dateFormat)
      : `${format(value.from, dateFormat)} – ${format(value.to, dateFormat)}`
    : null;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "justify-start text-left font-normal",
            !label && "text-muted-foreground",
            className,
          )}
          {...buttonProps}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          <span className="truncate">{label ?? placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          numberOfMonths={isMobile ? 1 : 2}
          defaultMonth={draft?.from ?? new Date()}
          selected={draft}
          onSelect={handleSelect}
          disabled={disabledDates}
        />
        <div className="flex items-center justify-between gap-2 border-t p-2">
          <p className="text-muted-foreground px-1 text-xs">
            {anchored ? "Pick an end date" : "Pick a start date"}
          </p>
          {value && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAnchored(false);
                onChange(undefined);
                setOpen(false);
              }}
            >
              <XIcon />
              Clear
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
