import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, CalendarX2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import EventCard from "@/components/events/EventCard";
import EventActionDialogs from "@/components/events/EventActionDialogs";
import useFetch from "@/hooks/useFetch";
import { getEvents } from "@/services/eventService";

export default function EventsPage() {
  const { data, loading, error, reload } = useFetch(getEvents);
  const [action, setAction] = useState(null);
  const events = data?.events || [];

  return (
    <>
      <PageHeader title="My events" description="Everything you are hosting, in one place.">
        <Button asChild>
          <Link to="/events/create">
            <Plus /> Create event
          </Link>
        </Button>
      </PageHeader>

      {loading && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-80 rounded-2xl" />
          ))}
        </div>
      )}

      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState icon={CalendarX2} title="No events yet" description="Create your first event, then set up its page, form and tickets.">
          <Button asChild>
            <Link to="/events/create">
              <CalendarPlus /> Create your first event
            </Link>
          </Button>
        </EmptyState>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event._id} event={event} onAction={setAction} />
          ))}
        </div>
      )}

      <EventActionDialogs action={action} onClose={() => setAction(null)} onDone={reload} onRequestAction={setAction} />
    </>
  );
}
