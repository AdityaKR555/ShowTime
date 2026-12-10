import { Armchair, Percent, UserCheck, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import StatCard from "@/components/common/StatCard";
import RegistrationsChart from "@/components/common/RegistrationsChart";
import ErrorState from "@/components/common/ErrorState";
import useFetch from "@/hooks/useFetch";
import { getEventStats } from "@/services/dashboardService";

// Numbers for one event from GET /events/:id/stats
export default function EventStatsPanel({ eventId }) {
  const { data, loading, error, reload } = useFetch(() => getEventStats(eventId), [eventId]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  const stats = data?.stats;

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard loading={loading} label="Registrations" value={stats?.totalRegistrations} icon={Users} hint="Confirmed attendees" />
        <StatCard loading={loading} label="Seats remaining" value={stats?.seatsRemaining} icon={Armchair} hint={stats ? `Out of ${stats.capacity}` : undefined} />
        <StatCard loading={loading} label="Checked in" value={stats?.checkedIn} icon={UserCheck} />
        <StatCard loading={loading} label="Attendance" value={stats ? `${stats.attendanceRate}%` : ""} icon={Percent} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tickets by category</CardTitle>
            <CardDescription>Sold and remaining for each ticket type.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-32" />
            ) : stats.tickets.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No ticket categories yet.</p>
            ) : (
              <ul className="grid gap-4">
                {stats.tickets.map((ticket) => {
                  const percent = ticket.quantity ? Math.round((ticket.sold / ticket.quantity) * 100) : 0;
                  return (
                    <li key={ticket.id} data-testid="ticket-stat">
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">
                          {ticket.name}
                          {!ticket.isActive && <span className="ml-2 text-xs text-muted-foreground">(inactive)</span>}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {ticket.sold} sold · {ticket.remaining} left
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${ticket.name} sold`}>
                        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Registrations over time</CardTitle>
            <CardDescription>Per day, last 30 days.</CardDescription>
          </CardHeader>
          <CardContent>{loading ? <Skeleton className="h-52" /> : <RegistrationsChart data={stats.registrationsOverTime} height={208} />}</CardContent>
        </Card>
      </div>
    </div>
  );
}
