import { useState } from "react";
import { toast } from "sonner";
import { CircleAlert, CircleCheck, Loader2, ScanLine, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { checkInRegistration, getRegistrationByCode } from "@/services/registrationService";
import { getErrorMessage } from "@/services/api";
import { formatDateTime } from "@/utils/format";

// Manual check-in: type or scan the registration code (a USB scanner types it like a keyboard).
export default function CheckInCard({ onCheckedIn, onLookup }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(null); // "checkin" | "lookup" | null
  const [result, setResult] = useState(null); // { ok, message, attendee }

  const cleanCode = code.trim().toUpperCase();

  const handleCheckIn = async (event) => {
    event.preventDefault();
    if (!cleanCode) {
      setResult({ ok: false, message: "Enter a registration code first." });
      return;
    }
    setBusy("checkin");
    setResult(null);
    try {
      const data = await checkInRegistration(cleanCode);
      setResult({ ok: true, message: data.message, attendee: data.attendee });
      toast.success(`${data.attendee.name} checked in.`);
      setCode("");
      onCheckedIn?.();
    } catch (error) {
      setResult({ ok: false, message: getErrorMessage(error, "Check-in failed.") });
    } finally {
      setBusy(null);
    }
  };

  const handleLookup = async () => {
    if (!cleanCode) {
      setResult({ ok: false, message: "Enter a registration code first." });
      return;
    }
    setBusy("lookup");
    setResult(null);
    try {
      const data = await getRegistrationByCode(cleanCode);
      onLookup?.(data.registration);
    } catch (error) {
      setResult({ ok: false, message: getErrorMessage(error, "Registration not found.") });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ScanLine className="size-4 text-primary" /> Check-in
        </CardTitle>
        <CardDescription>Enter the code from the attendee's confirmation, for example SHOW-1A2B3C4D5E.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleCheckIn} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="SHOW-XXXXXXXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            aria-label="Registration code"
            className="font-mono uppercase sm:max-w-sm"
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy !== null}>
              {busy === "checkin" && <Loader2 className="animate-spin" />}
              Check in
            </Button>
            <Button type="button" variant="outline" disabled={busy !== null} onClick={handleLookup}>
              {busy === "lookup" ? <Loader2 className="animate-spin" /> : <Search />}
              Look up
            </Button>
          </div>
        </form>

        {result && (
          <div
            role={result.ok ? "status" : "alert"}
            className={`mt-4 flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
              result.ok ? "border-success/40 bg-success/10" : "border-destructive/30 bg-destructive/10"
            }`}
          >
            {result.ok ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" /> : <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />}
            <div>
              <p className="font-medium">{result.message}</p>
              {result.attendee && (
                <p className="mt-0.5 text-muted-foreground">
                  {result.attendee.name} · {result.attendee.ticket} · {formatDateTime(result.attendee.checkedInAt)}
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
