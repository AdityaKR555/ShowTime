import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Menu, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ThemeToggle from "@/components/common/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { getInitials } from "@/utils/format";

function getPageTitle(pathname) {
  if (pathname === "/dashboard") return "Overview";
  if (pathname === "/events") return "My Events";
  if (pathname === "/events/create") return "Create Event";
  if (/^\/events\/[^/]+\/edit$/.test(pathname)) return "Edit Event";
  if (/^\/events\/[^/]+\/manage$/.test(pathname)) return "Manage Event";
  if (pathname.startsWith("/participants")) return "Participants";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Showtime";
}

export default function Header({ onMenuClick }) {
  const { organization, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="glass-strong sticky top-3 z-30 mx-3 mt-3 flex h-14 items-center gap-3 rounded-2xl px-3 sm:px-4 lg:mx-6">
      <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenuClick} aria-label="Open menu">
        <Menu className="size-5" />
      </Button>

      <h1 className="font-display text-lg font-semibold">{getPageTitle(pathname)}</h1>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle variant="ghost" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-2 rounded-xl py-1 pr-2 pl-1 transition-colors outline-none hover:bg-foreground/[0.07] focus-visible:ring-[3px] focus-visible:ring-ring"
              aria-label="Account menu"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
                {getInitials(organization?.name)}
              </span>
              <span className="hidden max-w-40 truncate text-sm font-medium sm:block">{organization?.name}</span>
              <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              <span className="block truncate text-sm font-semibold text-foreground">{organization?.name}</span>
              <span className="block truncate font-normal">{organization?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings">
                <Settings /> Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleLogout}>
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
