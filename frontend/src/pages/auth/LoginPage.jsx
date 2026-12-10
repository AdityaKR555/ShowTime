import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/common/FormField";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  // Set when the backend says the email still needs to be verified.
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const onSubmit = async (values) => {
    setServerError("");
    setUnverifiedEmail("");
    try {
      await login(values.email, values.password);
      toast.success("Welcome back.");
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (error) {
      if (error.response?.status === 403 && error.response.data?.requiresEmailVerification) {
        setUnverifiedEmail(values.email.trim().toLowerCase());
      }
      setServerError(getErrorMessage(error, "Unable to log in."));
    }
  };

  const goToVerification = () => {
    sessionStorage.setItem("showtime_pending_email", unverifiedEmail);
    navigate("/verify-email", { state: { email: unverifiedEmail } });
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold">Log in</h2>
      <p className="mt-1 text-sm text-muted-foreground">Welcome back. Enter your organization details.</p>

      {serverError && (
        <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm">
          <div className="flex gap-2">
            {unverifiedEmail && <MailWarning className="mt-0.5 size-4 shrink-0 text-destructive" />}
            <div>
              <p className="font-medium text-destructive">{serverError}</p>
              {unverifiedEmail && (
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={goToVerification}>
                  Continue to email verification
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-4" noValidate>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="organizer@example.com" aria-invalid={!!errors.email} {...register("email")} />
        </FormField>

        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="pr-10"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </FormField>

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1">
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? "Logging in..." : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Showtime?{" "}
        <Link to="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
