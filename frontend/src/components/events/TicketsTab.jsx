import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ErrorState from "@/components/common/ErrorState";
import FormField from "@/components/common/FormField";
import useFetch from "@/hooks/useFetch";
import { getTickets, saveTickets } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "@/utils/format";
import { uid } from "@/utils/uid";

const toEditableTickets = (tickets) =>
  tickets.map((ticket) => ({
    key: uid(),
    _id: ticket._id,
    name: ticket.name,
    description: ticket.description || "",
    quantity: String(ticket.quantity),
    sold: ticket.sold || 0,
    isActive: ticket.isActive !== false,
  }));

const toEditableSettings = (settings = {}) => ({
  isOpen: settings.isOpen !== false,
  startDate: toDateTimeLocalValue(settings.startDate),
  endDate: toDateTimeLocalValue(settings.endDate),
  maxRegistrations: settings.maxRegistrations ? String(settings.maxRegistrations) : "",
});

export default function TicketsTab({ eventId, registrationsCount = 0, locked, onSaved }) {
  const { data, loading, error, reload } = useFetch(() => getTickets(eventId), [eventId]);
  const [tickets, setTickets] = useState(null);
  const [settings, setSettings] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState([]);

  useEffect(() => {
    if (data) {
      setTickets(toEditableTickets(data.tickets));
      setSettings(toEditableSettings(data.registrationSettings));
      setDirty(false);
    }
  }, [data]);

  if (loading || (!tickets && !error)) return <Skeleton className="h-96 rounded-2xl" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const changeTickets = (updater) => {
    setTickets(updater);
    setDirty(true);
  };
  const changeSettings = (patch) => {
    setSettings((current) => ({ ...current, ...patch }));
    setDirty(true);
  };
  const updateTicket = (key, patch) => changeTickets((list) => list.map((ticket) => (ticket.key === key ? { ...ticket, ...patch } : ticket)));
  const addTicket = () =>
    changeTickets((list) => [...list, { key: uid(), name: "", description: "", quantity: "50", sold: 0, isActive: true }]);

  // Same checks as the backend, so people see problems before saving.
  const validate = () => {
    const found = [];
    if (tickets.length === 0) found.push("Add at least one ticket category.");
    if (tickets.length > 20) found.push("A maximum of 20 ticket categories is allowed.");

    const names = new Set();
    tickets.forEach((ticket, index) => {
      const label = ticket.name.trim() || `Ticket ${index + 1}`;
      if (!ticket.name.trim()) found.push(`Ticket ${index + 1} needs a name.`);
      const key = ticket.name.trim().toLowerCase();
      if (key && names.has(key)) found.push("Ticket names must be unique.");
      names.add(key);

      const quantity = Number(ticket.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) found.push(`${label}: quantity must be a whole number of 1 or more.`);
      else if (quantity < ticket.sold) found.push(`${label}: quantity cannot be lower than the ${ticket.sold} tickets already sold.`);
      if (ticket.description.length > 500) found.push(`${label}: description must be 500 characters or fewer.`);
    });

    if (settings.maxRegistrations !== "") {
      const max = Number(settings.maxRegistrations);
      if (!Number.isInteger(max) || max < 1) found.push("Maximum registrations must be a whole number of 1 or more.");
      else if (max < registrationsCount) found.push(`Maximum registrations cannot be lower than the ${registrationsCount} registrations already received.`);
    }
    if (settings.startDate && settings.endDate && new Date(settings.startDate) >= new Date(settings.endDate)) {
      found.push("Registration end must be after its start.");
    }
    return found;
  };

  const handleSave = async () => {
    const found = validate();
    setProblems(found);
    if (found.length > 0) {
      toast.error("Please fix the problems listed above.");
      return;
    }

    const body = {
      tickets: tickets.map((ticket) => ({
        ...(ticket._id ? { _id: ticket._id } : {}),
        name: ticket.name.trim(),
        description: ticket.description.trim(),
        price: 0, // Showtime supports free tickets only
        quantity: Number(ticket.quantity),
        isActive: ticket.isActive,
      })),
      registrationSettings: {
        isOpen: settings.isOpen,
        ...(settings.startDate ? { startDate: fromDateTimeLocalValue(settings.startDate) } : {}),
        ...(settings.endDate ? { endDate: fromDateTimeLocalValue(settings.endDate) } : {}),
        maxRegistrations: settings.maxRegistrations === "" ? null : Number(settings.maxRegistrations),
      },
    };

    setSaving(true);
    try {
      const result = await saveTickets(eventId, body);
      toast.success(result.message || "Ticket settings saved.");
      setProblems([]);
      await reload(); // reload tickets so new ones get their real ids and "sold" counts
      onSaved?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save ticket settings."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">All tickets are free. Set how many spots each category has and when registration is open.</p>
        <Button onClick={handleSave} disabled={saving || locked || !dirty}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />} Save tickets
        </Button>
      </div>

      {problems.length > 0 && (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <ul className="grid gap-1">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset disabled={locked || saving} className="grid min-w-0 gap-5">
        <div className="grid gap-4">
          {tickets.map((ticket, index) => (
            <Card key={ticket.key}>
              <CardHeader className="flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CardTitle>{ticket.name || `Ticket ${index + 1}`}</CardTitle>
                  <Badge variant="secondary">Free</Badge>
                  {ticket._id && (
                    <Badge variant="outline">
                      {ticket.sold} sold · {Math.max(0, Number(ticket.quantity) - ticket.sold)} left
                    </Badge>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive"
                  disabled={ticket.sold > 0}
                  title={ticket.sold > 0 ? "This category already has registrations, so it cannot be removed. Deactivate it instead." : "Remove ticket category"}
                  onClick={() => changeTickets((list) => list.filter((item) => item.key !== ticket.key))}
                  aria-label={`Remove ${ticket.name || "ticket"}`}
                >
                  <Trash2 />
                </Button>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
                  <FormField label="Name" required>
                    <Input value={ticket.name} placeholder="General Admission" onChange={(event) => updateTicket(ticket.key, { name: event.target.value })} />
                  </FormField>
                  <FormField label="Quantity" required hint={ticket.sold > 0 ? `Minimum ${ticket.sold}` : undefined}>
                    <Input type="number" min={Math.max(1, ticket.sold)} step={1} value={ticket.quantity} onChange={(event) => updateTicket(ticket.key, { quantity: event.target.value })} />
                  </FormField>
                </div>
                <FormField label="Description">
                  <Textarea rows={2} className="min-h-16" value={ticket.description} placeholder="Free entry" onChange={(event) => updateTicket(ticket.key, { description: event.target.value })} />
                </FormField>
                <label className="flex w-fit items-center gap-3 text-sm font-medium">
                  <Switch checked={ticket.isActive} onCheckedChange={(checked) => updateTicket(ticket.key, { isActive: checked })} />
                  Active
                  <span className="font-normal text-muted-foreground">{ticket.isActive ? "Visible to attendees" : "Hidden from attendees"}</span>
                </label>
              </CardContent>
            </Card>
          ))}

          <Button type="button" variant="outline" className="w-fit" onClick={addTicket} disabled={tickets.length >= 20}>
            <Plus /> Add ticket category
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Registration settings</CardTitle>
            <CardDescription>Control when people can register and how many in total.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <label className="flex w-fit items-center gap-3 text-sm font-medium">
              <Switch checked={settings.isOpen} onCheckedChange={(checked) => changeSettings({ isOpen: checked })} />
              Registration is open
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Opens on" htmlFor="reg-start" hint="Optional">
                <Input id="reg-start" type="datetime-local" value={settings.startDate} onChange={(event) => changeSettings({ startDate: event.target.value })} />
              </FormField>
              <FormField label="Closes on" htmlFor="reg-end" hint="Optional">
                <Input id="reg-end" type="datetime-local" value={settings.endDate} onChange={(event) => changeSettings({ endDate: event.target.value })} />
              </FormField>
              <FormField label="Maximum registrations" htmlFor="reg-max" hint={registrationsCount ? `${registrationsCount} received so far. Leave empty for no limit.` : "Leave empty for no limit."}>
                <Input id="reg-max" type="number" min={1} step={1} value={settings.maxRegistrations} onChange={(event) => changeSettings({ maxRegistrations: event.target.value })} />
              </FormField>
            </div>
          </CardContent>
        </Card>
      </fieldset>
    </div>
  );
}
