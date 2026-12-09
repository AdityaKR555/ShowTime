import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, EyeOff, LayoutTemplate, ListChecks, Pencil, Rocket, Ticket, TriangleAlert, Users, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ErrorState from "@/components/common/ErrorState";
import StatusBadge from "@/components/common/StatusBadge";
import EventActionDialogs from "@/components/events/EventActionDialogs";
import LandingPageTab from "@/components/events/LandingPageTab";
import OverviewTab from "@/components/events/OverviewTab";
import ParticipantsPanel from "@/components/events/ParticipantsPanel";
import RegistrationFormTab from "@/components/events/RegistrationFormTab";
import TicketsTab from "@/components/events/TicketsTab";
import useFetch from "@/hooks/useFetch";
import { getEvent } from "@/services/eventService";
import { formatDate } from "@/utils/format";

const TABS = ["overview", "landing", "form", "tickets", "participants"];

export default function EventManagePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, reload } = useFetch(() => getEvent(id), [id]);
  const [action, setAction] = useState(null);

  // The selected tab lives in the URL (?tab=tickets) so links and refreshes keep it.
  const tabParam = searchParams.get("tab");
  const tab = TABS.includes(tabParam) ? tabParam : "overview";
  const setTab = (value) => setSearchParams({ tab: value }, { replace: true });

  if (loading && !data) {
    return (
      <div className="grid gap-5">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const event = data.event;
  const cancelled = event.status === "cancelled";

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link to="/events" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> My events
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold sm:text-[1.7rem]">{event.name}</h2>
            <StatusBadge status={event.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {event.category} · {formatDate(event.date)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!cancelled && (
            <Button asChild variant="outline">
              <Link to={`/events/${event._id}/edit`}>
                <Pencil /> Edit
              </Link>
            </Button>
          )}
          {event.status === "published" && (
            <Button asChild variant="outline">
              <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink /> View page
              </a>
            </Button>
          )}
          {event.status === "draft" && (
            <Button onClick={() => setAction({ type: "publish", event })}>
              <Rocket /> Publish
            </Button>
          )}
          {event.status === "published" && (
            <Button variant="secondary" onClick={() => setAction({ type: "unpublish", event })}>
              <EyeOff /> Unpublish
            </Button>
          )}
        </div>
      </div>

      {cancelled && (
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/15 p-4 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>This event is cancelled. Its settings are read-only, but you can still view participants.</p>
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Event sections">
          <TabsTrigger value="overview"><LayoutDashboard /> Overview</TabsTrigger>
          <TabsTrigger value="landing"><LayoutTemplate /> Landing page</TabsTrigger>
          <TabsTrigger value="form"><ListChecks /> Registration form</TabsTrigger>
          <TabsTrigger value="tickets"><Ticket /> Tickets</TabsTrigger>
          <TabsTrigger value="participants"><Users /> Participants</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab event={event} onOpenTab={setTab} />
        </TabsContent>
        <TabsContent value="landing">
          <LandingPageTab eventId={event._id} locked={cancelled} />
        </TabsContent>
        <TabsContent value="form">
          <RegistrationFormTab eventId={event._id} locked={cancelled} onSaved={reload} />
        </TabsContent>
        <TabsContent value="tickets">
          <TicketsTab eventId={event._id} registrationsCount={event.registrationsCount} locked={cancelled} onSaved={reload} />
        </TabsContent>
        <TabsContent value="participants">
          <ParticipantsPanel eventId={event._id} />
        </TabsContent>
      </Tabs>

      <EventActionDialogs action={action} onClose={() => setAction(null)} onDone={reload} onRequestAction={setAction} />
    </>
  );
}
