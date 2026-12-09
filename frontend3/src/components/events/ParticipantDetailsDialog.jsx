import { useState } from "react";
import { toast } from "sonner";
import { Ban, Loader2, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import StatusBadge from "@/components/common/StatusBadge";
import { cancelRegistration, checkInRegistration } from "@/services/registrationService";
import { getErrorMessage } from "@/services/api";
import { formatDate, formatDateTime } from "@/utils/format";

function formatAnswer(value) {
  if (Array.isArray(value)) return value.join(", ");
  if (value === undefined || value === null || value === "") return "-";
  return String(value);
}

export default function ParticipantDetailsDialog({ registration, onClose, onChanged }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!registration) return null;

  const canChange = registration.status === "confirmed" && !registration.checkedIn;

  // Show answers with their original labels (saved with the registration as formSnapshot).
  const answers = registration.answers || {};
  const snapshot = Array.isArray(registration.formSnapshot) ? registration.formSnapshot : [];
  const answerRows = snapshot.length
    ? snapshot.map((field) => ({ label: field.label, value: answers[field.name] }))
    : Object.entries(answers).map(([name, value]) => ({ label: name, value }));

  const rows = [
    ["Registration code", registration.registrationCode],
    ["Event", registration.event?.name],
    ["Event date", formatDate(registration.event?.date)],
    ["Ticket", registration.ticketName],
    ["Registered on", formatDateTime(registration.createdAt)],
    ["Checked in at", registration.checkedIn ? formatDateTime(registration.checkedInAt) : "Not checked in"],
  ];

  const handleCheckIn = async () => {
    setBusy(true);
    try {
      const data = await checkInRegistration(registration.registrationCode);
      toast.success(data.message || "Attendee checked in.");
      onChanged?.();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    try {
      const data = await cancelRegistration(registration._id);
      toast.success(data.message || "Registration cancelled.");
      setConfirmCancel(false);
      onChanged?.();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setConfirmCancel(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{registration.attendeeName}</DialogTitle>
            <DialogDescription className="break-all">
              {registration.attendeeEmail}
              {registration.attendeePhone && ` · ${registration.attendeePhone}`}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-2">
            <StatusBadge status={registration.status} />
            <Badge variant={registration.checkedIn ? "success" : "secondary"}>{registration.checkedIn ? "Checked in" : "Not checked in"}</Badge>
          </div>

          <dl className="divide-y rounded-xl border bg-card/40">
            {rows.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-sm font-medium break-words sm:text-right">{value || "-"}</dd>
              </div>
            ))}
          </dl>

          {answerRows.length > 0 && (
            <div>
              <h4 className="mb-2 font-display text-sm font-semibold">Form answers</h4>
              <dl className="divide-y rounded-xl border bg-card/40">
                {answerRows.map((row, index) => (
                  <div key={`${row.label}-${index}`} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                    <dt className="text-sm text-muted-foreground">{row.label}</dt>
                    <dd className="text-sm font-medium break-words sm:text-right">{formatAnswer(row.value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {canChange && (
            <DialogFooter>
              <Button variant="outline" className="text-destructive" onClick={() => setConfirmCancel(true)} disabled={busy}>
                <Ban /> Cancel registration
              </Button>
              <Button onClick={handleCheckIn} disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <UserCheck />} Check in
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel this registration?"
        description={`${registration.attendeeName} will lose their spot and the ticket becomes available again. This cannot be undone.`}
        confirmLabel="Cancel registration"
        destructive
        loading={busy}
        onConfirm={handleCancel}
      />
    </>
  );
}
