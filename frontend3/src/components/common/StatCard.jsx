import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function StatCard({ label, value, icon: Icon, hint, loading }) {
  return (
    <Card className="gap-3 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {Icon && (
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
            <Icon className="size-4" />
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="h-8 w-20" />
      ) : (
        <div className="font-display text-3xl font-semibold tracking-tight">{value}</div>
      )}
      {hint && !loading && <p className="-mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}
