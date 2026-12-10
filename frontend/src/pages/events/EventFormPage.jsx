import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import FormField from "@/components/common/FormField";
import PageHeader from "@/components/common/PageHeader";
import ErrorState from "@/components/common/ErrorState";
import ImagesEditor, { isHttpUrl } from "@/components/events/ImagesEditor";
import ImageUploadButton from "@/components/common/ImageUploadButton";
import useFetch from "@/hooks/useFetch";
import { createEvent, getEvent, updateEvent } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";
import { toDateInputValue } from "@/utils/format";

const CATEGORIES = ["Technology", "Business", "Education", "Music", "Arts & Culture", "Sports", "Community", "Workshop", "Other"];

// These rules follow the backend event validation.
const schema = z
  .object({
    name: z.string().trim().min(1, "Event name is required.").max(150, "Name must be 150 characters or fewer."),
    description: z.string().trim().min(1, "Description is required.").max(5000, "Description is too long."),
    category: z.string().trim().min(1, "Category is required.").max(80, "Category is too long."),
    date: z.string().min(1, "Date is required."),
    startTime: z.string().min(1, "Start time is required."),
    endTime: z.string().min(1, "End time is required."),
    mode: z.enum(["offline", "online"]),
    venue: z.string().trim(),
    meetingLink: z.string().trim(),
    organizerName: z.string().trim(),
    contactEmail: z.string().trim(),
    contactPhone: z.string().trim(),
    banner: z.string().trim(),
    logo: z.string().trim(),
    images: z.array(z.string().trim()).max(8, "You can add up to 8 gallery images."),
    promoVideo: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.startTime && values.endTime && values.startTime >= values.endTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "End time must be after the start time." });
    }
    if (values.mode === "offline" && !values.venue) {
      ctx.addIssue({ code: "custom", path: ["venue"], message: "Venue is required for offline events." });
    }
    if (values.mode === "online") {
      if (!values.meetingLink) {
        ctx.addIssue({ code: "custom", path: ["meetingLink"], message: "Meeting link is required for online events." });
      } else if (!/^https?:\/\/\S+$/i.test(values.meetingLink)) {
        ctx.addIssue({ code: "custom", path: ["meetingLink"], message: "Enter a full link starting with http:// or https://." });
      }
    }
    if (values.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contactEmail)) {
      ctx.addIssue({ code: "custom", path: ["contactEmail"], message: "Enter a valid email address." });
    }
    if (values.banner && !/^https?:\/\/\S+$/i.test(values.banner)) {
      ctx.addIssue({ code: "custom", path: ["banner"], message: "Enter an image link starting with http(s)://." });
    }
    if (values.logo && !/^https?:\/\/\S+$/i.test(values.logo)) {
      ctx.addIssue({ code: "custom", path: ["logo"], message: "Enter an image link starting with http(s)://." });
    }
    if (values.images.some((url) => url && !isHttpUrl(url))) {
      ctx.addIssue({ code: "custom", path: ["images"], message: "Every gallery image must be a link starting with http(s)://." });
    }
    if (values.promoVideo && !isHttpUrl(values.promoVideo)) {
      ctx.addIssue({ code: "custom", path: ["promoVideo"], message: "Enter a video link starting with http(s)://." });
    }
  });

const EMPTY_VALUES = {
  name: "",
  description: "",
  category: "",
  date: "",
  startTime: "",
  endTime: "",
  mode: "offline",
  venue: "",
  meetingLink: "",
  organizerName: "",
  contactEmail: "",
  contactPhone: "",
  banner: "",
  logo: "",
  images: [],
  promoVideo: "",
};

