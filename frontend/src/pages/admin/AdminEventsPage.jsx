import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Loader2, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import StatusBadge from "@/components/common/StatusBadge";
import useDebounce from "@/hooks/useDebounce";
import useFetch from "@/hooks/useFetch";
import { getAdminEvents, setEventTakedown } from "@/services/adminService";
import { getErrorMessage } from "@/services/api";
import { formatDate } from "@/utils/format";

export default function AdminEventsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const debounced = useDebounce(search, 400);

  const { data, loading, error, reload } = useFetch(
    () => getAdminEvents({ page, limit: 15, ...(debounced.trim() ? { search: debounced.trim() } : {}), ...(status !== "all" ? { status } : {}) }),
    [page, debounced, status]
  );
  const events = data?.events || [];

  const openDialog = (event) => {
    setTarget(event);
    setReason("");
  };

  const confirm = async () => {
    setSaving(true);
    try {
      // A taken-down event is restored; otherwise it is taken down with the reason.
      const result = await setEventTakedown(target.id, !target.takenDown, reason.trim());
      toast.success(result.message);
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update the event."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Events" description="Taking an event down hides its public page and stops new registrations." />
      <Card className="gap-0 p-0">
        <div className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by event name" className="pl-9" aria-label="Search events" />
          </div>
          <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
            <SelectTrigger className="sm:w-44" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any status</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="border-t">
          {loading && <div className="grid gap-2 p-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12" />)}</div>}
          {!loading && error && <div className="p-4"><ErrorState message={error} onRetry={reload} /></div>}
          {!loading && !error && events.length === 0 && <div className="p-4"><EmptyState title="No events found" description="Try a different search or filter." /></div>}
          {!loading && !error && events.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Event</TableHead>
                  <TableHead className="hidden md:table-cell">Organization</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Regs</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id} data-testid="admin-event-row">
                    <TableCell>
                      <p className="font-medium">{event.name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(event.date)}</p>
                      {event.takenDown && event.takedownReason && <p className="mt-0.5 text-xs text-destructive">Reason: {event.takedownReason}</p>}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{event.organization?.name || "-"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={event.status} />
                        {event.takenDown && <Badge variant="destructive">Taken down</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{event.registrationsCount}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {event.status === "published" && !event.takenDown && (
                          <Button asChild variant="ghost" size="icon-sm" aria-label={`Open ${event.name}`}>
                            <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer"><ExternalLink /></a>
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => openDialog(event)}>
                          {event.takenDown ? "Restore" : "Take down"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        {!loading && !error && events.length > 0 && <Pagination pagination={data.pagination} onPage={setPage} noun="events" />}
      </Card>

      <Dialog open={Boolean(target)} onOpenChange={(open) => !open && !saving && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{target?.takenDown ? `Restore ${target?.name}?` : `Take down ${target?.name}?`}</DialogTitle>
            <DialogDescription>
              {target?.takenDown ? "The public page will work again." : "The public page will return \"not found\" and registrations will stop. The organizer cannot publish it again."}
            </DialogDescription>
          </DialogHeader>
          {!target?.takenDown && (
            <Textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} rows={3} placeholder="Reason (optional, up to 300 characters)" aria-label="Reason for takedown" />
          )}
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setTarget(null)}>Cancel</Button>
            <Button variant={target?.takenDown ? "default" : "destructive"} disabled={saving} onClick={confirm}>
              {saving && <Loader2 className="animate-spin" />}
              {target?.takenDown ? "Restore event" : "Take down"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
