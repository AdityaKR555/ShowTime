import { cn } from "@/lib/utils";

function Table({ className, ...props }) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn("w-full caption-bottom text-sm", className)} {...props} />
    </div>
  );
}
const TableHeader = ({ className, ...props }) => <thead className={cn("[&_tr]:border-b", className)} {...props} />;
const TableBody = ({ className, ...props }) => <tbody className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
const TableRow = ({ className, ...props }) => (
  <tr className={cn("border-b transition-colors hover:bg-foreground/[0.04]", className)} {...props} />
);
const TableHead = ({ className, ...props }) => (
  <th
    className={cn("h-10 px-3 text-left align-middle text-xs font-semibold tracking-wide whitespace-nowrap text-muted-foreground uppercase", className)}
    {...props}
  />
);
const TableCell = ({ className, ...props }) => (
  <td className={cn("px-3 py-3 align-middle whitespace-nowrap", className)} {...props} />
);

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
