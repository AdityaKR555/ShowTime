import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import FormField from "@/components/common/FormField";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s()-]{7,20}$/;

// Draws one registration field based on its `type`. Used for the live form and the builder preview.
export default function DynamicField({ field, value, onChange, error, disabled }) {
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
    if (field.type === "number" && !Number.isFinite(Number(value))) errors[field.name] = "Enter a valid number.";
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
