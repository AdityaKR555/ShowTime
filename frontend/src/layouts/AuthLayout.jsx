import { Outlet } from "react-router-dom";
import { CalendarCheck, QrCode, ShieldCheck } from "lucide-react";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";

const POINTS = [
  { icon: CalendarCheck, title: "Publish in minutes", text: "Set up the event, form and tickets, then share one link." },
  { icon: QrCode, title: "QR check-in", text: "Every attendee gets a unique code for quick entry." },
  { icon: ShieldCheck, title: "Verified organizers", text: "Accounts are protected with email verification." },
];

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Left panel: only on large screens */}
      <div className="relative hidden flex-col justify-between p-10 lg:flex">
        <Logo />
        <div className="max-w-md">
          <h2 className="text-4xl leading-[1.1] font-semibold">Run your events without the spreadsheet chaos.</h2>
          <p className="mt-4 text-muted-foreground">
            Showtime gives organizers one place to build an event page, collect registrations and check people in.
          </p>
          <ul className="mt-9 grid gap-4">
            {POINTS.map((point) => (
              <li key={point.title} className="glass flex items-start gap-4 rounded-2xl p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <point.icon className="size-5" />
                </span>
                <div>
                  <p className="font-semibold">{point.title}</p>
                  <p className="text-sm text-muted-foreground">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">Showtime Event Management Platform</p>
      </div>

      {/* Right panel: the form */}
      <div className="flex flex-col p-4 sm:p-8">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="glass-strong w-full max-w-md rounded-3xl p-6 sm:p-8">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
