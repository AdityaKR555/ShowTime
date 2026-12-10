import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import FormField from "@/components/common/FormField";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { ADMIN_TOKEN_KEY, adminLogin } from "@/services/adminService";
import { getErrorMessage } from "@/services/api";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (localStorage.getItem(ADMIN_TOKEN_KEY)) return <Navigate to="/admin" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter the admin email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await adminLogin({ email: email.trim(), password });
      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to log in."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col px-4">
      <div className="flex items-center justify-between py-5">
        <Logo />
        <ThemeToggle />
      </div>
      <div className="flex flex-1 items-center justify-center pb-16">
        <Card className="glass-strong w-full max-w-sm gap-0 p-7">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <ShieldCheck className="size-5" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold">Admin sign in</h1>
          <p className="mt-1 text-sm text-muted-foreground">Platform administration for Showtime.</p>
          {error && (
            <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4">
            <FormField label="Email" htmlFor="admin-email">
              <Input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
            </FormField>
            <FormField label="Password" htmlFor="admin-password">
              <Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </FormField>
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" />}
              {submitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