// Creating an event happens in small steps. Each step lists the fields it validates.
const STEPS = [
  { id: "basics", title: "Basics", fields: ["name", "description", "category", "date", "startTime", "endTime"] },
  { id: "location", title: "Location", fields: ["mode", "venue", "meetingLink"] },
  { id: "contact", title: "Contact", fields: ["organizerName", "contactEmail", "contactPhone"] },
  { id: "media", title: "Media", fields: ["banner", "logo", "images", "promoVideo"] },
];

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  // Only fetch in edit mode.
  const { data, loading, error, reload } = useFetch(() => (isEdit ? getEvent(id) : Promise.resolve(null)), [id]);
  const event = data?.event;
  const cancelled = event?.status === "cancelled";

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    trigger,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: EMPTY_VALUES });

  const mode = watch("mode");
  const [step, setStep] = useState(0);
  const isLastStep = step === STEPS.length - 1;
  // Editing shows every section at once; creating walks through the steps.
  const showSection = (id) => isEdit || STEPS[step].id === id;

  // Fill the form with the saved event when editing.
  useEffect(() => {
    if (!event) return;
    reset({
      name: event.name || "",
      description: event.description || "",
      category: event.category || "",
      date: toDateInputValue(event.date),
      startTime: event.startTime || "",
      endTime: event.endTime || "",
      mode: event.mode || "offline",
      venue: event.venue || "",
      meetingLink: event.meetingLink || "",
      organizerName: event.organizerName || "",
      contactEmail: event.contactEmail || "",
      contactPhone: event.contactPhone || "",
      banner: event.banner || "",
      logo: event.logo || "",
      images: event.images || [],
      promoVideo: event.promoVideo || "",
    });
  }, [event, reset]);

  const onSubmit = async (values) => {
    // Only the fields the backend accepts are sent.
    const body = {
      name: values.name,
      description: values.description,
      category: values.category,
      date: values.date,
      startTime: values.startTime,
      endTime: values.endTime,
      mode: values.mode,
      venue: values.mode === "offline" ? values.venue : "",
      meetingLink: values.mode === "online" ? values.meetingLink : "",
      organizerName: values.organizerName,
      contactEmail: values.contactEmail,
      contactPhone: values.contactPhone,
      banner: values.banner,
      logo: values.logo,
      images: values.images.filter(Boolean),
      promoVideo: values.promoVideo,
    };

    try {
      if (isEdit) {
        await updateEvent(id, body);
        toast.success("Event updated.");
        navigate(`/events/${id}/manage`);
      } else {
        const result = await createEvent(body);
        toast.success("Event created. Now set up the page, form and tickets.");
        navigate(`/events/${result.event._id}/manage`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save the event."));
    }
  };

  const goNext = async () => {
    // Validate only this step's fields before moving on.
    const valid = await trigger(STEPS[step].fields);
    if (valid) setStep((current) => current + 1);
  };

  const handleFormSubmit = (event) => {
    // Pressing Enter on an early step moves to the next step instead of submitting.
    if (!isEdit && !isLastStep) {
      event.preventDefault();
      return goNext();
    }
    return handleSubmit(onSubmit)(event);
  };

  if (isEdit && loading) {
    return (
      <div className="grid gap-5">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }
  if (isEdit && error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title={isEdit ? "Edit event" : "Create event"}
        description={isEdit ? "Update the basic details of this event." : "Start with the basics. You can add the page, form and tickets next."}
      >
        <Button asChild variant="outline">
          <Link to={isEdit ? `/events/${id}/manage` : "/events"}>
            <ArrowLeft /> Back
          </Link>
        </Button>
      </PageHeader>

      {cancelled && (
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/15 p-4 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>This event is cancelled, so it can no longer be edited.</p>
        </div>
      )}

      {!isEdit && (
        <ol className="mb-5 flex items-center gap-2 overflow-x-auto" aria-label="Progress">
          {STEPS.map((item, index) => (
            <li key={item.id} className="flex items-center gap-2" aria-current={index === step ? "step" : undefined}>
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  index < step ? "bg-primary text-primary-foreground" : index === step ? "border-2 border-primary text-primary" : "border text-muted-foreground"
                }`}
              >
                {index < step ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span className={`text-sm ${index === step ? "font-semibold" : "text-muted-foreground"}`}>{item.title}</span>
              {index < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-border sm:w-10" />}
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={handleFormSubmit} noValidate className="grid gap-5">
        <fieldset disabled={cancelled || isSubmitting} className="grid min-w-0 gap-5">
          <Card className={showSection("basics") ? "" : "hidden"}>
            <CardHeader>
              <CardTitle>Basics</CardTitle>
              <CardDescription>What the event is and when it happens.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField label="Event name" htmlFor="name" required error={errors.name?.message}>
                <Input id="name" placeholder="Tech Conference 2027" aria-invalid={!!errors.name} {...register("name")} />
              </FormField>

              <FormField label="Description" htmlFor="description" required error={errors.description?.message}>
                <Textarea id="description" rows={5} placeholder="Tell people what this event is about." aria-invalid={!!errors.description} {...register("description")} />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Category" required error={errors.category?.message}>
                  <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger aria-invalid={!!errors.category}>
                          <SelectValue placeholder="Choose a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {/* Keep a saved custom category selectable */}
                          {[...new Set([...(field.value && !CATEGORIES.includes(field.value) ? [field.value] : []), ...CATEGORIES])].map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField label="Date" htmlFor="date" required error={errors.date?.message}>
                  <Input id="date" type="date" aria-invalid={!!errors.date} {...register("date")} />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Start time" htmlFor="startTime" required error={errors.startTime?.message}>
                  <Input id="startTime" type="time" aria-invalid={!!errors.startTime} {...register("startTime")} />
                </FormField>
                <FormField label="End time" htmlFor="endTime" required error={errors.endTime?.message}>
                  <Input id="endTime" type="time" aria-invalid={!!errors.endTime} {...register("endTime")} />
                </FormField>
              </div>
            </CardContent>
          </Card>

          <Card className={showSection("location") ? "" : "hidden"}>
            <CardHeader>
              <CardTitle>Location</CardTitle>
              <CardDescription>Offline events need a venue. Online events need a meeting link.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField label="Mode" required>
                <Controller
                  control={control}
                  name="mode"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="sm:max-w-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="offline">Offline (in person)</SelectItem>
                        <SelectItem value="online">Online</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              {mode === "offline" ? (
                <FormField label="Venue" htmlFor="venue" required error={errors.venue?.message}>
                  <Input id="venue" placeholder="Patna Convention Centre" aria-invalid={!!errors.venue} {...register("venue")} />
                </FormField>
              ) : (
                <FormField label="Meeting link" htmlFor="meetingLink" required error={errors.meetingLink?.message}>
                  <Input id="meetingLink" type="url" placeholder="https://meet.example.com/your-event" aria-invalid={!!errors.meetingLink} {...register("meetingLink")} />
                </FormField>
              )}
            </CardContent>
          </Card>

          <Card className={showSection("contact") ? "" : "hidden"}>
            <CardHeader>
              <CardTitle>Organizer and contact</CardTitle>
              <CardDescription>Shown on the public page. The contact email also receives new-registration alerts when email is set up.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <FormField label="Organizer name" htmlFor="organizerName" error={errors.organizerName?.message}>
                <Input id="organizerName" placeholder="Tech Team" {...register("organizerName")} />
              </FormField>
              <FormField label="Contact email" htmlFor="contactEmail" error={errors.contactEmail?.message}>
                <Input id="contactEmail" type="email" placeholder="organizer@example.com" aria-invalid={!!errors.contactEmail} {...register("contactEmail")} />
              </FormField>
              <FormField label="Contact phone" htmlFor="contactPhone" error={errors.contactPhone?.message}>
                <Input id="contactPhone" type="tel" placeholder="9876543210" {...register("contactPhone")} />
              </FormField>
            </CardContent>
          </Card>

          <Card className={showSection("media") ? "" : "hidden"}>
            <CardHeader>
              <CardTitle>Images</CardTitle>
              <CardDescription>
                Optional. Paste an image link{isEdit ? ", or upload one if image upload is enabled" : ". Uploading is available after the event is created"}.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <FormField label="Banner image URL" htmlFor="banner" error={errors.banner?.message}>
                <Input id="banner" placeholder="https://..." aria-invalid={!!errors.banner} {...register("banner")} />
                <div className="mt-1">
                  <ImageUploadButton eventId={id} label="Upload banner" onUploaded={(url) => setValue("banner", url, { shouldDirty: true })} />
                </div>
              </FormField>
              <FormField label="Logo URL" htmlFor="logo" error={errors.logo?.message}>
                <Input id="logo" placeholder="https://..." aria-invalid={!!errors.logo} {...register("logo")} />
                <div className="mt-1">
                  <ImageUploadButton eventId={id} label="Upload logo" onUploaded={(url) => setValue("logo", url, { shouldDirty: true })} />
                </div>
              </FormField>
            </CardContent>
          </Card>

          <Card className={showSection("media") ? "" : "hidden"}>
            <CardHeader>
              <CardTitle>Gallery and promo video</CardTitle>
              <CardDescription>Optional. Up to 8 extra images and one promo video link (YouTube, Vimeo or a direct video file).</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField label="Gallery images" error={errors.images?.message}>
                <Controller control={control} name="images" render={({ field }) => <ImagesEditor value={field.value} onChange={field.onChange} eventId={id} />} />
              </FormField>
              <FormField label="Promo video link" htmlFor="promoVideo" error={errors.promoVideo?.message}>
                <Input id="promoVideo" placeholder="https://www.youtube.com/watch?v=..." aria-invalid={!!errors.promoVideo} {...register("promoVideo")} />
              </FormField>
            </CardContent>
          </Card>
        </fieldset>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline">
            <Link to={isEdit ? `/events/${id}/manage` : "/events"}>Cancel</Link>
          </Button>
          {!isEdit && step > 0 && (
            <Button type="button" variant="outline" onClick={() => setStep((current) => current - 1)}>
              <ArrowLeft /> Previous
            </Button>
          )}
          {!isEdit && !isLastStep ? (
            <Button key="next" type="button" onClick={goNext}>
              Next <ArrowRight />
            </Button>
          ) : (
            <Button key="submit" type="submit" disabled={cancelled || isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isEdit ? "Save changes" : "Create event"}
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
