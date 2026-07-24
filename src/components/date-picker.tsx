"use client";

import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import type { ChangeEvent } from "react";
import * as React from "react";
import type { DropdownProps, Matcher } from "react-day-picker";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function CalendarDropdown(props: DropdownProps) {
  return (
    <Select
      onValueChange={(value) =>
        props.onChange?.({
          target: { value },
        } as ChangeEvent<HTMLSelectElement>)
      }
      value={String(props.value)}
    >
      <SelectTrigger className="first:flex-1 last:shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {props.options?.map((option) => (
          <SelectItem
            disabled={option.disabled}
            key={option.value}
            value={String(option.value)}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const calendarComponents = {
  MonthCaption: (props: { children?: React.ReactNode }) => (
    <>{props.children}</>
  ),
  DropdownNav: (props: { children?: React.ReactNode }) => (
    <div className="flex w-full items-center gap-2">{props.children}</div>
  ),
  Dropdown: CalendarDropdown,
};

type DatePickerProps = Omit<
  React.ComponentProps<typeof Button>,
  "value" | "defaultValue" | "onChange"
> & {
  value?: Date;
  defaultValue?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  dateFormat?: string;
  disabledDates?: Matcher | Matcher[];
  startMonth?: Date;
  endMonth?: Date;
};

export function DatePicker({
  value,
  defaultValue,
  onChange,
  placeholder = "Pick a date",
  dateFormat = "dd MMM yyyy",
  disabledDates,
  startMonth,
  endMonth,
  className,
  ...buttonProps
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [internal, setInternal] = React.useState<Date | undefined>(
    defaultValue,
  );
  const selected = value ?? internal;
  const [month, setMonth] = React.useState<Date>(selected ?? new Date());

  const handleSelect = (date: Date | undefined) => {
    setInternal(date);
    onChange?.(date);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) setMonth(selected ?? new Date());
      }}
    >
      <PopoverTrigger asChild>
        <Button
          className={cn(
            "w-full justify-start text-left font-normal",
            !selected && "text-muted-foreground",
            className,
          )}
          variant="outline"
          {...buttonProps}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {/* Local calendar day being picked — formatDateTime would shift it
              to the app timezone and could show the wrong day */}
          {selected ? format(selected, dateFormat) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          captionLayout="dropdown"
          components={calendarComponents}
          disabled={disabledDates}
          endMonth={endMonth}
          hideNavigation
          mode="single"
          month={month}
          onMonthChange={setMonth}
          onSelect={handleSelect}
          selected={selected}
          startMonth={startMonth}
        />
      </PopoverContent>
    </Popover>
  );
}
