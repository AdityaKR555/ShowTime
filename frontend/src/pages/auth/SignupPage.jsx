import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import FormField from "@/components/common/FormField";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";

// These rules match the backend signup validation.
const schema = z
  .object({
    name: z.string().trim().min(1, "Organization name is required.").max(100, "Name is too long."),
    email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .min(1, "Phone number is required.")
      .max(25, "Phone number is too long.")
      .regex(/^\+?[0-9\s()-]{7,25}$/, "Enter a valid phone number."),
    password: z.string().min(8, "Password must be at least 8 characters.").max(100, "Password is too long."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    description: z.string().trim().max(1000, "Description must be under 1000 characters.").optional(),
    logo: z
      .string()
      .trim()
      .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), "Enter a full image link starting with http:// or https://.")
      .optional(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "", description: "", logo: "" },
  });

  const goToVerification = (email, justSent) => {
    // Only the email is kept (never the password), so a page refresh does not lose it.
    sessionStorage.setItem("showtime_pending_email", email);
    // Remember when the OTP was sent so the resend timer survives a refresh.
    if (justSent) sessionStorage.setItem("showtime_otp_sent", JSON.stringify({ email, at: Date.now() }));
    navigate("/verify-email", { state: { email, justSent } });
  };

  const onSubmit = async (values) => {
    setServerError("");
    setPendingEmail("");
    try {
      const data = await signup({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
        description: values.description?.trim() || "",
        logo: values.logo?.trim() || "",
      });
      toast.success(data.message || "Verification code sent.");
      goToVerification(data.email || values.email.trim().toLowerCase(), true);
    } catch (error) {
      // The email exists but is not verified yet: offer to continue verification.
      if (error.response?.data?.requiresEmailVerification) {
        setPendingEmail(values.email.trim().toLowerCase());
      }
      setServerError(getErrorMessage(error, "Unable to create your account."));
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold">Create your account</h2>
      <p className="mt-1 text-sm text-muted-foreground">Set up your organization to start hosting events.</p>

      {serverError && (
        <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm">
          <p className="font-medium text-destructive">{serverError}</p>
          {pendingEmail && (
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => goToVerification(pendingEmail, false)}>
              Verify this email
            </Button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-4" noValidate>
        <FormField label="Organization name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="organization" placeholder="Tech Team" aria-invalid={!!errors.name} {...register("name")} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" placeholder="you@company.com" aria-invalid={!!errors.email} {...register("email")} />
          </FormField>
          <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="9876543210" aria-invalid={!!errors.phone} {...register("phone")} />
          </FormField>
        </div>

        <FormField label="About your organization (optional)" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={3} placeholder="What kind of events do you run?" aria-invalid={!!errors.description} {...register("description")} />
        </FormField>

        <FormField label="Logo link (optional)" htmlFor="logo" error={errors.logo?.message} hint="A link to your logo image. You can change it later in Settings.">
          <Input id="logo" type="url" placeholder="https://example.com/logo.png" aria-invalid={!!errors.logo} {...register("logo")} />
        </FormField>

        <FormField label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters.">
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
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

        <FormField label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
          <Input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
        </FormField>

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1">
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
