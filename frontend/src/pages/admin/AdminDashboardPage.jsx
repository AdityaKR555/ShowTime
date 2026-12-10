import { Building2, CalendarCheck, CalendarDays, EyeOff, Ticket, UserCheck } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import ErrorState from "@/components/common/ErrorState";
import useFetch from "@/hooks/useFetch";
import { getPlatformStats } from "@/services/adminService";

export default function AdminDashboardPage() {
  const { data, loading, error, reload } = useFetch(getPlatformStats);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const stats = data?.stats;

  return (
    <>
      <PageHeader title="Platform overview" description="Numbers across every organization on Showtime." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard loading={loading} label="Organizations" value={stats?.organizations} icon={Building2} />
        <StatCard loading={loading} label="Active organizations" value={stats?.activeOrganizations} icon={UserCheck} />
        <StatCard loading={loading} label="Total events" value={stats?.events} icon={CalendarDays} />
        <StatCard loading={loading} label="Live events" value={stats?.publishedEvents} icon={CalendarCheck} hint="Published and not taken down" />
        <StatCard loading={loading} label="Taken down" value={stats?.takenDownEvents} icon={EyeOff} />
        <StatCard loading={loading} label="Registrations" value={stats?.registrations} icon={Ticket} hint="Confirmed" />
        <StatCard loading={loading} label="Checked in" value={stats?.checkedIn} icon={UserCheck} />
      </div>
    </>
  );
}
