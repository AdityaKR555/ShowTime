import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

// Ticket-shaped mark + wordmark.
export function LogoMark({ className }) {
  return (
    <span className={cn("inline-flex size-9 items-center justify-center rounded-[11px] bg-primary text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.25),0_8px_18px_-10px_var(--primary)]", className)}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true">
        <path
          d="M3.5 8.5A2.5 2.5 0 0 1 6 6h12a2.5 2.5 0 0 1 2.5 2.5v1.6a2 2 0 0 0 0 3.8v1.6A2.5 2.5 0 0 1 18 18H6a2.5 2.5 0 0 1-2.5-2.5v-1.6a2 2 0 0 0 0-3.8z"
          fill="currentColor"
          opacity="0.95"
        />
        <path d="M14.5 7.5v9" stroke="var(--primary)" strokeWidth="1.5" strokeDasharray="1.8 2" />
      </svg>
    </span>
  );
}

export default function Logo({ to = "/", className, showText = true }) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {showText && <span className="font-display text-xl font-semibold tracking-tight">Showtime</span>}
    </Link>
  );
}
