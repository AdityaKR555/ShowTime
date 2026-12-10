import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }) {
  return <div className={cn("animate-pulse rounded-lg bg-foreground/[0.08]", className)} {...props} />;
}

export { Skeleton };
