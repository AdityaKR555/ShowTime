import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/common/FormField";
import OtpInput from "@/components/common/OtpInput";
import { useAuth } from "@/context/AuthContext";
import useCountdown from "@/hooks/useCountdown";
import { getErrorMessage } from "@/services/api";

const RESEND_SECONDS = 60;
const SENT_KEY = "showtime_otp_sent";

// Remember when the last code was sent so a page refresh does not restart the 60 second timer.
function rememberSent(email) {
  sessionStorage.setItem(SENT_KEY, JSON.stringify({ email, at: Date.now() }));
}
function secondsUntilResend(email) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SENT_KEY));
    if (!saved || saved.email !== email) return 0;
    return Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - saved.at) / 1000));
  } catch {
    return 0;
  }
}
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function VerifyEmailPage() {
  const { verifyOtp, resendOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // The email comes from signup/login (router state) or from sessionStorage after a refresh.
  const [email, setEmail] = useState(
    () => location.state?.email || sessionStorage.getItem("showtime_pending_email") || ""
  );
  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState("");

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  // The backend already sent an OTP at signup, so the resend timer may already be running.
  const [secondsLeft, setSecondsLeft] = useCountdown(() => secondsUntilResend(email));

  const confirmEmail = (event) => {
    event.preventDefault();
    const value = emailInput.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(value)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    sessionStorage.setItem("showtime_pending_email", value);
    setEmail(value);
    setSecondsLeft(secondsUntilResend(value));
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError("");
    setVerifying(true);
    try {
      await verifyOtp(email, otp);
      sessionStorage.removeItem("showtime_pending_email");
      toast.success("Email verified. Welcome to Showtime.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to verify the code."));
      setOtp("");
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setResending(true);
    try {
      const data = await resendOtp(email);
      toast.success(data.message || "A new code has been sent.");
      setOtp("");
      rememberSent(email);
      setSecondsLeft(RESEND_SECONDS);
    } catch (err) {
      const message = getErrorMessage(err, "Unable to resend the code.");
      setError(message);
      // If the backend says "wait 23 seconds", sync our timer with it.
      const wait = message.match(/wait (\d+) seconds/i);
      if (wait) {
        setSecondsLeft(Number(wait[1]));
        // Keep a page refresh in sync with the backend's remaining wait time.
        sessionStorage.setItem(SENT_KEY, JSON.stringify({ email, at: Date.now() - (RESEND_SECONDS - Number(wait[1])) * 1000 }));
      }
    } finally {
      setResending(false);
    }
  };

  // No email known yet (for example the page was opened directly): ask for it.
  if (!email) {
    return (
      <div>
        <h2 className="text-2xl font-semibold">Verify your email</h2>
        <p className="mt-1 text-sm text-muted-foreground">Enter the email you used to sign up and we will continue from there.</p>
        <form onSubmit={confirmEmail} className="mt-6 grid gap-4" noValidate>
          <FormField label="Email" htmlFor="verify-email-input" error={emailError}>
            <Input
              id="verify-email-input"
              type="email"
              placeholder="you@company.com"
              value={emailInput}
              onChange={(event) => setEmailInput(event.target.value)}
              aria-invalid={!!emailError}
            />
          </FormField>
          <Button type="submit" size="lg">Continue</Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/login" className="font-medium text-primary hover:underline">Back to login</Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-primary/12 text-primary">
        <MailCheck className="size-6" />
      </span>
      <h2 className="text-2xl font-semibold">Check your email</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        We sent a 6-digit code to <span className="font-medium break-all text-foreground">{email}</span>. It expires in 10 minutes.
      </p>

      <form onSubmit={handleVerify} className="mt-6 grid gap-4" noValidate>
        <OtpInput value={otp} onChange={setOtp} disabled={verifying} hasError={!!error} />

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={verifying || otp.length !== 6}>
          {verifying && <Loader2 className="animate-spin" />}
          {verifying ? "Verifying..." : "Verify and continue"}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">Did not get the code?</span>
        <Button type="button" variant="ghost" size="sm" disabled={secondsLeft > 0 || resending} onClick={handleResend}>
          {resending && <Loader2 className="animate-spin" />}
          {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend code"}
        </Button>
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
        <Link to="/signup" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Use a different email
        </Link>
        <Link to="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </div>
    </div>
  );
}
