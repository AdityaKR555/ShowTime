import { Link } from "react-router-dom";
import { ArrowRight, CalendarPlus, FileText, LayoutTemplate, QrCode, ScanLine, Ticket, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { useAuth } from "@/context/AuthContext";

const FEATURES = [
  { icon: LayoutTemplate, title: "Event pages", text: "Pick colors and a font, add a schedule, speakers and FAQs, and publish a page people can share." },
  { icon: FileText, title: "Your own form", text: "Ask exactly what you need with text, choices, dates and more. Name and email are always collected." },
  { icon: Ticket, title: "Free ticket tiers", text: "Create categories with their own limits, open and close registration, and cap the total." },
  { icon: QrCode, title: "QR confirmations", text: "Every attendee receives a unique code and QR image the moment they register." },
  { icon: UserCheck, title: "Fast check-in", text: "Check people in by code at the door and see attendance update on your dashboard." },
  { icon: ScanLine, title: "Participant exports", text: "Search, filter and download the full list as a CSV whenever you need it." },
];

const STEPS = [
  { title: "Create the event", text: "Add the basics: name, date, time and where it happens." },
  { title: "Set up registration", text: "Build the form, add ticket categories, style the page." },
  { title: "Publish and share", text: "Send your link. Registrations arrive in your dashboard." },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="glass-strong sticky top-3 z-30 mx-3 mt-3 flex h-14 items-center justify-between rounded-2xl px-3 sm:mx-auto sm:max-w-6xl sm:px-4">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle variant="ghost" />
          {isAuthenticated ? (
            <Button asChild size="sm">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/signup">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
          <div>
            <p className="glass mb-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
              <span className="size-1.5 rounded-full bg-primary" /> Event registration for organizers
            </p>
            <h1 className="text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-6xl">
              From first announcement to the front door.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Showtime helps you publish an event page, collect registrations with your own form and check attendees in with a QR code. All free events, all in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to={isAuthenticated ? "/events/create" : "/signup"}>
                  {isAuthenticated ? "Create an event" : "Start organizing"} <ArrowRight />
                </Link>
              </Button>
              {!isAuthenticated && (
                <Button asChild size="lg" variant="outline">
                  <Link to="/login">Log in</Link>
                </Button>
              )}
            </div>
          </div>

          {/* Illustration of a ticket (decorative, not real data) */}
          <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
            <div className="glass-strong rotate-[-3deg] rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-primary/12 px-3 py-1 text-xs font-semibold text-primary">Admit one</span>
                <CalendarPlus className="size-5 text-muted-foreground" />
              </div>
              <div className="mt-6 space-y-2">
                <div className="h-5 w-3/4 rounded-md bg-foreground/15" />
                <div className="h-3.5 w-1/2 rounded-md bg-foreground/10" />
              </div>
              <div className="my-6 border-t-2 border-dashed" />
              <div className="flex items-center gap-4">
                <div className="grid size-24 grid-cols-5 gap-1 rounded-xl bg-white p-2">
                  {Array.from({ length: 25 }, (_, i) => (
                    <span key={i} className={[0, 1, 2, 4, 5, 7, 9, 10, 12, 14, 15, 17, 18, 20, 22, 23, 24].includes(i) ? "rounded-[2px] bg-stone-900" : ""} />
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 rounded-md bg-foreground/15" />
                  <div className="h-3.5 w-16 rounded-md bg-foreground/10" />
                  <div className="h-7 w-24 rounded-lg bg-primary" />
                </div>
              </div>
            </div>
            <div className="glass absolute -right-3 -bottom-5 flex rotate-[4deg] items-center gap-3 rounded-2xl px-4 py-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-success/15 text-success">
                <UserCheck className="size-5" />
              </span>
              <span className="text-sm font-semibold">Checked in</span>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="max-w-xl text-3xl font-semibold sm:text-4xl">Everything an organizer needs, nothing they do not.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="glass glass-hover rounded-2xl p-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <feature.icon className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Steps */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="glass-strong rounded-3xl p-6 sm:p-10">
            <h2 className="text-3xl font-semibold">Live in three steps</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            {!isAuthenticated && (
              <Button asChild size="lg" className="mt-8">
                <Link to="/signup">
                  Create your account <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">Showtime Event Management and Registration Platform</footer>
    </div>
  );
}
