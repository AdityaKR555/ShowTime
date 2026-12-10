import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Building2, CalendarDays, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { ADMIN_TOKEN_KEY } from "@/services/adminService";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/organizations", label: "Organizations", icon: Building2 },
  { to: "/admin/events", label: "Events", icon: CalendarDays },
];

// Layout + guard for the admin area. No admin token means back to the admin login.
export default function AdminLayout() {
  const navigate = useNavigate();
  if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return <Navigate to="/admin/login" replace />;

  const logout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="glass-strong sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Logo to="/admin" />
          <span className="hidden items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground sm:inline-flex">
            <ShieldCheck className="size-3.5" /> Admin
          </span>
          <nav className="ml-2 flex flex-1 items-center gap-1 overflow-x-auto" aria-label="Admin">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                    isActive ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
                  )
                }
              >
                <link.icon className="size-4" /> <span className="hidden sm:inline">{link.label}</span>
              </NavLink>
            ))}
          </nav>
          <ThemeToggle />
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut /> <span className="hidden sm:inline">Log out</span>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
