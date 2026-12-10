import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { BadgeCheck, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import FormField from "@/components/common/FormField";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/services/api";

const schema = z.object({
  name: z.string().trim().min(1, "Organization name is required.").max(100, "Name is too long."),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .max(25, "Phone number is too long.")
    .regex(/^\+?[0-9\s()-]{7,25}$/, "Enter a valid phone number."),
  description: z.string().trim().max(1000, "Description must be under 1000 characters."),
  logo: z
    .string()
    .trim()
    .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), "Enter a full image link starting with http:// or https://."),
});

// Edit the organization profile (PUT /auth/profile). The email cannot be changed.
export default function ProfileCard() {
  const { organization, updateProfile } = useAuth();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization?.name || "",
      phone: organization?.phone || "",
      description: organization?.description || "",
      logo: organization?.logo || "",
    },
  });

  const logoPreview = watch("logo");

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const data = await updateProfile(values);
      reset({
        name: data.organization.name,
        phone: data.organization.phone,
        description: data.organization.description || "",
        logo: data.organization.logo || "",
      });
      toast.success("Profile updated.");
    } catch (error) {
      setServerError(getErrorMessage(error, "Unable to update your profile."));
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Organization profile</CardTitle>
          {organization?.emailVerified && (
            <Badge variant="success">
              <BadgeCheck /> Email verified
            </Badge>
          )}
        </div>
        <CardDescription>Shown to your team. Your email is used to sign in and cannot be changed here.</CardDescription>
      </CardHeader>
      <CardContent>
        {serverError && (
          <p role="alert" className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive">
            {serverError}
          </p>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <FormField label="Email" htmlFor="profile-email">
            <Input id="profile-email" value={organization?.email || ""} disabled readOnly />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Organization name" htmlFor="profile-name" error={errors.name?.message}>
              <Input id="profile-name" aria-invalid={!!errors.name} {...register("name")} />
            </FormField>
            <FormField label="Phone" htmlFor="profile-phone" error={errors.phone?.message}>
              <Input id="profile-phone" type="tel" aria-invalid={!!errors.phone} {...register("phone")} />
            </FormField>
          </div>
          <FormField label="About" htmlFor="profile-description" error={errors.description?.message}>
            <Textarea id="profile-description" rows={3} aria-invalid={!!errors.description} {...register("description")} />
          </FormField>
          <FormField label="Logo link" htmlFor="profile-logo" error={errors.logo?.message} hint="Link to an image. Leave empty to remove the logo.">
            <div className="flex items-center gap-3">
              {logoPreview && /^https?:\/\//i.test(logoPreview) && (
                <img src={logoPreview} alt="Logo preview" className="size-10 shrink-0 rounded-lg border object-cover" onError={(event) => (event.currentTarget.style.display = "none")} />
              )}
              <Input id="profile-logo" type="url" placeholder="https://example.com/logo.png" aria-invalid={!!errors.logo} {...register("logo")} />
            </div>
          </FormField>
          <div>
            <Button type="submit" disabled={isSubmitting || !isDirty}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
