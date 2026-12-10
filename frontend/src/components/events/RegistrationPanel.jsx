import { useState } from "react";
import { Check, Loader2, Lock, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import DynamicField, { buildAnswersPayload, getEmptyAnswers, validateAnswers } from "@/components/events/DynamicField";
import { registerForEvent } from "@/services/eventService";
import { getErrorList, getErrorMessage } from "@/services/api";
import { cn } from "@/lib/utils";

/*
  The registration box on the public event page.
  The form is drawn from event.registrationFields, so nothing is hardcoded.
*/
export default function RegistrationPanel({ event, registrationOpen, onRegistered }) {
  const tickets = event.ticketCategories || [];
  const fields = [...(event.registrationFields || [])].sort((a, b) => a.order - b.order);

  const firstAvailable = tickets.find((ticket) => ticket.remaining > 0);
  const [ticketId, setTicketId] = useState(firstAvailable?.id || "");
  const [answers, setAnswers] = useState(() => getEmptyAnswers(fields));
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [details, setDetails] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const setAnswer = (name, value) => {
    setAnswers((current) => ({ ...current, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    if (submitting) return; // prevents double submissions

    setFormError("");
    setDetails([]);

    if (!ticketId) {
      setFormError("Please choose a ticket.");
      return;
    }
    const errors = validateAnswers(fields, answers);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await registerForEvent(event.slug, {
        ticketCategoryId: ticketId,
        answers: buildAnswersPayload(fields, answers),
      });
      onRegistered(data.registration);
    } catch (error) {
      setFormError(getErrorMessage(error, "Registration could not be completed."));
      setDetails(getErrorList(error));
    } finally {
      setSubmitting(false);
    }
  };

  // Registration closed / sold out: show a clear message instead of the form.
  if (!registrationOpen) {
    const soldOut = tickets.length > 0 && tickets.every((ticket) => ticket.remaining <= 0);
    return (
      <div className="rounded-2xl border bg-card/60 p-6 text-center">
        <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-foreground/[0.07]">
          <Lock className="size-5" />
        </span>
        <h2 className="text-lg font-semibold">{soldOut ? "Sold out" : "Registration is closed"}</h2>
        <p className="mt-1 text-sm opacity-70">
          {soldOut ? "All tickets for this event have been taken." : "This event is not accepting registrations right now."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5 rounded-2xl border bg-card/70 p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-xl font-semibold">Register</h2>
        <p className="mt-0.5 text-sm opacity-70">Free registration. Choose a ticket and fill in your details.</p>
      </div>

      {/* Ticket choice */}
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">
          Ticket<span className="text-destructive">*</span>
        </legend>
        {tickets.map((ticket) => {
          const soldOut = ticket.remaining <= 0;
          const selected = ticketId === ticket.id;
          return (
            <label
              key={ticket.id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                selected ? "border-primary bg-primary/10" : "hover:bg-foreground/[0.04]",
                soldOut && "cursor-not-allowed opacity-50"
              )}
            >
              <input
                type="radio"
                name="ticket"
                value={ticket.id}
                checked={selected}
                disabled={soldOut}
                onChange={() => setTicketId(ticket.id)}
                className="sr-only"
              />
              <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border", selected ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                {selected && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{ticket.name}</span>
                  <span className="shrink-0 text-xs font-semibold text-primary">Free</span>
                </span>
                {ticket.description && <span className="block text-sm opacity-70">{ticket.description}</span>}
                <span className="mt-0.5 block text-xs opacity-60">{soldOut ? "Sold out" : `${ticket.remaining} left`}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {/* Dynamic form */}
      {fields.map((field) => (
        <DynamicField key={field.name} field={field} value={answers[field.name]} onChange={(value) => setAnswer(field.name, value)} error={fieldErrors[field.name]} disabled={submitting} eventSlug={event.slug} />
      ))}

      {formError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div>
            <p className="font-medium text-destructive">{formError}</p>
            {details.length > 0 && (
              <ul className="mt-1 list-disc pl-4 text-xs">
                {details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <Button type="submit" size="lg" disabled={submitting}>
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? "Registering..." : "Complete registration"}
      </Button>
    </form>
  );
}
