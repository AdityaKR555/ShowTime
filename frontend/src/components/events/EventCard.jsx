import { Link } from "react-router-dom";
import {
  Ban,
  CalendarDays,
  Eye,
  EyeOff,
  Globe,
  ListChecks,
  MapPin,
  MoreHorizontal,
  Pencil,
  Rocket,
  Settings2,
  Ticket,
  Trash2,
  Users,
  ExternalLink,
  LayoutTemplate,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import StatusBadge from "@/components/common/StatusBadge";
import { formatDate, formatTime } from "@/utils/format";

export default function EventCard({ event, onAction }) {
  const cancelled = event.status === "cancelled";
  const capacity = event.ticketCategories?.reduce((sum, ticket) => sum + ticket.quantity, 0) || 0;
  const manage = (tab) => `/events/${event._id}/manage?tab=${tab}`;

  return (
    <article className="glass glass-hover flex flex-col overflow-hidden rounded-2xl">
      {event.banner ? (
        <img src={event.banner} alt="" className="h-32 w-full object-cover" loading="lazy" />
      ) : (
        <div className="flex h-32 items-center justify-center bg-gradient-to-br from-primary/20 via-accent/60 to-transparent">
          <CalendarDays className="size-9 text-primary/60" />
        </div>
      )}

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/events/${event._id}/manage`} className="block truncate font-display text-lg font-semibold hover:text-primary">
              {event.name}
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={event.status} />
              <Badge variant="secondary">{event.category}</Badge>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${event.name}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link to={`/events/${event._id}/manage`}>
                  <Settings2 /> Manage event
                </Link>
              </DropdownMenuItem>
              {!cancelled && (
                <DropdownMenuItem asChild>
                  <Link to={`/events/${event._id}/edit`}>
                    <Pencil /> Edit details
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link to={manage("landing")}>
                  <LayoutTemplate /> Landing page
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={manage("form")}>
                  <ListChecks /> Registration form
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={manage("tickets")}>
                  <Ticket /> Tickets
                </Link>
              </DropdownMenuItem>
              {event.status === "published" && (
                <DropdownMenuItem asChild>
                  <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                    <ExternalLink /> View public page
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              {event.status === "draft" && (
                <DropdownMenuItem onClick={() => onAction({ type: "publish", event })}>
                  <Rocket /> Publish
                </DropdownMenuItem>
              )}
              {event.status === "published" && (
                <DropdownMenuItem onClick={() => onAction({ type: "unpublish", event })}>
                  <EyeOff /> Unpublish
                </DropdownMenuItem>
              )}
              {!cancelled && (
                <DropdownMenuItem variant="destructive" onClick={() => onAction({ type: "cancel", event })}>
                  <Ban /> Cancel event
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onClick={() => onAction({ type: "delete", event })}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <dl className="grid gap-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0" />
            <span>
              {formatDate(event.date)} · {formatTime(event.startTime)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {event.mode === "online" ? <Globe className="size-4 shrink-0" /> : <MapPin className="size-4 shrink-0" />}
            <span className="truncate capitalize">{event.mode === "online" ? "Online" : event.venue || "Offline"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="size-4 shrink-0" />
            <span>
              {event.registrationsCount || 0} registered{capacity > 0 && ` of ${capacity}`}
            </span>
          </div>
        </dl>

        <div className="mt-auto flex gap-2 pt-1">
          <Button asChild size="sm" className="flex-1">
            <Link to={`/events/${event._id}/manage`}>
              <Settings2 /> Manage
            </Link>
          </Button>
          {event.status === "published" && (
            <Button asChild size="sm" variant="outline">
              <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                <Eye /> View
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
