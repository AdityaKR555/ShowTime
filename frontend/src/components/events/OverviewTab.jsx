import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CalendarDays, CheckCircle2, Circle, Copy, ExternalLink, Globe, MapPin, Pencil, Ticket, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import EventStatsPanel from "@/components/events/EventStatsPanel";
import { formatDate, formatTime } from "@/utils/format";

export default function OverviewTab({ event, onOpenTab }) {
  const cancelled = event.status === "cancelled";
  const activeTickets = event.ticketCategories.filter((ticket) => ticket.isActive);
  const capacity = event.ticketCategories.reduce((sum, ticket) => sum + ticket.quantity, 0);
  const sold = event.ticketCategories.reduce((sum, ticket) => sum + (ticket.sold || 0), 0);
  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  // The same rules the backend checks before it allows publishing.
  const fields = event.registrationFields || [];
  const hasEmail = fields.some((field) => field.type === "email" && field.required);
  const hasName = fields.some(
    (field) => field.required && (/^(name|full_?name)$/i.test(field.name) || /full name|your name/i.test(field.label))
  );
  const checklist = [
    { done: activeTickets.length > 0, label: "At least one active ticket category", tab: "tickets" },
    { done: fields.length > 0, label: "Registration form has fields", tab: "form" },
    { done: hasName && hasEmail, label: "Form includes required name and email fields", tab: "form" },
  ];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Link copied.");
    } catch {
      toast.error("Could not copy the link. Select and copy it manually.");
    }
  };

  const facts = [
    { icon: CalendarDays, label: "Date and time", value: `${formatDate(event.date)}, ${formatTime(event.startTime)} - ${formatTime(event.endTime)}` },
    {
      icon: event.mode === "online" ? Globe : MapPin,
      label: event.mode === "online" ? "Online" : "Venue",
      value: event.mode === "online" ? event.meetingLink : event.venue,
    },
    { icon: Users, label: "Registrations", value: `${event.registrationsCount || 0} registered` },
    { icon: Ticket, label: "Ticket capacity", value: `${sold} of ${capacity} tickets taken` },
  ];

  return (
    <div className="grid gap-5">
    <EventStatsPanel eventId={event._id} />
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="grid gap-5 lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>Event details</CardTitle>
            <CardDescription>{event.description.length > 200 ? `${event.description.slice(0, 200)}…` : event.description}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <fact.icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{fact.label}</p>
                  <p className="text-sm font-medium break-words">{fact.value || "-"}</p>
                </div>
              </div>
            ))}
          </CardContent>
          {!cancelled && (
            <div className="px-5">
              <Button asChild variant="outline" size="sm">
                <Link to={`/events/${event._id}/edit`}>
                  <Pencil /> Edit details
                </Link>
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Public page</CardTitle>
            <CardDescription>
              {event.status === "published" ? "Your event is live. Share this link." : "The link only works once the event is published."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 sm:flex-row">
            <div className="min-w-0 flex-1 truncate rounded-lg border bg-card/50 px-3 py-2.5 text-sm">{publicUrl}</div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={copyLink}>
                <Copy /> Copy
              </Button>
              {event.status === "published" && (
                <Button asChild variant="outline">
                  <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                    <ExternalLink /> Open
                  </a>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit lg:col-span-2">
        <CardHeader>
          <CardTitle>Ready to publish?</CardTitle>
          <CardDescription>The backend checks these before an event can go live.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-start gap-3 text-sm">
                {item.done ? (
                  <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-success" />
                ) : (
                  <Circle className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" />
                )}
                <span className="flex-1">{item.label}</span>
                {!item.done && !cancelled && (
                  <button type="button" onClick={() => onOpenTab(item.tab)} className="shrink-0 text-xs font-medium text-primary hover:underline">
                    Fix
                  </button>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
    </div>
  );
}
