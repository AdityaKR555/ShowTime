import { Badge } from "@/components/ui/badge";

const VARIANTS = {
  published: "success",
  draft: "warning",
  cancelled: "destructive",
  confirmed: "success",
};

// Shows event or registration status with a matching color.
export default function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <Badge variant={VARIANTS[status] || "secondary"} className="capitalize">
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </Badge>
  );
}
