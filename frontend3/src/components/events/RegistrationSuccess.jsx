import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, CircleCheck, Clock, Copy, Download, Globe, MailCheck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, formatTime } from "@/utils/format";

// Shown after the backend confirms the registration. Everything here comes from the API response.
export default function RegistrationSuccess({ registration, event }) {
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(registration.registrationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Please note the code down.");
    }
  };

  return (
    <div className="grid gap-5 rounded-2xl border bg-card/70 p-5 text-center shadow-sm sm:p-6" role="status">
      <div>
        <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-success/15 text-success">
          <CircleCheck className="size-7" />
        </span>
        <h2 className="text-xl font-semibold">You are registered</h2>
        <p className="mt-1 text-sm opacity-70">
          {registration.attendeeName}, your spot is confirmed. Show the QR code or your registration code at check-in.
        </p>
      </div>

      <div className="mx-auto w-full max-w-[220px] rounded-2xl bg-white p-3 shadow-sm">
        <img src={registration.qrCode} alt={`QR code for registration ${registration.registrationCode}`} className="size-full" />
      </div>

      <div>
        <p className="text-xs font-medium tracking-wide uppercase opacity-60">Registration code</p>
        <p className="mt-1 font-mono text-xl font-bold tracking-wider break-all">{registration.registrationCode}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copyCode}>
            <Copy /> {copied ? "Copied" : "Copy code"}
          </Button>
          <Button asChild size="sm">
            <a href={registration.qrCode} download={`${registration.registrationCode}.png`}>
              <Download /> Save QR code
            </a>
          </Button>
        </div>
      </div>

      <dl className="grid gap-2 rounded-xl border p-4 text-left text-sm">
        <div className="font-semibold">{registration.eventName}</div>
        <div className="flex items-center gap-2 opacity-80">
          <CalendarDays className="size-4 shrink-0" /> {formatDate(registration.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
        </div>
        <div className="flex items-center gap-2 opacity-80">
          <Clock className="size-4 shrink-0" /> {formatTime(event.startTime)} - {formatTime(event.endTime)}
        </div>
        <div className="flex items-center gap-2 opacity-80">
          {event.mode === "online" ? <Globe className="size-4 shrink-0" /> : <MapPin className="size-4 shrink-0" />}
          {event.mode === "online" ? (
            event.meetingLink ? (
              <a href={event.meetingLink} target="_blank" rel="noreferrer" className="break-all underline">
                {event.meetingLink}
              </a>
            ) : (
              "Online event"
            )
          ) : (
            event.venue
          )}
        </div>
        <div className="mt-1 opacity-80">Ticket: {registration.ticketName}</div>
      </dl>

      <p className="flex items-center justify-center gap-2 text-xs opacity-70">
        <MailCheck className="size-4" />
        {registration.emailSent
          ? `A confirmation was emailed to ${registration.attendeeEmail}.`
          : "No confirmation email was sent. Please save your code and QR now."}
      </p>
    </div>
  );
}
