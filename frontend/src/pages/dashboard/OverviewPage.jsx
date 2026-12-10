import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CalendarX2,
  FilePen,
  Percent,
  Plus,
  ScanLine,
  Ticket,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import RegistrationsChart from "@/components/common/RegistrationsChart";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import useFetch from "@/hooks/useFetch";
import { useAuth } from "@/context/AuthContext";
import { getDashboardStats } from "@/services/dashboardService";
import { formatDate, formatDateTime, getInitials } from "@/utils/format";

export default function OverviewPage() {
  const { organization } = useAuth();
  const { data, loading, error, reload } = useFetch(getDashboardStats);

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const stats = data?.stats;
  const events = data?.events || [];
  const recent = data?.recentRegistrations || [];

  // An event is "upcoming" until the end of its date; the rest are past.
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const upcoming = events.filter((event) => new Date(event.date) >= startOfToday && event.status !== "cancelled").sort((a, b) => new Date(a.date) - new Date(b.date));
  const past = events.filter((event) => !upcoming.includes(event));

  return (
    <>
      <PageHeader title={`Hello, ${organization?.name || "organizer"}`} description="A quick look at how your events are doing.">
        <Button asChild variant="outline">
          <Link to="/participants">
            <ScanLine /> Check-in
          </Link>
        </Button>
        <Button asChild>
          <Link to="/events/create">
            <Plus /> Create event
          </Link>
        </Button>
      </PageHeader>

      {/* Numbers from GET /dashboard/stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard loading={loading} label="Total events" value={stats?.totalEvents} icon={CalendarDays} />
        <StatCard loading={loading} label="Published" value={stats?.publishedEvents} icon={CalendarCheck} hint="Live and open to the public" />
        <StatCard loading={loading} label="Drafts" value={stats?.draftEvents} icon={FilePen} hint="Not published yet" />
        <StatCard loading={loading} label="Total registrations" value={stats?.totalRegistrations} icon={Ticket} />
        <StatCard loading={loading} label="Confirmed" value={stats?.confirmedRegistrations} icon={Users} />
        <StatCard loading={loading} label="Checked in" value={stats?.checkedIn} icon={UserCheck} />
        <Card className="col-span-2 gap-3 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Attendance rate</span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <Percent className="size-4" />
            </span>
          </div>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <>
              <div className="font-display text-3xl font-semibold tracking-tight">{stats?.attendanceRate}%</div>
              <div className="h-2 overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-valuenow={stats?.attendanceRate} aria-valuemin={0} aria-valuemax={100} aria-label="Attendance rate">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${stats?.attendanceRate || 0}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">
                {stats?.checkedIn} of {stats?.confirmedRegistrations} confirmed attendees checked in
              </p>
            </>
          )}
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Registrations over time</CardTitle>
          <CardDescription>Confirmed registrations per day across all your events, last 30 days.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-56" /> : <RegistrationsChart data={data?.registrationsOverTime} />}
        </CardContent>
      </Card>

      <div className="mt-5 grid gap-5 xl:grid-cols-5">
        {/* Registrations per event */}
        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>Registrations per event</CardTitle>
            <CardDescription>Registered attendees compared with total ticket capacity (latest 10 events).</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72" />
            ) : events.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">Create an event to see its registrations here.</p>
            ) : (
              <div className="h-72 w-full" role="img" aria-label="Bar chart of registrations and capacity for each event">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[...events].reverse().map((event) => ({ ...event, shortName: event.name.length > 14 ? `${event.name.slice(0, 13)}…` : event.name }))} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="shortName" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                    <Tooltip
                      cursor={{ fill: "var(--foreground)", fillOpacity: 0.05 }}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                        color: "var(--popover-foreground)",
                        fontSize: 13,
                      }}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.name}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="registrations" name="Registered" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="capacity" name="Capacity" fill="var(--chart-5)" fillOpacity={0.55} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent registrations */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Recent registrations</CardTitle>
            <CardDescription>The latest people to sign up.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid gap-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : recent.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No registrations yet.</p>
            ) : (
              <ul className="grid gap-1">
                {recent.map((item) => (
                  <li key={item._id} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-foreground/[0.05]">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                      {getInitials(item.attendeeName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.attendeeName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.event?.name || "Event"} · {item.ticketName}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {!loading && recent.length > 0 && (
              <Button asChild variant="ghost" size="sm" className="mt-3 w-full">
                <Link to="/participants">
                  View all participants <ArrowRight />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Events overview */}
      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Events overview</CardTitle>
          <CardDescription>Status and ticket usage for each event.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid gap-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : events.length === 0 ? (
            <EmptyState icon={CalendarX2} title="No events yet" description="Your events will appear here once you create them.">
              <Button asChild>
                <Link to="/events/create">Create event</Link>
              </Button>
            </EmptyState>
          ) : (
            <Tabs defaultValue="upcoming">
              <TabsList>
                <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
                <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
              </TabsList>
              {[["upcoming", upcoming], ["past", past]].map(([key, list]) => (
                <TabsContent key={key} value={key}>
                  {list.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">No {key} events.</p>
                  ) : (
                    <ul className="grid gap-2">
                      {list.map((event) => {
                      const percent = event.capacity ? Math.min(100, Math.round((event.registrations / event.capacity) * 100)) : 0;
                      return (
                        <li key={event.id}>
                          <Link
                            to={`/events/${event.id}/manage`}
                            className="grid items-center gap-3 rounded-xl p-3 transition-colors hover:bg-foreground/[0.05] sm:grid-cols-[1.4fr_auto_1fr]"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium">{event.name}</p>
                              <p className="text-xs text-muted-foreground">{formatDate(event.date)}</p>
                            </div>
                            <StatusBadge status={event.status} />
                            <div>
                              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                                <span>
                                  {event.registrations} / {event.capacity || 0} tickets
                                </span>
                                <span>{percent}%</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                                <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                              </div>
                            </div>
                          </Link>
                        </li>
                      );
                      })}
                    </ul>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          )}
        </CardContent>
      </Card>
    </>
  );
}
