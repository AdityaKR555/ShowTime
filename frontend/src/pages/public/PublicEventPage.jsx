import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import LandingView from "@/components/events/LandingView";
import RegistrationPanel from "@/components/events/RegistrationPanel";
import RegistrationSuccess from "@/components/events/RegistrationSuccess";
import ErrorState from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/common/Logo";
import { getPublicEvent } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";
import { CalendarX2 } from "lucide-react";

export default function PublicEventPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true, event: null, registrationOpen: false, notFound: false, error: "" });
  const [registration, setRegistration] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, event: null, registrationOpen: false, notFound: false, error: "" });
    setRegistration(null);

    getPublicEvent(slug)
      .then((data) => {
        if (!cancelled) setState({ loading: false, event: data.event, registrationOpen: data.registrationOpen, notFound: false, error: "" });
      })
      .catch((error) => {
        if (cancelled) return;
        const notFound = error.response?.status === 404;
        setState({ loading: false, event: null, registrationOpen: false, notFound, error: notFound ? "" : getErrorMessage(error) });
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Show the event name in the browser tab.
  useEffect(() => {
    if (state.event) document.title = `${state.event.name} | Showtime`;
    return () => {
      document.title = "Showtime";
    };
  }, [state.event]);

  if (state.loading) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <Skeleton className="h-64 rounded-2xl" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (state.notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <span className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
          <CalendarX2 className="size-7" />
        </span>
        <h1 className="text-2xl font-semibold">Event not found</h1>
        <p className="mt-2 max-w-sm text-muted-foreground">This event does not exist, has been cancelled, or is not published yet. Check the link and try again.</p>
        <Button asChild className="mt-6">
          <Link to="/">Go to Showtime</Link>
        </Button>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="mx-auto max-w-xl p-6 pt-20">
        <ErrorState message={state.error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  const { event, registrationOpen } = state;

  return (
    <div className="min-h-screen">
      <LandingView event={event}>
        {registration ? (
          <RegistrationSuccess registration={registration} event={event} />
        ) : (
          <RegistrationPanel event={event} registrationOpen={registrationOpen} onRegistered={setRegistration} />
        )}
      </LandingView>

      <footer className="flex items-center justify-center gap-2 border-t py-5 text-xs text-muted-foreground backdrop-blur">
        <LogoMark className="size-5 rounded-md" />
        <span>
          Event page powered by{" "}
          <Link to="/" className="font-medium text-foreground hover:underline">
            Showtime
          </Link>
        </span>
      </footer>
    </div>
  );
}
