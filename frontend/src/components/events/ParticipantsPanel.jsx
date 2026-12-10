import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Download, Eye, Loader2, SearchX, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import StatusBadge from "@/components/common/StatusBadge";
import CheckInCard from "@/components/events/CheckInCard";
import ParticipantDetailsDialog from "@/components/events/ParticipantDetailsDialog";
import useDebounce from "@/hooks/useDebounce";
import useFetch from "@/hooks/useFetch";
import { getEvents } from "@/services/eventService";
import { exportParticipants, getParticipants } from "@/services/registrationService";
import { getErrorMessage } from "@/services/api";
import { formatDate, formatDateTime } from "@/utils/format";

const PAGE_SIZE = 20;

// A failed blob download hides the JSON error inside the blob, so read it back out.
async function getBlobErrorMessage(error) {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text()).message || "Unable to export participants.";
    } catch {
      return "Unable to export participants.";
    }
  }
  return getErrorMessage(error, "Unable to export participants.");
}

/*
  Check-in box + filters + participants table + details dialog.
  When `eventId` is given, only that event's participants are shown (event page tab).
  Without it, all of the organization's participants are shown (Participants page).
*/
export default function ParticipantsPanel({ eventId }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [status, setStatus] = useState("all");
  const [checkedIn, setCheckedIn] = useState("all");
  const [selected, setSelected] = useState(null);
  const [ticketFilter, setTicketFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [exporting, setExporting] = useState(false);

  const debouncedSearch = useDebounce(search, 400);
  const activeEventId = eventId || (eventFilter !== "all" ? eventFilter : "");

  // Event list for the filter dropdown (only needed on the all-events page).
  // The same list gives us the ticket categories of the chosen event for the ticket filter.
  const eventsRequest = useFetch(() => getEvents(), []);
  const eventOptions = eventsRequest.data?.events || [];
  const ticketOptions = eventOptions.find((event) => event._id === activeEventId)?.ticketCategories || [];
  const dateRangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const { data, loading, error, reload } = useFetch(
    () =>
      getParticipants({
        page,
        limit: PAGE_SIZE,
        ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
        ...(activeEventId ? { eventId: activeEventId } : {}),
        ...(status !== "all" ? { status } : {}),
        ...(checkedIn !== "all" ? { checkedIn } : {}),
        ...(ticketFilter !== "all" && activeEventId ? { ticketCategory: ticketFilter } : {}),
        ...(dateFrom && !dateRangeInvalid ? { dateFrom } : {}),
        ...(dateTo && !dateRangeInvalid ? { dateTo } : {}),
      }),
    [page, debouncedSearch, activeEventId, status, checkedIn, ticketFilter, dateFrom, dateTo, dateRangeInvalid]
  );

  const participants = data?.participants || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };
  const hasFilters = Boolean(debouncedSearch.trim() || activeEventId || status !== "all" || checkedIn !== "all" || ticketFilter !== "all" || dateFrom || dateTo);

  // Changing any filter goes back to page 1.
  const withReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      // The export uses the same event, status, ticket and date filters as the table (not search/check-in).
      const blob = await exportParticipants({
        ...(activeEventId ? { eventId: activeEventId } : {}),
        ...(status !== "all" ? { status } : {}),
        ...(ticketFilter !== "all" && activeEventId ? { ticketCategory: ticketFilter } : {}),
        ...(dateFrom && !dateRangeInvalid ? { dateFrom } : {}),
        ...(dateTo && !dateRangeInvalid ? { dateTo } : {}),
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "showtime-participants.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded.");
    } catch (err) {
      toast.error(await getBlobErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="grid gap-5">
      <CheckInCard onCheckedIn={reload} onLookup={setSelected} />

      <Card className="gap-0 p-0">
        {/* Filters */}
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => withReset(setSearch)(event.target.value)}
              placeholder="Search by name, email, phone or code"
              className="pl-9"
              aria-label="Search participants"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            {!eventId && (
              <Select value={eventFilter} onValueChange={(value) => { setTicketFilter("all"); withReset(setEventFilter)(value); }}>
                <SelectTrigger className="col-span-2 sm:w-48" aria-label="Filter by event">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All events</SelectItem>
                  {eventOptions.map((event) => (
                    <SelectItem key={event._id} value={event._id}>
                      {event.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={status} onValueChange={withReset(setStatus)}>
              <SelectTrigger className="sm:w-36" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any status</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={checkedIn} onValueChange={withReset(setCheckedIn)}>
              <SelectTrigger className="sm:w-40" aria-label="Filter by check-in">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any check-in</SelectItem>
                <SelectItem value="true">Checked in</SelectItem>
                <SelectItem value="false">Not checked in</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleExport} disabled={exporting} title="Exports everything matching the event, status, ticket and date filters">
              {exporting ? <Loader2 className="animate-spin" /> : <Download />}
              Export CSV
            </Button>
          </div>
        </div>

        {/* Ticket and registration date filters */}
        <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center">
          {activeEventId && ticketOptions.length > 0 && (
            <Select value={ticketFilter} onValueChange={withReset(setTicketFilter)}>
              <SelectTrigger className="sm:w-48" aria-label="Filter by ticket category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All ticket types</SelectItem>
                {ticketOptions.map((ticket) => (
                  <SelectItem key={ticket._id} value={ticket._id}>
                    {ticket.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Registered from
            <Input type="date" value={dateFrom} max={dateTo || undefined} onChange={(event) => withReset(setDateFrom)(event.target.value)} className="h-9 w-auto" aria-label="Registered from date" />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            to
            <Input type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => withReset(setDateTo)(event.target.value)} className="h-9 w-auto" aria-label="Registered to date" />
          </label>
          {(dateFrom || dateTo) && (
            <Button variant="ghost" size="sm" onClick={() => { setDateFrom(""); setDateTo(""); setPage(1); }}>
              Clear dates
            </Button>
          )}
          {dateRangeInvalid && <p role="alert" className="text-xs font-medium text-destructive">The start date must be before the end date.</p>}
        </div>

        <div className="border-t">
          {loading && (
            <div className="grid gap-2 p-4">
              {[1, 2, 3, 4, 5].map((item) => (
                <Skeleton key={item} className="h-12" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="p-4">
              <ErrorState message={error} onRetry={reload} />
            </div>
          )}

          {!loading && !error && participants.length === 0 && (
            <div className="p-4">
              {hasFilters ? (
                <EmptyState icon={SearchX} title="No matching participants" description="Try a different search or clear a filter." />
              ) : (
                <EmptyState icon={Users} title="No participants yet" description="Registrations will show up here as soon as people sign up." />
              )}
            </div>
          )}

          {!loading && !error && participants.length > 0 && (
            <>
              {/* Table for tablets and desktops */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Code</TableHead>
                      <TableHead>Attendee</TableHead>
                      <TableHead className="hidden xl:table-cell">Phone</TableHead>
                      {!eventId && <TableHead>Event</TableHead>}
                      <TableHead>Ticket</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Check-in</TableHead>
                      <TableHead className="hidden lg:table-cell">Registered</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants.map((item) => (
                      <TableRow key={item._id} className="cursor-pointer" onClick={() => setSelected(item)}>
                        <TableCell className="font-mono text-xs">{item.registrationCode}</TableCell>
                        <TableCell>
                          <p className="max-w-48 truncate font-medium">{item.attendeeName}</p>
                          <p className="max-w-48 truncate text-xs text-muted-foreground">{item.attendeeEmail}</p>
                        </TableCell>
                        <TableCell className="hidden xl:table-cell">{item.attendeePhone || "-"}</TableCell>
                        {!eventId && (
                          <TableCell>
                            <p className="max-w-44 truncate">{item.event?.name || "-"}</p>
                          </TableCell>
                        )}
                        <TableCell>{item.ticketName}</TableCell>
                        <TableCell>
                          <StatusBadge status={item.status} />
                        </TableCell>
                        <TableCell>
                          <Badge variant={item.checkedIn ? "success" : "secondary"}>{item.checkedIn ? "Checked in" : "Pending"}</Badge>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground lg:table-cell">{formatDateTime(item.createdAt)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon-sm" aria-label={`View ${item.attendeeName}`} onClick={() => setSelected(item)}>
                            <Eye />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Cards for phones */}
              <ul className="divide-y md:hidden">
                {participants.map((item) => (
                  <li key={item._id}>
                    <button type="button" onClick={() => setSelected(item)} className="grid w-full gap-2 p-4 text-left transition-colors hover:bg-foreground/[0.04]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{item.attendeeName}</p>
                          <p className="truncate text-xs text-muted-foreground">{item.attendeeEmail}</p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-mono">{item.registrationCode}</span>
                        <span>{item.ticketName}</span>
                        {!eventId && <span className="truncate">{item.event?.name}</span>}
                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                      <Badge variant={item.checkedIn ? "success" : "secondary"} className="w-fit">
                        {item.checkedIn ? "Checked in" : "Not checked in"}
                      </Badge>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Pagination */}
              <div className="flex flex-col items-center justify-between gap-3 border-t p-4 sm:flex-row">
                <p className="text-sm text-muted-foreground">
                  Showing {(pagination.page - 1) * pagination.limit + 1}-{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                    <ChevronLeft /> Previous
                  </Button>
                  <span className="px-2 text-sm text-muted-foreground">
                    Page {pagination.page} of {Math.max(1, pagination.pages)}
                  </span>
                  <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>
                    Next <ChevronRight />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>

      <ParticipantDetailsDialog registration={selected} onClose={() => setSelected(null)} onChanged={reload} />
    </div>
  );
}
