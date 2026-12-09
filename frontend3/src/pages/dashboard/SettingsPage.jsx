import { useNavigate } from "react-router-dom";
import { BadgeCheck, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import PageHeader from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export default function SettingsPage() {
  const { organization, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const rows = [
    ["Organization", organization?.name],
    ["Email", organization?.email],
    ["Phone", organization?.phone],
  ];

  return (
    <>
      <PageHeader title="Settings" description="Your account details and how Showtime looks for you." />

      <div className="grid max-w-3xl gap-5">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Organization</CardTitle>
              {organization?.emailVerified && (
                <Badge variant="success">
                  <BadgeCheck /> Email verified
                </Badge>
              )}
            </div>
            <CardDescription>These details come from your account. Editing the profile is not available yet.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              {rows.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-medium break-all">{value || "-"}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose light, dark, or follow your device.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 sm:max-w-md" role="radiogroup" aria-label="Theme">
              {THEMES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={theme === item.value}
                  onClick={() => setTheme(item.value)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                    theme === item.value ? "border-primary bg-primary/10 text-primary" : "hover:bg-foreground/[0.05]"
                  )}
                >
                  <item.icon className="size-5" />
                  {item.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Session</CardTitle>
            <CardDescription>Log out of Showtime on this device.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
            >
              <LogOut /> Log out
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
