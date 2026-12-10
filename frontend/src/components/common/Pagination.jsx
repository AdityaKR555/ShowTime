import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

// Previous / next controls. `pagination` is { page, pages, total } from the API.
export default function Pagination({ pagination, onPage, noun = "results" }) {
  if (!pagination) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <span className="text-muted-foreground">
        {pagination.total} {noun}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>
          <ChevronLeft /> Previous
        </Button>
        <span className="text-muted-foreground">
          {pagination.page} / {Math.max(1, pagination.pages)}
        </span>
        <Button variant="outline" size="sm" disabled={pagination.page >= pagination.pages} onClick={() => onPage(pagination.page + 1)}>
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
