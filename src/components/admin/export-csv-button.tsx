"use client";

import * as React from "react";
import { DownloadIcon } from "lucide-react";
import { toast } from "sonner";

import { CSV_EXPORT_MAX_ROWS } from "@/constants";
import { downloadFile } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Downloads `path` as CSV with the table's current filters (paging ignored). */
export function ExportCsvButton({
  path,
  params,
}: {
  path: string;
  params: Record<string, unknown>;
}) {
  const [pending, setPending] = React.useState(false);

  async function onExport() {
    setPending(true);
    try {
      const { truncated } = await downloadFile(
        path,
        // `undefined` drops a param; empty strings and nulls would fail the route's schema.
        Object.fromEntries(
          Object.entries(params).map(([key, value]) => [
            key,
            value === "" || value === null ? undefined : value,
          ]),
        ),
      );
      if (truncated) {
        toast.warning(
          `Export capped at ${CSV_EXPORT_MAX_ROWS.toLocaleString()} rows — narrow the filters for the rest.`,
        );
      } else {
        toast.success("Export downloaded");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="outline" onClick={onExport} disabled={pending}>
      {pending ? <Spinner className="size-4" /> : <DownloadIcon />}
      Export CSV
    </Button>
  );
}
