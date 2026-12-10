import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useRef, useState } from "react";
import { FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import FormField from "@/components/common/FormField";
import { uploadAttendeeFile } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s()-]{7,20}$/;

// Draws one registration field based on its `type`. Used for the live form and the builder preview.
export default function DynamicField({ field, value, onChange, error, disabled, eventSlug }) {
  const id = `field-${field.name}`;
  const options = field.options || [];

  let input = null;

  switch (field.type) {
    case "textarea":
      input = (
        <Textarea id={id} value={value ?? ""} placeholder={field.placeholder} disabled={disabled} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
      );
      break;

    case "dropdown":
      input = (
        <Select value={value || ""} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger id={id} aria-invalid={!!error}>
            <SelectValue placeholder={field.placeholder || "Select an option"} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;

    case "radio":
      input = (
        <RadioGroup value={value || ""} onValueChange={onChange} disabled={disabled}>
          {options.map((option, index) => (
            <div key={option} className="flex items-center gap-2.5">
              <RadioGroupItem value={option} id={`${id}-${index}`} />
              <Label htmlFor={`${id}-${index}`} className="font-normal">{option}</Label>
            </div>
          ))}
        </RadioGroup>
      );
      break;

    case "checkbox": {
      const selected = Array.isArray(value) ? value : [];
      input = (
        <div className="grid gap-2.5">
          {options.map((option, index) => (
            <div key={option} className="flex items-center gap-2.5">
              <Checkbox
                id={`${id}-${index}`}
                disabled={disabled}
                checked={selected.includes(option)}
                onCheckedChange={(checked) =>
                  onChange(checked ? [...selected, option] : selected.filter((item) => item !== option))
                }
              />
              <Label htmlFor={`${id}-${index}`} className="font-normal">{option}</Label>
            </div>
          ))}
        </div>
      );
      break;
    }

    case "file":
      input = <FileInput id={id} value={value} onChange={onChange} disabled={disabled} eventSlug={eventSlug} error={error} />;
      break;

    default: {
      // text, email, phone, number, date
      const htmlType = { text: "text", email: "email", phone: "tel", number: "number", date: "date" }[field.type] || "text";
      input = (
        <Input
          id={id}
          type={htmlType}
          value={value ?? ""}
          placeholder={field.placeholder}
          disabled={disabled}
          aria-invalid={!!error}
          min={field.type === "number" && field.min != null ? field.min : undefined}
          max={field.type === "number" && field.max != null ? field.max : undefined}
          maxLength={field.type === "text" && field.maxLength ? field.maxLength : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    }
  }

  return (
    <FormField label={field.label} htmlFor={id} required={field.required} error={error}>
      {input}
    </FormField>
  );
}

// Choose a file, upload it right away, and keep the returned link as the answer.
// Without an event slug (the builder preview) it is shown but disabled.
function FileInput({ id, value, onChange, disabled, eventSlug, error }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const data = await uploadAttendeeFile(eventSlug, file);
      setName(data.file.name || file.name);
      onChange(data.file.url);
    } catch (err) {
      toast.error(getErrorMessage(err, "File upload failed."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={inputRef} id={id} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={handleFile} aria-invalid={!!error} />
      {value ? (
        <>
          <span className="max-w-full truncate rounded-lg border px-3 py-2 text-sm" data-testid="file-name">{name || "File uploaded"}</span>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => { onChange(""); setName(""); }}>
            <X /> Remove
          </Button>
        </>
      ) : (
        <Button type="button" variant="outline" disabled={disabled || uploading || !eventSlug} onClick={() => inputRef.current?.click()}>
          {uploading ? <Loader2 className="animate-spin" /> : <FileUp />}
          {uploading ? "Uploading..." : "Choose file"}
        </Button>
      )}
      <span className="text-xs text-muted-foreground">JPG, PNG, WEBP or PDF, up to 5 MB.</span>
    </div>
  );
}

// Starting value for each field type.
export function getEmptyAnswers(fields) {
  const answers = {};
  fields.forEach((field) => {
    answers[field.name] = field.type === "checkbox" ? [] : "";
  });
  return answers;
}

// Frontend validation that follows the same rules as the backend.
export function validateAnswers(fields, answers) {
  const errors = {};
  fields.forEach((field) => {
    const value = answers[field.name];
    const empty = value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

    if (empty) {
      if (field.required) errors[field.name] = `${field.label} is required.`;
      return;
    }
    if (field.type === "email" && !EMAIL_PATTERN.test(value)) errors[field.name] = "Enter a valid email address.";
    if (field.type === "phone" && !PHONE_PATTERN.test(value)) errors[field.name] = "Enter a valid phone number.";
    if (field.type === "number") {
      if (!Number.isFinite(Number(value))) errors[field.name] = "Enter a valid number.";
      else if (field.min != null && Number(value) < field.min) errors[field.name] = `Must be at least ${field.min}.`;
      else if (field.max != null && Number(value) > field.max) errors[field.name] = `Must be at most ${field.max}.`;
    }
    if (field.type === "text" || field.type === "textarea") {
      const length = String(value).trim().length;
      if (field.minLength != null && length < field.minLength) errors[field.name] = `Must be at least ${field.minLength} characters.`;
      else if (field.maxLength != null && length > field.maxLength) errors[field.name] = `Must be at most ${field.maxLength} characters.`;
    }
    if (field.type === "text" && String(value).length > 500) errors[field.name] = "Text is too long (500 characters max).";
    if (field.type === "textarea" && String(value).length > 5000) errors[field.name] = "Text is too long (5000 characters max).";
  });
  return errors;
}

// Builds the `answers` object for the API: empty optional fields are left out, numbers become numbers.
export function buildAnswersPayload(fields, answers) {
  const payload = {};
  fields.forEach((field) => {
    const value = answers[field.name];
    const empty = value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
    if (empty) return;
    payload[field.name] = field.type === "number" ? Number(value) : typeof value === "string" ? value.trim() : value;
  });
  return payload;
}
