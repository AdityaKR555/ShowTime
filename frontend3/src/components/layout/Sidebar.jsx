import { NavLink, useLocation } from "react-router-dom";
import { CalendarDays, LayoutDashboard, PlusCircle, Settings, Users } from "lucide-react";
import Logo from "@/components/common/Logo";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, match: (p) => p === "/dashboard" },
  {
    label: "My Events",
    to: "/events",
    icon: CalendarDays,
    match: (p) => p.startsWith("/events") && p !== "/events/create",
  },
  { label: "Create Event", to: "/events/create", icon: PlusCircle, match: (p) => p === "/events/create" },
  { label: "Participants", to: "/participants", icon: Users, match: (p) => p.startsWith("/participants") },
  { label: "Settings", to: "/settings", icon: Settings, match: (p) => p.startsWith("/settings") },
];

export default function Sidebar({ onNavigate }) {
  const { pathname } = useLocation();

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-1">
        <Logo to="/dashboard" />
      </div>

      <nav className="flex flex-col gap-1" aria-label="Main">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.2),0_8px_18px_-12px_var(--primary)]"
                  : "text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
              )}
            >
              <item.icon className="size-[18px]" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <p className="mt-auto px-3 text-xs text-muted-foreground">Free events only</p>
    </div>
  );
}
