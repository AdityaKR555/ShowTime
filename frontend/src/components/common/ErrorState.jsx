import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorState({ message = "Something went wrong.", onRetry }) {
  return (
    <div className="glass flex flex-col items-center rounded-2xl px-6 py-12 text-center" role="alert">
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-destructive/12 text-destructive">
        <TriangleAlert className="size-6" />
      </span>
      <h3 className="text-lg font-semibold">Could not load this page</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          <RefreshCw /> Try again
        </Button>
      )}
    </div>
  );
}
